// node tools/sync.js [id ...] (без аргументов: все игры) : копирует общий слой shared/ в lib/ каждой игры (папка с game.json),
// чтобы каждая папка игры была самодостаточной (платформа RTS берёт папку целиком).
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), SH = path.join(ROOT, 'shared');
function cp(src, dst) { fs.mkdirSync(path.dirname(dst), { recursive: true }); fs.copyFileSync(src, dst); }
function cpdir(src, dst, skip) { for (const f of fs.readdirSync(src)) { const s = path.join(src, f), d = path.join(dst, f); if (skip && skip(s)) continue; fs.statSync(s).isDirectory() ? cpdir(s, d, skip) : cp(s, d); } }
let n = 0; const only = process.argv.slice(2);
for (const dir of (only.length ? only : fs.readdirSync(ROOT))) {
  const gj = path.join(ROOT, dir, 'game.json'); if (!fs.existsSync(gj)) continue;
  const meta = JSON.parse(fs.readFileSync(gj, 'utf8')), lib = path.join(ROOT, dir, 'lib');
  fs.rmSync(lib, { recursive: true, force: true });
  ['kit.css', 'kit.js', 'gen.js'].forEach(f => cp(path.join(SH, f), path.join(lib, f)));
  cpdir(path.join(SH, 'fonts'), path.join(lib, 'fonts'));
  if (meta.three) cpdir(path.join(SH, 'three'), path.join(lib, 'three'), s => !meta.draco && s.includes(path.join('addons', 'libs')));
  n++;
}
console.log('synced ' + n + ' games');
