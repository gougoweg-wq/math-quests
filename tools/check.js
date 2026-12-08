// Автопроверка игр в настоящих браузерах (нужен playwright: npm i playwright && npx playwright install).
// node tools/check.js [--games pond,nitro] [--browsers chromium,firefox,webkit] [--out shots] [--views 1280x720,1366x768@1.5] [--quick]
// Для каждой игры: меню -> снимок; ?topic&level -> игра -> MQ.autoplay до итогов -> снимок;
// /games/<id>/ (как на платформе, режим rts-embed-root) -> нет прокрутки страницы. Ошибки консоли = провал.
const http = require('http'), fs = require('fs'), path = require('path');
const pw = require('playwright');
const ROOT = path.join(__dirname, '..');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const QUICK = process.argv.includes('--quick');
const OUT = path.resolve(arg('out', path.join(ROOT, '..', 'mq-shots')));
fs.mkdirSync(OUT, { recursive: true });
const games = (arg('games', '') || fs.readdirSync(ROOT).filter(d => fs.existsSync(path.join(ROOT, d, 'game.json'))).join(',')).split(',').filter(Boolean);
const browsers = arg('browsers', 'chromium').split(',');
const views = arg('views', '1280x720').split(',').map(v => { const m = v.match(/(\d+)x(\d+)(?:@([\d.]+))?/); return { width: +m[1], height: +m[2], scale: +(m[3] || 1) }; });
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.glb': 'model/gltf-binary', '.hdr': 'application/octet-stream', '.wasm': 'application/wasm', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg' };
// заглушки оболочки платформы: класс rts-embed-root как на настоящей платформе
const STUB = { '/games/rts-student-shell.css': ['text/css', 'html.rts-embed-root{background:#fff}'], '/games/rts-student-shell.js': ['text/javascript', 'document.documentElement.classList.add("rts-embed-root")'], '/games/rts-embed.js': ['text/javascript', ''] };
const server = http.createServer((q, r) => {
  let u = decodeURIComponent(q.url.split('?')[0]);
  if (STUB[u]) { r.writeHead(200, { 'content-type': STUB[u][0] }); return r.end(STUB[u][1]); }
  if (u.startsWith('/games/')) u = u.slice(6);
  let f = path.join(ROOT, u); if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
  if (!f.startsWith(ROOT) || !fs.existsSync(f)) { r.writeHead(404); return r.end('404'); }
  r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
(async () => {
  await new Promise(res => server.listen(0, '127.0.0.1', res));
  const base = 'http://127.0.0.1:' + server.address().port;
  const report = [];
  for (const bn of browsers) {
    const launch = bn === 'swiftshader' ? pw.chromium.launch({ args: ['--use-gl=swiftshader', '--disable-gpu', '--use-angle=swiftshader'] }) : pw[bn].launch();
    const browser = await launch;
    for (const v of views) for (const g of games) {
      const meta = JSON.parse(fs.readFileSync(path.join(ROOT, g, 'game.json'), 'utf8'));
      const tag = g + '_' + bn + '_' + v.width + 'x' + v.height + (v.scale !== 1 ? '@' + v.scale : '');
      const ctx = await browser.newContext({ viewport: { width: Math.round(v.width / v.scale), height: Math.round(v.height / v.scale) }, deviceScaleFactor: v.scale });
      const errs = [], res = { game: g, browser: bn, view: tag, errors: errs };
      const watch = p => { p.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0, 200)); }); p.on('pageerror', e => errs.push('PAGEERROR ' + e.message.slice(0, 200))); p.on('requestfailed', rq => errs.push('REQFAIL ' + rq.url().replace(base, ''))); p.on('response', rs => { if (rs.status() >= 400) errs.push('HTTP ' + rs.status() + ' ' + rs.url().replace(base, '')); }); };
      try {
        const p = await ctx.newPage(); watch(p);
        // 1. меню
        await p.goto(base + '/' + g + '/', { waitUntil: 'load', timeout: 45000 });
        await p.waitForSelector('.mq-sheetwrap', { timeout: 20000 }).catch(() => errs.push('NO MENU'));
        await p.waitForTimeout(700);
        await p.screenshot({ path: path.join(OUT, tag + '_1menu.png') });
        // 2. игра по параметрам, без меню
        const topic = meta.topics[QUICK ? 0 : Math.floor(Math.random() * meta.topics.length)];
        const level = ['easy', 'medium', 'hard'][QUICK ? 0 : Math.floor(Math.random() * 3)];
        res.topic = topic; res.level = level;
        await p.goto(base + '/' + g + '/?topic=' + topic + '&level=' + level, { waitUntil: 'load', timeout: 45000 });
        await p.waitForTimeout(2500);
        if (await p.$('.mq-sheetwrap:not(.mq-result)')) errs.push('MENU SHOWN DESPITE PARAMS');
        await p.screenshot({ path: path.join(OUT, tag + '_2play.png') });
        res.scroll = await p.evaluate(() => [document.scrollingElement.scrollWidth - innerWidth, document.scrollingElement.scrollHeight - innerHeight]);
        // 3. автоигра до итогов
        const t0 = Date.now();
        const got = await p.evaluate(async () => {
          if (typeof MQ.autoplay !== 'function') return 'NO AUTOPLAY';
          let done = null; addEventListener('mq-result', e => { done = e.detail; });
          const end = Date.now() + 150000; let mid = false;
          while (!done && Date.now() < end) { try { await MQ.autoplay(); } catch (e) { return 'AUTOPLAY THREW ' + e.message; } await new Promise(r => setTimeout(r, 350)); }
          return done || 'TIMEOUT';
        });
        res.secs = Math.round((Date.now() - t0) / 1000);
        if (typeof got === 'string') errs.push(got); else { res.result = got; if (got.game !== meta.id || got.topic !== topic || got.level !== level || !(got.total > 0) || !(got.stars >= 1)) errs.push('BAD RESULT ' + JSON.stringify(got)); }
        await p.waitForTimeout(1200);
        await p.screenshot({ path: path.join(OUT, tag + '_3result.png') });
        // 4. как на платформе: /games/<id>/, режим встраивания, без прокрутки
        if (!QUICK) {
          await p.goto(base + '/games/' + g + '/?topic=' + topic + '&level=easy&lang=en', { waitUntil: 'load', timeout: 45000 });
          await p.waitForTimeout(2000);
          const emb = await p.evaluate(() => ({ cls: document.documentElement.className, lang: document.documentElement.lang, sx: document.scrollingElement.scrollWidth - innerWidth, sy: document.scrollingElement.scrollHeight - innerHeight, home: !!document.querySelector('.mq-home') }));
          res.embed = emb;
          if (!/rts-embed-root/.test(emb.cls)) errs.push('EMBED CLASS MISSING');
          if (emb.sx > 2 || emb.sy > 2) errs.push('EMBED SCROLLS ' + emb.sx + 'x' + emb.sy);
          if (emb.lang !== 'en') errs.push('LANG PARAM IGNORED');
          await p.screenshot({ path: path.join(OUT, tag + '_4embed_en.png') });
        }
        // 5. английский: меню и целый раунд, на экране не должно быть кириллицы (текст, alt, title, aria-label)
        const cyr = () => p.evaluate(() => {
          const bits = [document.title, document.body.innerText];
          document.querySelectorAll('[alt],[title],[aria-label],[placeholder]').forEach(e => { if (e.offsetParent !== null || e === document.body) bits.push(e.getAttribute('alt') || '', e.getAttribute('title') || '', e.getAttribute('aria-label') || '', e.getAttribute('placeholder') || ''); });
          const m = bits.join('\n').match(/[^\n]{0,25}[\u0400-\u04FF]+[^\n]{0,25}/g); return m ? m.slice(0, 3) : null;
        });
        await p.goto(base + '/' + g + '/?lang=en', { waitUntil: 'load', timeout: 45000 });
        await p.waitForTimeout(1200);
        let c = await cyr(); if (c) errs.push('RU IN EN MENU: ' + JSON.stringify(c));
        await p.screenshot({ path: path.join(OUT, tag + '_5menu_en.png') });
        const enTopic = meta.topics[QUICK ? 0 : meta.topics.length - 1 - Math.floor(Math.random() * 3)];
        await p.goto(base + '/' + g + '/?topic=' + enTopic + '&level=medium&lang=en', { waitUntil: 'load', timeout: 45000 });
        await p.waitForTimeout(2000);
        const enGot = await p.evaluate(async () => {
          const look = () => { const t = document.body.innerText; const m = t.match(/[^\n]{0,25}[\u0400-\u04FF]+[^\n]{0,25}/); return m ? m[0] : null; };
          if (typeof MQ.autoplay !== 'function') return { err: 'NO AUTOPLAY' };
          let done = null, ru = null, moves = 0; addEventListener('mq-result', e => { done = e.detail; });
          const end = Date.now() + 150000;
          while (!done && Date.now() < end) { ru = ru || look(); try { await MQ.autoplay(); } catch (e) { return { err: 'AUTOPLAY THREW ' + e.message }; } moves++; await new Promise(r => setTimeout(r, 350)); ru = ru || look(); }
          await new Promise(r => setTimeout(r, 900)); ru = ru || look();
          return { done: !!done, ru, moves };
        });
        if (enGot.err) errs.push('EN ' + enGot.err); else { if (!enGot.done) errs.push('EN ROUND TIMEOUT'); if (enGot.ru) errs.push('RU IN EN PLAY: ' + JSON.stringify(enGot.ru)); }
        res.en = { topic: enTopic, moves: enGot.moves };
        await p.screenshot({ path: path.join(OUT, tag + '_6result_en.png') });
      } catch (e) { errs.push('EXC ' + e.message.slice(0, 200)); }
      await ctx.close();
      res.ok = !errs.length; report.push(res);
      console.log((res.ok ? 'PASS ' : 'FAIL ') + tag + ' ' + (res.topic || '') + '/' + (res.level || '') + ' ' + (res.secs || 0) + 's' + (errs.length ? '\n   ' + errs.slice(0, 6).join('\n   ') : ''));
    }
    await browser.close();
  }
  fs.writeFileSync(path.join(OUT, 'report.json'), JSON.stringify(report, null, 1));
  server.close();
  const bad = report.filter(r => !r.ok).length; console.log(report.length - bad + '/' + report.length + ' passed; shots in ' + OUT);
  process.exit(bad ? 1 : 0);
})();
