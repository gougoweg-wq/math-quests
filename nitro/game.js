/* Nitro Ten. Перед машиной лежит ряд нитро-ячеек. Наведи нож на щель и разрежь ряд так, чтобы бак
   получил ровно нужное: в уроке «Дополни до 10» бак-десятка должна стать полной (8 + 5 = 8 + 2 + 3),
   в остальных темах ряд превращается в шланг-линейку, режь на отметке ответа. Верный разрез = нитро-рывок,
   машина обгоняет соперника на треке. 10 заездов = гонка. */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { C, toon, flat, setup, blob, canvasTex } from './assets/riso.js';

const T = MQ.t, $ = id => document.getElementById(id), G = MQ.Gen, R = G.R;
if (!MQ.webgl()) MQ.noGL(); else main();

function main() {
  const ROUND = 10, PAINT = [C.pink, C.yellow, C.blue, C.green];
  const cv = $('c'), sign = $('sign');
  const { renderer, scene, effect, refreshDots } = setup(cv, { fogNear: 46, fogFar: 120, thickness: .0065 });
  const cam = new THREE.PerspectiveCamera(38, 1, .1, 240);
  let camK = 1;
  function fit() {
    renderer.setSize(innerWidth, innerHeight, false); refreshDots();
    const a = innerWidth / innerHeight; camK = Math.max(1, 1.75 / a); cam.aspect = a; cam.updateProjectionMatrix();
  }
  addEventListener('resize', fit); fit();
  MQ.perf(renderer, () => { refreshDots(); });

  $('lblRace').textContent = T('Гонка', 'Race'); $('lblScore').textContent = T('Очки', 'Score');

  // ---------- трасса: бумага, полосы, бордюр, трибуна ----------
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(600, 300), flat(C.paper)); ground.rotation.x = -Math.PI / 2; ground.position.y = -.02; scene.add(ground);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(600, 8), toon(C.paper2, { noOutline: true })); road.rotation.x = -Math.PI / 2; road.position.set(0, 0, .4); scene.add(road);
  const movers = [];
  const mv = (o, x, p, w) => { movers.push({ o, x, p, w }); scene.add(o); };
  const dashG = new THREE.BoxGeometry(2.4, .03, .18), inkM = toon(C.ink, { noOutline: true });
  for (let i = 0; i < 16; i++) { const d = new THREE.Mesh(dashG, inkM); d.position.set(0, .02, 2.2); mv(d, i * 6, 1, 96); }
  const curbG = new THREE.BoxGeometry(1.5, .22, .7), pinkM = toon(C.pink), paperM = toon(C.paper);
  for (let i = 0; i < 48; i++) for (const z of [-3.7, 4.5]) { const b = new THREE.Mesh(curbG, i % 2 ? pinkM : paperM); b.position.set(0, .11, z); mv(b, i * 1.5, 1, 72); }
  // трибуна с толпой (растровые головы) и флажки
  const crowd = canvasTex(512, 128, (g, w, h) => {
    g.fillStyle = '#0068A8'; g.fillRect(0, 0, w, h);
    const cols = ['#F2EFE6', '#FFE800', '#F2EFE6', '#FF48B0', '#F2EFE6', '#E6E1D3', '#F2EFE6'];
    for (let y = 18, r = 0; y < h; y += 26, r++) for (let x = 10 + (r % 2) * 12; x < w; x += 24) { g.fillStyle = cols[(x * 7 + y * 3) % 7]; g.beginPath(); g.arc(x, y, 8, 0, 7); g.fill(); g.fillStyle = '#1F1D24'; g.fillRect(x - 8, y + 6, 16, 4); }
  });
  crowd.wrapS = THREE.RepeatWrapping; crowd.repeat.set(1, 1);
  for (let i = 0; i < 4; i++) {
    const s = new THREE.Group();
    const front = new THREE.Mesh(new THREE.PlaneGeometry(40, 6), flat(0xffffff, { map: crowd })); front.position.y = 4; s.add(front);
    const base = new THREE.Mesh(new THREE.BoxGeometry(40, 1.2, 2), toon(C.ink)); base.position.set(0, .6, .6); s.add(base);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(41, .6, 4), toon(C.yellow)); roof.position.set(0, 7.3, 1); s.add(roof);
    for (let k = 0; k < 5; k++) { const pole = new THREE.Mesh(new THREE.BoxGeometry(.25, 3, .25), toon(C.ink)); pole.position.set(-16 + k * 8, 9, 1); s.add(pole);
      const fl = new THREE.Mesh(new THREE.PlaneGeometry(2, 1.2), toon(k % 2 ? C.pink : C.blue, { noOutline: true })); fl.material.side = THREE.DoubleSide; fl.position.set(-15 + k * 8, 9.9, 1); s.add(fl); }
    s.position.set(0, -.6, -30); s.scale.set(1, .75, 1); mv(s, i * 41, .35, 164);
  }
  const sunDisc = new THREE.Mesh(new THREE.CircleGeometry(14, 40), flat(C.yellow)); sunDisc.position.set(18, 16, -90); scene.add(sunDisc);
  const hillM = flat(0x9DB8CF);
  for (let i = 0; i < 6; i++) { const h = new THREE.Mesh(new THREE.CircleGeometry(16 + (i % 3) * 5, 30, 0, Math.PI), hillM); h.position.set(-70 + i * 30, 0, -80 - (i % 2) * 6); mv(h, -70 + i * 30, .12, 180); }
  // линии скорости
  const streakM = flat(C.ink, { transparent: true, opacity: 0 }), streaks = [];
  for (let i = 0; i < 34; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(1, .035, .035), streakM); m.position.set(Math.random() * 70 - 35, .4 + Math.random() * 6, -7 + Math.random() * 12); scene.add(m); streaks.push(m); }

  // ---------- машина ----------
  const car = new THREE.Group(); scene.add(car);
  const carBody = new THREE.Group(); car.add(carBody);
  const shadow = blob(3.2); shadow.scale.set(1.75, .8, 1); shadow.position.y = .03; car.add(shadow);
  const paint = toon(C.pink), wheels = [];
  const RUN = 0, IDLE = -.42; car.rotation.y = IDLE;
  const flames = [];
  for (const z of [-.42, .42]) {
    const f = new THREE.Group();
    const outer = new THREE.Mesh(new THREE.ConeGeometry(.32, 2.2, 12), flat(C.pink)); outer.rotation.z = Math.PI / 2;
    const inner = new THREE.Mesh(new THREE.ConeGeometry(.17, 1.3, 10), flat(C.yellow)); inner.rotation.z = Math.PI / 2; inner.position.x = .35;
    f.add(outer, inner); f.position.set(-4.1, .62, z); f.visible = false; car.add(f); flames.push(f);
  }
  function restyleCar(root) {
    const HIDE = /interior|leather|carpet|steering|brake|nuts|^trim$|leds|wipers|centre/;
    const mats = { ink: toon(C.ink), glass: toon(C.ink), metal: toon(C.paper2), red: toon(C.pink), yel: toon(C.yellow) };
    root.traverse(o => {
      if (!o.isMesh) return;
      if (!o.geometry.attributes.normal) o.geometry.computeVertexNormals();
      if (HIDE.test(o.name) || HIDE.test(o.parent && o.parent.name || '')) { o.visible = false; return; }
      const mn = (o.material && o.material.name) || '';
      o.material = /Body_Color/.test(mn) ? paint : /Glass|Projector/.test(mn) ? mats.glass : /Tires|plastic|Carbon|Interior|Leather/.test(mn) ? mats.ink
        : /Taillight/.test(mn) ? mats.red : /Yellow|DodgerBlue/.test(mn) ? mats.yel : mats.metal;
    });
  }
  function boxCar() { // запасная машинка, если модель не загрузилась
    const g = new THREE.Group();
    const b = new THREE.Mesh(new RoundedBoxGeometry(5.6, 1, 2.2, 2, .3), paint); b.position.y = .8; g.add(b);
    const top = new THREE.Mesh(new RoundedBoxGeometry(2.4, .8, 1.8, 2, .3), toon(C.blue)); top.position.set(-.3, 1.5, 0); g.add(top);
    for (const x of [-1.8, 1.8]) for (const z of [-1.1, 1.1]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(.5, .5, .4, 16), toon(C.ink)); w.rotation.x = Math.PI / 2; w.position.set(x, .5, z); g.add(w); wheels.push(w); }
    return g;
  }

  // ---------- бак-десятка ----------
  const tank = new THREE.Group(); tank.position.set(-6.4, 4.2, -3.2); tank.scale.setScalar(.85); scene.add(tank);
  const frame = new THREE.Mesh(new RoundedBoxGeometry(6.5, 2.2, .3, 2, .14), toon(C.ink)); frame.position.z = -.2; tank.add(frame);
  const cellG = new RoundedBoxGeometry(1.02, .7, .32, 2, .12), cells = [];
  const cellPos = i => new THREE.Vector3(-2.4 + (i % 5) * 1.2, i < 5 ? .44 : -.44, 0);
  for (let i = 0; i < 10; i++) { const c = new THREE.Mesh(cellG, toon(C.paper2)); c.position.copy(cellPos(i)); tank.add(c); cells.push(c); }
  const setCell = (i, col) => cells[i].material.color.setHex(col);
  const slotWorld = (i, out) => out.copy(cellPos(i)).multiplyScalar(tank.scale.x).add(tank.position);

  // ---------- ряд ячеек / шланг-линейка ----------
  const HZ = 5.6, HY = .55;
  const hose = new THREE.Group(); scene.add(hose);
  const blueM = toon(C.blue), railM = toon(C.ink);
  let row = [], ticks = [], tickEls = [], W = 1, N = 0;
  const cutter = new THREE.Group();
  { const blade = new THREE.Mesh(new THREE.BoxGeometry(.09, 1.25, .7), toon(C.pink)); blade.position.y = .1; cutter.add(blade);
    const arrow = new THREE.Mesh(new THREE.ConeGeometry(.3, .55, 4), toon(C.pink)); arrow.rotation.z = Math.PI; arrow.position.y = 1.15; cutter.add(arrow); }
  cutter.position.set(0, HY, HZ); scene.add(cutter);
  const gapX = k => (k - N / 2) * W;
  const homeX = i => (i + .5 - N / 2) * W;

  // ---------- метки и подписи (HTML поверх) ----------
  const V = new THREE.Vector3();
  function toScreen(x, y, z) { V.set(x, y, z).project(cam); return { x: (V.x + 1) / 2 * innerWidth, y: (1 - V.y) / 2 * innerHeight }; }

  // ---------- анимации на времени страницы (пауза их замораживает) ----------
  const tw = [];
  const ease = t => t < .5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
  const tween = (d, fn, wait = 0) => new Promise(res => tw.push({ t: -wait, d, fn, res }));
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const P0 = new THREE.Vector3(), P1 = new THREE.Vector3();
  function hop(m, to, delay, h) { const f = m.position.clone(), t2 = to.clone(); return tween(.42, k => { m.position.lerpVectors(f, t2, k); m.position.y += Math.sin(k * Math.PI) * (h || 1.8); }, delay); }

  // ---------- задачи ----------
  let topic = 'make10', level = 0, prob = null, idx = 0, score = 0, correct = 0, firstTry = true, busy = true, over = true, sel = 1, you = 0, rival = 0, ready = false, pending = null, speed = 0, boost = 0, worldX = 0, paintI = 0;
  function gen10(l) {
    let a, b;
    for (;;) {
      a = l === 0 ? R(4, 9) : l === 1 ? R(11, 69) : R(102, 489); b = R(3, 9);
      const o = a % 10; if (o === 0 || o + b <= 10) continue; break;
    }
    const ones = a % 10, need = 10 - ones;
    return { mode: 'ten', a, b, ones, need, n: b, ansK: need, q: a + ' + ' + b, ans: String(need), sum: a + b,
      explain: T('В баке ' + ones + ', до 10 не хватает ' + need + ': ' + a + ' + ' + need + ' = ' + (a + need) + ', и ещё ' + (b - need), 'The tank has ' + ones + ', ' + need + ' more make 10: ' + a + ' + ' + need + ' = ' + (a + need) + ', then ' + (b - need) + ' more') };
  }
  const num = v => v < 0 ? '−' + (-v) : String(v);
  function genLine(t, l) {
    for (let i = 0; i < 60; i++) {
      const p = MQ.make(t, l, t === 'frac' && i < 45 ? {} : { int: true });
      let o;
      if (p.af && p.af.d > 1) {
        const d = p.af.d, U = Math.ceil(p.af.n / d), m = Math.max(1, Math.ceil(6 / (d * U))), D = d * m, n = D * U;
        if (n > 16) continue;
        o = { n, ansK: p.af.n * m, label: k => k % D === 0 ? String(k / D) : G.fs(G.fr(k, D)), major: k => k % D === 0 };
      } else {
        if (!isFinite(p.a) || p.a !== Math.round(p.a)) continue;
        const L = p.a - G.pick([1, 2, 3, 4, 6, 7, 8, 9]); // ответ никогда не на подписанной отметке
        o = { n: 10, ansK: p.a - L, label: k => num(L + k), major: k => k % 5 === 0 };
      }
      return Object.assign(o, { mode: 'line', q: p.q, ans: p.ans, explain: p.explain, p });
    }
    return genLine('add', 0);
  }

  // раунд заранее: от лёгких к трудным внутри выбранного уровня
  let list = [];
  function hardness(p) { if (p.mode === 'ten') return p.b * 10 + p.a % 100 / 10 + (p.a > 99 ? 50 : 0); const q = p.p; return Math.log10(Math.abs(q.a) + 1) * 4 + q.q.length * .3 + (q.af ? q.af.d * .4 : 0) + (q.a < 0 ? 3 : 0); }
  function makeList() { const a = []; for (let i = 0; i < ROUND; i++) a.push(topic === 'make10' ? gen10(level) : genLine(topic, level)); return a.sort((x, y) => hardness(x) - hardness(y)); }

  // ---------- сборка ряда ----------
  function clearRow() {
    row.forEach(m => hose.remove(m)); ticks.forEach(m => hose.remove(m)); tickEls.forEach(e => e.el.remove());
    row = []; ticks = []; tickEls = [];
  }
  let capG = null;
  function buildRow() {
    clearRow(); N = prob.n; W = Math.min(1.05, 9.2 / N);
    if (capG) capG.dispose();
    const r = Math.min(.27, W * .3); capG = new THREE.CapsuleGeometry(r, Math.max(.05, W * .78 - 2 * r), 4, 12);
    for (let i = 0; i < N; i++) { const m = new THREE.Mesh(capG, blueM); m.rotation.z = Math.PI / 2; m.position.set(homeX(i), HY, HZ); m.userData.home = m.position.clone(); hose.add(m); row.push(m); }
    const rail = new THREE.Mesh(new THREE.BoxGeometry(N * W + .3, .08, .5), railM); rail.position.set(0, .12, HZ); hose.add(rail); ticks.push(rail);
    for (let k = 0; k <= N; k++) {
      const major = prob.mode === 'line' && prob.major(k), h = major ? .5 : .26;
      const tk = new THREE.Mesh(new THREE.BoxGeometry(.06, .04, h), railM); tk.position.set(gapX(k), .16, HZ + .25 + h / 2); hose.add(tk); ticks.push(tk);
      if (major) { const el = document.createElement('div'); el.className = 'tick'; el.innerHTML = MQ.fmt(prob.label(k)); $('labels').appendChild(el); tickEls.push({ el, k }); }
    }
    sel = Math.max(1, Math.min(N - 1, Math.round(N / 2)));
  }
  function resetTank() { for (let i = 0; i < 10; i++) setCell(i, prob && prob.mode === 'ten' && i < prob.ones ? C.yellow : C.paper2); }
  function showSign(html) { sign.classList.add('swap'); setTimeout(() => { sign.innerHTML = html; sign.style.fontSize = sign.textContent.length > 16 ? 'clamp(22px,3.8vh,36px)' : ''; sign.classList.remove('swap'); }, 120); }
  function tankCaption() {
    if (!prob || prob.mode !== 'ten') { $('tank').innerHTML = ''; return; }
    const a = prob.a, tens = a - prob.ones;
    $('tank').innerHTML = '<b>' + a + '</b> ' + (tens ? '= ' + tens + ' + ' + prob.ones + T(' в баке', ' in the tank') : T('в баке', 'in the tank'));
  }

  const ask = q => q.indexOf('?') >= 0 ? q : q.indexOf('=') >= 0 ? q + ',  x = ?' : q + ' = ?';
  const solved = (q, a) => q.indexOf('?') >= 0 ? q.replace(/\?$/, '') + ' ' + a : q.indexOf('=') >= 0 ? 'x = ' + a : q + ' = ' + a;

  // ---------- раунд ----------
  function updateTrack() { document.querySelector('#track .you').style.left = (8 + Math.min(10, you) / 10 * 132) + 'px'; document.querySelector('#track .riv').style.left = (8 + Math.min(10, rival) / 10 * 132) + 'px'; }
  function startRound(t, l) {
    if (!ready) { pending = [t, l]; return; }
    topic = t; level = l; idx = 0; list = makeList(); score = 0; correct = 0; you = 0; rival = 0; over = false; $('score').textContent = 0; updateTrack();
    $('tip').style.opacity = 1;
    newProblem(true);
  }
  async function newProblem(drive) {
    busy = true;
    prob = list[idx]; firstTry = true;
    tank.visible = prob.mode === 'ten'; resetTank(); tankCaption(); buildRow();
    $('tip').textContent = prob.mode === 'ten' ? T('Сколько ячеек дольёт бак до 10? Наведи нож на щель и кликни. Клавиши: ← → и пробел', 'How many cells fill the tank to 10? Aim at a gap and click. Keys: ← → and Space')
      : T('Режь шланг на отметке ответа. Клавиши: ← → и пробел', 'Cut the hose at the answer mark. Keys: ← → and Space');
    showSign(MQ.fmt(prob.mode === 'ten' ? prob.q : ask(prob.q)));
    if (drive) await driveIn();
    busy = false;
  }
  async function driveIn() {
    paint.color.setHex(PAINT[paintI++ % PAINT.length]);
    car.position.x = -34; car.rotation.y = RUN; speed = 46;
    await tween(1.05, k => { car.position.x = -34 * (1 - k); speed = 46 * (1 - k); car.rotation.y = RUN + (IDLE - RUN) * k; });
    speed = 0;
  }
  async function launch() {
    MQ.sfx('whoosh');
    await tween(.45, k => { car.rotation.y = IDLE + (RUN - IDLE) * k; carBody.scale.set(1 + .05 * Math.sin(k * Math.PI), 1 - .08 * Math.sin(k * Math.PI), 1); speed = 3 * k; });
    flames.forEach(f => f.visible = true); boost = 1; MQ.shake(5);
    await tween(1.1, k => { speed = 3 + 70 * k; car.position.x = k * k * 2.6; });
    await tween(.5, k => { speed = 73; car.position.x = 2.6 + k * 34; });
    flames.forEach(f => f.visible = false); boost = 0; speed = 0;
  }

  async function cut(k) {
    if (busy || over || MQ.paused || !prob || k < 1 || k > N - 1) return;
    busy = true; MQ.sfx('tick'); $('tip').style.opacity = 0;
    const ok = k === prob.ansK, sp = toScreen(gapX(k), HY + 1.3, HZ);
    // нож падает
    await tween(.12, t => { cutter.position.y = HY + .9 * (1 - t); });
    MQ.sfx('stamp'); MQ.hitstop(50);
    const take = row.slice(0, k), rest = row.slice(k);
    rest.forEach(m => tween(.2, t => { m.position.x = m.userData.home.x + .35 * t; }));
    if (prob.mode === 'ten') await fillTank(take);
    else await toCar(take, k);
    if (ok) await success(sp, k);
    else await fail(sp, k);
  }
  async function fillTank(take) {
    const need = prob.need, ones = prob.ones;
    await Promise.all(take.map((m, i) => {
      if (i < need) return hop(m, slotWorld(ones + i, P0), i * .09, 2.2).then(() => { m.visible = false; setCell(ones + i, C.blue); MQ.sfx('pop'); });
      // лишние ячейки не влезают: ударяются о бак и падают
      P1.set(tank.position.x + 3.3 + (i - need) * .6, tank.position.y + .8, -2.4);
      return hop(m, P1, i * .09, 2.2).then(() => { MQ.sfx('thud'); const y0 = m.position.y; return tween(.5, t => { m.position.y = y0 - 5 * t * t; m.rotation.x += .2; }); });
    }));
  }
  async function toCar(take, k) {
    const v = $('val'); v.innerHTML = MQ.fmt(prob.label(k)); v.style.display = 'block'; v.dataset.k = k;
    await Promise.all(take.map((m, i) => { P0.set(car.position.x - 2.8, 1, car.position.z - .3); return hop(m, P0, i * .05, 2).then(() => { m.visible = false; }); }));
  }
  async function success(sp, k) {
    if (firstTry) correct++;
    const r = MQ.good(sp.x, sp.y, { points: firstTry ? 10 : 5 }); score += r.points; $('score').textContent = score;
    you += firstTry ? 1 : .5; rival += .8; updateTrack();
    if (prob.mode === 'ten') {
      const a = prob.a, need = prob.need, rest = prob.b - need;
      showSign(a + ' + <i>' + need + '</i> + <u>' + rest + '</u>');
      await wait(650);
      showSign('<i>' + (a + need) + '</i> + <u>' + rest + '</u> = ' + prob.sum);
      await wait(550);
    } else {
      showSign(MQ.fmt(solved(prob.q, prob.ans)));
      await wait(500);
    }
    $('val').style.display = 'none';
    for (let i = 0; i < 10; i++) setCell(i, C.blue);
    row.forEach(m => { m.visible = false; });
    await launch();
    idx++;
    if (idx >= ROUND) return finish();
    await newProblem(true);
  }
  async function fail(sp, k) {
    firstTry = false;
    const ex = prob.mode === 'ten'
      ? (k < prob.need ? T('Бак не полный. ', 'Tank not full. ') : T('Не влезло. ', 'Overflow. ')) + prob.explain
      : prob.explain;
    MQ.bad(sp.x, sp.y, { answer: prob.mode === 'ten' ? T('режь после ' + prob.need, 'cut after ' + prob.need) : prob.ans, explain: ex });
    // мотор чихает
    const x0 = car.position.x; await tween(.45, t => { car.position.x = x0 + Math.sin(t * Math.PI * 7) * .12; }); car.position.x = x0;
    if (prob.mode === 'ten') for (let i = prob.ones; i < 10; i++) setCell(i, C.red);
    await wait(500);
    resetTank(); $('val').style.display = 'none';
    await Promise.all(row.map((m, i) => { m.visible = true; m.rotation.set(0, 0, Math.PI / 2); return hop(m, m.userData.home, i * .03, 1.2); }));
    busy = false;
  }
  function finish() {
    over = true; busy = true; $('tank').innerHTML = ''; clearRow(); tank.visible = false;
    const won = you > rival;
    MQ.result({ correct, total: ROUND, score, title: won ? T('Победа в гонке', 'Race won') : T('Соперник первый', 'Rival wins this one') });
  }

  // ---------- ввод ----------
  function pickGap(cx, cy, strict) {
    if (!N) return 0;
    const hy = toScreen(0, HY, HZ).y; if (strict && Math.abs(cy - hy) > 140) return 0;
    let best = 0, bd = 1e9; for (let k = 1; k < N; k++) { const d = Math.abs(toScreen(gapX(k), HY, HZ).x - cx); if (d < bd) { bd = d; best = k; } }
    return best;
  }
  const canAct = () => ready && !busy && !over && !MQ.paused;
  cv.addEventListener('pointermove', e => { if (!canAct()) return; const k = pickGap(e.clientX, e.clientY, true); if (k && k !== sel) { sel = k; MQ.sfx('tick'); } });
  cv.addEventListener('pointerdown', e => { if (!canAct()) return; const k = pickGap(e.clientX, e.clientY, true); if (k) { sel = k; cut(k); } });
  addEventListener('keydown', e => {
    if (!canAct()) return;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { sel = Math.max(1, Math.min(N - 1, sel + (e.key === 'ArrowRight' ? 1 : -1))); MQ.sfx('tick'); e.preventDefault(); }
    else if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowDown') { cut(sel); e.preventDefault(); }
  });
  MQ.autoplay = function () { if (canAct() && prob) { sel = prob.ansK; cut(prob.ansK); } };

  // ---------- загрузка ----------
  MQ.loading(.05);
  const mgr = new THREE.LoadingManager();
  mgr.onProgress = (u, a, b) => { if (!ready) MQ.loading(Math.min(.95, a / b)); };
  const draco = new DRACOLoader(mgr); draco.setDecoderPath('lib/three/addons/libs/draco/gltf/');
  const loader = new GLTFLoader(mgr); loader.setDRACOLoader(draco);
  function onReady() { ready = true; MQ.loading(false); draco.dispose(); if (pending) { const p = pending; pending = null; startRound(p[0], p[1]); } }
  loader.load('assets/ferrari.glb', g => {
    const m = g.scene; restyleCar(m);
    const box = new THREE.Box3().setFromObject(m), size = box.getSize(new THREE.Vector3()), s = 6.2 / Math.max(size.x, size.z);
    m.scale.setScalar(s); m.rotation.y = size.z > size.x ? -Math.PI / 2 : 0; carBody.add(m);
    m.traverse(o => { if (/^wheel_/.test(o.name)) wheels.push(o); });
    onReady();
  }, undefined, () => { carBody.add(boxCar()); onReady(); });

  // ---------- кадр ----------
  const clock = new THREE.Clock();
  renderer.setAnimationLoop(() => {
    const d = Math.min(clock.getDelta(), .2), now = performance.now() / 1000;
    for (let i = tw.length - 1; i >= 0; i--) { const x = tw[i]; x.t += d; if (x.t < 0) continue; const k = Math.min(x.t / x.d, 1); x.fn(ease(k)); if (k >= 1) { tw.splice(i, 1); x.res(); } }
    worldX += speed * d;
    for (const m of movers) { const w = m.w; m.o.position.x = ((m.x - worldX * m.p) % w + w * 1.5) % w - w * .5; }
    wheels.forEach(w => { w.rotation.x -= speed * d / .35; });
    streakM.opacity = boost ? .85 : Math.min(speed / 50, .4);
    for (const s of streaks) { s.scale.x = 1 + speed * .25; s.position.x -= speed * d * 1.4; if (s.position.x < -40) s.position.x = 40; }
    flames.forEach(f => { f.scale.x = .8 + Math.random() * .6; });
    const fov = 38 + Math.min(speed, 70) * .2; if (Math.abs(fov - cam.fov) > .02) { cam.fov += (fov - cam.fov) * .12; cam.updateProjectionMatrix(); }
    const sh = boost ? .05 : 0;
    cam.position.set(Math.sin(now * .25) * .25 * camK + Math.sin(now * 61) * sh, 3.7 * camK + Math.sin(now * 73) * sh, 15 * camK); cam.lookAt(0, 1.75, 0);
    // нож следует за выбранной щелью
    const canCut = ready && !over && N > 0;
    cutter.visible = canCut;
    if (canCut && !busy) { const tx = gapX(sel); cutter.position.x += (tx - cutter.position.x) * Math.min(1, d * 14); cutter.position.y = HY + .9 + Math.sin(now * 5) * .08; }
    tank.position.y = 4.2 + Math.sin(now * 1.3) * .04;
    effect.render(scene, cam);
    // HTML-подписи
    for (const t of tickEls) { const p = toScreen(gapX(t.k), .2, HZ + .9); t.el.style.left = p.x + 'px'; t.el.style.top = p.y + 'px'; }
    if (tank.visible) { const p = toScreen(tank.position.x, tank.position.y - 1.15, tank.position.z); const e = $('tank'); e.style.left = p.x + 'px'; e.style.top = p.y + 'px'; }
    const v = $('val'); if (v.style.display === 'block') { const p = toScreen(gapX(+v.dataset.k), HY + 2.2, HZ); v.style.left = p.x + 'px'; v.style.top = p.y + 'px'; }
  });

  MQ.menu({
    title: { ru: 'Нитро-десятка', en: 'Nitro Ten' },
    intro: { ru: 'Разрежь ряд нитро-ячеек в нужном месте. Бак получил ровно столько, сколько нужно, значит машина рвёт вперёд и обгоняет соперника.', en: 'Cut the row of nitro cells in exactly the right place. The right amount in the tank means a nitro launch past your rival.' },
    original: { id: 'make10', ru: 'Дополни до 10', en: 'Make 10', hint: '8 + 5 = 8 + 2 + 3' },
    play: { ru: 'Газ', en: 'Race' },
    onStart: startRound
  });
}
