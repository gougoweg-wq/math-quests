/* gen.js: генератор примеров Math Quests (браузер: window.MQGen, node: module.exports).
   make(topic, level, opts) -> задача:
     {topic, level, q, a, ans, choices, hint, explain, kind}
     q       текст примера ('7 + 5', '3/4 + 1/8', '20% от 150', '3x + 5 = 20')
     a       числовое значение ответа (для дробей тоже число, точное значение в af)
     af      {n,d} для дробных ответов
     ans     ответ строкой, как его показывать ('12', '7/8', '30', 'x = 5' -> '5')
     choices 4 варианта-строки, среди них ans, остальные из типичных ошибок
   topic: add sub mul div mix frac pct eq ; level 0..2
   opts: {lang:'ru'|'en', int:true (только целые ответы), n:число вариантов, max: верхняя граница ответа} */
(function (root) {
  function R(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { var t = a % b; a = b; b = t; } return a || 1; }
  function fr(n, d) { if (d < 0) { n = -n; d = -d; } var g = gcd(n, d); return { n: n / g, d: d / g }; }
  function fs(f) { return f.d === 1 ? String(f.n) : f.n + '/' + f.d; }
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = R(0, i), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  var TOPICS = ['add', 'sub', 'mul', 'div', 'mix', 'frac', 'pct', 'eq'];
  var LABELS = {
    add: ['Сложение', 'Addition'], sub: ['Вычитание', 'Subtraction'], mul: ['Умножение', 'Multiplication'],
    div: ['Деление', 'Division'], mix: ['Всё вперемешку', 'Mixed'], frac: ['Дроби', 'Fractions'],
    pct: ['Проценты', 'Percentages'], eq: ['Уравнения', 'Equations']
  };
  var M = '−'; // настоящий минус для показа

  // ---------- целые ----------
  function add(l, T) {
    var a, b;
    if (l === 0) { a = R(2, 12); b = R(2, 20 - a); }
    else if (l === 1) { a = R(14, 79); b = R(6, 99 - a); if (b < 6) b = 6; }
    else { a = R(120, 780); b = R(45, 999 - a); }
    var s = a + b, tens = Math.floor(b / 10) * 10, u = b - tens;
    return { q: a + ' + ' + b, a: s, hint: T('Сначала десятки, потом единицы', 'Tens first, then ones'),
      explain: tens && u ? a + ' + ' + tens + ' = ' + (a + tens) + ', ' + (a + tens) + ' + ' + u + ' = ' + s : a + ' + ' + b + ' = ' + s,
      miss: [s + 10, s - 10, s + 1, s - 1, a + u, s + 2] };
  }
  function sub(l, T) {
    var a, b;
    if (l === 0) { a = R(6, 20); b = R(2, a - 1); }
    else if (l === 1) { a = R(30, 99); b = R(7, a - 5); }
    else { a = R(200, 999); b = R(57, a - 30); }
    var d = a - b, tens = Math.floor(b / 10) * 10, u = b - tens;
    return { q: a + ' ' + M + ' ' + b, a: d, hint: T('Проверь сложением: ответ + ' + b + ' = ' + a, 'Check: answer + ' + b + ' = ' + a),
      explain: tens && u ? a + ' ' + M + ' ' + tens + ' = ' + (a - tens) + ', ' + (a - tens) + ' ' + M + ' ' + u + ' = ' + d : a + ' ' + M + ' ' + b + ' = ' + d,
      miss: [d + 10, d - 10, d + 1, d - 1, a + b, d + 2] };
  }
  function mul(l, T) {
    var a, b;
    if (l === 0) { a = pick([2, 3, 4, 5, 10]); b = R(2, 10); }
    else if (l === 1) { a = R(3, 9); b = R(3, 10); }
    else { a = R(3, 9); b = R(12, 25); }
    if (Math.random() < .5) { var t = a; a = b; b = t; }
    var p = a * b;
    return { q: a + ' × ' + b, a: p, hint: T(a + ' раз по ' + b, a + ' groups of ' + b),
      explain: b > 10 ? a + ' × ' + (b - b % 10) + ' = ' + a * (b - b % 10) + ', ' + a + ' × ' + b % 10 + ' = ' + a * (b % 10) + ', ' + T('вместе ', 'total ') + p
        : a > 10 ? b + ' × ' + (a - a % 10) + ' = ' + b * (a - a % 10) + ', ' + b + ' × ' + a % 10 + ' = ' + b * (a % 10) + ', ' + T('вместе ', 'total ') + p
        : a + ' × ' + b + ' = ' + p,
      miss: [p + a, p - a, p + b, p - b, a + b, p + 1] };
  }
  function div(l, T) {
    var b, q;
    if (l === 0) { b = pick([2, 3, 4, 5, 10]); q = R(2, 10); }
    else if (l === 1) { b = R(3, 9); q = R(3, 10); }
    else { b = R(3, 9); q = R(12, 25); }
    var a = b * q;
    return { q: a + ' ÷ ' + b, a: q, hint: T('Какое число × ' + b + ' даёт ' + a + '?', 'What times ' + b + ' makes ' + a + '?'),
      explain: q + ' × ' + b + ' = ' + a + T(', значит ', ', so ') + a + ' ÷ ' + b + ' = ' + q,
      miss: [q + 1, q - 1, q + 2, b, a - b, q * 2] };
  }

  // ---------- дроби ----------
  function frac(l, T, o) {
    if (o.int) { // дробь от числа, ответ целый
      var d = l === 0 ? pick([2, 4, 5, 10]) : l === 1 ? R(3, 8) : R(3, 12), n = l === 0 ? 1 : R(1, d - 1);
      if (gcd(n, d) > 1) n = 1;
      var k = R(2, l === 2 ? 12 : 9), whole = d * k, ans = n * k;
      return { q: n + '/' + d + T(' от ', ' of ') + whole, a: ans, hint: T('Раздели на ' + d + ', возьми ' + n, 'Divide by ' + d + ', take ' + n),
        explain: whole + ' ÷ ' + d + ' = ' + k + (n > 1 ? ', ' + k + ' × ' + n + ' = ' + ans : ''),
        miss: [k, ans + k, whole - ans, ans + 1, whole / 2 | 0, ans - 1] };
    }
    var x, y, r, op, q;
    if (l === 0) { // одинаковый знаменатель
      var dd = R(4, 12), a1 = R(1, dd - 2), b1 = R(1, dd - 1 - a1);
      op = Math.random() < .6 ? '+' : M;
      if (op === M && a1 < b1) { var t = a1; a1 = b1; b1 = t; }
      if (op === M && a1 === b1) a1++;
      x = fr(a1, dd); y = fr(b1, dd); q = a1 + '/' + dd + ' ' + op + ' ' + b1 + '/' + dd;
      r = fr(op === '+' ? a1 + b1 : a1 - b1, dd);
      return { q: q, af: r, hint: T('Знаменатель не меняется, складываем числители', 'Keep the bottom, work with the tops'),
        explain: (op === '+' ? a1 + ' + ' + b1 : a1 + ' ' + M + ' ' + b1) + ' = ' + (op === '+' ? a1 + b1 : a1 - b1) + T(' долей из ', ' parts of ') + dd + ' → ' + fs(r),
        fmiss: [fr(op === '+' ? a1 + b1 : a1 - b1, dd * 2), fr((op === '+' ? a1 + b1 : a1 - b1) + 1, dd), fr(Math.max(1, (op === '+' ? a1 + b1 : a1 - b1) - 1), dd), fr(op === '+' ? a1 + b1 : a1 - b1 + 2, dd)] };
    }
    if (l === 1) { // разные знаменатели, один кратен другому
      var d1 = pick([2, 3, 4, 5]), m = pick([2, 3]), d2 = d1 * m, n1 = R(1, d1 - 1), n2 = R(1, d2 - 1);
      while (gcd(n1, d1) > 1) n1 = R(1, d1 - 1); while (gcd(n2, d2) > 1) n2 = R(1, d2 - 1);
      op = Math.random() < .6 ? '+' : M;
      var v = op === '+' ? n1 * m + n2 : n1 * m - n2;
      if (v <= 0) { op = '+'; v = n1 * m + n2; }
      r = fr(v, d2); q = n1 + '/' + d1 + ' ' + op + ' ' + n2 + '/' + d2;
      return { q: q, af: r, hint: T('Приведи к знаменателю ' + d2, 'Make both into ' + d2 + 'ths'),
        explain: n1 + '/' + d1 + ' = ' + n1 * m + '/' + d2 + ', ' + n1 * m + ' ' + op + ' ' + n2 + ' = ' + v + ' → ' + fs(r),
        fmiss: [fr(op === '+' ? n1 + n2 : Math.max(1, Math.abs(n1 - n2)), d1 + d2), fr(v + 1, d2), fr(Math.abs(v - 1) || 2, d2), fr(op === '+' ? n1 + n2 : n1, d2)] };
    }
    // l2: взаимно простые знаменатели или умножение
    if (Math.random() < .5) {
      var e1 = R(2, 5), e2 = R(2, 6); while (gcd(e1, e2) !== 1) e2 = R(2, 7);
      var p1 = R(1, e1 - 1), p2 = R(1, e2 - 1); op = Math.random() < .5 ? '+' : M;
      var num = op === '+' ? p1 * e2 + p2 * e1 : p1 * e2 - p2 * e1;
      if (num <= 0) { op = '+'; num = p1 * e2 + p2 * e1; }
      r = fr(num, e1 * e2); q = p1 + '/' + e1 + ' ' + op + ' ' + p2 + '/' + e2;
      return { q: q, af: r, hint: T('Общий знаменатель ' + e1 * e2, 'Common denominator ' + e1 * e2),
        explain: p1 + '/' + e1 + ' = ' + p1 * e2 + '/' + e1 * e2 + ', ' + p2 + '/' + e2 + ' = ' + p2 * e1 + '/' + e1 * e2 + ' → ' + fs(r),
        fmiss: [fr(op === '+' ? p1 + p2 : Math.max(1, Math.abs(p1 - p2)), e1 + e2), fr(num + 1, e1 * e2), fr(Math.abs(num - 1) || 3, e1 * e2), fr(op === '+' ? p1 + p2 : p1, e1 * e2)] };
    }
    var g1 = R(2, 6), g2 = R(2, 7), f1 = fr(R(1, g1 - 1), g1), f2 = fr(R(1, g2 - 1), g2);
    r = fr(f1.n * f2.n, f1.d * f2.d);
    return { q: fs(f1) + ' × ' + fs(f2), af: r, hint: T('Числитель на числитель, знаменатель на знаменатель', 'Top × top, bottom × bottom'),
      explain: f1.n + '·' + f2.n + ' / ' + f1.d + '·' + f2.d + ' = ' + f1.n * f2.n + '/' + f1.d * f2.d + (gcd(f1.n * f2.n, f1.d * f2.d) > 1 ? ' = ' + fs(r) : ''),
      fmiss: [fr(f1.n + f2.n, f1.d + f2.d), fr(f1.n * f2.d, f1.d * f2.n), fr(f1.n * f2.n + 1, f1.d * f2.d), fr(f1.n * f2.n, f1.d * f2.d + 1)] };
  }

  // ---------- проценты ----------
  function pct(l, T) {
    var p, w, a;
    if (l === 0) { p = pick([10, 50, 25, 100]); w = (p === 25 ? 4 : p === 50 ? 2 : 10) * R(2, 30); a = w * p / 100;
      return { q: p + '%' + T(' от ', ' of ') + w, a: a, hint: p === 50 ? T('50% это половина', '50% is a half') : p === 25 ? T('25% это четверть', '25% is a quarter') : p === 10 ? T('10% это одна десятая', '10% is one tenth') : T('100% это всё число', '100% is the whole'),
        explain: p + '% = ' + (p === 50 ? '1/2' : p === 25 ? '1/4' : p === 10 ? '1/10' : '1') + ', ' + w + (p === 100 ? '' : ' ÷ ' + 100 / p) + ' = ' + a,
        miss: [a * 2, a + 10, w - a, a / 2 | 0, a + 5, w] };
    }
    if (l === 1) { p = pick([20, 30, 40, 60, 70, 75, 5, 15]); w = R(2, 20) * (p % 10 ? 20 : 10); a = w * p / 100;
      var ten = w / 10;
      return { q: p + '%' + T(' от ', ' of ') + w, a: a, hint: T('Найди 10%, потом сколько раз по 10%', 'Find 10% first'),
        explain: p === 75 ? w + ' ÷ 4 × 3 = ' + a : p === 5 ? '10% = ' + ten + ', 5% = ' + a : p === 15 ? '10% = ' + ten + ', 5% = ' + ten / 2 + ', ' + T('вместе ', 'total ') + a : '10% = ' + ten + ', ' + p / 10 + ' × ' + ten + ' = ' + a,
        miss: [ten, a + ten, w - a, a * 2, a - ten, p] };
    }
    var k = R(0, 2);
    if (k === 0) { // какой процент
      w = pick([20, 25, 40, 50, 80, 200]); p = pick([5, 10, 20, 25, 40, 50, 75]); a = w * p / 100;
      if (a !== Math.round(a)) { w = 200; a = w * p / 100; }
      return { q: T('Сколько % составляет ', 'What % of ') + a + T(' от ', ' is ') + w + '?', a: p, unit: '%',
        hint: T(a + ' / ' + w + ' и умножь на 100', a + ' / ' + w + ', times 100'), explain: a + ' / ' + w + ' = ' + p / 100 + ' = ' + p + '%',
        miss: [p + 10, p / 2, 100 - p, p * 2, w - a, p + 5] };
    }
    if (k === 1) { // цена со скидкой
      p = pick([10, 20, 25, 30, 50]); w = R(3, 40) * 20; a = w - w * p / 100;
      return { q: T('Цена ' + w + ', скидка ' + p + '%. Новая цена?', 'Price ' + w + ', ' + p + '% off. New price?'), a: a,
        hint: T('Найди скидку и вычти её', 'Find the discount, then subtract'), explain: p + '% ' + T('от ', 'of ') + w + ' = ' + w * p / 100 + ', ' + w + ' ' + M + ' ' + w * p / 100 + ' = ' + a,
        miss: [w * p / 100, w - p, a + 10, w + w * p / 100, a - 10, w] };
    }
    p = pick([10, 20, 25, 50]); a = R(2, 30) * (p === 25 ? 4 : 2); w = a * 100 / p; // найти целое
    return { q: T(p + '% числа равны ' + a + '. Найди число', p + '% of a number is ' + a + '. Find the number'), a: w,
      hint: T('Сколько раз ' + p + '% помещается в 100%?', 'How many ' + p + '% make 100%?'), explain: a + ' × ' + 100 / p + ' = ' + w,
      miss: [a * p / 100, a + p, w / 2, w + a, a * 10, w * 2] };
  }

  // ---------- уравнения ----------
  function eq(l, T) {
    var x = R(l === 2 ? -6 : 1, l === 0 ? 12 : 10); if (x === 0) x = 3;
    var a, b, c, d, q, ex;
    function lin(k, s) { return (k === 1 ? '' : k === -1 ? M : k < 0 ? M + (-k) : k) + 'x' + (s ? (s > 0 ? ' + ' + s : ' ' + M + ' ' + (-s)) : ''); }
    function num(v) { return v < 0 ? M + (-v) : String(v); }
    if (l === 0) {
      var k = R(0, 2);
      if (k === 0) { b = R(2, 20); q = 'x + ' + b + ' = ' + (x + b); ex = 'x = ' + (x + b) + ' ' + M + ' ' + b + ' = ' + x; }
      else if (k === 1) { b = R(2, 15); q = 'x ' + M + ' ' + b + ' = ' + (x - b < 0 ? M + (b - x) : x - b); ex = 'x = ' + num(x - b) + ' + ' + b + ' = ' + x; }
      else { a = R(2, 9); q = a + 'x = ' + a * x; ex = 'x = ' + a * x + ' ÷ ' + a + ' = ' + x; }
      return { q: q, a: x, hint: T('Сделай обратное действие', 'Undo the operation'), explain: ex, miss: [x + 1, x - 1, x * 2, x + 2, -x, x + 10] };
    }
    if (l === 1) {
      a = R(2, 9); b = R(1, 20) * (Math.random() < .3 ? -1 : 1); c = a * x + b;
      return { q: lin(a, b) + ' = ' + num(c), a: x, hint: T('Сначала убери ' + num(b) + ', потом раздели на ' + a, 'Remove ' + num(b) + ' first, then divide by ' + a),
        explain: a + 'x = ' + num(c) + (b > 0 ? ' ' + M + ' ' + b : ' + ' + (-b)) + ' = ' + num(c - b) + ', x = ' + num(c - b) + ' ÷ ' + a + ' = ' + num(x),
        miss: [(c + b) / a | 0, x + 1, x - 1, c - b, x * 2, x + 2] };
    }
    if (Math.random() < .5) {
      a = R(3, 9); c = R(1, a - 1); b = R(-12, 12); d = (a - c) * x + b;
      return { q: lin(a, b) + ' = ' + lin(c, d), a: x, hint: T('Собери x слева, числа справа', 'x terms left, numbers right'),
        explain: (a - c) + 'x = ' + num(d) + (b >= 0 ? ' ' + M + ' ' + b : ' + ' + (-b)) + ' = ' + num(d - b) + ', x = ' + num(x),
        miss: [x + 1, x - 1, -x, x * 2, (d + b) / (a - c) | 0, x + 3] };
    }
    a = R(2, 5); b = R(1, 6) * (Math.random() < .4 ? -1 : 1); c = a * (x + b);
    return { q: a + '(x ' + (b > 0 ? '+ ' + b : M + ' ' + (-b)) + ') = ' + num(c), a: x, hint: T('Раздели обе части на ' + a, 'Divide both sides by ' + a),
      explain: 'x ' + (b > 0 ? '+ ' + b : M + ' ' + (-b)) + ' = ' + num(c / a) + ', x = ' + num(x),
      miss: [c / a | 0, x + 1, x - 1, -x, c - b, x + 2] };
  }

  var F = { add: add, sub: sub, mul: mul, div: div, frac: frac, pct: pct, eq: eq };

  function choicesInt(a, miss, n) {
    var seen = {}, out = [a]; seen[a] = 1;
    for (var i = 0; i < miss.length && out.length < n; i++) {
      var c = Math.round(miss[i]); if (!isFinite(c) || seen[c] || (a >= 0 && c < 0)) continue; seen[c] = 1; out.push(c);
    }
    var g = 0, sp = Math.max(3, Math.round(Math.abs(a) * .2));
    while (out.length < n && g++ < 300) { var c2 = a + R(-sp, sp); if (seen[c2] || (a >= 0 && c2 < 0)) continue; seen[c2] = 1; out.push(c2); }
    return shuffle(out);
  }
  function choicesFrac(r, miss, n) {
    var seen = {}, out = [fs(r)]; seen[fs(r)] = 1;
    function push(f) { if (!f || f.n <= 0 || !isFinite(f.n) || !isFinite(f.d) || f.d <= 0) return; var s = fs(f); if (seen[s] || Math.abs(f.n / f.d - r.n / r.d) < 1e-9) return; seen[s] = 1; out.push(s); }
    miss.forEach(function (f) { if (out.length < n) push(f); });
    var g = 0; while (out.length < n && g++ < 200) push(fr(r.n + R(1, 3), r.d + R(0, 2)));
    return shuffle(out.slice(0, n));
  }
  function numStr(v) { return v < 0 ? M + (-v) : String(v); }

  function make(topic, level, opts) {
    opts = opts || {}; var lang = opts.lang || 'ru', n = opts.n || 4;
    var T = function (ru, en) { return lang === 'en' ? en : ru; };
    level = Math.max(0, Math.min(2, level | 0));
    var t = topic === 'mix' ? pick(['add', 'sub', 'mul', 'div']) : (F[topic] ? topic : 'add');
    for (var tries = 0; tries < 50; tries++) {
      var p = F[t](level, T, opts);
      if (p.af) {
        if (!opts.int && p.af.d === 1) continue;
        if (opts.int && p.af.d !== 1) continue;
        p.a = p.af.n / p.af.d; p.ans = fs(p.af);
        p.choices = p.af.d === 1 ? choicesInt(p.a, [], n).map(numStr) : choicesFrac(p.af, p.fmiss || [], n);
      } else {
        if (opts.int && p.a !== Math.round(p.a)) continue;
        p.ans = numStr(p.a);
        p.choices = choicesInt(p.a, p.miss || [], n).map(numStr);
      }
      if (opts.max != null && Math.abs(p.a) > opts.max) continue;
      if (opts.min != null && p.a < opts.min) continue;
      delete p.miss; delete p.fmiss;
      p.topic = t; p.level = level; p.kind = LABELS[t][lang === 'en' ? 1 : 0];
      return p;
    }
    return make('add', 0, opts);
  }
  // сравнение ответа игрока со значением: '3/4', '0.75', '−2', '2'
  function parse(s) {
    s = String(s).trim().replace(/[−–]/g, '-').replace(',', '.').replace(/^x\s*=\s*/, '');
    var m = s.match(/^(-?\d+)\s*\/\s*(\d+)$/); if (m) return +m[1] / +m[2];
    return s === '' ? NaN : +s;
  }
  function check(p, s) { return Math.abs(parse(s) - p.a) < 1e-9; }
  function label(t, lang) { return LABELS[t] ? LABELS[t][lang === 'en' ? 1 : 0] : t; }

  var api = { make: make, check: check, parse: parse, label: label, TOPICS: TOPICS, R: R, pick: pick, shuffle: shuffle, fr: fr, fs: fs, gcd: gcd };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.MQGen = api;
})(this);
