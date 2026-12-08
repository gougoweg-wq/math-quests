// node tools/gen.test.js : пересчитывает ответы генератора независимо, разбирая текст задачи
const G = require('../shared/gen.js');
const N = s => +String(s).replace(/−/g, '-');
function frac(s) { s = s.replace(/−/g, '-').trim(); const m = s.match(/^(-?\d+)\/(\d+)$/); return m ? +m[1] / +m[2] : +s; }
function solve(q) {
  q = q.replace(/−/g, '-');
  let m;
  if ((m = q.match(/^(\d+) ([+\-×÷]) (\d+)$/))) { const a = +m[1], b = +m[3]; return { '+': a + b, '-': a - b, '×': a * b, '÷': a / b }[m[2]]; }
  if ((m = q.match(/^(-?\d+(?:\/\d+)?) ([+\-×]) (-?\d+(?:\/\d+)?)$/))) { const a = frac(m[1]), b = frac(m[3]); return { '+': a + b, '-': a - b, '×': a * b }[m[2]]; }
  if ((m = q.match(/^(\d+)\/(\d+) (?:от|of) (\d+)$/))) return +m[1] / +m[2] * +m[3];
  if ((m = q.match(/^(\d+)% (?:от|of) (\d+)$/))) return +m[1] * +m[2] / 100;
  if ((m = q.match(/(\d+) (?:от|is) (\d+)\?$/))) return +m[1] / +m[2] * 100;
  if ((m = q.match(/(?:Цена|Price) (\d+), (?:скидка )?(\d+)%/))) return +m[1] * (1 - +m[2] / 100);
  if ((m = q.match(/^(\d+)% (?:числа равны|of a number is) (\d+)/))) return +m[2] * 100 / +m[1];
  if (q.includes('x')) { // линейное: ищем x перебором по двум точкам
    const [L, Rr] = q.split('=');
    const ev = (e, x) => Function('x', 'return ' + e.replace(/(\d)x/g, '$1*x').replace(/(\d)\(/g, '$1*(').replace(/-x/g, '-1*x'))(x);
    const f = x => ev(L, x) - ev(Rr, x), f0 = f(0), f1 = f(1);
    if (Math.abs(f1 - f0) < 1e-12) throw new Error('not linear/unique: ' + q);
    return -f0 / (f1 - f0);
  }
  throw new Error('unparsed: ' + q);
}
let n = 0, bad = 0;
for (const lang of ['ru', 'en']) for (const t of G.TOPICS) for (let l = 0; l < 3; l++) for (const int of [false, true]) for (let i = 0; i < 400; i++) {
  const p = G.make(t, l, { lang, int }); n++;
  const exp = solve(p.q);
  const err = [];
  if (Math.abs(exp - p.a) > 1e-9) err.push('answer ' + p.a + ' != ' + exp);
  if (!G.check(p, p.ans)) err.push('ans string mismatch ' + p.ans);
  if (int && p.a !== Math.round(p.a)) err.push('non-int under int');
  if (p.choices.length !== 4 || new Set(p.choices).size !== 4) err.push('choices ' + p.choices);
  if (p.choices.filter(c => G.check(p, c)).length !== 1) err.push('choices correct count ' + p.choices);
  if (t !== 'eq' && p.a < 0) err.push('negative answer');
  if (!p.hint || !p.explain) err.push('no hint/explain');
  if (/undefined|NaN|Infinity/.test(p.q + p.explain + p.hint + p.choices)) err.push('bad text');
  if (err.length) { bad++; if (bad < 15) console.log(t, l, lang, int, p.q, '|', err.join('; '), '|', p.explain); }
}
console.log(n + ' problems, ' + bad + ' bad');
process.exit(bad ? 1 : 0);
