/* Ten Truck. Грузовик берёт ровно 10 (на сложном: ровно 100). По конвейеру едут поддоны с кубиками,
   краном ставишь в кузов тот, которого не хватает до десятка. Лишнее падает с кузова, недогруз не едет.
   В остальных темах на ящиках числа, грузи ящик с ответом. 10 грузовиков = смена. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { C, toon, flat, setup, blob } from './assets/riso.js';

const T = MQ.t, $ = id => document.getElementById(id), G = MQ.Gen, R = G.R;
if (!MQ.webgl()) MQ.noGL(); else main();

function main() {
  const ROUND = 10, CAB = [C.pink, C.blue, C.yellow, C.green];
  const cv = $('c'), sign = $('sign');
  const { renderer, scene, effect, refreshDots } = setup(cv, { fogNear: 40, fogFar: 90, thickness: .0065 });
  const cam = new THREE.PerspectiveCamera(40, 1, .1, 200);
  let camK = 1;
  function fit() { renderer.setSize(innerWidth, innerHeight, false); refreshDots(); const a = innerWidth / innerHeight; camK = Math.max(1, 1.7 / a); cam.aspect = a; cam.updateProjectionMatrix(); }
  addEventListener('resize', fit); fit();
  MQ.perf(renderer, refreshDots);
  $('lblTrucks').textContent = T('Грузовики', 'Trucks'); $('lblScore').textContent = T('Очки', 'Score');

  // ---------- склад ----------
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(300, 200), flat(C.paper)); floor.rotation.x = -Math.PI / 2; scene.add(floor);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(300, 5.6), toon(C.paper2, { noOutline: true })); road.rotation.x = -Math.PI / 2; road.position.set(0, .01, -1.2); scene.add(road);
  const inkM = toon(C.ink, { noOutline: true });
  for (let x = -60; x < 60; x += 5) { const d = new THREE.Mesh(new THREE.BoxGeometry(2.4, .02, .16), inkM); d.position.set(x, .02, 1.3); scene.add(d); }
  // стена склада с воротами и полосами
  const wall = new THREE.Mesh(new THREE.BoxGeometry(80, 9, .6), toon(C.paper2)); wall.position.set(0, 4.5, -8); scene.add(wall);
  for (let i = -3; i <= 3; i++) {
    const door = new THREE.Mesh(new THREE.BoxGeometry(5, 5.4, .2), toon(i % 2 ? C.blue : 0x9DB8CF)); door.position.set(i * 9, 2.7, -7.6); scene.add(door);
    for (let k = 0; k < 5; k++) { const sl = new THREE.Mesh(new THREE.BoxGeometry(5, .08, .1), inkM); sl.position.set(i * 9, .8 + k * 1, -7.45); scene.add(sl); }
  }
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(80, .5, .1), toon(C.yellow, { noOutline: true })); stripe.position.set(0, 7.6, -7.65); scene.add(stripe);
  // конвейер
  const BZ = 4.4, BY = .7, BL = 19;
  const belt = new THREE.Mesh(new RoundedBoxGeometry(BL + 1.6, .5, 2.6, 2, .2), toon(C.ink)); belt.position.set(0, .45, BZ); scene.add(belt);
  const rollers = [];
  for (let x = -BL / 2; x <= BL / 2; x += 1.2) { const r = new THREE.Mesh(new THREE.BoxGeometry(.12, .04, 2.4), toon(C.paper2, { noOutline: true })); r.position.set(x, .71, BZ); scene.add(r); rollers.push(r); }
  // кран: мост по z, тележка по x
  const CY = 8.6;
  const craneM = toon(C.yellow), postM = toon(C.ink);
  for (const x of [-12, 12]) { const p = new THREE.Mesh(new THREE.BoxGeometry(.5, CY, .5), postM); p.position.set(x, CY / 2, -3.5); scene.add(p);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(.5, .5, BZ + 4.5), postM); rail.position.set(x, CY, (BZ - 3.5) / 2); scene.add(rail); }
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(24.5, .55, .7), craneM); bridge.position.set(0, CY + .3, 1); scene.add(bridge);
  const trolley = new THREE.Mesh(new RoundedBoxGeometry(1.2, .7, 1.1, 2, .1), toon(C.pink)); scene.add(trolley);
  const cable = new THREE.Mesh(new THREE.BoxGeometry(.07, 1, .07), toon(C.ink, { noOutline: true })); scene.add(cable);
  const hook = new THREE.Group(); { const mag = new THREE.Mesh(new THREE.CylinderGeometry(.6, .6, .3, 20), toon(C.pink)); hook.add(mag); } scene.add(hook);
  const crane = { x: 0, z: 1, y: 5.6 };
  function placeCrane() {
    bridge.position.z = crane.z; trolley.position.set(crane.x, CY, crane.z);
    const len = CY - .35 - crane.y; cable.scale.y = Math.max(.01, len); cable.position.set(crane.x, crane.y + len / 2 + .15, crane.z);
    hook.position.set(crane.x, crane.y, crane.z);
  }

  // ---------- грузовик ----------
  const TZ = -1.2, BEDX = -2, cubeG = new RoundedBoxGeometry(.5, .5, .5, 2, .08), barG = new RoundedBoxGeometry(.98, .32, .32, 2, .06);
  const yelM = toon(C.yellow), bluM = toon(C.blue), redM = toon(C.red);
  const slotLocal = i => new THREE.Vector3(BEDX - 2.2 + (i % 5) * 1.1, 1.66, i < 5 ? -.55 : .55);
  let truck = null, slots = [];
  function makeTruck(col) {
    const g = new THREE.Group(), cabM = toon(col);
    const bed = new THREE.Mesh(new RoundedBoxGeometry(6, .4, 2.7, 2, .1), toon(C.ink)); bed.position.set(BEDX, 1.15, 0); g.add(bed);
    for (const z of [-1.3, 1.3]) { const side = new THREE.Mesh(new THREE.BoxGeometry(6, .22, .1), toon(C.paper2)); side.position.set(BEDX, 1.46, z); g.add(side); }
    const back = new THREE.Mesh(new THREE.BoxGeometry(.1, .22, 2.7), toon(C.paper2)); back.position.set(BEDX - 3, 1.46, 0); g.add(back);
    const cab = new THREE.Mesh(new RoundedBoxGeometry(2.2, 2.1, 2.6, 2, .3), cabM); cab.position.set(2.2, 2, 0); g.add(cab);
    const nose = new THREE.Mesh(new RoundedBoxGeometry(1.1, 1.2, 2.5, 2, .25), cabM); nose.position.set(3.7, 1.5, 0); g.add(nose);
    const win = new THREE.Mesh(new RoundedBoxGeometry(.7, .8, 2.66, 2, .1), toon(C.blue)); win.position.set(2.85, 2.4, 0); g.add(win);
    g.userData.w = [];
    for (const x of [-3.4, -1, 3]) for (const z of [-1.2, 1.2]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(.66, .66, .5, 18), toon(C.ink)); w.rotation.x = Math.PI / 2; w.position.set(x, .66, z); g.add(w); g.userData.w.push(w);
      const h = new THREE.Mesh(new THREE.CylinderGeometry(.26, .26, .54, 12), toon(C.paper2)); h.rotation.x = Math.PI / 2; h.position.set(x, .66, z); g.add(h); }
    const sh = blob(3.6); sh.scale.set(2, .9, 1); sh.position.y = .03; g.add(sh);
    // 10 мест в кузове
    slots = [];
    for (let i = 0; i < 10; i++) { const p = slotLocal(i);
      const pad = new THREE.Mesh(new THREE.BoxGeometry(.9, .05, .9), toon(C.paper2, { noOutline: true })); pad.position.set(p.x, 1.37, p.z); g.add(pad);
      const m = new THREE.Mesh(unit === 10 ? barG : cubeG, yelM); m.position.copy(p); if (unit === 10) m.position.y = 1.56; m.visible = false; g.add(m); slots.push(m); }
    g.position.set(-30, 0, TZ); scene.add(g); return g;
  }
  function setSlots(have, add, bad) { // have: уже было, add: добавили (единицы unit)
    for (let i = 0; i < 10; i++) {
      const m = slots[i], lo = i * unit, h = Math.max(0, Math.min(unit, have - lo)), a = Math.max(0, Math.min(unit - h, have + add - lo - h));
      const f = h + a; m.visible = f > 0; m.material = bad && a ? redM : a ? bluM : yelM;
      if (unit === 10) { m.scale.x = Math.max(.05, f / 10); m.position.x = slotLocal(i).x - .49 * (1 - f / 10); }
    }
  }

  // ---------- ящики на конвейере ----------
  let crates = [], unit = 1;
  function makeCrate(v, mode) {
    const g = new THREE.Group();
    const pallet = new THREE.Mesh(new RoundedBoxGeometry(2.5, .22, 1.5, 2, .05), toon(0xC9B27C)); pallet.position.y = .11; g.add(pallet);
    if (mode === 'num') { const box = new THREE.Mesh(new RoundedBoxGeometry(1.7, 1.1, 1.3, 2, .1), toon(C.yellow)); box.position.y = .77; g.add(box);
      const band = new THREE.Mesh(new THREE.BoxGeometry(1.72, .18, 1.32), toon(C.ink, { noOutline: true })); band.position.y = .77; g.add(band); }
    else if (unit === 1) { for (let i = 0; i < v; i++) { const c = new THREE.Mesh(cubeG, bluM); c.position.set(-.9 + (i % 5) * .45 * 1.0, .5 + Math.floor(i / 5) * .52, 0); c.scale.setScalar(.82); g.add(c); } }
    else { const bars = Math.floor(v / 10), ones = v % 10; let k = 0;
      for (let i = 0; i < bars; i++, k++) { const b = new THREE.Mesh(barG, bluM); b.scale.x = 2.1; b.position.set(0, .4 + Math.floor(k / 4) * .34, -.55 + (k % 4) * .37); g.add(b); }
      if (ones) { const b = new THREE.Mesh(barG, bluM); b.scale.x = 2.1 * ones / 10; b.position.set(-1.03 + 1.03 * ones / 10, .4 + Math.floor(k / 4) * .34, -.55 + (k % 4) * .37); g.add(b); } }
    scene.add(g); return g;
  }
  function clearCrates() { crates.forEach(c => { scene.remove(c.g); c.el.remove(); }); crates = []; }

  // ---------- HTML ----------
  const V = new THREE.Vector3();
  function toScreen(x, y, z) { V.set(x, y, z).project(cam); return { x: (V.x + 1) / 2 * innerWidth, y: (1 - V.y) / 2 * innerHeight }; }
  function showSign(html) { sign.classList.add('swap'); setTimeout(() => { sign.innerHTML = html; sign.style.fontSize = sign.textContent.length > 16 ? 'clamp(22px,3.8vh,36px)' : ''; sign.classList.remove('swap'); }, 120); }

  // ---------- анимации ----------
  const tw = [], ease = t => t < .5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
  const tween = (d, fn, wait = 0) => new Promise(res => tw.push({ t: -wait, d, fn, res }));
  const wait = ms => new Promise(r => setTimeout(r, ms));

  // ---------- задачи ----------
  let topic = 'make10', level = 0, prob = null, list = [], idx = 0, score = 0, correct = 0, firstTry = true, busy = true, over = true, sel = -1, beltSpeed = .9, cabI = 0, marks = [];
  function gen10(l) {
    let a, tgt, u = 1;
    if (l === 0) { a = R(1, 9); tgt = 10; }
    else if (l === 1) { do { a = R(12, 89); } while (a % 10 === 0); tgt = Math.ceil(a / 10) * 10; }
    else { a = 5 * R(2, 19); tgt = 100; u = 10; }
    const need = tgt - a, have = u === 10 ? a : a % 10, cap = u * 10;
    const pool = u === 10 ? [need + 10, need - 10, need + 5, need - 5, 100 - need, need + 1] : [need + 1, need - 1, need + 2, need - 2, 10 - need, need + 3];
    const ch = [need]; pool.forEach(v => { if (ch.length < 4 && v > 0 && v <= cap && ch.indexOf(v) < 0) ch.push(v); });
    const n10 = a + (10 - a % 10) % 10;
    const explain = u === 1 ? (l === 0 ? T('В кузове ' + a + ', пустых мест ' + need + ': ' + a + ' + ' + need + ' = 10', a + ' in the truck, ' + need + ' empty spaces: ' + a + ' + ' + need + ' = 10')
      : T(a % 10 + ' + ' + need + ' = 10, значит ' + a + ' + ' + need + ' = ' + tgt, a % 10 + ' + ' + need + ' = 10, so ' + a + ' + ' + need + ' = ' + tgt))
      : (a % 10 ? a + ' + ' + (n10 - a) + ' = ' + n10 + ', ' + n10 + ' + ' + (100 - n10) + ' = 100' : (a / 10) + T(' десятков и ещё ', ' tens and ') + (10 - a / 10) + T(' десятков = 100', ' more tens make 100'));
    return { mode: 'ten', a, tgt, need, have, u, q: a + ' + ? = ' + tgt, ans: String(need), choices: G.shuffle(ch), explain, ok: v => +v === need, hard: a + (u === 10 ? 200 : 0) };
  }
  function genNum(t, l) {
    const p = MQ.make(t, l);
    return { mode: 'num', q: p.q, ans: p.ans, choices: p.choices, explain: p.explain, ok: v => G.check(p, v), hard: Math.log10(Math.abs(p.a) + 1) * 4 + p.q.length * .3 + (p.af ? p.af.d * .4 : 0) };
  }
  const ask = q => q.indexOf('?') >= 0 ? q : q.indexOf('=') >= 0 ? q + ',  x = ?' : q + ' = ?';
  const solved = (q, a) => q.indexOf('?') >= 0 && q.indexOf(' + ? = ') < 0 ? q.replace(/\?$/, '') + ' ' + a : q.indexOf(' + ? = ') > 0 ? q.replace('?', a) : q.indexOf('=') >= 0 ? 'x = ' + a : q + ' = ' + a;

  function drawMarks() { $('trucks').innerHTML = Array.from({ length: ROUND }, (_, i) => '<i class="' + (marks[i] || '') + '"></i>').join(''); }
  function startRound(t, l) {
    topic = t; level = l; idx = 0; score = 0; correct = 0; marks = []; over = false; $('score').textContent = 0; drawMarks();
    list = []; for (let i = 0; i < ROUND; i++) list.push(t === 'make10' ? gen10(l) : genNum(t, l)); list.sort((x, y) => x.hard - y.hard);
    $('tip').style.opacity = 1; nextTruck();
  }
  async function nextTruck() {
    busy = true; prob = list[idx]; firstTry = true;
    unit = prob.mode === 'ten' ? prob.u : 1;
    if (truck) scene.remove(truck);
    truck = makeTruck(CAB[cabI++ % CAB.length]);
    if (prob.mode === 'ten') setSlots(prob.have, 0); else setSlots(0, 0);
    clearCrates();
    const showNum = prob.mode === 'num' || prob.u === 10;
    prob.choices.forEach((v, i) => {
      const g = makeCrate(+G.parse(v), showNum ? 'num' : 'cubes');
      const el = document.createElement('div'); el.className = 'tag'; el.innerHTML = MQ.fmt(String(v)); el.style.display = showNum ? '' : 'none'; $('labels').appendChild(el);
      const c = { g, el, v, x: -BL / 2 + i * (BL / 4) + 1, on: true }; g.position.set(c.x, BY, BZ); crates.push(c);
    });
    $('tank').innerHTML = prob.mode === 'ten' && prob.u === 1 && prob.a > 9 ? '<b>' + prob.a + '</b> = ' + (prob.a - prob.a % 10) + ' + ' + prob.a % 10 + T(' в кузове', ' in the truck') : prob.mode === 'ten' ? '<b>' + prob.a + '</b>' + T(' в кузове', ' in the truck') : '';
    showSign(MQ.fmt(prob.mode === 'ten' ? prob.q : ask(prob.q)));
    $('tip').textContent = prob.mode === 'ten' ? (prob.u === 1 ? (prob.a < 10 ? T('Сколько кубиков не хватает до 10? Кликни нужный поддон. Клавиши: ← → и пробел', 'How many blocks are missing to make 10? Click that pallet. Keys: ← → and Space') : T('Сколько не хватает до круглого числа? Кликни нужный поддон. Клавиши: ← → и пробел', 'How many are missing to the next ten? Click that pallet. Keys: ← → and Space'))
      : T('Сколько не хватает до 100? Палка = 10 кубиков. Кликни нужный поддон', 'How many are missing to make 100? A bar = 10 blocks. Click that pallet'))
      : T('Погрузи ящик с ответом. Клавиши: ← → и пробел', 'Load the crate with the answer. Keys: ← → and Space');
    await tween(1, k => { truck.position.x = -30 * (1 - k); truck.userData.w.forEach(w => w.rotation.y = truck.position.x); });
    MQ.sfx('thud');
    busy = false; sel = -1; beltSpeed = .9;
  }

  async function grab(c) {
    if (busy || over || MQ.paused || !c || !c.on) return;
    busy = true; beltSpeed = 0; MQ.sfx('tick'); $('tip').style.opacity = 0;
    const x0 = crane.x, z0 = crane.z;
    await tween(.45, k => { crane.x = x0 + (c.g.position.x - x0) * k; crane.z = z0 + (BZ - z0) * k; placeCrane(); });
    await tween(.35, k => { crane.y = 5.6 + (BY + 1.6 - 5.6) * k; placeCrane(); });
    MQ.sfx('pop'); c.on = false;
    const gx = c.g.position.x, lift = k => { c.g.position.set(crane.x, crane.y - 1.6, crane.z); };
    await tween(.35, k => { crane.y = BY + 1.6 + (5.2 - BY - 1.6) * k; placeCrane(); lift(); });
    const bx = truck.position.x + BEDX;
    await tween(.6, k => { crane.x = gx + (bx - gx) * k; crane.z = BZ + (TZ - BZ) * k; placeCrane(); lift(); c.g.rotation.z = Math.sin(k * Math.PI) * .12; });
    await tween(.3, k => { crane.y = 5.2 + (3.2 - 5.2) * k; placeCrane(); lift(); });
    MQ.sfx('thud'); MQ.hitstop(40);
    // пружины
    tween(.4, k => { truck.position.y = -Math.sin(k * Math.PI) * .18; });
    const sp = toScreen(bx, 3.4, TZ), ok = prob.ok(c.v);
    if (prob.mode === 'ten') {
      c.g.visible = false; setSlots(prob.have, +c.v, !ok);
      if (+c.v > prob.need) spill(+c.v - prob.need);
    }
    if (ok) await success(sp, c); else await fail(sp, c);
  }
  function spill(n) { // лишние кубики падают с кузова
    const cnt = Math.min(n, unit === 10 ? Math.ceil(n / 10) : n);
    for (let i = 0; i < cnt; i++) {
      const m = new THREE.Mesh(unit === 10 ? barG : cubeG, redM); m.position.set(truck.position.x + BEDX + 1.5 + i * .3, 2.4, TZ + (i % 2 ? 1 : -1)); scene.add(m);
      const vx = .8 + Math.random(), vz = (i % 2 ? 1 : -1) * (1 + Math.random());
      tween(.9, k => { m.position.x += vx * .03; m.position.z += vz * .03; m.position.y = 2.4 + 2.4 * k - 5 * k * k; m.rotation.x += .15; }, i * .05).then(() => scene.remove(m));
    }
  }
  async function success(sp, c) {
    if (firstTry) correct++; marks[idx] = firstTry ? 'on' : 'miss'; drawMarks();
    const r = MQ.good(sp.x, sp.y, { points: firstTry ? 10 : 5 }); score += r.points; $('score').textContent = score;
    showSign(MQ.fmt(solved(prob.q, prob.ans)));
    if (prob.mode === 'num') truck.attach(c.g);
    await tween(.3, k => { crane.y = 3.2 + 2.4 * k; placeCrane(); });
    MQ.sfx('combo');
    await wait(450);
    $('tank').innerHTML = '';
    await tween(.9, k => { truck.position.x = 30 * k * k; truck.userData.w.forEach(w => w.rotation.y = truck.position.x); });
    idx++;
    if (idx >= ROUND) return finish();
    await tween(.3, k => { crane.z = TZ + (1 - TZ) * k; placeCrane(); });
    nextTruck();
  }
  async function fail(sp, c) {
    firstTry = false;
    MQ.bad(sp.x, sp.y, { answer: prob.ans, explain: (prob.mode === 'ten' ? (+c.v < prob.need ? T('Не полный. ', 'Not full. ') : T('Перегруз. ', 'Too many. ')) : '') + prob.explain, ms: 3200 });
    const x0 = truck.position.x;
    await tween(.45, k => { truck.position.x = x0 + Math.sin(k * Math.PI * 6) * .12; }); truck.position.x = x0;
    await wait(500);
    // поддон обратно на ленту
    if (prob.mode === 'ten') setSlots(prob.have, 0);
    c.g.visible = true; c.g.rotation.z = 0;
    await tween(.3, k => { crane.y = 3.2 + 2.4 * k; placeCrane(); c.g.position.set(crane.x, crane.y - 1.6, crane.z); });
    const bx = crane.x, tx = -BL / 2 + .5;
    await tween(.6, k => { crane.x = bx + (tx - bx) * k; crane.z = TZ + (BZ - TZ) * k; placeCrane(); c.g.position.set(crane.x, crane.y - 1.6, crane.z); });
    c.g.position.set(tx, BY, BZ); c.x = tx; c.on = true; c.g.visible = true; c.el.style.opacity = .55; c.tried = true;
    await tween(.25, k => { crane.y = 5.2 + .4 * k; placeCrane(); });
    busy = false; beltSpeed = .9;
  }
  function finish() {
    over = true; busy = true; clearCrates(); $('tank').innerHTML = '';
    MQ.result({ correct, total: ROUND, score, title: correct >= 8 ? T('Смена закрыта', 'Shift complete') : T('Все грузовики уехали', 'All trucks loaded') });
  }

  // ---------- ввод ----------
  function pick(cx, cy) { let best = null, bd = 120; for (const c of crates) { if (!c.on) continue; const p = toScreen(c.g.position.x, BY + .6, BZ), d = Math.hypot(p.x - cx, (p.y - cy) * .8); if (d < bd) { bd = d; best = c; } } return best; }
  const canAct = () => !busy && !over && !MQ.paused;
  cv.addEventListener('pointermove', e => { if (!canAct()) return; const c = pick(e.clientX, e.clientY); const i = crates.indexOf(c); if (i !== sel) { sel = i; if (c) MQ.sfx('tick'); } cv.style.cursor = c ? 'pointer' : 'default'; });
  cv.addEventListener('pointerdown', e => { if (!canAct()) return; const c = pick(e.clientX, e.clientY); if (c) { sel = crates.indexOf(c); grab(c); } });
  addEventListener('keydown', e => {
    if (!canAct()) return;
    const order = crates.map((c, i) => i).filter(i => crates[i].on).sort((a, b) => crates[a].g.position.x - crates[b].g.position.x);
    if (!order.length) return;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { let k = order.indexOf(sel); k = k < 0 ? 0 : (k + (e.key === 'ArrowRight' ? 1 : -1) + order.length) % order.length; sel = order[k]; MQ.sfx('tick'); e.preventDefault(); }
    else if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowDown') { if (order.indexOf(sel) < 0) sel = order[0]; grab(crates[sel]); e.preventDefault(); }
  });
  MQ.autoplay = function () { if (!canAct() || !prob) return; const c = crates.find(c => c.on && prob.ok(c.v)); if (c) grab(c); };

  // ---------- кадр ----------
  placeCrane();
  const clock = new THREE.Clock();
  renderer.setAnimationLoop(() => {
    const d = Math.min(clock.getDelta(), .2), now = performance.now() / 1000;
    for (let i = tw.length - 1; i >= 0; i--) { const x = tw[i]; x.t += d; if (x.t < 0) continue; const k = Math.min(x.t / x.d, 1); x.fn(ease(k)); if (k >= 1) { tw.splice(i, 1); x.res(); } }
    for (const c of crates) if (c.on) { c.x += beltSpeed * d; if (c.x > BL / 2 - .5) c.x -= BL - 1; c.g.position.x = c.x; c.g.position.y = BY + (crates.indexOf(c) === sel && !busy ? .18 + Math.sin(now * 8) * .05 : 0); }
    for (const r of rollers) { r.position.x += beltSpeed * d * .5; if (r.position.x > BL / 2) r.position.x -= BL + 1.2; }
    if (!busy && !over) { const tg = sel >= 0 && crates[sel] && crates[sel].on ? crates[sel].g.position.x : 0; crane.x += (tg - crane.x) * Math.min(1, d * 3); crane.z += (2 - crane.z) * Math.min(1, d * 3); placeCrane(); }
    effect.render(scene, cam);
    cam.position.set(Math.sin(now * .2) * .3, 12.6 * camK, 17.2 * camK); cam.lookAt(0, .9, .9);
    for (const c of crates) { if (c.el.style.display === 'none') continue; const p = toScreen(c.g.position.x, c.g.position.y + 1.6, c.g.position.z); c.el.style.left = p.x + 'px'; c.el.style.top = p.y + 'px'; c.el.style.visibility = c.g.visible ? 'visible' : 'hidden'; c.el.classList.toggle('sel', crates.indexOf(c) === sel && !busy); }
    if (truck && $('tank').innerHTML) { const p = toScreen(truck.position.x + BEDX, 0, TZ + 1.45); const e = $('tank'); e.style.left = p.x + 'px'; e.style.top = p.y + 'px'; }
  });

  MQ.menu({
    title: { ru: 'Грузовик-десятка', en: 'Ten Truck' },
    intro: { ru: 'Грузовик уезжает, только когда в кузове ровно 10. Краном поставь поддон, которого не хватает. Лишнее упадёт, недогруз не поедет.', en: 'The truck only leaves with exactly 10 on board. Use the crane to load the pallet that is missing. Too many falls off, too few and it will not go.' },
    original: { id: 'make10', ru: 'Сколько до 10', en: 'Missing to 10', hint: '7 + ? = 10' },
    play: { ru: 'Грузить', en: 'Load up' },
    onStart: startRound
  });
}
