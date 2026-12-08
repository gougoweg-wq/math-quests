// node tools/thumbs.js [--games a,b] : снимает настоящий кадр игры (после нескольких ходов автоигры)
// и сохраняет <game>/thumb.webp (RU) и thumb-en.webp (EN) 640x360 (для хаба, меню игры и платформы).
const http = require('http'), fs = require('fs'), path = require('path'), pw = require('playwright');
const ROOT = path.join(__dirname, '..');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const games = (arg('games', '') || fs.readdirSync(ROOT).filter(d => fs.existsSync(path.join(ROOT, d, 'game.json'))).join(',')).split(',').filter(Boolean);
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.wasm': 'application/wasm' };
const server = http.createServer((q, r) => { let f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html'); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
(async () => {
  await new Promise(res => server.listen(0, '127.0.0.1', res));
  const base = 'http://127.0.0.1:' + server.address().port, b = await pw.chromium.launch();
  for (const g of games) for (const lang of ['ru', 'en']) {
    const file = lang === 'ru' ? 'thumb.webp' : 'thumb-en.webp';
    const meta = JSON.parse(fs.readFileSync(path.join(ROOT, g, 'game.json'), 'utf8'));
    const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
    const topic = meta.thumbTopic || meta.topics[0], moves = meta.thumbMoves != null ? meta.thumbMoves : 2;
    await p.goto(base + '/' + g + '/?topic=' + topic + '&level=easy&lang=' + lang, { waitUntil: 'load' });
    await p.waitForTimeout(2500);
    for (let i = 0; i < moves; i++) { await p.evaluate(() => MQ.autoplay && MQ.autoplay()).catch(() => {}); await p.waitForTimeout(900); }
    await p.waitForTimeout(meta.thumbWait || 600);
    await p.addStyleTag({ content: '.mq-bar,.mq-streak,.mq-float,.mq-explain,.mq-callout,.mq-sheetwrap,#mq-fx{display:none!important}' });
    await p.waitForTimeout(100);
    const png = await p.screenshot();
    const webp = await p.evaluate(async src => { const im = new Image(); im.src = src; await im.decode(); const c = document.createElement('canvas'); c.width = 640; c.height = 360; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, 640, 360); return c.toDataURL('image/webp', .82); }, 'data:image/png;base64,' + png.toString('base64'));
    fs.writeFileSync(path.join(ROOT, g, file), Buffer.from(webp.split(',')[1], 'base64'));
    console.log(g, file, fs.statSync(path.join(ROOT, g, file)).size);
    await p.close();
  }
  await b.close(); server.close();
})();
