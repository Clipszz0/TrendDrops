// Headless renderer: serves the project, drives Chrome, saves one PNG per requested time.
// Usage: node render/render.cjs <scene> <t1,t2,...> [outDir]
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
const [scene = 'shot02_eye', times = '1.2', outArg] = process.argv.slice(2);
const outDir = outArg ? path.resolve(outArg) : path.join(ROOT, 'out');
fs.mkdirSync(outDir, { recursive: true });

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png' };

const server = http.createServer((req, res) => {
  const urlPath = decodeURIComponent(req.url.split('?')[0]);
  const file = path.join(ROOT, urlPath);
  if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    res.writeHead(404); res.end('not found'); return;
  }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});

(async () => {
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const port = server.address().port;
  const browser = await chromium.launch({
    headless: true,
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  try {
    const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
    page.on('pageerror', (e) => console.error('PAGE ERROR:', e.message));
    page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') console.error('CONSOLE:', m.text()); });
    await page.goto(`http://127.0.0.1:${port}/render/index.html?scene=${scene}`);
    await page.waitForFunction('window.ready === true', null, { timeout: 120000 });
    for (const t of times.split(',').map(Number)) {
      await page.evaluate((tt) => window.renderAt(tt), t);
      const out = path.join(outDir, `${scene}_t${t.toFixed(2)}.png`);
      await page.locator('canvas').screenshot({ path: out });
      console.log('wrote', out);
    }
  } finally {
    await browser.close();
    server.close();
  }
})().catch((e) => { console.error(e); process.exit(1); });
