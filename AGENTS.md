# AGENTS.md

Guidance for AI agents working in this repository.

## Common commands

| Command | What it does |
|---|---|
| `npm install` | install dependencies |
| `npm run dev` | dev server (webpack 2, hot reload) on http://localhost:8080 |
| `npm test` | Jest unit tests (pure-logic layer, no DOM needed) |
| GitHub Actions | Runs tests, production build, and bundled-Chromium smoke check on pushes and pull requests |
| `npm run smoke` | headless-browser runtime check on `http://localhost:8080/` by default (see below) |
| `npm run test:visual` | renders all seven planet archetypes plus a mobile viewport; screenshots go to `smoke/visual-matrix/` |
| `npm run build` | production bundle → `dist/` |

## Browser checks: `@sparticuz/chromium`

No system `chromium`/`chrome` binary is required. The project already declares
[`@sparticuz/chromium`](https://www.npmjs.com/package/@sparticuz/chromium) in
`devDependencies`; it ships a **complete portable headless Chromium together
with its shared libraries** (built for AWS Lambda). `puppeteer-core` is also
included, so after installing the npm dependencies you can launch a real
browser without installing OS packages or a separate Chrome build. The checks
cover console/page errors, DOM assertions, WebGL availability, and screenshots.

**Verified working in this environment** — WebGL runs through the bundled
SwiftShader, no system packages required. Start the app with `npm run dev`,
then run either browser check (or pass a different base URL):

```bash
npm run smoke                                      # default: http://localhost:8080/
npm run smoke -- http://127.0.0.1:8080/           # explicit smoke-check URL
npm run test:visual                                # seven archetypes + 390x844 mobile
npm run test:visual -- http://127.0.0.1:8080/      # explicit visual-matrix URL
```

The visual matrix uses deterministic seeds mapped to each planetary archetype,
asserts the rendered profile labels and live WebGL canvas, checks the mobile
summary, and saves eight screenshots under the git-ignored
`smoke/visual-matrix/` directory.

Ready-made example: [`scripts/browser-smoke.js`](scripts/browser-smoke.js) —
loads the page, waits for the render-queue bake to finish, asserts that the
canvas + WebGL context + action buttons (New Planet / Share / Save PNG / Cube Atlas),
terrain controls, and brand tag exist, exercises cube-atlas PNG export, verifies
Share preserves the seed and terrain-warp value, checks the model-limitations
disclosure in desktop/mobile UI (including the expanded mobile layout), verifies
untrusted seed markup is shown as literal text, collects JS errors, and writes a
screenshot to `smoke/planet.png`
(git-ignored).
Exit code 0 = pass, so it can gate CI.

### Recipe for your own checks

```js
// 1. MUST be set before the first require of the package: it turns on
//    extraction of the bundled Amazon Linux libraries (libnss3, libnspr4, …)
//    into /tmp/al2023/lib and prepends that folder to LD_LIBRARY_PATH.
//    Without it the browser fails with "libnspr4.so: cannot open shared object file".
process.env.AWS_EXECUTION_ENV ??= 'AWS_Lambda_nodejs22.x';

const sparticuz = require('@sparticuz/chromium');
const chromium = sparticuz.default;          // default export = the API class
const puppeteer = require('puppeteer-core');

// 2. First run also needs al2023.tar.br unpacked (idempotent) — see
//    ensureBundledLibs() in scripts/browser-smoke.js.

// 3. Launch:
const browser = await puppeteer.launch({
  args: chromium.args,              // includes SwiftShader WebGL flags
  executablePath: await chromium.executablePath(), // extracts to /tmp/chromium
  headless: true,
});
```

### Notes

- First launch extracts ~75 MB into `/tmp` (binary, fonts, SwiftShader,
  libraries); later launches reuse it.
- WebGL is software-rendered (SwiftShader): slow, but enough to smoke-test
  three.js scenes. `chromium.graphics` is `true` by default;
  `chromium.setGraphicsMode = false` disables GL entirely.
- `chromium.args` already contains `--no-sandbox`, `--no-zygote`,
  `--headless='shell'`, `--use-gl=angle`, `--use-angle=swiftshader`,
  `--enable-unsafe-swiftshader` — pass them through unchanged.
- Version pairing when upgrading: Puppeteer `26.x` ↔ Chrome `158` ↔
  `@sparticuz/chromium@158` (see the package README support table).
