/* kit.js: общий слой Math Quests. Подключать обычным <script> в <head>, ДО скриптов игры:
     <link rel="stylesheet" href="lib/kit.css">
     <script src="lib/gen.js"></script>
     <script src="lib/kit.js" data-game="nitro"></script>
   API (window.MQ):
     MQ.L 'ru'|'en', MQ.t(ru,en), MQ.params {topic, level, lang}, MQ.store.get/set
     MQ.Gen                       генератор (gen.js)
     MQ.menu({title, intro, original:{id,ru,en,hint}, topics, art, onStart(topic, level)})
     MQ.state {topic, level}      текущий выбор (level 0..2)
     MQ.good(x,y,{points,silent}) -> {streak, mult, points}
     MQ.bad(x,y,{explain, answer})
     MQ.shake(power), MQ.hitstop(ms), MQ.burst(x,y,n), MQ.float(x,y,text,bad), MQ.callout(text), MQ.sfx(name)
     MQ.result({correct,total,score,stars,title,onAgain,onNext})  итоги + postMessage на платформу
     MQ.fmt(text) -> HTML с дробями столбиком
     MQ.autoplay = function(){...}  игра кладёт сюда «сделай один верный ход» для автотеста
   Пауза (кнопка, P, Esc, уход со вкладки) замораживает время страницы: performance.now, rAF, setTimeout. */
(function () {
  var S = document.currentScript, GAME = (S && S.getAttribute('data-game')) || location.pathname.replace(/\/(index\.html)?$/, '').split('/').pop() || 'game';
  var POS = (S && S.getAttribute('data-pos')) || '';
  var qs = {}; try { new URLSearchParams(location.search).forEach(function (v, k) { qs[k] = v; }); } catch (e) {}
  var LEVELS_ID = ['easy', 'medium', 'hard'];
  var lvl = LEVELS_ID.indexOf(qs.level); if (lvl < 0 && /^[0-2]$/.test(qs.level || '')) lvl = +qs.level;
  var store = {
    get: function (k, d) { try { var v = localStorage.getItem('mq:' + GAME + ':' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem('mq:' + GAME + ':' + k, JSON.stringify(v)); } catch (e) {} },
    gget: function (k, d) { try { var v = localStorage.getItem(k); return v == null ? d : v; } catch (e) { return d; } },
    gset: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  };
  var docLang = (document.documentElement.lang || 'ru').slice(0, 2);
  var savedLang = store.gget('mq:lang', null);
  var L = qs.lang === 'en' || qs.lang === 'ru' ? qs.lang : (savedLang === 'en' || savedLang === 'ru') ? savedLang : (docLang === 'en' ? 'en' : 'ru');
  // переключатель языка в меню: запоминаем выбор для всех игр и перезагружаем страницу без темы/уровня (откроется меню)
  function setLang(x) {
    store.gset('mq:lang', x);
    var q = []; Object.keys(qs).forEach(function (k) { if (k !== 'lang' && k !== 'topic' && k !== 'level') q.push(encodeURIComponent(k) + '=' + encodeURIComponent(qs[k])); });
    q.push('lang=' + x); location.replace(location.pathname + '?' + q.join('&') + location.hash);
  }
  document.documentElement.lang = L;
  function t(ru, en) { return L === 'en' ? (en == null ? ru : en) : ru; }
  function tt(v) { return v == null ? '' : typeof v === 'string' ? v : t(v.ru, v.en); }
  var EMBED = location.pathname.indexOf('/games/') === 0;
  function embedded() { return EMBED || document.documentElement.classList.contains('rts-embed-root'); }
  var Gen = window.MQGen;

  var IC = {"home":"M224,120v96a8,8,0,0,1-8,8H160a8,8,0,0,1-8-8V164a4,4,0,0,0-4-4H108a4,4,0,0,0-4,4v52a8,8,0,0,1-8,8H40a8,8,0,0,1-8-8V120a16,16,0,0,1,4.69-11.31l80-80a16,16,0,0,1,22.62,0l80,80A16,16,0,0,1,224,120Z","pause":"M216,48V208a16,16,0,0,1-16,16H160a16,16,0,0,1-16-16V48a16,16,0,0,1,16-16h40A16,16,0,0,1,216,48ZM96,32H56A16,16,0,0,0,40,48V208a16,16,0,0,0,16,16H96a16,16,0,0,0,16-16V48A16,16,0,0,0,96,32Z","play":"M240,128a15.74,15.74,0,0,1-7.6,13.51L88.32,229.65a16,16,0,0,1-16.2.3A15.86,15.86,0,0,1,64,216.13V39.87a15.86,15.86,0,0,1,8.12-13.82,16,16,0,0,1,16.2.3L232.4,114.49A15.74,15.74,0,0,1,240,128Z","sound":"M160,32.25V223.69a8.29,8.29,0,0,1-3.91,7.18,8,8,0,0,1-9-.56l-65.57-51A4,4,0,0,1,80,176.16V79.84a4,4,0,0,1,1.55-3.15l65.57-51a8,8,0,0,1,10,.16A8.27,8.27,0,0,1,160,32.25ZM60,80H32A16,16,0,0,0,16,96v64a16,16,0,0,0,16,16H60a4,4,0,0,0,4-4V84A4,4,0,0,0,60,80Zm126.77,20.84a8,8,0,0,0-.72,11.3,24,24,0,0,1,0,31.72,8,8,0,1,0,12,10.58,40,40,0,0,0,0-52.88A8,8,0,0,0,186.74,100.84Zm40.89-26.17a8,8,0,1,0-11.92,10.66,64,64,0,0,1,0,85.34,8,8,0,1,0,11.92,10.66,80,80,0,0,0,0-106.66Z","mute":"M213.92,210.62a8,8,0,1,1-11.84,10.76L160,175.09v48.6a8.29,8.29,0,0,1-3.91,7.18,8,8,0,0,1-9-.56l-65.55-51A4,4,0,0,1,80,176.18V87.09L42.08,45.38A8,8,0,1,1,53.92,34.62Zm-27.21-55.46a8,8,0,0,0,11.29-.7,40,40,0,0,0,0-52.88,8,8,0,1,0-12,10.57,24,24,0,0,1,0,31.72A8,8,0,0,0,186.71,155.16Zm40.92-80.49a8,8,0,1,0-11.92,10.66,64,64,0,0,1,0,85.34,8,8,0,1,0,11.92,10.66,80,80,0,0,0,0-106.66ZM153,119.87a4,4,0,0,0,7-2.7V32.25a8.27,8.27,0,0,0-2.88-6.4,8,8,0,0,0-10-.16L103.83,59.33a4,4,0,0,0-.5,5.85ZM60,80H32A16,16,0,0,0,16,96v64a16,16,0,0,0,16,16H60a4,4,0,0,0,4-4V84A4,4,0,0,0,60,80Z","again":"M228,128a100,100,0,0,1-98.66,100H128a99.39,99.39,0,0,1-68.62-27.29,12,12,0,0,1,16.48-17.45,76,76,0,1,0-1.57-109c-.13.13-.25.25-.39.37L54.89,92H72a12,12,0,0,1,0,24H24a12,12,0,0,1-12-12V56a12,12,0,0,1,24,0V76.72L57.48,57.06A100,100,0,0,1,228,128Z","next":"M224.49,136.49l-72,72a12,12,0,0,1-17-17L187,140H40a12,12,0,0,1,0-24H187L135.51,64.48a12,12,0,0,1,17-17l72,72A12,12,0,0,1,224.49,136.49Z","star":"M234.29,114.85l-45,38.83L203,211.75a16.4,16.4,0,0,1-24.5,17.82L128,198.49,77.47,229.57A16.4,16.4,0,0,1,53,211.75l13.76-58.07-45-38.83A16.46,16.46,0,0,1,31.08,86l59-4.76,22.76-55.08a16.36,16.36,0,0,1,30.27,0l22.75,55.08,59,4.76a16.46,16.46,0,0,1,9.37,28.86Z","hint":"M176,232a8,8,0,0,1-8,8H88a8,8,0,0,1,0-16h80A8,8,0,0,1,176,232Zm40-128a87.55,87.55,0,0,1-33.64,69.21A16.24,16.24,0,0,0,176,186v6a16,16,0,0,1-16,16H96a16,16,0,0,1-16-16v-6a16,16,0,0,0-6.23-12.66A87.59,87.59,0,0,1,40,104.49C39.74,56.83,78.26,17.14,125.88,16A88,88,0,0,1,216,104Zm-32.11-9.34a57.6,57.6,0,0,0-46.56-46.55,8,8,0,0,0-2.66,15.78c16.57,2.79,30.63,16.85,33.44,33.45A8,8,0,0,0,176,104a9,9,0,0,0,1.35-.11A8,8,0,0,0,183.89,94.66Z","x":"M208.49,191.51a12,12,0,0,1-17,17L128,145,64.49,208.49a12,12,0,0,1-17-17L111,128,47.51,64.49a12,12,0,0,1,17-17L128,111l63.51-63.52a12,12,0,0,1,17,17L145,128Z","check":"M232.49,80.49l-128,128a12,12,0,0,1-17,0l-56-56a12,12,0,1,1,17-17L96,183,215.51,63.51a12,12,0,0,1,17,17Z","menu":"M228,128a12,12,0,0,1-12,12H40a12,12,0,0,1,0-24H216A12,12,0,0,1,228,128ZM40,76H216a12,12,0,0,0,0-24H40a12,12,0,0,0,0,24ZM216,180H40a12,12,0,0,0,0,24H216a12,12,0,0,0,0-24Z"};
  function icon(n, cls) { return '<svg viewBox="0 0 256 256" aria-hidden="true"' + (cls ? ' class="' + cls + '"' : '') + '><path d="' + IC[n] + '"/></svg>'; }
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function fmt(s) { return esc(s).replace(/(−?\d+)\/(\d+)/g, '<span class="mq-frac"><i>$1</i><i>$2</i></span>'); }
  function onBody(fn) { if (document.body) fn(); else addEventListener('DOMContentLoaded', fn); }

  /* ---------- время: пауза и стоп-кадр ---------- */
  var pn = performance.now.bind(performance), dn = Date.now, rRAF = window.requestAnimationFrame.bind(window), rCAF = window.cancelAnimationFrame.bind(window),
    rST = window.setTimeout.bind(window), rCT = window.clearTimeout.bind(window), rSI = window.setInterval.bind(window);
  var frozen = 0, fAt = 0, off = 0, paused = false, nid = 0, rafMap = new Map(), heldR = new Map(), heldT = new Map(), anims = [];
  performance.now = function () { return (frozen ? fAt : pn()) - off; };
  Date.now = function () { return dn() - off - (frozen ? pn() - fAt : 0); };
  function queue(id, cb) { rafMap.set(id, rRAF(function (ts) { rafMap.delete(id); if (frozen) { heldR.set(id, cb); return; } cb(ts - off); })); }
  window.requestAnimationFrame = function (cb) { var id = ++nid; queue(id, cb); return id; };
  window.cancelAnimationFrame = function (id) { var r = rafMap.get(id); if (r != null) rCAF(r); rafMap.delete(id); heldR.delete(id); };
  window.setTimeout = function (fn, ms) { var a = [].slice.call(arguments, 2), id; id = rST(function () { if (frozen) { heldT.set(id, function () { typeof fn === 'function' ? fn.apply(null, a) : 0; }); return; } if (typeof fn === 'function') fn.apply(null, a); }, ms); return id; };
  window.clearTimeout = function (id) { rCT(id); heldT.delete(id); };
  window.setInterval = function (fn, ms) { var a = [].slice.call(arguments, 2); return rSI(function () { if (!frozen && typeof fn === 'function') fn.apply(null, a); }, ms); };
  function freeze() { if (frozen++ === 0) fAt = pn(); }
  function thaw() { if (frozen === 0 || --frozen > 0) return; off += pn() - fAt; heldR.forEach(function (cb, id) { queue(id, cb); }); heldR.clear(); var ts = []; heldT.forEach(function (f) { ts.push(f); }); heldT.clear(); ts.forEach(function (f) { rST(f, 0); }); }
  function hitstop(ms) { freeze(); return new Promise(function (res) { rST(function () { thaw(); res(); }, ms || 70); }); }

  var pauseView = null, pauseBtn = null;
  function setPause(p) {
    if (p === paused) return;
    if (p) { if (document.querySelector('.mq-sheetwrap')) return; paused = true; freeze();
      anims = document.getAnimations ? document.getAnimations().filter(function (a) { return a.playState === 'running'; }) : []; anims.forEach(function (a) { try { a.pause(); } catch (e) {} });
      pauseView = el('div', 'mq-pause', '<div><b>' + t('Пауза', 'Paused') + '</b><span>' + t('Нажми сюда, P или Esc', 'Click here, P or Esc') + '</span></div>');
      pauseView.onclick = function () { setPause(false); }; document.body.appendChild(pauseView);
    } else { paused = false; if (pauseView) pauseView.remove(); pauseView = null; anims.forEach(function (a) { try { a.play(); } catch (e) {} }); anims = []; thaw(); }
    if (pauseBtn) { pauseBtn.innerHTML = icon(paused ? 'play' : 'pause'); pauseBtn.setAttribute('aria-label', paused ? t('Продолжить', 'Resume') : t('Пауза', 'Pause')); }
  }
  addEventListener('keydown', function (e) {
    if (e.key === 'p' || e.key === 'P' || e.key === 'з' || e.key === 'З' || e.key === 'Escape') {
      if (e.target && /INPUT|TEXTAREA/.test(e.target.tagName)) return;
      if (document.querySelector('.mq-sheetwrap')) return;
      setPause(!paused); e.preventDefault(); e.stopImmediatePropagation(); return;
    }
    if (paused) { e.stopImmediatePropagation(); e.preventDefault(); }
  }, true);
  ['pointerdown', 'pointerup', 'click', 'touchstart', 'mousedown', 'mouseup', 'wheel'].forEach(function (ty) {
    addEventListener(ty, function (e) { if (paused && !(e.target.closest && e.target.closest('.mq-bar,.mq-pause'))) { e.stopImmediatePropagation(); if (e.cancelable) e.preventDefault(); } }, { capture: true, passive: false });
  });
  document.addEventListener('visibilitychange', function () { if (document.hidden && started) setPause(true); });

  /* ---------- звук: маленький синтезатор, по умолчанию выключен ---------- */
  var ac = null, soundOn = store.gget('mg-sound', '0') === '1';
  function audio() { if (!soundOn) return null; try { if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)(); if (ac.state !== 'running') ac.resume(); } catch (e) { ac = null; } return ac; }
  addEventListener('pointerdown', audio, true);
  function tone(f, d, v, delay, type, f2) {
    var a = audio(); if (!a) return; var t0 = a.currentTime + (delay || 0), o = a.createOscillator(), g = a.createGain();
    o.type = type || 'triangle'; o.frequency.setValueAtTime(f, t0); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + d);
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(v || .12, t0 + .01); g.gain.exponentialRampToValueAtTime(.0001, t0 + d);
    o.connect(g).connect(a.destination); o.start(t0); o.stop(t0 + d + .02);
  }
  function noise(d, v, hp) {
    var a = audio(); if (!a) return; var b = a.createBuffer(1, a.sampleRate * d | 0, a.sampleRate), ch = b.getChannelData(0);
    for (var i = 0; i < ch.length; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / ch.length);
    var s = a.createBufferSource(), g = a.createGain(), f = a.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = hp || 800;
    g.gain.value = v || .08; s.buffer = b; s.connect(f).connect(g).connect(a.destination); s.start();
  }
  var SFX = {
    ok: function (k) { var b = 523 * Math.pow(2, Math.min(k || 0, 12) / 12); tone(b, .1, .12); tone(b * 1.5, .16, .12, .07); },
    bad: function () { tone(220, .22, .1, 0, 'square', 110); },
    tick: function () { tone(1200, .03, .05, 0, 'square'); },
    pop: function () { tone(500, .08, .12, 0, 'sine', 900); },
    whoosh: function () { noise(.25, .06, 1200); },
    thud: function () { tone(140, .18, .2, 0, 'sine', 50); noise(.08, .05, 300); },
    stamp: function () { tone(90, .12, .22, 0, 'sine', 45); noise(.06, .08, 500); },
    combo: function () { [659, 784, 988].forEach(function (f, i) { tone(f, .14, .1, i * .06); }); },
    win: function () { [523, 659, 784, 1047, 1319].forEach(function (f, i) { tone(f, .3, .11, i * .09); }); }
  };
  function sfx(n, k) { if (soundOn && SFX[n]) try { SFX[n](k); } catch (e) {} }

  /* ---------- панель: домой, пауза, звук ---------- */
  var started = false;
  function bar() {
    var k = el('div', 'mq-bar ' + POS);
    if (!embedded()) { var h = el('a', 'mq-home', icon('home')); h.href = '../index.html'; h.title = t('Все игры', 'All games'); h.setAttribute('aria-label', h.title); k.appendChild(h); }
    pauseBtn = el('button', '', icon('pause')); pauseBtn.type = 'button'; pauseBtn.title = t('Пауза (P)', 'Pause (P)'); pauseBtn.setAttribute('aria-label', t('Пауза', 'Pause'));
    pauseBtn.onclick = function (e) { e.stopPropagation(); setPause(!paused); }; k.appendChild(pauseBtn);
    var sb = el('button', '', icon(soundOn ? 'sound' : 'mute')); sb.type = 'button'; sb.setAttribute('aria-pressed', String(soundOn)); sb.title = t('Звук', 'Sound'); sb.setAttribute('aria-label', sb.title);
    sb.onclick = function (e) { e.stopPropagation(); soundOn = !soundOn; store.gset('mg-sound', soundOn ? '1' : '0'); sb.innerHTML = icon(soundOn ? 'sound' : 'mute'); sb.setAttribute('aria-pressed', String(soundOn)); if (soundOn) { audio(); sfx('pop'); } };
    k.appendChild(sb); document.body.appendChild(k);
    document.body.appendChild(el('div', 'mq-grain'));
    document.body.classList.add('mq'); if (embedded()) document.documentElement.classList.add('mq-embed');
  }
  onBody(bar);

  /* ---------- частицы: обрезки цветной бумаги ---------- */
  var cv = null, cx = null, parts = [], running = false, COLS = ['#FF48B0', '#0068A8', '#FFE800', '#00A95C', '#1F1D24'];
  function fxInit() { if (cv) return; cv = el('canvas'); cv.id = 'mq-fx'; document.body.appendChild(cv); cx = cv.getContext('2d'); size(); addEventListener('resize', size); }
  function size() { var d = Math.min(devicePixelRatio || 1, 2); cv.width = innerWidth * d; cv.height = innerHeight * d; cx.setTransform(d, 0, 0, d, 0, 0); }
  function burst(x, y, n, cols) {
    fxInit(); cols = cols || COLS; n = n || 26;
    for (var i = 0; i < n; i++) { var a = Math.random() * 6.283, s = 3 + Math.random() * 8;
      parts.push({ x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 4, l: 1, r: 4 + Math.random() * 6, c: cols[i % cols.length], rot: Math.random() * 6, vr: (Math.random() - .5) * .4, k: i % 3 }); }
    if (!running) { running = true; rRAF(loop); }
  }
  function loop() {
    cx.clearRect(0, 0, innerWidth, innerHeight); var k = 0;
    for (var i = 0; i < parts.length; i++) { var p = parts[i]; p.x += p.vx; p.y += p.vy; p.vy += .3; p.vx *= .985; p.rot += p.vr; p.l -= .017;
      if (p.l > 0) { parts[k++] = p; cx.save(); cx.globalAlpha = Math.min(1, p.l * 2); cx.translate(p.x, p.y); cx.rotate(p.rot); cx.fillStyle = p.c; cx.globalCompositeOperation = 'multiply';
        if (p.k === 0) cx.fillRect(-p.r, -p.r * .6, p.r * 2, p.r * 1.2); else if (p.k === 1) { cx.beginPath(); cx.arc(0, 0, p.r * .8, 0, 6.283); cx.fill(); } else { cx.beginPath(); cx.moveTo(0, -p.r); cx.lineTo(p.r, p.r); cx.lineTo(-p.r, p.r); cx.fill(); }
        cx.restore(); } }
    parts.length = k; if (k) rRAF(loop); else { running = false; cx.clearRect(0, 0, innerWidth, innerHeight); }
  }
  function float(x, y, text, bad) { var d = el('div', 'mq-float' + (bad ? ' bad' : '')); d.textContent = text; d.style.left = x + 'px'; d.style.top = y + 'px'; document.body.appendChild(d); rST(function () { d.remove(); }, 950); }
  function callout(text) { var d = el('div', 'mq-callout'); d.textContent = text; document.body.appendChild(d); rST(function () { d.remove(); }, 1300); }
  var shakeTarget = null;
  function shake(power) {
    var tg = shakeTarget || document.querySelector('[data-mq-shake]') || document.body.firstElementChild; if (!tg || !tg.animate) return; power = power || 8;
    var f = []; for (var i = 0; i < 8; i++) { var k = 1 - i / 8; f.push({ transform: 'translate(' + ((Math.random() - .5) * 2 * power * k).toFixed(1) + 'px,' + ((Math.random() - .5) * 2 * power * k).toFixed(1) + 'px)' }); }
    f.push({ transform: 'none' }); tg.animate(f, { duration: 320, easing: 'linear' });
  }

  /* ---------- серия и множитель ---------- */
  var streak = 0, bestStreak = 0, badge = null, roundCorrect = 0, roundTotal = 0;
  var WORDS = { 3: t('Серия ×3', 'Streak ×3'), 5: t('Горячо! ×5', 'On fire! ×5'), 8: t('Неудержимо ×8', 'Unstoppable ×8'), 12: t('Легенда ×12', 'Legend ×12'), 20: t('Мастер ×20', 'Master ×20') };
  function mult() { return Math.min(4, 1 + Math.floor(streak / 3)); }
  function showBadge(pop) {
    if (document.body.hasAttribute('data-no-streak')) return;
    if (!badge) { badge = el('div', 'mq-streak'); document.body.appendChild(badge); }
    var inStep = streak % 3, m = mult(), h = '<b>×' + m + '</b>' + t('серия ', 'streak ') + streak + (m < 4 ? '<span class="bar"><i class="' + (inStep >= 1 ? 'on' : '') + '"></i><i class="' + (inStep >= 2 ? 'on' : '') + '"></i><i></i></span>' : '');
    badge.innerHTML = h; badge.classList.toggle('on', streak >= 2); if (pop && streak >= 2) { badge.classList.remove('pop'); void badge.offsetWidth; badge.classList.add('pop'); }
  }
  function good(x, y, o) {
    o = o || {}; streak++; roundCorrect++; roundTotal++; if (streak > bestStreak) bestStreak = streak;
    var m = mult(), pts = Math.round((o.points || 10) * m);
    if (x == null) { x = innerWidth / 2; y = innerHeight * .45; }
    burst(x, y, streak >= 5 ? 40 : 24); if (!o.silent) float(x, y - 10, '+' + pts);
    sfx('ok', streak);
    if (WORDS[streak]) { callout(WORDS[streak]); sfx('combo'); rST(function () { burst(innerWidth * .3, innerHeight * .32, 30); burst(innerWidth * .7, innerHeight * .32, 30); }, 120); }
    showBadge(true); return { streak: streak, mult: m, points: pts };
  }
  var explainEl = null, explainT = 0;
  function bad(x, y, o) {
    o = o || {}; streak = 0; roundTotal++; showBadge(); sfx('bad'); shake(o.power || 7);
    var v = el('div', 'mq-miss'); document.body.appendChild(v); rST(function () { v.remove(); }, 520);
    if (x != null && o.mark !== false) float(x, y, o.mark || '✕', true);
    if (o.explain || o.answer != null) {
      if (explainEl) explainEl.remove(); rCT(explainT);
      explainEl = el('div', 'mq-explain', (o.answer != null ? '<b>' + fmt(o.answer) + '</b>' : '') + (o.explain ? '<span>' + fmt(o.explain) + '</span>' : ''));
      document.body.appendChild(explainEl); var e2 = explainEl;
      explainT = rST(function () { e2.classList.add('out'); rST(function () { e2.remove(); }, 320); }, o.ms || 2600);
    }
  }
  function resetRound() { roundCorrect = 0; roundTotal = 0; streak = 0; bestStreak = 0; showBadge(); }

  /* ---------- меню «обложка» ---------- */
  var TOPIC_HINT = { add: '24 + 17', sub: '40 − 13', mul: '6 × 7', div: '42 ÷ 6', mix: t('все четыре', 'all four'), frac: '3/4 + 1/8', pct: t('20% от 150', '20% of 150'), eq: '3x + 5 = 20' };
  var LV = [t('Лёгкий', 'Easy'), t('Средний', 'Medium'), t('Сложный', 'Hard')];
  var menuCfg = null, state = { topic: null, level: 0 };
  function topicLabel(id) { if (menuCfg && menuCfg.original && id === menuCfg.original.id) return tt(menuCfg.original); return Gen ? Gen.label(id, L) : id; }
  function validTopic(id) { if (!id) return false; if (menuCfg && menuCfg.original && id === menuCfg.original.id) return true; return (menuCfg && menuCfg.topics || (Gen ? Gen.TOPICS : [])).indexOf(id) >= 0; }
  function closeSheets() { document.querySelectorAll('.mq-sheetwrap').forEach(function (n) { n.remove(); }); }
  function start(topic, level) {
    state.topic = topic; state.level = level; started = true; resetRound(); store.set('menu', { t: topic, l: level });
    closeSheets(); menuCfg.onStart(topic, level);
  }
  function menu(cfg) {
    menuCfg = cfg; cfg.topics = cfg.topics || (Gen ? Gen.TOPICS.slice() : []);
    if (cfg.title) document.title = tt(cfg.title);
    var saved = store.get('menu', {});
    if (qs.topic && validTopic(qs.topic)) { onBody(function () { start(qs.topic, lvl >= 0 ? lvl : (saved.l != null ? saved.l : 0)); }); return; }
    if (qs.topic == null && lvl >= 0 && cfg.original) { onBody(function () { start(cfg.original.id, lvl); }); return; }
    onBody(function () { openMenu(); });
  }
  // у каждой игры своя «краска» обложки: тень листа, кнопка старта, наклейка рекорда
  var ACCENT = { pond: 'ok', courier: 'blue', konfety: 'pink', stable: 'yellow', nitro: 'pink', truck: 'yellow', robot: 'yellow', cookies: 'yellow', moon: 'blue', hoops: 'pink', teams: 'ok', safe: 'ok',
    keeper: 'ok', laser: 'blue', duel: 'pink', loot: 'blue', triples: 'pink', flip: 'yellow', lab: 'ok', vesy: 'yellow', tanks: 'ok', reactor: 'pink', koloda: 'pink', slope: 'blue' };
  function openMenu() {
    var cfg = menuCfg, saved = store.get('menu', {}), topic = validTopic(saved.t) ? saved.t : (cfg.original ? cfg.original.id : cfg.topics[0]), level = saved.l != null ? saved.l : (cfg.level || 0);
    if (state.topic) { topic = state.topic; level = state.level; }
    closeSheets(); setPause(false);
    var acc = cfg.accent || ACCENT[GAME] || 'blue';
    var w = el('div', 'mq-sheetwrap mq-menu acc-' + acc), sh = el('div', 'mq-sheet'); w.appendChild(sh); w.setAttribute('role', 'dialog'); w.setAttribute('aria-label', tt(cfg.title));
    var best = store.get('best', null);
    // обложка: настоящий кадр игры во всю панель, название на бумажной этикетке поверх
    var cover = el('div', 'mq-cover');
    var art = el('div', 'mq-art');
    if (cfg.art) { if (typeof cfg.art === 'string') art.innerHTML = cfg.art; else art.appendChild(cfg.art); }
    else { var im = new Image(); im.alt = ''; var tsrc = cfg.thumb || (L === 'en' ? 'thumb-en.webp' : 'thumb.webp'); im.onerror = function () { if (!cfg.thumb && L === 'en' && /thumb-en/.test(im.src)) im.src = 'thumb.webp'; else im.remove(); }; im.src = tsrc; art.appendChild(im); }
    cover.appendChild(art);
    cover.appendChild(el('div', 'mq-label', '<h1>' + esc(tt(cfg.title)) + '</h1>' + (cfg.intro ? '<p>' + tt(cfg.intro) + '</p>' : '')));
    if (best) cover.appendChild(el('div', 'mq-best', '<span>' + t('рекорд', 'best') + '</span><b>' + best.score + '</b>'));
    // бланк заказа: строки тем с примером, сложность, старт
    var pickEl = el('div', 'mq-pick');
    var lsw = el('div', 'mq-lang'); lsw.setAttribute('role', 'group'); lsw.setAttribute('aria-label', t('Язык', 'Language'));
    [['ru', 'RU'], ['en', 'EN']].forEach(function (p) { var b = el('button', '', p[1]); b.type = 'button'; b.lang = p[0]; b.setAttribute('aria-pressed', String(L === p[0]));
      b.onclick = function () { if (L !== p[0]) setLang(p[0]); }; lsw.appendChild(b); });
    pickEl.appendChild(lsw);
    pickEl.appendChild(el('h3', '', t('Что решаем', 'What to practise')));
    var tg = el('div', 'mq-rows'); tg.setAttribute('role', 'group');
    var list = (cfg.original ? [cfg.original.id] : []).concat(cfg.topics.filter(function (x) { return !cfg.original || x !== cfg.original.id; }));
    var hasOrig = !!cfg.original;
    list.forEach(function (id, i) {
      if (hasOrig && i === 1) tg.appendChild(el('div', 'mq-or', t('или другая тема', 'or pick another topic')));
      var orig = cfg.original && id === cfg.original.id, b = el('button', 'mq-row' + (orig ? ' orig' : ' gen'));
      b.type = 'button';
      b.innerHTML = '<i>' + (i < 9 ? '0' : '') + (i + 1) + '</i><span>' + esc(orig ? tt(cfg.original) : topicLabel(id)) + (orig ? '<em>' + t('урок', 'lesson') + '</em>' : '') + '</span><small>' + fmt(orig ? (cfg.original.hint ? tt(cfg.original.hint) : '') : TOPIC_HINT[id] || '') + '</small>';
      b.setAttribute('aria-pressed', String(id === topic)); b.onclick = function () { topic = id; tg.querySelectorAll('.mq-row').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); }); sfx('tick'); };
      tg.appendChild(b);
    });
    tg.classList.add(hasOrig ? 'chips' : 'flat');
    pickEl.appendChild(tg);
    var foot = el('div', 'mq-foot');
    if (cfg.levels !== false) {
      var lg = el('div', 'mq-levels'); lg.setAttribute('role', 'group'); lg.setAttribute('aria-label', t('Сложность', 'Level'));
      LV.forEach(function (name, i) { var b = el('button', '', '<span class="mq-lv"><i class="on"></i><i class="' + (i > 0 ? 'on' : '') + '"></i><i class="' + (i > 1 ? 'on' : '') + '"></i></span>' + name);
        b.type = 'button'; b.setAttribute('aria-pressed', String(i === level)); b.onclick = function () { level = i; lg.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); }); sfx('tick'); }; lg.appendChild(b); });
      foot.appendChild(lg);
    }
    var go = el('button', 'mq-btn mq-go big', esc(tt(cfg.play) || t('Играть', 'Play')) + icon('play')); go.type = 'button';
    go.onclick = function () { sfx('stamp'); start(topic, level); };
    foot.appendChild(go); pickEl.appendChild(foot);
    sh.appendChild(cover); sh.appendChild(pickEl);
    w.addEventListener('keydown', function (e) { if ((e.key === 'Enter' || e.key === ' ') && e.target === w) { e.preventDefault(); go.click(); } });
    document.body.appendChild(w); w.tabIndex = -1; w.focus({ preventScroll: true });
  }

  /* ---------- итоги раунда ---------- */
  function stars(c, n) { if (!n) return 1; var r = c / n; return r >= .9 ? 3 : r >= .7 ? 2 : 1; }
  function post(msg) { try { if (window.parent && window.parent !== window) window.parent.postMessage(msg, '*'); } catch (e) {} try { window.dispatchEvent(new CustomEvent('mq-result', { detail: msg })); } catch (e) {} }
  function result(o) {
    o = o || {}; var c = o.correct != null ? o.correct : roundCorrect, n = o.total != null ? o.total : roundTotal, st = o.stars != null ? o.stars : stars(c, n), sc = o.score != null ? o.score : c;
    var msg = { type: 'rts-game-result', game: GAME, topic: state.topic, level: LEVELS_ID[state.level] || 'easy', correct: c, total: n, stars: st };
    if (o.score != null) msg.score = o.score;
    post(msg);
    var best = store.get('best', null), rec = !best || sc > best.score; if (rec && sc > 0) store.set('best', { score: sc, topic: state.topic, level: state.level });
    sfx('win'); started = false;
    for (var i = 0; i < 4; i++) rST(function () { burst(innerWidth * (.2 + Math.random() * .6), innerHeight * (.2 + Math.random() * .3), 34); }, i * 170);
    closeSheets();
    var acc = (menuCfg && menuCfg.accent) || ACCENT[GAME] || 'blue';
    var w = el('div', 'mq-sheetwrap mq-result acc-' + acc), sh = el('div', 'mq-sheet');
    // штамп с итогом игры прямо поверх её сцены, под ним талон со звёздами, очками и кнопками
    var stamp = el('div', 'mq-stamp', '<span>' + esc(o.title || t('Раунд пройден', 'Round complete')) + '</span>'); w.appendChild(stamp);
    w.appendChild(sh);
    var starsH = '<div class="mq-stars">'; for (var k = 0; k < 3; k++) starsH += icon('star', k < st ? 'on' : '').replace('<svg', '<svg style="animation-delay:' + (.35 + k * .22) + 's"'); starsH += '</div>';
    var cover = el('div', 'mq-cover', starsH + '<div class="mq-score"><small>' + t('очки', 'score') + '</small>' + sc + '</div><div class="mq-stat">' + (o.text ? esc(o.text) : t('Верно ', 'Correct ') + c + t(' из ', ' of ') + n + (bestStreak > 2 ? t(' · лучшая серия ', ' · best streak ') + bestStreak : '')) +
      (rec && sc > 0 && best ? ' <span class="mq-new">' + t('Новый рекорд', 'New best') + '</span>' : '') + '</div>');
    var pickEl = el('div', 'mq-pick');
    function btn(cls, label, ic, fn) { var b = el('button', 'mq-btn ' + cls, esc(label) + (ic ? icon(ic) : '')); b.type = 'button'; b.onclick = function () { sfx('stamp'); fn(); }; pickEl.appendChild(b); return b; }
    var main = btn('mq-go', t('Ещё раз', 'Again'), 'again', function () { closeSheets(); started = true; resetRound(); (o.onAgain || function () { menuCfg.onStart(state.topic, state.level); })(); });
    if (o.onNext || state.level < 2) btn('paper', o.nextLabel || t('Сложнее', 'Harder'), 'next', function () { closeSheets(); started = true; resetRound(); if (o.onNext) o.onNext(); else { state.level++; store.set('menu', { t: state.topic, l: state.level }); menuCfg.onStart(state.topic, state.level); } });
    if (menuCfg) btn('paper', t('Другая тема', 'Change topic'), 'menu', openMenu);
    sh.appendChild(cover); sh.appendChild(pickEl); document.body.appendChild(w); w.tabIndex = -1; w.focus({ preventScroll: true });
    w.addEventListener('keydown', function (e) { if ((e.key === 'Enter' || e.key === ' ') && e.target === w) { e.preventDefault(); main.click(); } });
    return msg;
  }

  /* ---------- 3D: проверка WebGL, ограничение DPR, авто-снижение качества, загрузка ---------- */
  function webgl() { try { var c = document.createElement('canvas'); return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl'))); } catch (e) { return false; } }
  function noGL() {
    onBody(function () { closeSheets(); var w = el('div', 'mq-sheetwrap'), sh = el('div', 'mq-sheet');
      sh.innerHTML = '<div class="mq-cover"><h1>' + t('Нужна 3D-графика', '3D graphics needed') + '</h1><p>' + t('Этот браузер не может показать 3D (WebGL выключен). Попробуй Chrome, Edge или Firefox, или включи аппаратное ускорение в настройках браузера.', 'This browser cannot show 3D (WebGL is off). Try Chrome, Edge or Firefox, or turn on hardware acceleration in the browser settings.') + '</p></div><div class="mq-pick"></div>';
      if (!embedded()) { var a = el('a', 'mq-btn pink big', t('Другие игры', 'Other games')); a.href = '../index.html'; sh.lastChild.appendChild(a); }
      w.appendChild(sh); document.body.appendChild(w); });
  }
  function perf(renderer, onLow) {
    var maxDpr = Math.min(devicePixelRatio || 1, 1.75); renderer.setPixelRatio(maxDpr);
    var last = 0, slow = 0, low = false, frames = 0, acc = 0;
    function tick(ts) { if (low) return; if (last && !paused && !frozen) { var dt = ts - last; if (dt < 250) { acc += dt; frames++; if (acc > 1000) { var fps = frames * 1000 / acc; slow = fps < 40 ? slow + 1 : 0; acc = 0; frames = 0;
            if (slow >= 3) { low = true; renderer.setPixelRatio(1); try { onLow && onLow(); } catch (e) {} return; } } } } last = ts; rRAF(tick); }
    rRAF(tick); return { get low() { return low; } };
  }
  var loadEl = null;
  function loading(p, label) {
    if (p === false || p >= 1) { if (loadEl) { var l = loadEl; loadEl = null; l.style.opacity = '0'; rST(function () { l.remove(); }, 300); } return; }
    onBody(function () { if (!loadEl) { loadEl = el('div', 'mq-loading', '<div><b>' + t('Печатаем…', 'Printing…') + '</b><span class="track"><i></i></span><span class="lbl"></span></div>'); document.body.appendChild(loadEl); }
      loadEl.querySelector('i').style.transform = 'scaleX(' + Math.max(.04, p || 0) + ')'; if (label) loadEl.querySelector('.lbl').textContent = label; });
  }

  window.MQ = {
    GAME: GAME, L: L, setLang: setLang, t: t, tt: tt, params: { topic: qs.topic || null, level: lvl >= 0 ? lvl : null, lang: qs.lang || null }, qs: qs, store: store, Gen: Gen,
    embedded: embedded, icon: icon, fmt: fmt, esc: esc, menu: menu, openMenu: openMenu, state: state, topicLabel: topicLabel, LEVELS: LV,
    good: good, bad: bad, burst: burst, float: float, callout: callout, shake: shake, hitstop: hitstop, sfx: sfx, result: result, stars: stars,
    pause: setPause, get paused() { return paused; }, get streak() { return streak; }, get mult() { return mult(); }, resetRound: resetRound,
    set shakeTarget(v) { shakeTarget = v; }, sound: function () { return soundOn; }, autoplay: null, webgl: webgl, noGL: noGL, perf: perf, loading: loading,
    make: function (topic, level, opts) { opts = opts || {}; opts.lang = opts.lang || L; return Gen.make(topic || state.topic, level == null ? state.level : level, opts); }
  };
})();
