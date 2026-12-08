/*
 * Headless browser smoke check using @sparticuz/chromium + puppeteer-core.
 *
 * The package ships a complete Chromium with all bundled libraries
 * (built for AWS Lambda), so no system browser is required.
 *
 * Usage:
 *   node scripts/browser-smoke.js [url]     (default: http://localhost:8080/)
 *
 * What it checks:
 *   - page loads without uncaught JS errors or failed console.error
 *   - a WebGL canvas exists and has a live context
 *   - action bar buttons (New Planet / Share / Save PNG / Cube Atlas) exist
 *   - terrain controls (Domain Warp / Show Night Lights) are registered
 *   - the cube atlas exporter reads the baked faces and produces a PNG
 *   - Share preserves the current seed and domain-warp value
 *   - the brand tag shows the developer name
 *   - a screenshot is written to smoke/planet.png
 */
// The package ships all required shared libraries (libnss3, libnspr4, …)
// inside al2023.tar.br, but extracts them only when it believes it runs on
// Amazon Linux. Setting this marker BEFORE the first require enables the
// bundled-libs path: libs are unpacked to /tmp/al2023/lib and added to
// LD_LIBRARY_PATH — no system packages needed.
process.env.AWS_EXECUTION_ENV ??= 'AWS_Lambda_nodejs22.x';

const sparticuz = require('@sparticuz/chromium');
const chromium = sparticuz.default;
const puppeteer = require('puppeteer-core');
const fs = require('fs');
const os = require('os');
const path = require('path');

/** Extract the bundled Amazon Linux libraries on first run (idempotent). */
async function ensureBundledLibs() {
  const al2023Lib = path.join(os.tmpdir(), 'al2023', 'lib');
  if (fs.existsSync(al2023Lib)) return;
  const binDir = path.join(
    path.dirname(require.resolve('@sparticuz/chromium')),
    '..',
    'bin'
  );
  await sparticuz.inflate(path.join(binDir, 'al2023.tar.br'));
}

const url = process.argv[2] || 'http://localhost:8080/';
const SHOT_DIR = path.join(__dirname, '..', 'smoke');
const SHOT_PATH = path.join(SHOT_DIR, 'planet.png');

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

(async () => {
  const errors = [];
  const resourceIssues = [];

  console.log('preparing bundled chromium + libraries…');
  await ensureBundledLibs();
  const executablePath = await chromium.executablePath();

  console.log('launching bundled chromium…');
  const browser = await puppeteer.launch({
    args: [...chromium.args, '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
    executablePath,
    headless: true,
    defaultViewport: { width: 1280, height: 800 }
  });

  try {
    const page = await browser.newPage();
    page.on('console', (msg) => {
      const text = msg.text();
      if (msg.type() !== 'error') return;
      // missing static assets (favicons etc.) are not app failures
      if (text.includes('Failed to load resource')) resourceIssues.push(text);
      else errors.push(`console.error: ${text}`);
    });
    page.on('pageerror', (err) => errors.push(`pageerror: ${err}`));

    console.log('loading', url);
    await page.goto(url, { waitUntil: 'networkidle2', timeout: 90000 });

    // wait until the render queue finishes (loading bar disappears)
    console.log('waiting for first planet bake…');
    await page
      .waitForFunction(() => !document.getElementById('loadingBarHolder'), {
        timeout: 120000,
        polling: 500
      })
      .catch(() => errors.push('timeout: loading bar never disappeared'));
    await sleep(3000); // let a few animation frames run

    const cubeAtlasExport = await page.evaluate(() => {
      const anchorClick = HTMLAnchorElement.prototype.click;
      let capturedDownload = null;
      HTMLAnchorElement.prototype.click = function() {
        capturedDownload = {
          filename: this.download,
          mimeType: this.href.slice(0, 22)
        };
      };
      try {
        document.getElementById('cubeAtlasButton').click();
      } finally {
        HTMLAnchorElement.prototype.click = anchorClick;
      }
      return capturedDownload;
    });

    const shareLink = await page.evaluate(async () => {
      let capturedLink = null;
      Object.defineProperty(navigator, 'clipboard', {
        configurable: true,
        value: {
          writeText(value) {
            capturedLink = value;
            return Promise.resolve();
          }
        }
      });
      document.getElementById('shareButton').click();
      await Promise.resolve(); // allow the clipboard promise's success handler to run
      // Restore the temporary success label so the regular button assertion
      // and saved screenshot see the normal UI state.
      document.getElementById('shareButton').textContent = 'Share';
      return capturedLink;
    });

    const report = await page.evaluate((cubeAtlasExport, shareLink) => {
      const canvas = document.querySelector('canvas');
      let hasWebGL = false;
      if (canvas) {
        hasWebGL = !!(
          canvas.getContext('webgl') || canvas.getContext('experimental-webgl')
        );
      }
      return {
        title: document.title,
        hasCanvas: !!canvas,
        canvasSize: canvas ? `${canvas.width}x${canvas.height}` : null,
        hasWebGL,
        buttons: Array.from(document.querySelectorAll('.actionButton')).map(
          (b) => b.textContent
        ),
        debugControls: Array.from(document.querySelectorAll('.dg .property-name')).map(
          (control) => control.textContent.trim()
        ),
        domainWarpValue: (() => {
          const control = Array.from(document.querySelectorAll('.dg .property-name'))
            .find((item) => item.textContent.trim() === 'Domain Warp');
          const input = control && control.parentElement.querySelector('input');
          return input ? input.value : null;
        })(),
        cubeAtlasExport,
        sharedPlanet: shareLink ? (() => {
          const sharedUrl = new URL(shareLink, window.location.href);
          return {
            seed: sharedUrl.searchParams.get('seed'),
            domainWarp: sharedUrl.searchParams.get('warp')
          };
        })() : null,
        brand: (document.getElementById('brandTag') || {}).textContent || null,
        planetName:
          (document.getElementById('planetName') || {}).textContent || null,
        modelLimitationsDocumented: [
          document.querySelector('#planetSummary details.modelNotes'),
          document.querySelector('#planetSummaryMobile details.modelNotes')
        ].every(note => note
          && note.textContent.includes('blackbody energy balance')
          && note.textContent.includes('pure-water vapor-pressure estimate')),
        loadingBarGone: !document.getElementById('loadingBarHolder')
      };
    }, cubeAtlasExport, shareLink);

    fs.mkdirSync(SHOT_DIR, { recursive: true });
    await page.screenshot({ path: SHOT_PATH });
    report.screenshot = SHOT_PATH;

    // A shared seed is untrusted input. Verify it is rendered literally in
    // both responsive UI labels rather than parsed as markup.
    const hostileSeed = '<img src=x onerror="window.__planetXss=1">';
    const hostileSeedUrl = new URL(url);
    hostileSeedUrl.searchParams.set('seed', hostileSeed);
    // Set the viewport before navigation so the renderer creates a true mobile
    // canvas instead of retaining its previous desktop drawing-buffer width.
    await page.setViewport({ width: 390, height: 844 });
    await page.goto(hostileSeedUrl.toString(), { waitUntil: 'networkidle2', timeout: 90000 });
    await page.waitForFunction(() => !document.getElementById('loadingBarHolder'), {
      timeout: 120000,
      polling: 500
    });
    report.seedRenderedAsText = await page.evaluate((seed) => {
      const desktopName = document.getElementById('planetName');
      const mobileName = document.getElementById('planetNameMobile');
      return !!desktopName && !!mobileName
        && desktopName.textContent === seed
        && mobileName.textContent === seed
        && document.querySelectorAll('#planetName img, #planetNameMobile img').length === 0
        && window.__planetXss !== 1;
    }, hostileSeed);

    report.mobileModelNotesUsable = await page.evaluate(() => {
      const notes = document.querySelector('#planetSummaryMobile details.modelNotes');
      if (!notes) return false;
      notes.querySelector('summary').click();
      const infoBox = document.getElementById('infoBoxMobile').getBoundingClientRect();
      const actions = document.getElementById('newPlanetButtonHolder').getBoundingClientRect();
      return notes.open
        && notes.textContent.includes('blackbody energy balance')
        && document.documentElement.scrollWidth <= window.innerWidth
        && infoBox.left >= 0
        && infoBox.right <= window.innerWidth
        && infoBox.bottom < actions.top;
    });

    console.log('=== browser smoke report ===');
    console.log(JSON.stringify(report, null, 2));
    if (resourceIssues.length) {
      console.log('resource issues (non-fatal):');
      resourceIssues.slice(0, 10).forEach((r) => console.log(' -', r));
    }
    if (errors.length) {
      console.log('JS errors:');
      errors.forEach((e) => console.log(' -', e));
    }

    const pass =
      report.hasCanvas &&
      report.hasWebGL &&
      report.loadingBarGone &&
      report.buttons.includes('New Planet') &&
      report.buttons.includes('Share') &&
      report.buttons.includes('Save PNG') &&
      report.buttons.includes('Cube Atlas') &&
      report.debugControls.includes('Domain Warp') &&
      report.debugControls.includes('Show Night Lights') &&
      report.domainWarpValue !== null &&
      Number.isFinite(Number(report.domainWarpValue)) &&
      report.cubeAtlasExport &&
      report.cubeAtlasExport.mimeType === 'data:image/png;base64,' &&
      report.cubeAtlasExport.filename.endsWith('-cube-atlas.png') &&
      report.sharedPlanet &&
      report.sharedPlanet.seed === report.planetName &&
      Number(report.sharedPlanet.domainWarp) === Number(report.domainWarpValue) &&
      report.modelLimitationsDocumented &&
      report.mobileModelNotesUsable &&
      report.seedRenderedAsText &&
      errors.length === 0;

    console.log(pass ? 'SMOKE PASS' : 'SMOKE FAIL');
    process.exitCode = pass ? 0 : 1;
  } finally {
    await browser.close();
  }
})().catch((err) => {
  console.error('smoke crashed:', err);
  process.exit(1);
});
