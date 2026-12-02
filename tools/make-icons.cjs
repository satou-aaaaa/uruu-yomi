// アプリのアイコン（icon-192.png・icon-512.png）を作る。紺の地に、カレンダーと「29」（2月29日）。
// 使い方: node tools/make-icons.cjs（qa/ の playwright を使う）
const path = require("path");
const { chromium } = require(path.join(__dirname, "..", "qa", "node_modules", "playwright"));
(async () => {
  const b = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  for (const s of [192, 512]) {
    const p = await b.newPage({ viewport: { width: s, height: s } });
    await p.setContent(`<body style="margin:0"><svg width="${s}" height="${s}" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
      <rect width="100" height="100" fill="#123554"/><rect x="18" y="22" width="64" height="62" rx="8" fill="#fffdf7"/><rect x="18" y="22" width="64" height="16" rx="8" fill="#d9534f"/><rect x="18" y="32" width="64" height="6" fill="#d9534f"/><rect x="30" y="14" width="6" height="16" rx="3" fill="#f6d77a"/><rect x="64" y="14" width="6" height="16" rx="3" fill="#f6d77a"/><text x="50" y="76" text-anchor="middle" font-family="sans-serif" font-weight="900" font-size="34" fill="#123554">29</text></svg></body>`);
    await p.screenshot({ path: path.join(__dirname, "..", `icon-${s}.png`), clip: { x: 0, y: 0, width: s, height: s } });
  }
  await b.close();
})();
