# AGENTS.md

Guidance for AI agents working in this repository.

## Common commands

| Command | What it does |
|---|---|
| `npm install` | install dependencies |
| `npm run dev` | dev server (webpack 2, hot reload) on http://localhost:8080 |
| `npm test` | Jest unit tests (pure-logic layer, no DOM needed) |
| GitHub Actions | Runs tests, production build, and bundled-Chromium smoke check on pushes and pull requests |
| `npm run smoke` | headless-browser runtime check (see below) |
| `npm run build` | production bundle → `dist/` |

## Browser checks: `@sparticuz/chromium`

There is **no system browser** in this environment (no `chromium`/`chrome`
binaries, and package managers cannot fetch one), but the npm package
[`@sparticuz/chromium`](https://www.npmjs.com/package/@sparticuz/chromium)
ships a **complete headless Chromium with all bundled shared libraries**
(it is built for AWS Lambda). Together with `puppeteer-core` (already in
`devDependencies`) this means you CAN launch a real browser and run runtime
checks from npm alone: console/page errors, DOM assertions, WebGL
availability, screenshots.

**Verified working in this environment** — WebGL runs through the bundled
SwiftShader, no system packages required:

```bash
npm run smoke                          # checks the dev server on :8080
node scripts/browser-smoke.js [url]    # or point it at any URL
```

Ready-made example: [`scripts/browser-smoke.js`](scripts/browser-smoke.js) —
loads the page, waits for the render-queue bake to finish, asserts that the
canvas + WebGL context + action buttons (New Planet / Share / Save PNG / Cube Atlas),
terrain controls, and brand tag exist, exercises cube-atlas PNG export, verifies
Share preserves the seed and terrain-warp value, collects JS errors, and writes
a screenshot to `smoke/planet.png` (git-ignored).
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
