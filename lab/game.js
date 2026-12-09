/* Лаборатория. Урок «Концентрация»: собери уравнение из карточек (соль / раствор = доля), реши его и
   отмерь x: держи кнопку, пока весы не покажут нужную массу, потом «Анализ». В остальных темах отмерь
   ровно ответ примера. Ошибка показывает решение по шагам, можно поправить и проверить снова. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { C, toon, flat, setup, blob, canvasTex } from './assets/riso.js';

const T = MQ.t, $ = id => document.getElementById(id), G = MQ.Gen, R = G.R, pick = G.pick;
if (!MQ.webgl()) MQ.noGL(); else main();

function main() {
  const cv = $('c'), sign = $('sign');
  const { renderer, scene, effect, refreshDots } = setup(cv, { fogNear: 40, fogFar: 90, thickness: .0065 });
  const cam = new THREE.PerspectiveCamera(34, 1, .1, 200);
  let camK = 1;
  function fit() { renderer.setSize(innerWidth, innerHeight, false); refreshDots(); const a = innerWidth / innerHeight; camK = Math.max(1, 1.7 / a); cam.aspect = a; cam.updateProjectionMatrix(); }
  addEventListener('resize', fit); fit();
  MQ.perf(renderer, refreshDots);
  $('lblDots').textContent = T('Пробы', 'Tests'); $('lblScore').textContent = T('Очки', 'Score');

  // ---------- стол, стена, полки ----------
  const BX = 4.4;
  const bench = new THREE.Mesh(new THREE.BoxGeometry(40, 1, 9), toon(C.paper2)); bench.position.set(0, -.5, 0); scene.add(bench);
  const edge = new THREE.Mesh(new THREE.BoxGeometry(40, .3, .3), toon(C.ink, { noOutline: true })); edge.position.set(0, -.15, 4.5); scene.add(edge);
  const EL = 'H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar K Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn Ga Ge As Se Br Kr'.split(' ');
  const poster = canvasTex(1024, 512, (g, w, h) => {
    g.fillStyle = '#F2EFE6'; g.fillRect(0, 0, w, h);
    EL.forEach((e, i) => { const x = 40 + (i % 12) * 80, y = 60 + Math.floor(i / 12) * 110; g.globalCompositeOperation = 'multiply'; g.fillStyle = ['#9DC3DD', '#FFB3DB', '#FFF27A'][i % 3]; g.fillRect(x, y, 70, 92);
      g.globalCompositeOperation = 'source-over'; g.strokeStyle = '#1F1D24'; g.lineWidth = 4; g.strokeRect(x, y, 70, 92); g.fillStyle = '#1F1D24'; g.font = '400 30px "Dela Gothic One"'; g.textAlign = 'center'; g.fillText(e, x + 35, y + 58); });
  });
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(22, 11), flat(0xffffff, { map: poster })); wall.position.set(-1, 7, -9); scene.add(wall);
  const flaskG = new THREE.LatheGeometry([[0, 0], [.55, 0], [.62, .1], [.2, 1.1], [.18, 1.5], [0, 1.5]].map(p => new THREE.Vector2(p[0], p[1])), 14);
  for (const y of [1.6, 4.3]) {
    const s = new THREE.Mesh(new THREE.BoxGeometry(7, .16, 1.6), toon(C.ink)); s.position.set(-7.5, y, -4); scene.add(s);
    for (let i = 0; i < 5; i++) { const f = new THREE.Mesh(flaskG, toon([C.pink, C.blue, C.yellow, C.green][(i + (y > 2 ? 2 : 0)) % 4])); f.position.set(-10.2 + i * 1.35, y + .08, -4); scene.add(f); }
  }
  // ---------- весы, стакан, жидкость ----------
  const scaleBox = new THREE.Mesh(new RoundedBoxGeometry(4.8, .8, 4, 2, .12), toon(C.blue)); scaleBox.position.set(BX, .4, 0); scene.add(scaleBox);
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.2, .2, 32), toon(C.paper2)); plate.position.set(BX, .9, 0); scene.add(plate);
  const coilM = toon(C.ink); const coil = new THREE.Mesh(new THREE.TorusGeometry(1.7, .09, 8, 36), coilM); coil.rotation.x = Math.PI / 2; coil.position.set(BX, 1.06, 0); scene.add(coil);
  const RAD = 1.65, HT = 5.2, Y0 = 1.1;
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(RAD, RAD, HT, 36, 1, true), flat(0xffffff, { transparent: true, opacity: .25, side: THREE.DoubleSide, depthWrite: false, noOutline: false }));
  glass.material.userData.outlineParameters = { thickness: .0065 }; glass.position.set(BX, Y0 + HT / 2, 0); glass.renderOrder = 3; scene.add(glass);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(RAD, .06, 6, 36), toon(C.ink, { noOutline: true })); rim.rotation.x = Math.PI / 2; rim.position.set(BX, Y0 + HT, 0); scene.add(rim);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(RAD, RAD, .08, 36), toon(C.ink, { noOutline: true })); base.position.set(BX, Y0 + .04, 0); scene.add(base);
  for (let i = 1; i < 10; i++) { const tk = new THREE.Mesh(new THREE.BoxGeometry(i % 5 ? .35 : .7, .05, .05), toon(C.ink, { noOutline: true })); tk.position.set(BX - .9 + (i % 5 ? .17 : 0), Y0 + .1 + i * (HT - .4) / 10, RAD + .02); scene.add(tk); }
  const liqM = toon(0x9DC3DD); const liq = new THREE.Mesh(new THREE.CylinderGeometry(RAD - .1, RAD - .1, 1, 36), liqM); liq.position.x = BX; scene.add(liq);
  // кран и струя
  const steel = toon(C.ink);
  const stand = new THREE.Mesh(new THREE.BoxGeometry(.3, 9, .3), steel); stand.position.set(BX + 3.2, 4.5, -1.4); scene.add(stand);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(3.4, .3, .3), steel); arm.position.set(BX + 1.6, 8.6, -1.4); scene.add(arm);
  const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(.22, .32, .8, 12), toon(C.pink)); nozzle.position.set(BX, 8.3, -.5); scene.add(nozzle);
  const armZ = new THREE.Mesh(new THREE.BoxGeometry(.3, .3, 1.2), steel); armZ.position.set(BX, 8.6, -.95); scene.add(armZ);
  const streamM = flat(C.blue); const stream = new THREE.Mesh(new THREE.CylinderGeometry(.09, .07, 1, 8), streamM); stream.visible = false; scene.add(stream);
  const grainM = flat(C.paper2), grains = [];
  for (let i = 0; i < 28; i++) { const s = new THREE.Mesh(new THREE.BoxGeometry(.09, .09, .09), grainM); s.visible = false; s.userData.o = i; scene.add(s); grains.push(s); }
  const steamM = flat(C.paper, { transparent: true, opacity: .9 }); steamM.userData.outlineParameters = { thickness: .004 };
  const steam = []; for (let i = 0; i < 14; i++) { const s = new THREE.Mesh(new THREE.SphereGeometry(.35, 10, 8), steamM); s.visible = false; scene.add(s); steam.push(s); }
  const crystals = []; for (let i = 0; i < 12; i++) { const m = new THREE.Mesh(new THREE.OctahedronGeometry(.32, 0), toon(i % 2 ? C.yellow : C.pink)); m.visible = false; scene.add(m); crystals.push(m); }
  const sh = blob(3.2); sh.position.set(BX, .02, .3); scene.add(sh);

  // ---------- HTML ----------
  const V = new THREE.Vector3();
  const P = { x: 0, y: 0 };
  function toScreen(x, y, z) { V.set(x, y, z).project(cam); P.x = (V.x + 1) / 2 * innerWidth; P.y = (1 - V.y) / 2 * innerHeight; return P; }
  function showSign(html) { sign.classList.add('swap'); setTimeout(() => { sign.innerHTML = html; sign.style.fontSize = sign.textContent.length > 18 ? 'clamp(20px,3.6vh,34px)' : ''; sign.classList.remove('swap'); }, 120); }
  const dec = v => String(+(+v).toFixed(3)).replace('.', MQ.L === 'en' ? '.' : ',');
  const gr = T(' г', ' g');

  // ---------- анимации ----------
  const tw = [], ease = t => t < .5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
  const tween = (d, fn, wait = 0) => new Promise(res => tw.push({ t: -wait, d, fn, res }));
  const wait = ms => new Promise(r => setTimeout(r, ms));

  // ---------- задачи урока ----------
  const KINDS = [['w', 'w', 'h', 'w', 'h'], ['w', 'h', 's', 'h', 's'], ['h', 's', 'm', 's', 'm']];
  function genConc(k) {
    for (let g = 0; g < 400; g++) {
      let m, p, t, q = 0, X;
      if (k === 'w') { p = pick([10, 12, 15, 20, 25, 30, 40]); t = pick([5, 6, 8, 10, 12, 15, 20, 25]); m = pick([100, 120, 150, 160, 200, 240, 250, 300]); if (t >= p) continue; const S = m * p / 100, M = 100 * S / t; X = M - m; if (S % 1 || M % 1 || M > 640) continue; }
      else if (k === 'h') { p = pick([4, 5, 6, 8, 10, 12, 15]); t = pick([8, 10, 12, 15, 20, 24, 25, 30]); m = pick([150, 200, 240, 300, 360, 400, 450, 500]); if (t <= p) continue; const S = m * p / 100, M = 100 * S / t; X = m - M; if (S % 1 || M % 1 || M < 60) continue; }
      else if (k === 's') { p = pick([5, 10, 15, 20]); t = pick([10, 20, 25, 40, 50]); m = pick([90, 100, 120, 150, 160, 180, 200, 240, 300]); if (t <= p) continue; X = m * (t - p) / (100 - t); if (X % 1 || X > 160 || (m * p / 100) % 1) continue; }
      else { q = pick([30, 40, 50]); p = pick([5, 10, 15, 20]); t = pick([15, 20, 25, 30, 35]); m = pick([100, 120, 150, 200, 240, 300]); if (!(p < t && t < q)) continue; X = m * (t - p) / (q - t); if (X % 1 || X > 400 || (m * p / 100) % 1) continue; }
      const S = m * p / 100;
      return { mode: 'conc', k, m, p, t, q, S, X, M: k === 'h' ? m - X : m + X, d: t / 100, dq: q / 100 };
    }
    return genConc('w');
  }
  function concText(c) {
    const a = T('В стакане <b>' + c.m + ' г</b> солёной воды, соли в ней <b>' + c.p + '%</b>. ', 'The beaker holds <b>' + c.m + ' g</b> of salt water that is <b>' + c.p + '%</b> salt. ');
    return a + ({ w: T('Сколько воды долить, чтобы стало <b>' + c.t + '%</b>?', 'How much water should you add to make it <b>' + c.t + '%</b>?'),
      h: T('Сколько воды выпарить, чтобы стало <b>' + c.t + '%</b>?', 'How much water must boil off to make it <b>' + c.t + '%</b>?'),
      s: T('Сколько соли досыпать, чтобы стало <b>' + c.t + '%</b>?', 'How much salt should you add to make it <b>' + c.t + '%</b>?'),
      m: T('Сколько раствора с солью <b>' + c.q + '%</b> влить, чтобы стало <b>' + c.t + '%</b>?', 'How much <b>' + c.q + '%</b> salt water should you pour in to make it <b>' + c.t + '%</b>?') })[c.k];
  }
  // уравнение: числитель / знаменатель = доля
  const SHAPE = { w: [['s'], ['m', '+ x']], h: [['s'], ['m', '− x']], s: [['s', '+ x'], ['m', '+ x']], m: [['s', '+', 'q', '· x'], ['m', '+ x']] };
  const ORDER = { w: ['s', 'm', 't'], h: ['s', 'm', 't'], s: ['s', 'm', 't'], m: ['s', 'q', 'm', 't'] };
  const need = c => ({ s: String(c.S), m: String(c.m), t: dec(c.d), q: dec(c.dq) });
  function eqText(c) { const n = need(c), sh = SHAPE[c.k], f = a => a.map(v => /^[smqt]$/.test(v) ? n[v] : v).join(' ');
    return (sh[0].length > 1 ? '(' + f(sh[0]) + ')' : f(sh[0])) + ' / (' + f(sh[1]) + ') = ' + n.t; }
  function solveText(c) {
    const D = dec(c.d), dm = +(c.d * c.m).toFixed(3);
    if (c.k === 'w') return c.S + ' ÷ ' + D + ' = ' + c.M + T(' г раствора, x = ', ' g of solution, x = ') + c.M + ' − ' + c.m + ' = ' + c.X;
    if (c.k === 'h') return c.S + ' ÷ ' + D + ' = ' + c.M + T(' г раствора, x = ', ' g of solution, x = ') + c.m + ' − ' + c.M + ' = ' + c.X;
    if (c.k === 's') return c.S + ' + x = ' + dec(dm) + ' + ' + D + 'x, ' + dec(1 - c.d) + 'x = ' + dec(dm - c.S) + ', x = ' + c.X;
    return c.S + ' + ' + dec(c.dq) + 'x = ' + dec(dm) + ' + ' + D + 'x, ' + dec(c.dq - c.d) + 'x = ' + dec(dm - c.S) + ', x = ' + c.X;
  }

  // ---------- задачи из генератора ----------
  function genNum(t, l) {
    for (let g = 0; g < 60; g++) {
      const p = MQ.make(t, l, t === 'frac' ? {} : { int: true, min: 1 });
      const D = p.af && p.af.d > 1 ? p.af.d : 1; if (D > 12 || !(p.a > 0)) continue;
      const vals = p.choices.map(c => G.parse(c)).filter(isFinite), cap = Math.max(1, Math.max.apply(null, vals) * 1.35);
      return { mode: 'num', q: p.q, ans: p.ans, explain: p.explain, p, D, n0: 0, target: Math.round(p.a * D), cap: Math.ceil(cap * D), hard: Math.log10(Math.abs(p.a) + 1) * 4 + p.q.length * .3 + D * .4 };
    }
    return genNum('add', 0);
  }
  const ask = q => q.indexOf('?') >= 0 ? q : q.indexOf('=') >= 0 ? q + ',  x = ?' : q + ' = ?';

  // ---------- состояние ----------
  let topic = 'conc', level = 0, list = [], idx = 0, prob = null, stage = 'idle', x = 0, fill = {}, score = 0, correct = 0, firstTry = true, marks = [], over = true, busy = false, hold = 0, holdT = 0, holdV = 0, acc = 0, glow = 0;
  const ROUNDN = () => topic === 'conc' ? 5 : 8;
  const reading = () => prob.mode === 'conc' ? (prob.k === 'h' ? prob.m - x : prob.m + x) : x;
  const capOf = () => prob.mode === 'conc' ? 720 : prob.cap; // шкала не зависит от ответа
  function readingText() { if (prob.mode === 'conc') return reading() + '<small>' + gr.trim() + '</small>'; const n = x, D = prob.D; return MQ.fmt(D === 1 ? String(n) : G.fs(G.fr(n, D))) + (D === 1 ? '' : '<small>' + T('л', 'L') + '</small>'); }
  function drawMarks() { $('dots').innerHTML = Array.from({ length: ROUNDN() }, (_, i) => '<i class="' + (marks[i] || '') + '"></i>').join(''); }

  function startRound(t, l) {
    topic = t; level = l; idx = 0; score = 0; correct = 0; marks = []; over = false; $('score').textContent = 0;
    list = t === 'conc' ? KINDS[l].map(genConc) : Array.from({ length: 8 }, () => genNum(t, l)).sort((a, b) => a.hard - b.hard);
    drawMarks(); next();
  }
  function next() {
    prob = list[idx]; firstTry = true; x = 0; fill = {}; busy = false; glow = 0; crystals.forEach(m => m.visible = false); $('gauge').style.display = 'none';
    if (prob.mode === 'conc') {
      $('task').innerHTML = '<small>' + T('Проба ', 'Test ') + (idx + 1) + T(' из ', ' of ') + ROUNDN() + '</small>' + concText(prob) + '<div class="hint" id="hint"></div>';
      showSign(T('Сделай ' + prob.t + '%', 'Make it ' + prob.t + '%'));
      stage = 'build'; drawEq(); drawTiles(); setHint();
      $('tip').textContent = T('Карточки по порядку: нажимай их или клавиши 1-7', 'Fill the gaps in order: click the cards or press 1-7');
    } else {
      $('task').innerHTML = '<small>' + T('Проба ', 'Test ') + (idx + 1) + T(' из ', ' of ') + ROUNDN() + '</small>' + (prob.D === 1 ? T('Отмерь ровно ответ: весы должны показать его.', 'Measure out exactly the answer: the scale has to show it.')
        : T('Налей ровно столько литров, сколько получится в ответе. Весы показывают, сколько налито.', 'Pour in exactly the answer, in litres. The scale shows how much is in the beaker.')) + '<div class="hint" id="hint"></div>';
      showSign(MQ.fmt(ask(prob.q)));
      $('eq').innerHTML = ''; $('tiles').innerHTML = ''; toPour();
    }
    show();
  }
  function setHint(h) { const e = $('hint'); if (e) e.innerHTML = h || (stage === 'build' ? T('Сначала соль: ' + prob.p + '% от ' + prob.m + ' г. ' + (prob.k === 'w' || prob.k === 'h' ? 'Её масса не меняется.' : ''), 'Salt first: ' + prob.p + '% of ' + prob.m + ' g. ' + (prob.k === 'w' || prob.k === 'h' ? 'That amount does not change.' : ''))
    : prob.mode === 'conc' ? T('Реши уравнение. Весы покажут ', 'Solve for x. The scale will show ') + '<b>' + prob.m + (prob.k === 'h' ? ' − x' : ' + x') + '</b>.' : ''); }

  // ---------- шаг 1: уравнение из карточек ----------
  const nextSlot = () => ORDER[prob.k].find(id => fill[id] == null);
  function drawEq(badIds) {
    const box = $('eq'); box.innerHTML = '';
    const cell = id => { const e = document.createElement('span'); e.className = 'slot' + (fill[id] != null ? ' on' : '') + (id === nextSlot() ? ' next' : '') + (badIds && badIds.indexOf(id) >= 0 ? ' bad' : '');
      e.textContent = fill[id] != null ? fill[id] : '?'; e.onclick = () => { if (stage !== 'build' || busy) return; fill[id] = null; MQ.sfx('tick'); drawEq(); drawTiles(); }; return e; };
    const part = arr => { const sp = document.createElement('span'); arr.forEach(a => sp.append(/^[smqt]$/.test(a) ? cell(a) : a)); return sp; };
    const sh = SHAPE[prob.k], fr = document.createElement('span'); fr.className = 'fr'; fr.append(part(sh[0]), part(sh[1]));
    box.append(fr, ' = ', cell('t'));
  }
  let tiles = [];
  function drawTiles() {
    const box = $('tiles'); box.innerHTML = '';
    if (!tiles.length || tiles.k !== prob) {
      const nd = Object.values(need(prob)), fakes = [String(prob.p), String(prob.t), dec(prob.p / 100), String(prob.m - prob.S), String(prob.X + prob.m)].filter((v, i, a) => nd.indexOf(v) < 0 && a.indexOf(v) === i);
      tiles = G.shuffle(nd.concat(G.shuffle(fakes).slice(0, 7 - nd.length))); tiles.k = prob;
    }
    const used = Object.values(fill).filter(v => v != null);
    tiles.forEach(v => { const b = document.createElement('button'); b.type = 'button'; b.className = 'mq-chip'; b.textContent = v; const i = used.indexOf(v); if (i >= 0) { used.splice(i, 1); b.disabled = true; } b.onclick = () => place(v); box.append(b); });
  }
  async function place(v) {
    if (stage !== 'build' || busy || MQ.paused) return;
    const id = nextSlot(); if (!id) return; fill[id] = v; MQ.sfx('pop'); drawEq(); drawTiles();
    if (nextSlot()) return;
    const nd = need(prob), bad = ORDER[prob.k].filter(k => fill[k] !== nd[k]);
    const r = $('eq').getBoundingClientRect();
    if (!bad.length) { MQ.sfx('combo'); MQ.float(r.left + r.width / 2, r.top, T('Верно!', 'Right!')); toPour(); return; }
    firstTry = false; busy = true; drawEq(bad);
    MQ.bad(r.left + r.width / 2, r.top, { answer: eqText(prob), explain: T('Соль: ' + prob.p + '% от ' + prob.m + ' = ' + prob.S + ' г. Раствор: ' + prob.m + (prob.k === 'h' ? ' − x' : ' + x') + '. ' + prob.t + '% = ' + dec(prob.d), 'Salt: ' + prob.p + '% of ' + prob.m + ' = ' + prob.S + ' g. Solution: ' + prob.m + (prob.k === 'h' ? ' − x' : ' + x') + '. ' + prob.t + '% = ' + dec(prob.d) + (prob.k === 's' ? T('. Соль и раствор растут на x.', '. Salt and solution both grow by x.') : prob.k === 'm' ? T('. В x г раствора ' + prob.q + '% соли: ' + dec(prob.dq) + 'x.', '. x g of ' + prob.q + '% solution holds ' + dec(prob.dq) + 'x g of salt.') : '')), ms: 4200 });
    await wait(900); bad.forEach(k => fill[k] = null); busy = false; drawEq(); drawTiles();
  }

  // ---------- шаг 2: отмерить ----------
  const ACT = { w: ['Лить воду', 'Add water'], h: ['Нагреть', 'Boil off'], s: ['Сыпать соль', 'Add salt'], m: ['Влить раствор', 'Pour in'] };
  function toPour() {
    stage = 'pour'; $('tiles').innerHTML = ''; setHint();
    const c = $('ctrl'); c.innerHTML = '';
    const main = document.createElement('button'), minus = document.createElement('button'), go = document.createElement('button');
    main.className = 'mq-btn pink big'; main.textContent = prob.mode === 'conc' ? T(ACT[prob.k][0], ACT[prob.k][1]) : T('Наливать', 'Pour');
    minus.className = 'mq-btn paper'; minus.textContent = '−'; minus.setAttribute('aria-label', T('Назад', 'Back'));
    go.className = 'mq-btn yellow'; go.textContent = T('Анализ', 'Test it');
    [[main, 1], [minus, -1]].forEach(([b, dir]) => {
      b.addEventListener('pointerdown', e => { e.preventDefault(); startHold(dir); });
      ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => b.addEventListener(ev, stopHold));
    });
    go.onclick = analyse;
    c.append(minus, main, go);
    $('tip').textContent = T('Держи кнопку или пробел. Стрелки ↑ ↓: по одному. Enter: анализ', 'Hold the button or Space. Arrows ↑ ↓: one at a time. Enter: test it');
  }
  function step(dir) {
    const lim = prob.mode === 'conc' ? (prob.k === 'h' ? prob.m - prob.S - 10 : capOf() - prob.m) : capOf();
    const nx = Math.max(0, Math.min(lim, x + dir)); if (nx !== x) { x = nx; show(); }
  }
  function startHold(dir) { if (stage !== 'pour' || busy || MQ.paused) return; if (hold === dir) return; hold = dir; holdT = 0; acc = 0; holdV = prob.mode === 'conc' ? 4 : 3; step(dir); MQ.sfx('tick'); }
  function stopHold() { hold = 0; }
  const vmax = () => prob.mode === 'conc' ? 70 : Math.max(4, capOf() / 2.4);

  function concNow() { const c = prob, salt = c.S + (c.k === 's' ? x : c.k === 'm' ? c.dq * x : 0); return 100 * salt / reading(); }
  async function analyse() {
    if (stage !== 'pour' || busy || MQ.paused) return;
    stopHold(); busy = true; MQ.sfx('stamp');
    const ok = prob.mode === 'conc' ? x === prob.X : x === prob.target, sp = toScreen(BX, Y0 + HT + .6, 0);
    if (prob.mode === 'conc') { const g = $('gauge'); g.innerHTML = T('Анализ: ', 'Result: ') + dec(+concNow().toFixed(1)) + '%'; g.style.display = 'block'; }
    if (ok) {
      stage = 'done'; if (firstTry) correct++; marks[idx] = firstTry ? 'on' : 'miss'; drawMarks();
      const r = MQ.good(sp.x, sp.y, { points: firstTry ? 10 : 5 }); score += r.points; $('score').textContent = score; MQ.hitstop(60);
      showSign(prob.mode === 'conc' ? 'x = ' + prob.X + gr : MQ.fmt(prob.q.indexOf('?') >= 0 ? prob.q.replace(/\?$/, '') + ' ' + prob.ans : prob.q.indexOf('=') >= 0 ? 'x = ' + prob.ans : prob.q + ' = ' + prob.ans));
      crystals.forEach((m, i) => { m.visible = true; const a = i / crystals.length * 6.283; m.userData.a = a; m.scale.setScalar(.01); });
      glow = 1;
      await tween(.6, k => { crystals.forEach((m, i) => { const a = m.userData.a, r2 = RAD + .6 + k * .9; m.position.set(BX + Math.cos(a) * r2, Y0 + HT * .55 + Math.sin(k * Math.PI) * 1.4 + (i % 3) * .4, Math.sin(a) * r2 * .6); m.scale.setScalar(.2 + k * .9); m.rotation.y += .2; }); });
      await wait(900);
      idx++; $('ctrl').innerHTML = ''; $('eq').innerHTML = '';
      if (idx >= ROUNDN()) return finish();
      next();
    } else {
      firstTry = false;
      if (prob.mode === 'conc') {
        const cn = concNow();
        MQ.bad(sp.x, sp.y, { answer: 'x = ' + prob.X + gr, explain: T('Получилось ' + dec(+cn.toFixed(1)) + '%, нужно ' + prob.t + '%. ', 'You got ' + dec(+cn.toFixed(1)) + '%, the target is ' + prob.t + '%. ') + solveText(prob), ms: 5200 });
        setHint(T('Поправь кнопками и проверь ещё раз.', 'Adjust with the buttons and test again.'));
      } else {
        MQ.bad(sp.x, sp.y, { answer: prob.ans, explain: prob.explain, ms: 4200 });
        setHint(T('Поправь кнопками и проверь ещё раз.', 'Adjust with the buttons and test again.'));
      }
      await wait(600); busy = false;
    }
  }
  function finish() {
    over = true; stage = 'idle'; $('task').innerHTML = ''; $('ctrl').innerHTML = ''; $('gauge').style.display = 'none';
    const n = ROUNDN(), k = correct / n;
    MQ.result({ correct, total: n, score, title: k >= .9 ? T('Профессор химии', 'Chief chemist') : k >= .6 ? T('Старший лаборант', 'Senior lab assistant') : T('Лаборант', 'Lab assistant') });
  }

  // ---------- клавиши ----------
  addEventListener('keydown', e => {
    if (over || MQ.paused) return;
    if (stage === 'pour') {
      if (e.key === ' ' && document.activeElement && document.activeElement.blur) document.activeElement.blur();
      if ((e.key === ' ' || e.key === 'ArrowUp') && !e.repeat) { if (e.key === ' ') startHold(1); else step(1); e.preventDefault(); }
      else if (e.key === 'ArrowDown' && !e.repeat) { step(-1); e.preventDefault(); }
      else if (e.key === 'Enter') { analyse(); e.preventDefault(); }
    } else if (stage === 'build' && /^[1-7]$/.test(e.key)) { const b = $('tiles').children[+e.key - 1]; if (b && !b.disabled) b.click(); }
  });
  addEventListener('keyup', e => { if (e.key === ' ') stopHold(); });
  MQ.autoplay = function () {
    if (over || busy || !prob || MQ.paused) return;
    if (stage === 'build') { const id = nextSlot(); if (id) place(need(prob)[id]); }
    else if (stage === 'pour') { const tgt = prob.mode === 'conc' ? prob.X : prob.target; if (x !== tgt) { x = tgt; show(); } else analyse(); }
  };

  // ---------- вид стакана ----------
  const COL0 = new THREE.Color(0x9DC3DD), COL1 = new THREE.Color(C.pink), YEL = new THREE.Color(C.yellow), tmp = new THREE.Color();
  function show() {
    if (!prob) return;
    const lv = Math.max(.02, Math.min(1, reading() / capOf())), h = lv * (HT - .3);
    liq.scale.y = h; liq.position.y = Y0 + .08 + h / 2;
    if (prob.mode === 'conc') liqM.color.copy(tmp.copy(COL0).lerp(COL1, Math.min(1, concNow() / 40))); else liqM.color.copy(YEL);
    $('mass').innerHTML = readingText();
  }

  // ---------- кадр ----------
  const clock = new THREE.Clock();
  renderer.setAnimationLoop(() => {
    const d = Math.min(clock.getDelta(), .2), now = performance.now() / 1000;
    for (let i = tw.length - 1; i >= 0; i--) { const q = tw[i]; q.t += d; if (q.t < 0) continue; const k = Math.min(q.t / q.d, 1); q.fn(ease(k)); if (k >= 1) { tw.splice(i, 1); q.res(); } }
    if (hold && stage === 'pour') { holdT += d; if (holdT > .3) { holdV = Math.min(vmax(), holdV * (1 + d * 2.2)); acc += holdV * d; while (acc >= 1) { acc -= 1; step(hold); } } }
    const k = prob && prob.mode === 'conc' ? prob.k : 'n', top = liq.position.y + liq.scale.y / 2, pouring = hold === 1 && stage === 'pour';
    stream.visible = pouring && (k === 'w' || k === 'm' || k === 'n');
    if (stream.visible) { const hh = 7.9 - top; stream.scale.set(1, hh, 1); stream.position.set(BX, top + hh / 2, -.5 * (1 - (top - Y0) / HT) * 0); streamM.color.setHex(k === 'n' ? C.yellow : k === 'm' ? C.pink : C.blue); }
    for (const s of grains) { s.visible = pouring && k === 's'; if (s.visible) { s.position.y -= d * 8; if (s.position.y < top || s.position.y > 8) s.position.y = 7.9 - (s.userData.o % 7) * .5; s.position.x = BX + Math.sin(s.userData.o * 3) * .2; s.position.z = Math.cos(s.userData.o * 5) * .2; } }
    const heat = pouring && k === 'h'; coilM.color.setHex(heat ? C.pink : C.ink);
    for (let i = 0; i < steam.length; i++) { const s = steam[i]; if (heat && !s.visible && Math.random() < .06) { s.visible = true; s.position.set(BX + (i % 5 - 2) * .4, top, (i % 3 - 1) * .4); s.scale.setScalar(.5); } else if (s.visible) { s.position.y += d * 2.2; s.scale.addScalar(d * .8); if (s.position.y > top + 5) s.visible = false; } }
    if (glow > 0) crystals.forEach(m => { m.rotation.y += d * 2; });
    cam.position.set(Math.sin(now * .2) * .3, 6.2 * camK, 21 * camK); cam.lookAt(.6, 3.6, 0);
    effect.render(scene, cam);
    const p = toScreen(BX, .45, 2.1), e = $('mass'); e.style.left = p.x + 'px'; e.style.top = p.y + 'px'; e.style.display = prob && !over ? '' : 'none';
    const gp = toScreen(BX, Y0 + HT + 1.4, 0), ge = $('gauge'); ge.style.left = gp.x + 'px'; ge.style.top = gp.y + 'px';
  });

  MQ.menu({
    title: { ru: 'Лабора\u00ADтория', en: 'Solution Lab' },
    intro: { ru: 'Химик готовит раствор точной крепости. Собери уравнение из карточек, реши его и отмерь ровно столько, сколько нужно: весы и анализ всё проверят.', en: 'A chemist needs a solution of exactly the right strength. Build the equation from the cards, solve it and measure out exactly the right amount: the scale and the test will check.' },
    original: { id: 'conc', ru: 'Концентрация', en: 'Concentration', hint: { ru: '30 / (200 + x) = 0,1', en: '30 / (200 + x) = 0.1' } },
    play: { ru: 'В лабораторию', en: 'Start the lab' },
    onStart: startRound
  });
}
