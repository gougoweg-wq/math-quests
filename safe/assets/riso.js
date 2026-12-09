/* riso.js: 3D в стиле ризографа для игр Math Quests (копия лежит в assets/ каждой 3D-игры агента 2).
   Плоские краски палитры, тень = наложение синей краски + растровые точки, чернильный контур (OutlineEffect),
   бумажный фон. Без постобработки: работает и на программном WebGL (swiftshader). */
import * as THREE from 'three';
import { OutlineEffect } from 'three/addons/effects/OutlineEffect.js';

export const C = { paper: 0xF2EFE6, paper2: 0xE6E1D3, ink: 0x1F1D24, muted: 0x5D5866, blue: 0x0068A8, pink: 0xFF48B0, yellow: 0xFFE800, green: 0x00A95C, red: 0xFF665E };
export const HEX = { paper: '#F2EFE6', paper2: '#E6E1D3', ink: '#1F1D24', muted: '#5D5866', blue: '#0068A8', pink: '#FF48B0', yellow: '#FFE800', green: '#00A95C', red: '#FF665E' };
// краска k (0..1) на бумаге: умножение, как на ризографе
export function tint(hex, k) {
  const p = new THREE.Color(C.paper), c = new THREE.Color(hex), o = new THREE.Color();
  o.r = p.r * (1 - k + k * c.r); o.g = p.g * (1 - k + k * c.g); o.b = p.b * (1 - k + k * c.b); return o;
}

const grad = (function () { const t = new THREE.DataTexture(new Uint8Array([0, 128, 255]), 3, 1, THREE.RedFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
const dotU = { value: 6 };
// плоская краска с растровой тенью
export function toon(hex, o) {
  o = o || {};
  const m = new THREE.MeshToonMaterial({ color: hex, gradientMap: grad, transparent: !!o.transparent, opacity: o.opacity == null ? 1 : o.opacity, side: o.side || THREE.FrontSide });
  const shade = new THREE.Color(o.shade == null ? 0xB8C7DE : o.shade);
  m.onBeforeCompile = function (s) {
    s.uniforms.risoDot = dotU; s.uniforms.risoShade = { value: shade };
    s.fragmentShader = 'uniform float risoDot;\nuniform vec3 risoShade;\n' + s.fragmentShader.replace('#include <opaque_fragment>',
      'float risoLit = dot(outgoingLight, vec3(.299,.587,.114)) / max(dot(diffuseColor.rgb, vec3(.299,.587,.114)), .0001);\n' +
      'vec2 risoP = mat2(.7071,-.7071,.7071,.7071) * gl_FragCoord.xy / risoDot;\n' +
      'float risoD = length(fract(risoP) - .5);\n' +
      'float risoR = .34 * smoothstep(.9, .45, risoLit);\n' +
      'outgoingLight = diffuseColor.rgb * mix(vec3(1.), risoShade, step(risoLit, .7));\n' +
      'outgoingLight *= mix(vec3(1.), vec3(.42,.4,.46), smoothstep(risoR + .06, risoR - .06, risoD) * step(.01, risoR));\n' +
      'outgoingLight += totalEmissiveRadiance;\n' +
      '#include <opaque_fragment>');
  };
  m.customProgramCacheKey = function () { return 'riso'; };
  if (o.noOutline) m.userData.outlineParameters = { visible: false };
  return m;
}
export function flat(hex, o) { // без тени (надписи, бумага)
  o = o || {}; const m = new THREE.MeshBasicMaterial({ color: hex == null ? 0xffffff : hex, map: o.map || null, transparent: !!o.transparent, opacity: o.opacity == null ? 1 : o.opacity, depthWrite: o.depthWrite !== false, side: o.side || THREE.FrontSide });
  if (o.noOutline !== false) m.userData.outlineParameters = { visible: false };
  return m;
}

// программный WebGL (SwiftShader и т.п.): без MSAA, иначе кадр стоит слишком дорого
export function glName() {
  try { const c = document.createElement('canvas'), gl = c.getContext('webgl2') || c.getContext('webgl'), e = gl && gl.getExtension('WEBGL_debug_renderer_info');
    const n = gl ? String(gl.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : gl.RENDERER)) : ''; const lc = gl && gl.getExtension('WEBGL_lose_context'); if (lc) lc.loseContext(); return n; } catch (x) { return ''; }
}
export const SOFT = /SwiftShader|llvmpipe|Software|Microsoft Basic/i.test(glName());
export function setup(canvas, o) {
  o = o || {};
  const r = new THREE.WebGLRenderer({ canvas: canvas, antialias: o.antialias != null ? o.antialias : !SOFT, powerPreference: 'high-performance' });
  r.setClearColor(C.paper, 1); r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.NoToneMapping;
  const scene = new THREE.Scene(); scene.fog = new THREE.Fog(C.paper, o.fogNear || 30, o.fogFar || 80);
  scene.add(new THREE.AmbientLight(0xffffff, Math.PI * .45));
  const sun = new THREE.DirectionalLight(0xffffff, Math.PI * .55); sun.position.set(-4, 9, 6); scene.add(sun); scene.add(sun.target);
  const effect = new OutlineEffect(r, { defaultThickness: o.thickness || .0075, defaultColor: new THREE.Color(C.ink).toArray(), defaultKeepAlive: true });
  function dpr() { dotU.value = Math.max(4, 5.5 * r.getPixelRatio()); }
  dpr();
  return { renderer: r, scene: scene, sun: sun, effect: effect, refreshDots: dpr };
}

// перекраска готовой модели: функция map(имя материала, цвет) -> цвет палитры
export function restyle(root, map) {
  const cache = {};
  root.traverse(function (o) {
    if (!o.isMesh) return;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    const out = mats.map(function (mt) { const hex = map(mt.name || '', mt.color ? mt.color.getHex() : 0x888888); return cache[hex] || (cache[hex] = toon(hex)); });
    o.material = Array.isArray(o.material) ? out : out[0];
  });
}

// растровая «тень-клякса» под предметом
let blobTex = null;
export function blob(r) {
  if (!blobTex) {
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
    g.fillStyle = HEX.ink;
    for (let y = 4; y < 128; y += 8) for (let x = 4 + ((y / 8) % 2) * 4; x < 128; x += 8) { const d = Math.hypot(x - 64, y - 64) / 60; if (d < 1) { g.beginPath(); g.arc(x, y, 2.9 * (1 - d * d * .7), 0, 7); g.fill(); } }
    blobTex = new THREE.CanvasTexture(c); blobTex.colorSpace = THREE.SRGBColorSpace;
  }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 2), flat(0xffffff, { map: blobTex, transparent: true, opacity: .55, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.renderOrder = 1; return m;
}

export function fontsReady() {
  if (!document.fonts || !document.fonts.load) return Promise.resolve();
  return Promise.all([document.fonts.load('400 40px "Dela Gothic One"', '0123456789−/'), document.fonts.load('400 40px "Dela Gothic One"', 'Ая'), document.fonts.load('800 20px "Golos Text"')]).catch(function () {});
}

// число или дробь на бумажной табличке -> canvas
export function drawLabel(g, text, x, y, size, color) {
  text = String(text); g.fillStyle = color || HEX.ink; g.textAlign = 'center'; g.textBaseline = 'middle';
  const m = text.match(/^(−?\d+)\/(\d+)$/);
  if (m) { const fs = size * .6; g.font = '400 ' + fs + 'px "Dela Gothic One"'; const w = Math.max(g.measureText(m[1]).width, g.measureText(m[2]).width);
    g.fillText(m[1], x, y - fs * .55); g.fillText(m[2], x, y + fs * .62); g.fillRect(x - w / 2 - fs * .1, y - fs * .06, w + fs * .2, Math.max(3, fs * .09)); return; }
  g.font = '400 ' + size + 'px "Dela Gothic One"'; g.fillText(text, x, y + size * .04);
}
export function fitSize(g, text, size, maxW) {
  text = String(text); if (/^(−?\d+)\/(\d+)$/.test(text)) return size;
  g.font = '400 ' + size + 'px "Dela Gothic One"'; const w = g.measureText(text).width; return w > maxW ? size * maxW / w : size;
}
export function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
