/*
 * Visual archetype matrix powered by the self-contained @sparticuz/chromium.
 * No host browser or manually installed shared libraries are required.
 *
 * Usage: npm run test:visual [base-url]
 */
process.env.AWS_EXECUTION_ENV ??= 'AWS_Lambda_nodejs22.x';

const sparticuz = require('@sparticuz/chromium');
const chromium = sparticuz.default;
const puppeteer = require('puppeteer-core');
const fs = require('fs');
const os = require('os');
const path = require('path');

const archetypes = [
  { seed: 'Visual-1', name: 'terrestrial', label: 'Terrestrial' },
  { seed: 'Visual-7', name: 'ocean-world', label: 'Ocean world' },
  { seed: 'Visual-13', name: 'desert-world', label: 'Desert world' },
  { seed: 'Visual-6', name: 'ice-world', label: 'Ice world' },
  { seed: 'Visual-2', name: 'volcanic-world', label: 'Volcanic world' },
  { seed: 'Visual-0', name: 'gas-giant', label: 'Gas giant' },
  { seed: 'Sisruko Omag', name: 'ice-giant', label: 'Ice giant' }
];
const baseUrl = process.argv[2] || 'http://127.0.0.1:8080/';
const outputDir = path.join(__dirname, '..', 'smoke', 'visual-matrix');

async function ensureBundledLibs() {
  const al2023Lib = path.join(os.tmpdir(), 'al2023', 'lib');
  if (fs.existsSync(al2023Lib)) return;
  const binDir = path.join(path.dirname(require.resolve('@sparticuz/chromium')), '..', 'bin');
  await sparticuz.inflate(path.join(binDir, 'al2023.tar.br'));
}

function urlForSeed(seed) {
  const url = new URL(baseUrl);
  url.searchParams.set('seed', seed);
  return url.toString();
}

function waitForBake(page) {
  return page.waitForFunction(
    () => !document.getElementById('loadingBarHolder'),
    { timeout: 120000, polling: 500 }
  );
}

async function inspectPage(page, label) {
  const result = await page.evaluate(() => {
    const canvas = document.querySelector('canvas');
    const mobileSummary = document.getElementById('planetSummaryMobile');
    return {
      canvas: !!canvas,
      webgl: !!(canvas && (canvas.getContext('webgl') || canvas.getContext('experimental-webgl'))),
      loadingBarGone: !document.getElementById('loadingBarHolder'),
      desktopSummary: (document.getElementById('planetSummary') || {}).innerText || '',
      mobileSummary: mobileSummary ? mobileSummary.innerText : ''
    };
  });
  if (!result.canvas || !result.webgl || !result.loadingBarGone) {
    throw new Error(`${label}: canvas/WebGL/render-queue assertion failed: ${JSON.stringify(result)}`);
  }
  return result;
}

(async () => {
  const errors = [];
  console.log('Extracting/using bundled Chromium and libraries…');
  await ensureBundledLibs();
  const browser = await puppeteer.launch({
    args: [...chromium.args, '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
    executablePath: await chromium.executablePath(),
    headless: true,
    defaultViewport: { width: 1280, height: 800 }
  });

  try {
    const page = await browser.newPage();
    page.on('pageerror', error => errors.push(`pageerror: ${error.message}`));
    page.on('console', message => {
      if (message.type() === 'error' && !message.text().includes('Failed to load resource')) {
        errors.push(`console.error: ${message.text()}`);
      }
    });

    fs.mkdirSync(outputDir, { recursive: true });
    const reports = [];
    for (const item of archetypes) {
      console.log(`Checking ${item.label} (${item.seed})…`);
      await page.goto(urlForSeed(item.seed), { waitUntil: 'networkidle2', timeout: 90000 });
      await waitForBake(page);
      const result = await inspectPage(page, item.label);
      if (!result.desktopSummary.includes(item.label)) {
        throw new Error(`${item.label}: expected class label was not shown: ${result.desktopSummary}`);
      }
      const screenshot = path.join(outputDir, `${item.name}.png`);
      await page.screenshot({ path: screenshot });
      reports.push({ archetype: item.label, seed: item.seed, screenshot });
    }

    // A separate small viewport verifies the mobile name and physics summary.
    await page.setViewport({ width: 390, height: 844 });
    const mobileSeed = archetypes[0].seed;
    console.log(`Checking mobile layout (${mobileSeed})…`);
    await page.goto(urlForSeed(mobileSeed), { waitUntil: 'networkidle2', timeout: 90000 });
    await waitForBake(page);
    const mobile = await inspectPage(page, 'mobile layout');
    if (!mobile.mobileSummary.includes('Terrestrial')) {
      throw new Error(`Mobile profile summary missing: ${mobile.mobileSummary}`);
    }
    const mobileScreenshot = path.join(outputDir, 'mobile-terrestrial.png');
    await page.screenshot({ path: mobileScreenshot, fullPage: true });
    reports.push({ layout: '390x844 mobile', seed: mobileSeed, screenshot: mobileScreenshot });

    if (errors.length) throw new Error(errors.join('\n'));
    console.log(JSON.stringify({ status: 'VISUAL MATRIX PASS', reports }, null, 2));
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error('VISUAL MATRIX FAIL:', error);
  process.exit(1);
});
