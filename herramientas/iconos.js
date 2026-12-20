// Genera icon-180/192/512.png a partir de icon.svg. Uso: node herramientas/iconos.js (necesita playwright y Chrome).
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
const path = require('path'), fs = require('fs'), raiz = path.resolve(__dirname, '..');
const svg = 'data:image/svg+xml;base64,' + fs.readFileSync(raiz + '/icon.svg').toString('base64');
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME || undefined });
  for (const n of [180, 192, 512]) {
    const p = await b.newPage({ viewport: { width: n, height: n } });
    await p.setContent('<style>*{margin:0}</style><img src="' + svg + '" width="' + n + '" height="' + n + '" style="display:block">');
    await p.waitForTimeout(200);
    await p.screenshot({ path: raiz + '/icon-' + n + '.png' });
    await p.close();
  }
  await b.close();
})();
