// Satino brand training – reference implementation (beta: Module 0 lobby, Module 1 brand fundamentals, Module 2 customer world, the Satino house around them)
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeVertices, mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';

const gsap = window.gsap;
const SHOW_REVIEW_NOTES = true;
// REVIEW MODE for the department: every room and every station is open from the start, in any order,
// and a station always starts from the beginning. Set to false before the course goes to learners.
const REVIEW_MODE = true;
const $ = (id) => document.getElementById(id);
// startup downloads all start at once (they used to wait for each other room after room); loadModel and loadTex take them from here
const PRE_URL = (u) => u;
const preFetch = (list) => list.map((u) => [u, fetch(PRE_URL(u)).catch(() => new Promise((res) => setTimeout(res, 1500)).then(() => fetch(PRE_URL(u)))).then((r) => { if (!r.ok) throw new Error(`${u}: ${r.status}`); return r.blob(); })]);
const PRE = new Map(preFetch([
  'models/archive.glb', 'models/archive_lm.webp', 'models/satino_woman.glb', 'models/satino_man.glb', 'models/lobby.glb', 'models/lobby_lm.webp',
  'models/satino_brand_video_poster.jpg', 'textures/floor_albedo.webp', 'textures/floor_normal.webp', 'textures/floor_rough.webp', 'textures/wall_albedo.webp', 'textures/wall_normal.webp',
  'textures/oak_albedo.webp', 'textures/oak_normal.webp', 'textures/oak_rough.webp', 'textures/rug_albedo.webp', 'textures/rug_normal.webp', 'textures/fabric_albedo.webp',
  'textures/fabric_normal.webp', 'textures/brushed_normal.webp', 'textures/brushed_rough.webp', 'textures/peel_normal.webp', 'textures/concrete_albedo.webp', 'textures/concrete_normal.webp',
  'textures/concrete_rough.webp', 'textures/satin_rough.webp', 'textures/leaf_paddle_albedo.webp', 'textures/leaf_paddle_normal.webp', 'textures/leaf_narrow_albedo.webp', 'textures/leaf_narrow_normal.webp',
  'textures/parquet_albedo.webp', 'textures/parquet_normal.webp', 'textures/parquet_rough.webp', 'textures/walnut_albedo.webp', 'textures/walnut_normal.webp', 'textures/walnut_rough.webp',
  'textures/leather_albedo.webp', 'textures/leather_normal.webp', 'textures/leather_rough.webp', 'textures/wool_albedo.webp', 'textures/wool_normal.webp', 'textures/limestone_albedo.webp',
  'textures/limestone_normal.webp', 'textures/limestone_rough.webp',
]));
const PRE_ROOMS = [
  'models/customer.glb', 'models/customer_lm.webp', 'textures/parquet_honey_albedo.webp', 'models/strategy.glb',
  'models/strategy_lm.webp', 'models/showroom.glb', 'models/showroom_lm.webp', 'models/tx_skip_d.jpg', 'models/tx_skip_r.jpg', 'models/tx_asph_d.jpg',
  'models/tx_asph_r.jpg', 'models/tx_brick_d.jpg', 'models/tx_brick_n.jpg', 'models/tx_brick_r.jpg', 'models/tx_wtile_d.jpg', 'models/tx_wtile_n.jpg',
  'models/tx_floor_d.jpg', 'models/tx_floor_n.jpg', 'models/tx_conc_d.jpg', 'models/tx_conc_n.jpg', 'models/tx_wood_d.jpg', 'models/tx_grass_d.jpg',
  'models/tx_plast_d.jpg', 'models/tx_corr_d.jpg', 'models/mini_truck_ai.glb', 'models/mini_wash_ai.glb', 'models/satino_bin_ai.glb', 'models/mini_hall_ai.glb',
  'models/mini_yard_ai.glb', 'models/mini_mill_ai.glb', 'models/pod_case.glb', 'models/pod_micro.glb', 'models/pod_hat.glb', 'models/pod_tools.glb',
  'models/pod_parts.glb', 'models/desk_ai.glb', 'models/plant_ai.glb',
  'models/story.glb', 'models/story_lm.webp', 'models/story_seat.glb', 'models/story_stool.glb',
  'models/studio.glb', 'models/studio_lm.webp',
  'models/terrace.glb', 'models/terrace_dusk.webp', 'models/terrace_night.webp',
];
PRE.forEach((p) => p.catch(() => {})); // a failed prefetch falls back to a normal load
async function preBlob(url) { const p = PRE.get(url); if (!p) return null; PRE.delete(url); try { return await p; } catch (e) { return null; } }
const stage = $('stage');
const T = await (await fetch('texts.json')).json();
const PINK = '#e1007d';
const PINK_C = new THREE.Color(PINK);
const V3 = THREE.Vector3;
let R = null; // the room the player is in (lobby or archive)

// ======================================================================
// Stage, renderer, scene
// ======================================================================
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.toneMappingExposure = 1.65; // feedback Dec 2026: lighter overall (was 1.25)
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
stage.prepend(renderer.domElement);
let SCALE = 1, STAGE_RECT = { left: 0, top: 0 }; // where the stage sits on the screen, in screen pixels (from fit(), so it does not depend on how a browser reports zoomed boxes)
const ptStage = (cx, cy) => [(cx - STAGE_RECT.left) / SCALE, (cy - STAGE_RECT.top) / SCALE]; // a pointer position in stage pixels
const domScale = () => stage.getBoundingClientRect().width / 1920; // how getBoundingClientRect measures inside the stage (older browsers report zoomed boxes unscaled)
const ZOOM = CSS.supports('zoom', '0.5'); // CSS zoom lays text out at the real pixel size, so it stays crisp (a scale transform blurs it)
function fit() {
  SCALE = Math.min(innerWidth / 1920, innerHeight / 1080);
  const left = Math.round((innerWidth - 1920 * SCALE) / 2), top = Math.round((innerHeight - 1080 * SCALE) / 2); STAGE_RECT = { left, top };
  if (ZOOM) { stage.style.zoom = SCALE; stage.style.transform = 'none'; stage.style.left = `${left / SCALE}px`; stage.style.top = `${top / SCALE}px`; }
  else { stage.style.transform = `scale(${SCALE})`; stage.style.left = `${left}px`; stage.style.top = `${top}px`; }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2) * SCALE);
  renderer.setSize(1920, 1080, false);
}
addEventListener('resize', fit);
fit();

const scene = new THREE.Scene();
scene.background = new THREE.Color('#f1eeea');
const env = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
const camera = new THREE.PerspectiveCamera(16.5, 1920 / 1080, 0.5, 100);

await Promise.all(['300', '400', '500', '700', '800'].map((w) => document.fonts.load(`${w} 40px "Restart Hard"`)));

// ======================================================================
// Helpers: canvas textures and text
// ======================================================================
function canvasTex(w, h, draw, flip = false) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'), rec = textRec(g); g.save(); draw(g, w, h); g.restore(); // save/restore: every redraw starts from the default state
  const t = new THREE.CanvasTexture(c); t.flipY = flip; t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = renderer.capabilities.getMaxAnisotropy(); t.userData.text = true;
  t.userData.crisp = { rec, w, h, redraw: () => { g.clearRect(0, 0, w, h); g.save(); draw(g, w, h); g.restore(); t.needsUpdate = true; } }; // see "Crisp print"
  return t;
}
function textRec(g) { // records every plain fillText of a canvas, so the text can be shown as crisp HTML (rec.hide leaves it out of the canvas)
  if (g.__rec) return g.__rec;
  const W = g.canvas.width, H = g.canvas.height, rec = { items: [], hide: false, ver: 0, clip: 0 }; g.__rec = rec;
  const fill = g.fillText.bind(g), fr = g.fillRect.bind(g), cr = g.clearRect.bind(g), di = g.drawImage.bind(g), sv = g.save.bind(g), rs = g.restore.bind(g), cl = g.clip.bind(g);
  const full = (x, y, w, h) => x <= 0 && y <= 0 && x + w >= W && y + h >= H && g.getTransform().isIdentity;
  const reset = () => { if (rec.items.length) { rec.items = []; rec.ver++; } };
  g.fillRect = (x, y, w, h) => { if (full(x, y, w, h) && g.globalAlpha >= 1) reset(); fr(x, y, w, h); };
  g.clearRect = (x, y, w, h) => { if (full(x, y, w, h)) reset(); cr(x, y, w, h); };
  g.drawImage = (...a) => { if (a.length === 3 && a[1] <= 0 && a[2] <= 0 && (a[0].width >= W) && (a[0].height >= H) && g.getTransform().isIdentity) reset(); di(...a); };
  const clipStack = []; g.save = () => { clipStack.push(rec.clip); sv(); }; g.restore = () => { rec.clip = clipStack.pop() || 0; rs(); }; g.clip = (...a) => { rec.clip = 1; cl(...a); };
  g.fillText = (t, x, y, mw) => {
    const plain = g.getTransform().isIdentity && typeof g.fillStyle === 'string' && !g.shadowBlur && !rec.clip && g.filter === 'none';
    if (plain) { rec.items.push({ t: String(t), x, y, font: g.font, col: g.fillStyle, al: g.textAlign, base: g.textBaseline, a: g.globalAlpha }); rec.ver++; }
    if (!rec.hide || !plain) fill(t, x, y, mw);
  };
  return rec;
}
// Printed text in the 3D scene: sample one mip level sharper than WebGL would (text on paper, screens, brochures stays crisp at small sizes)
const TEXT_BIAS = '-1.0';
function textBias(sh, mt) {
  if (mt.map?.userData?.text) sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', THREE.ShaderChunk.map_fragment.replace('texture2D( map, vMapUv )', `texture2D( map, vMapUv, ${TEXT_BIAS} )`));
  if (mt.emissiveMap?.userData?.text) sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', THREE.ShaderChunk.emissivemap_fragment.replace('texture2D( emissiveMap, vEmissiveMapUv )', `texture2D( emissiveMap, vEmissiveMapUv, ${TEXT_BIAS} )`));
}
const textKey = (mt) => (mt.map?.userData?.text ? 'T' : '') + (mt.emissiveMap?.userData?.text ? 'E' : '');
THREE.Material.prototype.onBeforeCompile = function (sh) { textBias(sh, this); };
THREE.Material.prototype.customProgramCacheKey = function () { return 'tb' + textKey(this); };
function wrapLines(g, text, maxW) {
  const words = text.split(' '); const lines = []; let line = '';
  for (const w of words) { const t = line ? line + ' ' + w : w; if (g.measureText(t).width > maxW && line) { lines.push(line); line = w; } else line = t; }
  if (line) lines.push(line); return lines;
}
function wrap(g, text, x, y, maxW, lh) { const ls = wrapLines(g, text, maxW); ls.forEach((l, i) => g.fillText(l, x, y + i * lh)); return y + ls.length * lh; }
const logoImg = await new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.src = 'models/satino_logo_medium_pink.svg'; });
const loadImg = (src) => new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; });
// pictures in the old book (feedback Dec 2026): contents page collage, chapter 1 packs, chapter 2 logos, chapter 3 right collage
const BOOK_IMG = Object.fromEntries(await Promise.all([['collage', 'textures/book_collage.webp'], ['ch0', 'textures/book_ch1.webp'], ['ch1', 'textures/book_ch2.webp'], ['ch2r', 'textures/book_ch3_r.webp']]
  .map(async ([k, src]) => [k, await loadImg(src)])));
function tinted(img, color, w, h) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  g.drawImage(img, 0, 0, w, h); g.globalCompositeOperation = 'source-in'; g.fillStyle = color; g.fillRect(0, 0, w, h); return c;
}
const LOGO_AR = 61.1 / 249.6;

// ======================================================================
// Room prints (texts from the script)
// ======================================================================
const brassBg = (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#d2b578'); gr.addColorStop(0.5, '#c4a467'); gr.addColorStop(1, '#b59255');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.globalAlpha = 0.08; for (let i = 0; i < 900; i++) { g.fillStyle = i % 2 ? '#fff' : '#5a4320'; g.fillRect(0, Math.random() * h, w, 1); } g.globalAlpha = 1;
};
const aluBg = (g, w, h) => { // brushed aluminium (feedback: neutral instead of gold)
  const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#e2e5e8'); gr.addColorStop(0.5, '#cdd1d5'); gr.addColorStop(1, '#bcc1c6');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.globalAlpha = 0.09; for (let i = 0; i < 1400; i++) { g.fillStyle = i % 2 ? '#fff' : '#5e646b'; g.fillRect(0, Math.random() * h, w, 1); } g.globalAlpha = 1;
};
// aluminium plaque: the mission is engraved; the positioning gets engraved in the wall step (reveal 0..1)
const plaqueBrass = (() => { const c = document.createElement('canvas'); c.width = 1600; c.height = 1067; aluBg(c.getContext('2d'), 1600, 1067); return c; })();
const plaqueTex = canvasTex(1600, 1067, () => {});
let PLAQ_R = 0;
function drawPlaque(reveal = 0) {
  PLAQ_R = reveal;
  const g = plaqueTex.image.getContext('2d'), w = 1600, h = 1067; g.drawImage(plaqueBrass, 0, 0);
  const engrave = (fn) => { for (const [col, dy] of [['rgba(255,255,255,0.62)', 2], ['#262a30', 0]]) { g.fillStyle = col; fn(dy); } };
  let yM = 0;
  engrave((dy) => { g.font = '700 70px "Restart Hard"'; g.fillText(T.M1_WALL_MISSION_H, 100, 140 + dy); g.font = '700 48px "Restart Hard"'; yM = wrap(g, T.M1_WALL_MISSION, 100, 225 + dy, w - 200, 64) - dy; });
  if (reveal > 0) {
    g.save(); if (reveal < 1) { g.beginPath(); g.rect(0, 0, 100 + (w - 160) * reveal, h); g.clip(); }
    const ys = yM + 10; g.fillStyle = 'rgba(30,34,40,0.3)'; g.fillRect(100, ys, w - 200, 4);
    engrave((dy) => { g.font = '700 60px "Restart Hard"'; g.fillText(T.M1_WALL_POS_H, 100, ys + 100 + dy); g.font = '700 46px "Restart Hard"'; wrap(g, T.M1_WALL_POS, 100, ys + 178 + dy, w - 200, 62); });
    g.restore();
    if (reveal < 1) { const x = 100 + (w - 160) * reveal, gr = g.createLinearGradient(x - 120, 0, x + 20, 0); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.8, 'rgba(255,255,255,0.75)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(x - 120, 0, 140, h); }
  }
  plaqueTex.needsUpdate = true;
}
plaqueTex.userData.crisp.redraw = () => drawPlaque(PLAQ_R);
drawPlaque(0);
const SIGNS = [
  { bg: '#f4f1ea', fg: '#16181b', t: T.M1_WALL_S1 }, { bg: '#888888', fg: '#ffffff', t: T.M1_WALL_S2 }, { bg: '#16181b', fg: '#ffffff', t: T.M1_WALL_S3 },
];
const signTexs = SIGNS.map((s) => canvasTex(1024, 540, (g, w, h) => {
  g.fillStyle = s.bg; g.fillRect(0, 0, w, h);
  g.strokeStyle = s.fg; g.globalAlpha = 0.85; g.lineWidth = 10; g.beginPath(); g.roundRect(28, 28, w - 56, h - 56, 30); g.stroke(); g.globalAlpha = 1;
  g.fillStyle = s.fg; g.font = '700 92px "Restart Hard"'; g.textAlign = 'center';
  const ls = wrapLines(g, s.t, w - 160); ls.forEach((l, i) => g.fillText(l, w / 2, h / 2 + 34 - (ls.length - 1) * 54 + i * 108));
}));
const labelTex = canvasTex(920, 260, (g, w, h) => { brassBg(g, w, h); const lw = 560; g.drawImage(tinted(logoImg, '#3d2c14', lw, lw * LOGO_AR), (w - lw) / 2, (h - lw * LOGO_AR) / 2 + 2); });
const doorTex = canvasTex(768, 256, (g, w, h) => {
  g.fillStyle = '#f8f7f3'; g.fillRect(0, 0, w, h); g.fillStyle = PINK; g.fillRect(0, 0, 18, h);
  g.fillStyle = '#5f5f5e'; g.font = '300 52px "Restart Hard"'; g.fillText('Room 2', 70, 100);
  g.fillStyle = '#1d1d1b'; g.font = '700 70px "Restart Hard"'; g.fillText('Customer world', 70, 190);
});
const outsideTex = canvasTex(512, 512, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, 0, h);
  gr.addColorStop(0, '#cfe3ef'); gr.addColorStop(0.55, '#eef3f2'); gr.addColorStop(0.62, '#b9cfa6'); gr.addColorStop(1, '#8fae7f');
  g.fillStyle = gr; g.fillRect(0, 0, w, h); g.filter = 'blur(10px)'; g.fillStyle = 'rgba(120,160,105,0.8)';
  for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse(30 + i * 60, 300, 55, 70 + (i % 3) * 18, 0, 0, Math.PI * 2); g.fill(); }
}, true);
const paperTex = canvasTex(1050, 1000, (g, w, h) => {
  g.fillStyle = '#fbf8f0'; g.fillRect(0, 0, w, h); g.fillStyle = '#2b2a28'; g.font = '400 31px "Courier New", Courier, monospace';
  wrap(g, T.M1_CASE_TEXT.replace(/\[\d\]/g, '________'), 70, 120, w - 140, 50);
});

// ======================================================================
// Load room and characters
// ======================================================================
const loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder);
const texLoader = new THREE.TextureLoader();
{ const load = texLoader.loadAsync.bind(texLoader); // textures that were prefetched load from the downloaded file
  texLoader.loadAsync = async (url) => { const pb = await preBlob(url); if (!pb) return load(url); const o = URL.createObjectURL(pb); try { return await load(o); } finally { URL.revokeObjectURL(o); } }; }
// models are shipped as JSON with the GLB bytes in base64 (the host serves no .glb files)
async function loadModel(url) {
  const pb = await preBlob(url); if (pb) return loader.parseAsync(await pb.arrayBuffer(), '');
  const r = await fetch(url);
  if (!r.ok) throw new Error(`model ${url}: ${r.status}`);
  return loader.parseAsync(await r.arrayBuffer(), '');
}
const [roomGltf, lightmap, womanGltf, manGltf, lobbyGltf, lobbyLm, posterTex] = await Promise.all([
  loadModel('models/archive.glb'), texLoader.loadAsync('models/archive_lm.webp'),
  loadModel('models/satino_woman.glb'), loadModel('models/satino_man.glb'),
  loadModel('models/lobby.glb'), texLoader.loadAsync('models/lobby_lm.webp'), texLoader.loadAsync('models/satino_brand_video_poster.jpg'),
]);
for (const t of [lobbyLm, posterTex]) { t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; }
lobbyLm.channel = 1;
lightmap.flipY = false; lightmap.colorSpace = THREE.SRGBColorSpace; lightmap.channel = 1;
const LM_K = 4.0; // encode scale of the baked lightmap
// ---------- realistic surfaces: tileable PBR textures + baked light + box-projected room reflections ----------
const MAX_ANISO = renderer.capabilities.getMaxAnisotropy();
const TEX_FILES = ['floor_albedo', 'floor_normal', 'floor_rough', 'wall_albedo', 'wall_normal', 'oak_albedo', 'oak_normal', 'oak_rough',
  'rug_albedo', 'rug_normal', 'fabric_albedo', 'fabric_normal', 'brushed_normal', 'brushed_rough', 'peel_normal',
  'concrete_albedo', 'concrete_normal', 'concrete_rough', 'satin_rough', 'leaf_paddle_albedo', 'leaf_paddle_normal', 'leaf_narrow_albedo', 'leaf_narrow_normal',
  'parquet_albedo', 'parquet_normal', 'parquet_rough', 'walnut_albedo', 'walnut_normal', 'walnut_rough', 'leather_albedo', 'leather_normal', 'leather_rough',
  'wool_albedo', 'wool_normal', 'limestone_albedo', 'limestone_normal', 'limestone_rough'];
const TX = {};
await Promise.all(TEX_FILES.map(async (k) => {
  const t = await texLoader.loadAsync(`textures/${k}.webp`);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = MAX_ANISO;
  t.colorSpace = k.endsWith('_albedo') ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  TX[k] = t;
}));
// per Blender material: albedo / normal [name, strength] / roughness map, base roughness, metalness, reflection strength
const SURF = {
  M_floor_stone: { alb: 'floor', nrm: ['floor', 0.6], rgh: 'floor', r: 0.7, env: 0.9 },
  M_wall_white: { alb: 'wall', nrm: ['wall', 0.5], r: 0.88, env: 0.35 },
  M_oak_light: { alb: 'oak', nrm: ['oak', 0.5], rgh: 'oak', r: 1, env: 0.9 },
  M_rug_wool: { alb: 'rug', nrm: ['rug', 0.8], r: 1, env: 0 },
  M_counter_white: { rgh: 'satin', r: 1, env: 1.0 },
  M_cushion_pink: { alb: 'fabric', tint: true, nrm: ['fabric', 0.7], r: 0.92, env: 0.15 },
  M_chair_fabric: { alb: 'fabric', tint: true, nrm: ['fabric', 0.7], r: 0.9, env: 0.15 },
  M_steel_brushed: { nrm: ['brushed', 0.3], rgh: 'brushed', r: 1, metal: 1, env: 1.0 },
  M_brass_lamp: { nrm: ['brushed', 0.3], rgh: 'brushed', r: 1, metal: 1, env: 1.0 },
  M_dark_metal: { nrm: ['peel', 0.4], r: 0.5, metal: 0.4, env: 0.8 },
  M_window_frame: { nrm: ['peel', 0.3], r: 0.4, env: 0.7 },
  M_door_white: { nrm: ['peel', 0.25], r: 0.36, env: 0.8 },
  M_black_plastic: { r: 0.38, env: 0.9 },
  M_satino_pink: { r: 0.26, env: 0.9 },
  M_switch_plate: { r: 0.3, env: 0.8 },
  M_screen_bezel: { r: 0.14, env: 1.0 },
  M_frame_black: { r: 0.36, env: 0.8 },
  M_vase_ceramic: { r: 0.22, env: 0.9 },
  M_board_panel: { r: 0.8, env: 0.3 },
  M_card_white: { r: 0.6, env: 0.4 }, M_card_pink: { r: 0.6, env: 0.4 },
  M_book_sand: { r: 0.7, env: 0.3 }, M_book_pink: { r: 0.7, env: 0.3 }, M_book_grey: { r: 0.7, env: 0.3 }, M_magazine: { r: 0.45, env: 0.5 },
  // archive
  M_parquet: { alb: 'parquet', nrm: ['parquet', 0.6], rgh: 'parquet', r: 1, env: 0.9 },
  M_oak_dark: { alb: 'walnut', nrm: ['walnut', 0.5], rgh: 'walnut', r: 1, env: 0.8 },
  M_type_case_wood: { alb: 'walnut', nrm: ['walnut', 0.5], rgh: 'walnut', r: 1.1, env: 0.6 },
  M_stone_plinth: { alb: 'limestone', nrm: ['limestone', 0.6], rgh: 'limestone', r: 1, env: 0.5 },
  M_leather_cognac: { alb: 'leather', tint: true, nrm: ['leather', 0.6], rgh: 'leather', r: 1, env: 0.8 },
  M_rug_archive: { alb: 'wool', tint: true, nrm: ['wool', 0.8], r: 1, env: 0 },
  M_rug_border: { alb: 'wool', tint: true, nrm: ['wool', 0.8], r: 1, env: 0 },
  M_brass: { nrm: ['brushed', 0.3], rgh: 'brushed', r: 1.1, metal: 1, env: 1.8 },
  M_plaque_print: { r: 0.36, metal: 1, env: 1.9 },
  M_enamel_white: { r: 0.25, env: 0.25 }, M_enamel_grey: { r: 0.26, env: 0.25 }, M_enamel_black: { r: 0.25, env: 0.25 },
  M_print_panel: { r: 0.7, env: 0.3 }, M_label: { r: 0.7, env: 0.3 },
  M_box_white: { r: 0.85, env: 0.2 }, M_box_beige: { r: 0.85, env: 0.2 }, M_box_grey: { r: 0.85, env: 0.2 }, M_box_pink: { r: 0.8, env: 0.2 },
  M_type_lead: { nrm: ['brushed', 0.3], r: 0.45, metal: 1, env: 0.8 },
  M_book_red: { r: 0.7, env: 0.3 }, M_book_green: { r: 0.7, env: 0.3 }, M_book_sand2: { r: 0.75, env: 0.3 }, M_paper_old: { r: 0.85, env: 0.2 }, M_tube_card: { r: 0.8, env: 0.2 },
  M_pack_white: { r: 0.45, env: 0.6 }, M_pack_greengrow: { r: 0.45, env: 0.6 }, M_pack_hicycle: { r: 0.45, env: 0.6 }, M_pack_hiline: { r: 0.45, env: 0.6 }, M_pack_puresoft: { r: 0.45, env: 0.6 },
};
// room reflection probe: the shader projects reflections onto the room box, so floor and counter mirror the right place
const ENV_BOX = { min: new THREE.Vector3(), max: new THREE.Vector3(), pos: new THREE.Vector3() };       // lobby probe
const ENV_BOX_A = { min: new THREE.Vector3(0, 0, -6), max: new THREE.Vector3(8, 3, 0), pos: new THREE.Vector3(4, 1.3, -3) }; // archive probe
const BAKED_BEGIN = `vec3 geometryPosition = - vViewPosition;
vec3 geometryNormal = normal;
vec3 geometryViewDir = ( isOrthographic ) ? vec3( 0, 0, 1 ) : normalize( vViewPosition );
vec3 geometryClearcoatNormal = vec3( 0.0 );
vec3 iblIrradiance = vec3( 0.0 );
vec3 irradiance = vec3( 0.0 );
vec3 radiance = vec3( 0.0 );
vec3 clearcoatRadiance = vec3( 0.0 );`; // no live lights: all diffuse light comes from the bake
const BAKED_MAPS = `#ifdef USE_LIGHTMAP
  irradiance += texture2D( lightMap, vLightMapUv ).rgb * lightMapIntensity;
#endif
#ifdef USE_ENVMAP
  radiance += getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );
#endif`;
const ENV_BOX_PARS = 'uniform vec3 envBoxMin;\nuniform vec3 envBoxMax;\nuniform vec3 envProbePos;\nvarying vec3 vBoxWPos;\n' + THREE.ShaderChunk.envmap_physical_pars_fragment.replace(
  'reflectVec = inverseTransformDirection( reflectVec, viewMatrix );',
  `reflectVec = inverseTransformDirection( reflectVec, viewMatrix );
			{
				vec3 rbmax = ( envBoxMax - vBoxWPos ) / reflectVec;
				vec3 rbmin = ( envBoxMin - vBoxWPos ) / reflectVec;
				vec3 rb = vec3( reflectVec.x > 0.0 ? rbmax.x : rbmin.x, reflectVec.y > 0.0 ? rbmax.y : rbmin.y, reflectVec.z > 0.0 ? rbmax.z : rbmin.z );
				float fa = min( min( rb.x, rb.y ), rb.z );
				reflectVec = normalize( vBoxWPos + reflectVec * fa - envProbePos );
			}`);
function patchBaked(sh) {
  const B = this.userData.box;
  sh.uniforms.envBoxMin = { value: B.min }; sh.uniforms.envBoxMax = { value: B.max }; sh.uniforms.envProbePos = { value: B.pos };
  sh.vertexShader = 'varying vec3 vBoxWPos;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n\tvBoxWPos = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;');
  sh.fragmentShader = sh.fragmentShader
    .replace('#include <envmap_physical_pars_fragment>', ENV_BOX_PARS)
    .replace('#include <lights_fragment_begin>', BAKED_BEGIN)
    .replace('#include <lights_fragment_maps>', BAKED_MAPS);
}
function bakedMat(m, lm, map, white, box = ENV_BOX) {
  const s = SURF[m.name] || {};
  const p = {
    color: (white ? new THREE.Color(1, 1, 1) : m.color.clone()).multiply(COOL),
    roughness: s.r ?? m.roughness, metalness: s.metal ?? (m.metalness > 0.5 ? 1 : 0),
    lightMap: lm, lightMapIntensity: Math.PI * LM_K,
  };
  if (map) p.map = map; else if (s.alb) p.map = TX[s.alb + '_albedo']; else if (m.map) p.map = m.map;
  if (!map && s.alb && !s.tint) p.color = new THREE.Color(1, 1, 1).multiply(COOL);  // the texture carries the colour
  if (s.nrm) { p.normalMap = TX[s.nrm[0] + '_normal']; p.normalScale = new THREE.Vector2(s.nrm[1], s.nrm[1]); }
  if (s.rgh) p.roughnessMap = TX[s.rgh + '_rough'];
  const mt = new THREE.MeshStandardMaterial(p);
  mt.userData.env = s.env ?? 0.6; mt.userData.box = box;
  mt.onBeforeCompile = (sh, r) => { patchBaked.call(mt, sh, r); textBias(sh, mt); }; mt.customProgramCacheKey = () => 'baked-box-1' + textKey(mt);
  return mt;
}
const bakedMats = [], bakedMatsA = [];
const COOL = new THREE.Color(0.955, 0.98, 1.04);
const named = {};
const glowable = []; // { mesh, base: Color } for the pulsing highlight of the next object
roomGltf.scene.traverse((o) => {
  named[o.name] = o; if (!o.isMesh) return;
  const m = o.material, n = o.name;
  if (n === 'ENV_window_glass') { o.material = new THREE.MeshBasicMaterial({ color: '#eaf4f8', transparent: true, opacity: 0.14, depthWrite: false }); o.renderOrder = 2; return; }
  if (n.startsWith('DET_sconce_shade') || n === 'DET_floorlamp_shade') { o.material = new THREE.MeshBasicMaterial({ color: '#fff0d8', toneMapped: false }); return; }
  if (n === 'DET_banker_shade') { o.material = new THREE.MeshBasicMaterial({ color: '#3f7d5a' }); return; }
  if (n === 'TW_paper') { o.material = new THREE.MeshStandardMaterial({ map: paperTex, roughness: 0.9 }); return; }
  if (n.startsWith('TW_')) { o.material = m.clone(); o.material.envMap = env; o.material.envMapIntensity = 0.9; return; }
  if (!o.geometry.attributes.uv1) return;
  let map = null, white = false;
  const sm = n.match(/^CW_sign_(\d)_print$/);
  if (n === 'CW_plaque_print') { map = plaqueTex; white = true; }
  else if (sm) { map = signTexs[+sm[1] - 1]; white = true; }
  else if (n === 'PLN_label') { map = labelTex; white = true; }
  else if (n === 'DOR_sign') { map = doorTex; white = true; }
  if (map) { map.flipY = false; map.needsUpdate = true; }
  o.material = bakedMat(m, lightmap, map, white, ENV_BOX_A); bakedMatsA.push(o.material);
  if (n === 'CW_plaque' || n.startsWith('CW_plaque_screw') || n.startsWith('DET_piclight')) o.material.color.setRGB(0.78, 0.8, 0.83).multiply(COOL); // feedback: aluminium instead of brass (plaque and its picture light)
});
for (const n of Object.keys(named)) if (/^CW_neon_(backing|standoff|transformer)/.test(n)) named[n].removeFromParent(); // the neon hangs straight on the wall
scene.add(roomGltf.scene);
const outside = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.9), new THREE.MeshBasicMaterial({ map: outsideTex }));
outside.position.set(-0.17, 1.7, -1.3); outside.rotation.y = Math.PI / 2; scene.add(outside);
// room reflection probe for the archive (same idea as the lobby: open sides closed by virtual wall and ceiling)
function captureRoom(root, extras, box, wallRGB, ceilRGB) {
  const tmp = new THREE.Scene(); tmp.background = new THREE.Color().setRGB(...wallRGB);
  tmp.add(new THREE.HemisphereLight('#fff3e6', '#cbbfae', 0.95));
  const x0 = box.min.x, x1 = box.max.x;
  const vw = (w, h, pos, ry, rx, c) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(...c), side: THREE.DoubleSide })); p.position.set(...pos); p.rotation.set(rx, ry, 0); tmp.add(p); };
  vw(8.4, 3.2, [x0 + 4, 1.5, 0.05], 0, 0, wallRGB);
  vw(6.4, 3.2, [x1 + 0.05, 1.5, -3], -Math.PI / 2, 0, wallRGB);
  vw(8.4, 6.4, [x0 + 4, 3.02, -3], 0, Math.PI / 2, ceilRGB);
  const parents = [root, ...extras].map((o) => [o, o.parent, o.visible]); tmp.add(root, ...extras); parents.forEach(([o]) => { o.visible = true; });
  const rt = new THREE.WebGLCubeRenderTarget(256, { type: THREE.HalfFloatType });
  const cc = new THREE.CubeCamera(0.05, 40, rt); cc.position.copy(box.pos); cc.update(renderer, tmp);
  for (const [o, p, v] of parents) { p.add(o); o.visible = v; }
  const pm = new THREE.PMREMGenerator(renderer); const tex = pm.fromCubemap(rt.texture).texture; pm.dispose(); rt.dispose();
  return tex;
}
const roomEnvA = captureRoom(roomGltf.scene, [outside], ENV_BOX_A, [0.30, 0.28, 0.26], [0.26, 0.25, 0.23]);
for (const mt of bakedMatsA) { mt.envMap = roomEnvA; mt.envMapIntensity = mt.userData.env; mt.needsUpdate = true; }
roomGltf.scene.traverse((o) => { if (o.isMesh && o.name.startsWith('TW_') && o.material.envMap) { o.material.envMap = roomEnvA; o.material.needsUpdate = true; } });

// live light for book, typewriter and characters (matched to the bake)
scene.add(new THREE.HemisphereLight('#fff3e6', '#cbbfae', 0.95));
const key = new THREE.DirectionalLight('#ffe9d2', 1.0); key.position.set(-3.5, 9, -1.5); key.target.position.set(4, 0, -3);
key.castShadow = true; key.shadow.mapSize.set(2048, 2048);
Object.assign(key.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 25 });
key.shadow.radius = 6; key.shadow.bias = -0.0003; key.shadow.normalBias = 0.0015;
scene.add(key, key.target);
const fill = new THREE.DirectionalLight('#f4f0ff', 0.35); fill.position.set(8, 5, 4); scene.add(fill);
const bookSpot = new THREE.SpotLight('#ffe2c0', 9, 5, THREE.MathUtils.degToRad(17), 0.6, 1.4);
bookSpot.position.set(3.55, 2.95, -3.05); bookSpot.target.position.set(3.55, 1.0, -3.05); scene.add(bookSpot, bookSpot.target);
const catcher = new THREE.Mesh(new THREE.PlaneGeometry(8, 6), new THREE.ShadowMaterial({ opacity: 0.16 }));
catcher.rotation.x = -Math.PI / 2; catcher.position.set(4, 0.004, -3); catcher.receiveShadow = true; scene.add(catcher);

// neon claim: switched off for now (it flickers on in the wall step)
// neon claim in Satino magenta: glass tubes with a bright core, soft halo on the wall, slight flicker
const neonTex = canvasTex(2048, 280, (g, w, h) => {
  g.font = '700 150px "Restart Hard"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineCap = 'round';
  g.shadowColor = '#e1007d'; g.shadowBlur = 46; g.strokeStyle = '#e1007d'; g.lineWidth = 18; g.strokeText(T.M1_WALL_S3, w / 2, h / 2 + 6);
  g.shadowBlur = 14; g.strokeStyle = '#ff5cad'; g.lineWidth = 10; g.strokeText(T.M1_WALL_S3, w / 2, h / 2 + 6);
  g.shadowBlur = 0; g.strokeStyle = '#ffd0e8'; g.lineWidth = 4; g.strokeText(T.M1_WALL_S3, w / 2, h / 2 + 6);
}, true);
const neon = new THREE.Mesh(new THREE.PlaneGeometry(2.9, 0.4), new THREE.MeshBasicMaterial({ map: neonTex, transparent: true, depthWrite: false, toneMapped: false }));
const glowTex = (inner, mid) => canvasTex(512, 256, (g) => { // soft elliptic magenta light on the wall
  const gr = g.createRadialGradient(256, 128, 4, 256, 128, 250); gr.addColorStop(0, `rgba(225,0,125,${inner})`); gr.addColorStop(0.45, `rgba(225,0,125,${mid})`); gr.addColorStop(1, 'rgba(225,0,125,0)');
  g.setTransform(1, 0, 0, 0.5, 0, 64); g.fillStyle = gr; g.fillRect(0, -128, 512, 768); }, true); // fill the whole canvas, so the glow has no hard edge
const glowMat = (tex, op) => new THREE.MeshBasicMaterial({ map: tex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, opacity: op });
const tubeShadowTex = (text, size, w = 2048, h = 300) => canvasTex(w, h, (g) => { // the tubes throw a faint soft shadow onto the wall
  g.font = `700 ${size}px "Restart Hard"`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineCap = 'round';
  g.filter = 'blur(5px)'; g.strokeStyle = 'rgba(45,20,25,0.55)'; g.lineWidth = 9; g.strokeText(text, w / 2, h / 2 + 6); }, true);
const NEON_GLOW = 0.95, NEON_WASH = 0.4;
const neonHalo = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 1.5), glowMat(glowTex(0.6, 0.28), NEON_GLOW)); // close glow around the letters
const neonWash = new THREE.Mesh(new THREE.PlaneGeometry(7.0, 3.6), glowMat(glowTex(0.38, 0.16), NEON_WASH)); // wide wash down to the signs
const neonShadow = new THREE.Mesh(new THREE.PlaneGeometry(2.9, 0.4), new THREE.MeshBasicMaterial({ map: tubeShadowTex(T.M1_WALL_S3, 150, 2048, 280), transparent: true, depthWrite: false, opacity: 0.32 }));
// the anchor sits 6.5 cm in front of the wall (where the old plate was): tubes at 2.5 cm, light and shadow on the wall
neon.position.z = -0.04; neonShadow.position.set(0, -0.022, -0.062); neonHalo.position.z = -0.0635; neonWash.position.set(0, -0.3, 0.03); // in front of the signs, so they catch a little of the pink light
named.NEON_anchor.add(neonWash, neonHalo, neonShadow, neon);
const flicker = { next: 3 + Math.random() * 4, burst: [] };
function updateNeon(dt, t) {
  flicker.next -= dt;
  if (flicker.next < 0) { // short burst of 2 to 4 dips, like an ageing tube
    flicker.next = 4 + Math.random() * 6; let at = 0;
    flicker.burst = Array.from({ length: 2 + Math.floor(Math.random() * 3) }, () => { at += 0.05 + Math.random() * 0.12; return { at, len: 0.03 + Math.random() * 0.06, depth: 0.25 + Math.random() * 0.5 }; });
    flicker.t0 = t;
  }
  let k = 0.96 + 0.04 * Math.sin(t * 47) * Math.sin(t * 13.3); // faint hum
  for (const b of flicker.burst) { const u = t - flicker.t0 - b.at; if (u > 0 && u < b.len) k = Math.min(k, 1 - b.depth); }
  neon.material.opacity = k; neonHalo.material.opacity = NEON_GLOW * k * k; neonWash.material.opacity = NEON_WASH * k * k;
  if (typeof neonState !== 'undefined') { const u = t - neonState.endFlick, on = u < 0.35 ? (Math.sin(u * 90) > 0 ? 1 : 0.2) : 1; neonEnd.material.opacity = neonState.end * k * on; neonEndHalo.material.opacity = 0.85 * neonEnd.material.opacity; neonEndShadow.material.opacity = 0.3 * neonState.end; }
}

// word cards next to the typewriter
const WORDS = ['M1_CASE_W1', 'M1_CASE_D2', 'M1_CASE_W3', 'M1_CASE_D5', 'M1_CASE_W4', 'M1_CASE_D1', 'M1_CASE_W2', 'M1_CASE_D4', 'M1_CASE_W5', 'M1_CASE_D3'];
const cardMeshes = [];
WORDS.forEach((id, i) => {
  const tex = canvasTex(480, 180, (g, w, h) => {
    g.fillStyle = '#fbf8f0'; g.fillRect(0, 0, w, h); g.fillStyle = PINK; g.fillRect(0, 0, w, 10);
    g.fillStyle = '#1d1d1b'; g.font = '700 46px "Restart Hard"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(T[id], w / 2, h / 2 + 6);
  }, true);
  const side = new THREE.MeshStandardMaterial({ color: '#f3eee4', roughness: 0.85 });
  const c = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.003, 0.045), [side, side, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85 }), side, side, side]);
  const col = i % 2, row = Math.floor(i / 2);
  c.position.set(6.35 - 0.66 + col * 0.135, 0.7875 + 0.0016, -(2.85 - 0.2 + row * 0.058)); c.rotation.y = ((i * 37) % 9 - 4) * 0.01;
  scene.add(c); cardMeshes.push(c);
});

// ======================================================================
// The book (opens, pages bend; built here because it animates)
// ======================================================================
const BW = 0.34, BD = 0.46, BT = 0.075, CB = 0.008, HB = BT / 2;
const PW = BW - 0.02, PD = BD - 0.02;
const PAGE_W = 1400, PAGE_H = 1900;
const coverTex = canvasTex(1024, 1386, (g, w, h) => {
  g.translate(w, h); g.rotate(Math.PI); // cover art turned 180 degrees, so the logo reads upright from the visitor's side
  const gr = g.createRadialGradient(w * 0.45, h * 0.4, 50, w / 2, h / 2, w * 0.9); gr.addColorStop(0, '#8a2347'); gr.addColorStop(1, '#5a1230');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.globalAlpha = 0.12; for (let i = 0; i < 26000; i++) { g.fillStyle = (i & 1) ? '#000' : '#fff'; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); } g.globalAlpha = 1;
  g.strokeStyle = '#d8b56a'; g.lineWidth = 7; g.strokeRect(70, 70, w - 140, h - 140); g.lineWidth = 3; g.strokeRect(92, 92, w - 184, h - 184);
  const lw = 640; g.drawImage(tinted(logoImg, '#d8b56a', lw, lw * LOGO_AR), (w - lw) / 2, h * 0.42);
}, true);
const coverMR = canvasTex(1024, 1386, (g, w, h) => {
  g.translate(w, h); g.rotate(Math.PI);
  g.fillStyle = 'rgb(0,150,0)'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgb(0,70,255)';
  g.lineWidth = 7; g.strokeRect(70, 70, w - 140, h - 140); g.lineWidth = 3; g.strokeRect(92, 92, w - 184, h - 184);
  const lw = 640; g.drawImage(tinted(logoImg, 'rgb(0,70,255)', lw, lw * LOGO_AR), (w - lw) / 2, h * 0.42);
}, true);
coverMR.colorSpace = THREE.NoColorSpace;
// cover art: drawn turned 180 degrees and not mirrored, so the logo reads correctly from the reader's side
const edgeTex = canvasTex(64, 512, (g, w, h) => { g.fillStyle = '#efe4cc'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 3) { g.fillStyle = `rgba(120,95,60,${0.08 + ((y * 7) % 11) / 90})`; g.fillRect(0, y, w, 1); } }, true);
const leather = new THREE.MeshStandardMaterial({ color: '#7a1c3d', roughness: 0.6, envMap: env, envMapIntensity: 0.4 });
const coverMat = new THREE.MeshStandardMaterial({ map: coverTex, roughnessMap: coverMR, metalnessMap: coverMR, roughness: 1, metalness: 1, envMap: env, envMapIntensity: 0.9 });
const edgeMat = new THREE.MeshStandardMaterial({ map: edgeTex, roughness: 0.9 });

// page canvases: static left/right and the two faces of the turning leaf
function pageCanvas() { const c = document.createElement('canvas'); c.width = PAGE_W; c.height = PAGE_H; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = renderer.capabilities.getMaxAnisotropy(); t.userData.text = true; return { c, g: c.getContext('2d'), t }; }
const PG = { L: pageCanvas(), R: pageCanvas(), F: pageCanvas(), B: pageCanvas() };
PG.B.t.wrapS = THREE.RepeatWrapping; PG.B.t.repeat.x = -1; PG.B.t.offset.x = 1; // back of the leaf is seen mirrored

const gutter = () => 0; // flat page; the gutter is suggested by shading
function pageGeometry(side, N = 36) { // side +1 right page, -1 left page; flat with a soft dip at the gutter
  const pos = [], uv = [], col = [], idx = [];
  for (let i = 0; i <= N; i++) {
    const s = (i / N) * PW, x = side * (s + 0.006), y = gutter(s), shade = 0.74 + 0.26 * (1 - Math.exp(-s / 0.035));
    for (let j = 0; j <= 1; j++) { pos.push(x, y, -PD / 2 + j * PD); uv.push(side > 0 ? i / N : 1 - i / N, 1 - j); col.push(shade, shade, shade); }
  }
  for (let i = 0; i < N; i++) { const a = i * 2, b = a + 2, c = a + 1, d = a + 3; if (side > 0) idx.push(a, c, b, b, c, d); else idx.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); return g;
}
const pageMat = (t) => new THREE.MeshBasicMaterial({ map: t, vertexColors: true, toneMapped: false });

const book = new THREE.Group();
const bookRight = new THREE.Group(); book.add(bookRight);
const boardR = new THREE.Mesh(new RoundedBoxGeometry(BW, CB, BD, 2, 0.003), leather); boardR.position.set(BW / 2, CB / 2, 0);
const stackR = new THREE.Mesh(new THREE.BoxGeometry(PW, HB - CB, BD - 0.016), edgeMat); stackR.position.set(PW / 2 + 0.006, CB + (HB - CB) / 2, 0);
const pageR = new THREE.Mesh(pageGeometry(1), pageMat(PG.R.t)); pageR.position.y = HB + 0.0006;
bookRight.add(boardR, stackR, pageR);
const flap = new THREE.Group(); flap.position.set(0, HB, 0); book.add(flap);
const boardL = new THREE.Mesh(new RoundedBoxGeometry(BW, CB, BD, 2, 0.003), [leather, leather, leather, coverMat, leather, leather]); boardL.position.set(-BW / 2, -HB + CB / 2, 0);
const stackL = new THREE.Mesh(new THREE.BoxGeometry(PW, HB - CB, BD - 0.016), edgeMat); stackL.position.set(-PW / 2 - 0.006, -HB + CB + (HB - CB) / 2, 0);
const pageL = new THREE.Mesh(pageGeometry(-1), pageMat(PG.L.t)); pageL.position.y = 0.0006;
flap.add(boardL, stackL, pageL);
const spine = new THREE.Mesh(new THREE.CylinderGeometry(HB, HB, BD, 24, 1, false, Math.PI, Math.PI), leather);
spine.rotation.x = Math.PI / 2; spine.position.set(0.002, HB, 0); spine.scale.set(0.5, 1, 1); book.add(spine);
// three ribbons, one per chapter
[['#e1007d', 0.009], ['#f24996', 0.019], ['#fa82b9', 0.029]].forEach(([c, x]) => {
  const m = new THREE.MeshStandardMaterial({ color: c, roughness: 0.55, side: THREE.DoubleSide });
  const a = new THREE.Mesh(new THREE.PlaneGeometry(0.008, 0.06), m); a.rotation.x = -Math.PI / 2; a.position.set(x, HB + 0.0012, BD / 2 - 0.03);
  const b = new THREE.Mesh(new THREE.PlaneGeometry(0.008, HB + 0.004), m); b.position.set(x, HB / 2, BD / 2 + 0.003);
  const c2 = new THREE.Mesh(new THREE.PlaneGeometry(0.008, 0.05), m); c2.rotation.x = -Math.PI / 2; c2.position.set(x, 0.0012, BD / 2 + 0.028);
  bookRight.add(a, b, c2);
});
// turning leaf (two faces)
const LEAF_N = 40;
const leafGeo = new THREE.BufferGeometry();
{
  const uv = [], idx = [];
  for (let i = 0; i <= LEAF_N; i++) for (let j = 0; j <= 1; j++) uv.push(i / LEAF_N, 1 - j);
  for (let i = 0; i < LEAF_N; i++) { const a = i * 2, b = a + 2, c = a + 1, d = a + 3; idx.push(a, c, b, b, c, d); }
  leafGeo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array((LEAF_N + 1) * 2 * 3), 3));
  leafGeo.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array((LEAF_N + 1) * 2 * 3).fill(1), 3));
  leafGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); leafGeo.setIndex(idx);
}
const leafF = new THREE.Mesh(leafGeo, new THREE.MeshBasicMaterial({ map: PG.F.t, vertexColors: true, toneMapped: false, side: THREE.FrontSide }));
const leafB = new THREE.Mesh(leafGeo, new THREE.MeshBasicMaterial({ map: PG.B.t, vertexColors: true, toneMapped: false, side: THREE.BackSide }));
const leaf = new THREE.Group(); leaf.add(leafF, leafB); leaf.position.y = HB + 0.0016; leaf.visible = false; book.add(leaf);
const LIGHT_DIR = new V3(0.2, 1, 0.3).normalize();
function layoutLeaf(p, forward) {
  const pos = leafGeo.attributes.position, col = leafGeo.attributes.color, ds = PW / LEAF_N, c = 1.2 * Math.sin(Math.PI * p);
  const base = forward ? Math.PI * p : Math.PI * (1 - p);
  let x = 0.006, y = 0;
  for (let i = 0; i <= LEAF_N; i++) {
    const s = i * ds, th = base + (forward ? 1 : -1) * c * (0.5 - s / PW);
    for (let j = 0; j <= 1; j++) {
      pos.setXYZ(i * 2 + j, x, y + 0.0004 * Math.sin(Math.PI * p), -PD / 2 + j * PD);
      // simple light: brightness from the surface normal of this strip
      const n = Math.abs(-Math.sin(th) * LIGHT_DIR.x + Math.cos(th) * LIGHT_DIR.y); // whichever face is visible
      const v = 0.6 + 0.4 * n; col.setXYZ(i * 2 + j, v, v, v);
    }
    x += Math.cos(th) * ds; y += Math.sin(th) * ds;
  }
  pos.needsUpdate = true; col.needsUpdate = true; leafGeo.computeBoundingSphere();
}
book.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; } });
// soft contact shadow of the book on the plinth (the plinth is baked without the book)
const shadowTex = canvasTex(256, 256, (g, w, h) => { g.filter = 'blur(14px)'; g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(40, 34, w - 80, h - 68); }, true);
const bookShadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.55 }));
bookShadow.rotation.x = -Math.PI / 2; bookShadow.position.y = 0.0015; book.add(bookShadow);
const bookHolder = new THREE.Group(); bookHolder.add(book); named.BOOK_anchor.add(bookHolder);
bookHolder.position.y = -0.004;
function setBookOpen(k) { // 0 closed, 1 open
  flap.rotation.z = -Math.PI * (1 - k);
  book.position.x = -BW / 2 * (1 - k);
  spine.visible = k < 0.12;
  bookShadow.scale.set((BW + 0.09) * (1 + k), BD + 0.09, 1); bookShadow.position.x = BW / 2 * (1 - k);
}
setBookOpen(0);

// ======================================================================
// Characters
// ======================================================================
const WALK_RATE = 1.5; // feedback Dec 2026: characters move 1.5 times as fast as before (1.2 m/s)
function setupCharacter(gltf, name) {
  const root = gltf.scene;
  root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; if (o.material) { o.material.envMap = env; o.material.envMapIntensity = 0.35; } } });
  const blob = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 0.75), new THREE.MeshBasicMaterial({ map: canvasTex(256, 256, (g) => { const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128); gr.addColorStop(0, 'rgba(0,0,0,0.55)'); gr.addColorStop(0.55, 'rgba(0,0,0,0.22)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); }), transparent: true, depthWrite: false }));
  blob.rotation.x = -Math.PI / 2; blob.position.y = 0.006; root.add(blob);
  const hit = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 1.8, 12), new THREE.MeshBasicMaterial({ visible: false }));
  hit.position.y = 0.9; root.add(hit);
  const mixer = new THREE.AnimationMixer(root);
  const acts = {};
  for (const c of gltf.animations) acts[c.name] = mixer.clipAction(c);
  for (const n of ['interact', 'idle_look']) { acts[n].setLoop(THREE.LoopOnce, 1); acts[n].clampWhenFinished = true; }
  if (acts.walk) acts.walk.timeScale = WALK_RATE; // steps keep pace with the faster walk, so the feet do not slide
  const ch = { name, root, mixer, acts, cur: null, hit, yaw: 0, idleTimer: 6 + Math.random() * 4 };
  mixer.addEventListener('finished', (e) => { if (e.action === acts.interact || e.action === acts.idle_look) playAnim(ch, 'idle', 0.45); });
  playAnim(ch, 'idle', 0);
  scene.add(root);
  return ch;
}
function playAnim(ch, name, fade = 0.25) {
  if (ch.cur === name && name !== 'interact') return;
  const a = ch.acts[name]; a.reset(); a.setEffectiveWeight(1); a.fadeIn(fade).play();
  if (ch.cur && ch.cur !== name) ch.acts[ch.cur].fadeOut(fade);
  ch.cur = name;
}
const CH = { woman: setupCharacter(womanGltf, 'woman'), man: setupCharacter(manGltf, 'man') };
function placeChar(ch, x, z, yaw) { ch.root.position.set(x, (R && R.y) || 0, z); ch.yaw = yaw; ch.root.rotation.y = yaw; }
placeChar(CH.woman, 3.15, -1.45, 0.55); placeChar(CH.man, 4.35, -1.45, 0.75);
let player = null;

// ======================================================================
// Navigation grid (Blender plan coordinates x / y become three x / -z)
// ======================================================================
const NAV = { x0: 0, z0: -6, cell: 0.1, nx: 80, nz: 60 };
NAV.block = new Uint8Array(NAV.nx * NAV.nz);
const NAV_ARCHIVE = { // shelves, ladder, plinth, desk (Blender x0,x1,y0,y1); armchair, side table, floor lamp, plant (x, y, r)
  rects: [[0, 0.45, 2.45, 5.85], [0.45, 1.0, 4.2, 4.7], [3.2, 3.9, 2.75, 3.35], [5.6, 7.1, 2.475, 3.225]],
  circles: [[0.85, 1.05, 0.5], [1.35, 0.32, 0.26], [0.32, 0.3, 0.17], [7.55, 4.85, 0.22]],
};
function buildNav(room) { // the grid follows the room the player is in
  NAV.x0 = room.x; const R = 0.24, { rects, circles } = room.nav;
  for (let iz = 0; iz < NAV.nz; iz++) for (let ix = 0; ix < NAV.nx; ix++) {
    const x = (ix + 0.5) * NAV.cell, by = -(NAV.z0 + (iz + 0.5) * NAV.cell);
    let b = x < 0.3 || x > 7.7 || by < 0.35 || by > 5.7;
    for (const [x0, x1, y0, y1] of rects) if (x > x0 - R && x < x1 + R && by > y0 - R && by < y1 + R) b = true;
    for (const [cx, cy, r] of circles) if ((x - cx) ** 2 + (by - cy) ** 2 < (r + R) ** 2) b = true;
    NAV.block[iz * NAV.nx + ix] = b ? 1 : 0;
  }
}
const cellIx = (x) => Math.floor((x - NAV.x0) / NAV.cell), cellIz = (z) => Math.floor((z - NAV.z0) / NAV.cell);
const blocked = (ix, iz) => ix < 0 || iz < 0 || ix >= NAV.nx || iz >= NAV.nz || NAV.block[iz * NAV.nx + ix] === 1;
const blockedAt = (x, z) => blocked(cellIx(x), cellIz(z));
function nearestFree(ix, iz) {
  if (!blocked(ix, iz)) return [ix, iz];
  for (let r = 1; r < 30; r++) { let best = null, bd = 1e9;
    for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) { if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue; if (!blocked(ix + dx, iz + dz)) { const d = dx * dx + dz * dz; if (d < bd) { bd = d; best = [ix + dx, iz + dz]; } } }
    if (best) return best; }
  return [ix, iz];
}
function lineFree(ax, az, bx, bz) { const d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d / 0.04); for (let i = 0; i <= n; i++) { const t = i / Math.max(1, n); if (blockedAt(ax + (bx - ax) * t, az + (bz - az) * t)) return false; } return true; }
function findPath(from, to) {
  const [sx, sz] = nearestFree(cellIx(from.x), cellIz(from.z)), [gx, gz] = nearestFree(cellIx(to.x), cellIz(to.z));
  const N = NAV.nx * NAV.nz, g = new Float32Array(N).fill(Infinity), came = new Int32Array(N).fill(-1), open = [], closed = new Uint8Array(N);
  const id = (x, z) => z * NAV.nx + x, h = (x, z) => { const dx = Math.abs(x - gx), dz = Math.abs(z - gz); return Math.max(dx, dz) + 0.414 * Math.min(dx, dz); };
  g[id(sx, sz)] = 0; open.push([h(sx, sz), sx, sz]);
  while (open.length) {
    let bi = 0; for (let i = 1; i < open.length; i++) if (open[i][0] < open[bi][0]) bi = i;
    const [, cx, cz] = open.splice(bi, 1)[0]; const ci = id(cx, cz); if (closed[ci]) continue; closed[ci] = 1;
    if (cx === gx && cz === gz) break;
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dz) continue; const nx = cx + dx, nz = cz + dz; if (blocked(nx, nz)) continue;
      if (dx && dz && (blocked(cx + dx, cz) || blocked(cx, cz + dz))) continue;
      const ni = id(nx, nz), ng = g[ci] + (dx && dz ? 1.414 : 1); if (ng < g[ni]) { g[ni] = ng; came[ni] = ci; open.push([ng + h(nx, nz), nx, nz]); }
    }
  }
  const cells = []; let c = id(gx, gz); if (came[c] === -1 && c !== id(sx, sz)) return [];
  while (c !== -1) { cells.push(c); c = came[c]; } cells.reverse();
  const pts = cells.map((ci) => new V3(NAV.x0 + ((ci % NAV.nx) + 0.5) * NAV.cell, 0, NAV.z0 + (Math.floor(ci / NAV.nx) + 0.5) * NAV.cell));
  if (!blockedAt(to.x, to.z)) pts[pts.length - 1] = to.clone().setY(0);
  // string pulling: keep only the waypoints we cannot see past
  const out = []; let cur = from.clone();
  let i = 0; while (i < pts.length) { let j = pts.length - 1; while (j > i && !lineFree(cur.x, cur.z, pts[j].x, pts[j].z)) j--; out.push(pts[j]); cur = pts[j]; i = j + 1; }
  return out;
}

// ======================================================================
// Camera views and flight (one camera, never switched; zoom in log space)
// ======================================================================
const DIR0 = new V3(1, 1.05, 1.25).normalize();
const UP = new V3(0, 1, 0);
// room view: fit the whole room (walls, floor slab, door) into the stage with a margin, so no corner is cut
function fitRoomView(x0 = 0, margin = 0.88, y0 = 0) {
  const fwd = DIR0.clone().negate(), right = new V3().crossVectors(fwd, UP).normalize(), up = new V3().crossVectors(right, fwd).normalize();
  const pts = []; for (const x of [x0 - 0.18, x0 + 8.0]) for (const y of [-0.12, 3.0]) for (const z of [0.0, -6.18]) pts.push(new V3(x, y + y0, z));
  const c = new V3(x0 + 4, 1.4 + y0, -3); let r0 = Infinity, r1 = -Infinity, u0 = Infinity, u1 = -Infinity;
  for (const p of pts) { const d = p.clone().sub(c); const r = d.dot(right), u = d.dot(up); r0 = Math.min(r0, r); r1 = Math.max(r1, r); u0 = Math.min(u0, u); u1 = Math.max(u1, u); }
  const target = c.clone().addScaledVector(right, (r0 + r1) / 2).addScaledVector(up, (u0 + u1) / 2);
  const halfH = Math.max((u1 - u0) / 2, (r1 - r0) / 2 / (1920 / 1080)) / margin;
  let fov = THREE.MathUtils.radToDeg(2 * Math.atan(halfH / 24));
  // the camera is a perspective one: the front corner comes out larger, so centre and size the room on its real projection
  const cam = new THREE.PerspectiveCamera(fov, 1920 / 1080, 0.1, 100);
  for (let it = 0; it < 4; it++) {
    cam.fov = fov; cam.position.copy(target).addScaledVector(DIR0, 24); cam.up.copy(UP); cam.lookAt(target); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    let x0n = Infinity, x1n = -Infinity, y0n = Infinity, y1n = -Infinity;
    for (const p of pts) { const q = p.clone().project(cam); x0n = Math.min(x0n, q.x); x1n = Math.max(x1n, q.x); y0n = Math.min(y0n, q.y); y1n = Math.max(y1n, q.y); }
    const hh = Math.tan(THREE.MathUtils.degToRad(fov / 2)) * 24, hw = hh * 1920 / 1080;
    target.addScaledVector(right, (x0n + x1n) / 2 * hw).addScaledVector(up, (y0n + y1n) / 2 * hh);
    const k = Math.max((y1n - y0n) / 2, (x1n - x0n) / 2) / margin;
    fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(fov / 2)) * k));
  }
  return { target, dir: DIR0.clone(), up: UP.clone(), dist: 24, fov };
}
const VIEW_ROOM = fitRoomView(0);
const view = { target: VIEW_ROOM.target.clone(), dir: VIEW_ROOM.dir.clone(), up: UP.clone(), dist: 24, fov: VIEW_ROOM.fov };
function applyView() { camera.position.copy(view.target).addScaledVector(view.dir, view.dist); camera.up.copy(view.up); camera.lookAt(view.target); camera.fov = view.fov; camera.updateProjectionMatrix(); }
applyView();
let flyTween = null;
let flyDone = null;
function flyTo(to, dur = 1.5) {
  const from = { target: view.target.clone(), dir: view.dir.clone(), up: view.up.clone(), fov: view.fov, dist: view.dist };
  const p = { t: 0 };
  flyTween?.kill(); flyDone?.(); // a new flight replaces the running one (e.g. "Back to the room" during a camera move); the replaced flight still resolves, so nothing waiting on it hangs
  return new Promise((res) => { flyDone = res; flyTween = gsap.to(p, { t: 1, duration: dur, ease: 'power2.inOut', onUpdate: () => {
    const e = p.t, et = 1 - (1 - e) * (1 - e);
    view.target.lerpVectors(from.target, to.target, et);
    view.dir.lerpVectors(from.dir, to.dir, e).normalize();
    view.up.lerpVectors(from.up, to.up || UP, e).normalize();
    view.fov = Math.exp(THREE.MathUtils.lerp(Math.log(from.fov), Math.log(to.fov), e));
    view.dist = Math.exp(THREE.MathUtils.lerp(Math.log(from.dist), Math.log(to.dist || 24), e));
    applyView();
  }, onComplete: () => { if (flyDone === res) flyDone = null; res(); } }); });
}
function bookView() {
  named.BOOK_anchor.updateWorldMatrix(true, false);
  const t = new V3(0, 0.03, 0.012).applyMatrix4(named.BOOK_anchor.matrixWorld);
  const n = new V3(0, 1, 0).applyQuaternion(named.BOOK_anchor.getWorldQuaternion(new THREE.Quaternion()));
  const up = new V3(0, 0, -1).applyQuaternion(named.BOOK_anchor.getWorldQuaternion(new THREE.Quaternion())); // top edge of the pages
  return { target: t, dir: n, up, dist: 24, fov: 1.45 };
}
const WALL_DIR = new V3(0, 0.1, 1).normalize(), SIGN_DIR = new V3(0, 0.28, 1).normalize(); // signs from a little higher, so the book on the plinth stays out of the picture
const WALL_VIEWS = {
  plaque: { target: new V3(1.15, 1.44, -5.97), dir: WALL_DIR, up: UP, dist: 24, fov: 2.9 },
  signs: { target: new V3(3.35, 1.33, -5.97), dir: SIGN_DIR, up: UP, dist: 24, fov: 4.0 },
  neon: { target: new V3(3.35, 2.0, -5.95), dir: WALL_DIR, up: UP, dist: 24, fov: 4.9 },
};
const wallView = () => WALL_VIEWS.plaque;
function paperFrame() { // centre, normal (towards the visitor), up and size of the typed sheet, from the model itself
  const m = named.TW_paper; m.updateWorldMatrix(true, false);
  const pos = m.geometry.attributes.position, pts = []; for (let i = 0; i < pos.count; i++) pts.push(new V3().fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld));
  const c = pts.reduce((a, b) => a.add(b), new V3()).multiplyScalar(1 / pts.length);
  let n = new V3().subVectors(pts[1], pts[0]).cross(new V3().subVectors(pts[2], pts[0])).normalize(); if (n.z < 0) n.negate();
  const up = UP.clone().addScaledVector(n, -UP.dot(n)).normalize(), right = new V3().crossVectors(up, n).normalize();
  let w = 0, h = 0; for (const q of pts) { const d = q.clone().sub(c); w = Math.max(w, Math.abs(d.dot(right)) * 2); h = Math.max(h, Math.abs(d.dot(up)) * 2); }
  return { c, n, up, right, w, h };
}
const typewriterView = () => { const f = paperFrame(); return { target: f.c.clone().addScaledVector(f.up, -0.03), dir: f.n, up: f.up, dist: 24, fov: THREE.MathUtils.radToDeg(2 * Math.atan(0.19 / 24)) }; };

// ======================================================================
// Audio narration, subtitles, hints, buttons
// ======================================================================
let subsOn = false, lastNarr = null, cur = null;
const AUDIO_CACHE = {};
// review: "Back to the room" ends a station at once; calls from the abandoned station are ignored for a moment
let station = null, staleUntil = 0, curFilm = null;
const stale = () => performance.now() < staleUntil;
let muted = false; try { muted = localStorage.getItem('satino_muted') === '1'; } catch (e) {}
const mutedLines = []; let mutedTimer = null; // muted: the narration is shown as subtitles for a reading time, nothing waits for it
function showMutedSubs(text) {
  if (!text) return; const now = performance.now();
  mutedLines.push({ text, until: now + Math.max(4500, text.length * 65) });
  renderMutedSubs();
}
function renderMutedSubs() {
  clearTimeout(mutedTimer); const now = performance.now();
  while (mutedLines.length && mutedLines[0].until <= now) mutedLines.shift();
  while (mutedLines.length > 2) mutedLines.shift();
  const s = $('subs');
  if (!mutedLines.length) { s.classList.add('hidden'); return; }
  s.innerHTML = ''; mutedLines.forEach((l, i) => { if (i) s.append(document.createElement('br')); s.append(document.createTextNode(l.text)); });
  s.classList.remove('hidden');
  mutedTimer = setTimeout(renderMutedSubs, mutedLines[0].until - now + 20);
}
function clearMutedSubs() { mutedLines.length = 0; clearTimeout(mutedTimer); $('subs').classList.add('hidden'); }
// lines re-worded after the department feedback (Dec 2026): until the new ElevenLabs recordings are in, they run as subtitles
// for their reading time instead of playing the old audio. Remove an id here as soon as its new mp3 is in audio/.
const PENDING_AUDIO = new Set([]); // room 5: recordings to come
// lines whose text already stands on a card on the screen: until their recording is in audio/, nothing is played (no doubled subtitle). Remove an id here as soon as its mp3 is there.
const NOT_RECORDED = new Set([]);
function narrate(id) {
  if (stale()) return new Promise(() => {}); // the station was left: its chain stops here
  return new Promise((res) => {
    stopNarration();
    lastNarr = id;
    if (muted) { showMutedSubs(T[id]); res(); return; }
    if (PENDING_AUDIO.has(id)) {
      const t0 = performance.now(), ms = Math.max(3000, (T[id] || '').length * 62);
      const done = () => { if (cur && cur.id === id) { cur = null; setSpeaking(false); res(); } };
      cur = { id, res, a: { pause() {}, get currentTime() { return (performance.now() - t0) / 1000; } }, timer: setTimeout(done, ms) };
      setSpeaking(true); $('subs').textContent = T[id]; $('subs').classList.remove('hidden');
      return;
    }
    const a = AUDIO_CACHE[id] || (AUDIO_CACHE[id] = new Audio(`audio/${id}.mp3`));
    a.currentTime = 0;
    const done = () => { if (cur && cur.id === id) { clearTimeout(cur.timer); cur = null; setSpeaking(false); res(); } };
    cur = { id, a, res, timer: setTimeout(done, 40000) };
    a.onloadedmetadata = () => { if (cur && cur.id === id) { clearTimeout(cur.timer); cur.timer = setTimeout(done, (a.duration + 2) * 1000); } };
    a.onended = done;
    setSpeaking(true);
    showSubs(T[id]);
    a.play().catch(() => setTimeout(done, 1500)); // safety: continue even if the browser blocks sound
  });
}
function stopNarration() { if (cur) { cur.a.pause(); clearTimeout(cur.timer); const r = cur.res; cur = null; setSpeaking(false); r(); } }
function setSpeaking(on) { $('hint').querySelector('.bars')?.classList.toggle('hidden', !on); if (!on && !mutedLines.length) $('subs').classList.add('hidden'); }
function showSubs(text) { $('subs').textContent = text || ''; $('subs').classList.toggle('hidden', !subsOn || !text); }
$('subsbtn').onclick = () => { subsOn = !subsOn; $('subsbtn').classList.toggle('on', subsOn); $('subsbtn').title = subsOn ? T.UI_SUBS_OFF : T.UI_SUBS_ON; if (cur) showSubs(T[cur.id]); };
$('subsbtn').title = T.UI_SUBS_ON;
function setMuted(on) {
  muted = on; try { localStorage.setItem('satino_muted', on ? '1' : '0'); } catch (e) {}
  const b = $('mutebtn'); b.classList.toggle('on', on); b.title = on ? T.UI_MUTE_OFF : T.UI_MUTE_ON; b.setAttribute('aria-pressed', on ? 'true' : 'false');
  b.querySelector('.snd-on').classList.toggle('hidden', on); b.querySelector('.snd-off').classList.toggle('hidden', !on);
  if (on && cur) { const id = cur.id; stopNarration(); showMutedSubs(T[id]); } // the running sentence stops, its text stays readable
  if (!on) clearMutedSubs();
}
$('mutebtn').onclick = () => setMuted(!muted);
setMuted(muted);
$('replaybtn').title = T.UI_REPLAY;
$('replaybtn').onclick = () => { if (lastNarr && !cur) { const h = replayHook; narrate(lastNarr).then(() => h && h()); } };
let replayHook = null;
const LOCK_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
function hint(text, sub = '') {
  if (text && stale()) return;
  const h = $('hint');
  if (!text) { h.classList.add('hidden'); return; }
  h.innerHTML = `<span class="bars${cur ? '' : ' hidden'}"><i></i><i></i><i></i></span><span>${text}</span>${sub ? `<span class="sub">${sub}</span>` : ''}`;
  h.classList.remove('hidden');
}
function actions(list) { // [{label, onClick, disabled, ghost}]
  if (list.length && stale()) return;
  const a = $('actions'); a.innerHTML = '';
  for (const b of list) {
    const el = document.createElement('button'); el.className = 'btn' + (b.ghost ? ' ghost' : ''); el.disabled = !!b.disabled;
    el.innerHTML = (b.disabled ? LOCK_ICON : '') + `<span>${b.label}</span>`; el.onclick = () => { if (!el.disabled) b.onClick(); };
    a.appendChild(el);
  }
}
let toastTween = null;
function toast(text) { const t = $('toast'); t.textContent = text; toastTween?.kill(); gsap.set(t, { opacity: 0, y: 10 }); toastTween = gsap.timeline().to(t, { opacity: 1, y: 0, duration: 0.3 }).to(t, { opacity: 0, duration: 0.4, delay: 2.4 }); }
function note(text) { if (text && stale()) return; const n = $('note'); if (!SHOW_REVIEW_NOTES || !text) { n.classList.add('hidden'); return; } n.textContent = text; n.classList.toggle('side', ['counter', 'lounge', 'studio', 'lighttable', 'proof', 'briefing', 'printer', 'neon'].includes(station)); n.classList.remove('hidden'); }

// ======================================================================
// Room objects, progress, highlight ring
// ======================================================================
const objMeshesIn = (root, prefixes) => { const out = []; root.traverse((o) => { if (o.isMesh && prefixes.some((p) => o.name.startsWith(p))) out.push(o); }); return out; };
const objMeshes = (prefixes) => { const out = []; roomGltf.scene.traverse((o) => { if (o.isMesh && prefixes.some((p) => o.name.startsWith(p))) out.push(o); }); return out; };
const OBJ = {
  book: { spot: new V3(3.12, 0, -2.42), yaw: 2.54, meshes: [...objMeshes(['PLN_']), book], glow: [book], view: bookView, enter: bookEnter, review: bookReview },
  wall: { spot: new V3(2.95, 0, -4.95), yaw: Math.PI, meshes: objMeshes(['CW_']), glow: objMeshes(['CW_plaque', 'CW_sign']), view: wallView, enter: wallEnter, review: wallReview, hide: () => [...charMeshes(), ...ladderMeshes] },
  typewriter: { spot: new V3(5.45, 0, -2.1), yaw: 2.39, meshes: [...objMeshes(['TW_', 'DSK_']), ...cardMeshes], glow: [...objMeshes(['TW_']), ...cardMeshes], view: typewriterView, enter: typewriterEnter, review: (fly) => typewriterEnter(fly, true) },
};
let ORDER = ['book', 'wall', 'typewriter']; // objects of the current room, in the order they open
// close-ups: whatever stands between camera and object fades out (character, ladder) and fades back in on the way out
const ladderMeshes = objMeshes(['DET_ladder']); for (const m of ladderMeshes) m.material = m.material.clone();
const charMeshes = () => { const out = []; player?.root.traverse((o) => { if (o.isMesh) out.push(o); }); return out; };
function rememberMat(mt) { if (mt.userData.wasTransparent === undefined) { mt.userData.wasTransparent = mt.transparent; mt.userData.baseOpacity = mt.opacity; } }
const retire = (m) => { m.visible = false; m.userData.retired = true; }; // baked parts replaced by a newer object: stay hidden for good, also when the house fades every room in
function fadeMeshes(meshes, to, dur) { // fades to `to` times each material's own opacity (glass stays glass)
  const mats = [...new Set(meshes.flatMap((m) => (Array.isArray(m.material) ? m.material : [m.material])))];
  for (const mt of mats) { rememberMat(mt); if (!mt.transparent) { mt.transparent = true; mt.needsUpdate = true; } }
  if (to > 0) meshes.forEach((m) => { m.visible = !m.userData.retired; });
  gsap.killTweensOf(mats);
  return new Promise((res) => {
    if (!mats.length) { res(); return; }
    mats.forEach((mt, i) => gsap.to(mt, { opacity: to * mt.userData.baseOpacity, duration: dur, ease: 'power1.inOut', onComplete: i ? undefined : () => {
      if (to === 0) meshes.forEach((m) => { m.visible = false; });
      else mats.forEach((m2) => { if (!m2.userData.wasTransparent) { m2.transparent = false; m2.needsUpdate = true; } });
      res(); } }));
  });
}
let done = new Set();
const nextObj = () => ORDER.find((k) => !done.has(k));
let doorMeshes = objMeshes(['DOR_']);
function updateProgress() { $('progress').innerHTML = T.UI_PROGRESS.replace('{n}', `<b>${R ? R.n : 1}</b>`).replace('{done}', String(done.size)).replace('{total}', String(ORDER.length)); }
// highlight of the next object, like an item in a video game: the object brightens softly and a
// magenta halo pulses around it (three soft shells pushed out along smoothed normals, additive)
function addGlowable(keys) { for (const k of keys) for (const m of OBJ[k].glow) m.traverse((o) => { if (o.isMesh && o.material && !Array.isArray(o.material)) glowable.push({ k, o, base: o.material.color ? o.material.color.clone() : null, std: o.material.isMeshStandardMaterial }); }); }
addGlowable(ORDER);
const HALO_VS = `uniform float uGrow; varying vec3 vN; varying vec3 vV;
  void main() { vec4 mv = modelViewMatrix * vec4(position + normal * uGrow, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`;
const HALO_FS = `uniform vec3 uColor; uniform float uAlpha; varying vec3 vN; varying vec3 vV;
  void main() { float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 1.4); gl_FragColor = vec4(uColor, uAlpha * (0.25 + 0.75 * f)); }`;
const HALO_LAYERS = [[0.007, 1.0], [0.018, 0.85], [0.034, 0.55], [0.055, 0.3], [0.08, 0.14]]; // feedback Dec 2026: stronger and wider glow
const HALO_SIZE = { book: 3.6, wall: 1.7, typewriter: 2.4, screen: 1.5, board: 1.7, postcards: 3.0, pillars: 1.6, case: 1.4, hyginity: 1.0, terminal: 2.2, washroom: 1.4, vitrines: 1.2, dispwall: 1.4, table: 1.2, sboard: 1.4, services: 1.3, maptable: 1.1, counter: 1.2, lounge: 1.5, cinema: 1.4, studio: 1.3, lighttable: 1.2, signs: 1.2, proof: 1.4, briefing: 1.5, desk: 1.3, printer: 1.4, postbox: 2.6, neon: 1.6 }; // small objects get a wider halo so it reads from the room view
const haloMats = {};
for (const k in HALO_SIZE) haloMats[k] = HALO_LAYERS.map(([grow]) => new THREE.ShaderMaterial({ uniforms: { uGrow: { value: grow * HALO_SIZE[k] }, uAlpha: { value: 0 }, uColor: { value: new THREE.Color(PINK) } },
  vertexShader: HALO_VS, fragmentShader: HALO_FS, side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
const halos = {};
function shellGeometry(mesh, world) { // positions only (world space for the quantized room meshes), welded so the shell has no cracks
  const a = mesh.geometry.attributes.position, out = new Float32Array(a.count * 3), v = new V3();
  for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i); if (world) v.applyMatrix4(mesh.matrixWorld); out[i * 3] = v.x; out[i * 3 + 1] = v.y; out[i * 3 + 2] = v.z; }
  let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(out, 3)); if (mesh.geometry.index) g.setIndex(mesh.geometry.index.clone());
  g = mergeVertices(g, 1e-4); g.computeVertexNormals(); return g;
}
roomGltf.scene.updateMatrixWorld(true);
function makeHalos(keys) { for (const k of keys) {
  const targets = [], shells = [];
  for (const root of OBJ[k].glow) root.traverse((o) => { if (o.isMesh && ![pageL, pageR, leafF, leafB, bookShadow].includes(o)) targets.push(o); });
  const group = new THREE.Group(); scene.add(group);
  for (const o of targets) {
    const inBook = k === 'book', geo = shellGeometry(o, !inBook); // book parts move, so their shells ride along as children
    for (const m of haloMats[k]) { const h = new THREE.Mesh(geo, m); h.renderOrder = 3; h.visible = false; (inBook ? o : group).add(h); shells.push(h); }
  }
  halos[k] = { shells, on: false };
} }
makeHalos(ORDER);
let glowOn = false;
function updateRing() { $('walkhint').classList.toggle('hidden', !(player && mode === 'room')); }

// ======================================================================
// Locomotion: click to walk, WASD / arrow keys
// ======================================================================
let mode = 'start'; // start | choose | room | busy | close
const keys = new Set();
addEventListener('keydown', (e) => { if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) { keys.add(e.code); if (mode === 'room') { walk.path = []; walk.onArrive = null; } e.preventDefault(); } });
addEventListener('keyup', (e) => keys.delete(e.code));
addEventListener('blur', () => keys.clear());
const walk = { path: [], onArrive: null, speed: 1.2 * WALK_RATE };
const SCREEN_UP = new V3(-DIR0.x, 0, -DIR0.z).normalize(), SCREEN_RIGHT = new V3(-SCREEN_UP.z, 0, SCREEN_UP.x);
const shortAngle = (a) => Math.atan2(Math.sin(a), Math.cos(a));
function walkTo(target) { return new Promise((res) => { walk.path = findPath(player.root.position, target); walk.onArrive = res; if (!walk.path.length) { walk.onArrive = null; res(); } }); }
function turnTo(yaw, dur = 0.4) { return new Promise((res) => { const p = { y: player.yaw }; const to = player.yaw + shortAngle(yaw - player.yaw); gsap.to(p, { y: to, duration: dur, ease: 'power2.inOut', onUpdate: () => { player.yaw = p.y; }, onComplete: res }); }); }
function updateLocomotion(dt) {
  if (!player) return;
  const pos = player.root.position; let vx = 0, vz = 0;
  if (mode === 'room' && keys.size) {
    const f = (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0);
    const r = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0);
    const v = new V3().addScaledVector(SCREEN_UP, f).addScaledVector(SCREEN_RIGHT, r);
    if (v.lengthSq() > 0) { v.normalize().multiplyScalar(walk.speed); vx = v.x; vz = v.z; }
    const nx = pos.x + vx * dt, nz = pos.z + vz * dt;
    if (!blockedAt(nx, nz)) { pos.x = nx; pos.z = nz; } else if (!blockedAt(nx, pos.z)) { pos.x = nx; vz = 0; } else if (!blockedAt(pos.x, nz)) { pos.z = nz; vx = 0; } else { vx = vz = 0; }
  } else if (walk.path.length) {
    const tgt = walk.path[0]; const dx = tgt.x - pos.x, dz = tgt.z - pos.z, d = Math.hypot(dx, dz), step = walk.speed * dt;
    if (d <= step) { pos.x = tgt.x; pos.z = tgt.z; walk.path.shift(); vx = dx / Math.max(dt, 1e-4); vz = dz / Math.max(dt, 1e-4); if (!walk.path.length && walk.onArrive) { const r = walk.onArrive; walk.onArrive = null; r(); } }
    else { vx = (dx / d) * walk.speed; vz = (dz / d) * walk.speed; pos.x += vx * dt; pos.z += vz * dt; }
  }
  const moving = Math.hypot(vx, vz) > 0.05;
  if (moving) { const want = Math.atan2(vx, vz); player.yaw += shortAngle(want - player.yaw) * (1 - Math.exp(-14 * dt)); }
  player.root.rotation.y = player.yaw;
  if (moving && player.cur !== 'walk') playAnim(player, 'walk', 0.2);
  if (!moving && player.cur === 'walk') playAnim(player, 'idle', 0.3);
  if (!moving && player.cur === 'idle' && mode === 'room') { player.idleTimer -= dt; if (player.idleTimer < 0) { player.idleTimer = 9 + Math.random() * 6; playAnim(player, 'idle_look', 0.4); } }
}

// ======================================================================
// Pointer input
// ======================================================================
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
const floorPlane = new THREE.Plane(new V3(0, 1, 0), 0);
function setNdc(e) { const [x, y] = ptStage(e.clientX, e.clientY); ndc.set((x / 1920) * 2 - 1, -(y / 1080) * 2 + 1); ray.setFromCamera(ndc, mode === 'choose' ? STAGE.cam : camera); }
function hitObject() {
  let best = null; // the object in front wins, not the first one in the order of the room
  for (const k of ORDER) { const h = ray.intersectObjects(OBJ[k].meshes, true); if (h.length && (!best || h[0].distance < best.d)) best = { k, d: h[0].distance }; }
  return best;
}
async function throughDoor() { if (!ROOMS_BG.done) { mode = 'busy'; await needRooms(); mode = 'room'; } R.exit(); }
let downAt = null;
renderer.domElement.addEventListener('pointerdown', (e) => { downAt = [e.clientX, e.clientY]; });
renderer.domElement.addEventListener('pointerup', (e) => {
  if (!downAt || Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 8) return; downAt = null;
  setNdc(e);
  if (mode === 'choose') { const k = stagePick(); if (k) choose(k); return; }
  if (mode === 'close') return closeClick && closeClick();
  if (mode !== 'room') return;
  const o = hitObject();
  if (o) return clickObject(o.k);
  if (ray.intersectObjects(doorTargets()).length) {
    if (REVIEW_MODE && R.reviewEnd && !R.endSeen) { R.endSeen = true; staleUntil = 0; R.reviewEnd(); return; } // review: the door first plays the closing of the room
    if (!R.doorOpen) toast(T.UI_DOOR_LOCKED); else throughDoor(); return;
  }
  const p = ray.ray.intersectPlane(floorPlane, new V3());
  if (p && p.x > R.x && p.x < R.x + 8 && p.z < 0 && p.z > -6) { keys.clear(); walkTo(p); }
});
renderer.domElement.addEventListener('pointermove', (e) => {
  setNdc(e); let pointer = false;
  if (mode === 'choose') { STAGE.hover = stagePick(); pointer = !!STAGE.hover; }
  else if (mode === 'room') pointer = !!hitObject() || ray.intersectObjects(doorTargets()).length > 0;
  else if (mode === 'close' && closeHover) pointer = closeHover();
  renderer.domElement.style.cursor = pointer ? 'pointer' : 'default';
});
let closeClick = null, closeHover = null;

async function clickObject(k) {
  const back = !!QZ.note?.on && R.key !== 'studio'; // on the way back with the yellow note: every station opens for looking things up
  if (ROOMS_BG.noteBlock?.(k)) return;
  const review = back ? true : REVIEW_MODE ? false : done.has(k); // finished objects can be opened again to look things up
  if (!REVIEW_MODE && !review && k !== nextObj()) { toast(T.UI_LOCKED); return; }
  if (back) ROOMS_BG.noteOpen(k); else if (REVIEW_MODE) resetStation(k); // review: every station starts from the beginning
  station = k; staleUntil = 0;
  const o = OBJ[k];
  mode = 'busy'; updateRing(); keys.clear();
  await walkTo(o.spot); await turnTo(o.yaw);
  playAnim(player, 'interact', 0.25);
  await new Promise((r) => setTimeout(r, 250));
  hint(null);
  const fly = flyTo(o.view(), 1.6);
  if (o.hide) gsap.delayedCall(0.85, () => fadeMeshes(o.hide(), 0, 0.55));
  await (review ? o.review(fly) : o.enter(fly));
}
async function leaveObject(k, prep) {
  station = null; updateBackBtn(); OBJ[k].out?.();
  actions([]); hint(null); note(null); mode = 'busy'; closeClick = null; closeHover = null;
  if (closeUI.children.length) gsap.to(closeUI.children, { opacity: 0, duration: 0.3 });
  if (OBJ[k].hide) fadeMeshes(OBJ[k].hide(), 1, 0.6);
  await Promise.all([flyTo(R.view, 1.4), prep ? prep() : null]);
  clearCloseUI();
  mode = 'room'; updateRing(); updateProgress();
  ROOMS_BG.noteLeft?.(k);
  if (!R.endStarted && !(QZ.note?.on && R.key !== 'studio') && ORDER.every((o) => done.has(o))) { R.endStarted = true; R.endSeen = true; R.allDone(); }
}

// ======================================================================
// Book interaction (poll, page turn, three chapters)
// ======================================================================
const BK = { spread: 'poll', sel: [], opened: new Set(), chapter: 0, locked: true, hover: null, regions: { L: [], R: [] }, ink: {} };
const PAPER = '#f7f0e1', INK = '#2a2520';
const paperBg = (() => { // aged paper: warm tone, fine grain, darker edges
  const c = document.createElement('canvas'); c.width = PAGE_W; c.height = PAGE_H; const g = c.getContext('2d');
  g.fillStyle = PAPER; g.fillRect(0, 0, PAGE_W, PAGE_H);
  g.globalAlpha = 0.05; for (let i = 0; i < 9000; i++) { g.fillStyle = (i & 1) ? '#7a5a30' : '#ffffff'; g.fillRect((i * 811) % PAGE_W, (i * 1307) % PAGE_H, 3, 3); } g.globalAlpha = 1;
  const v = g.createRadialGradient(PAGE_W / 2, PAGE_H / 2, PAGE_H * 0.42, PAGE_W / 2, PAGE_H / 2, PAGE_H * 0.78);
  v.addColorStop(0, 'rgba(150,110,60,0)'); v.addColorStop(1, 'rgba(150,110,60,0.16)'); g.fillStyle = v; g.fillRect(0, 0, PAGE_W, PAGE_H);
  return c;
})();
function paper(g) { g.drawImage(paperBg, 0, 0); }
function checkMark(g, x, y, s, k) { // k: 0..1 drawing progress (ink stroke)
  g.strokeStyle = PINK; g.lineWidth = s * 0.16; g.lineCap = 'round'; g.lineJoin = 'round';
  const p = [[x + s * 0.15, y + s * 0.55], [x + s * 0.42, y + s * 0.8], [x + s * 0.92, y + s * 0.12]];
  const l1 = Math.hypot(p[1][0] - p[0][0], p[1][1] - p[0][1]), l2 = Math.hypot(p[2][0] - p[1][0], p[2][1] - p[1][1]), L = (l1 + l2) * k;
  g.beginPath(); g.moveTo(...p[0]);
  if (L <= l1) g.lineTo(p[0][0] + (p[1][0] - p[0][0]) * L / l1, p[0][1] + (p[1][1] - p[0][1]) * L / l1);
  else { g.lineTo(...p[1]); const t = (L - l1) / l2; g.lineTo(p[1][0] + (p[2][0] - p[1][0]) * t, p[1][1] + (p[2][1] - p[1][1]) * t); }
  g.stroke();
}
const POLL = ['M1_BOOK_O1', 'M1_BOOK_O2', 'M1_BOOK_O3', 'M1_BOOK_O4', 'M1_BOOK_O5', 'M1_BOOK_O6'];
const CHAPTERS = [1, 2, 3].map((i) => ({ title: T[`M1_CH${i}_TITLE`], year: T[`M1_CH${i}_YEAR`], text: T[`M1_CH${i}_TEXT`], lines: T[`M1_CH${i}_LINES`], narr: `M1_CH${i}_NARR`, color: ['#e1007d', '#f24996', '#fa82b9'][i - 1] }));
// spreads draw both pages; side 'L' or 'R'; regions are clickable rectangles in canvas pixels
const SPREADS = {
  poll: {
    L(g) {
      paper(g); const lw = 300; g.drawImage(tinted(logoImg, PINK, lw, lw * LOGO_AR), 150, 170);
      g.fillStyle = INK; g.font = '700 116px "Restart Hard"'; const y = wrap(g, T.M1_BOOK_Q, 150, 520, PAGE_W - 280, 140);
      g.fillStyle = PINK; g.fillRect(150, y + 10, 120, 8);
      g.fillStyle = '#6b6258'; g.font = '300 72px "Restart Hard"'; g.fillText(T.M1_BOOK_HINT, 150, y + 140); return [];
    },
    R(g) {
      paper(g); const regs = [];
      POLL.forEach((id, i) => {
        const y = 210 + i * 265, chosen = BK.sel.includes(id), full = BK.sel.length >= 3 && !chosen, dim = BK.locked || full;
        g.globalAlpha = dim ? 0.55 : 1;
        if (BK.hover === id && !dim) { g.fillStyle = 'rgba(225,0,125,0.07)'; g.beginPath(); g.roundRect(110, y - 34, PAGE_W - 220, 200, 24); g.fill(); }
        g.strokeStyle = INK; g.lineWidth = 6; g.strokeRect(150, y, 84, 84);
        if (chosen) checkMark(g, 140, y - 18, 110, BK.ink[id] ?? 1);
        g.fillStyle = chosen ? PINK : INK; g.font = `${chosen ? 700 : 300} 78px "Restart Hard"`; wrap(g, T[id], 290, y + 66, PAGE_W - 420, 90);
        g.globalAlpha = 1; regs.push({ id, x: 110, y: y - 34, w: PAGE_W - 220, h: 200 });
      });
      return regs;
    },
  },
  contents: {
    L(g) {
      paper(g); const im = BOOK_IMG.collage;
      if (im) { const w = PAGE_W - 220, h = w * im.height / im.width; g.drawImage(im, 110, (PAGE_H - h) / 2, w, h); }
      return [];
    },
    R(g) {
      paper(g); const regs = [];
      CHAPTERS.forEach((c, i) => {
        const y = 300 + i * 470, opened = BK.opened.has(i), dim = BK.locked;
        g.globalAlpha = dim ? 0.55 : 1;
        if (BK.hover === i && !dim) { g.fillStyle = 'rgba(225,0,125,0.07)'; g.beginPath(); g.roundRect(100, y - 40, PAGE_W - 200, 380, 28); g.fill(); }
        g.fillStyle = c.color; g.fillRect(150, y, 26, 300);
        g.font = '700 170px "Restart Hard"'; g.fillText(String(i + 1), 230, y + 160);
        g.fillStyle = INK; g.font = '700 84px "Restart Hard"'; g.fillText(c.title, 400, y + 120);
        g.fillStyle = '#6b6258'; g.font = '300 58px "Restart Hard"'; g.fillText(c.year, 400, y + 210);
        if (opened) { g.fillStyle = PINK; g.beginPath(); g.arc(PAGE_W - 220, y + 140, 58, 0, Math.PI * 2); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 12; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(PAGE_W - 248, y + 142); g.lineTo(PAGE_W - 228, y + 164); g.lineTo(PAGE_W - 190, y + 118); g.stroke(); }
        g.globalAlpha = 1; regs.push({ id: i, x: 100, y: y - 40, w: PAGE_W - 200, h: 380 });
      });
      return regs;
    },
  },
};
CHAPTERS.forEach((c, i) => {
  SPREADS['ch' + i] = {
    L(g) { paper(g); g.fillStyle = c.color; g.fillRect(150, 230, 26, 520); g.font = '700 420px "Restart Hard"'; g.fillText(String(i + 1), 230, 640);
      g.fillStyle = INK; g.font = '700 116px "Restart Hard"'; const y = wrap(g, c.title, 150, 1000, PAGE_W - 300, 136); g.fillStyle = c.color; g.font = '700 70px "Restart Hard"'; g.fillText(c.year, 150, y + 60);
      const im = BOOK_IMG['ch' + i]; // picture under the year
      if (im) { const top = y + 160, maxW = PAGE_W - 300, maxH = PAGE_H - top - 150; let w = maxW, h = w * im.height / im.width; if (h > maxH) { h = maxH; w = h * im.width / im.height; } g.drawImage(im, 150, top, w, h); }
      return []; },
    R(g) {
      paper(g); g.fillStyle = INK; g.font = '300 76px "Restart Hard"'; let y = wrap(g, c.text, 150, 300, PAGE_W - 280, 104);
      const [label, rest] = c.lines.split(' – '); y += 110; g.fillStyle = c.color; g.fillRect(150, y - 60, 90, 8);
      g.fillStyle = INK; g.font = '700 66px "Restart Hard"'; g.fillText(label, 150, y + 30);
      const im = BOOK_IMG['ch' + i + 'r']; // picture beside the product lines
      if (im) { const w = 430, h = w * im.height / im.width; g.drawImage(im, PAGE_W - 150 - w, y - 60, w, h); }
      y += 130; g.font = '300 64px "Restart Hard"';
      for (const part of rest.split(' · ')) { const y0 = y; y = wrap(g, part, 200, y, PAGE_W - 360, 84) + 34; g.fillStyle = c.color; g.beginPath(); g.arc(166, y0 - 22, 11, 0, Math.PI * 2); g.fill(); g.fillStyle = INK; }
      return [];
    },
  };
});
const PAGE_SHOW = { L: 'poll', R: 'poll' };
function drawPage(side, spreadId, target = PG[side]) { if (target === PG[side]) PAGE_SHOW[side] = spreadId; const r = SPREADS[spreadId][side](target.g); target.t.needsUpdate = true; return r; }
for (const [side, m] of [['L', pageL], ['R', pageR]]) m.userData.crisp = { rec: textRec(PG[side].g), w: PAGE_W, h: PAGE_H, redraw: () => { BK.regions[side] = drawPage(side, PAGE_SHOW[side]); } };
function redraw() { BK.regions.L = drawPage('L', BK.spread); BK.regions.R = drawPage('R', BK.spread); }
function turnPage(toSpread, forward = true, dur = 1.0) {
  return new Promise((res) => {
    if (forward) { drawPage('R', BK.spread, PG.F); drawPage('L', toSpread, PG.B); }
    else { drawPage('L', BK.spread, PG.B); drawPage('R', toSpread, PG.F); }
    const old = BK.spread; BK.spread = toSpread;
    if (forward) BK.regions.R = drawPage('R', toSpread); else BK.regions.L = drawPage('L', toSpread);
    layoutLeaf(0, forward); leaf.visible = true; CRISP_PAUSE++; // the turning leaf shows printed pages
    const p = { t: 0 };
    gsap.to(p, { t: 1, duration: dur, ease: 'power2.inOut', onUpdate: () => layoutLeaf(p.t, forward), onComplete: () => { CRISP_PAUSE = Math.max(0, CRISP_PAUSE - 1);
      if (forward) BK.regions.L = drawPage('L', toSpread); else BK.regions.R = drawPage('R', toSpread);
      leaf.visible = false; res(old);
    } });
  });
}
function pageHit() {
  const h = ray.intersectObjects([pageL, pageR]); if (!h.length || !h[0].uv) return null;
  const side = h[0].object === pageL ? 'L' : 'R', x = h[0].uv.x * PAGE_W, y = (1 - h[0].uv.y) * PAGE_H;
  const r = BK.regions[side].find((q) => x >= q.x && x <= q.x + q.w && y >= q.y && y <= q.y + q.h); return r ? r.id : null;
}
function setLocked(on) { BK.locked = on; redraw(); }
function openBook(k) { const p = { k: 1 - k }; return new Promise((res) => gsap.to(p, { k, duration: 1.0, ease: 'power2.inOut', onUpdate: () => setBookOpen(p.k), onComplete: res })); }

async function bookEnter(fly) {
  BK.spread = 'poll'; BK.locked = true; redraw();
  await new Promise((r) => setTimeout(r, 650));
  await openBook(1);
  await fly;
  mode = 'close';
  closeHover = () => { const id = pageHit(); const can = id !== null && !BK.locked; if (BK.hover !== (can ? id : null)) { BK.hover = can ? id : null; redraw(); } return can; };
  pollStep();
}
async function bookReview(fly) {
  BK.spread = 'contents'; BK.locked = true; redraw();
  await new Promise((r) => setTimeout(r, 650));
  await openBook(1);
  await fly;
  mode = 'close';
  closeHover = () => { const id = pageHit(); const can = id !== null && !BK.locked && typeof id === 'number'; if (BK.hover !== (can ? id : null)) { BK.hover = can ? id : null; redraw(); } return can; };
  reviewContents();
}
function reviewContents() {
  setLocked(false); hint(T.M1_BOOK_REVIEW_HINT);
  actions([{ label: T.UI_BACK, onClick: () => { stopNarration(); closeClick = null; closeHover = null; leaveObject('book', async () => { await new Promise((r) => setTimeout(r, 300)); await openBook(0); }); } }]);
  closeClick = async () => {
    const id = pageHit(); if (id === null || BK.locked || typeof id !== 'number') return;
    closeClick = null; BK.hover = null; BK.chapter = id; setLocked(true); actions([]);
    await turnPage('ch' + id, true, 1.1);
    const c = CHAPTERS[id]; hint(c.title, c.year);
    actions([{ label: T.UI_CONTINUE, onClick: async () => { stopNarration(); actions([]); await turnPage('contents', false, 1.0); reviewContents(); } }]);
    narrate(c.narr);
  };
}
async function pollStep() {
  hint(T.M1_BOOK_Q); actions([{ label: T.M1_BOOK_BTN, disabled: true }]);
  closeClick = () => {
    const id = pageHit(); if (id === null || BK.locked) return;
    const i = BK.sel.indexOf(id);
    if (i >= 0) BK.sel.splice(i, 1);
    else if (BK.sel.length < 3) { BK.sel.push(id); const p = { k: 0 }; gsap.to(p, { k: 1, duration: 0.35, ease: 'power1.out', onUpdate: () => { BK.ink[id] = p.k; redraw(); } }); }
    redraw(); hint(T.M1_BOOK_Q, `${BK.sel.length} / 3`);
    actions([{ label: T.M1_BOOK_BTN, disabled: BK.sel.length < 3, onClick: toContents }]);
  };
  await narrate('M1_BOOK_01'); replayHook = null;
  setLocked(false); hint(T.M1_BOOK_Q, T.M1_BOOK_HINT);
}
async function toContents() {
  actions([]); closeClick = null; BK.hover = null;
  BK.locked = true; await turnPage('contents', true);
  contentsStep(true);
}
async function contentsStep(first) {
  const sub = `${BK.opened.size} of 3 opened`;
  hint(T.M1_BOOK_HINT2, sub); actions([]);
  closeClick = async () => {
    const id = pageHit(); if (id === null || BK.locked || typeof id !== 'number') return;
    closeClick = null; BK.hover = null; BK.chapter = id; setLocked(true);
    await turnPage('ch' + id, true, 1.1);
    chapterStep(id);
  };
  if (first) { setLocked(true); await narrate('M1_BOOK_02'); }
  if (BK.opened.size === 3) {
    setLocked(true); hint(null); await narrate('M1_BOOK_03');
    actions([{ label: T.UI_BACK, onClick: () => { closeClick = null; closeHover = null; done.add('book'); leaveObject('book', async () => { await new Promise((r) => setTimeout(r, 300)); await openBook(0); }); } }]);
    return;
  }
  setLocked(false); hint(T.M1_BOOK_HINT2, sub);
}
async function chapterStep(i) {
  const c = CHAPTERS[i];
  hint(c.title, c.year); actions([{ label: T.UI_CONTINUE, disabled: true }]);
  await narrate(c.narr);
  BK.opened.add(i);
  actions([{ label: T.UI_CONTINUE, onClick: async () => { actions([]); await turnPage('contents', false, 1.0); contentsStep(false); } }]);
}

// ======================================================================
// Shared close-up helpers
// ======================================================================
const closeUI = document.createElement('div'); closeUI.id = 'closeui'; stage.insertBefore(closeUI, $('hud'));
function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
function toStage(p) { camera.updateMatrixWorld(); const v = p.clone().project(camera); return [(v.x + 1) / 2 * 1920, (1 - v.y) / 2 * 1080]; }
let fbTimer = null;
function feedback(title, lines = [], kind = '') { // short feedback card above the buttons
  if (title && stale()) return;
  closeUI.querySelector('.fbcard')?.remove(); clearTimeout(fbTimer);
  if (!title) return;
  const side = closeUI.dataset.fb === 'side', top = closeUI.dataset.fb === 'top';
  const c = el('div', 'fbcard ' + kind + (side ? ' side' : '') + (top ? ' top' : '')); c.append(el('b', null, title)); for (const l of lines) c.append(el('p', null, l));
  closeUI.append(c); gsap.fromTo(c, { opacity: 0, y: 12, xPercent: side ? 0 : -50 }, { opacity: 1, y: 0, xPercent: side ? 0 : -50, duration: 0.35, ease: 'power2.out' });
}
function clearCloseUI() { closeUI.innerHTML = ''; delete closeUI.dataset.fb; clearTimeout(fbTimer); for (const p of [...CRISP]) crispOff(p); }

// ----------------------------------------------------------------------
// Crisp print: text on 3D paper (brochures, flyers, paper towels) is shown as real HTML text laid exactly over the surface.
// The canvas records every fillText; while a close-up shows the surface, the canvas leaves the text out and HTML takes over.
// ----------------------------------------------------------------------
const CRISP = [];
const measureCtx = document.createElement('canvas').getContext('2d');
function recTex(w, h, draw, flip = true) { // a printed canvas whose text can switch to crisp HTML (draw(true) leaves the text out)
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), rec = textRec(g);
  const tex = new THREE.CanvasTexture(c); tex.flipY = flip; tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = MAX_ANISO; tex.userData.text = true;
  const R = { c, g, rec, tex, w, h, draw: (hide = false) => { rec.hide = hide; rec.items = []; g.clearRect(0, 0, w, h); g.save(); draw(g, w, h); g.restore(); tex.needsUpdate = true; } };
  R.draw(false); return R;
}
function crispFill(p) { // (re)build the HTML text from the recorded items, in canvas pixels
  p.el.innerHTML = '';
  for (const it of p.rec.items) {
    measureCtx.font = it.font; const m = measureCtx.measureText(it.t), asc = m.fontBoundingBoxAscent, desc = m.fontBoundingBoxDescent;
    let x = it.x; if (it.al === 'center') x -= m.width / 2; else if (it.al === 'right' || it.al === 'end') x -= m.width;
    const top = it.base === 'middle' ? it.y - (asc + desc) / 2 : it.base === 'top' || it.base === 'hanging' ? it.y : it.base === 'bottom' || it.base === 'ideographic' ? it.y - asc - desc : it.y - asc;
    const sp = document.createElement('span'); sp.textContent = it.t;
    Object.assign(sp.style, { font: it.font, color: it.col, opacity: it.a, left: x + 'px', top: top + 'px', lineHeight: asc + desc + 'px' });
    p.el.append(sp);
  }
}
function faceVerts(geo, group) { // the vertices of one material group (or of the whole mesh)
  if (group == null || !geo.groups.length) return [...Array(geo.attributes.position.count).keys()];
  const gr = geo.groups.find((q) => q.materialIndex === group); if (!gr) return [];
  const idx = geo.index; const out = new Set(); for (let i = gr.start; i < gr.start + gr.count; i++) out.add(idx ? idx.getX(i) : i); return [...out];
}
function cornerIdx(geo, flipY, group = null) { // vertices at the canvas corners: top left, top right, bottom left
  const uv = geo.attributes.uv, top = flipY ? 1 : 0, want = [[0, top], [1, top], [0, 1 - top]], vs = faceVerts(geo, group);
  return want.map(([u, v]) => { let best = vs[0], bd = 1e9; for (const i of vs) { const d = (uv.getX(i) - u) ** 2 + (uv.getY(i) - v) ** 2; if (d < bd) { bd = d; best = i; } } return best; });
}
function crispOn(mesh, rec, cw, ch, flipY = true, group = null) {
  const old = CRISP.find((p) => p.mesh === mesh); if (old) crispOff(old);
  const el = document.createElement('div'); el.className = 'crisp'; Object.assign(el.style, { width: cw + 'px', height: ch + 'px' });
  const p = { mesh, rec, cw, ch, idx: cornerIdx(mesh.geometry, flipY, group), el, last: '', ver: rec.ver };
  crispFill(p); closeUI.prepend(el); CRISP.push(p); placeCrisp(); return p;
}
function crispOff(p) { if (!p) return; p.el.remove(); const i = CRISP.indexOf(p); if (i >= 0) CRISP.splice(i, 1); }
const _cv = new V3();
// every other print in the 3D scene (signs, plaques, screens, labels, book pages) switches to HTML automatically in close-ups
const AUTO = []; let CRISP_PAUSE = 0;
function isPlanar(geo, vs) { const p = geo.attributes.position, v = (i) => new V3().fromBufferAttribute(p, i); if (vs.length < 3) return false;
  const a = v(vs[0]); let n = null; for (let k = 1; k < vs.length - 1 && !n; k++) { const c = new V3().crossVectors(v(vs[k]).sub(a), v(vs[k + 1]).sub(a)); if (c.lengthSq() > 1e-12) n = c.normalize(); }
  return n && vs.every((i) => Math.abs(v(i).sub(a).dot(n)) < 1e-4); }
function scanCrisp(root = scene) {
  root.traverse((o) => {
    if (!o.isMesh || AUTO.some((e) => e.mesh === o)) return;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    mats.forEach((mt, gi) => { if (!mt?.map?.userData?.crisp && !o.userData.crisp) return; const group = Array.isArray(o.material) ? gi : null;
      if (isPlanar(o.geometry, faceVerts(o.geometry, group))) AUTO.push({ mesh: o, group, mi: gi, p: null, occ: null }); });
  });
}
const occRay = new THREE.Raycaster();
function occluded(e) { // something solid stands between the camera and the middle of the print
  const ctr = boxOf(e.mesh).getCenter(new V3()), dir = ctr.clone().sub(camera.position), dist = dir.length(); occRay.set(camera.position, dir.normalize()); occRay.camera = camera; // sprites (mill steam) need the camera to raycast
  for (const h of occRay.intersectObjects(scene.children, true)) {
    if (h.distance > dist - 0.02) return false;
    const m = h.object, mt = Array.isArray(m.material) ? m.material[0] : m.material; let vis = true; for (let q = m; q; q = q.parent) if (!q.visible) vis = false;
    if (!vis || m === e.mesh || mt.isShaderMaterial || (mt.transparent && mt.opacity < 0.6) || mt.isShadowMaterial || h.object.isInstancedMesh && false) continue;
    return true;
  }
  return false;
}
function autoInfo(e) { const mt = Array.isArray(e.mesh.material) ? e.mesh.material[e.mi] : e.mesh.material; return e.mesh.userData.crisp || mt?.map?.userData?.crisp; }
function updateAuto() {
  const close = mode === 'close' && !CRISP_PAUSE;
  if (!close) for (const e of AUTO) e.occ = null;
  for (const e of AUTO) {
    const info = autoInfo(e); let want = false;
    if (close && info && info.rec.items.length) {
      let vis = true; for (let q = e.mesh; q; q = q.parent) if (!q.visible) vis = false;
      if (vis && e.mesh.parent) {
        const b = boxOf(e.mesh), pts = [[b.min.x, b.min.y, b.min.z], [b.max.x, b.max.y, b.max.z], [b.min.x, b.max.y, b.max.z], [b.max.x, b.min.y, b.min.z]].map((q) => toStage(new V3(...q)));
        const xs = pts.map((q) => q[0]), ys = pts.map((q) => q[1]), area = (Math.max(...xs) - Math.min(...xs)) * (Math.max(...ys) - Math.min(...ys));
        const onScreen = Math.max(...xs) > 0 && Math.min(...xs) < 1920 && Math.max(...ys) > 0 && Math.min(...ys) < 1080;
        if (onScreen && area > 2500) { if (e.occ === null) e.occ = occluded(e); want = !e.occ; }
      }
    }
    const live = e.p && CRISP.includes(e.p) && e.info === info;
    if (want && !live) { if (e.p) crispOff(e.p); info.rec.hide = true; info.redraw(); e.info = info; e.p = crispOn(e.mesh, info.rec, info.w, info.h, (Array.isArray(e.mesh.material) ? e.mesh.material[e.mi] : e.mesh.material).map?.flipY ?? true, e.group); }
    else if (!want && e.p) { crispOff(e.p); e.p = null; if (e.info) { e.info.rec.hide = false; e.info.redraw(); } e.info = null; }
  }
}
function updateCrisp() { updateAuto(); placeCrisp(); }
function placeCrisp() {
  if (!CRISP.length) return;
  camera.updateMatrixWorld();
  for (const p of CRISP) {
    const pos = p.mesh.geometry.attributes.position; p.mesh.updateWorldMatrix(true, false);
    const vis = p.mesh.visible && p.mesh.parent && (p.mesh.material.opacity ?? 1) > 0.5;
    const [a, b, c] = p.idx.map((i) => { const v = _cv.fromBufferAttribute(pos, i).applyMatrix4(p.mesh.matrixWorld).project(camera); return [(v.x + 1) / 2 * 1920, (1 - v.y) / 2 * 1080]; });
    const m = `matrix(${((b[0] - a[0]) / p.cw).toFixed(5)},${((b[1] - a[1]) / p.cw).toFixed(5)},${((c[0] - a[0]) / p.ch).toFixed(5)},${((c[1] - a[1]) / p.ch).toFixed(5)},${a[0].toFixed(2)},${a[1].toFixed(2)})`;
    if (m !== p.last) { p.el.style.transform = m; p.last = m; }
    const facing = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0; // the print faces the camera
    p.el.style.visibility = vis && facing ? '' : 'hidden';
    if (p.ver !== p.rec.ver) { p.ver = p.rec.ver; crispFill(p); } // the canvas was redrawn: refresh the HTML text
  }
}
let AC = null;
const ac = () => (AC ||= new (window.AudioContext || window.webkitAudioContext)());
function keyClick() { // typewriter key: short filtered noise burst
  try { const a = ac(), t = a.currentTime, b = a.createBuffer(1, Math.floor(a.sampleRate * 0.035), a.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 5);
    const src = a.createBufferSource(); src.buffer = b; const f = a.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1800 + Math.random() * 900; f.Q.value = 1.1;
    const g = a.createGain(); g.gain.value = 0.5; src.connect(f).connect(g).connect(a.destination); src.start(t); } catch (e) { /* sound is optional */ }
}
function bell() {
  try { const a = ac(), t = a.currentTime;
    for (const [fr, amp] of [[2093, 0.22], [4186, 0.07], [3136, 0.05]]) { const o = a.createOscillator(); o.frequency.value = fr; const g = a.createGain(); g.gain.setValueAtTime(amp, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.5); o.connect(g).connect(a.destination); o.start(t); o.stop(t + 1.6); } } catch (e) { /* optional */ }
}

// ======================================================================
// Wall: mission (two terms) -> positioning engraved -> enamel signs (claim) -> neon with endings
// ======================================================================
const WALL_OPTS = ['M1_WALL_O1', 'M1_WALL_O2', 'M1_WALL_O3', 'M1_WALL_O4', 'M1_WALL_O5'];
const WALL_OK = ['M1_WALL_O1', 'M1_WALL_O3'];
const signPivots = [2.35, 3.35, 4.35].map((x, i) => { // signs hang from their two top rivets and can swing
  const pv = new THREE.Object3D(); pv.position.set(x, 1.62, -5.97); scene.add(pv);
  for (const m of objMeshes([`CW_sign_${i + 1}`])) pv.attach(m); return pv;
});
const NEON_PARTS = T.M1_WALL_NEON.split(' / ');
const NEON_ENDINGS = [NEON_PARTS[0].replace(T.M1_WALL_S3, '').trim(), ...NEON_PARTS.slice(1)];
const NEON_CUES = [1.5, 2.75, 4.35, 6.3]; // seconds in M1_WALL_04 where each ending is spoken
const neonEndTex = canvasTex(2048, 300, () => {}, true);
function drawNeonEnding(text) {
  const g = neonEndTex.image.getContext('2d'), w = 2048, h = 300; g.clearRect(0, 0, w, h);
  g.font = '700 132px "Restart Hard"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineCap = 'round';
  g.shadowColor = '#e1007d'; g.shadowBlur = 42; g.strokeStyle = '#e1007d'; g.lineWidth = 16; g.strokeText(text, w / 2, h / 2 + 6);
  g.shadowBlur = 12; g.strokeStyle = '#ff5cad'; g.lineWidth = 9; g.strokeText(text, w / 2, h / 2 + 6);
  g.shadowBlur = 0; g.strokeStyle = '#ffd0e8'; g.lineWidth = 3.5; g.strokeText(text, w / 2, h / 2 + 6);
  neonEndTex.needsUpdate = true;
  const sg = neonEndShadowTex.image.getContext('2d'); sg.clearRect(0, 0, w, h); sg.font = '700 132px "Restart Hard"'; sg.textAlign = 'center'; sg.textBaseline = 'middle'; sg.lineJoin = 'round'; sg.lineCap = 'round';
  sg.filter = 'blur(5px)'; sg.strokeStyle = 'rgba(45,20,25,0.55)'; sg.lineWidth = 8; sg.strokeText(text, w / 2, h / 2 + 6); sg.filter = 'none'; neonEndShadowTex.needsUpdate = true;
}
const neonEndShadowTex = canvasTex(2048, 300, () => {}, true);
const neonEnd = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.32), new THREE.MeshBasicMaterial({ map: neonEndTex, transparent: true, depthWrite: false, toneMapped: false, opacity: 0 }));
const neonEndHalo = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 1.0), glowMat(glowTex(0.5, 0.22), 0));
const neonEndShadow = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.32), new THREE.MeshBasicMaterial({ map: neonEndShadowTex, transparent: true, depthWrite: false, opacity: 0 }));
neonEnd.position.set(0, -0.37, -0.04); neonEndShadow.position.set(0, -0.39, -0.062); neonEndHalo.position.set(0, -0.37, -0.0632);
named.NEON_anchor.add(neonEndHalo, neonEndShadow, neonEnd);
const neonState = { end: 0, endFlick: 0 }; // end: target brightness of the ending line
const WALL = { sel: [], locked: true, signLocked: true };

async function wallEnter(fly) {
  await fly; mode = 'close'; closeClick = null; closeHover = null;
  hint(T.M1_WALL_Q); closeUI.dataset.fb = 'side';
  const [px, py] = toStage(new V3(1.15, 1.15, -5.95));
  const row = el('div', 'chiprow'); row.style.left = px + 'px'; row.style.top = py + 'px'; closeUI.append(row);
  const chips = {};
  for (const id of WALL_OPTS) {
    const b = el('button', 'chip', T[id]); b.disabled = true; chips[id] = b; row.append(b);
    b.onclick = () => {
      if (WALL.locked) return; const i = WALL.sel.indexOf(id);
      if (i >= 0) WALL.sel.splice(i, 1); else if (WALL.sel.length < 2) WALL.sel.push(id); else return;
      for (const k in chips) chips[k].classList.toggle('sel', WALL.sel.includes(k));
      actions([{ label: T.UI_CHECK, disabled: WALL.sel.length < 2, onClick: check }]);
    };
  }
  gsap.fromTo(row.children, { opacity: 0, y: 14 }, { opacity: 1, y: 0, stagger: 0.06, duration: 0.4, ease: 'power2.out', clearProps: 'opacity,transform' });
  actions([{ label: T.UI_CHECK, disabled: true }]);
  if (SHOW_REVIEW_NOTES) note('TO BE CONFIRMED BY THE DEPARTMENT: feedback texts for "inflexible", "expensive" and "only Germany".');
  async function check() {
    const wrong = WALL.sel.filter((id) => !WALL_OK.includes(id));
    if (!wrong.length) {
      WALL.locked = true; actions([]);
      for (const id of WALL_OPTS) { chips[id].disabled = true; chips[id].classList.toggle('ok', WALL_OK.includes(id)); chips[id].classList.remove('sel'); }
      feedback(T.UI_CORRECT, [T.M1_WALL_FB_OK], 'ok');
      const r = { k: 0 }; gsap.to(r, { k: 1, duration: 2.4, delay: 0.6, ease: 'power1.inOut', onUpdate: () => drawPlaque(r.k) });
      hint(T.M1_WALL_POS_H);
      note(null);
      await new Promise((res) => setTimeout(res, 900));
      gsap.to(row, { opacity: 0, duration: 0.4 }); feedback(null);
      await narrate('M1_WALL_02');
      actions([{ label: T.UI_CONTINUE, onClick: wallSigns }]);
      return;
    }
    feedback(T.UI_NOT_QUITE, wrong.map((id) => T[id + '_FB']), 'bad');
    for (const id of wrong) { chips[id].classList.add('bad', 'shake'); }
    actions([{ label: T.UI_CHECK, disabled: true }]);
    setTimeout(() => {
      for (const id of wrong) { chips[id].classList.remove('bad', 'shake', 'sel'); }
      WALL.sel = WALL.sel.filter((id) => !wrong.includes(id));
      actions([{ label: T.UI_CHECK, disabled: true }]);
    }, 1500);
  }
  await narrate('M1_WALL_01');
  WALL.locked = false; for (const id of WALL_OPTS) chips[id].disabled = false;
  hint(T.M1_WALL_Q, T.M1_WALL_Q_HINT);
}
async function wallReview(fly) {
  await fly; mode = 'close'; closeClick = null; closeHover = null;
  drawPlaque(1); if (ROOMS_BG.noteTarget?.()?.id === '1.1') { wallNeon(true); return; } hint(T.M1_WALL_POS_H); // the note about the claim leads straight to the neon sign
  actions([{ label: T.UI_CONTINUE, onClick: () => wallNeon(true) }]);
  narrate('M1_WALL_02');
}
function signHit() { const h = ray.intersectObjects(signPivots, true); if (!h.length) return null; let o = h[0].object; while (o && !signPivots.includes(o)) o = o.parent; return o ? signPivots.indexOf(o) : null; }
function swing(pv) { gsap.killTweensOf(pv.rotation); gsap.timeline().to(pv.rotation, { z: 0.09, duration: 0.18, ease: 'sine.out' }).to(pv.rotation, { z: -0.065, duration: 0.32, ease: 'sine.inOut' })
  .to(pv.rotation, { z: 0.04, duration: 0.3, ease: 'sine.inOut' }).to(pv.rotation, { z: -0.018, duration: 0.28, ease: 'sine.inOut' }).to(pv.rotation, { z: 0, duration: 0.3, ease: 'sine.out' }); }
async function wallSigns() {
  actions([]); note(null); hint(null); clearCloseUI();
  await flyTo(WALL_VIEWS.signs, 1.3);
  hint(T.M1_WALL_Q2, T.M1_WALL_Q2_HINT); WALL.signLocked = true;
  let hov = null;
  closeHover = () => { const i = WALL.signLocked ? null : signHit(); if (i !== hov) { hov = i; signPivots.forEach((pv, k) => gsap.to(pv.position, { z: -5.97 + (k === i ? 0.014 : 0), duration: 0.25, ease: 'power2.out' })); } return i !== null; };
  closeClick = async () => {
    const i = signHit(); if (i === null || WALL.signLocked) return;
    const id = ['M1_WALL_S1', 'M1_WALL_S2', 'M1_WALL_S3'][i];
    if (id !== 'M1_WALL_S3') { swing(signPivots[i]); feedback(T.UI_NOT_QUITE, [T[id + '_FB']], 'bad'); return; }
    WALL.signLocked = true; inviteOn = false; closeHover = null; closeClick = null; renderer.domElement.style.cursor = 'default'; signPivots.forEach((pv) => gsap.to(pv.position, { z: -5.97, duration: 0.25 }));
    gsap.timeline().to(signPivots[i].scale, { x: 1.06, y: 1.06, duration: 0.22, ease: 'power2.out' }).to(signPivots[i].scale, { x: 1, y: 1, duration: 0.5, ease: 'elastic.out(1, 0.5)' });
    feedback(T.UI_CORRECT, [T.M1_WALL_FB2_OK], 'ok');
    await new Promise((res) => setTimeout(res, 1600));
    wallNeon();
  };
  await narrate('M1_WALL_03'); WALL.signLocked = false; inviteOn = true;
}
async function wallNeon(review = false) {
  stopNarration(); feedback(null); actions([]); hint(null);
  await flyTo(WALL_VIEWS.neon, 1.3);
  hint(T.M1_WALL_S3, review ? T.M1_WALL_TIP : '');
  if (review) actions([{ label: T.UI_BACK, onClick: () => { stopNarration(); leaveObject('wall'); } }]);
  const p = narrate('M1_WALL_04'); const a = cur && cur.a; let shown = -1;
  const iv = setInterval(() => { // endings follow the narration
    const t = a ? a.currentTime : 0; let k = -1; NEON_CUES.forEach((c, i) => { if (t >= c) k = i; });
    if (k !== shown && k >= 0) { shown = k; drawNeonEnding(NEON_ENDINGS[k]); neonState.end = 1; neonState.endFlick = tGlow; }
  }, 50);
  await p; clearInterval(iv);
  if (shown < NEON_ENDINGS.length - 1) { drawNeonEnding(NEON_ENDINGS[NEON_ENDINGS.length - 1]); neonState.end = 1; neonState.endFlick = tGlow; }
  if (review) return;
  hint(T.M1_WALL_TIP);
  await narrate('M1_WALL_05');
  actions([{ label: T.UI_BACK, onClick: () => { note(null); done.add('wall'); leaveObject('wall'); } }]);
}

// ======================================================================
// Typewriter: knowledge check, words are typed into the gaps
// ======================================================================
const GAP_OK = ['M1_CASE_W1', 'M1_CASE_W2', 'M1_CASE_W3', 'M1_CASE_W4', 'M1_CASE_W5'];
const TWX = { slots: [null, null, null, null, null], tries: 0, sel: null, locked: true, solved: false };
const blankPaper = canvasTex(64, 64, (g) => { g.fillStyle = '#fbf8f0'; g.fillRect(0, 0, 64, 64); });
let paperFilled = false; const paperBlank = paperTex.userData.crisp.redraw;
paperTex.userData.crisp.redraw = () => (paperFilled ? drawPaperFilled() : paperBlank());
function drawPaperFilled() { // the room view shows the finished brand text afterwards
  paperFilled = true; const g = paperTex.image.getContext('2d'), w = paperTex.image.width, h = paperTex.image.height;
  g.fillStyle = '#fbf8f0'; g.fillRect(0, 0, w, h); g.fillStyle = '#2b2a28'; g.font = '400 31px "Courier New", Courier, monospace';
  wrap(g, T.M1_CASE_TEXT.replace(/\[(\d)\]/g, (m, d) => T[GAP_OK[+d - 1]]), 70, 120, w - 140, 50); paperTex.needsUpdate = true;
}
async function typewriterEnter(fly, review = false) {
  const paper = named.TW_paper; paper.material.map = blankPaper; paper.material.needsUpdate = true; closeUI.dataset.fb = 'side';
  const restorePaper = () => { paper.material.map = paperTex; paper.material.needsUpdate = true; };
  await fly; mode = 'close'; closeClick = null; closeHover = null;
  const f = paperFrame();
  const tl = toStage(f.c.clone().addScaledVector(f.right, -f.w / 2).addScaledVector(f.up, f.h / 2));
  const br = toStage(f.c.clone().addScaledVector(f.right, f.w / 2).addScaledVector(f.up, -f.h / 2));
  const W = br[0] - tl[0], H = br[1] - tl[1];
  const sheet = el('div', 'sheet'); Object.assign(sheet.style, { left: tl[0] + 'px', top: tl[1] + 'px', width: W + 'px', height: H + 'px', padding: `${H * 0.05}px ${W * 0.07}px`, fontSize: (W * 0.036) + 'px' });
  const gaps = [], txt = el('div', 'txt'); sheet.append(txt);
  T.M1_CASE_TEXT.split(/\[(\d)\]/).forEach((part, i) => {
    if (i % 2 === 0) txt.append(document.createTextNode(part));
    else { const g = el('span', 'gap', ' '); g.dataset.i = String(+part - 1); gaps[+part - 1] = g; txt.append(g); }
  });
  closeUI.append(sheet); gsap.fromTo(sheet, { opacity: 0 }, { opacity: 1, duration: 0.5, clearProps: 'opacity' });
  if (review) { // revisit: the finished text, nothing to do
    gaps.forEach((g, i) => { g.textContent = T[GAP_OK[i]]; g.classList.add('filled', 'ok'); });
    hint(T.M1_CASE_REVIEW_H);
    actions([{ label: T.UI_BACK, onClick: () => { restorePaper(); leaveObject('typewriter'); } }]);
    return;
  }
  // the words are printed at the bottom of the same sheet, like a worksheet
  const bank = el('div', 'bank'); Object.assign(bank.style, { left: (W * 0.07) + 'px', right: (W * 0.07) + 'px', bottom: (H * 0.09) + 'px' }); sheet.append(bank); // the lowest part of the sheet hides behind the platen
  const chips = {};
  for (const id of WORDS) { const b = el('button', 'word', T[id]); b.dataset.id = id; b.disabled = true; chips[id] = b; bank.append(b); }
  gsap.fromTo(bank.children, { opacity: 0, y: 8 }, { opacity: 1, y: 0, stagger: 0.04, duration: 0.35, ease: 'power2.out', clearProps: 'opacity,transform' });
  const carriage = named.TW_carriage, cx0 = carriage.position.x;
  const refreshCheck = () => actions(TWX.solved ? [] : [{ label: T.M1_CASE_BTN, disabled: TWX.locked || TWX.slots.some((v) => !v), onClick: check }, ...(TWX.tries >= 2 ? [{ label: T.UI_SOLUTION, ghost: true, disabled: TWX.locked, onClick: solve }] : [])]);
  function typeInto(i, id, fast) {
    const g = gaps[i], word = T[id]; g.classList.add('filled'); g.textContent = ''; let k = 0;
    return new Promise((res) => { const step = () => {
      if (k < word.length) { g.textContent += word[k++]; if (!fast || k % 2) keyClick(); carriage.position.x = Math.max(cx0 - 0.03, carriage.position.x - 0.0016); setTimeout(step, fast ? 28 : 55 + Math.random() * 40); }
      else { gsap.to(carriage.position, { x: cx0, duration: 0.35, ease: 'power2.inOut' }); res(); } }; step(); });
  }
  function giveBack(i) { const id = TWX.slots[i]; if (!id) return; TWX.slots[i] = null; chips[id].classList.remove('used'); gaps[i].textContent = ' '; gaps[i].classList.remove('filled', 'ok', 'bad'); }
  async function place(id, i) {
    if (TWX.locked || TWX.solved) return;
    if (TWX.slots[i]) giveBack(i);
    const prev = TWX.slots.indexOf(id); if (prev >= 0) giveBack(prev);
    TWX.slots[i] = id; chips[id].classList.add('used'); chips[id].classList.remove('sel'); TWX.sel = null;
    refreshCheck(); await typeInto(i, id); refreshCheck();
  }
  gaps.forEach((g, i) => { g.onclick = () => { if (TWX.locked || TWX.solved) return; if (TWX.sel) place(TWX.sel, i); else if (TWX.slots[i]) { giveBack(i); refreshCheck(); } }; });
  // drag a word, or tap it and then a gap
  for (const id of WORDS) {
    const b = chips[id];
    b.onpointerdown = (e) => {
      if (TWX.locked || TWX.solved) return; e.preventDefault();
      const sx = (x) => ptStage(x, 0)[0], sy = (y) => ptStage(0, y)[1];
      const x0 = e.clientX, y0 = e.clientY; let ghost = null, over = null;
      const move = (ev) => {
        if (!ghost && Math.hypot(ev.clientX - x0, ev.clientY - y0) > 6) { ghost = b.cloneNode(true); ghost.style.fontSize = getComputedStyle(b).fontSize; ghost.style.background = '#fbf8f0'; ghost.classList.add('dragghost'); ghost.classList.remove('sel'); closeUI.append(ghost); b.style.opacity = '0.35'; }
        if (!ghost) return; ghost.style.left = sx(ev.clientX) + 'px'; ghost.style.top = sy(ev.clientY) + 'px';
        ghost.style.display = 'none'; const t = document.elementFromPoint(ev.clientX, ev.clientY); ghost.style.display = '';
        const g = t && t.closest ? t.closest('.gap') : null; if (over && over !== g) over.classList.remove('over'); over = g; if (g) g.classList.add('over');
      };
      const up = () => {
        removeEventListener('pointermove', move); removeEventListener('pointerup', up); b.style.opacity = '';
        if (ghost) { ghost.remove(); if (over) { over.classList.remove('over'); place(id, +over.dataset.i); } }
        else { TWX.sel = TWX.sel === id ? null : id; for (const k in chips) chips[k].classList.toggle('sel', TWX.sel === k); }
      };
      addEventListener('pointermove', move); addEventListener('pointerup', up);
    };
  }
  async function success(solutionShown) {
    TWX.solved = true; TWX.locked = true; actions([]); gaps.forEach((g) => { g.classList.remove('bad'); g.classList.add('ok'); });
    for (const k in chips) chips[k].disabled = true; bell();
    feedback(solutionShown ? T.UI_SOLUTION_SHOWN : T.UI_CORRECT, [solutionShown ? T.M1_CASE_FB_SOL : T.M1_CASE_FB_OK], 'ok'); gsap.to(bank, { opacity: 0, duration: 0.5 });
    drawPaperFilled();
    await new Promise((res) => setTimeout(res, 1200));
    actions([{ label: T.UI_BACK, onClick: () => { feedback(null); note(null); restorePaper(); done.add('typewriter'); leaveObject('typewriter'); } }]);
  }
  async function check() {
    const wrong = TWX.slots.map((id, i) => (id === GAP_OK[i] ? -1 : i)).filter((i) => i >= 0);
    if (!wrong.length) return success(false);
    TWX.tries++; TWX.locked = true; refreshCheck();
    wrong.forEach((i) => gaps[i].classList.add('bad'));
    const lines = [...new Set(wrong.map((i) => T[TWX.slots[i] + '_FB']).filter(Boolean))];
    feedback(T.M1_CASE_FB_RETRY, lines, 'bad');
    await new Promise((res) => setTimeout(res, 1800));
    wrong.forEach((i) => giveBack(i)); TWX.locked = false;
    refreshCheck();
  }
  async function solve() {
    TWX.locked = true; actions([]); feedback(null);
    for (let i = 0; i < 5; i++) { if (TWX.slots[i] !== GAP_OK[i]) { giveBack(i); const id = GAP_OK[i]; const j = TWX.slots.indexOf(id); if (j >= 0) giveBack(j); TWX.slots[i] = id; chips[id].classList.add('used'); await typeInto(i, id, true); } }
    success(true);
  }
  hint(T.M1_CASE_Q, T.UI_DRAG_HINT); refreshCheck();
  await narrate('M1_CASE_01');
  TWX.locked = false; for (const k in chips) chips[k].disabled = false; refreshCheck();
}

// ======================================================================
// End of the room: your poll answer next to what makes Satino strong, then the door opens
// ======================================================================

const doorLight = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 2.3), new THREE.MeshBasicMaterial({ toneMapped: false, map: canvasTex(256, 512, (g) => {
  const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, '#fff3f8'); gr.addColorStop(1, '#ffd7eb'); g.fillStyle = gr; g.fillRect(0, 0, 256, 512);
  const r = g.createRadialGradient(128, 300, 10, 128, 300, 260); r.addColorStop(0, 'rgba(255,255,255,0.9)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 256, 512); }, true) }));
doorLight.position.set(7.2, 1.12, -6.2); scene.add(doorLight);
async function toNextRoom() {
  mode = 'busy'; updateRing(); keys.clear(); hint(null);
  await walkTo(new V3(R.x + 7.2, 0, -5.45)); await turnTo(Math.PI);
  await new Promise((res) => setTimeout(res, 300));
  $('betaend').textContent = T.BETA_END_T; $('betaend').classList.remove('hidden');
}
async function moduleEnd() {
  mode = 'busy'; hint(null); keys.clear();
  const card = el('div'); card.id = 'endcard';
  const [title, rest] = T.M1_END_T2.split(': ');
  const you = el('div', 'you'); you.append(el('h3', null, T.M1_END_T1)); const ul1 = el('ul'); for (const id of BK.sel) ul1.append(el('li', null, T[id]));
  if (REVIEW_MODE && !BK.sel.length) { const li = el('li', null, '(Review: no answer chosen in the book yet)'); li.style.opacity = '0.55'; ul1.append(li); }
  you.append(ul1);
  const sat = el('div'); sat.append(el('h3', null, title)); const ul2 = el('ul'); for (const t of rest.split(' · ')) ul2.append(el('li', null, t.charAt(0).toUpperCase() + t.slice(1))); sat.append(ul2);
  card.append(you, sat); closeUI.append(card);
  gsap.fromTo(card, { opacity: 0, scale: 0.96, xPercent: -50, yPercent: -50 }, { opacity: 1, scale: 1, xPercent: -50, yPercent: -50, duration: 0.5, ease: 'power2.out' });
  gsap.fromTo(ul2.children, { opacity: 0, x: 16 }, { opacity: 1, x: 0, stagger: 0.9, delay: 4.5, duration: 0.5, clearProps: 'opacity,transform' });
  await narrate('M1_END_01');
  actions([{ label: T.UI_CONTINUE, onClick: async () => {
    actions([]); await new Promise((res) => gsap.to(card, { opacity: 0, duration: 0.4, onComplete: res })); card.remove();
    gsap.to(named.DOR_leaf.rotation, { y: -1.35, duration: 1.8, ease: 'power2.inOut' }); R.doorOpen = true;
    mode = 'room'; updateRing(); hint(T.M1_END_02);
    await narrate('M1_END_02');
  } }]);
}
// ======================================================================
// Lobby (Module 0): the second baked room, left of the archive in the Satino house
// ======================================================================
const LX = -8.4; // origin of the lobby in the house; the archive sits at x = 0
const deg = THREE.MathUtils.radToDeg;
const LAYERS = { archive: [], lobby: [], house: [] };
{ // everything built so far belongs to the archive (lights, shadow catcher and the two characters excepted)
  const keep = [catcher, key.target, bookSpot.target, CH.woman.root, CH.man.root];
  LAYERS.archive = scene.children.filter((o) => !o.isLight && !keep.includes(o));
}
const NL = {}; // lobby nodes by name (names repeat between the rooms)
const PLAN = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => { const [name, rest = ''] = T['M0_PLAN_R' + i].split(' – '); return { name, rest }; });
const boardTex = canvasTex(1024, 1484, () => {});
let BOARD_LIT = -1;
function drawBoard(lit = -1) { // plan of the house; rows up to `lit` light up while the narrator walks through it, the lobby is the current room
  BOARD_LIT = lit; const g = boardTex.image.getContext('2d'), w = 1024;
  g.fillStyle = '#fbfaf7'; g.fillRect(0, 0, w, 1484); g.fillStyle = PINK; g.fillRect(0, 0, w, 14);
  const [rooms, mins = ''] = T.M0_PLAN_T_TOTAL.split(' · ');
  g.fillStyle = '#5f5f5e'; g.font = '300 34px "Restart Hard"'; g.fillText(T.M0_PLAN_TITLE.toUpperCase(), 70, 110);
  g.fillStyle = '#1d1d1b'; g.font = '700 62px "Restart Hard"'; g.fillText(rooms, 70, 190);
  g.fillStyle = '#5f5f5e'; g.font = '300 34px "Restart Hard"'; g.fillText(mins, 70, 240);
  PLAN.forEach(({ name, rest }, i) => {
    const y = 330 + i * 132, now = i === 0, on = i <= lit;
    g.fillStyle = now ? PINK : on ? '#fbd9ea' : '#f3eee8'; g.beginPath(); g.roundRect(70, y, w - 140, 108, 18); g.fill();
    g.fillStyle = now ? '#ffffff' : PINK; g.font = '700 44px "Restart Hard"'; g.fillText(String(i), 104, y + 70);
    g.fillStyle = now ? '#ffffff' : '#1d1d1b'; g.font = '700 36px "Restart Hard"'; g.fillText(name, 170, y + 50);
    g.fillStyle = now ? '#ffd7eb' : '#5f5f5e'; g.font = '300 28px "Restart Hard"'; g.fillText(rest, 170, y + 88);
  });
  boardTex.needsUpdate = true;
}
boardTex.userData.crisp.redraw = () => drawBoard(BOARD_LIT);
drawBoard();
const lobbySignTex = canvasTex(768, 256, (g, w, h) => {
  g.fillStyle = '#f8f7f3'; g.fillRect(0, 0, w, h); g.fillStyle = PINK; g.fillRect(0, 0, 18, h);
  g.fillStyle = '#5f5f5e'; g.font = '300 52px "Restart Hard"'; g.fillText(T.UI_ROOM.replace('{n}', '1'), 70, 100);
  g.fillStyle = '#1d1d1b'; g.font = '700 70px "Restart Hard"'; g.fillText(PLAN[1].name, 70, 190);
});
const tabletTex = canvasTex(512, 352, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#f24996'); gr.addColorStop(1, PINK); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.fillStyle = '#ffffff'; g.font = '700 64px "Restart Hard"'; g.textAlign = 'center'; g.fillText(T.M0_TABLET_T1, w / 2, h / 2 + 10);
  g.font = '300 30px "Restart Hard"'; g.fillText(T.M0_TABLET_T2, w / 2, h / 2 + 60);
});
lobbyGltf.scene.position.x = LX;
lobbyGltf.scene.traverse((o) => {
  NL[o.name] = o; if (!o.isMesh) return;
  const m = o.material, n = o.name;
  if (n === 'SCR_display') { o.material = new THREE.MeshBasicMaterial({ map: posterTex, toneMapped: false }); return; }
  if (n === 'ENV_window_glass') { o.material = new THREE.MeshBasicMaterial({ color: '#eaf4f8', transparent: true, opacity: 0.14, depthWrite: false }); o.renderOrder = 2; return; }
  if (n.startsWith('DET_sconce_shade')) { o.material = new THREE.MeshBasicMaterial({ color: '#fff3df', toneMapped: false }); return; }
  if (n === 'DET_tablet_display') { o.material = new THREE.MeshBasicMaterial({ map: tabletTex, toneMapped: false }); return; }
  if (n === 'DET_brochure_stand') { o.material = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.16, depthWrite: false }); return; }
  if (n.startsWith('PLT_')) { // the big plants are lit live (too many leaves for the lightmap); their shadows are in the bake
    o.material = m.clone(); o.material.color.multiply(COOL); o.material.envMap = env; o.material.envMapIntensity = 0.3;
    const lf = m.name.startsWith('M_leaf_paddle') ? 'leaf_paddle' : m.name.startsWith('M_leaflet') ? 'leaf_narrow' : null;
    if (lf) { o.material.map = TX[lf + '_albedo']; o.material.normalMap = TX[lf + '_normal']; o.material.normalScale = new THREE.Vector2(0.8, 0.8); o.material.side = THREE.DoubleSide; }
    if (m.name === 'M_planter_stone') { o.material.map = TX.concrete_albedo; o.material.normalMap = TX.concrete_normal; o.material.roughnessMap = TX.concrete_rough; o.material.roughness = 1; o.material.color.set(1, 1, 1).multiply(COOL); }
    return;
  }
  if (!o.geometry.attributes.uv1) return;
  let map = null, white = false;
  if (n === 'BRD_panel') { map = boardTex; white = true; }
  if (n === 'DOR_sign') { map = lobbySignTex; white = true; }
  if (map) { map.flipY = false; map.needsUpdate = true; }
  o.material = bakedMat(m, lobbyLm, map, white); bakedMats.push(o.material);
});
scene.add(lobbyGltf.scene);
lobbyGltf.scene.updateMatrixWorld(true);
const outsideL = new THREE.Mesh(new THREE.PlaneGeometry(3.3, 1.9), new THREE.MeshBasicMaterial({ map: outsideTex }));
outsideL.position.set(LX - 0.17, 1.7, -2.9); outsideL.rotation.y = Math.PI / 2; scene.add(outsideL);
const doorLightL = doorLight.clone(); doorLightL.position.x += LX; scene.add(doorLightL);
// room reflection probe for the lobby: one cube capture of the baked room (no people), box-projected in the shader
ENV_BOX.min.set(LX, 0, -6); ENV_BOX.max.set(LX + 8, 3, 0); ENV_BOX.pos.set(LX + 4, 1.3, -3);
const roomEnvL = (() => {
  const tmp = new THREE.Scene(); tmp.background = new THREE.Color().setRGB(0.33, 0.31, 0.29);
  tmp.add(new THREE.HemisphereLight('#fff3e6', '#cbbfae', 0.95));
  // the dollhouse is open at the front, right and top; a real room would show wall and ceiling there, not the bright page
  const vw = (w, h, pos, ry, rx, c) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(...c), side: THREE.DoubleSide })); p.position.set(...pos); p.rotation.set(rx, ry, 0); tmp.add(p); };
  vw(8.4, 3.2, [LX + 4, 1.5, 0.05], 0, 0, [0.36, 0.34, 0.31]);
  vw(6.4, 3.2, [LX + 8.05, 1.5, -3], -Math.PI / 2, 0, [0.37, 0.35, 0.32]);
  vw(8.4, 6.4, [LX + 4, 3.02, -3], 0, Math.PI / 2, [0.30, 0.29, 0.27]);
  const par = lobbyGltf.scene.parent; tmp.add(lobbyGltf.scene, outsideL);
  const rt = new THREE.WebGLCubeRenderTarget(256, { type: THREE.HalfFloatType });
  const cc = new THREE.CubeCamera(0.05, 40, rt); cc.position.copy(ENV_BOX.pos);
  cc.update(renderer, tmp);
  par.add(lobbyGltf.scene); scene.add(outsideL);
  const pm = new THREE.PMREMGenerator(renderer); const tex = pm.fromCubemap(rt.texture).texture; pm.dispose(); rt.dispose();
  return tex;
})();
for (const mt of bakedMats) { mt.envMap = roomEnvL; mt.envMapIntensity = mt.userData.env; mt.needsUpdate = true; }
const lobbyMeshes = (prefixes) => objMeshesIn(lobbyGltf.scene, prefixes);
const boxOf = (o) => new THREE.Box3().setFromObject(o);
function wallFrame(mesh) { const b = boxOf(mesh); return { c: b.getCenter(new V3()), w: b.max.x - b.min.x, h: b.max.y - b.min.y, z: b.max.z }; }
const NAV_LOBBY = { rects: ['OBJ_bench', 'OBJ_reception', 'OBJ_postcards', 'OBJ_mailbox', 'PLT_corner', 'PLT_front', 'DET_products', 'OBJ_screen']
  .filter((n) => NL[n]).map((n) => { const b = boxOf(NL[n]); return [b.min.x - LX, b.max.x - LX, -b.max.z, -b.min.z]; }), circles: [] };

// close-up views of the lobby objects
const FRONT = new V3(0, 0, 1);
function screenView() { const f = wallFrame(NL.SCR_display), vh = f.w * 1.3 * 9 / 16; return { target: new V3(f.c.x, f.c.y + vh * 0.05, f.z), dir: FRONT, up: UP, dist: 24, fov: deg(2 * Math.atan(vh / 2 / 24)) }; }
function boardView() { const f = wallFrame(NL.BRD_panel), vh = f.h * 1.32, vw = vh * 16 / 9; return { target: new V3(f.c.x + vw * 0.17, f.c.y, f.z), dir: FRONT, up: UP, dist: 24, fov: deg(2 * Math.atan(vh / 2 / 24)) }; }
const PC_DIR = new V3(-0.32, 0.3, 1).normalize();
function postcardsView() { const a = boxOf(NL.OBJ_postcards).getCenter(new V3()), b = boxOf(NL.OBJ_mailbox).getCenter(new V3()); return { target: new V3((a.x + b.x) / 2 - 0.55, 1.0, (a.z + b.z) / 2), dir: PC_DIR, up: UP, dist: 24, fov: 8.5 }; }
const scr = wallFrame(NL.SCR_display), brd = wallFrame(NL.BRD_panel), pcs = boxOf(NL.OBJ_postcards).getCenter(new V3());
Object.assign(OBJ, {
  screen: { spot: new V3(scr.c.x, 0, -4.45), yaw: Math.PI, meshes: lobbyMeshes(['SCR_']), glow: lobbyMeshes(['SCR_bezel']), view: screenView, enter: screenEnter, review: (fly) => screenEnter(fly, true), hide: () => charMeshes() },
  board: { spot: new V3(brd.c.x - 0.1, 0, -4.7), yaw: Math.PI, meshes: lobbyMeshes(['BRD_']), glow: lobbyMeshes(['BRD_']), view: boardView, enter: boardEnter, review: (fly) => boardEnter(fly, true), hide: () => charMeshes() },
  postcards: { spot: new V3(pcs.x - 0.62, 0, pcs.z + 0.62), yaw: Math.atan2(0.62, -0.62), meshes: lobbyMeshes(['PCS_', 'MBX_']), glow: lobbyMeshes(['PCS_']), view: postcardsView, enter: postcardsEnter, review: (fly) => postcardsEnter(fly, true), hide: () => charMeshes() },
});
addGlowable(['screen', 'board', 'postcards']);
makeHalos(['screen', 'board', 'postcards']);
LAYERS.lobby = scene.children.filter((o) => !o.isLight && !LAYERS.archive.includes(o) && ![catcher, key.target, bookSpot.target, CH.woman.root, CH.man.root].includes(o));

// ======================================================================
// Rooms: the player is always in one of them; the other one is hidden (it would block the view)
// ======================================================================
const ROOMS = {
  lobby: { key: 'lobby', n: 0, x: LX, nav: NAV_LOBBY, order: ['screen', 'board', 'postcards'], done: new Set(), doorOpen: false, endStarted: false, unlocked: true, introPlayed: false,
    view: fitRoomView(LX), doors: lobbyMeshes(['DOR_']), doorLight: doorLightL, start: [LX + 4.4, -1.6, 0.35], intro: 'M0_ROOM_01',
    allDone: () => hint(T.UI_DOOR_OPEN), exit: () => goToArchive() },
  archive: { key: 'archive', n: 1, x: 0, nav: NAV_ARCHIVE, order: ['book', 'wall', 'typewriter'], done, doorOpen: false, endStarted: false, unlocked: false, introPlayed: false,
    view: VIEW_ROOM, doors: doorMeshes, doorLight, start: [3.7, -1.5, 0.6], intro: 'M1_ROOM_01',
    allDone: () => moduleEnd(), exit: () => toNextRoom() },
};
const doorTargets = () => (R.doorOpen ? [...R.doors, R.doorLight] : R.doors);
function placeLights(x, y = 0) { key.position.set(x - 3.5, 9 + y, -1.5); key.target.position.set(x + 4, y, -3); key.target.updateMatrixWorld(); catcher.position.x = x + 4; catcher.position.y = 0.004 + y; floorPlane.constant = -y; } // y: floor height (rooms upstairs)
function setLayers(on) { for (const k in LAYERS) for (const o of LAYERS[k]) o.visible = !!on[k]; HOUSE.visible = !!on.house; }
function enterRoom(k) {
  R = ROOMS[k]; ORDER = R.order; done = R.done; doorMeshes = R.doors; buildNav(R); placeLights(R.x, R.y || 0);
  for (const h in halos) { halos[h].on = false; for (const s of halos[h].shells) s.visible = false; }
  updateProgress();
}
function jumpToView(v) { view.target.copy(v.target); view.dir.copy(v.dir); view.up.copy(v.up || UP); view.fov = v.fov; view.dist = v.dist || 24; applyView(); }
function setRoomLight(root, k) { root.traverse((o) => { if (o.isMesh && o.material && o.material.lightMap) { o.material.lightMapIntensity = Math.PI * LM_K * k; if (o.material.userData.env !== undefined) o.material.envMapIntensity = o.material.userData.env * k; } }); }

// ======================================================================
// The Satino house: eight rooms like a cut-open doll's house (lobby and archive are the real rooms)
// ======================================================================
const HOUSE = new THREE.Group(); scene.add(HOUSE); HOUSE.visible = false;
const FLOOR_H = 3.35;
const SLOTS = [[LX, 0], [0, 0], [8.4, 0], [16.8, 0], [16.8, FLOOR_H], [8.4, FLOOR_H], [0, FLOOR_H], [LX, FLOOR_H]]; // ground floor left to right, then upstairs back, the roof terrace on the lobby wing
const HM = {
  wall: new THREE.MeshStandardMaterial({ color: '#fbf8f4', roughness: 0.92 }),
  inner: new THREE.MeshStandardMaterial({ color: '#f4efe9', roughness: 0.92 }),
  slab: new THREE.MeshStandardMaterial({ color: '#ebe4dc', roughness: 0.9 }),
  deck: new THREE.MeshStandardMaterial({ color: '#c8a57c', roughness: 0.8 }),
  rail: new THREE.MeshStandardMaterial({ color: '#3a3a3a', roughness: 0.5, metalness: 0.4 }),
  glass: new THREE.MeshStandardMaterial({ color: '#dfeef3', roughness: 0.1, transparent: true, opacity: 0.25 }),
  pink: new THREE.MeshStandardMaterial({ color: PINK, roughness: 0.7 }),
  plant: new THREE.MeshStandardMaterial({ color: '#6f9a63', roughness: 0.9 }),
};
function hbox(w, h, d, mat, x, y, z) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); HOUSE.add(m); return m; }
hbox(0.22, 3.0, 6.2, HM.wall, 8.4 - 0.29, 1.5, -3.05); // between archive and customer world
hbox(0.22, 3.0, 6.2, HM.wall, 16.8 - 0.29, 1.5, -3.05); // between customer world and hall of strategy
for (let i = 4; i <= 6; i++) { // floors of the upper storey (the rooms bring their own walls)
  const [x, y] = SLOTS[i];
  hbox(8.4, 0.35, 6.2, HM.slab, x + 4, y - 0.175, -3.05);
  if (i === 6) hbox(0.22, 3.0, 6.2, HM.wall, x - 0.29, y + 1.5, -3.05); // outer wall towards the terrace
}
hbox(0.22, 3.0, 6.2, HM.wall, -0.29, 1.5, -3.05); // between lobby and archive
hbox(0.4, 2 * FLOOR_H, 6.2, HM.wall, 25.4, FLOOR_H, -3.05); // outer wall on the right
hbox(25.8 + 0.4, 0.3, 6.4, HM.slab, 25.4 / 2 - 0.2, 2 * FLOOR_H - 0.2, -3.1); // roof over the upper floor
hbox(25.4 - LX + 0.6, 0.32, 6.6, HM.slab, (LX + 25.4) / 2, -0.28, -3.0); // base plate
{ // roof terrace on the lobby wing: deck, glass railing, a pink parasol and two planters
  const [x, y] = SLOTS[7];
  hbox(8.4, 0.24, 6.2, HM.slab, x + 4, y - 0.225, -3.05); // the terrace itself is room 7
}
const houseMeshes = []; HOUSE.traverse((o) => { if (o.isMesh) houseMeshes.push(o); });
function houseView() { const vw = (25.6 - LX) * 1.1, vh = vw * 9 / 16; return { target: new V3((LX + 25.6) / 2, 3.4, -3), dir: new V3(0.14, 0.24, 1).normalize(), up: UP, dist: 70, fov: deg(2 * Math.atan(vh / 2 / 70)) }; }

// labels over the rooms (crisp HTML) and the path from one room to the next
const houseUI = document.createElement('div'); houseUI.id = 'houseui'; stage.insertBefore(houseUI, $('hud'));
const LOCK_SM = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
const CHECK_SM = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
const labelAnchor = (i) => { const [x, y] = SLOTS[i]; return toStage(new V3(x + 4, y + 3.25, -0.4)); };
const SLOT_ROOM = ['lobby', 'archive']; // house slot -> playable room (the others follow later)
const roomDone = (rm) => rm.order.every((k) => rm.done.has(k));
function houseStates(nextKey) { // label state per slot: done / now (you are here) / open / next / locked
  return PLAN.map((p, i) => {
    const rm = ROOMS[SLOT_ROOM[i]];
    if (!rm || !rm.unlocked) return SLOT_ROOM[i] === nextKey ? 'next' : 'locked';
    if (rm === R) return 'now';
    return roomDone(rm) ? 'done' : 'open';
  });
}
function showHouseUI(states, onPick) {
  houseUI.innerHTML = ''; houseUI.classList.remove('hidden');
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('viewBox', '0 0 1920 1080'); houseUI.append(svg);
  const labels = PLAN.map((p, i) => {
    const st = states[i], l = el(onPick ? 'button' : 'div', 'hlabel ' + st);
    l.innerHTML = `<b>${i}</b><span>${p.name}</span><i>${st === 'done' ? CHECK_SM : st === 'locked' ? LOCK_SM : ''}</i>`;
    const [lx, ly] = labelAnchor(i); Object.assign(l.style, { left: lx + 'px', top: ly + 'px' }); houseUI.append(l);
    if (onPick) { l.classList.add('click'); l.onclick = () => onPick(i, st); }
    return l;
  });
  gsap.fromTo(labels, { opacity: 0, y: 10 }, { opacity: 1, y: 0, stagger: 0.05, duration: 0.4, ease: 'power2.out', clearProps: 'transform' });
  return { svg, labels };
}
function drawPath(svg, from, to, dur) { // dashed magenta arc from one label to the next
  const [ax, ay] = labelAnchor(from), [bx, by] = labelAnchor(to), mx = (ax + bx) / 2, my = Math.min(ay, by) - 90;
  const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  p.setAttribute('d', `M${ax} ${ay - 26} Q${mx} ${my} ${bx} ${by - 26}`); p.setAttribute('class', 'hpath'); svg.append(p);
  const len = p.getTotalLength(); p.style.strokeDasharray = `${len}`; p.style.strokeDashoffset = `${len}`;
  return new Promise((res) => gsap.to(p.style, { strokeDashoffset: 0, duration: dur, ease: 'power1.inOut', onComplete: () => { p.style.strokeDasharray = '10 12'; p.classList.add('flow'); res(); } }));
}
function hideHouseUI() { return new Promise((res) => gsap.to(houseUI, { opacity: 0, duration: 0.4, onComplete: () => { houseUI.classList.add('hidden'); houseUI.style.opacity = ''; houseUI.innerHTML = ''; res(); } })); }
const meshesOf = (objs) => { const out = []; for (const o of objs) o.traverse((m) => { if (m.isMesh && !m.material.isShaderMaterial && m.material.opacity !== undefined && m.material.visible !== false) out.push(m); }); return out; };
function setOpacity(meshes, v) { for (const m of meshes) for (const mt of (Array.isArray(m.material) ? m.material : [m.material])) { rememberMat(mt); mt.transparent = true; mt.opacity = v * mt.userData.baseOpacity; mt.needsUpdate = true; } }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const ROOM_MESHES = { lobby: meshesOf([lobbyGltf.scene, outsideL]), archive: meshesOf([roomGltf.scene]) };
const SHELLS = houseMeshes;

// out of the current room: the house appears around it while the camera pulls back
async function houseOut(dur = 2.4) {
  const others = Object.keys(ROOM_MESHES).filter((k) => k !== R.key);
  setRoomLight(roomGltf.scene, ROOMS.archive.unlocked ? 1 : 0.2);
  if (ROOMS.customer) setRoomLight(ROOMS.customer.root, ROOMS.customer.unlocked ? 1 : 0.2);
  for (const k of ['customer', 'strategy', 'showroom', 'story', 'studio', 'terrace']) if (ROOMS[k]) setRoomLight(ROOMS[k].root, ROOMS[k].unlocked ? 1 : 0.2);
  const fadeIn = [...others.flatMap((k) => ROOM_MESHES[k]), ...SHELLS];
  setOpacity(fadeIn, 0); setLayers({ ...Object.fromEntries(Object.keys(LAYERS).map((k) => [k, true])), house: true }); // every built room shows in the doll's house
  fadeMeshes(fadeIn.filter((m) => m.material !== HM.glass), 1, 1.3); gsap.to(HM.glass, { opacity: 0.25, duration: 1.3 });
  await flyTo(houseView(), dur);
}
// into a room: the camera dives in, the rest of the house steps back, the visitor appears where they left the room
async function diveInto(key, dur = 2.3) {
  enterRoom(key); R.unlocked = true;
  const others = [...Object.keys(ROOM_MESHES).filter((k) => k !== key).flatMap((k) => ROOM_MESHES[k]), ...SHELLS];
  const dive = flyTo(R.view, dur);
  fadeMeshes(others, 0, 0.9).then(() => setLayers({ [key]: true }));
  await dive;
  placeChar(player, ...(R.lastPos || R.start)); player.root.visible = true;
  await fadeMeshes(charMeshes(), 1, 0.5);
  mode = 'room'; glowOn = true; updateRing(); $('housebtn').disabled = false;
  R.endSeen = false;
  if (!R.introPlayed) { R.introPlayed = true; await narrate(R.intro); }
  else if (roomDone(R) && R.doorOpen) hint(T.UI_DOOR_OPEN);
}

// from the lobby door to the archive, without a cut: out to the house, along the path, into the next room
async function goToArchive() {
  mode = 'busy'; updateRing(); keys.clear(); hint(null); actions([]); glowOn = false; $('housebtn').disabled = true;
  await walkTo(new V3(LX + 7.2, 0, -5.45)); await turnTo(Math.PI);
  playAnim(player, 'walk', 0.2); gsap.to(player.root.position, { z: -6.2, duration: 1.1, ease: 'none' });
  await fadeMeshes(charMeshes(), 0, 1.0); playAnim(player, 'idle', 0.2);
  ROOMS.lobby.lastPos = [LX + 7.2, -5.2, 0];
  const first = !ROOMS.archive.unlocked;
  await houseOut(2.6);
  const ui = showHouseUI(houseStates('archive'));
  if (first) { // the first time: the path runs to the archive and its light switches on
    await sleep(500);
    await drawPath(ui.svg, 0, 1, 1.3);
    const lk = { k: 0.2 }; gsap.to(lk, { k: 1, duration: 1.0, ease: 'power2.out', onUpdate: () => setRoomLight(roomGltf.scene, lk.k) });
    ROOMS.archive.unlocked = true; ui.labels[1].className = 'hlabel now';
    await sleep(1100);
  } else await sleep(900);
  await hideHouseUI();
  ROOMS.archive.lastPos = null; // through the door: arrive at the room's start
  await diveInto('archive', 2.4);
}

// the house overview: open it from any room, go back to every room that is already open
async function openHouse() {
  if (mode !== 'room' || !player) return;
  mode = 'busy'; await needRooms();
  updateRing(); keys.clear(); walk.path = []; walk.onArrive = null; hint(null); actions([]); glowOn = false; stopNarration(); $('housebtn').disabled = true;
  playAnim(player, 'idle', 0.2); R.lastPos = [player.root.position.x, player.root.position.z, player.yaw];
  await fadeMeshes(charMeshes(), 0, 0.45);
  await houseOut(2.2);
  mode = 'house';
  showHouseUI(houseStates(null), async (i, st) => {
    if (mode !== 'house') return;
    if (st === 'locked') { toast(T.UI_ROOM_LOCKED); return; }
    mode = 'busy'; actions([]); hint(null); await hideHouseUI(); await diveInto(SLOT_ROOM[i]);
  });
  hint(T.UI_HOUSE, T.UI_HOUSE_HINT);
  const back = { label: T.UI_BACK, onClick: async () => { if (mode !== 'house') return; mode = 'busy'; actions([]); hint(null); await hideHouseUI(); await diveInto(R.key); } };
  const again = { label: T.UI_RESTART, ghost: true, onClick: () => { // start again: asks first, then deletes the saved progress
    if (mode !== 'house') return;
    hint(T.UI_RESTART_Q);
    actions([{ label: T.UI_RESTART_NO, ghost: true, onClick: () => { hint(T.UI_HOUSE, T.UI_HOUSE_HINT); actions([back, again]); } },
      { label: T.UI_RESTART_YES, onClick: () => { clearProgress(); location.reload(); } }]);
  } };
  actions([back, again]);
}
$('housebtn').onclick = () => openHouse();
$('housebtn').title = T.UI_HOUSE;

const welcomeTex = canvasTex(2048, 1152, () => {});
const WELCOME = { k: 0 }; // 0..1 panel fades in, then one goal after the other
welcomeTex.userData.crisp.redraw = () => drawWelcome();
function drawWelcome() {
  const g = welcomeTex.image.getContext('2d'), w = 2048, h = 1152, k = WELCOME.k;
  const [lead, list = ''] = T.M0_SCREEN_T2.split(': '), items = list.split(' · ');
  g.globalAlpha = 1; g.fillStyle = '#fbfaf7'; g.fillRect(0, 0, w, h); g.fillStyle = PINK; g.fillRect(0, 0, w, 16);
  g.globalAlpha = Math.min(1, k); g.fillStyle = '#1d1d1b'; g.font = '700 104px "Restart Hard"'; g.fillText(T.M0_SCREEN_T1, 170, 250);
  g.fillStyle = '#5f5f5e'; g.font = '300 46px "Restart Hard"'; g.fillText(lead + ':', 170, 380);
  items.forEach((t, i) => {
    const a = Math.max(0, Math.min(1, k - 1 - i * 0.9)), y = 470 + i * 112;
    g.globalAlpha = Math.min(1, k) * 0.9; g.fillStyle = '#eadfd8'; g.fillRect(170, y - 18, w - 340, 2);
    g.globalAlpha = a; g.fillStyle = PINK; g.beginPath(); g.arc(196, y + 42, 16, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#1d1d1b'; g.font = '300 54px "Restart Hard"'; g.fillText(t, 250 + (1 - a) * 30, y + 60);
  });
  g.globalAlpha = 1; welcomeTex.needsUpdate = true;
}

// ======================================================================
// Lobby object 1: the screen – brand film, then welcome and learning goals on the screen
// ======================================================================
async function screenEnter(fly, review = false) {
  await fly; mode = 'close'; closeClick = null; closeHover = null;
  const display = NL.SCR_display.material;
  const back = () => { stopNarration(); gsap.killTweensOf(WELCOME); display.map = posterTex; display.needsUpdate = true; done.add('screen'); leaveObject('screen'); };
  function welcome() { // welcome and goals drawn onto the 3D screen, so things standing in front of it stay in front
    if (stale() || station !== 'screen') return;
    display.map = welcomeTex; display.needsUpdate = true;
    gsap.killTweensOf(WELCOME); WELCOME.k = 0; drawWelcome();
    gsap.to(WELCOME, { k: 4, duration: 1.9, ease: 'none', onUpdate: drawWelcome });
  }
  function film() { // the film plays on the 3D screen itself (video texture), so it sits exactly in the frame from every angle
    return new Promise((res) => {
      const v = document.createElement('video'); v.src = 'video/satino_brand_video.mp4'; v.playsInline = true; v.preload = 'auto'; v.crossOrigin = 'anonymous';
      const vt = new THREE.VideoTexture(v); vt.colorSpace = THREE.SRGBColorSpace; vt.flipY = false;
      v.addEventListener('playing', () => { display.map = vt; display.needsUpdate = true; }, { once: true });
      let over = false; const end = () => { if (over) return; over = true; curFilm = null; clearTimeout(guard); v.pause(); display.map = posterTex; display.needsUpdate = true; vt.dispose(); v.removeAttribute('src'); v.load(); res(); };
      const guard = setTimeout(() => { if (v.paused || v.readyState < 2) end(); }, 5000); // if the film cannot play, carry on
      v.onended = end; v.onerror = end; curFilm = end;
      v.play().catch(end);
      actions([{ label: T.UI_SKIP_VIDEO, ghost: true, onClick: () => { v.pause(); end(); } }]);
    });
  }
  if (review) { // revisit: welcome and goals, the film can be watched again
    const btns = () => actions([{ label: T.UI_WATCH_AGAIN, ghost: true, onClick: async () => { await film(); welcome(); btns(); } }, { label: T.UI_BACK, onClick: back }]);
    welcome(); hint(T.M0_SCREEN_T1); btns();
    return;
  }
  await film();
  actions([]); welcome(); hint(T.M0_SCREEN_T1);
  await narrate('M0_SCREEN_02');
  actions([{ label: T.UI_BACK, onClick: back }]);
}

// ======================================================================
// Lobby object 2: the information board – the house and the rules
// ======================================================================
async function boardEnter(fly, review = false) {
  await fly; mode = 'close'; closeClick = null; closeHover = null;
  hint(T.M0_PLAN_TITLE, T.M0_PLAN_T_TOTAL);
  const card = el('div', 'rulescard'); card.append(el('h3', null, T.M0_PLAN_RULES_H));
  const ul = el('ul'); for (const t of T.M0_PLAN_RULES.split(' · ')) ul.append(el('li', null, t)); card.append(ul);
  const showCard = () => { closeUI.append(card); gsap.fromTo(card, { opacity: 0, x: 24 }, { opacity: 1, x: 0, duration: 0.5, ease: 'power2.out', clearProps: 'opacity,transform' }); gsap.fromTo(ul.children, { opacity: 0 }, { opacity: 1, stagger: 0.25, delay: 0.3, duration: 0.4, clearProps: 'opacity' }); };
  const back = () => { stopNarration(); note(null); drawBoard(-1); done.add('board'); leaveObject('board'); };
  if (review) { drawBoard(7); showCard(); actions([{ label: T.UI_BACK, onClick: back }]); return; }
  // the rooms light up one after the other while the narrator walks through the house
  const p = narrate('M0_PLAN_01'), a = cur && cur.a; let lit = -1;
  const iv = setInterval(() => { const t = a ? a.currentTime : 0, k = Math.min(7, Math.floor((t - 2.2) / 0.55)); if (k > lit) { lit = k; drawBoard(lit); } }, 60);
  await p; clearInterval(iv); drawBoard(7);
  showCard();
  if (SHOW_REVIEW_NOTES) note('TO BE CONFIRMED BY THE DEPARTMENT: the duration of each room and the total duration.');
  await narrate('M0_PLAN_02');
  actions([{ label: T.M0_PLAN_BTN, onClick: back }]);
}

// ======================================================================
// Lobby object 3: the postcard – what do you want to take away? Into the mailbox, then the door opens
// ======================================================================
const CARD = { sel: [], sent: false };
async function postcardsEnter(fly, review = false) {
  await fly; mode = 'close'; closeClick = null; closeHover = null;
  const pc = el('div', 'postcard');
  const front = el('div', 'pc-front'); const logo = document.createElement('img'); logo.src = 'models/satino_logo_medium_pink.svg'; front.append(logo);
  const backSide = el('div', 'pc-back'); backSide.append(el('div', 'stamp'), el('h3', null, T.M0_CARD_Q), el('p', 'pc-hint', T.M0_CARD_HINT));
  const opts = el('div', 'pc-opts'); backSide.append(opts); pc.append(front, backSide); closeUI.append(pc);
  gsap.fromTo(pc, { opacity: 0, y: 40, rotation: -4 }, { opacity: 1, y: 0, rotation: -1.5, duration: 0.6, ease: 'power2.out' });
  const ids = ['M0_CARD_O1', 'M0_CARD_O2', 'M0_CARD_O3', 'M0_CARD_O4'], btn = {};
  let locked = true;
  for (const id of ids) {
    const b = el('button', 'pc-opt'); b.innerHTML = `<span class="box">${CHECK_SM}</span><span></span>`; b.lastChild.textContent = T[id]; btn[id] = b; opts.append(b);
    b.onclick = () => {
      if (locked) return; const i = CARD.sel.indexOf(id);
      if (i >= 0) CARD.sel.splice(i, 1); else if (CARD.sel.length < 2) CARD.sel.push(id); else return;
      for (const k of ids) btn[k].classList.toggle('on', CARD.sel.includes(k));
      actions([{ label: T.M0_CARD_BTN, disabled: !CARD.sel.length, onClick: post }]);
    };
  }
  const back = () => { stopNarration(); leaveObject('postcards'); };
  if (review) { for (const k of ids) { btn[k].classList.toggle('on', CARD.sel.includes(k)); btn[k].disabled = true; } hint(T.M0_CARD_Q); actions([{ label: T.UI_BACK, onClick: back }]); return; }
  hint(T.M0_CARD_Q, T.M0_CARD_HINT); actions([{ label: T.M0_CARD_BTN, disabled: true }]);
  await narrate('M0_CARD_01'); locked = false;
  async function post() {
    locked = true; actions([]); hint(null);
    const slot = toStage(boxOf(NL.MBX_slot).getCenter(new V3())), r = pc.getBoundingClientRect(), sr = stage.getBoundingClientRect(), f = domScale();
    const cx = (r.left + r.width / 2 - sr.left) / f, cy = (r.top + r.height / 2 - sr.top) / f;
    const flap = NL.MBX_flap; gsap.to(flap.rotation, { x: -0.9, duration: 0.35, ease: 'power2.out' });
    await new Promise((res) => gsap.to(pc, { x: slot[0] - cx, y: slot[1] - cy, scale: 0.04, rotation: 10, duration: 1.0, ease: 'power2.in', onComplete: res }));
    pc.remove(); gsap.to(flap.rotation, { x: 0, duration: 0.5, ease: 'bounce.out' });
    CARD.sent = true;
    // the door to the archive opens while the narrator thanks
    gsap.to(NL.DOR_leaf.rotation, { y: -1.35, duration: 1.8, delay: 0.6, ease: 'power2.inOut' }); R.doorOpen = true;
    await narrate('M0_CARD_02');
    done.add('postcards'); leaveObject('postcards');
  }
}

// ======================================================================
// Loading in two steps: the start screen, the characters, the lobby and room 1 come first; everything below "Module 2" is built
// in the background while the visitor already plays. Doors and the house overview wait for it (needRooms).
// ======================================================================
const TWS = { items: [], off: null, hand: null, cta: null };
const FRAME_HOOKS = [], RESET5 = {}, SEAT_YAW = 0;
const QZ = { att: 0, run: null, last: null, passed: false, lock: false, note: null, name: '', date: '', told: false, pledge: '' }; // the final test (room 6): attempts, running test, last result, note with the topics to read again – saved with the progress
const NT = { min: false, cur: null, off: 0, seen: false }; // room 5: extra work per frame, restart of its stations, front direction of the cinema seat model
const ROOMS_BG = { done: false, wait: null, open: null, saved: null }; ROOMS_BG.wait = new Promise((res) => { ROOMS_BG.open = res; });
const breathe = () => new Promise((res) => setTimeout(res, 40)); // lets the running scene draw a few frames between two building steps
const sceneAdd = scene.add; // rooms under construction stay invisible until all of them are ready
scene.add = function (...objs) { for (const o of objs) if (!ROOMS_BG.done && ROOMS_BG.building && !o.isLight && o !== CH.woman.root && o !== CH.man.root) o.visible = false; return sceneAdd.apply(this, objs); };
async function needRooms() { // true once all rooms are there; shows the progress meanwhile
  if (ROOMS_BG.done) return;
  const box = el('div', 'loadpill'), bar = el('i'), txt = el('span'); box.append(txt, bar); stage.append(box);
  const tick = () => { const p = window.satinoLoad ? satinoLoad.rooms() : 0; txt.textContent = `${T.UI_LOAD_ROOMS} ${Math.round(p * 100)} %`; bar.style.setProperty('--p', p); };
  tick(); const iv = setInterval(tick, 200); await ROOMS_BG.wait; clearInterval(iv); box.remove();
}
function openDoorsReview(k) { // review: every room is open from the start
  if (!REVIEW_MODE) return; ROOMS[k].unlocked = true; ROOMS[k].doorOpen = true;
  const leaf = k === 'lobby' ? NL.DOR_leaf : k === 'archive' ? named.DOR_leaf : k === 'customer' ? NC.DOR_leaf : k === 'strategy' ? NS.DOR_leaf : k === 'showroom' ? N4.DOR_leaf : k === 'story' ? N5.DOR_leaf : k === 'studio' ? N6.DOR_leaf : null; if (leaf) leaf.rotation.y = -1.35;
}
function restoreRoom(k, d) { // progress of an earlier visit
  const r = ROOMS[k]; if (!r || !d) return;
  r.done.clear(); for (const x of d.done || []) if (r.order.includes(x)) r.done.add(x);
  r.doorOpen = r.doorOpen || !!d.doorOpen; r.endStarted = !!d.endStarted; r.unlocked = r.unlocked || !!d.unlocked; r.introPlayed = true;
  const leaf = !r.doorOpen ? null : k === 'lobby' ? NL.DOR_leaf : k === 'archive' ? named.DOR_leaf : k === 'customer' ? NC.DOR_leaf : k === 'strategy' ? NS.DOR_leaf : k === 'showroom' ? N4.DOR_leaf : k === 'story' ? N5.DOR_leaf : k === 'studio' ? N6.DOR_leaf : null; if (leaf) leaf.rotation.y = -1.35;
  if (k === 'story') restoreLook5(); if (k === 'studio') restoreLook6(); if (k === 'terrace') restoreLook7();
}

scanCrisp();
enterRoom('lobby'); setLayers({ lobby: true }); jumpToView(R.view);

// ======================================================================
// Review mode: all rooms open, both doors open, every station starts fresh
// ======================================================================
function updateBackBtn() { const b = $('roombtn'); if (b) b.classList.toggle('hidden', !(REVIEW_MODE && station && mode === 'close')); }
function abortStation() { // review: leave the station at once, whatever it is doing
  const k = station; if (!k || mode !== 'close') return;
  staleUntil = performance.now() + 8000; // block the rest of the abandoned station until the room is reached (capped: a stuck flight must never freeze the game)
  stopNarration(); clearMutedSubs(); feedback(null); inviteOn = false; replayHook = null;
  if (curFilm) curFilm();
  let prep = null;
  if (k === 'screen') { gsap.killTweensOf(WELCOME); NL.SCR_display.material.map = posterTex; NL.SCR_display.material.needsUpdate = true; }
  if (k === 'board') drawBoard(-1);
  if (k === 'postcards') { gsap.killTweensOf(NL.MBX_flap.rotation); NL.MBX_flap.rotation.x = 0; }
  if (k === 'book') { gsap.killTweensOf(BK); prep = async () => { await sleep(300); await openBook(0); }; }
  if (k === 'hyginity') { removeTowels(); if (NC.HYG_towel) NC.HYG_towel.visible = true; }
  if (k === 'counter') { removeTowels(); DSP.tab.visible = true; }
  if (k === 'maptable') { if (LP.off) LP.off(); LP.drag = null; LP.insp = null; MINIS.forEach((M) => { gsap.killTweensOf(M.g.scale); M.g.scale.setScalar(1); const sp = M.g.userData.spin; if (sp) { gsap.killTweensOf(sp.userData); sp.quaternion.identity(); } if (!LP.placed[M.k]) { gsap.killTweensOf(M.g.position); gsap.killTweensOf(M.g.rotation); M.g.position.copy(M.home); M.g.rotation.set(0, 0, 0); } }); loopSlots(); }
  if (k === 'case') EXB_KEYS.forEach((_, i) => liftExhibit(i, false));
  if (k === 'dispwall') swapDispenser(false);
  if (k === 'vitrines') for (let i = 0; i < 4; i++) showSample(i, VT.placed[i], false);
  if (k === 'table') { if (FLY.mesh) dropFlyer(FLY.mesh, true); resetBros(); }
  if (k === 'wall') { signPivots.forEach((pv) => { gsap.killTweensOf(pv.position); gsap.killTweensOf(pv.rotation); pv.position.z = -5.97; pv.rotation.z = 0; }); drawPlaque(1); }
  if (k === 'typewriter') { named.TW_paper.material.map = paperTex; named.TW_paper.material.needsUpdate = true; }
  leaveObject(k, prep).then(() => { staleUntil = performance.now() + 1500; }); // late calls of the old station still fall into this window
}
function resetStation(k) {
  RESET5[k]?.();
  if (k === 'book') { BK.sel = []; BK.opened = new Set(); BK.ink = {}; BK.chapter = 0; BK.hover = null; }
  if (k === 'wall') { WALL.sel = []; WALL.locked = true; WALL.signLocked = true; neonState.end = 0; drawPlaque(0); }
  if (k === 'typewriter') { TWX.slots = [null, null, null, null, null]; TWX.tries = 0; TWX.sel = null; TWX.locked = true; TWX.solved = false; }
  if (k === 'postcards') { CARD.sel = []; CARD.sent = false; }
  if (k === 'pillars') { PIL.opened = new Set(); PIL.closed = false; PIL.tok++; }
  if (k === 'case') { CS.placed = [null, null, null, null]; CS.sel = null; EXB_KEYS.forEach((_, i) => liftExhibit(i, false)); }
  if (k === 'terminal') TQ.i = 0;
  if (k === 'washroom') WR.opened = new Set();
  if (k === 'vitrines') { VT.placed = [false, false, false, false]; for (let i = 0; i < 4; i++) showSample(i, false); }
  if (k === 'dispwall') { DW.opened = new Set(); swapDispenser(false); }
  if (k === 'table') { if (FLY.mesh) dropFlyer(FLY.mesh, true); resetBros(); }
  if (k === 'hyginity') { removeTowels(); if (NC.HYG_towel) NC.HYG_towel.visible = true; }
  if (k === 'services') { SV.opened = new Set(); SV.finished = false; lowerPods(); }
  if (k === 'maptable') resetMinis();
  if (k === 'counter') { removeTowels(); DSP.tab.visible = true; }
}
if (REVIEW_MODE) {
  openDoorsReview('lobby'); openDoorsReview('archive');
  $('betaend').style.cursor = 'pointer';
  const bb = document.createElement('button'); bb.id = 'roombtn'; bb.className = 'btn ghost hidden'; bb.textContent = T.UI_BACK; stage.insertBefore(bb, $('toast'));
  bb.onclick = () => abortStation();
  $('betaend').onclick = () => { $('betaend').classList.add('hidden'); if (R) R.endSeen = false; mode = 'room'; updateRing(); }; // review: back into the room
}

// ======================================================================
// Progress in the browser (review link). In the LMS the SCORM wrapper takes this over later.
// ======================================================================
const SAVE_KEY = 'satino_progress_v1';
function saveProgress() {
  if (!player || !R) return;
  try {
    const rooms = { ...(ROOMS_BG.saved || {}) }; // rooms still loading keep what was saved for them
    for (const k in ROOMS) if (ROOMS_BG.done || k === 'lobby' || k === 'archive') { const r = ROOMS[k]; rooms[k] = { done: [...r.done], doorOpen: r.doorOpen, endStarted: r.endStarted, unlocked: r.unlocked }; }
    localStorage.setItem(SAVE_KEY, JSON.stringify({ v: 1, char: player.name, room: R.key, pos: [player.root.position.x, player.root.position.z, player.yaw], rooms, card: CARD.sel, cardSent: CARD.sent, book: BK.sel, quiz: QZ }));
  } catch (e) {}
}
function loadProgress() { try { const p = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); return p && p.v === 1 && CH[p.char] && ['lobby', 'archive', 'customer', 'strategy', 'showroom', 'story', 'studio', 'terrace'].includes(p.room) ? p : null; } catch (e) { return null; } }
function clearProgress() { try { localStorage.removeItem(SAVE_KEY); } catch (e) {} }
setInterval(() => { if (mode === 'room') saveProgress(); }, 3000);
addEventListener('pagehide', () => { if (mode === 'room') saveProgress(); });
async function resumeFrom(p) { // straight back into the room and the spot where the visitor stopped
  mode = 'busy';
  await new Promise((res) => gsap.to('#start', { opacity: 0, duration: 0.5, onComplete: () => { $('start').classList.add('hidden'); res(); } }));
  if (p.room !== 'lobby' && p.room !== 'archive') await needRooms();
  Object.assign(QZ, p.quiz || {});
  if (!ROOMS_BG.done) ROOMS_BG.saved = p.rooms; // the rooms in the background take over their progress when they are ready
  for (const k in ROOMS) if (ROOMS_BG.done || k === 'lobby' || k === 'archive') restoreRoom(k, p.rooms[k]);
  CARD.sel = p.card || []; CARD.sent = !!p.cardSent; BK.sel = p.book || [];
  const c = CH[p.char]; player = c; scene.add(c.root); c.root.scale.setScalar(1); c.root.visible = true;
  CH[p.char === 'woman' ? 'man' : 'woman'].root.visible = false;
  enterRoom(p.room); setLayers({ [p.room]: true }); jumpToView(R.view); placeChar(c, ...p.pos); playAnim(c, 'idle', 0);
  $('hud').classList.remove('hidden'); mode = 'room'; glowOn = true; updateRing();
  hint(T.UI_RESUME_H, T.UI_RESUME); setTimeout(() => { if (mode === 'room') hint(null); }, 5000);
}

// ======================================================================
// Start, character choice
// ======================================================================
$('start_title').textContent = T.START_TITLE; $('start_claim').textContent = T.START_CLAIM; $('startbtn').textContent = T.START_BTN;
$('choose').querySelector('h2').textContent = T.CHAR_TITLE;
$('walkhint').textContent = T.CHAR_HINT;
$('loading').classList.add('hidden'); $('start').classList.remove('hidden');
// a saved visit: the start screen offers to continue or to start the whole training again from the beginning
if (loadProgress()) { $('startbtn').textContent = T.UI_RESUME_GO; $('restartbtn').textContent = T.UI_RESTART; $('restartbtn').classList.remove('hidden'); }
let started = false;
$('restartbtn').onclick = () => { if (started) return; started = true; clearProgress(); freshStart(); };
$('startbtn').onclick = () => {
  if (started) return; started = true;
  const saved = loadProgress();
  if (saved) { resumeFrom(saved); return; }
  freshStart();
};
async function freshStart() {
  gsap.to('#start', { opacity: 0, duration: 0.5, onComplete: () => $('start').classList.add('hidden') });
  openStage(); $('choose').classList.remove('hidden'); $('hud').classList.remove('hidden');
  showSoundTip();
  await narrate('START_01');
}
// sound tip (feedback Dec 2026): on the character screen, on the right
function showSoundTip() {
  const tip = $('soundtip'); tip.querySelector('h3').textContent = T.UI_SOUND_H; tip.querySelector('p').textContent = T.UI_SOUND; tip.querySelector('button').textContent = T.UI_SOUND_OK;
  tip.classList.remove('hidden'); gsap.fromTo(tip, { opacity: 0, x: 30 }, { opacity: 1, x: 0, duration: 0.5, delay: 0.6, ease: 'power2.out' });
  tip.querySelector('button').onclick = hideSoundTip;
}
function hideSoundTip() { const tip = $('soundtip'); if (tip.classList.contains('hidden')) return; gsap.to(tip, { opacity: 0, x: 30, duration: 0.3, onComplete: () => tip.classList.add('hidden') }); }
async function choose(k) {
  if (mode !== 'choose') return;
  mode = 'busy'; stopNarration(); STAGE.chosen = k; STAGE.hover = null; renderer.domElement.style.cursor = 'default';
  $('choose').classList.add('hidden'); hideSoundTip();
  const c = CH[k], pod = STAGE.pods[k];
  // the chosen one turns to the learner and the camera moves towards them; then the room fades in
  const p = { y: c.root.rotation.y };
  gsap.to(p, { y: 0, duration: 0.6, ease: 'power2.inOut', onUpdate: () => { c.root.rotation.y = p.y; } });
  const cv = { t: 0 }, from = STAGE.cam.position.clone(), to = new V3(pod.position.x * 0.6, 1.25, 4.4), tf = STAGE.look.clone(), tt = new V3(pod.position.x, 1.0, 0);
  await new Promise((res) => gsap.to(cv, { t: 1, duration: 1.3, ease: 'power2.inOut', onUpdate: () => { STAGE.cam.position.lerpVectors(from, to, cv.t); STAGE.cam.lookAt(new V3().lerpVectors(tf, tt, cv.t)); }, onComplete: res }));
  await fadeVeil(1, 0.35);
  // into the lobby: the chosen character joins the room scene, the other one stays behind
  enterRoom('lobby'); setLayers({ lobby: true }); jumpToView(R.view);
  player = c; scene.add(c.root); c.root.scale.setScalar(1); placeChar(c, ...R.start); CH[k === 'woman' ? 'man' : 'woman'].root.visible = false; stageMode = false; mode = 'room'; glowOn = true; updateRing();
  $('walkhint').classList.remove('hidden');
  await fadeVeil(0, 0.6);
  await narrate('CHAR_02');
  R.introPlayed = true;
  if (mode === 'room') await narrate(R.intro);
}

// ======================================================================
// Character choice: a small stage, both characters side by side on podiums (like a game)
// ======================================================================
let stageMode = false;
const STAGE = { scene: new THREE.Scene(), cam: new THREE.PerspectiveCamera(24, 1920 / 1080, 0.1, 50), look: new V3(0, 0.9, 0), pods: {}, glow: {}, spots: {}, hover: null, chosen: null, focus: { woman: 0, man: 0 } };
{
  const S = STAGE.scene;
  S.background = canvasTex(1920, 1080, (g, w, h) => { // warm white with a soft magenta light behind the stage
    g.fillStyle = '#f6f1ee'; g.fillRect(0, 0, w, h);
    const r = g.createRadialGradient(w / 2, h * 0.52, 40, w / 2, h * 0.52, w * 0.55); r.addColorStop(0, 'rgba(242,73,150,0.30)'); r.addColorStop(0.45, 'rgba(255,180,215,0.18)'); r.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = r; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(225,0,125,0.10)'; g.lineWidth = 60; g.beginPath(); g.arc(w / 2, h * 1.25, h * 0.95, Math.PI * 1.08, Math.PI * 1.92); g.stroke();
    g.strokeStyle = 'rgba(225,0,125,0.06)'; g.lineWidth = 34; g.beginPath(); g.arc(w / 2, h * 1.25, h * 0.8, Math.PI * 1.1, Math.PI * 1.9); g.stroke();
  }, true);
  S.environment = null;
  S.add(new THREE.HemisphereLight('#fff4ec', '#d9cfc8', 1.1));
  const keyL = new THREE.DirectionalLight('#fff0e2', 1.2); keyL.position.set(2, 5, 4); S.add(keyL);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(4, 64), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, map: canvasTex(512, 512, (g) => { const r = g.createRadialGradient(256, 256, 0, 256, 256, 256); r.addColorStop(0, 'rgba(236,228,222,1)'); r.addColorStop(0.6, 'rgba(240,233,228,0.6)'); r.addColorStop(1, 'rgba(246,241,238,0)'); g.fillStyle = r; g.fillRect(0, 0, 512, 512); }) }));
  floor.rotation.x = -Math.PI / 2; S.add(floor);
  const glowTex = canvasTex(256, 256, (g) => { const r = g.createRadialGradient(128, 128, 30, 128, 128, 128); r.addColorStop(0, 'rgba(225,0,125,0.0)'); r.addColorStop(0.62, 'rgba(225,0,125,0.55)'); r.addColorStop(0.8, 'rgba(255,92,173,0.35)'); r.addColorStop(1, 'rgba(225,0,125,0)'); g.fillStyle = r; g.fillRect(0, 0, 256, 256); });
  for (const [k, x] of [['woman', -0.82], ['man', 0.82]]) {
    const pod = new THREE.Group(); pod.position.set(x, 0, 0); S.add(pod); STAGE.pods[k] = pod;
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.5, 0.16, 72), new THREE.MeshStandardMaterial({ color: '#f7f3ef', roughness: 0.55, envMap: env, envMapIntensity: 0.5 }));
    body.position.y = 0.08; body.receiveShadow = true; pod.add(body);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.47, 0.008, 12, 96), new THREE.MeshBasicMaterial({ color: PINK, toneMapped: false, transparent: true, opacity: 0.25 }));
    rim.rotation.x = Math.PI / 2; rim.position.y = 0.162; pod.add(rim);
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5), new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, opacity: 0 }));
    glow.rotation.x = -Math.PI / 2; glow.position.y = 0.17; pod.add(glow);
    STAGE.glow[k] = { rim, glow };
    const sp = new THREE.SpotLight('#fff1e4', 6, 8, THREE.MathUtils.degToRad(20), 0.55, 1.2); sp.position.set(x * 1.15, 4.2, 1.6); sp.target.position.set(x, 0.9, 0);
    sp.castShadow = true; sp.shadow.mapSize.set(1024, 1024); sp.shadow.bias = -0.0004; sp.shadow.radius = 5; S.add(sp, sp.target); STAGE.spots[k] = sp;
  }
  STAGE.cam.position.set(0, 1.2, 6.3); STAGE.cam.lookAt(STAGE.look);
}
function openStage() {
  for (const [k, yaw] of [['woman', 0.22], ['man', -0.22]]) { const c = CH[k]; STAGE.scene.add(c.root); c.root.position.set(STAGE.pods[k].position.x, 0.16, 0); c.root.rotation.y = yaw; c.yaw = yaw; c.root.visible = true; }
  stageMode = true; mode = 'choose';
}
function stagePick() {
  for (const k of ['woman', 'man']) if (ray.intersectObject(CH[k].hit).length || ray.intersectObject(STAGE.pods[k], true).length) return k;
  return null;
}
addEventListener('keydown', (e) => { // keyboard: left / right to focus, Enter to choose
  if (mode !== 'choose') return;
  if (e.code === 'ArrowLeft') STAGE.hover = 'woman'; else if (e.code === 'ArrowRight') STAGE.hover = 'man'; else if ((e.code === 'Enter' || e.code === 'Space') && STAGE.hover) choose(STAGE.hover);
});
function updateStage(dt) {
  const t = performance.now() / 1000;
  for (const k of ['woman', 'man']) {
    const target = STAGE.chosen ? (STAGE.chosen === k ? 1.4 : -0.6) : (STAGE.hover === k ? 1 : STAGE.hover ? -0.35 : 0);
    STAGE.focus[k] += (target - STAGE.focus[k]) * (1 - Math.exp(-7 * dt));
    const f = STAGE.focus[k], pulse = 0.5 + 0.5 * Math.sin(t * 3);
    STAGE.spots[k].intensity = 6 * (1 + 0.45 * f);
    STAGE.glow[k].glow.material.opacity = Math.max(0, f) * (0.55 + 0.3 * pulse);
    STAGE.glow[k].rim.material.opacity = 0.25 + 0.6 * Math.max(0, f);
    const sc = 1 + 0.025 * Math.max(0, Math.min(1, f)); CH[k].root.scale.setScalar(sc);
    if (!STAGE.chosen) { const want = (k === 'woman' ? 0.22 : -0.22) * (1 - Math.max(0, Math.min(1, f))); CH[k].root.rotation.y += (want - CH[k].root.rotation.y) * (1 - Math.exp(-6 * dt)); }
  }
}
const veil = document.createElement('div'); veil.style.cssText = 'position:absolute;inset:0;background:#f1eeea;opacity:0;pointer-events:none'; stage.insertBefore(veil, $('hud'));
function fadeVeil(o, d) { return new Promise((res) => gsap.to(veil, { opacity: o, duration: d, ease: 'power1.inOut', onComplete: res })); }

// ======================================================================
// Loop
// ======================================================================
const clock = new THREE.Clock();
let tGlow = 0, glowLevel = 0, inviteOn = false, inviteLevel = 0;
const inviteSet = new Set(); signPivots.forEach((pv) => pv.traverse((o) => { if (o.isMesh && !o.name.includes('rivet')) inviteSet.add(o); })); // clickable signs in the close-up
function frame() {
  const dt = Math.min(clock.getDelta(), 0.05);
  updateLocomotion(dt);
  for (const k in CH) if (CH[k].root.visible) CH[k].mixer.update(dt);
  for (const f of FRAME_HOOKS) f(dt);
  if (stageMode) updateStage(dt);
  tGlow += dt;
  const pulse = Math.pow(0.5 + 0.5 * Math.sin(tGlow * 4.2), 1.6), nt = ROOMS_BG.noteTarget?.(), nk = nt ? nt.st : nextObj(); // clear heartbeat, about 1.5 s
  // the highlight fades in and out smoothly when the object becomes (in)active
  const glowKeys = nt ? [nt.st] : REVIEW_MODE ? ORDER : (nk ? [nk] : []);
  const want = glowOn && glowKeys.length && mode === 'room' ? 1 : 0; glowLevel += (want - glowLevel) * (1 - Math.exp(-5 * dt));
  inviteLevel += ((inviteOn ? 1 : 0) - inviteLevel) * (1 - Math.exp(-5 * dt));
  for (const g of glowable) {
    let amt = glowKeys.includes(g.k) ? glowLevel * (0.1 + 0.9 * pulse) : 0;
    if (inviteLevel > 0.005 && inviteSet.has(g.o)) amt = Math.max(amt, inviteLevel * (0.15 + 0.85 * pulse));
    if (g.std) { g.o.material.emissive?.set(PINK).multiplyScalar((g.k === 'book' ? 0.7 : 0.4) * amt); }
    else if (g.base) g.o.material.color.copy(g.base).lerp(PINK_C, 0.18 * amt).multiplyScalar(1 + 0.3 * amt);
  }
  for (const k of ORDER) { const on = glowKeys.includes(k) && glowLevel > 0.01; if (halos[k].on !== on) { halos[k].on = on; for (const h of halos[k].shells) h.visible = on; } }
  for (const gk of glowKeys) HALO_LAYERS.forEach(([, a], i) => { haloMats[gk][i].uniforms.uAlpha.value = Math.min(1, 1.35 * a) * glowLevel * (0.3 + 0.7 * pulse); });
  updateNeon(dt, tGlow);
  if (REVIEW_MODE) updateBackBtn();
  if (TWS.items.length && NC.HYG_towel?.visible) NC.HYG_towel.visible = false; // the hanging tab never shows while a real sheet is out
  updateCrisp();
  if (stageMode) renderer.render(STAGE.scene, STAGE.cam); else renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
document.addEventListener('visibilitychange', () => { if (!document.hidden) clock.getDelta(); });

if (window.satinoLoad) satinoLoad.started();
await breathe(); ROOMS_BG.building = true;
for (const [u, p] of preFetch(PRE_ROOMS)) { p.catch(() => {}); PRE.set(u, p); } // the rooms' files, all at once

// ======================================================================
// Module 2 · Customer world: the third baked room, right of the archive (house slot 2)
// ======================================================================
const CX = 8.4; // origin of the room in the house
const bv = (x, y, z) => new V3(CX + x, z, -y); // Blender (x along the back wall, y along the left wall, z up) -> three.js
const [custGltf, custLm, ...photoImgs] = await Promise.all([loadModel('models/customer.glb'), texLoader.loadAsync('models/customer_lm.webp'),
  ...['hotel', 'office', 'hospital', 'restaurant'].map((n) => loadImg(`textures/photo_${n}.webp`))]);
custLm.flipY = false; custLm.colorSpace = THREE.SRGBColorSpace; custLm.channel = 1;
const ENV_BOX_C = { min: new V3(CX, 0, -6), max: new V3(CX + 8, 3, 0), pos: new V3(CX + 4, 1.3, -3) };
const NC = {}; // customer-world nodes by name
const photoTex = (img, label, right) => canvasTex(1200, img && img.width / img.height > 1.6 ? 675 : 800, (g, w, h) => { // the wall photos: picture, dark band and name (feedback: "Hospital" on the right, the column hides the left)
  if (img) { const s = Math.max(w / img.width, h / img.height); g.drawImage(img, (w - img.width * s) / 2, (h - img.height * s) / 2, img.width * s, img.height * s); }
  const gr = g.createLinearGradient(0, h - 190, 0, h); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.55)'); g.fillStyle = gr; g.fillRect(0, h - 190, w, 190);
  g.fillStyle = '#ffffff'; g.font = '700 68px "Restart Hard"'; g.textBaseline = 'alphabetic'; g.textAlign = right ? 'right' : 'left'; g.fillText(label, right ? w - 60 : 60, h - 58);
});
const PHOTO_TEX = { hotel: photoTex(photoImgs[0], T.M2_PHOTO_1), office: photoTex(photoImgs[1], T.M2_PHOTO_2), hospital: photoTex(photoImgs[2], T.M2_PHOTO_3, true), restaurant: photoTex(photoImgs[3], T.M2_PHOTO_4) };
const logoPrint = (w, h) => canvasTex(w, h, (g) => { g.fillStyle = '#f7f6f3'; g.fillRect(0, 0, w, h); const lw = w * 0.8, lh = lw * LOGO_AR; g.drawImage(logoImg, (w - lw) / 2, (h - lh) / 2, lw, lh); });
const labelTexC = (text) => canvasTex(800, 200, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); g.fillStyle = '#1d1d1b'; g.font = `700 ${text.length > 16 ? 54 : 66}px "Restart Hard"`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h / 2 + 4); });
const certTex = canvasTex(420, 570, (g, w, h) => { // certificate in the display case: paper, frame line, gold seal
  g.fillStyle = '#fbf8f0'; g.fillRect(0, 0, w, h); g.strokeStyle = '#c9a34a'; g.lineWidth = 8; g.strokeRect(22, 22, w - 44, h - 44);
  g.fillStyle = '#3b3b3b'; g.font = '700 40px "Restart Hard"'; g.textAlign = 'center'; g.fillText('CERTIFICATE', w / 2, 110);
  g.fillStyle = '#9a9a9a'; for (let i = 0; i < 5; i++) g.fillRect(80, 160 + i * 34, w - 160, 8);
  const r = g.createRadialGradient(w / 2, 420, 10, w / 2, 420, 78); r.addColorStop(0, '#f3d27a'); r.addColorStop(1, '#c9962e'); g.fillStyle = r; g.beginPath(); g.arc(w / 2, 420, 72, 0, Math.PI * 2); g.fill();
});
const termScreenTex = canvasTex(960, 680, (g, w, h) => { // "Your feedback" with the magenta touch button
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); g.fillStyle = '#1d1d1b'; g.font = '700 92px "Restart Hard"'; g.textAlign = 'center'; g.fillText(T.M2_TERM_SCREEN, w / 2, 200);
  g.fillStyle = PINK; g.beginPath(); g.roundRect(300, 290, 360, 250, 40); g.fill();
  g.strokeStyle = '#ffffff'; g.lineWidth = 16; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); // a pointing hand, drawn as a simple line icon
  g.moveTo(470, 500); g.lineTo(450, 420); g.moveTo(470, 500); g.lineTo(560, 500); g.lineTo(575, 430); g.lineTo(545, 410); g.moveTo(470, 440); g.lineTo(470, 350); g.stroke();
  g.lineWidth = 8; g.beginPath(); g.arc(470, 345, 34, Math.PI * 1.05, Math.PI * 1.95); g.stroke();
});
SURF.M_parquet_honey = { alb: 'parquet_honey', nrm: ['parquet', 0.6], rgh: 'parquet', r: 1, env: 0.9 };
SURF.M_bench_fabric = { alb: 'fabric', tint: true, nrm: ['fabric', 0.7], r: 0.92, env: 0.15 };
SURF.M_plastic_white = { rgh: 'satin', r: 0.7, env: 0.8 };
SURF.M_frame_light = { r: 0.6, env: 0.5 };
for (const k of ['parquet_honey_albedo']) { const t = await texLoader.loadAsync(`textures/${k}.webp`); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = MAX_ANISO; t.colorSpace = THREE.SRGBColorSpace; TX[k] = t; }
const bakedMatsC = [];
custGltf.scene.position.x = CX;
custGltf.scene.traverse((o) => {
  NC[o.name] = o; if (!o.isMesh) return;
  const m = o.material, n = o.name;
  if (n.startsWith('DET_sconce_') && n.endsWith('_shade')) { o.material = new THREE.MeshBasicMaterial({ color: '#fff3df', toneMapped: false }); return; }
  if (n.startsWith('CASE_glass')) { o.material = new THREE.MeshBasicMaterial({ color: '#eaf4f8', transparent: true, opacity: 0.13, depthWrite: false }); o.renderOrder = 2; return; }
  if (n === 'PIL_logo') { o.material = new THREE.MeshBasicMaterial({ color: '#d4087a' }); return; } // the logo on the beam: flat Satino magenta
  if (n === 'TERM_screen_print') { termScreenTex.flipY = false; o.material = new THREE.MeshBasicMaterial({ map: termScreenTex, toneMapped: false }); return; }
  if (n.startsWith('EXB_')) { // the exhibits move (station 2): lit live
    o.material = m.clone(); o.material.envMap = env; o.material.envMapIntensity = 0.8; o.material.color.multiply(COOL);
    if (n === 'EXB_cert_print') { o.material = new THREE.MeshStandardMaterial({ map: certTex, roughness: 0.8 }); }
    if (n === 'EXB_award_crystal') { // the Red Dot trophy: a glossy red sphere on the black base
      custGltf.scene.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(o), c = b.getCenter(new V3()), r = 0.062;
      o.geometry = new THREE.SphereGeometry(r, 48, 32); o.rotation.set(0, 0, 0); o.scale.set(1, 1, 1);
      o.parent.updateMatrixWorld(true); const bn = custGltf.scene.getObjectByName('EXB_award_base'), base = bn ? new THREE.Box3().setFromObject(bn) : b;
      o.position.copy(o.parent.worldToLocal(new V3(c.x, base.max.y + r * 0.92, c.z)));
      o.material = new THREE.MeshPhysicalMaterial({ color: '#a8000f', roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.12, envMap: env, envMapIntensity: 0.55 });
    }
    o.castShadow = true; return;
  }
  if (!o.geometry.attributes.uv1) return;
  let map = null, white = false;
  const ph = n.match(/^CUS_photo_(\w+)_print$/), lb = n.match(/^CASE_label_(\d)_print$/);
  if (ph) { map = PHOTO_TEX[ph[1]]; white = true; }
  else if (lb) { map = labelTexC(T['M2_CASE_L' + lb[1]]); white = true; }
  else if (n === 'TERM_logo_print') { map = logoPrint(400, 120); white = true; }
  else if (n === 'HYG_logo_print') { map = logoPrint(400, 125); white = true; }
  if (map) { map.flipY = false; map.needsUpdate = true; }
  o.material = bakedMat(m, custLm, map, white, ENV_BOX_C); bakedMatsC.push(o.material);
  if (n.startsWith('PLT_') && /leaf/.test(m.name)) { o.material.map = TX.leaf_paddle_albedo; o.material.normalMap = TX.leaf_paddle_normal; o.material.normalScale = new THREE.Vector2(0.8, 0.8); o.material.side = THREE.DoubleSide; }
});
scene.add(custGltf.scene);
custGltf.scene.updateMatrixWorld(true);
await breathe();
const doorLightC = doorLight.clone(); doorLightC.position.x += CX; scene.add(doorLightC);
const roomEnvC = captureRoom(custGltf.scene, [], ENV_BOX_C, [0.33, 0.31, 0.29], [0.29, 0.28, 0.26]);
for (const mt of bakedMatsC) { mt.envMap = roomEnvC; mt.envMapIntensity = mt.userData.env; mt.needsUpdate = true; }
await breathe();
const custMeshes = (prefixes) => objMeshesIn(custGltf.scene, prefixes);
const NAV_CUSTOMER = { rects: ['OBJ_bench', 'OBJ_case', 'OBJ_terminal', 'PLT_corner', 'OBJ_hyginity'].filter((n) => NC[n])
  .map((n) => { const b = boxOf(NC[n]); return [b.min.x - CX, b.max.x - CX, -b.max.z, -b.min.z]; }), circles: [[3.15, 3.55, 1.45]] };

// close-up views
const PIL_X = 3.15, PIL_Y = [2.77, 3.29, 3.81, 4.33]; // the four columns (Blender)
const EXB_X = [3.17, 3.95, 4.75, 5.55]; // the four exhibits (Blender x, at the back wall)
const EXB_KEYS = ['EXB_award', 'EXB_bale', 'EXB_cert', 'EXB_disp'];
const fovFor = (vh, d = 24) => deg(2 * Math.atan(vh / 2 / d));
const pillarsView = () => ({ target: bv(PIL_X, 3.55, 1.5), dir: new V3(1, 0.2, 0.1).normalize(), up: UP, dist: 24, fov: fovFor(3.5) });
const caseView = () => ({ target: bv(4.36, 5.6, 0.96), dir: new V3(0, 0.32, 1).normalize(), up: UP, dist: 24, fov: fovFor(1.95) });
const hygView = () => ({ target: bv(0.2, 1.1, 1.42), dir: new V3(1, 0.3, 0.05).normalize(), up: UP, dist: 24, fov: fovFor(1.21) }); // a little from the side and above, so the curved front and its gloss read
Object.assign(OBJ, {
  pillars: { spot: bv(5.0, 3.4, 0), yaw: -Math.PI / 2, meshes: custMeshes(['PIL_']), glow: custMeshes(['PIL_col_']), view: pillarsView, enter: pillarsEnter, review: (fly) => pillarsEnter(fly, true), hide: () => charMeshes() },
  case: { spot: bv(4.4, 4.95, 0), yaw: Math.PI, meshes: custMeshes(['CASE_', 'EXB_']), glow: custMeshes(['CASE_body', 'CASE_top']), view: caseView, enter: caseEnter, review: (fly) => caseEnter(fly, true), hide: () => [...charMeshes(), ...custMeshes(['PIL_'])] },
  hyginity: { spot: bv(0.85, 1.1, 0), yaw: -Math.PI / 2, meshes: custMeshes(['HYG_']), glow: custMeshes(['HYG_body']), view: hygView, enter: hygEnter, review: (fly) => hygEnter(fly, true), hide: () => [...charMeshes(), ...custMeshes(['TERM_'])] },
  terminal: { spot: bv(4.95, 0.75, 0), yaw: Math.atan2(-0.65, 0.33), meshes: custMeshes(['TERM_']), glow: custMeshes(['TERM_post', 'TERM_head_body', 'TERM_bezel']), view: termView, enter: termEnter, review: (fly) => termEnter(fly, true), hide: () => charMeshes() },
});
addGlowable(['pillars', 'case', 'hyginity', 'terminal']);
makeHalos(['pillars', 'case', 'hyginity', 'terminal']);
LAYERS.customer = scene.children.filter((o) => !o.isLight && !LAYERS.archive.includes(o) && !LAYERS.lobby.includes(o) && ![catcher, key.target, bookSpot.target, CH.woman.root, CH.man.root].includes(o));
ROOMS.customer = { key: 'customer', n: 2, x: CX, nav: NAV_CUSTOMER, order: ['pillars', 'case', 'hyginity', 'terminal'], done: new Set(), doorOpen: false, endStarted: false, unlocked: false, introPlayed: false,
  view: fitRoomView(CX), doors: custMeshes(['DOR_']), doorLight: doorLightC, start: [CX + 6.2, -1.7, -2.14], intro: 'M2_ROOM_01',
  allDone: () => moduleEnd2(), reviewEnd: () => moduleEnd2(), exit: () => toNextRoom(), root: custGltf.scene };
ROOMS.archive.exit = () => goToRoom('archive', 'customer');
ROOMS.archive.reviewEnd = () => moduleEnd();
ROOMS.archive.root = roomGltf.scene;
SLOT_ROOM[2] = 'customer';
ROOM_MESHES.customer = meshesOf([custGltf.scene, doorLightC]);


// ----------------------------------------------------------------------
// Station 1: the four pillars – click each column, its name and meaning appear
// ----------------------------------------------------------------------
const PIL = { opened: new Set(), tok: 0 };
async function pillarsEnter(fly, review = false) {
  await fly; mode = 'close'; closeClick = null; closeHover = null;
  const count = () => T.M2_PIL_COUNT.replace('{n}', String(PIL.opened.size));
  hint(T.M2_PIL_Q, review ? '' : count());
  if (SHOW_REVIEW_NOTES) note('TO BE CONFIRMED BY THE DEPARTMENT: the official English pillar names "Excellence" and "Inspiring experience".');
  const card = el('div', 'rulescard m2pillar'); card.style.display = 'none'; closeUI.append(card);
  let locked = !review;
  const tags = PIL_Y.map((y, i) => {
    const b = el('button', 'm2tag'); b.innerHTML = `<b>${i + 1}</b><span></span>`;
    const [sx, sy] = toStage(bv(PIL_X + 0.25, y, 0.95)); Object.assign(b.style, { left: sx + 'px', top: sy + 'px' });
    closeUI.append(b);
    b.onclick = async () => {
      if (locked) return;
      tags.forEach((t, j) => t.classList.toggle('sel', j === i));
      b.classList.add('open');
      card.innerHTML = ''; card.append(el('h3', null, T['M2_PIL_NAME' + (i + 1)]), el('p', null, T['M2_PIL_TEXT' + (i + 1)])); card.style.display = '';
      gsap.fromTo(card, { opacity: 0, x: -20 }, { opacity: 1, x: 0, duration: 0.4, ease: 'power2.out', clearProps: 'opacity,transform' });
      PIL.opened.add(i); if (!review) hint(T.M2_PIL_Q, count());
      const tok = ++PIL.tok; // a newer click stops this narration: then only the newer click goes on
      await narrate('M2_PIL_N' + (i + 1));
      if (tok !== PIL.tok) return;
      if (!review && PIL.opened.size === 4 && !PIL.closed) { PIL.closed = true; locked = true; await narrate('M2_PIL_02'); actions([{ label: T.UI_CONTINUE, onClick: back }]); locked = false; }
    };
    return b;
  });
  gsap.fromTo(tags, { opacity: 0, y: 10 }, { opacity: 1, y: 0, stagger: 0.12, duration: 0.4, clearProps: 'opacity,transform' });
  const back = () => { stopNarration(); note(null); done.add('pillars'); leaveObject('pillars'); };
  if (review) { actions([{ label: T.UI_BACK, onClick: back }]); return; }
  await narrate('M2_PIL_01'); locked = false;
}

// ----------------------------------------------------------------------
// Station 2: the display case – which pillar is behind each exhibit?
// ----------------------------------------------------------------------
const CASE_OK = [0, 3, 1, 2]; // exhibit -> pillar index (award: excellence, paper loop: responsibility, skin test: hygiene, easy dispenser: experience)
const CS = { placed: [null, null, null, null], sel: null };
const EXB_Y0 = {};
function liftExhibit(i, up) { const g = NC[EXB_KEYS[i]]; if (EXB_Y0[i] === undefined) EXB_Y0[i] = g.position.y; gsap.to(g.position, { y: EXB_Y0[i] + (up ? 0.035 : 0), duration: 0.5, ease: 'power2.out' }); }
async function caseEnter(fly, review = false) {
  await fly; mode = 'close'; closeClick = null; closeHover = null; closeUI.dataset.fb = 'top';
  hint(T.M2_CASE_Q, T.M2_CASE_HINT);
  let locked = true, sel = null;
  const sx = (x) => ptStage(x, 0)[0], sy = (y) => ptStage(0, y)[1];
  const cards = EXB_X.map((x, i) => { // what the exhibit shows
    const c = el('div', 'm2ex'); if (i === 0) c.append(el('i', 'm2reddot', 'red dot')); c.append(el('span', null, T['M2_CASE_E' + (i + 1)]));
    const [px, py] = toStage(bv(x, 5.73, 1.04)); Object.assign(c.style, { left: px + 'px', top: py + 'px' }); closeUI.append(c); return c;
  });
  const zones = EXB_X.map((x, i) => { // the empty place for the new plaque, under the plaque that is already there
    const z = el('div', 'm2drop'); z.dataset.i = i;
    const [px, py] = toStage(bv(x, 5.49, 0.64)); Object.assign(z.style, { left: px + 'px', top: py + 'px' }); closeUI.append(z);
    z.onclick = () => { if (!locked && sel !== null) place(sel, i); };
    return z;
  });
  const row = el('div', 'chiprow m2pillars'); Object.assign(row.style, { left: '960px', top: '790px' }); closeUI.append(row);
  const chips = [1, 2, 3, 4].map((p) => { const b = el('button', 'chip', T['M2_PIL_NAME' + p]); b.dataset.p = p - 1; row.append(b); return b; });
  async function place(p, i) {
    if (CS.placed[i] !== null) return;
    chips.forEach((c) => c.classList.remove('sel')); sel = null;
    if (CASE_OK[i] === p) {
      CS.placed[i] = p; chips[p].classList.add('used'); chips[p].disabled = true;
      const z = zones[i]; z.className = 'm2drop m2plaque'; z.textContent = T['M2_PIL_NAME' + (p + 1)];
      gsap.fromTo(z, { scale: 0.85, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.45, ease: 'back.out(2)', clearProps: 'transform,opacity' });
      cards[i].classList.add('ok'); liftExhibit(i, true); feedback(T.UI_CORRECT, [T['M2_CASE_OK' + (i + 1)]], 'ok');
      if (CS.placed.every((v) => v !== null)) {
        locked = true; gsap.to(row, { opacity: 0, duration: 0.4 }); await sleep(1800); feedback(null);
        if (!review) await narrate('M2_CASE_02'); actions([{ label: T.UI_CONTINUE, onClick: back }]);
      }
    } else {
      feedback(T.UI_NOT_QUITE, [T.M2_CASE_NO], 'bad');
      gsap.fromTo(zones[i], { x: -8 }, { x: 0, duration: 0.45, ease: 'elastic.out(1, 0.3)', clearProps: 'transform' });
    }
  }
  for (const b of chips) {
    const p = +b.dataset.p;
    b.onpointerdown = (e) => { // drag the pillar name under its exhibit, or tap it and then the place
      if (locked || b.disabled) return; e.preventDefault();
      const x0 = e.clientX, y0 = e.clientY; let ghost = null, over = null;
      const move = (ev) => {
        if (!ghost && Math.hypot(ev.clientX - x0, ev.clientY - y0) > 6) { ghost = b.cloneNode(true); ghost.classList.add('dragghost', 'm2ghost'); ghost.classList.remove('sel'); closeUI.append(ghost); b.style.opacity = '0.35'; }
        if (!ghost) return; ghost.style.left = sx(ev.clientX) + 'px'; ghost.style.top = sy(ev.clientY) + 'px';
        ghost.style.display = 'none'; const t = document.elementFromPoint(ev.clientX, ev.clientY); ghost.style.display = '';
        let z = t && t.closest ? t.closest('.m2drop') : null; if (z && z.classList.contains('m2plaque')) z = null;
        if (over && over !== z) over.classList.remove('over'); over = z; if (z) z.classList.add('over');
      };
      const up = () => {
        removeEventListener('pointermove', move); removeEventListener('pointerup', up); b.style.opacity = '';
        if (ghost) {
          if (over) { over.classList.remove('over'); ghost.remove(); place(p, +over.dataset.i); }
          else { gsap.to(ghost, { opacity: 0, duration: 0.25, onComplete: () => ghost.remove() }); }
        } else { sel = sel === p ? null : p; chips.forEach((c, k) => c.classList.toggle('sel', sel === k)); feedback(null); }
      };
      addEventListener('pointermove', move); addEventListener('pointerup', up);
    };
  }
  gsap.fromTo([...cards, ...zones, row], { opacity: 0, y: 10 }, { opacity: 1, y: 0, stagger: 0.08, duration: 0.4, clearProps: 'opacity,transform' });
  const back = () => { stopNarration(); feedback(null); done.add('case'); leaveObject('case'); };
  if (review && CS.placed.every((v) => v !== null)) { zones.forEach((z, i) => { z.className = 'm2drop m2plaque'; z.textContent = T['M2_PIL_NAME' + (CS.placed[i] + 1)]; cards[i].classList.add('ok'); }); row.remove(); hint(T.M2_CASE_Q); actions([{ label: T.UI_BACK, onClick: back }]); return; } // looking it up: the solved case
  if (review) { actions([{ label: T.UI_BACK, onClick: back }]); locked = false; return; }
  await narrate('M2_CASE_01'); locked = false;
}

// ----------------------------------------------------------------------
await breathe();
// Station 3: the HYGINITY dispenser – pull the paper towel: the question is printed on it; pull again: what sets Satino apart
// ----------------------------------------------------------------------
// the paper towel is a real 3D sheet: it hangs out of the dispenser slot, is pulled down out of the housing and bends a little towards the viewer
const TWL = { W: 0.29, L: 0.5, x: 0.13, y: 1.08, z: 1.395, CW: 600 }; // Blender: slot centre and sheet size
TWL.CH = Math.round(TWL.CW * TWL.L / TWL.W);
// where the sheet hangs: (distance out of the wall, sideways offset, height) -> world; another room swaps these in (useTowelSlot)
const TWL2 = { x: TWL.x, y: TWL.y, z: TWL.z, toW: (out, lat, h) => new V3(CX + out, h, -(TWL.y + lat)), env: () => roomEnvC, tab: 0.07, cta: null, shade: null };
Object.assign(TWL, TWL2);
const useTowelSlot = (slot) => Object.assign(TWL, slot);
function paperCanvas() { // embossed paper towel: fine grain, quilted emboss, the folds it had inside the dispenser
  const c = document.createElement('canvas'); c.width = TWL.CW; c.height = TWL.CH; const g = c.getContext('2d');
  g.fillStyle = '#f8f5ef'; g.fillRect(0, 0, c.width, c.height);
  for (let i = 0; i < 26000; i++) { g.fillStyle = (i & 1) ? 'rgba(120,100,70,0.05)' : 'rgba(255,255,255,0.55)'; g.fillRect((i * 733) % c.width, (i * 1907) % c.height, 2, 2); }
  for (let y = 0; y < c.height; y += 22) for (let x = (y / 22) % 2 ? 11 : 0; x < c.width; x += 22) { g.fillStyle = 'rgba(140,120,90,0.10)'; g.beginPath(); g.arc(x, y, 3.2, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,0.75)'; g.beginPath(); g.arc(x - 1, y - 1, 1.6, 0, 7); g.fill(); }
  for (const f of [0.36, 0.7]) { const y = c.height * f, gr = g.createLinearGradient(0, y - 30, 0, y + 30); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.48, 'rgba(90,70,40,0.10)'); gr.addColorStop(0.52, 'rgba(255,255,255,0.8)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, y - 30, c.width, 60); }
  g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.moveTo(0, c.height); // torn bottom edge, where it was cut from the next sheet
  for (let x = 0; x <= c.width; x += 15) g.lineTo(x, c.height - 10 - ((x / 15) % 2 ? 9 : 0) - (Math.sin(x * 0.37) + 1) * 2);
  g.lineTo(c.width, c.height); g.closePath(); g.fill(); g.globalCompositeOperation = 'source-over';
  return c;
}
function wrapText(g, text, x, y, maxW, lh) { const words = text.split(' '); let line = ''; for (const w of words) { const t = line ? line + ' ' + w : w; if (g.measureText(t).width > maxW && line) { g.fillText(line, x, y); y += lh; line = w; } else line = t; } if (line) { g.fillText(line, x, y); y += lh; } return y; }
function makeTowel3D(draw) { // draw(g, w, h) paints the printed content and returns the clickable regions
  const base = paperCanvas(), c = document.createElement('canvas'); c.width = base.width; c.height = base.height; const g = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = MAX_ANISO; tex.userData.text = true;
  const t = { c, g, tex, regions: [], hover: null, pull: 0, pulled: false, rec: textRec(g), crisp: null };
  t.redraw = (state) => { t.rec.items = []; g.clearRect(0, 0, c.width, c.height); g.drawImage(base, 0, 0); t.regions = draw(g, c.width, c.height, state || {}) || []; tex.needsUpdate = true; if (t.crisp) crispFill(t.crisp); };
  t.sharp = () => { t.rec.hide = true; t.redraw(); t.crisp = crispOn(t.mesh, t.rec, c.width, c.height); }; // fully out of the slot: the text becomes HTML
  t.redraw();
  const nx = 10, ny = 50, geo = new THREE.PlaneGeometry(TWL.W, TWL.L, nx, ny), uv = geo.attributes.uv;
  t.mat = new THREE.MeshStandardMaterial({ map: tex, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: 0.5, roughness: 0.95, side: THREE.DoubleSide, transparent: true, alphaTest: 0.5, envMap: TWL.env(), envMapIntensity: 0.55 });
  t.mesh = new THREE.Mesh(geo, t.mat); t.mesh.frustumCulled = false; scene.add(t.mesh);
  t.set = (pull) => { // pull = how much of the sheet (m) is out of the slot
    t.pull = pull; TWL.shade?.userData.fit(pull); const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const u = uv.getX(i) - 0.5, v = uv.getY(i), w = u * TWL.W;
      const z = TWL.z - pull + v * TWL.L; // world height of this point of the sheet
      let x, zz = z;
      if (z > TWL.z) { x = TWL.x - 0.03; zz = TWL.z + 0.004; } // still inside the housing
      else { const d = TWL.z - z; x = TWL.x + 0.045 * d + 0.06 * d * d + 0.004 * Math.sin(w * 30 + d * 9); }
      const q = TWL.toW(x, w * (1 - 0.03 * Math.min(1, (TWL.z - Math.min(z, TWL.z)) * 3)), zz); p.setXYZ(i, q.x, q.y, q.z);
    }
    p.needsUpdate = true; geo.computeVertexNormals(); geo.computeBoundingSphere();
  };
  t.set(0); TWS.items.push(t);
  return t;
}
function towelHit(t) { const h = ray.intersectObject(t.mesh); return h.length && h[0].uv ? h[0].uv : null; }
function towelRegion(t) { const uv = towelHit(t); if (!uv) return null; const x = uv.x * TWL.CW, y = (1 - uv.y) * TWL.CH; const r = t.regions.find((q) => x >= q.x && x <= q.x + q.w && y >= q.y && y <= q.y + q.h); return r ? r.id : null; }
function removeTowels() { if (TWS.off) TWS.off(); TWS.off = null; TWS.hand?.remove(); TWS.hand = null; TWS.cta?.remove(); TWS.cta = null; if (TWL.shade) TWL.shade.material.opacity = 0; for (const t of TWS.items) { crispOff(t.crisp); t.crisp = null; scene.remove(t.mesh); t.mesh.geometry.dispose(); t.mat.dispose(); t.tex.dispose(); } TWS.items = []; }
async function pullTowel(t, onPulled, ready = null) { // drag the sheet down (or click it): it comes out of the slot; a hand shows how – only once the speaker has finished
  const tab = TWL.tab, full = TWL.L;
  gsap.to({ v: 0 }, { v: tab, duration: 0.7, ease: 'power2.out', onUpdate() { t.set(this.targets()[0].v); } });
  if (ready) { await ready; if (!TWS.items.includes(t)) return; }
  const [hx, hy] = toStage(TWL.toW(TWL.x + 0.02, TWL.cta ? TWL.W / 2 - 0.05 : TWL.W / 2 + 0.02, TWL.z - tab + (TWL.cta ? 0.05 : 0.02)));
  const hand = el('div', 'm2hand'); hand.innerHTML = HAND_SVG; Object.assign(hand.style, { left: hx + 'px', top: hy - 30 + 'px' }); closeUI.append(hand); TWS.hand = hand;
  let cta = null; // a clear call to action right below the sheet; it can also be clicked itself
  if (TWL.cta) {
    const [cx, cy] = toStage(TWL.toW(TWL.x + 0.02, 0, TWL.z - tab - 0.035)); cta = el('button', 'm4pull'); cta.innerHTML = '<span></span><svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v15M5 12.5l7 7 7-7"/></svg>';
    cta.firstChild.textContent = TWL.cta(); Object.assign(cta.style, { left: cx + 'px', top: cy + 'px' }); cta.onclick = () => finish(); closeUI.append(cta); TWS.cta = cta;
  }
  const cvs = renderer.domElement; let drag = null;
  const down = (e) => { if (t.pulled) return; setNdc(e); if (!towelHit(t)) return; e.preventDefault(); drag = { y0: e.clientY, p0: t.pull, moved: false }; hand.style.opacity = 0; if (cta) cta.style.opacity = 0; };
  const move = (e) => { if (!drag) { if (!t.pulled) { setNdc(e); cvs.style.cursor = towelHit(t) ? 'grab' : ''; } return; } const dy = (e.clientY - drag.y0) / SCALE; if (Math.abs(dy) > 5) drag.moved = true; t.set(Math.max(tab, Math.min(full, drag.p0 + dy / (1080 / 1.15)))); if (t.pull - tab > 0.045) { drag = null; finish(); } }; // a short pull is enough: then it slides out by itself
  const up = () => {
    if (!drag) return; const d = drag; drag = null;
    if (!d.moved || t.pull - tab > 0.02) finish();
    else { hand.style.opacity = ''; if (cta) cta.style.opacity = ''; gsap.to({ v: t.pull }, { v: tab, duration: 0.5, ease: 'elastic.out(1, 0.5)', onUpdate() { t.set(this.targets()[0].v); } }); }
  };
  const finish = () => {
    if (t.pulled) return; t.pulled = true; off(); hand.remove(); if (cta) { cta.remove(); TWS.cta = null; } if (t.onOut) t.onOut(); cvs.style.cursor = '';
    gsap.to({ v: t.pull }, { v: full, duration: 0.6, ease: 'power3.out', onUpdate() { t.set(this.targets()[0].v); }, onComplete: () => { t.sharp(); onPulled(); } });
  };
  const off = () => { cvs.removeEventListener('pointerdown', down); removeEventListener('pointermove', move); removeEventListener('pointerup', up); };
  cvs.addEventListener('pointerdown', down); addEventListener('pointermove', move); addEventListener('pointerup', up); TWS.off = off;
}
function tearTowel3D(t) { // the sheet tears off at the slot and drops away
  if (t.crisp) { t.rec.hide = false; t.redraw(); crispOff(t.crisp); t.crisp = null; }
  if (TWL.shade) gsap.to(TWL.shade.material, { opacity: 0, duration: 0.3 });
  const m = t.mesh, st = { y: 0, r: 0, o: 1 }, p0 = m.position.clone();
  return new Promise((res) => gsap.to(st, { y: -0.9, r: 0.25, o: 0, duration: 0.9, ease: 'power2.in', onUpdate: () => { m.position.set(p0.x, p0.y + st.y, p0.z); m.rotation.x = st.r; t.mat.opacity = st.o; }, onComplete: () => { scene.remove(m); res(); } }));
}
const HAND_SVG = '<svg viewBox="0 0 64 64" width="64" height="64"><path d="M26 30V10a5 5 0 0 1 10 0v16l12 3a6 6 0 0 1 4.5 7l-3 15a8 8 0 0 1-8 6H31a8 8 0 0 1-6.3-3L13 39a4.5 4.5 0 0 1 6.6-6.1z" fill="#ffffff" stroke="#1d1d1b" stroke-width="3" stroke-linejoin="round"/></svg>';
function drawQuestion(g, w, h, st) { // first towel: question and the three estimates, printed on the paper
  const pad = 40; g.fillStyle = '#1d1d1b'; g.font = '700 44px "Restart Hard"'; g.textBaseline = 'alphabetic';
  let y = wrapText(g, T.M2_HYG_Q, pad, 128, w - pad * 2, 54) + 14; const regs = [];
  [1, 2, 3].forEach((k) => {
    const r = { id: k, x: pad, y, w: w - pad * 2, h: 96 }, ok = st.answered && k === 2, bad = st.answered && st.pick === k && k !== 2;
    g.fillStyle = ok ? 'rgba(46,139,87,0.16)' : bad ? 'rgba(192,57,43,0.14)' : st.hover === k ? 'rgba(225,0,125,0.08)' : 'rgba(255,255,255,0.55)';
    g.beginPath(); g.roundRect(r.x, r.y, r.w, r.h, 16); g.fill();
    g.setLineDash(ok || bad ? [] : [10, 8]); g.lineWidth = ok || bad || st.hover === k ? 7 : 5; g.strokeStyle = ok ? '#2e8b57' : bad ? '#c0392b' : st.hover === k ? PINK : '#a39684'; g.stroke(); g.setLineDash([]);
    g.fillStyle = ok ? '#1f6b41' : bad ? '#a0302a' : '#1d1d1b'; g.font = '700 54px "Restart Hard"'; g.textAlign = 'center'; g.fillText(T['M2_HYG_O' + k], w / 2, r.y + 66); g.textAlign = 'left';
    regs.push(r); y += r.h + 20;
  });
  if (st.answered) { g.fillStyle = '#3b3b3b'; g.font = '300 34px "Restart Hard"'; wrapText(g, T.M2_HYG_RES, pad, y + 26, w - pad * 2, 44); }
  return st.answered ? [] : regs;
}
function drawFacts(g, w, h, st) { // second towel: what sets Satino apart
  const pad = 40; g.fillStyle = '#1d1d1b'; g.font = '700 46px "Restart Hard"'; let y = wrapText(g, T.M2_HYG_F_H, pad, 128, w - pad * 2, 56) + 24;
  for (let f = 1; f <= (st.n ?? 3); f++) { g.fillStyle = PINK; g.beginPath(); g.arc(pad + 10, y - 13, 10, 0, 7); g.fill(); g.fillStyle = '#2b2b2b'; g.font = '300 38px "Restart Hard"'; y = wrapText(g, T['M2_HYG_F' + f], pad + 36, y, w - pad * 2 - 36, 48) + 26; }
  return [];
}
async function hygEnter(fly, review = false) {
  await fly; mode = 'close'; closeClick = null; closeHover = null; closeUI.dataset.fb = 'side'; useTowelSlot(TWL2);
  if (NC.HYG_towel) NC.HYG_towel.visible = false; // the real sheet takes its place
  hint(T.M2_HYG_TITLE, T.M2_HYG_PULL);
  const back = () => { stopNarration(); note(null); closeClick = null; closeHover = null; removeTowels(); if (NC.HYG_towel) NC.HYG_towel.visible = true; done.add('hyginity'); leaveObject('hyginity'); };
  if (review) actions([{ label: T.UI_BACK, onClick: back }]);
  const intro = narrate('M2_HYG_01');
  const st = {}; const t1 = makeTowel3D((g, w, h) => drawQuestion(g, w, h, st));
  pullTowel(t1, () => {
    hint(T.M2_HYG_TITLE, T.M2_HYG_HINT);
    closeHover = () => { const id = st.answered ? null : towelRegion(t1); if (st.hover !== id) { st.hover = id; t1.redraw(); } return id !== null; };
    closeClick = async () => {
      const id = towelRegion(t1); if (id === null || st.answered) return;
      st.answered = true; st.pick = id; st.hover = null; closeClick = null; closeHover = null; t1.redraw();
      if (SHOW_REVIEW_NOTES) note('TO BE CONFIRMED BY THE DEPARTMENT: the English name of "Bundespreis Ecodesign" (here: German Federal Ecodesign Award).');
      const talk = narrate('M2_HYG_02'), t0 = performance.now(); let talking = true; talk.then(() => { talking = false; }); // narration also in review (Chris wants to hear it)
      const said = () => (cur && cur.id === 'M2_HYG_02' ? cur.a.currentTime : (performance.now() - t0) / 1000);
      await sleep(2800); if (!TWS.items.includes(t1)) return; await tearTowel3D(t1);
      if (station !== 'hyginity') return;
      hint(T.M2_HYG_TITLE, T.M2_HYG_F_H);
      const fs = { n: 0 }; const t2 = makeTowel3D((g, w, h) => drawFacts(g, w, h, fs)); // the second sheet slides out by itself
      await new Promise((res) => gsap.to({ v: 0 }, { v: TWL.L, duration: 1.5, ease: 'power2.inOut', onUpdate() { t2.set(this.targets()[0].v); }, onComplete: res }));
      if (!TWS.items.includes(t2)) return; t2.pulled = true; t2.sharp();
      const CUES = [15.3, 17.8, 21.4]; // M2_HYG_02 (29.8 s): "Add our design awards" / "our leading role in recycled hygiene paper" / "and product, dispenser and service"
      for (let k = 1; k <= 3; k++) {
        while ((muted || talking) && said() < CUES[k - 1]) { await sleep(80); if (!TWS.items.includes(t2)) return; }
        fs.n = k; t2.redraw();
        if (!muted && !talking) await sleep(500);
      }
      await talk; if (!TWS.items.includes(t2)) return;
      actions([{ label: review ? T.UI_BACK : T.UI_CONTINUE, onClick: back }]);
    };
  }, intro);
}

// ----------------------------------------------------------------------
// Station 4: the feedback terminal – zoom into the screen, swipe each card: right = pillar, left = not a pillar
// ----------------------------------------------------------------------
const TERM_OK = ['M2_TERM_O1', 'M2_TERM_O3', 'M2_TERM_O4', 'M2_TERM_O6'];
const DECK = ['M2_TERM_O1', 'M2_TERM_O2', 'M2_TERM_O3', 'M2_TERM_O5', 'M2_TERM_O4', 'M2_TERM_O7', 'M2_TERM_O6'];
const TQ = { i: 0 };
function termScreenRect() { // the terminal screen on the stage, in px
  const s = NC.TERM_screen_print; s.updateWorldMatrix(true, false); const g = s.geometry; g.computeBoundingBox();
  const b = g.boundingBox, xs = [], ys = [];
  for (const x of [b.min.x, b.max.x]) for (const y of [b.min.y, b.max.y]) for (const z of [b.min.z, b.max.z]) { const [px, py] = toStage(new V3(x, y, z).applyMatrix4(s.matrixWorld)); xs.push(px); ys.push(py); }
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
}
function termView() { // straight onto the screen, which fills most of the stage
  const s = NC.TERM_screen_print; custGltf.scene.updateMatrixWorld(true);
  const c = new THREE.Box3().setFromObject(s).getCenter(new V3());
  const n = new V3().fromBufferAttribute(s.geometry.attributes.normal, 0).transformDirection(s.matrixWorld).normalize();
  return { target: c, dir: n, up: UP, dist: 24, fov: fovFor(0.43) };
}
function burst(host, x, y, color, n = 22) { // small particles flying out of the card
  for (let k = 0; k < n; k++) {
    const p = el('i', 'm2spark'); p.style.background = k % 3 ? color : PINK; Object.assign(p.style, { left: x + 'px', top: y + 'px' }); host.append(p);
    const a = Math.random() * Math.PI * 2, d = 120 + Math.random() * 220;
    gsap.fromTo(p, { x: 0, y: 0, scale: 1, opacity: 1 }, { x: Math.cos(a) * d, y: Math.sin(a) * d, scale: 0.2, opacity: 0, duration: 0.8 + Math.random() * 0.5, ease: 'power3.out', onComplete: () => p.remove() });
  }
}
async function termEnter(fly, review = false) {
  await fly; mode = 'close'; closeClick = null; closeHover = null; TQ.i = 0;
  hint(T.M2_TERM_Q, T.M2_TERM_HINT);
  const [x0, y0, x1, y1] = termScreenRect();
  const scr = el('div', 'm2screen'); Object.assign(scr.style, { left: x0 + 'px', top: y0 + 'px', width: x1 - x0 + 'px', height: y1 - y0 + 'px' });
  const head = el('div', 'm2shead'); head.append(el('b', null, T.M2_TERM_SCREEN));
  const dots = el('div', 'm2dots'); const dotEls = DECK.map(() => { const d = el('i'); dots.append(d); return d; }); head.append(dots);
  const q = el('p', 'm2sq', T.M2_TERM_ASK);
  const deck = el('div', 'm2deck'); const lblL = el('div', 'm2side l', T.M2_TERM_NOLBL), lblR = el('div', 'm2side r', T.M2_TERM_YESLBL);
  const why = el('p', 'm2why');
  const btns = el('div', 'm2sbtns'); const bNo = el('button', 'm2round no'), bYes = el('button', 'm2round yes'); bNo.innerHTML = '&#10005;'; bYes.innerHTML = '&#10003;';
  bNo.setAttribute('aria-label', T.M2_TERM_NOLBL); bYes.setAttribute('aria-label', T.M2_TERM_YESLBL); btns.append(bNo, bYes);
  scr.append(head, q, deck, lblL, lblR, why, btns); closeUI.append(scr);
  gsap.fromTo(scr, { opacity: 0 }, { opacity: 1, duration: 0.5 });
  let card = null, locked = true;
  const back = () => { stopNarration(); feedback(null); done.add('terminal'); leaveObject('terminal'); };
  if (review) actions([{ label: T.UI_BACK, onClick: back }]);
  function newCard() {
    const id = DECK[TQ.i]; card = el('div', 'm2card'); card.dataset.id = id;
    card.append(el('span', null, T[id]), el('em', 'stamp yes', T.M2_TERM_YESLBL), el('em', 'stamp no', T.M2_TERM_NOLBL));
    deck.append(card); dotEls.forEach((d, k) => d.classList.toggle('now', k === TQ.i));
    gsap.fromTo(card, { scale: 0.8, opacity: 0, y: 30 }, { scale: 1, opacity: 1, y: 0, duration: 0.45, ease: 'back.out(1.6)' });
    card.onpointerdown = (e) => {
      if (locked) return; e.preventDefault(); const sx0 = e.clientX; let dx = 0;
      const tilt = (v) => { card.style.transform = `translateX(${v}px) rotate(${v * 0.05}deg)`; card.querySelector('.yes').style.opacity = Math.max(0, Math.min(1, v / 120)); card.querySelector('.no').style.opacity = Math.max(0, Math.min(1, -v / 120)); };
      const move = (ev) => { dx = (ev.clientX - sx0) / SCALE; tilt(dx); };
      const up = () => {
        removeEventListener('pointermove', move); removeEventListener('pointerup', up);
        if (Math.abs(dx) > 110) decide(dx > 0, dx);
        else gsap.to({ v: dx }, { v: 0, duration: 0.45, ease: 'elastic.out(1, 0.5)', onUpdate() { tilt(this.targets()[0].v); } });
      };
      addEventListener('pointermove', move); addEventListener('pointerup', up);
    };
  }
  async function decide(right, from = 0) {
    if (locked || !card) return; locked = true;
    const id = card.dataset.id, ok = right === TERM_OK.includes(id), c = card;
    const rect = c.getBoundingClientRect(), sr = scr.getBoundingClientRect(), f = domScale();
    const cx = (rect.left + rect.width / 2 - sr.left) / f, cy = (rect.top + rect.height / 2 - sr.top) / f;
    if (ok) {
      why.textContent = ''; dotEls[TQ.i].classList.add('ok'); burst(scr, cx, cy, right ? '#2e8b57' : '#9aa0a6');
      c.querySelector(right ? '.yes' : '.no').style.opacity = 1;
      await new Promise((res) => gsap.fromTo(c, { x: from }, { x: right ? 900 : -900, rotation: right ? 28 : -28, opacity: 0, duration: 0.55, ease: 'power2.in', onComplete: res }));
      c.remove(); card = null; TQ.i++;
      if (TQ.i < DECK.length) { newCard(); locked = false; } else finish();
    } else {
      why.textContent = TERM_OK.includes(id) ? T.M2_TERM_FBP.replace('{t}', T[id]) : T['M2_TERM_FB' + id.slice(-1)];
      gsap.fromTo(why, { opacity: 0 }, { opacity: 1, duration: 0.3 });
      c.classList.add('wrong'); dotEls[TQ.i].classList.add('bad');
      await new Promise((res) => gsap.timeline({ onComplete: res }).fromTo(c, { x: from }, { x: 0, rotation: 0, duration: 0.25, ease: 'power2.out' })
        .to(c, { x: -14, duration: 0.06 }).to(c, { x: 14, duration: 0.06, repeat: 3, yoyo: true }).to(c, { x: 0, duration: 0.06 }));
      c.style.transform = ''; c.querySelectorAll('.stamp').forEach((s) => s.style.opacity = 0);
      await sleep(400); c.classList.remove('wrong'); dotEls[TQ.i].classList.remove('bad'); locked = false;
    }
  }
  async function finish() { // the screen thanks the visitor and shows the four pillars
    q.remove(); deck.remove(); lblL.remove(); lblR.remove(); btns.remove(); why.remove();
    const ty = el('div', 'm2thanks'); ty.append(el('h3', null, T.M2_TERM_THANKS), el('p', null, T.M2_TERM_OK));
    const row = el('div', 'm2tpill'); for (const id of TERM_OK) row.append(el('span', null, T[id])); ty.append(row); scr.append(ty);
    gsap.fromTo(ty, { opacity: 0, scale: 0.9 }, { opacity: 1, scale: 1, duration: 0.5, ease: 'back.out(1.6)' });
    gsap.fromTo(row.children, { opacity: 0, y: 12 }, { opacity: 1, y: 0, stagger: 0.15, delay: 0.3, duration: 0.4 });
    const sr = scr.getBoundingClientRect(), f = domScale(); for (const fx of [0.25, 0.5, 0.75]) burst(scr, sr.width / f * fx, sr.height / f * 0.35, '#2e8b57', 16);
    if (!review) await narrate('M2_TERM_02'); else await sleep(1500);
    actions([{ label: review ? T.UI_BACK : T.UI_CONTINUE, onClick: back }]);
  }
  bNo.onclick = () => decide(false); bYes.onclick = () => decide(true);
  newCard();
  if (!review) await narrate('M2_TERM_01');
  locked = false;
}

// closing of the room: the four pillars once more, then the door to the next room opens
async function moduleEnd2() {
  mode = 'busy'; hint(null); keys.clear();
  const card = el('div'); card.id = 'endcard'; card.classList.add('m2end');
  const sat = el('div'); sat.append(el('h3', null, T.M2_END_T)); const ul = el('ul'); for (const i of [1, 2, 3, 4]) ul.append(el('li', null, T['M2_PIL_NAME' + i])); sat.append(ul);
  card.append(sat); closeUI.append(card);
  gsap.fromTo(card, { opacity: 0, scale: 0.96, xPercent: -50, yPercent: -50 }, { opacity: 1, scale: 1, xPercent: -50, yPercent: -50, duration: 0.5, ease: 'power2.out' });
  gsap.fromTo(ul.children, { opacity: 0, x: 16 }, { opacity: 1, x: 0, stagger: 0.8, delay: 1.2, duration: 0.5, clearProps: 'opacity,transform' });
  await narrate('M2_END_01');
  actions([{ label: T.UI_CONTINUE, onClick: async () => {
    actions([]); await new Promise((res) => gsap.to(card, { opacity: 0, duration: 0.4, onComplete: res })); card.remove();
    gsap.to(NC.DOR_leaf.rotation, { y: -1.35, duration: 1.8, ease: 'power2.inOut' }); R.doorOpen = true;
    mode = 'room'; updateRing(); hint(T.UI_DOOR_OPEN);
  } }]);
}

// from one room's door to the next room, through the house (like lobby -> archive)
async function goToRoom(fromKey, toKey) {
  const from = ROOMS[fromKey], to = ROOMS[toKey], si = SLOT_ROOM.indexOf(fromKey), ti = SLOT_ROOM.indexOf(toKey);
  mode = 'busy'; updateRing(); keys.clear(); hint(null); actions([]); glowOn = false; $('housebtn').disabled = true;
  await walkTo(new V3(from.x + 7.2, 0, -5.45)); await turnTo(Math.PI);
  playAnim(player, 'walk', 0.2); gsap.to(player.root.position, { z: -6.2, duration: 1.1, ease: 'none' });
  await fadeMeshes(charMeshes(), 0, 1.0); playAnim(player, 'idle', 0.2);
  from.lastPos = [from.x + 7.2, -5.2, 0];
  const first = !to.unlocked;
  await houseOut(2.6);
  const ui = showHouseUI(houseStates(toKey));
  if (first) {
    await sleep(500); await drawPath(ui.svg, si, ti, 1.3);
    const lk = { k: 0.2 }; gsap.to(lk, { k: 1, duration: 1.0, ease: 'power2.out', onUpdate: () => setRoomLight(to.root, lk.k) });
    to.unlocked = true; ui.labels[ti].className = 'hlabel now';
    await sleep(1100);
  } else await sleep(900);
  await hideHouseUI();
  to.lastPos = null;
  await diveInto(toKey, 2.4);
}

// ======================================================================
// Module 3 · Hall of Strategy (concept Module 3: our range): the fourth baked room, house slot 3
// ======================================================================
const C3 = 16.8;
const bw = (x, y, z) => new V3(C3 + x, z, -y); // Blender -> three.js for this room
const [stratGltf, stratLm] = await Promise.all([loadModel('models/strategy.glb'), texLoader.loadAsync('models/strategy_lm.webp')]);
stratLm.flipY = false; stratLm.colorSpace = THREE.SRGBColorSpace; stratLm.channel = 1;
const ENV_BOX_S = { min: new V3(C3, 0, -6), max: new V3(C3 + 8, 3, 0), pos: new V3(C3 + 4, 1.3, -3) };
const NS = {};
SURF.M_tile_white = { r: 0.3, env: 0.9 };
SURF.M_marble_white = { r: 0.35, env: 0.9 };
SURF.M_oak_light = { alb: 'oak', tint: true, nrm: ['oak', 0.5], r: 1, env: 0.4 };
SURF.M_chair_fabric = { alb: 'fabric', tint: true, nrm: ['fabric', 0.7], r: 0.92, env: 0.15 };
SURF.M_panel_white = { r: 0.8, env: 0.3 };
const stmtTex = (lines) => canvasTex(340, 480, (g, w, h) => { g.fillStyle = '#fbfaf6'; g.fillRect(0, 0, w, h); g.fillStyle = '#e9e4dc'; for (let k = 0; k < 4; k++) g.fillRect(36, 120 + k * 46, w - 72, 10); g.fillStyle = PINK; g.font = '700 54px "Restart Hard"'; g.textAlign = 'center'; g.fillText(lines, w / 2, 80); });
const custTex = (k) => canvasTex(180, 240, (g, w, h) => { g.fillStyle = '#fbfaf6'; g.fillRect(0, 0, w, h); g.fillStyle = ['#d8c3a0', '#e07a2e', '#8a9a5b', '#b3164f'][k - 1]; g.beginPath(); g.arc(w / 2, 66, 34, 0, 7); g.fill(); g.fillStyle = '#d9d3c9'; for (let i = 0; i < 4; i++) g.fillRect(28, 128 + i * 24, w - 56, 9); });
const bakedMatsS = [];
stratGltf.scene.position.x = C3;
stratGltf.scene.traverse((o) => {
  NS[o.name] = o; if (!o.isMesh) return;
  const m = o.material, n = o.name;
  if (/^VIT\d_led/.test(n) || n === 'WRM_mirror_back') { o.material = new THREE.MeshBasicMaterial({ color: '#fff6e6', toneMapped: false }); return; }
  if (/^VIT\d_(glass|shelf)/.test(n)) { o.material = new THREE.MeshBasicMaterial({ color: '#eaf4f8', transparent: true, opacity: n.includes('shelf') ? 0.35 : 0.12, depthWrite: false }); o.renderOrder = 2; return; }
  if (n.startsWith('JAR_')) { // the raw material jars move in the vitrine station: lit live
    o.material = m.clone(); o.material.envMap = env; o.material.envMapIntensity = 0.8; o.material.color.multiply(COOL);
    if (n.endsWith('_glass')) { o.material.transparent = true; o.material.opacity = 0.35; o.material.depthWrite = false; o.renderOrder = 3; }
    return;
  }
  if (!o.geometry.attributes.uv1) return;
  let map = null, white = false;
  const bc = n.match(/^BRD3_card_(\d)_print$/), tc = n.match(/^TAB_card_(\d)_print$/);
  if (bc) { map = stmtTex(String(+bc[1])); white = true; }
  else if (tc) { map = custTex(+tc[1]); white = true; }
  if (map) { map.flipY = false; map.needsUpdate = true; }
  o.material = bakedMat(m, stratLm, map, white, ENV_BOX_S); bakedMatsS.push(o.material);
});
scene.add(stratGltf.scene);
stratGltf.scene.updateMatrixWorld(true);
await breathe();
const doorLightS = doorLight.clone(); doorLightS.position.x += C3; scene.add(doorLightS);
const roomEnvS = captureRoom(stratGltf.scene, [], ENV_BOX_S, [0.33, 0.31, 0.29], [0.29, 0.28, 0.26]);
for (const mt of bakedMatsS) { mt.envMap = roomEnvS; mt.envMapIntensity = mt.userData.env; mt.needsUpdate = true; }
const stratMeshes = (prefixes) => objMeshesIn(stratGltf.scene, prefixes);
const NAV_STRATEGY = { rects: ['OBJ_washroom', 'OBJ_vitrine_1', 'OBJ_vitrine_2', 'OBJ_vitrine_3', 'OBJ_vitrine_4', 'OBJ_table3'].filter((n) => NS[n])
  .map((n) => { const b = boxOf(NS[n]); return [b.min.x - C3, b.max.x - C3, -b.max.z, -b.min.z]; }).concat([[0, 0.3, 1.9, 5.0]]), circles: [] };

const LINES3 = [ // product lines: vitrine order, colour, raw material, tagline
  { id: 'PureSoft', col: '#d8c3a0', raw: 'M3_VIT_R1', tag: 'M3_VIT_T1' },
  { id: 'GreenGrow', col: '#8a9a5b', raw: 'M3_VIT_R2', tag: 'M3_VIT_T2' },
  { id: 'HiCycle', col: '#e07a2e', raw: 'M3_VIT_R3', tag: 'M3_VIT_T3' },
  { id: 'HiLine', col: '#b3164f', raw: 'M3_VIT_R4', tag: 'M3_VIT_T4' },
];
const VIT_X = [0.72, 1.59, 2.46, 3.33];
// ---------- live objects of the Hall of Strategy (products, raw material samples, dispenser parts, brochures) ----------
await breathe();
const LIVE3 = new THREE.Group(); LIVE3.name = 'LIVE3'; stratGltf.scene.add(LIVE3);
const lp = (x, y, z) => new V3(x, z, -y); // Blender -> local room coordinates (linear, so it also maps offsets)
const lmat = (o = {}) => new THREE.MeshStandardMaterial({ roughness: 0.75, metalness: 0, envMap: roomEnvS, envMapIntensity: 0.85, ...o });
function lbox(sx, sy, sz, pos, mat, parent = LIVE3, r = 0) { // size in Blender axes (x, y, z)
  const g = r ? new RoundedBoxGeometry(sx, sz, sy, 3, r) : new THREE.BoxGeometry(sx, sz, sy);
  const m = new THREE.Mesh(g, mat); m.position.copy(pos); parent.add(m); return m;
}
function lcyl(r, h, pos, mat, parent = LIVE3, seg = 32, open = false) { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg, 1, open), mat); m.position.copy(pos); parent.add(m); return m; }
function lgroup(pos, parent = LIVE3) { const g = new THREE.Group(); g.position.copy(pos); parent.add(g); return g; }
const rnd = (() => { let s = 7; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })(); // fixed seed: every visit looks the same
for (const n in NS) if (/^VIT\d_towels_/.test(n) || /^JAR_\d$/.test(n) || /^TAB_card_\d/.test(n) || n === 'TAB_tablet') retire(NS[n]); // replaced by live products and brochures

// the paper colour of each line: unbleached, natural, white, high white
const PAPER3 = ['#d4c09e', '#ece4cc', '#f2f0ea', '#fbfbf9'];
const TXT3 = ['#3b2f22', '#ffffff', '#ffffff', '#ffffff']; // text on the line colour
function lineLabel(i, w, h, sub) { // printed band of a pack: line colour, Satino logo, line name
  const L = LINES3[i];
  return canvasTex(w, h, (g) => {
    g.fillStyle = L.col; g.fillRect(0, 0, w, h);
    const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, 'rgba(255,255,255,0.18)'); gr.addColorStop(1, 'rgba(0,0,0,0.08)'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const lw = h * 1.1; g.drawImage(tinted(logoImg, TXT3[i], lw, lw * LOGO_AR), h * 0.16, h * 0.12);
    g.fillStyle = TXT3[i]; g.font = `700 ${Math.round(h * 0.3)}px "Restart Hard"`; g.fillText(L.id, h * 0.16, h * 0.78);
    if (sub) { g.font = `300 ${Math.round(h * 0.15)}px "Restart Hard"`; g.textAlign = 'right'; g.fillText(sub, w - h * 0.14, h * 0.3); }
  }, true);
}
function roll(pos, r, h, i, parent) { // a paper roll: paper body and the brown core
  const g = lgroup(pos, parent);
  lcyl(r, h, new V3(), lmat({ color: PAPER3[i], roughness: 0.95 }), g, 40);
  lcyl(r * 0.42, h + 0.002, new V3(), lmat({ color: '#7b6247', roughness: 0.9 }), g, 24);
  return g;
}
const FILM = () => new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.18, transparent: true, opacity: 0.22, envMap: roomEnvS, envMapIntensity: 1.2, depthWrite: false });
const SHADOW_TEX = canvasTex(128, 128, (g, w, h) => { const r = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); r.addColorStop(0, 'rgba(45,32,20,0.6)'); r.addColorStop(0.55, 'rgba(45,32,20,0.3)'); r.addColorStop(1, 'rgba(45,32,20,0)'); g.fillStyle = r; g.fillRect(0, 0, w, h); }, true);
function contact(w, d, pos, parent, a = 0.6) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: SHADOW_TEX, transparent: true, opacity: a, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.copy(pos); parent.add(m); return m; }
function labelPlane(tex, w, h, pos, parent, rotY = 0) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), lmat({ map: tex, roughness: 0.5 })); m.position.copy(pos); m.rotation.y = rotY; parent.add(m); return m; }

// products in the vitrines: a pack of hand towels, a pack of toilet rolls, a hand towel roll – each in the paper of its line
const VY3 = 6 - 0.02 - 0.25, SHELF_Z = 1.126, FLOOR_Z = 0.27;
VIT_X.forEach((cx, i) => {
  const tp = lgroup(lp(cx - 0.22, VY3 - 0.04, SHELF_Z)); // folded hand towels in film
  contact(0.32, 0.19, lp(0, 0, 0.001), tp, 0.5); lbox(0.24, 0.115, 0.13, lp(0, 0, 0.065), lmat({ color: PAPER3[i], roughness: 0.95 }), tp);
  lbox(0.248, 0.122, 0.136, lp(0, 0, 0.068), FILM(), tp, 0.01);
  labelPlane(lineLabel(i, 512, 200, 'Hand towels'), 0.2, 0.078, lp(0, -0.0625, 0.07), tp);
  const rp = lgroup(lp(cx + 0.05, VY3 - 0.04, SHELF_Z)); // toilet rolls, 2 x 2 x 2, in printed film
  for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) for (let c = 0; c < 2; c++) roll(lp(-0.049 + a * 0.098, -0.049 + b * 0.098, 0.05 + c * 0.1), 0.048, 0.098, i, rp);
  lbox(0.204, 0.204, 0.206, lp(0, 0, 0.103), FILM(), rp, 0.025); contact(0.28, 0.28, lp(0, 0, 0.001), rp, 0.5);
  labelPlane(lineLabel(i, 512, 200, '8 rolls'), 0.17, 0.066, lp(0, -0.1035, 0.1), rp);
  const hr = roll(lp(cx + 0.27, VY3 - 0.06, SHELF_Z + 0.1), 0.085, 0.2, i, LIVE3); // hand towel roll with a printed band
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.0858, 0.0858, 0.07, 48, 1, true), lmat({ map: lineLabel(i, 1024, 140, ''), roughness: 0.6 })); band.material.map.wrapS = THREE.RepeatWrapping; band.material.map.repeat.set(2, 1); band.rotation.y = -0.9; hr.add(band);
});

// raw material samples on the floor of each vitrine (appear when the raw material is dropped in) – modelled after real bales, stalks and logs
const SAMPLES = VIT_X.map((cx, i) => { const g = lgroup(lp(cx, VY3 - 0.02, FLOOR_Z)); g.visible = false; contact(0.62, 0.42, lp(0, 0, 0.002), g, 0.75); return g; });
const hash3 = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
const vnoise = (x, y, z) => { // smooth value noise
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf = x - xi, yf = y - yi, zf = z - zi, f = (t) => t * t * (3 - 2 * t), u = f(xf), v = f(yf), w = f(zf);
  const L = (a, b, t) => a + (b - a) * t, h = (a, b, c) => hash3(xi + a, yi + b, zi + c);
  return L(L(L(h(0, 0, 0), h(1, 0, 0), u), L(h(0, 1, 0), h(1, 1, 0), u), v), L(L(h(0, 0, 1), h(1, 0, 1), u), L(h(0, 1, 1), h(1, 1, 1), u), v), w);
};
function lumpy(geo, amp, freq) { // irregular surface: every vertex moves along its own position-based noise (shared edges stay closed)
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); p.setXYZ(i, x + amp * (vnoise(x * freq, y * freq, z * freq) - 0.5), y + amp * 0.6 * (vnoise(y * freq + 9, z * freq, x * freq) - 0.5), z + amp * (vnoise(z * freq + 3, x * freq, y * freq) - 0.5)); }
  geo.computeVertexNormals(); return geo;
}
const texOf = (w, h, draw, rep = [1, 1]) => { const t = canvasTex(w, h, draw, true); t.userData.text = false; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); return t; };
function strata(w, h, cols, extra) { // side of a pressed bale: many thin, slightly wavy layers
  return [texOf(w, h, (g) => {
    let y = 0; while (y < h) {
      const th = 4 + rnd() * 13; g.fillStyle = cols[Math.floor(rnd() * cols.length)];
      g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= w; x += 32) g.lineTo(x, y + Math.sin(x * 0.013 + y) * 2.5); for (let x = w; x >= 0; x -= 32) g.lineTo(x, y + th + Math.sin(x * 0.011 + y * 1.3) * 2.5); g.fill();
      g.fillStyle = 'rgba(30,20,10,0.35)'; g.fillRect(0, y + th - 1, w, 1.2);
      if (extra) extra(g, y, th, w);
      y += th;
    }
    for (let k = 0; k < 2500; k++) { g.fillStyle = rnd() < 0.5 ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,255,0.07)'; g.fillRect(rnd() * w, rnd() * h, 2, 2); }
  }), texOf(w, h, (g) => { g.fillStyle = '#808080'; g.fillRect(0, 0, w, h); let y = 0; while (y < h) { const th = 4 + rnd() * 13; g.fillStyle = '#3a3a3a'; g.fillRect(0, y + th - 1.5, w, 2); g.fillStyle = '#a0a0a0'; g.fillRect(0, y + 1, w, 1); y += th; } })];
}
function bale(g, size, side, top, strapCol) { // pressed bale with straps, a little irregular
  const [sx, sy, sz] = size, geo = lumpy(new THREE.BoxGeometry(sx, sz, sy, 20, 12, 16), 0.026, 7);
  const sideM = lmat({ map: side[0], bumpMap: side[1], bumpScale: 2.5, roughness: 0.95 }), topM = lmat({ map: top[0], bumpMap: top[1], bumpScale: 2, roughness: 0.92 });
  const m = new THREE.Mesh(geo, [sideM, sideM, topM, topM, sideM, sideM]); m.position.copy(lp(0, 0, sz / 2)); g.add(m);
  const st = lmat({ color: strapCol, roughness: 0.35 });
  for (const x of [-sx * 0.28, sx * 0.28]) {
    lbox(0.018, sy + 0.03, 0.004, lp(x, 0, sz + 0.014), st, g); lbox(0.018, 0.004, sz + 0.012, lp(x, -sy / 2 - 0.015, sz / 2 + 0.004), st, g); lbox(0.018, 0.004, sz + 0.012, lp(x, sy / 2 + 0.015, sz / 2 + 0.004), st, g);
  }
}
(() => { // 1 PureSoft: a bale of used, unbleached cardboard
  const browns = ['#8d7253', '#9b7d5b', '#a88a66', '#7e664c', '#b09372', '#94795a', '#6f5a43', '#8f877a', '#a58f73'];
  const side = strata(1024, 512, browns, (g, y, th, w) => { // corrugation in some layers, printed scraps
    if (th > 9 && rnd() < 0.55) { g.strokeStyle = 'rgba(60,38,18,0.45)'; g.lineWidth = 1.2; g.beginPath(); for (let x = 0; x < w; x += 7) g.arc(x + 3.5, y + th - 2, 3.5, Math.PI, 0); g.stroke(); }
    if (rnd() < 0.12) { g.fillStyle = ['#2c4a7a', '#8a3a2e', '#2b2b2b', '#d9d2c4'][Math.floor(rnd() * 4)]; g.globalAlpha = 0.7; g.fillRect(rnd() * w, y + 1, 30 + rnd() * 120, th - 2); g.globalAlpha = 1; }
    if (rnd() < 0.35) { g.fillStyle = 'rgba(25,15,5,0.55)'; const x = rnd() * w; g.fillRect(x, y + 1, 20 + rnd() * 90, th * 0.6); } // gaps between crushed boxes
  });
  const top = [texOf(1024, 1024, (g, w, h) => {
    g.fillStyle = '#b48b5e'; g.fillRect(0, 0, w, h);
    for (let k = 0; k < 14; k++) { g.fillStyle = ['#a77c50', '#bf9768', '#9c7550', '#c9a272'][k % 4]; g.save(); g.translate(rnd() * w, rnd() * h); g.rotate((rnd() - 0.5) * 0.6); g.fillRect(-200, -120, 300 + rnd() * 250, 160 + rnd() * 200); g.restore(); }
    g.strokeStyle = 'rgba(70,45,20,0.35)'; g.lineWidth = 3; for (let k = 0; k < 10; k++) { g.beginPath(); g.moveTo(rnd() * w, rnd() * h); g.lineTo(rnd() * w, rnd() * h); g.stroke(); }
    g.fillStyle = 'rgba(225,205,160,0.75)'; g.save(); g.translate(w * 0.55, h * 0.4); g.rotate(0.15); g.fillRect(-300, -26, 600, 52); g.restore(); // packing tape
    g.fillStyle = 'rgba(40,40,40,0.75)'; for (let k = 0; k < 4; k++) { const x = 120 + rnd() * 700, y = 120 + rnd() * 700; g.fillRect(x, y, 70, 12); g.fillRect(x, y + 22, 50, 12); g.beginPath(); g.moveTo(x + 100, y + 40); g.lineTo(x + 120, y); g.lineTo(x + 140, y + 40); g.fill(); }
    for (let k = 0; k < 9000; k++) { g.fillStyle = rnd() < 0.5 ? 'rgba(0,0,0,0.05)' : 'rgba(255,255,255,0.05)'; g.fillRect(rnd() * w, rnd() * h, 2, 2); }
  }), texOf(256, 256, (g, w, h) => { g.fillStyle = '#808080'; g.fillRect(0, 0, w, h); for (let k = 0; k < 2000; k++) { g.fillStyle = rnd() < 0.5 ? '#707070' : '#909090'; g.fillRect(rnd() * w, rnd() * h, 3, 3); } })];
  bale(SAMPLES[0], [0.42, 0.31, 0.25], side, top, '#2d3f57');
  const flute = side[0], flap = lmat({ map: flute, roughness: 0.95, side: THREE.DoubleSide }); // flaps of crushed boxes sticking out of the bale
  for (let k = 0; k < 12; k++) {
    const sideK = k % 4, wv = 0.06 + rnd() * 0.08, z = 0.03 + rnd() * 0.19, m = new THREE.Mesh(lumpy(new THREE.BoxGeometry(wv, 0.004, 0.05 + rnd() * 0.04, 4, 1, 3), 0.006, 40), flap);
    const [ox, oy] = [[0.21, (rnd() - 0.5) * 0.24], [-0.21, (rnd() - 0.5) * 0.24], [(rnd() - 0.5) * 0.36, -0.155], [(rnd() - 0.5) * 0.36, 0.155]][sideK];
    m.position.copy(lp(ox * 1.03, oy * 1.03, z)); m.rotation.set((rnd() - 0.5) * 0.5, sideK < 2 ? Math.PI / 2 + (rnd() - 0.5) * 0.6 : (rnd() - 0.5) * 0.6, (rnd() - 0.5) * 0.4); SAMPLES[0].add(m);
  }
})();
(() => { // 3 HiCycle: a bale of bleached recycled paper
  const whites = ['#f2f1ec', '#e9e8e2', '#f7f6f2', '#e2e3e0', '#eef0f2', '#f4efe6'];
  const side = strata(1024, 512, whites, (g, y, th, w) => { // printed text lines peeking out of the sheets
    if (rnd() < 0.5) { g.fillStyle = 'rgba(50,55,65,0.35)'; for (let x = rnd() * 40; x < w; x += 18 + rnd() * 40) g.fillRect(x, y + th * 0.45, 8 + rnd() * 16, 1.3); }
    if (rnd() < 0.06) { g.fillStyle = ['#7fa6c9', '#e3a0b6', '#e7d27a'][Math.floor(rnd() * 3)]; g.fillRect(rnd() * w, y + 1, 20 + rnd() * 70, th - 2); }
  });
  const top = [texOf(1024, 1024, (g, w, h) => {
    g.fillStyle = '#eceae4'; g.fillRect(0, 0, w, h);
    for (let k = 0; k < 120; k++) { // crumpled printed sheets
      const x = rnd() * w, y = rnd() * h, ww = 80 + rnd() * 180, hh = 60 + rnd() * 140; g.save(); g.translate(x, y); g.rotate((rnd() - 0.5) * 1.6);
      g.fillStyle = whites[k % whites.length]; g.fillRect(-ww / 2, -hh / 2, ww, hh); g.fillStyle = 'rgba(0,0,0,0.08)'; g.fillRect(-ww / 2, hh / 2 - 3, ww, 3);
      g.fillStyle = 'rgba(55,60,70,0.28)'; for (let l = 0; l < hh / 9 - 2; l++) g.fillRect(-ww / 2 + 8, -hh / 2 + 10 + l * 9, ww * (0.4 + rnd() * 0.5), 2);
      g.restore();
    }
  }), texOf(512, 512, (g, w, h) => { g.fillStyle = '#808080'; g.fillRect(0, 0, w, h); for (let k = 0; k < 160; k++) { g.save(); g.translate(rnd() * w, rnd() * h); g.rotate(rnd() * 3); g.strokeStyle = rnd() < 0.5 ? '#555' : '#aaa'; g.lineWidth = 2; g.strokeRect(-30, -20, 60 + rnd() * 40, 40); g.restore(); } })];
  bale(SAMPLES[2], [0.4, 0.3, 0.27], side, top, '#3a4654');
})();
(() => { // 2 GreenGrow: a tied bundle of miscanthus canes with dry leaves, chopped canes in front
  const g = SAMPLES[1];
  const cane = texOf(64, 1024, (c, w, h) => {
    const gr = c.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, '#a8894e'); gr.addColorStop(0.45, '#dcc48a'); gr.addColorStop(1, '#9a7c45'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
    c.fillStyle = 'rgba(90,65,30,0.18)'; for (let x = 0; x < w; x += 3) c.fillRect(x, 0, 1, h);
    for (let y = 60; y < h; y += 220 + rnd() * 90) { c.fillStyle = 'rgba(110,80,40,0.45)'; c.fillRect(0, y, w, 3); c.fillStyle = 'rgba(240,225,180,0.45)'; c.fillRect(0, y + 3, w, 2); const gg = c.createLinearGradient(0, y - 30, 0, y); gg.addColorStop(0, 'rgba(120,95,55,0)'); gg.addColorStop(1, 'rgba(120,95,55,0.25)'); c.fillStyle = gg; c.fillRect(0, y - 30, w, 30); }
  });
  const N = 130, geo = new THREE.CylinderGeometry(0.0042, 0.0058, 1, 10); geo.translate(0, 0.5, 0);
  const im = new THREE.InstancedMesh(geo, lmat({ map: cane, roughness: 0.45, envMapIntensity: 0.6 }), N), M = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color();
  for (let k = 0; k < N; k++) {
    const rr = 0.07 * Math.sqrt((k + 0.5) / N), a = k * 2.39996, x = rr * Math.cos(a), y = rr * Math.sin(a), len = 0.6 + rnd() * 0.12;
    q.setFromEuler(new THREE.Euler(-y * 1.2 + (rnd() - 0.5) * 0.04, rnd() * 6, -x * 1.2 + (rnd() - 0.5) * 0.04)); M.compose(lp(x, y, 0), q, new V3(1, len, 1)); im.setMatrixAt(k, M); im.setColorAt(k, c.setHSL(0.11 + rnd() * 0.02, 0.35 + rnd() * 0.15, 0.62 + rnd() * 0.12));
  }
  g.add(im);
  const leafT = texOf(32, 512, (cc, w, h) => { cc.fillStyle = '#c9b58a'; cc.fillRect(0, 0, w, h); cc.fillStyle = 'rgba(255,250,230,0.6)'; cc.fillRect(w / 2 - 1, 0, 2, h); cc.fillStyle = 'rgba(110,90,55,0.25)'; for (let x = 0; x < w; x += 4) cc.fillRect(x, 0, 1, h); });
  const lg = new THREE.PlaneGeometry(0.014, 0.32, 1, 10); lg.translate(0, 0.16, 0); const lp_ = lg.attributes.position; for (let i = 0; i < lp_.count; i++) { const t = lp_.getY(i) / 0.32; lp_.setZ(i, 0.12 * t * t); lp_.setX(i, lp_.getX(i) * (1 - 0.8 * t)); } lg.computeVertexNormals();
  const leaves = new THREE.InstancedMesh(lg, lmat({ map: leafT, side: THREE.DoubleSide, roughness: 0.8 }), 34);
  for (let k = 0; k < 34; k++) { const a = rnd() * Math.PI * 2, r = 0.055 + rnd() * 0.03; q.setFromEuler(new THREE.Euler(-0.4 - rnd() * 0.6, a, 0, 'YXZ')); M.compose(new V3(Math.cos(a) * r, 0.35 + rnd() * 0.3, Math.sin(a) * r), q, new V3(1, 0.7 + rnd() * 0.6, 1)); leaves.setMatrixAt(k, M); leaves.setColorAt(k, c.setHSL(0.11, 0.3, 0.6 + rnd() * 0.15)); }
  g.add(leaves);
  const twine = texOf(256, 16, (cc, w, h) => { cc.fillStyle = '#8a6a40'; cc.fillRect(0, 0, w, h); cc.strokeStyle = 'rgba(50,35,15,0.6)'; cc.lineWidth = 2; for (let x = -16; x < w; x += 8) { cc.beginPath(); cc.moveTo(x, 0); cc.lineTo(x + 16, h); cc.stroke(); } }, [6, 1]);
  for (const z of [0.15, 0.37]) { const t = new THREE.Mesh(new THREE.TorusGeometry(0.083 + z * 0.06, 0.006, 8, 64), lmat({ map: twine, roughness: 0.9 })); t.rotation.x = Math.PI / 2; t.position.copy(lp(0, 0, z)); g.add(t); }
  const chip = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.004, 0.004, 0.035, 8), lmat({ map: cane, roughness: 0.5 }), 40);
  for (let k = 0; k < 40; k++) { q.setFromEuler(new THREE.Euler(Math.PI / 2, rnd() * 6, 0, 'YXZ')); M.compose(lp(0.13 + (rnd() - 0.5) * 0.17, -0.11 + (rnd() - 0.5) * 0.1, 0.004 + rnd() * 0.012), q, new V3(1, 0.6 + rnd() * 0.6, 1)); chip.setMatrixAt(k, M); chip.setColorAt(k, c.setHSL(0.11, 0.4, 0.62 + rnd() * 0.1)); }
  g.add(chip);
})();
(() => { // 4 HiLine: birch logs (fresh fibre), wood chips and a stack of white pulp sheets
  const g = SAMPLES[3];
  const bark = texOf(1024, 256, (c, w, h) => {
    c.fillStyle = '#efece4'; c.fillRect(0, 0, w, h);
    for (let k = 0; k < 400; k++) { const v = 215 + rnd() * 30; c.fillStyle = `rgba(${v},${v - 3},${v - 10},0.5)`; c.fillRect(rnd() * w, rnd() * h, 20 + rnd() * 80, 6 + rnd() * 20); }
    for (let k = 0; k < 320; k++) { c.fillStyle = `rgba(55,50,45,${0.35 + rnd() * 0.4})`; const x = rnd() * w, y = rnd() * h; c.fillRect(x, y, 6 + rnd() * 30, 1 + rnd() * 1.5); } // lenticels run around the trunk
    for (let k = 0; k < 5; k++) { const x = rnd() * w, y = rnd() * h; c.fillStyle = 'rgba(45,40,34,0.75)'; c.beginPath(); c.ellipse(x, y, 7 + rnd() * 10, 3 + rnd() * 4, 0, 0, 7); c.fill(); c.strokeStyle = 'rgba(45,40,34,0.4)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x - 25, y); c.lineTo(x + 25, y); c.stroke(); }
    for (let k = 0; k < 14; k++) { c.fillStyle = 'rgba(196,182,160,0.45)'; c.fillRect(rnd() * w, rnd() * h, 14 + rnd() * 40, 4 + rnd() * 5); } // peeling bark
  });
  const barkB = texOf(512, 128, (c, w, h) => { c.fillStyle = '#909090'; c.fillRect(0, 0, w, h); for (let k = 0; k < 200; k++) { c.fillStyle = '#404040'; c.fillRect(rnd() * w, rnd() * h, 6 + rnd() * 25, 1.5); } });
  const rings = texOf(512, 512, (c, w, h) => {
    const cx = w / 2 + 8, cy = h / 2 - 6, gr = c.createRadialGradient(cx, cy, 0, cx, cy, 240); gr.addColorStop(0, '#c99a62'); gr.addColorStop(0.35, '#e6c992'); gr.addColorStop(1, '#ecd5a5'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
    c.strokeStyle = 'rgba(150,100,55,0.4)'; for (let r = 6; r < 236; r += 6 + rnd() * 6) { c.lineWidth = 1 + rnd() * 1.6; c.beginPath(); for (let a = 0; a <= 64; a++) { const t = a / 64 * Math.PI * 2, rr = r * (1 + 0.025 * Math.sin(t * 3 + r)); a ? c.lineTo(cx + Math.cos(t) * rr, cy + Math.sin(t) * rr) : c.moveTo(cx + Math.cos(t) * rr, cy + Math.sin(t) * rr); } c.stroke(); }
    c.strokeStyle = 'rgba(90,60,30,0.6)'; c.lineWidth = 2.5; for (let k = 0; k < 4; k++) { const t = rnd() * 6.28; c.beginPath(); c.moveTo(cx + Math.cos(t) * 30, cy + Math.sin(t) * 30); c.lineTo(cx + Math.cos(t + 0.05) * 200, cy + Math.sin(t + 0.05) * 200); c.stroke(); } // radial cracks
    c.strokeStyle = '#e8e3d8'; c.lineWidth = 16; c.beginPath(); c.arc(w / 2, h / 2, 247, 0, 7); c.stroke(); c.strokeStyle = '#6a5a45'; c.lineWidth = 3; c.beginPath(); c.arc(w / 2, h / 2, 238, 0, 7); c.stroke();
  });
  const sideM = lmat({ map: bark, bumpMap: barkB, bumpScale: 3, roughness: 0.85 }), endM = lmat({ map: rings, roughness: 0.9 });
  const logs = lgroup(lp(-0.09, 0.02, 0), g); logs.rotation.y = 0.55;
  for (const [x, y, z, l, r] of [[0, -0.068, 0.062, 0.4, 0.062], [0.02, 0.07, 0.058, 0.36, 0.058], [-0.01, 0, 0.172, 0.38, 0.056]]) {
    const geo = new THREE.CylinderGeometry(r, r * 1.04, l, 48, 6), p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) { const px = p.getX(i), pz = p.getZ(i), py = p.getY(i), a = Math.atan2(pz, px), d = Math.hypot(px, pz); if (d > 0.001) { const k = 1 + 0.05 * (vnoise(Math.cos(a) * 2 + x * 9, py * 6, Math.sin(a) * 2) - 0.5); p.setX(i, px * k); p.setZ(i, pz * k); } }
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, [sideM, endM, endM]); m.rotation.z = Math.PI / 2; m.position.copy(lp(x, y, z)); logs.add(m);
  }
  const chips = new THREE.InstancedMesh(new THREE.BoxGeometry(0.03, 0.006, 0.018), lmat({ map: rings, roughness: 0.9 }), 30), M = new THREE.Matrix4(), q = new THREE.Quaternion(), cc = new THREE.Color();
  for (let k = 0; k < 30; k++) { q.setFromEuler(new THREE.Euler((rnd() - 0.5) * 0.6, rnd() * 6, (rnd() - 0.5) * 0.6)); M.compose(lp(-0.2 + rnd() * 0.25, -0.16 + rnd() * 0.06, 0.004 + rnd() * 0.01), q, new V3(0.7 + rnd() * 0.6, 1, 0.7 + rnd() * 0.6)); chips.setMatrixAt(k, M); chips.setColorAt(k, cc.setHSL(0.09, 0.45, 0.72 + rnd() * 0.1)); }
  g.add(chips);
  const pulpT = texOf(256, 64, (c, w, h) => { c.fillStyle = '#f8f8f5'; c.fillRect(0, 0, w, h); for (let k = 0; k < 900; k++) { c.strokeStyle = `rgba(200,200,195,${0.3 + rnd() * 0.4})`; c.lineWidth = 0.8; const x = rnd() * w, y = rnd() * h; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (rnd() - 0.5) * 12, y + (rnd() - 0.5) * 6); c.stroke(); } });
  for (let k = 0; k < 8; k++) { const s = new THREE.Mesh(lumpy(new THREE.BoxGeometry(0.17, 0.009, 0.2, 6, 1, 6), 0.004, 30), lmat({ map: pulpT, roughness: 0.95 })); s.position.copy(lp(0.25 + (rnd() - 0.5) * 0.012, -0.02 + (rnd() - 0.5) * 0.01, 0.005 + k * 0.0095)); s.rotation.y = (rnd() - 0.5) * 0.08; g.add(s); }
})();

// ---------- HYGINITY dispensers, washbasin and tap: modelled live after the product photos (feedback Dec 17) ----------
const clampv = (v, a) => Math.max(-a, Math.min(a, v));
function roundBox(w, h, d, r, n = 24) { // rounded box with many vertices in the rounded zones, smooth normals
  const g = new THREE.BoxGeometry(w, h, d, n, n, n), p = g.attributes.position, v = new V3(), c = new V3();
  const half = [w / 2, h / 2, d / 2], inner = half.map((s) => Math.max(0, s - r));
  const remap = (u, k) => { const a = Math.abs(u) / half[k], s = Math.sign(u); return s * (a <= 0.5 ? a / 0.5 * inner[k] : inner[k] + (a - 0.5) / 0.5 * (half[k] - inner[k])); };
  for (let i = 0; i < p.count; i++) {
    v.set(remap(p.getX(i), 0), remap(p.getY(i), 1), remap(p.getZ(i), 2));
    c.set(clampv(v.x, inner[0]), clampv(v.y, inner[1]), clampv(v.z, inner[2]));
    const nn = v.clone().sub(c); if (nn.lengthSq() > 1e-14) v.copy(c).add(nn.normalize().multiplyScalar(r));
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.deleteAttribute('normal'); g.deleteAttribute('uv'); const m = mergeVertices(g, 1e-6); m.computeVertexNormals(); return m;
}
function lipify(geo, h, len, out, down = 0.01) { // the HYGINITY front: its lower edge sweeps forward (towards +z)
  const p = geo.attributes.position, y0 = -h / 2 + len;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y < y0) { const s = (y0 - y) / len; p.setZ(i, p.getZ(i) + out * s * s); p.setY(i, y - down * s * s); p.setX(i, p.getX(i) * (1 + 0.05 * s * s)); } }
  geo.computeVertexNormals(); return geo;
}
await breathe();
const HYM_BASE = {
  front: new THREE.MeshPhysicalMaterial({ color: '#030304', roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.05, envMap: roomEnvS, envMapIntensity: 0.55 }),
  body: new THREE.MeshStandardMaterial({ color: '#08090a', roughness: 0.5, envMap: roomEnvS, envMapIntensity: 0.6 }),
  smoke: new THREE.MeshPhysicalMaterial({ color: '#4a4f57', roughness: 0.08, transparent: true, opacity: 0.55, envMap: roomEnvS, envMapIntensity: 1.2, depthWrite: false }),
  dark: new THREE.MeshStandardMaterial({ color: '#232428', roughness: 0.4, envMap: roomEnvS, envMapIntensity: 0.7 }),
  paper: new THREE.MeshStandardMaterial({ color: '#f5f3ee', roughness: 0.95, side: THREE.DoubleSide, envMap: roomEnvS, envMapIntensity: 0.5 }),
  chrome: new THREE.MeshStandardMaterial({ color: '#e9ecef', metalness: 1, roughness: 0.1, envMap: roomEnvS, envMapIntensity: 1.3 }),
  ceramic: new THREE.MeshPhysicalMaterial({ color: '#fbfbf9', roughness: 0.18, clearcoat: 0.6, clearcoatRoughness: 0.12, envMap: roomEnvS, envMapIntensity: 0.9 }),
};
const HYM = HYM_BASE; // shared materials for the basin and the exploded parts
const HY_LOGO = canvasTex(512, 160, (c, w, h) => { c.clearRect(0, 0, w, h); const lw = 400; c.drawImage(tinted(logoImg, '#8d9096', lw, lw * LOGO_AR), (w - lw) / 2, (h - lw * LOGO_AR) / 2); }, true);
const WALL_SH = canvasTex(128, 128, (g, w, h) => { const r = g.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w / 2); r.addColorStop(0, 'rgba(40,30,22,0.5)'); r.addColorStop(0.7, 'rgba(40,30,22,0.22)'); r.addColorStop(1, 'rgba(40,30,22,0)'); g.fillStyle = r; g.fillRect(0, 0, w, h); }, true);
function mesh(geo, mat, parent, x = 0, y = 0, z = 0) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); parent.add(m); return m; }
function hySheet(w, len, parent, x, y, z, tilt = 0.18, mat = HYM_BASE.paper) { // a paper towel hanging out of the slot, softly curved
  const geo = new THREE.PlaneGeometry(w, len, 4, 8); geo.translate(0, -len / 2, 0); const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const t = -p.getY(i) / len; p.setZ(i, 0.025 * t * t + 0.004 * Math.sin(p.getX(i) * 40)); }
  geo.computeVertexNormals(); const m = mesh(geo, mat, parent, x, y, z); m.rotation.x = tilt; return m;
}
// kind: 'S' folded towels, 'XL' Interfold XL, 'AC' AutoCut, 'SOAP'. Local frame: x width, y up, z out of the wall; origin at the back, centre height.
const HY_DIMS = { R2: [0.43, 0.55, 0.19], S: [0.31, 0.38, 0.13], XL: [0.29, 0.56, 0.14], AC: [0.33, 0.4, 0.2], SOAP: [0.12, 0.25, 0.11] };
function hyginity(kind, parts = null) {
  const [w, h, d] = HY_DIMS[kind], g = new THREE.Group(), tf = kind === 'SOAP' ? 0.03 : 0.04, db = d - tf;
  const grp = (k) => (parts ? parts[k] : g);
  const HYM = Object.fromEntries(Object.entries(HYM_BASE).map(([k, m]) => [k, m.clone()])); // own materials: fading one dispenser must not fade the others
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(w + 0.12, h + 0.14), new THREE.MeshBasicMaterial({ map: WALL_SH, transparent: true, depthWrite: false })); sh.position.set(0, -0.02, 0.002); g.add(sh);
  const body = mesh(roundBox(w - 0.012, h - 0.012, db, 0.014), HYM.body, grp('body'), 0, 0, db / 2);
  const band = mesh(roundBox(w - 0.006, h - 0.03, 0.024, 0.01), HYM.smoke, grp('body'), 0, 0.004, db - 0.006); band.renderOrder = 2;
  const front = mesh(lipify(roundBox(w, h, tf, kind === 'SOAP' ? 0.014 : 0.02, 28), h, kind === 'XL' ? 0.17 : 0.13, kind === 'SOAP' ? 0.02 : 0.045), HYM.front, grp('front'), 0, 0, db + tf / 2);
  const logo = mesh(new THREE.PlaneGeometry(w * 0.34, w * 0.34 * 0.32), new THREE.MeshStandardMaterial({ map: HY_LOGO, transparent: true, roughness: 0.4, envMap: roomEnvS }), grp('front'), 0, h / 2 - (kind === 'SOAP' ? 0.035 : kind === 'R2' ? 0.09 : 0.06), d + 0.0012);
  mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.004, 24), HYM.dark, grp('front'), 0, h / 2 + 0.001, db + tf * 0.4); // lock on top
  if (kind === 'S' || kind === 'XL') hySheet(w * 0.55, 0.075, grp('paper'), 0, -h / 2 + 0.01, db + 0.012, 0.18, HYM.paper);
  if (kind === 'R2') mesh(roundBox(0.33, 0.012, 0.05, 0.005, 8), HYM.dark, grp('body'), 0, -h / 2 - 0.001, 0.13); // the dispensing slot underneath
  if (kind === 'AC') { mesh(roundBox(w * 0.64, 0.055, d * 0.7, 0.014), HYM.dark, grp('body'), 0, -h / 2 - 0.022, d * 0.35); hySheet(w * 0.5, 0.06, grp('paper'), 0, -h / 2 - 0.045, d * 0.55, 0.3, HYM.paper); }
  if (kind === 'SOAP') { mesh(roundBox(0.07, 0.028, 0.03, 0.01), HYM.dark, grp('front'), 0, -h / 2 + 0.01, d + 0.004); mesh(new THREE.CylinderGeometry(0.005, 0.004, 0.018, 16), HYM.dark, grp('body'), 0, -h / 2 - 0.01, db * 0.55); }
  return { g, front, body, logo };
}
function placeHy(kind, x, y, z, rotY) { const H = hyginity(kind); H.g.position.copy(lp(x, y, z)); H.g.rotation.y = rotY; LIVE3.add(H.g); return H; }
const HYW = [placeHy('S', 0.05, 2.45, 1.62, Math.PI / 2), placeHy('XL', 0.05, 3.2, 1.6, Math.PI / 2), placeHy('AC', 0.05, 3.86, 1.66, Math.PI / 2), placeHy('SOAP', 0.05, 4.45, 1.6, Math.PI / 2)];
// room 2: the HYGINITY dispenser of the customer world is live as well (feedback Dec 18); the baked one stays as an invisible click and halo shape
const HY2 = (() => {
  const H = hyginity('R2'); H.g.position.copy(lp(0.0, 1.08, 1.675)); H.g.rotation.y = Math.PI / 2; custGltf.scene.add(H.g);
  H.g.traverse((o) => { if (o.isMesh && o.material.envMap) { o.material.envMap = roomEnvC; o.material.needsUpdate = true; } });
  for (const n of ['HYG_back', 'HYG_body', 'HYG_logo_print', 'HYG_slot', 'HYG_window']) if (NC[n]) { NC[n].material = NC[n].material.clone(); Object.assign(NC[n].material, { colorWrite: false, depthWrite: false }); }
  if (NC.HYG_towel) NC.HYG_towel.parent?.remove(NC.HYG_towel); // the baked (brownish) sheet goes for good – room switches made it visible again in front of the live paper
  const tab = hySheet(TWL.W, 0.07, H.g, 0, -HY_DIMS.R2[1] / 2 - 0.004, TWL.x, 0.12, Object.assign(HYM_BASE.paper.clone(), { envMap: roomEnvC })); NC.HYG_towel = tab; // the sheet tab that hangs out in the room view
  glowable.push({ k: 'hyginity', o: H.front, base: H.front.material.color.clone(), std: true });
  return H;
})();
const WR_TOWEL = placeHy('S', 0.4, 1.62, 1.42, 0), WR_SOAP = placeHy('SOAP', 0.03, 1.28, 1.2, Math.PI / 2);
// washbasin: ceramic with a real bowl, chrome tap and waste pipe
const BASIN = new THREE.Group(); BASIN.position.copy(lp(0.03, 0.78, 0.9)); BASIN.rotation.y = Math.PI / 2; LIVE3.add(BASIN);
(() => {
  const W = 0.52, D = 0.42, H = 0.13, r = 0.05, s = new THREE.Shape();
  s.moveTo(-W / 2 + r, 0); s.lineTo(W / 2 - r, 0); s.quadraticCurveTo(W / 2, 0, W / 2, r); s.lineTo(W / 2, D - r); s.quadraticCurveTo(W / 2, D, W / 2 - r, D); s.lineTo(-W / 2 + r, D); s.quadraticCurveTo(-W / 2, D, -W / 2, D - r); s.lineTo(-W / 2, r); s.quadraticCurveTo(-W / 2, 0, -W / 2 + r, 0);
  const hole = new THREE.Path(); hole.absellipse(0, D * 0.57, 0.19, 0.145, 0, Math.PI * 2, true, 0); s.holes.push(hole);
  const geo = new THREE.ExtrudeGeometry(s, { depth: H - 0.02, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 5, curveSegments: 48 });
  geo.rotateX(Math.PI / 2); // shape plane -> horizontal deck; extrusion goes down
  const deck = mesh(geo, HYM.ceramic, BASIN, 0, -0.01, 0); deck.scale.z = 1; // depth axis: shape y -> local z
  const bowl = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 32, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), HYM.ceramic.clone()); bowl.material.side = THREE.BackSide;
  bowl.material.color.set('#efeeea'); bowl.scale.set(0.19, 0.105, 0.145); bowl.position.set(0, -0.004, D * 0.57); BASIN.add(bowl);
  mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.004, 32), HYM.chrome, BASIN, 0, -0.106, D * 0.57); // drain
  mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.05, 32), HYM.chrome, BASIN, 0, 0.025, 0.06); // tap body
  const spout = new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new V3(0, 0.045, 0.06), new V3(0, 0.15, 0.06), new V3(0, 0.12, 0.19)), 32, 0.011, 20), HYM.chrome); BASIN.add(spout);
  mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.012, 20), HYM.chrome, BASIN, 0, 0.115, 0.19);
  const lever = mesh(roundBox(0.012, 0.012, 0.07, 0.005, 8), HYM.chrome, BASIN, 0.03, 0.06, 0.06); lever.rotation.set(0.5, 0.4, 0);
  mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.2, 24), HYM.chrome, BASIN, 0, -0.21, D * 0.57); // waste pipe, bottle trap, pipe into the wall
  mesh(roundBox(0.064, 0.11, 0.064, 0.03, 16), HYM.chrome, BASIN, 0, -0.35, D * 0.57);
  const wp = mesh(new THREE.CylinderGeometry(0.016, 0.016, D * 0.57, 24), HYM.chrome, BASIN, 0, -0.33, D * 0.285); wp.rotation.x = Math.PI / 2;
  const ro = mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.01, 32), HYM.chrome, BASIN, 0, -0.33, 0.005); ro.rotation.x = Math.PI / 2;
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(W + 0.16, 0.5), new THREE.MeshBasicMaterial({ map: WALL_SH, transparent: true, depthWrite: false })); sh.position.set(0, -0.15, 0.002); BASIN.add(sh);
})();
const BASIN_MESHES = []; BASIN.traverse((o) => { if (o.isMesh && o.material !== HYM.chrome && !o.material.isMeshBasicMaterial) BASIN_MESHES.push(o); });
for (const n in NS) if (/^HYG3_disp_\d$/.test(n) || /^WRM_(basin|tap|drain|soap|towel)/.test(n)) retire(NS[n]); // the baked versions are replaced

// HYGINITY XL (d2) as single parts for the exploded view: mounting plate, housing, paper, front cover
const XP = { parts: [], open: false, root: lgroup(lp(0.05, 3.2, 1.6)) };
XP.root.visible = false;
(() => {
  const R0 = XP.root, part = () => { const g = lgroup(new V3(), R0); const f = new THREE.Group(); f.rotation.y = Math.PI / 2; g.add(f); XP.parts.push(g); return f; };
  const plate = part(); // 0: mounting plate with spirit level and click hooks
  mesh(roundBox(0.24, 0.44, 0.008, 0.004, 10), new THREE.MeshStandardMaterial({ color: '#d3d6da', roughness: 0.4, metalness: 0.35, envMap: roomEnvS }), plate, 0, 0, 0.004);
  mesh(roundBox(0.12, 0.028, 0.01, 0.005, 8), HYM.dark, plate, 0, 0.17, 0.012);
  const vial = mesh(new THREE.CapsuleGeometry(0.0075, 0.08, 8, 20), new THREE.MeshPhysicalMaterial({ color: '#c6e85a', roughness: 0.15, transparent: true, opacity: 0.85, emissive: '#6f8f10', emissiveIntensity: 0.25 }), plate, 0, 0.17, 0.017); vial.rotation.z = Math.PI / 2;
  mesh(new THREE.SphereGeometry(0.005, 16, 12), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.2 }), plate, 0.004, 0.171, 0.023);
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
    mesh(roundBox(0.045, 0.018, 0.022, 0.005, 8), HYM.dark, plate, sx * 0.09, sy * 0.19, 0.019);
    const sc = mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.004, 16), HYM.dark, plate, sx * 0.05, sy * 0.08, 0.009); sc.rotation.x = Math.PI / 2;
  }
  const [w, h, d] = HY_DIMS.XL, tf = 0.04, db = d - tf;
  const housing = part(); // 1: the housing as an open shell – back, walls, the paper compartment with guides and the dispensing slot
  { const hw = w - 0.012, hh = h - 0.012, t = 0.006, inner = new THREE.MeshStandardMaterial({ color: '#16171a', roughness: 0.7, envMap: roomEnvS, envMapIntensity: 0.4 });
    mesh(roundBox(hw, hh, 0.01, 0.012, 16), HYM.body, housing, 0, 0, 0.005);
    for (const sx of [-1, 1]) mesh(roundBox(t, hh, db, 0.003, 10), HYM.body, housing, sx * (hw / 2 - t / 2), 0, db / 2);
    mesh(roundBox(hw, t, db, 0.003, 10), HYM.body, housing, 0, hh / 2 - t / 2, db / 2);
    for (const sx of [-1, 1]) mesh(roundBox((hw - 0.07) / 2, t, db, 0.003, 10), HYM.body, housing, sx * (hw / 4 + 0.0175), -hh / 2 + t / 2, db / 2); // bottom with the slot in the middle
    mesh(new THREE.PlaneGeometry(hw - 0.016, hh - 0.016), inner, housing, 0, 0, 0.0102);
    for (const sx of [-1, 1]) mesh(roundBox(0.008, hh * 0.75, 0.02, 0.003, 8), inner, housing, sx * 0.08, 0.02, 0.02); // paper guides
    mesh(roundBox(0.05, 0.03, 0.03, 0.006, 8), HYM.dark, housing, 0, hh / 2 - 0.03, 0.025); // lock mechanism
    mesh(roundBox(0.08, 0.01, 0.025, 0.004, 8), HYM.dark, housing, 0, -hh / 2 + 0.03, 0.02); // paper brake at the slot
  }
  const paper = part(); // 2: a stack of interfolded hand towels, the top towel pulled half out
  { const pw = 0.215, ph = 0.36, pd = 0.07;
    const edge = (bump) => canvasTex(512, 1024, (c, W, H) => { // the side of the stack: each towel is a thin V-fold, slightly uneven
      c.fillStyle = bump ? '#808080' : '#f2efe8'; c.fillRect(0, 0, W, H); let y = 0;
      while (y < H) { const th = 7 + rnd() * 3; const sh = bump ? 60 : 0;
        c.fillStyle = bump ? '#a8a8a8' : `rgb(${246 - rnd() * 8},${243 - rnd() * 8},${236 - rnd() * 8})`; c.fillRect(0, y, W, th - 1.5);
        c.fillStyle = bump ? '#505050' : 'rgba(150,140,120,0.45)'; c.beginPath(); c.moveTo(0, y + th - 1.5); for (let x = 0; x <= W; x += 16) c.lineTo(x, y + th - 1.5 + Math.sin(x * 0.03 + y) * 1.2); c.lineTo(W, y + th); c.lineTo(0, y + th); c.fill();
        if (!bump && rnd() < 0.3) { c.fillStyle = 'rgba(255,255,255,0.5)'; c.fillRect(rnd() * W, y + 1, 40 + rnd() * 120, 1.5); }
        y += th; }
    }, true);
    const top = (bump) => canvasTex(512, 512, (c, W, H) => { // the top towel: embossed dots, the fold line in the middle
      c.fillStyle = bump ? '#808080' : '#f6f4ef'; c.fillRect(0, 0, W, H);
      for (let yy = 6; yy < H; yy += 12) for (let xx = (yy / 12) % 2 ? 6 : 12; xx < W; xx += 12) { c.fillStyle = bump ? '#5a5a5a' : 'rgba(190,182,165,0.35)'; c.beginPath(); c.arc(xx, yy, 2.4, 0, 7); c.fill(); }
      c.fillStyle = bump ? '#404040' : 'rgba(150,140,120,0.5)'; c.fillRect(0, H / 2 - 2, W, 3);
    }, true);
    const sideM = new THREE.MeshStandardMaterial({ map: edge(false), bumpMap: edge(true), bumpScale: 1.5, roughness: 1, envMap: roomEnvS, envMapIntensity: 0.4 });
    const topM = new THREE.MeshStandardMaterial({ map: top(false), bumpMap: top(true), bumpScale: 1.2, roughness: 1, envMap: roomEnvS, envMapIntensity: 0.4 });
    [sideM, topM].forEach((m) => { m.map.userData.text = false; m.bumpMap.userData.text = false; });
    const geo = lumpy(new THREE.BoxGeometry(pw, ph, pd, 10, 24, 6), 0.0025, 40);
    mesh(geo, [sideM, sideM, topM, topM, sideM, sideM], paper, 0, 0.025, db * 0.5);
    const sheetM = new THREE.MeshStandardMaterial({ map: top(false), bumpMap: top(true), bumpScale: 1.2, roughness: 1, side: THREE.DoubleSide, envMap: roomEnvS, envMapIntensity: 0.4 });
    const sg = new THREE.PlaneGeometry(0.2, 0.12, 12, 16); sg.translate(0, -0.06, 0); const sp = sg.attributes.position; // the pulled towel: soft folds, a corner turns
    for (let i = 0; i < sp.count; i++) { const x = sp.getX(i), y = sp.getY(i), t = -y / 0.12; sp.setZ(i, 0.03 * t * t + 0.006 * Math.sin(x * 30 + t * 3) + (x > 0.06 ? (x - 0.06) * t * 0.5 : 0)); }
    sg.computeVertexNormals(); const st = mesh(sg, sheetM, paper, 0, -ph / 2 + 0.03, db * 0.5 + pd / 2 - 0.005); st.rotation.x = 0.12;
  }
  const cover = part(); hyginityParts(cover, 'front');
  function hyginityParts(target, which) { const H = hyginity('XL', { body: which === 'body' ? target : new THREE.Group(), front: which === 'front' ? target : new THREE.Group(), paper: new THREE.Group() }); }
  XP.meshes = XP.parts.map((p) => { const out = []; p.traverse((o) => { if (o.isMesh && !o.material.isMeshBasicMaterial) out.push(o); }); return out; });
})();
const XP_OFF = [0, 0.17, 0.37, 0.6]; // exploded: each part moves away from the wall
const XP_REASON = [1, 3, 2, 0]; // part -> reason: plate = easy handling, housing = sustainability, paper = hygiene, cover = design
function explode(on, dur = 1.3) {
  XP.open = on;
  return new Promise((res) => {
    XP.parts.forEach((p, k) => { gsap.killTweensOf(p.position); gsap.to(p.position, { x: on ? XP_OFF[k] : 0, y: 0, duration: dur, delay: (on ? k : 3 - k) * 0.12, ease: 'power3.inOut', onComplete: k === (on ? 3 : 0) ? res : undefined }); });
  });
}
function swapDispenser(live) { // the XL dispenser on the wall and its twin made of single parts
  HYW[1].g.visible = !live; XP.root.visible = live; HYW[2].g.visible = HYW[3].g.visible = !live; // the neighbours step aside for the exploded view
  if (!live) { XP.parts.forEach((p) => { gsap.killTweensOf(p.position); p.position.set(0, 0, 0); }); XP.open = false; markPart(-1); }
}
function markPart(k) { XP.meshes.forEach((ms, j) => ms.forEach((m) => { if (m.material.emissive && !m.material.transparent) { m.material.emissive.set(j === k ? PINK : '#000000'); m.material.emissiveIntensity = j === k ? 0.035 : 0; } })); }

// brochures of the four lines on the table, a customer flyer above them
const TABZ = 0.7775, BRO = { w: 0.19, d: 0.27, y: 2.36, xs: [-0.36, -0.12, 0.12, 0.36] };
function brochureTex(i) {
  const L = LINES3[i];
  return recTex(760, 1080, (g, w, h) => {
    g.fillStyle = '#fbfaf7'; g.fillRect(0, 0, w, h);
    g.fillStyle = L.col; g.fillRect(0, 0, w, h * 0.5);
    const gr = g.createLinearGradient(0, 0, w, h * 0.5); gr.addColorStop(0, 'rgba(255,255,255,0.2)'); gr.addColorStop(1, 'rgba(0,0,0,0.1)'); g.fillStyle = gr; g.fillRect(0, 0, w, h * 0.5);
    const lw = 260; g.drawImage(tinted(logoImg, TXT3[i], lw, lw * LOGO_AR), 56, 60);
    for (let k = 0; k < 3; k++) { // three rolls of the line's paper
      const x = 330 + k * 130, y = 330, r = 70; g.fillStyle = 'rgba(0,0,0,0.12)'; g.beginPath(); g.ellipse(x + 8, y + 80, r, 16, 0, 0, 7); g.fill();
      g.fillStyle = PAPER3[i]; g.fillRect(x - r, y - 60, 2 * r, 140); g.beginPath(); g.ellipse(x, y + 80, r, 18, 0, 0, 7); g.fill();
      g.fillStyle = '#ffffff'; g.globalAlpha = 0.5; g.fillRect(x - r + 14, y - 60, 16, 140); g.globalAlpha = 1;
      g.fillStyle = PAPER3[i]; g.beginPath(); g.ellipse(x, y - 60, r, 18, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(0,0,0,0.12)'; g.lineWidth = 2; g.stroke();
      g.fillStyle = '#7b6247'; g.beginPath(); g.ellipse(x, y - 60, 26, 8, 0, 0, 7); g.fill();
    }
    g.fillStyle = TXT3[i]; g.font = '700 104px "Restart Hard"'; g.fillText(L.id, 56, h * 0.5 - 44);
    g.fillStyle = '#1d1d1b'; g.font = '700 52px "Restart Hard"'; let y = wrap(g, T[L.tag], 56, h * 0.5 + 100, w - 100, 64);
    g.fillStyle = '#6b6b6b'; g.font = '300 42px "Restart Hard"'; wrap(g, T[L.raw], 56, y + 40, w - 100, 52);
    g.fillStyle = L.col; g.fillRect(56, h - 90, 120, 12);
  }, true);
}
const BROS = LINES3.map((L, i) => {
  const g = lgroup(lp(4.05 + BRO.xs[i], BRO.y, TABZ)); g.rotation.y = [0.03, -0.02, 0.025, -0.035][i];
  contact(BRO.w + 0.05, BRO.d + 0.05, lp(0, 0, 0.0004), g, 0.35); lbox(BRO.w, BRO.d, 0.003, lp(0, 0, 0.0015), lmat({ color: '#f7f6f2', roughness: 0.8 }), g);
  const print = brochureTex(i);
  const top = new THREE.Mesh(new THREE.PlaneGeometry(BRO.w - 0.002, BRO.d - 0.002), lmat({ map: print.tex, roughness: 0.55, emissive: '#ffffff', emissiveIntensity: 0 }));
  top.rotation.x = -Math.PI / 2; top.position.copy(lp(0, 0, 0.0031)); g.add(top);
  g.userData = { base: g.position.clone(), top, print };
  return g;
});
const broMeshes = BROS.map((g) => { const out = []; g.traverse((o) => { if (o.isMesh) out.push(o); }); return out; });
const FLY = { w: 0.4, d: 0.27, y: 2.75, z: TABZ + 0.0035, mesh: null }; // lies on the oak inlay
const SIT_PHOTO = ['hospital', 'hotel', 'restaurant', 'office'];
const sitPhotos = await Promise.all(SIT_PHOTO.map((k) => loadImg(`textures/photo_${k}.webp`)));
function flyerTex(s) {
  const S_ = SITS[s];
  return recTex(1480, 1000, (g, w, h) => {
    g.fillStyle = '#fbfaf7'; g.fillRect(0, 0, w, h);
    const img = sitPhotos[s], pw = 640; if (img) { const sc = Math.max(pw / img.width, h / img.height); g.save(); g.beginPath(); g.rect(0, 0, pw, h); g.clip(); g.drawImage(img, (pw - img.width * sc) / 2, (h - img.height * sc) / 2, img.width * sc, img.height * sc); g.restore(); }
    g.fillStyle = PINK; g.fillRect(pw, 0, 14, h);
    g.fillStyle = PINK; g.font = '700 38px "Restart Hard"'; g.fillText(T.M3_TAB_REQ.toUpperCase(), pw + 70, 120);
    g.fillStyle = '#6b6b6b'; g.font = '300 40px "Restart Hard"'; g.fillText(T.M3_TAB_N.replace('{i}', String(s + 1)) + ' · ' + T['M3_TAB_W' + (s + 1)], pw + 70, 180);
    g.fillStyle = '#1d1d1b'; g.font = '700 76px "Restart Hard"'; wrap(g, T[S_.q], pw + 70, 320, w - pw - 120, 94);
  }, true);
}
function makeFlyer(s) {
  if (FLY.mesh) dropFlyer(FLY.mesh, true);
  const g = lgroup(lp(4.05, FLY.y, FLY.z));
  lbox(FLY.w, FLY.d, 0.002, lp(0, 0, 0.001), lmat({ color: '#f7f6f2', roughness: 0.8 }), g);
  const print = flyerTex(s); print.draw(true);
  const top = new THREE.Mesh(new THREE.PlaneGeometry(FLY.w - 0.002, FLY.d - 0.002), lmat({ map: print.tex, roughness: 0.5 })); top.rotation.x = -Math.PI / 2; top.position.copy(lp(0, 0, 0.0021)); g.add(top);
  g.userData.crisp = crispOn(top, print.rec, print.w, print.h);
  FLY.mesh = g; return g;
}
function dropFlyer(g, now = false) {
  crispOff(g.userData.crisp);
  const done = () => { LIVE3.remove(g); g.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); o.material.map?.dispose(); o.material.dispose(); } }); };
  if (FLY.mesh === g) FLY.mesh = null;
  if (now) { gsap.killTweensOf(g.position); gsap.killTweensOf(g.rotation); done(); return Promise.resolve(); }
  return new Promise((res) => gsap.to(g.position, { x: g.position.x + 0.7, y: g.position.y + 0.05, duration: 0.55, ease: 'power2.in', onComplete: () => { done(); res(); } }));
}
function liftBro(i, on, dz = 0.02) { const g = BROS[i]; gsap.to(g.position, { y: g.userData.base.y + (on ? dz : 0), duration: 0.25, ease: 'power2.out' }); gsap.to(g.userData.top.material, { emissiveIntensity: on ? 0.06 : 0, duration: 0.25 }); }
function resetBros() { BROS.forEach((g) => { gsap.killTweensOf(g.position); g.position.copy(g.userData.base); g.userData.top.material.emissiveIntensity = 0; crispOff(g.userData.crisp); g.userData.crisp = null; g.userData.print.draw(false); }); }
function sharpBros() { BROS.forEach((g) => { g.userData.print.draw(true); g.userData.crisp = crispOn(g.userData.top, g.userData.print.rec, g.userData.print.w, g.userData.print.h); }); }



// the six sheets on the strategy board: live, sized to fit inside the frame (the baked cards were too wide for it)
for (const n in NS) if (/^BRD3_(card|pin)_/.test(n)) retire(NS[n]);
const BOARD = (() => { const b = boxOf(NS.BRD3_back), gap = 0.045; return { b, gap, cw: (b.max.x - b.min.x - 4 * gap) / 3, ch: (b.max.y - b.min.y - 3 * gap) / 2, zf: b.max.z }; })();
const SHEET_ST = [1, 2, 3, 4, 5, 6].map(() => ({ state: 'blank' }));
const SHEET_SH = canvasTex(128, 160, (g, w, h) => { g.filter = 'blur(10px)'; g.fillStyle = 'rgba(40,25,20,0.55)'; g.fillRect(18, 18, w - 36, h - 36); g.filter = 'none'; }, true); SHEET_SH.userData.crisp = null;
function sheetDraw(k) {
  return (g, w, h) => {
    g.fillStyle = '#fbfaf6'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 1800; i++) { g.fillStyle = rnd() < 0.5 ? 'rgba(0,0,0,0.025)' : 'rgba(255,255,255,0.4)'; g.fillRect(rnd() * w, rnd() * h, 2, 2); }
    const st = SHEET_ST[k - 1];
    if (st.state === 'blank') { g.fillStyle = '#ece6dc'; for (let i = 0; i < 4; i++) g.fillRect(56, 190 + i * 62, w - 112, 14); g.fillStyle = PINK; g.font = '700 84px "Restart Hard"'; g.textAlign = 'center'; g.fillText(String(k), w / 2, 140); }
    if (st.draw) st.draw(g, w, h); // filled in later (knowledge check result)
  };
}
const SHEET_BACK = [1, 2, 3, 4, 5, 6].map(() => ({ on: false, truth: true, right: true }));
function sheetBackDraw(k) { // the back of a sheet: the answer, the statement and why – filled in after the tour
  return (g, w, h) => {
    g.fillStyle = '#fbfaf6'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 1800; i++) { g.fillStyle = rnd() < 0.5 ? 'rgba(0,0,0,0.025)' : 'rgba(255,255,255,0.4)'; g.fillRect(rnd() * w, rnd() * h, 2, 2); }
    const st = SHEET_BACK[k - 1]; if (!st.on) return;
    const col = st.truth ? '#2e8b57' : '#c0392b', L = 48; g.textAlign = 'left';
    g.fillStyle = '#8a7b6e'; g.font = '500 30px "Restart Hard"'; g.fillText(T.M3_BRD_NO.replace('{i}', String(k)).toUpperCase(), L, 125);
    g.fillStyle = col; g.font = '800 118px "Restart Hard"'; g.fillText((st.truth ? T.M3_BRD_T : T.M3_BRD_F).toUpperCase(), L, 245);
    g.fillStyle = '#8a7b6e'; g.font = '400 33px "Restart Hard"'; let y = wrap(g, '\u201C' + T['M3_BRD_S' + k] + '\u201D', L, 305, w - 2 * L, 42);
    g.fillStyle = '#e4ddd2'; g.fillRect(L, y + 6, w - 2 * L, 3);
    g.fillStyle = '#2b211b'; g.font = '500 43px "Restart Hard"'; wrap(g, T['M3_BRD_C' + k], L, y + 70, w - 2 * L, 54);
    const by = h - 78, rc = st.right ? '#2e8b57' : '#c0392b';
    g.fillStyle = st.right ? '#e6f2e8' : '#fbe9e7'; g.beginPath(); g.roundRect(L - 6, by - 50, w - 2 * L + 12, 76, 38); g.fill();
    g.fillStyle = rc; g.font = '600 33px "Restart Hard"'; g.fillText(st.right ? T.M3_BRD_YOURS_OK : T.M3_BRD_YOURS_BAD, L + 22, by);
  };
}
const SHEETS = [1, 2, 3, 4, 5, 6].map((k) => {
  const { b, gap, cw, ch, zf } = BOARD, col = (k - 1) % 3, row = Math.floor((k - 1) / 3);
  const grp = new THREE.Group(); grp.position.set(b.min.x + gap + col * (cw + gap) + cw / 2 - C3, b.max.y - gap - row * (ch + gap) - ch / 2, zf + 0.009); stratGltf.scene.add(grp);
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(cw + 0.05, ch + 0.05), new THREE.MeshBasicMaterial({ map: SHEET_SH, transparent: true, opacity: 0.55, depthWrite: false })); sh.position.set(0.008, -0.012, -0.006); grp.add(sh);
  const th = Math.round(600 * ch / cw), tex = canvasTex(600, th, sheetDraw(k), true), btex = canvasTex(600, th, sheetBackDraw(k), true);
  const fl = new THREE.Group(); fl.rotation.set(0, 0, [0.01, -0.008, 0.012, -0.012, 0.006, -0.01][k - 1]); grp.add(fl); // turns over after the tour
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(cw, ch), lmat({ map: tex, roughness: 0.85 })); fl.add(sheet);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(cw, ch), lmat({ map: btex, roughness: 0.85 })); back.rotation.y = Math.PI; back.position.z = -0.0006; fl.add(back);
  const pg = new THREE.Group(); grp.add(pg);
  const pinMat = new THREE.MeshPhysicalMaterial({ color: PINK, roughness: 0.25, clearcoat: 1, envMap: roomEnvS });
  const pin = new THREE.Mesh(new THREE.SphereGeometry(0.011, 20, 14), pinMat); pin.position.set(0, ch / 2 - 0.035, 0.014); pg.add(pin);
  const needle = new THREE.Mesh(new THREE.CylinderGeometry(0.0025, 0.0025, 0.016, 8), HYM_BASE.chrome); needle.rotation.x = Math.PI / 2; needle.position.set(0, ch / 2 - 0.035, 0.006); pg.add(needle);
  return { grp, sheet, tex, back, btex, fl, pg, pinMat, turned: false };
});
const PIN_COL = { ok: new THREE.Color('#2e8b57'), bad: new THREE.Color('#c0392b'), none: new THREE.Color(PINK) };
async function turnSheet(i, over, pinCol) { // the pin comes out, the sheet turns over in the air, the pin goes back in (green or red)
  const S = SHEETS[i]; if (S.turned === over) { S.pinMat.color.copy(pinCol); return; }
  S.turned = over; CRISP_PAUSE++;
  const tl = gsap.timeline();
  tl.to(S.pg.position, { z: 0.07, duration: 0.25, ease: 'power2.out' })
    .to(S.fl.position, { z: 0.05, duration: 0.3, ease: 'power2.out' }, 0.15)
    .to(S.fl.rotation, { y: over ? Math.PI : 0, duration: 0.75, ease: 'power2.inOut' }, 0.2)
    .to(S.fl.rotation, { x: 0.16, duration: 0.37, ease: 'sine.out', yoyo: true, repeat: 1 }, 0.2)
    .to(S.fl.position, { z: 0, duration: 0.3, ease: 'power2.in' }, 0.85)
    .add(() => S.pinMat.color.copy(pinCol), 1.05)
    .to(S.pg.position, { z: 0, duration: 0.3, ease: 'back.out(2)' }, 1.05);
  await new Promise((res) => tl.eventCallback('onComplete', res));
  CRISP_PAUSE--;
}
const tableMeshes = [...stratMeshes(['TAB_']).filter((m) => m.visible), ...broMeshes.flat(), ...stratMeshes(['WRM_stub']), ...meshesOf([WR_TOWEL.g])]; // out of the way for close-ups of the vitrines (the table, the washroom wall stub)
ROOM_MESHES.strategy = meshesOf([stratGltf.scene, doorLightS]);
// ---------- views ----------
const sideView = (t, dir, h, shift = 0) => { // shift > 0 moves the object left on screen, to leave room for a card on the right
  const d = dir.clone().normalize(), right = new V3().crossVectors(UP, d).normalize();
  return { target: t.clone().addScaledVector(right, h * 16 / 9 * shift), dir: d, up: UP, dist: 24, fov: fovFor(h) };
};
const washView = () => ({ target: bw(0.32, 1.0, 1.25), dir: new V3(1, 0.32, 0.75).normalize(), up: UP, dist: 24, fov: fovFor(2.3) });
const vitView = () => ({ target: bw(2.03, 5.7, 1.05), dir: new V3(0, 0.16, 1).normalize(), up: UP, dist: 24, fov: fovFor(2.28) });
const dispView = () => sideView(bw(0.36, 3.2, 1.6), new V3(0.53, 0.15, 0.85), 1.0, 0.19);
const tableView = () => sideView(bw(4.05, 2.555, TABZ), new V3(0, 1.75, 1), 0.8, 0.13);
const sboardView = () => ({ target: bw(5.5, 6, 1.69), dir: new V3(0, 0.08, 1).normalize(), up: UP, dist: 24, fov: fovFor(1.55) });
Object.assign(OBJ, {
  washroom: { spot: bw(1.3, 1.1, 0), yaw: Math.atan2(-1, 0.1), meshes: [...stratMeshes(['WRM_']), ...BASIN_MESHES, WR_TOWEL.front, WR_SOAP.front], glow: [...BASIN_MESHES, WR_TOWEL.front, WR_SOAP.front], view: washView, enter: washEnter, review: (fly) => washEnter(fly, true), hide: () => charMeshes() },
  vitrines: { spot: bw(2.05, 4.75, 0), yaw: Math.PI, meshes: stratMeshes(['VIT']), glow: stratMeshes(['VIT1_top', 'VIT2_top', 'VIT3_top', 'VIT4_top', 'VIT1_base', 'VIT2_base', 'VIT3_base', 'VIT4_base']), view: vitView, enter: vitEnter, review: (fly) => vitEnter(fly, true), hide: () => [...charMeshes(), ...tableMeshes] },
  dispwall: { spot: bw(1.0, 3.45, 0), yaw: -Math.PI / 2, meshes: [...stratMeshes(['HYG3_']), ...HYW.flatMap((H) => [H.front, H.body])], glow: HYW.map((H) => H.front), view: dispView, enter: dispEnter, review: (fly) => dispEnter(fly, true), hide: () => charMeshes() },
  table: { spot: bw(4.05, 1.25, 0), yaw: Math.PI, meshes: stratMeshes(['TAB_']), glow: stratMeshes(['TAB_top', 'TAB_edge']), view: tableView, enter: tableEnter, review: (fly) => tableEnter(fly, true), hide: () => charMeshes() },
  sboard: { spot: bw(5.22, 5.0, 0), yaw: Math.PI, meshes: stratMeshes(['BRD3_']), glow: stratMeshes(['BRD3_frame_']), view: sboardView, enter: sboardEnter, review: (fly) => sboardEnter(fly, true), hide: () => [...charMeshes(), ...tableMeshes] },
});
addGlowable(['washroom', 'vitrines', 'dispwall', 'table', 'sboard']);
makeHalos(['washroom', 'vitrines', 'dispwall', 'table', 'sboard']);
LAYERS.strategy = scene.children.filter((o) => !o.isLight && !LAYERS.archive.includes(o) && !LAYERS.lobby.includes(o) && !LAYERS.customer.includes(o) && ![catcher, key.target, bookSpot.target, CH.woman.root, CH.man.root].includes(o));
ROOMS.strategy = { key: 'strategy', n: 3, x: C3, nav: NAV_STRATEGY, order: ['washroom', 'vitrines', 'dispwall', 'table', 'sboard'], done: new Set(), doorOpen: false, endStarted: false, unlocked: false, introPlayed: false,
  view: fitRoomView(C3), doors: stratMeshes(['DOR_']), doorLight: doorLightS, start: [C3 + 6.3, -1.6, -2.3], intro: 'M3_ROOM_01',
  allDone: () => moduleEnd3(), reviewEnd: () => moduleEnd3(), exit: () => toNextRoom(), root: stratGltf.scene };
ROOMS.customer.exit = () => goToRoom('customer', 'strategy');
SLOT_ROOM[3] = 'strategy';

// ----------------------------------------------------------------------
// Station 1: the sample washroom – four points; the camera moves to each product, its text pops up, "back" returns
// ----------------------------------------------------------------------
const WRM_PROD = [ // hotspot, camera target, view height, view direction – paper, soap, dispenser, services
  { spot: bw(0.4, 1.47, 1.17), t: bw(0.4, 1.55, 1.3), h: 0.7, dir: new V3(0.75, 0.3, 1) },
  { spot: bw(0.16, 1.28, 1.26), t: bw(0.09, 1.28, 1.2), h: 0.55, dir: new V3(1, 0.25, 0.5) },
  { spot: bw(0.4, 1.47, 1.52), t: bw(0.4, 1.58, 1.42), h: 0.75, dir: new V3(0.7, 0.22, 1) },
  { spot: bw(0.3, 0.78, 0.93), t: bw(0.26, 0.82, 1.05), h: 1.15, dir: new V3(1, 0.45, 0.55) },
];
const WR = { opened: new Set() };
async function washEnter(fly, review = false) {
  await fly; if (station !== 'washroom') return;
  mode = 'close'; closeClick = null; closeHover = null;
  const left = () => (WR.opened.size < 4 ? T.M3_WRM_LEFT.replace('{n}', String(4 - WR.opened.size)) : T.M3_WRM_ALL);
  if (SHOW_REVIEW_NOTES) note('TO BE CONFIRMED BY THE DEPARTMENT: the texts for "Hygiene paper", "Soaps and disinfection" and "Services" (the concept only has the text for dispensers).');
  const card = el('div', 'rulescard m3card'); card.style.display = 'none'; closeUI.append(card);
  let locked = !review, finished = false;
  const back = () => { stopNarration(); note(null); done.add('washroom'); leaveObject('washroom'); };
  const dots = WRM_PROD.map((P, i) => {
    const b = el('button', 'm3spot'); b.innerHTML = `<b>${i + 1}</b>`; const [sx, sy] = toStage(P.spot); Object.assign(b.style, { left: sx + 'px', top: sy + 'px' }); closeUI.append(b);
    if (WR.opened.has(i)) b.classList.add('open');
    b.onclick = () => open(i); return b;
  });
  const overview = () => {
    hint(T.M3_WRM_Q, left());
    if (finished) actions([{ label: review ? T.UI_BACK : T.UI_CONTINUE, onClick: back }]);
    else if (review) actions([{ label: T.UI_BACK, onClick: back }]); else actions([]);
  };
  async function open(i) {
    if (locked) return; locked = true; actions([]);
    gsap.to(dots, { opacity: 0, scale: 0.6, duration: 0.25 }); dots.forEach((d) => { d.style.pointerEvents = 'none'; });
    const P = WRM_PROD[i]; await flyTo(sideView(P.t, P.dir, P.h, 0.17), 1.1); if (station !== 'washroom') return;
    card.innerHTML = ''; card.append(el('small', null, String(i + 1).padStart(2, '0')), el('h3', null, T['M3_WRM_H' + (i + 1)]), el('p', null, T['M3_WRM_T' + (i + 1)])); card.style.display = '';
    gsap.fromTo(card, { opacity: 0, x: 24, scale: 0.96 }, { opacity: 1, x: 0, scale: 1, duration: 0.4, ease: 'back.out(1.6)', clearProps: 'opacity,transform' });
    WR.opened.add(i); dots[i].classList.add('open'); hint(T['M3_WRM_H' + (i + 1)], '');
    actions([{ label: T.M3_WRM_BACK, onClick: () => close() }]);
  }
  async function close() {
    actions([]); gsap.to(card, { opacity: 0, x: 24, duration: 0.25, onComplete: () => { card.style.display = 'none'; gsap.set(card, { clearProps: 'opacity,transform' }); } });
    await flyTo(washView(), 1.0); if (station !== 'washroom') return;
    dots.forEach((d) => { d.style.pointerEvents = ''; }); gsap.to(dots, { opacity: 1, scale: 1, duration: 0.35, ease: 'back.out(2)', clearProps: 'transform' });
    overview(); locked = false;
    if (!review && !finished && WR.opened.size === 4) { finished = true; locked = true; await narrate('M3_WRM_02'); locked = false; overview(); }
  }
  gsap.fromTo(dots, { scale: 0 }, { scale: 1, stagger: 0.12, duration: 0.45, ease: 'back.out(2)', clearProps: 'transform' });
  overview();
  if (review) return;
  await narrate('M3_WRM_01'); locked = false;
}

// ----------------------------------------------------------------------
// Station 2: the vitrines – the products of each line stand inside; drag each raw material icon into its vitrine, it drops in as a 3D sample
// ----------------------------------------------------------------------
const VT = { placed: [false, false, false, false] };
const RAW_ICONS = [ // inline icons: cardboard, miscanthus, recycled paper, tree
  '<svg viewBox="0 0 48 48"><path d="M6 17l18-8 18 8v20l-18 8-18-8z"/><path d="M6 17l18 8 18-8M24 25v20M15 13l18 8"/></svg>',
  '<svg viewBox="0 0 48 48"><path d="M24 45V6M17 45c0-13 1-23 7-32M31 45c0-13-1-23-7-32"/><path d="M24 30c-7-1-11-5-13-12M24 22c7-1 11-5 13-12M24 16c-4-1-6-3-7-7"/></svg>',
  '<svg viewBox="0 0 48 48"><path d="M12 5h17l9 9v29H12z"/><path d="M29 5v9h9"/><path d="M19 31a6 6 0 1 0 2-7M21 20v4h-4"/></svg>',
  '<svg viewBox="0 0 48 48"><path d="M24 4l12 17h-6l9 13H9l9-13h-6z"/><path d="M24 34v10M17 44h14"/></svg>',
];
function showSample(i, on, anim = true) {
  const g = SAMPLES[i]; gsap.killTweensOf(g.position); gsap.killTweensOf(g.scale);
  g.position.y = FLOOR_Z; g.scale.setScalar(1); g.visible = on;
  if (on && anim) { gsap.fromTo(g.position, { y: FLOOR_Z + 0.55 }, { y: FLOOR_Z, duration: 0.8, ease: 'bounce.out' }); gsap.fromTo(g.scale, { x: 0.35, y: 0.35, z: 0.35 }, { x: 1, y: 1, z: 1, duration: 0.5, ease: 'power2.out' }); }
}
const vitClose = (i) => sideView(bw(VIT_X[i], 5.62, 0.86), new V3(0, 0.2, 1), 1.5, 0.2);
async function vitEnter(fly, review = false) {
  for (let i = 0; i < 4; i++) showSample(i, VT.placed[i], false);
  await fly; if (station !== 'vitrines') return;
  mode = 'close'; closeClick = null; closeHover = null; closeUI.dataset.fb = 'top';
  hint(T.M3_VIT_Q, T.M3_VIT_HINT);
  let locked = !review, sel = null;
  const zones = VIT_X.map((x, i) => { // drop zones over the glass, line name on top
    const [x0, y0] = toStage(bw(x - 0.37, 5.49, 1.8)), [x1, y1] = toStage(bw(x + 0.37, 5.49, 0.3));
    const z = el('div', 'm3drop'); z.dataset.i = i; Object.assign(z.style, { left: x0 + 'px', top: y0 + 'px', width: x1 - x0 + 'px', height: y1 - y0 + 'px' });
    const lab = el('div', 'm3line', LINES3[i].id); lab.style.background = LINES3[i].col; z.append(lab);
    const tg = el('p', 'm3tag'); z.append(tg); closeUI.append(z);
    if (VT.placed[i]) { z.classList.add('ok'); tg.textContent = T[LINES3[i].tag]; }
    return z;
  });
  const bar = el('div', 'm3bar'); bar.append(el('small', null, T.M3_VIT_BAR)); const row = el('div', 'm3icons'); bar.append(row); closeUI.append(bar);
  if (VT.placed.every(Boolean)) bar.style.display = 'none';
  const card = el('div', 'rulescard m3card m3vcard'); card.style.display = 'none'; closeUI.append(card);
  const order = [2, 0, 3, 1];
  const tiles = order.map((i) => { const b = el('button', 'm3icon'); b.dataset.i = i; b.innerHTML = RAW_ICONS[i]; b.append(el('span', null, T[LINES3[i].raw])); if (VT.placed[i]) b.classList.add('used'); row.append(b); return b; });
  const back = () => { stopNarration(); feedback(null); done.add('vitrines'); leaveObject('vitrines'); };
  const overlay = (on) => { for (const e of [...zones, bar]) { e.style.pointerEvents = on ? '' : 'none'; gsap.to(e, { opacity: on ? 1 : 0, duration: 0.3 }); } };
  async function place(i, zi, from) {
    tiles.forEach((c) => c.classList.remove('sel')); sel = null;
    if (VT.placed[zi]) return;
    if (i !== zi) {
      feedback(T.UI_NOT_QUITE, [T.M3_VIT_NO.replace('{line}', LINES3[zi].id)], 'bad');
      gsap.fromTo(zones[zi], { x: -8 }, { x: 0, duration: 0.45, ease: 'elastic.out(1, 0.3)', clearProps: 'transform' });
      return;
    }
    locked = true; feedback(null); VT.placed[i] = true; const tile = tiles.find((c) => +c.dataset.i === i); tile.classList.add('used');
    const [tx, ty] = toStage(bw(VIT_X[i], VY3 - 0.02, FLOOR_Z + 0.3)); // the icon slips into the vitrine, the camera follows it
    const fx = from || (() => { const r = tile.getBoundingClientRect(), s = stage.getBoundingClientRect(), f = domScale(); return [(r.left + r.width / 2 - s.left) / f, (r.top + r.height / 2 - s.top) / f]; })();
    const ic = el('div', 'm3fly'); ic.innerHTML = RAW_ICONS[i]; Object.assign(ic.style, { left: fx[0] + 'px', top: fx[1] + 'px' }); closeUI.append(ic);
    gsap.to(ic, { left: tx, top: ty, scale: 0.4, opacity: 0, duration: 0.6, ease: 'power2.in', onComplete: () => ic.remove() });
    zones[zi].classList.add('ok'); zones[zi].querySelector('.m3tag').textContent = T[LINES3[i].tag];
    overlay(false);
    await flyTo(vitClose(i), 1.1); if (station !== 'vitrines') return;
    showSample(i, true); await sleep(500); if (station !== 'vitrines') return;
    const L = LINES3[i], h = el('h3'); const dot = el('i', 'm3dot'); dot.style.background = L.col; h.append(dot, L.id);
    card.innerHTML = ''; card.append(el('small', 'm3ok', T.UI_CORRECT), h, el('p', null, T['M3_VIT_OK' + (i + 1)]), el('p', 'm3tagline', T[L.tag]));
    card.style.display = ''; gsap.fromTo(card, { opacity: 0, x: 24, scale: 0.96 }, { opacity: 1, x: 0, scale: 1, duration: 0.4, ease: 'back.out(1.6)', clearProps: 'opacity,transform' });
    hint(L.id, '');
    actions([{ label: T.M3_VIT_BACK, onClick: async () => {
      actions([]); gsap.to(card, { opacity: 0, x: 24, duration: 0.25, onComplete: () => { card.style.display = 'none'; gsap.set(card, { clearProps: 'opacity,transform' }); } });
      await flyTo(vitView(), 1.0); if (station !== 'vitrines') return;
      hint(T.M3_VIT_Q, T.M3_VIT_HINT);
      if (!VT.placed.every(Boolean)) { overlay(true); locked = false; return; }
      bar.style.display = 'none'; for (const z of zones) { z.style.pointerEvents = 'none'; gsap.to(z, { opacity: 1, duration: 0.4 }); }
      if (!review) await narrate('M3_VIT_02');
      actions([{ label: review ? T.UI_BACK : T.UI_CONTINUE, onClick: back }]);
    } }]);
  }
  zones.forEach((z, zi) => z.onclick = () => { if (!locked && sel !== null) place(sel, zi); });
  for (const b of tiles) {
    const i = +b.dataset.i;
    b.onpointerdown = (e) => {
      if (locked || b.classList.contains('used')) return; e.preventDefault();
      const sx = (x) => ptStage(x, 0)[0], sy = (y) => ptStage(0, y)[1];
      const x0 = e.clientX, y0 = e.clientY; let ghost = null, over = null, last = null;
      const move = (ev) => {
        if (!ghost && Math.hypot(ev.clientX - x0, ev.clientY - y0) > 6) { ghost = b.cloneNode(true); ghost.classList.add('m3ghost'); ghost.classList.remove('sel'); closeUI.append(ghost); b.style.opacity = '0.35'; }
        if (!ghost) return; last = [sx(ev.clientX), sy(ev.clientY)]; ghost.style.left = last[0] + 'px'; ghost.style.top = last[1] + 'px';
        ghost.style.display = 'none'; const t = document.elementFromPoint(ev.clientX, ev.clientY); ghost.style.display = '';
        let z = t && t.closest ? t.closest('.m3drop') : null; if (z && z.classList.contains('ok')) z = null;
        if (over && over !== z) over.classList.remove('over'); over = z; if (z) z.classList.add('over');
      };
      const up = () => {
        removeEventListener('pointermove', move); removeEventListener('pointerup', up); b.style.opacity = '';
        if (ghost) { ghost.remove(); if (over) { over.classList.remove('over'); place(i, +over.dataset.i, last); } }
        else { sel = sel === i ? null : i; tiles.forEach((c) => c.classList.toggle('sel', sel === +c.dataset.i)); feedback(null); }
      };
      addEventListener('pointermove', move); addEventListener('pointerup', up);
    };
  }
  gsap.fromTo([...zones, bar], { opacity: 0, y: 10 }, { opacity: 1, y: 0, stagger: 0.08, duration: 0.4, clearProps: 'opacity,transform' });
  if (review) { actions([{ label: T.UI_BACK, onClick: back }]); return; }
  await narrate('M3_VIT_01'); locked = false;
}

// ----------------------------------------------------------------------
// Station 3: the HYGINITY wall – a dispenser comes apart (exploded view); each part stands for one of four reasons
// ----------------------------------------------------------------------
const DW = { opened: new Set() };
async function dispEnter(fly, review = false) {
  await fly; if (station !== 'dispwall') return;
  mode = 'close'; closeHover = null; closeClick = null;
  const left = () => T.M3_HYG_OPEN.replace('{n}', String(DW.opened.size));
  hint(T.M3_HYG_Q, T.M3_HYG_HINT);
  swapDispenser(true); await explode(true); if (station !== 'dispwall') return;
  const card = el('div', 'm3reason m3side'); card.style.display = 'none'; closeUI.append(card);
  let locked = !review, finished = false;
  const back = () => { stopNarration(); done.add('dispwall'); leaveObject('dispwall', async () => { markPart(-1); await explode(false, 0.9); swapDispenser(false); }); };
  const badges = XP.parts.map((p, k) => {
    const r = XP_REASON[k], b = new THREE.Box3().setFromObject(p); const [sx, sy] = toStage(new V3((b.min.x + b.max.x) / 2, b.max.y + 0.03, (b.min.z + b.max.z) / 2));
    const e = el('button', 'm3num', String(r + 1).padStart(2, '0')); Object.assign(e.style, { left: sx + 'px', top: sy + 'px' }); closeUI.append(e);
    if (DW.opened.has(r)) e.classList.add('open');
    e.onclick = () => open(k); return e;
  });
  const hit = () => { for (let k = 0; k < 4; k++) if (ray.intersectObjects(XP.meshes[k]).length) return k; return -1; };
  closeHover = () => !locked && hit() >= 0;
  closeClick = () => { const k = hit(); if (k >= 0) open(k); };
  async function open(k) {
    if (locked) return;
    const r = XP_REASON[k]; markPart(k);
    XP.parts.forEach((p, j) => gsap.to(p.position, { y: j === k ? 0.025 : 0, duration: 0.35, ease: 'power2.out' }));
    badges.forEach((b, j) => b.classList.toggle('sel', j === k)); badges[k].classList.add('open');
    card.innerHTML = ''; card.append(el('small', null, `${String(r + 1).padStart(2, '0')} · ${T['M3_HYG_P' + (r + 1)]}`), el('h3', null, T['M3_HYG_H' + (r + 1)]), el('b', null, T['M3_HYG_S' + (r + 1)]), el('p', null, T['M3_HYG_T' + (r + 1)]));
    card.style.display = ''; gsap.fromTo(card, { opacity: 0, x: 20 }, { opacity: 1, x: 0, duration: 0.4, clearProps: 'opacity,transform' });
    DW.opened.add(r); hint(T.M3_HYG_Q, left());
    if (!review && DW.opened.size === 4 && !finished) { finished = true; locked = true; await sleep(2500); await narrate('M3_HYG_02'); locked = false; actions([{ label: T.UI_CONTINUE, onClick: back }]); }
  }
  gsap.fromTo(badges, { scale: 0 }, { scale: 1, stagger: 0.1, duration: 0.4, ease: 'back.out(2)', clearProps: 'transform' });
  if (review) { actions([{ label: T.UI_BACK, onClick: back }]); return; }
  await narrate('M3_HYG_01'); locked = false;
}

// ----------------------------------------------------------------------
// Station 4: the strategy table – the brochures of the four lines lie side by side; a customer request comes in as a flyer: pick the brochure
// ----------------------------------------------------------------------
const SITS = [{ q: 'M3_TAB_Q1', ok: 2, fb: 'M3_TAB_F1' }, { q: 'M3_TAB_Q2', ok: 3, fb: 'M3_TAB_F2' }, { q: 'M3_TAB_Q3', ok: 1, fb: 'M3_TAB_F3' }, { q: 'M3_TAB_Q4', ok: 0, fb: 'M3_TAB_F4' }];
async function tableEnter(fly, review = false) {
  resetBros();
  await fly; if (station !== 'table') return;
  mode = 'close'; closeClick = null; closeHover = null; closeUI.dataset.fb = 'side';
  sharpBros();
  const back = () => { stopNarration(); feedback(null); done.add('table'); leaveObject('table', async () => { if (FLY.mesh) await dropFlyer(FLY.mesh); resetBros(); }); };
  let s = 0, locked = true, hov = -1;
  const rings = BROS.map(() => { const r = el('div', 'm3ring'); closeUI.append(r); return r; });
  const placeRing = (i) => { const b = new THREE.Box3().setFromObject(BROS[i]); const pts = [[b.min.x, b.min.z], [b.max.x, b.min.z], [b.min.x, b.max.z], [b.max.x, b.max.z]].map(([x, z]) => toStage(new V3(x, b.max.y, z)));
    const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]); Object.assign(rings[i].style, { left: Math.min(...xs) - 10 + 'px', top: Math.min(...ys) - 10 + 'px', width: Math.max(...xs) - Math.min(...xs) + 20 + 'px', height: Math.max(...ys) - Math.min(...ys) + 20 + 'px' }); };
  const hit = () => { for (let i = 0; i < 4; i++) if (ray.intersectObjects(broMeshes[i]).length) return i; return -1; };
  closeHover = () => { const i = locked ? -1 : hit(); if (i !== hov) { if (hov >= 0) liftBro(hov, false); hov = i; if (i >= 0) liftBro(i, true); } return i >= 0; };
  closeClick = () => { const i = hit(); if (i >= 0) choose(i); };
  async function show() {
    hint(T.M3_TAB_Q, T.M3_TAB_HINT);
    const g = makeFlyer(s);
    gsap.fromTo(g.position, { y: FLY.z + 0.35, x: g.position.x - 0.05 }, { y: FLY.z, x: g.position.x, duration: 0.7, ease: 'power2.out' });
    gsap.fromTo(g.rotation, { y: 0.25 }, { y: -0.015, duration: 0.7, ease: 'power2.out' });
    await sleep(700);
  }
  async function choose(i) {
    if (locked) return; locked = true; const S_ = SITS[s], ok = i === S_.ok;
    if (hov >= 0) { liftBro(hov, false); hov = -1; }
    gsap.to(BROS[S_.ok].position, { y: BROS[S_.ok].userData.base.y + 0.02, duration: 0.3 });
    gsap.to(BROS[S_.ok].userData.top.material, { emissiveIntensity: 0.12, duration: 0.3 });
    placeRing(S_.ok); rings[S_.ok].className = 'm3ring ok';
    if (!ok) { placeRing(i); rings[i].className = 'm3ring bad'; const p = BROS[i].position, x0 = BROS[i].userData.base.x; gsap.fromTo(p, { x: x0 - 0.008 }, { x: x0, duration: 0.5, ease: 'elastic.out(1, 0.3)' }); }
    feedback(ok ? T.M3_TAB_RIGHT.replace('{line}', LINES3[S_.ok].id) : T.M3_TAB_BETTER.replace('{line}', LINES3[S_.ok].id), [T[S_.fb]], ok ? 'ok' : 'bad');
    await sleep(3400); if (station !== 'table') return;
    feedback(null); rings.forEach((r) => { r.className = 'm3ring'; });
    gsap.to(BROS[S_.ok].position, { y: BROS[S_.ok].userData.base.y, duration: 0.3 }); gsap.to(BROS[S_.ok].userData.top.material, { emissiveIntensity: 0, duration: 0.3 });
    s++;
    if (s < SITS.length) { await dropFlyer(FLY.mesh); if (station !== 'table') return; await show(); locked = false; }
    else { if (!review) await narrate('M3_TAB_02'); actions([{ label: review ? T.UI_BACK : T.UI_CONTINUE, onClick: back }]); }
  }
  if (review) actions([{ label: T.UI_BACK, ghost: true, onClick: back }]);
  await show(); if (station !== 'table') return;
  if (!review) await narrate('M3_TAB_01');
  locked = false;
}

// ----------------------------------------------------------------------
// Station 5: knowledge check as a showroom tour – at six exhibits a shelf talker makes a claim: true or false?
// ----------------------------------------------------------------------
const STMT_OK = [1, 2, 5]; // statements 1..6 that are true
const vitStop = (i) => () => sideView(bw(VIT_X[i], 5.62, 1.05), new V3(0, 0.14, 1), 1.3, 0.2);
const dispStop = (y) => () => sideView(bw(0.22, y, 1.5), new V3(1, 0.14, 0.32), 0.95, 0.18);
const TOUR = [ // statement, camera, where the talker hangs
  { k: 4, view: vitStop(3), at: () => bw(VIT_X[3] + 0.39, 5.47, 1.12) },
  { k: 1, view: vitStop(2), at: () => bw(VIT_X[2] + 0.39, 5.47, 1.12) },
  { k: 2, view: vitStop(1), at: () => bw(VIT_X[1] + 0.39, 5.47, 1.12) },
  { k: 3, view: vitStop(0), at: () => bw(VIT_X[0] + 0.39, 5.47, 1.12) },
  { k: 5, view: dispStop(2.45), at: () => bw(0.2, 2.64, 1.55) },
  { k: 6, view: dispStop(3.86), at: () => bw(0.25, 4.06, 1.6) },
];
async function sboardEnter(fly, review = false) {
  await fly; if (station !== 'sboard') return;
  mode = 'close'; closeClick = null; closeHover = null; closeUI.dataset.fb = 'side';
  const back = () => { stopNarration(); feedback(null); done.add('sboard'); leaveObject('sboard'); };
  const answers = {};
  hint(T.M3_BRD_Q, T.M3_BRD_START);
  if (review) actions([{ label: T.UI_BACK, ghost: true, onClick: back }, { label: T.M3_BRD_GO, onClick: () => stop(0) }]);
  else { await narrate('M3_BRD_01'); if (station !== 'sboard') return; actions([{ label: T.M3_BRD_GO, onClick: () => stop(0) }]); }
  async function stop(n) {
    actions([]); closeUI.querySelector('.m3talk')?.remove();
    if (n === 0 && SHEETS.some((S) => S.turned)) { feedback(null); hint(T.M3_BRD_Q, ''); for (let i = 0; i < 6; i++) { turnSheet(i, false, PIN_COL.none); await sleep(150); } await sleep(1300); if (station !== 'sboard') return; }
    const S = TOUR[n]; hint(T.M3_BRD_Q, T.M3_BRD_STOP.replace('{i}', String(n + 1)));
    await flyTo(S.view(), n ? 1.2 : 1.5); if (station !== 'sboard') return;
    const [ax, ay] = toStage(S.at());
    const tk = el('div', 'm3talk'); Object.assign(tk.style, { left: ax + 'px', top: ay + 'px' });
    const body = el('div', 'm3talkcard'); body.append(el('small', null, T.M3_BRD_TF), el('p', null, T['M3_BRD_S' + S.k]));
    const btns = el('div', 'm3tf'); const bT = el('button', 'm3tfb', T.M3_BRD_T), bF = el('button', 'm3tfb', T.M3_BRD_F); btns.append(bT, bF); body.append(btns);
    tk.append(body); closeUI.append(tk);
    gsap.fromTo(body, { rotation: -14, opacity: 0, transformOrigin: '0% 0%' }, { rotation: 0, opacity: 1, duration: 0.9, ease: 'elastic.out(1, 0.45)' });
    const answer = (said) => {
      const truth = STMT_OK.includes(S.k), right = said === truth; answers[S.k] = right;
      bT.disabled = bF.disabled = true; (said ? bT : bF).classList.add(right ? 'ok' : 'bad'); body.classList.add(right ? 'ok' : 'bad');
      const r = el('div', 'm3tfres'); r.append(el('b', null, (right ? T.UI_CORRECT : T.UI_NOT_QUITE) + ' – ' + (truth ? T.M3_BRD_ISTRUE : T.M3_BRD_ISFALSE)), el('p', null, T['M3_BRD_C' + S.k]));
      body.append(r); gsap.fromTo(r, { opacity: 0, height: 0 }, { opacity: 1, height: 'auto', duration: 0.4 });
      gsap.fromTo(body, { rotation: right ? 0 : -3 }, { rotation: 0, duration: 0.6, ease: 'elastic.out(1, 0.3)' });
      actions([{ label: n < TOUR.length - 1 ? T.M3_BRD_NEXT : T.M3_BRD_FIN, onClick: () => (n < TOUR.length - 1 ? stop(n + 1) : result()) }]);
    };
    bT.onclick = () => answer(true); bF.onclick = () => answer(false);
  }
  async function result() {
    actions([]); closeUI.querySelector('.m3talk')?.remove(); hint(T.M3_BRD_Q, '');
    await flyTo(sboardView(), 1.5); if (station !== 'sboard') return;
    const right = Object.values(answers).filter(Boolean).length;
    for (let k = 1; k <= 6; k++) { Object.assign(SHEET_BACK[k - 1], { on: true, truth: STMT_OK.includes(k), right: answers[k] !== false }); SHEETS[k - 1].btex.userData.crisp.redraw(); }
    for (let k = 1; k <= 6; k++) { turnSheet(k - 1, true, answers[k] === false ? PIN_COL.bad : PIN_COL.ok); await sleep(380); if (station !== 'sboard') return; }
    await sleep(1100); if (station !== 'sboard') return;
    feedback(right === 6 ? T.UI_CORRECT : T.M3_BRD_SCORE.replace('{n}', String(right)), [right === 6 ? T.M3_BRD_OK : T.M3_BRD_SOL], right >= 5 ? 'ok' : 'bad');
    await sleep(2000);
    actions([{ label: T.M3_BRD_AGAIN, ghost: true, onClick: () => { feedback(null); stop(0); } }, { label: review ? T.UI_BACK : T.UI_CONTINUE, onClick: back }]);
  }
}

async function moduleEnd3() {
  mode = 'busy'; hint(null); keys.clear();
  const card = el('div'); card.id = 'endcard'; card.classList.add('m2end');
  const sat = el('div'); sat.append(el('h3', null, T.M3_END_T)); const ul = el('ul', 'm3endlines');
  for (const L of LINES3) { const li = el('li'); const dot = el('i'); dot.style.background = L.col; li.append(dot, el('b', null, L.id), el('span', null, T[L.tag])); ul.append(li); }
  sat.append(ul); card.append(sat); closeUI.append(card);
  gsap.fromTo(card, { opacity: 0, scale: 0.96, xPercent: -50, yPercent: -50 }, { opacity: 1, scale: 1, xPercent: -50, yPercent: -50, duration: 0.5, ease: 'power2.out' });
  gsap.fromTo(ul.children, { opacity: 0, x: 16 }, { opacity: 1, x: 0, stagger: 0.7, delay: 1.0, duration: 0.5, clearProps: 'opacity,transform' });
  await narrate('M3_END_01');
  actions([{ label: T.UI_CONTINUE, onClick: async () => {
    actions([]); await new Promise((res) => gsap.to(card, { opacity: 0, duration: 0.4, onComplete: res })); card.remove();
    gsap.to(NS.DOR_leaf.rotation, { y: -1.35, duration: 1.8, ease: 'power2.inOut' }); R.doorOpen = true;
    mode = 'room'; updateRing(); hint(T.UI_DOOR_OPEN);
  } }]);
}

// ======================================================================
// Module 4 · Satino Showroom (concept Module 4: services and the cycle): the fifth baked room, house slot 4 (upstairs, above room 3)
// ======================================================================
const C4 = SLOTS[4][0], Y4 = SLOTS[4][1];
const b4 = (x, y, z) => new V3(C4 + x, Y4 + z, -y); // Blender -> three.js for this room
const [showGltf, showLm] = await Promise.all([loadModel('models/showroom.glb'), texLoader.loadAsync('models/showroom_lm.webp')]);
showLm.flipY = false; showLm.colorSpace = THREE.SRGBColorSpace; showLm.channel = 1;
const ENV_BOX_4 = { min: new V3(C4, Y4, -6), max: new V3(C4 + 8, Y4 + 3, 0), pos: new V3(C4 + 4, Y4 + 1.3, -3) };
const N4 = {};
SURF.M_map_top = { r: 0.3, env: 0.5 };
const SRV_NAMES = [1, 2, 3, 4, 5, 6].map((k) => T['M4_SRV_N' + k]);
const srvLabelTex = (k) => canvasTex(500, 160, (g, w, h) => { g.fillStyle = '#fbfaf7'; g.fillRect(0, 0, w, h); g.fillStyle = PINK; g.font = '700 58px "Restart Hard"'; g.fillText('0' + k, 26, 98); g.fillStyle = '#2b2b2b'; g.font = '700 50px "Restart Hard"'; wrapText(g, SRV_NAMES[k - 1], 122, 68, w - 140, 54); }, true);
const ch4Tex = canvasTex(1420, 780, (g, w, h) => {
  g.fillStyle = '#fbfaf7'; g.fillRect(0, 0, w, h);
  g.fillStyle = PINK; g.font = '700 54px "Restart Hard"'; g.fillText(T.M4_CH_T.toUpperCase(), 90, 190);
  g.fillStyle = '#1d1d1b'; g.font = '700 118px "Restart Hard"'; g.fillText(T.M4_CH_H, 90, 340);
  g.fillStyle = '#4a4a48'; g.font = '400 48px "Restart Hard"'; wrapText(g, T.M4_CH_S, 90, 450, w - 180, 64);
  g.fillStyle = PINK; g.fillRect(90, 640, 160, 10);
}, true);
const bakedMats4 = [];
showGltf.scene.position.set(C4, Y4, 0);
showGltf.scene.traverse((o) => {
  N4[o.name] = o; if (!o.isMesh) return;
  const m = o.material, n = o.name;
  if (n === 'LNG_screen_print') { o.material = new THREE.MeshBasicMaterial({ color: '#0d0e10' }); return; }
  if (!o.geometry.attributes.uv1) return;
  let map = null, white = false;
  const sl = n.match(/^SRV_label_(\d)_print$/);
  if (sl) { map = srvLabelTex(+sl[1]); white = true; }
  else if (n === 'CH4_print') { map = ch4Tex; white = true; }
  if (map) { map.flipY = false; map.needsUpdate = true; }
  o.material = bakedMat(m, showLm, map, white, ENV_BOX_4); bakedMats4.push(o.material);
});
scene.add(showGltf.scene);
showGltf.scene.updateMatrixWorld(true);
await breathe();
const doorLight4 = doorLight.clone(); doorLight4.position.x += C4; doorLight4.position.y += Y4; scene.add(doorLight4);
const roomEnv4 = captureRoom(showGltf.scene, [], ENV_BOX_4, [0.33, 0.31, 0.29], [0.29, 0.28, 0.26]);
for (const mt of bakedMats4) { mt.envMap = roomEnv4; mt.envMapIntensity = mt.userData.env; mt.needsUpdate = true; }
const showMeshes = (prefixes) => objMeshesIn(showGltf.scene, prefixes);
await breathe();
const LIVE4 = new THREE.Group(); LIVE4.name = 'LIVE4'; showGltf.scene.add(LIVE4);
const lmat4 = (o = {}) => new THREE.MeshStandardMaterial({ roughness: 0.75, metalness: 0, envMap: roomEnv4, envMapIntensity: 0.85, ...o });
const NAV_SHOWROOM = { rects: [[0, 1.45, 0.55, 2.45], [2.55, 4.85, 1.8, 4.1], [5.8, 7.4, 3.5, 4.4], [0.4, 5.85, 4.95, 6]], circles: [] };

// ---------- Station 1: six podiums rise out of the floor, one after another; each carries an object for one service ----------
const SRV_X = [0.78, 1.73, 2.68, 3.63, 4.58, 5.53], SRV_Y = 5.32, POD_H = 0.92;
const PODS = SRV_X.map((x, i) => {
  const g = new THREE.Group(); g.position.copy(lp(x, SRV_Y, -POD_H - 0.02)); LIVE4.add(g);
  const col = new THREE.Mesh(roundBox(0.56, POD_H, 0.56, 0.02, 10), lmat4({ color: '#f6f4f0', roughness: 0.45 })); col.position.y = POD_H / 2; g.add(col);
  const rim = new THREE.Mesh(roundBox(0.58, 0.035, 0.58, 0.012, 6), lmat4({ color: PINK, roughness: 0.4 })); rim.position.y = POD_H - 0.02; g.add(rim);
  const top = new THREE.Mesh(roundBox(0.54, 0.02, 0.54, 0.008, 6), lmat4({ color: '#ffffff', roughness: 0.3 })); top.position.y = POD_H + 0.002; g.add(top);
  const num = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.16), new THREE.MeshBasicMaterial({ transparent: true, map: canvasTex(128, 128, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = PINK; c.font = '700 84px "Restart Hard"'; c.textAlign = 'center'; c.fillText(String(i + 1), w / 2, 98); }, true) }));
  num.position.set(0, POD_H - 0.25, 0.2805); g.add(num);
  const item = new THREE.Group(); item.position.y = POD_H + 0.015; g.add(item);
  g.visible = false;
  return { g, item, up: false };
});
const podMeshes = PODS.map((P) => { const out = []; P.g.traverse((o) => { if (o.isMesh) out.push(o); }); return out; });
// the six photoreal objects (AI models from reference sheets) are put on their podiums further down, once aiModel is defined
const LAMP_POOL = canvasTex(256, 256, (g, w, h) => { const q = g.createRadialGradient(w / 2, h * 0.52, 0, w / 2, h * 0.52, w / 2); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(0.45, 'rgba(255,255,255,0.62)'); q.addColorStop(0.8, 'rgba(255,255,255,0.13)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, w, h); }, true);
const LAMP_BEAM = canvasTex(8, 256, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, 'rgba(255,255,255,0.9)'); q.addColorStop(0.35, 'rgba(255,255,255,0.3)'); q.addColorStop(0.68, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, w, h); }, true); // fades out before it reaches the wall, so no edge shows
const podView = (i) => sideView(b4(SRV_X[i], SRV_Y, POD_H + 0.14), new V3(0.12, 0.38, 1), 0.85, 0.24);
const srvView = () => ({ target: b4(3.15, 5.0, 1.27), dir: new V3(0, 0.62, 1).normalize(), up: UP, dist: 24, fov: fovFor(3.45) });
const SV = { opened: new Set(), heard: new Set() };
// each service has its spotlight on the track: once its text has been heard, the lamp warms up and lights the sign on the wall
const LAMPS = [1, 2, 3, 4, 5, 6].map((k) => {
  const sign = N4[`SRV_label_${k}_print`], spot = N4['SRV_spot_' + k], g = new THREE.Group(); scene.add(g);
  const c = new THREE.Box3().setFromObject(sign).getCenter(new V3()), from = new THREE.Box3().setFromObject(spot).getCenter(new V3());
  sign.material = sign.material.clone(); sign.material.onBeforeCompile = (sh, r) => { patchBaked.call(sign.material, sh, r); textBias(sh, sign.material); }; const base = sign.material.color.clone();
  sign.material.emissiveMap = sign.material.map; sign.material.emissive = new THREE.Color('#fff1dc'); sign.material.emissiveIntensity = 0;
  const add = (o) => Object.assign(o, { transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 1.0), new THREE.MeshBasicMaterial(add({ map: LAMP_POOL, color: '#ffe3bd' }))); pool.position.set(c.x, c.y - 0.03, c.z + 0.004); pool.renderOrder = 2; g.add(pool); // pool of light on the wall around the sign
  const dir = c.clone().add(new V3(0, 0.06, 0)).sub(from), len = dir.length(), cone = new THREE.CylinderGeometry(0.045, 0.3, len, 40, 1, true); cone.translate(0, -len / 2, 0);
  const beam = new THREE.Mesh(cone, new THREE.MeshBasicMaterial(add({ map: LAMP_BEAM, color: '#ffe9cb', side: THREE.DoubleSide }))); beam.position.copy(from); beam.quaternion.setFromUnitVectors(new V3(0, -1, 0), dir.clone().normalize()); g.add(beam);
  const lens = new THREE.Sprite(new THREE.SpriteMaterial(add({ map: LAMP_POOL, color: '#fff0d8' }))); lens.scale.setScalar(0.34); lens.position.copy(from).addScaledVector(dir.clone().normalize(), 0.09); g.add(lens);
  g.visible = false; const st = { v: 0 };
  const set = (v) => { st.v = v; g.visible = v > 0.002; pool.material.opacity = 0.5 * v; beam.material.opacity = 0.2 * v; lens.material.opacity = 0.95 * v; sign.material.emissiveIntensity = 0.45 * v; const warm = 1 - v; pool.material.color.setRGB(1, 0.89 - 0.12 * warm, 0.74 - 0.25 * warm); };
  return { on: false, st, set };
});
function lamp(i, on, now = false) { // warms up like a real lamp, never pops
  const L = LAMPS[i]; if (L.on === on && !now) return; L.on = on; gsap.killTweensOf(L.st);
  if (now) { L.set(on ? 1 : 0); return; }
  if (on) gsap.timeline().to(L.st, { v: 0.45, duration: 0.6, ease: 'power2.in', onUpdate: () => L.set(L.st.v) }).to(L.st, { v: 1, duration: 0.5, ease: 'sine.out', onUpdate: () => L.set(L.st.v) });
  else gsap.to(L.st, { v: 0, duration: 0.7, ease: 'power2.out', onUpdate: () => L.set(L.st.v) });
}
function raisePod(i, dur = 1.4) {
  const P = PODS[i]; P.g.visible = true; P.up = true;
  return new Promise((res) => gsap.to(P.g.position, { y: 0, duration: dur, ease: 'power2.out', onComplete: res }));
}
function lowerPods() { PODS.forEach((P) => { gsap.killTweensOf(P.g.position); P.g.position.y = -POD_H - 0.02; P.g.visible = false; P.up = false; P.item.rotation.y = 0; }); SV.heard.clear(); LAMPS.forEach((_, i) => lamp(i, false, true)); }
async function srvEnter(fly, review = false) {
  await fly; if (station !== 'services') return;
  mode = 'close'; closeClick = null; closeHover = null; closeUI.dataset.fb = 'side';
  const back = () => { stopNarration(); feedback(null); done.add('services'); leaveObject('services'); };
  const left = () => T.M4_SRV_OPEN.replace('{n}', String(SV.opened.size));
  hint(T.M4_SRV_Q, T.M4_SRV_HINT);
  const badge = el('div', 'm4num'); closeUI.append(badge);
  const placeBadge = (i) => { const [x, y] = toStage(b4(SRV_X[i], SRV_Y - 0.28, POD_H + 0.35)); Object.assign(badge.style, { left: x + 'px', top: y + 'px', display: 'flex' }); badge.textContent = String(i + 1); };
  // every service that was heard gets a small speaker badge on its podium: click it (or the sign on the wall) to listen again
  const again = PODS.map((_, i) => { const b = el('div', 'm4again'); b.innerHTML = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4.5 4.5 0 0 1 0 6M18.2 6.5a8 8 0 0 1 0 11"/></svg>'; closeUI.append(b); return b; });
  const badges = (show) => again.forEach((b, i) => { const on = show && SV.heard.has(i); b.style.display = on ? 'flex' : 'none'; if (on) { const [x, y] = toStage(b4(SRV_X[i], SRV_Y - 0.285, POD_H - 0.42)); Object.assign(b.style, { left: x + 'px', top: y + 'px' }); } });
  let next = SV.opened.size, busy = true;
  SV.heard.forEach((i) => lamp(i, true)); badges(true);
  for (let i = 0; i < next; i++) if (!PODS[i].up) { PODS[i].g.visible = true; PODS[i].g.position.y = 0; PODS[i].up = true; }
  const intro = narrate('M4_SRV_01'); // also when a finished station is opened again
  if (next < 6) { await raisePod(next); if (station !== 'services') return; }
  if (!review) await intro; if (station !== 'services') return;
  busy = false; if (next < 6) placeBadge(next);
  const hit = () => { let best = -1, d = 1e9; for (let i = 0; i < 6; i++) { if (!PODS[i].up) continue; const h = ray.intersectObjects([...podMeshes[i], N4[`SRV_label_${i + 1}_print`]], false); if (h.length && h[0].distance < d) { d = h[0].distance; best = i; } } return best; };
  closeHover = () => { const i = busy ? -1 : hit(); return i >= 0 && (i === next || SV.opened.has(i)); };
  closeClick = async () => {
    const i = hit(); if (busy || i < 0 || (i !== next && !SV.opened.has(i))) return;
    busy = true; badge.style.display = 'none'; badges(false); actions([]); stopNarration(); feedback(null);
    await flyTo(podView(i), 1.1); if (station !== 'services') return;
    const spin = gsap.to(PODS[i].item.rotation, { y: '+=' + Math.PI * 2, duration: 14, ease: 'none', repeat: -1 });
    const card = el('div', 'm4card'); card.append(el('small', null, `0${i + 1} · ${T.M4_SRV_SVC}`), el('h3', null, SRV_NAMES[i]), el('p', null, T['M4_SRV_T' + (i + 1)])); closeUI.append(card);
    gsap.fromTo(card, { opacity: 0, x: 30 }, { opacity: 1, x: 0, duration: 0.45, ease: 'power2.out' });
    SV.opened.add(i); hint(T.M4_SRV_Q, left());
const said = 'M4_SRV_T' + (i + 1), first = !SV.heard.has(i), talk = NOT_RECORDED.has(said) ? sleep(2500) : narrate(said); // the speaker reads the card
    if (first) { await talk; if (station !== 'services') return; } // listening again can be left at any time
    SV.heard.add(i);
    actions([{ label: next < 6 && i === next && i < 5 ? T.M4_SRV_NEXT : T.M4_SRV_BACK, onClick: async () => {
      actions([]); stopNarration(); spin.kill(); gsap.to(PODS[i].item.rotation, { y: 0, duration: 0.6 }); card.remove();
      await flyTo(srvView(), 1.1); if (station !== 'services') return;
      lamp(i, true); badges(true); // back in the overview: the lamp of this service warms up and lights its sign
      if (i === next) { next++; await sleep(700); if (station !== 'services') return; }
      if (next < 6 && !PODS[next].up) { await raisePod(next); if (station !== 'services') return; }
      if (next < 6) { placeBadge(next); hint(T.M4_SRV_Q, left()); busy = false; return; }
      if (!review && !SV.finished) { SV.finished = true; busy = false; const end = narrate('M4_SRV_02'); await end; if (station !== 'services' || busy) return; }
      busy = false; actions([{ label: review ? T.UI_BACK : T.UI_CONTINUE, onClick: back }]);
    } }]);
  };
  if (next >= 6) actions([{ label: review ? T.UI_BACK : T.UI_CONTINUE, onClick: back }]);
  else if (review) actions([{ label: T.UI_BACK, ghost: true, onClick: back }]);
}

// ---------- Station 2: the cycle on a holographic terrain map – five detailed miniatures are dragged into their places along the road ----------
const MAP_C = { x: 3.7, y: 2.95, z: 0.761, r: 0.84 };
const LOOP_SLOTS = [[-0.36, 0.6], [0.34, 0.38], [-0.26, 0.02], [0.36, -0.3], [-0.1, -0.64]]; // map units (x east, y north) from the centre, north = back of the room
const LP = { placed: [false, false, false, false, false], drag: null, off: null, insp: null, rot: null, trails: [] };
const MAP_O = lp(MAP_C.x, MAP_C.y, MAP_C.z); // centre of the table top (room 4 local)
showGltf.scene.traverse((o) => { if (o.name.startsWith('MAP_projector_2')) o.traverse(retire); }); // the front projector would stand where the miniatures wait
const mapL = (mx, my, h = 0) => new V3(MAP_O.x + mx * MAP_C.r, MAP_O.y + h, MAP_O.z - my * MAP_C.r);
const smoothR = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const texN = (w, h, draw, rep = null) => { const t = canvasTex(w, h, draw, true); t.userData.redraw = t.userData.crisp.redraw; t.userData.crisp = null; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); } return t; };
const seeded = (s0) => { let s = s0; return () => ((s = (s * 16807) % 2147483647) / 2147483647); };
function grain(g, w, h, a = 0.06, n = 0.5, seed = 3) { // fine speckle so no surface looks like flat plastic
  const r = seeded(seed), id = g.getImageData(0, 0, w, h), d = id.data;
  for (let i = 0; i < d.length; i += 4) { const v = (r() - 0.5) * 255 * a * (r() < n ? 1 : 0.4); d[i] += v; d[i + 1] += v; d[i + 2] += v; }
  g.putImageData(id, 0, 0);
}

// ---- the terrain: relief with mountains, a river, lakes, forest and fields; the road winds from north to south ----
await breathe();
const TER = (() => {
  const hash = (x, y) => { let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967295; };
  const vn = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
  const fbm = (x, y, o = 5) => { let s = 0, a = 0.5, f = 1; for (let i = 0; i < o; i++) { s += a * vn(x * f + i * 17.3, y * f - i * 9.1); f *= 2.03; a *= 0.5; } return s; };
  const ridge = (x, y, o = 5) => { let s = 0, a = 0.5, f = 1; for (let i = 0; i < o; i++) { const n = 1 - Math.abs(2 * vn(x * f + i * 31.7, y * f + i * 5.3) - 1); s += a * n * n; f *= 2.1; a *= 0.5; } return s; };
  const MS = MAP_C.r, WATER = 0.009, ROADH = 0.016;
  const curve2 = (pts, n) => new THREE.CatmullRomCurve3(pts.map(([x, y]) => new V3(x, y, 0)), false, 'centripetal').getSpacedPoints(n).map((p) => [p.x, p.y]);
  const ROAD = curve2([[-0.64, 0.77], [-0.5, 0.7], LOOP_SLOTS[0], [0.0, 0.57], LOOP_SLOTS[1], [0.14, 0.17], LOOP_SLOTS[2], [0.04, -0.15], LOOP_SLOTS[3], [0.22, -0.5], LOOP_SLOTS[4], [-0.2, -0.8], [-0.12, -0.995]], 360);
  const RIVER = curve2([[-1.05, 0.38], [-0.7, 0.36], [-0.5, 0.27], [-0.2, 0.27], [0.05, 0.25], [0.3, 0.12], [0.6, 0.1], [0.85, 0.2], [1.05, 0.16]], 160);
  const MNT = [[0.62, 0.55, 0.34, 0.088], [-0.62, -0.5, 0.3, 0.07], [0.74, -0.22, 0.2, 0.05], [-0.74, 0.55, 0.2, 0.055], [0.12, 0.86, 0.16, 0.035], [0.62, -0.78, 0.16, 0.03]];
  const LAKES = [[0.52, -0.64, 0.1], [-0.6, -0.12, 0.075], [0.74, 0.3, 0.06], [-0.42, -0.86, 0.055]];
  const segDist = (pl, x, y) => { let best = 1e9; for (let i = 1; i < pl.length; i++) { const [ax, ay] = pl[i - 1], [bx, by] = pl[i], dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (l2 || 1))), ex = ax + t * dx - x, ey = ay + t * dy - y, d = ex * ex + ey * ey; if (d < best) best = d; } return Math.sqrt(best); };
  // distances on a coarse grid (cheap), heights on a fine grid
  const GC = 161, dRoadG = new Float32Array(GC * GC), dRivG = new Float32Array(GC * GC);
  for (let j = 0; j < GC; j++) for (let i = 0; i < GC; i++) { const x = -1 + 2 * i / (GC - 1), y = -1 + 2 * j / (GC - 1); dRoadG[j * GC + i] = segDist(ROAD, x, y); dRivG[j * GC + i] = segDist(RIVER, x, y); }
  const bil = (arr, G, x, y) => { const fx = (x + 1) / 2 * (G - 1), fy = (y + 1) / 2 * (G - 1), i = Math.max(0, Math.min(G - 2, Math.floor(fx))), j = Math.max(0, Math.min(G - 2, Math.floor(fy))), u = Math.min(1, Math.max(0, fx - i)), v = Math.min(1, Math.max(0, fy - j));
    const a = arr[j * G + i], b = arr[j * G + i + 1], c = arr[(j + 1) * G + i], d = arr[(j + 1) * G + i + 1]; return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
  function height(x, y) {
    let h = 0.011 + 0.012 * fbm(x * 2.2 + 5, y * 2.2 - 3) + 0.004 * fbm(x * 9, y * 9, 3);
    for (const [cx, cy, rr, a] of MNT) { const d2 = ((x - cx) ** 2 + (y - cy) ** 2) / (rr * rr); if (d2 < 7) h += 1.45 * a * Math.exp(-d2 * 1.25) * (0.4 + 0.95 * ridge(x * 4.6 + cx * 7, y * 4.6 + cy * 7)); }
    const wr = 1 - smoothR(0.026, 0.07, bil(dRoadG, GC, x, y) * MS);
    let ws = 0; for (const [sx, sy] of LOOP_SLOTS) ws = Math.max(ws, 1 - smoothR(0.095, 0.135, Math.max(Math.abs(x - sx), Math.abs(y - sy)) * MS));
    let wv = 1 - smoothR(0.02, 0.05, bil(dRivG, GC, x, y) * MS);
    for (const [lx, ly, lr] of LAKES) wv = Math.max(wv, 1 - smoothR(-0.02, 0.045, (Math.hypot(x - lx, y - ly) - lr) * MS));
    const free = (1 - wr) * (1 - ws) * (1 - wv);
    h += 0.003 * (ridge(x * 26, y * 26, 3) - 0.35) * free; // small crests everywhere outside road, places and water
    const flat = Math.max(wr, ws); h += (ROADH - h) * flat;
    h += (0.0035 - h) * wv * (1 - ws);
    return [h, wr, wv];
  }
  const G = 361, H = new Float32Array(G * G), WR = new Float32Array(G * G), WV = new Float32Array(G * G);
  for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) { const x = -1 + 2 * i / (G - 1), y = -1 + 2 * j / (G - 1), [h, wr, wv] = height(x, y); H[j * G + i] = h; WR[j * G + i] = wr; WV[j * G + i] = wv; }
  const hAt = (x, y) => bil(H, G, x, y);
  return { G, H, WR, WV, hAt, bil, fbm, vn, ROAD, RIVER, MS, WATER, ROADH, dRiv: (x, y) => bil(dRivG, GC, x, y) };
})();

// colour map: computed once from the relief (fields, forest, rock, sand, shading from the north-west)
const terTex = (() => {
  const S = 1024, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'), id = g.createImageData(S, S), d = id.data;
  const { G, H, WR, WV, bil, fbm, vn, MS, WATER } = TER, e = 2 / (G - 1);
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const C = { bed: [40, 70, 82], sand: [178, 160, 124], mead: [112, 146, 70], field1: [164, 160, 84], field2: [92, 126, 58], field3: [138, 150, 66], forest: [46, 82, 44], forest2: [66, 96, 46], earth: [118, 90, 60], rock: [146, 132, 116], peak: [218, 212, 200], verge: [112, 112, 104], autumn: [150, 104, 48] };
  for (let py = 0; py < S; py++) for (let px = 0; px < S; px++) {
    const x = -1 + 2 * (px + 0.5) / S, y = 1 - 2 * (py + 0.5) / S, o = (py * S + px) * 4;
    if (x * x + y * y > 1.01) { d[o + 3] = 0; continue; }
    const h = bil(H, G, x, y), wr = bil(WR, G, x, y), wv = bil(WV, G, x, y);
    const gx = (bil(H, G, x + e, y) - bil(H, G, x - e, y)) / (2 * e * MS), gy = (bil(H, G, x, y + e) - bil(H, G, x, y - e)) / (2 * e * MS), slope = Math.hypot(gx, gy);
    const n1 = fbm(x * 6 + 2, y * 6 - 1, 4), n2 = fbm(x * 22, y * 22, 3), n3 = vn(x * 13 + 40, y * 13 - 7);
    let col;
    if (h < WATER + 0.0012) col = mix(C.bed, C.sand, smoothR(WATER - 0.004, WATER + 0.0012, h));
    else if (h < 0.022) { const f = n3 < 0.3 ? C.field1 : n3 < 0.55 ? C.mead : n3 < 0.75 ? C.field2 : C.field3; col = mix(f, C.forest, smoothR(0.55, 0.7, n1) * 0.9); }
    else if (h < 0.04) col = mix(n2 > 0.62 ? C.autumn : C.forest2, C.forest, smoothR(0.35, 0.6, n1));
    else if (h < 0.085) col = mix(C.forest, C.earth, smoothR(0.04, 0.062, h + (n2 - 0.5) * 0.012));
    else col = mix(C.rock, C.peak, smoothR(0.09, 0.13, h + (n2 - 0.5) * 0.012));
    if (h >= WATER + 0.0012) col = mix(col, C.rock, smoothR(0.55, 1.1, slope) * 0.8);
    col = mix(col, C.verge, Math.min(1, wr * 1.15) * (1 - wv));
    const sh = Math.max(0, (gx * 0.55 - gy * 0.5) * -1.6 + 0.62) ; // light from the north-west
    const k = (0.5 + 0.62 * Math.min(1.25, sh)) * (0.9 + 0.2 * n2);
    d[o] = Math.min(255, col[0] * k); d[o + 1] = Math.min(255, col[1] * k); d[o + 2] = Math.min(255, col[2] * k); d[o + 3] = 255;
  }
  g.putImageData(id, 0, 0);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = renderer.capabilities.getMaxAnisotropy(); return t;
})();

const MAPG = new THREE.Group(); MAPG.position.copy(MAP_O); LIVE4.add(MAPG); // origin = table centre, x east, -z north, y up
const terUni = { uTime: { value: 0 } };
const mapMesh = (() => {
  const { hAt, MS } = TER, NR = 150, NS = 440, pos = [], uv = [], idx = [];
  pos.push(0, hAt(0, 0), 0); uv.push(0.5, 0.5);
  for (let r = 1; r <= NR; r++) { const rr = r / NR; for (let s = 0; s < NS; s++) { const a = s / NS * Math.PI * 2, x = rr * Math.cos(a), y = rr * Math.sin(a); pos.push(x * MS, hAt(x, y), -y * MS); uv.push((x + 1) / 2, (y + 1) / 2); } }
  for (let s = 0; s < NS; s++) idx.push(0, 1 + s, 1 + (s + 1) % NS);
  for (let r = 1; r < NR; r++) for (let s = 0; s < NS; s++) { const a = 1 + (r - 1) * NS + s, b = 1 + (r - 1) * NS + (s + 1) % NS, c2 = a + NS, d2 = b + NS; idx.push(a, c2, b, b, c2, d2); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({ map: terTex, roughness: 0.92, envMap: roomEnv4, envMapIntensity: 0.35 });
  mat.onBeforeCompile = (sh) => { // glowing contour lines, a faint grid and a slow scan line: the projection look
    sh.uniforms.uTime = terUni.uTime;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vTp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvTp = position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vTp; uniform float uTime;\nfloat tline(float v, float w){ float fw = max(fwidth(v), 1e-4); float d = abs(fract(v - 0.5) - 0.5) / (fw * w); return (1.0 - clamp(d, 0.0, 1.0)) * (1.0 - smoothstep(0.25, 0.6, fw)); }')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float hh = vTp.y; float wet = smoothstep(${(TER.WATER + 0.0006).toFixed(4)}, ${(TER.WATER + 0.002).toFixed(4)}, hh);
        float cl = tline(hh / 0.0042, 1.0) * 0.28 + tline(hh / 0.0168, 1.5) * 0.65;
        float gr = max(tline(vTp.x / 0.07, 1.0), tline(vTp.z / 0.07, 1.0));
        float sq = (vTp.z - (fract(uTime * 0.07) * 2.0 - 1.0) * 0.9) / 0.018; float sc = exp(-sq * sq);
        totalEmissiveRadiance += vec3(0.85, 0.97, 1.0) * cl * wet * 0.55 + vec3(0.3, 0.85, 1.0) * (gr * 0.07 + sc * 0.22);`);
  };
  const m = new THREE.Mesh(geo, mat); m.receiveShadow = true; m.castShadow = true; MAPG.add(m);
  // the cut edge of the slab: earth layers, dark
  const sk = [], skI = [], skUv = []; for (let s = 0; s <= NS; s++) { const a = s / NS * Math.PI * 2, x = Math.cos(a), y = Math.sin(a), h = hAt(x * 0.999, y * 0.999); sk.push(x * MS, h, -y * MS, x * MS, 0.0005, -y * MS); skUv.push(s / NS * 40, h / 0.1, s / NS * 40, 0); }
  for (let s = 0; s < NS; s++) { const a = s * 2; skI.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(sk, 3)); sg.setAttribute('uv', new THREE.Float32BufferAttribute(skUv, 2)); sg.setIndex(skI); sg.computeVertexNormals();
  const strata = texN(64, 256, (g, w, h) => { const r = seeded(5); for (let y = 0; y < h; y++) { const t = y / h, v = 34 + 30 * Math.sin(t * 40 + Math.sin(t * 7) * 3) * 0.3 + r() * 10; g.fillStyle = `rgb(${v + 22},${v + 12},${v})`; g.fillRect(0, y, w, 1); } g.fillStyle = 'rgba(70,120,60,0.9)'; g.fillRect(0, 0, w, 10); });
  strata.wrapS = THREE.RepeatWrapping;
  const skm = new THREE.Mesh(sg, new THREE.MeshStandardMaterial({ map: strata, roughness: 0.95, side: THREE.DoubleSide, envMap: roomEnv4, envMapIntensity: 0.3 })); skm.receiveShadow = true; MAPG.add(skm);
  return m;
})();
// water: rivers and lakes, glossy with a light cyan glow
const waterM = new THREE.Mesh(new THREE.CircleGeometry(MAP_C.r * 0.998, 128), new THREE.MeshPhysicalMaterial({ color: '#3d8fc4', roughness: 0.06, metalness: 0, emissive: '#1c6c9e', emissiveIntensity: 0.55, transparent: true, opacity: 0.88, envMap: roomEnv4, envMapIntensity: 1.4 }));
waterM.rotation.x = -Math.PI / 2; waterM.position.y = TER.WATER; waterM.receiveShadow = true; MAPG.add(waterM);
// the road: asphalt ribbon with white edges and a yellow centre line, lying on the levelled corridor; a bridge where it crosses the river
await breathe();
const ROAD3 = (() => {
  const { ROAD, MS, ROADH } = TER, pts = ROAD.filter(([x, y]) => x * x + y * y < 0.985 * 0.985), W = 0.024, pos = [], uv = [], idx = []; let L = 0;
  for (let i = 0; i < pts.length; i++) {
    const [x, y] = pts[i], [ax, ay] = pts[Math.max(0, i - 1)], [bx, by] = pts[Math.min(pts.length - 1, i + 1)], tx = bx - ax, ty = by - ay, tl = Math.hypot(tx, ty) || 1, nx = -ty / tl, ny = tx / tl;
    if (i) L += Math.hypot(x - pts[i - 1][0], y - pts[i - 1][1]) * MS;
    for (const s of [-1, 1]) { const px = x * MS + nx * W * s, py = y * MS + ny * W * s; pos.push(px, ROADH + 0.0012, -py); uv.push(s < 0 ? 0 : 1, L / 0.16); }
    if (i) { const a = (i - 1) * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
  const tex = texN(128, 512, (g, w, h) => { g.fillStyle = '#3b3e43'; g.fillRect(0, 0, w, h); grain(g, w, h, 0.14, 0.7, 9); g.fillStyle = '#e9e9e4'; g.fillRect(8, 0, 7, h); g.fillRect(w - 15, 0, 7, h); g.fillStyle = '#f2c230'; for (let y = 0; y < h; y += 128) g.fillRect(w / 2 - 4, y + 20, 8, 70); });
  tex.wrapT = THREE.RepeatWrapping;
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.82, envMap: roomEnv4, envMapIntensity: 0.4, polygonOffset: true, polygonOffsetFactor: -2 })); m.receiveShadow = true; MAPG.add(m);
  // bridge
  let bi = 0, bd = 9; pts.forEach(([x, y], i) => { const d = TER.dRiv(x, y); if (d < bd) { bd = d; bi = i; } });
  const [x, y] = pts[bi], [ax, ay] = pts[bi - 3], [bx, by] = pts[bi + 3], ang = Math.atan2(by - ay, bx - ax);
  const br = new THREE.Group(); br.position.set(x * MS, 0, -y * MS); br.rotation.y = ang; MAPG.add(br);
  const conc = lmat4({ color: '#b9b6ae', roughness: 0.8 });
  const deck = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.004, 0.058), conc); deck.position.y = ROADH - 0.001; br.add(deck);
  for (const s of [-1, 1]) { const rail = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.006, 0.0025), lmat4({ color: '#d7d9db', roughness: 0.4, metalness: 0.6 })); rail.position.set(0, ROADH + 0.004, s * 0.028); br.add(rail);
    for (const px of [-0.025, 0.025]) { const pier = new THREE.Mesh(new THREE.BoxGeometry(0.006, ROADH, 0.05), conc); pier.position.set(px, ROADH / 2, 0); br.add(pier); } }
  br.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  m.userData.pts = pts; return m;
})();
// data pins rising from the relief (thin light lines with a dot), as in a 3D map projection
(() => {
  const r = seeded(21), lineM = new THREE.MeshBasicMaterial({ color: '#dff6ff', transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  for (let n = 0, tries = 0; n < 34 && tries < 600; tries++) {
    const a = r() * Math.PI * 2, rr = Math.sqrt(r()) * 0.94, x = rr * Math.cos(a), y = rr * Math.sin(a);
    if (TER.bil(TER.WR, TER.G, x, y) > 0.05 || LOOP_SLOTS.some(([sx, sy]) => Math.hypot(x - sx, y - sy) < 0.24)) continue;
    const h = TER.hAt(x, y), L = 0.06 + r() * 0.13;
    const ln = new THREE.Mesh(new THREE.CylinderGeometry(0.0007, 0.0007, L, 4), lineM); ln.position.set(x * TER.MS, h + L / 2, -y * TER.MS); MAPG.add(ln);
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.0028, 8, 6), lineM); dot.position.set(x * TER.MS, h + L, -y * TER.MS); MAPG.add(dot); n++;
  }
  const ring = new THREE.Mesh(new THREE.TorusGeometry(MAP_C.r + 0.004, 0.003, 8, 200), new THREE.MeshBasicMaterial({ color: '#7fe6ff', toneMapped: false })); ring.rotation.x = Math.PI / 2; ring.position.y = 0.002; MAPG.add(ring);
})();
gsap.ticker.add(() => { terUni.uTime.value = performance.now() / 1000; });

// the five places on the road: solid platforms standing on the road (it runs into them and out again), so frame and number are never covered
const SLOT_TOP = TER.ROADH + 0.0125;
const slotPos = (k) => mapL(LOOP_SLOTS[k][0], LOOP_SLOTS[k][1], SLOT_TOP);
const SLOTS4 = LOOP_SLOTS.map(([sx, sy], k) => {
  const g = new THREE.Group(); g.position.copy(mapL(sx, sy, 0)); LIVE4.add(g);
  const pad = new THREE.Mesh(roundBox(0.176, 0.016, 0.176, 0.004, 6), lmat4({ color: '#0c1a24', roughness: 0.35, envMapIntensity: 0.9 })); pad.position.y = SLOT_TOP - 0.008; pad.receiveShadow = true; g.add(pad);
  const st = { k, state: 'idle' };
  const tex = texN(256, 256, (c, w, h) => {
    c.clearRect(0, 0, w, h); const due = st.state === 'idle' || st.state === 'hot', col = st.state === 'placed' ? '#ff5cb6' : st.state === 'bad' ? '#ff5a4a' : due ? '#ff2f9c' : '#7fe6ff';
    if (st.state !== 'placed') { c.fillStyle = due ? 'rgba(225,0,125,0.92)' : st.state === 'bad' ? 'rgba(150,30,25,0.9)' : 'rgba(12,30,42,0.9)'; c.beginPath(); c.roundRect(14, 14, w - 28, h - 28, 26); c.fill(); } // the place that is due is filled in Satino pink, the later ones are dark
    c.strokeStyle = st.state === 'hot' ? '#ffffff' : due ? '#ffd0ea' : col; c.lineWidth = st.state === 'hot' ? 14 : 9; c.shadowColor = col; c.shadowBlur = 16; c.beginPath(); c.roundRect(14, 14, w - 28, h - 28, 26); c.stroke(); c.shadowBlur = 0;
    if (st.state !== 'placed') { c.fillStyle = '#ffffff'; c.font = '700 176px "Restart Hard"'; c.textAlign = 'center'; c.fillText(String(k + 1), w / 2, h / 2 + 62); }
  });
  const fr = new THREE.Mesh(new THREE.PlaneGeometry(0.17, 0.17), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false })); fr.rotation.x = -Math.PI / 2; fr.position.y = SLOT_TOP + 0.0005; fr.renderOrder = 4; g.add(fr);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.3, 32, 1, true), new THREE.MeshBasicMaterial({ color: '#ff5cb6', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
  beam.position.y = SLOT_TOP + 0.15; g.add(beam);
  st.set = (s) => { if (st.state === s) return; st.state = s; tex.userData.redraw(); };
  st.beam = beam; st.g = g; return st;
});

// order: step 1 first; only the place that is due glows, the later ones stay dim
const loopSlots = (hot = -1) => { const next = LP.placed.indexOf(false); SLOTS4.forEach((S, i) => { if (LP.placed[i] || S.state === 'bad') return; S.set(i !== next ? 'locked' : i === hot ? 'hot' : 'idle'); }); };
// the way between two places: a pink light trail grows along the road while the material travels from one station to the next
const ROADPTS = ROAD3.userData.pts, RMS = TER.MS;
const SLOT_IDX = LOOP_SLOTS.map(([sx, sy]) => { let bi = 0, bd = 9; ROADPTS.forEach(([x, y], i) => { const d = Math.hypot(x - sx, y - sy); if (d < bd) { bd = d; bi = i; } }); return bi; });
const TRAIL_M = new THREE.MeshBasicMaterial({ color: '#ff5cb6', transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -4 });
function roadTrail(seg) { // ribbon over the road from place seg to place seg + 1 (draw range grows with the traveller)
  const pts = ROADPTS.slice(SLOT_IDX[seg], SLOT_IDX[seg + 1] + 1), W = 0.009, pos = [], idx = [];
  pts.forEach(([x, y], i) => { const [ax, ay] = pts[Math.max(0, i - 1)], [bx, by] = pts[Math.min(pts.length - 1, i + 1)], tl = Math.hypot(bx - ax, by - ay) || 1, nx = -(by - ay) / tl, ny = (bx - ax) / tl;
    for (const sd of [-1, 1]) pos.push(x * RMS + nx * W * sd, TER.ROADH + 0.0024, -(y * RMS + ny * W * sd)); if (i) { const a = (i - 1) * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } });
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.setDrawRange(0, 0);
  const m = new THREE.Mesh(geo, TRAIL_M.clone()); m.renderOrder = 5; m.userData.n = pts.length; m.userData.pts = pts; MAPG.add(m); return m;
}
const GLOW_T = texN(128, 128, (c, w, h) => { const rg = c.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2); rg.addColorStop(0, 'rgba(255,170,220,0.95)'); rg.addColorStop(0.35, 'rgba(255,92,182,0.45)'); rg.addColorStop(1, 'rgba(255,92,182,0)'); c.fillStyle = rg; c.fillRect(0, 0, w, h); });
const crumpleBall = (r, seed) => { const g = new THREE.IcosahedronGeometry(r, 2), p = g.attributes.position, rnd = seeded(seed); for (let i = 0; i < p.count; i++) { const f = 0.72 + rnd() * 0.42; p.setXYZ(i, p.getX(i) * f, p.getY(i) * f, p.getZ(i) * f); } g.computeVertexNormals(); return g; };
const TRAVELLERS = [ // what is on its way between the stations
  () => { const g = new THREE.Group(), m = lmat4({ color: '#f7f7f4', roughness: 0.9 }); [[0, 0, 0], [0.013, 0.002, 0.006], [-0.011, 0.001, 0.008], [0.004, 0.011, -0.004]].forEach(([x, y, z], i) => { const b = new THREE.Mesh(crumpleBall(0.0105, 40 + i), m); b.position.set(x, y, z); g.add(b); }); return g; }, // used paper towels
  () => { const g = new THREE.Group(), bag = new THREE.Mesh(crumpleBall(0.02, 7), lmat4({ color: '#eef1f3', roughness: 0.35, transparent: true, opacity: 0.92 })); bag.scale.set(1, 1.25, 1); g.add(bag); const knot = new THREE.Mesh(new THREE.ConeGeometry(0.006, 0.014, 10), bag.material); knot.position.y = 0.029; g.add(knot); return g; }, // a full bag of towels
  () => { const g = new THREE.Group(), b = new THREE.Mesh(roundBox(0.04, 0.03, 0.03, 0.003, 3), lmat4({ map: rep(TX_PLAST, 0.4, 0.3), color: '#efece4', roughness: 0.95 })); g.add(b); for (const x of [-0.011, 0.011]) { const st = new THREE.Mesh(new THREE.BoxGeometry(0.0022, 0.0312, 0.0312), lmat4({ color: '#3b5b8c', roughness: 0.5 })); st.position.x = x; g.add(st); } return g; }, // collected paper, pressed to a bale
  () => { const g = TRAVELLERS[2](); g.scale.setScalar(1.08); return g; }, // the bale on its way to the mill
];
const newRoll = () => { const g = new THREE.Group(), roll = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.05, 32), lmat4({ color: '#ffffff', roughness: 0.85 })); g.add(roll);
  for (const s of [-1, 1]) { const core = new THREE.Mesh(new THREE.CircleGeometry(0.0075, 24), lmat4({ color: '#b48a5a', roughness: 0.9 })); core.position.y = s * 0.0251; core.rotation.x = -s * Math.PI / 2; g.add(core); }
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.0203, 0.0203, 0.012, 32, 1, true), lmat4({ color: PINK, roughness: 0.6 })); g.add(band); return g; }; // new hygiene paper with a pink band
async function loopTravel(seg) { // traveller and light trail from place seg to place seg + 1
  const tr = roadTrail(seg); LP.trails.push(tr);
  const obj = TRAVELLERS[seg](), glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW_T, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  glow.scale.setScalar(0.09); obj.traverse((o) => { if (o.isMesh) o.castShadow = true; }); MAPG.add(obj); MAPG.add(glow);
  const curve = new THREE.CatmullRomCurve3(tr.userData.pts.map(([x, y]) => new V3(x * RMS, TER.ROADH + 0.032, -y * RMS))), n = tr.userData.n, s = { t: 0 }, tan = new V3();
  obj.scale.setScalar(0.01); gsap.to(obj.scale, { x: 1, y: 1, z: 1, duration: 0.35, ease: 'back.out(2)' });
  await new Promise((res) => gsap.to(s, { t: 1, duration: 2.6, ease: 'sine.inOut', onComplete: res, onUpdate: () => {
    const p = curve.getPointAt(s.t); curve.getTangentAt(s.t, tan); obj.position.copy(p).add(new V3(0, Math.sin(s.t * Math.PI * 6) * 0.004, 0)); obj.rotation.y = s.t * Math.PI * 1.5;
    glow.position.copy(p).add(new V3(0, -0.02, 0)); tr.geometry.setDrawRange(0, 6 * Math.floor(s.t * (n - 1))); } }));
  tr.geometry.setDrawRange(0, Infinity); gsap.to(tr.material, { opacity: 0.55, duration: 0.8 });
  await new Promise((res) => gsap.to(obj.scale, { x: 0.01, y: 0.01, z: 0.01, duration: 0.3, ease: 'power2.in', onComplete: res })); MAPG.remove(obj); MAPG.remove(glow); glow.material.dispose();
}
function clearTrails() { (LP.trails || []).forEach((m) => { MAPG.remove(m); m.geometry.dispose(); m.material.dispose(); }); LP.trails = []; }
// ---- the five miniatures (diorama scale): modelled live after the photos, every one on its own little plinth ----
const MINI_W = 0.15, MINI_G = 0.012; // plinth size and height (the scene stands on y = MINI_G)
const MM = (c, r = 0.6, o = {}) => lmat4({ color: c, roughness: r, ...o });
function pt(g, geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = true; m.receiveShadow = true; g.add(m); return m; }
const RB = (w, h, d, r, n = 3) => roundBox(w, h, d, Math.min(r, w / 2 - 1e-4, h / 2 - 1e-4, d / 2 - 1e-4), n);
const BX = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const CY = (rt, rb, h, s = 24) => new THREE.CylinderGeometry(rt, rb, h, s);
function plinth(g, groundMat) {
  pt(g, RB(MINI_W, MINI_G, MINI_W, 0.004, 3), MM('#202226', 0.45, { envMapIntensity: 1 }), 0, MINI_G / 2, 0);
  const top = pt(g, new THREE.PlaneGeometry(MINI_W - 0.006, MINI_W - 0.006), groundMat, 0, MINI_G + 0.0002, 0, -Math.PI / 2); top.castShadow = false;
}
function satinoBin(h) { // the black Satino bin: slightly tapered body, domed lid with the flap, the Satino logo under the lid
  const g = new THREE.Group(), w = h * 0.5, d = h * 0.36, bm = MM('#0d0d0f', 0.32, { envMapIntensity: 1.1 }), lm = MM('#141416', 0.22, { envMapIntensity: 1.2 });
  const bodyG = RB(w, h * 0.78, d, w * 0.14, 5), p = bodyG.attributes.position; for (let i = 0; i < p.count; i++) { const t = (p.getY(i) + h * 0.39) / (h * 0.78); const s = 0.86 + 0.14 * t; p.setX(i, p.getX(i) * s); p.setZ(i, p.getZ(i) * (0.9 + 0.1 * t)); } bodyG.computeVertexNormals();
  pt(g, bodyG, bm, 0, h * 0.39, 0);
  const lidG = RB(w * 1.06, h * 0.24, d * 1.08, h * 0.1, 6), q = lidG.attributes.position; for (let i = 0; i < q.count; i++) { if (q.getY(i) > 0) { const k = 1 - Math.pow(q.getX(i) / (w * 0.53), 2); q.setY(i, q.getY(i) + h * 0.05 * Math.max(0, k)); } } lidG.computeVertexNormals();
  pt(g, lidG, lm, 0, h * 0.88, 0);
  pt(g, RB(w * 0.72, h * 0.05, 0.002, 0.0008, 2), MM('#050506', 0.5), 0, h * 0.85, d * 0.545); // the flap
  const lg = pt(g, new THREE.PlaneGeometry(w * 0.42, w * 0.42 * 0.32), new THREE.MeshStandardMaterial({ map: HY_LOGO, transparent: true, roughness: 0.4, envMap: roomEnv4 }), -w * 0.18, h * 0.72, d * 0.5 + 0.0004); lg.castShadow = false;
  return g;
}
const tileTex = (base, grout, nx, ny, offset = false, seed = 1) => texN(256, 256, (g, w, h) => { const r = seeded(seed); g.fillStyle = grout; g.fillRect(0, 0, w, h); const tw = w / nx, th = h / ny;
  for (let j = 0; j < ny; j++) for (let i = -1; i <= nx; i++) { const x = i * tw + (offset && j % 2 ? tw / 2 : 0), v = (r() - 0.5) * 14; const [R, G, B] = base; g.fillStyle = `rgb(${R + v},${G + v},${B + v})`; g.fillRect(x + 1.5, j * th + 1.5, tw - 3, th - 3); } grain(g, w, h, 0.05, 0.5, seed); });

// ---- realism helpers: tileable noise, weathered paint (mottling, wear, dirt towards the ground, varying roughness), bump from texture ----
const NOISE_T = (() => {
  const S = 256, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'), id = g.createImageData(S, S), d = id.data;
  const P = 16, r = seeded(77), lat = Array.from({ length: 4 }, (_, o) => { const n = P << o; return Array.from({ length: n * n }, () => r()); });
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { let v = 0, a = 0.5;
    for (let o = 0; o < 4; o++) { const n = P << o, fx = x / S * n, fy = y / S * n, xi = Math.floor(fx), yi = Math.floor(fy), u = fx - xi, w = fy - yi, L = lat[o], q = (i, j) => L[((j % n + n) % n) * n + ((i % n + n) % n)];
      const su = u * u * (3 - 2 * u), sw = w * w * (3 - 2 * w); v += a * (q(xi, yi) * (1 - su) * (1 - sw) + q(xi + 1, yi) * su * (1 - sw) + q(xi, yi + 1) * (1 - su) * sw + q(xi + 1, yi + 1) * su * sw); a *= 0.5; }
    const o = (y * S + x) * 4; d[o] = d[o + 1] = d[o + 2] = Math.min(255, v * 270); d[o + 3] = 255; }
  g.putImageData(id, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
})();
function weathered(color, o = {}) { // painted / used surfaces; needs finishMini(g) to give the vertices their position in the miniature
  const m = lmat4({ color, roughness: o.r ?? 0.55, metalness: o.m ?? 0.15, envMapIntensity: o.env ?? 0.9, ...(o.map ? { map: o.map } : {}), ...(o.side ? { side: o.side } : {}) });
  const U = { tN: { value: NOISE_T }, uS: { value: o.scale ?? 28 }, uDirt: { value: o.dirt ?? 0.55 }, uH: { value: o.dirtH ?? 0.018 }, uMott: { value: o.mott ?? 0.22 }, uWear: { value: o.wear ?? 0.25 }, uDirtC: { value: new THREE.Color(o.dirtC ?? '#5b5246') }, uWearC: { value: new THREE.Color(o.wearC ?? '#3a3a38') } };
  m.userData.weather = true;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aG; varying vec3 vG;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvG = aG;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vG; uniform sampler2D tN; uniform float uS, uDirt, uH, uMott, uWear; uniform vec3 uDirtC, uWearC;\nfloat wN(float s){ return (texture2D(tN, vG.xy * s).r + texture2D(tN, vG.yz * s + 0.37).r + texture2D(tN, vG.xz * s + 0.71).r) / 3.0; }')
      .replace('#include <color_fragment>', `#include <color_fragment>
        float wn = wN(uS), wf = wN(uS * 5.0), wg = wN(uS * 0.3);
        diffuseColor.rgb *= 1.0 + (wf - 0.5) * uMott * 1.4 + (wg - 0.5) * uMott;
        float wear = smoothstep(0.66, 0.74, wf * 0.6 + wn * 0.4) * uWear;
        diffuseColor.rgb = mix(diffuseColor.rgb, uWearC * (0.8 + 0.4 * wn), wear);
        float dirtF = (1.0 - smoothstep(0.0, uH, vG.y + (wn - 0.5) * uH * 0.8)) * uDirt;
        float streak = smoothstep(0.62, 0.95, texture2D(tN, vec2(vG.x * uS * 0.9, vG.y * uS * 0.12)).r) * uDirt * 0.15;
        diffuseColor.rgb = mix(diffuseColor.rgb, uDirtC * (0.75 + 0.5 * wf), clamp(dirtF + streak, 0.0, 0.9));`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor + (wf - 0.5) * 0.35 + (dirtF + wear) * 0.35, 0.04, 1.0);');
  };
  m.customProgramCacheKey = () => 'weathered';
  return m;
}
// photo textures (Poly Haven, CC0): asphalt, brick, painted metal, tiles, concrete, wood, grass, plaster, corrugated iron
const TXN = ['tx_skip_d', 'tx_skip_r', 'tx_asph_d', 'tx_asph_r', 'tx_brick_d', 'tx_brick_n', 'tx_brick_r', 'tx_wtile_d', 'tx_wtile_n', 'tx_floor_d', 'tx_floor_n', 'tx_conc_d', 'tx_conc_n', 'tx_wood_d', 'tx_grass_d', 'tx_plast_d', 'tx_corr_d'];
const [TX_SKIP, TX_SKIP_R, TX_ASPH, TX_ASPH_R, TX_BRICK, TX_BRICK_N, TX_BRICK_R, TX_WTILE, TX_WTILE_N, TX_FLOOR, TX_FLOOR_N, TX_CONC, TX_CONC_N, TX_WOOD, TX_GRASS, TX_PLAST, TX_CORR] = await Promise.all(TXN.map((n) => texLoader.loadAsync(`models/${n}.jpg`)));
[TX_SKIP, TX_ASPH, TX_BRICK, TX_WTILE, TX_FLOOR, TX_CONC, TX_WOOD, TX_GRASS, TX_PLAST, TX_CORR].forEach((t) => { t.colorSpace = THREE.SRGBColorSpace; });
const TX_WHITE = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); TX_WHITE.needsUpdate = true;
[TX_SKIP, TX_SKIP_R, TX_ASPH, TX_ASPH_R, TX_BRICK, TX_BRICK_N, TX_BRICK_R, TX_WTILE, TX_WTILE_N, TX_FLOOR, TX_FLOOR_N, TX_CONC, TX_CONC_N, TX_WOOD, TX_GRASS, TX_PLAST, TX_CORR].forEach((t) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = renderer.capabilities.getMaxAnisotropy(); });
const rep = (t, u, v) => { const c = t.clone(); c.repeat.set(u, v); c.needsUpdate = true; return c; };
function triMat(tD, tR, o = {}) { // photo texture projected from three sides (no UVs needed, no seams on small parts), relief from the texture, dirt towards the ground
  const m = lmat4({ color: o.tint ?? '#ffffff', roughness: o.r ?? 1, metalness: o.m ?? 0.2, envMapIntensity: o.env ?? 0.9 });
  const U = { tD: { value: tD }, tR: { value: tR }, tN: { value: NOISE_T }, uSc: { value: o.scale ?? 16 }, uBump: { value: o.bump ?? 1 }, uDirt: { value: o.dirt ?? 0.5 }, uH: { value: o.dirtH ?? 0.02 }, uDirtC: { value: new THREE.Color(o.dirtC ?? '#4d4537') } };
  m.userData.weather = true;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aG; attribute vec3 aGN; varying vec3 vG; varying vec3 vGN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvG = aG; vGN = aGN;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vG; varying vec3 vGN; uniform sampler2D tD, tR, tN; uniform float uSc, uBump, uDirt, uH; uniform vec3 uDirtC;
      vec3 triPerturb(vec3 sp, vec3 sn, vec2 dH, float fd) { vec3 sx = normalize(dFdx(sp)), sy = normalize(dFdy(sp)), r1 = cross(sy, sn), r2 = cross(sn, sx); float det = dot(sx, r1) * fd; vec3 gr = sign(det) * (dH.x * r1 + dH.y * r2); return normalize(abs(det) * sn - gr); }`)
      .replace('#include <map_fragment>', `
      vec3 tbw = pow(abs(normalize(vGN)), vec3(4.0)); tbw /= (tbw.x + tbw.y + tbw.z + 1e-5);
      vec2 tu1 = vG.zy * uSc, tu2 = vG.xz * uSc + 0.31, tu3 = vG.xy * uSc + 0.57;
      vec4 tc = texture2D(tD, tu1) * tbw.x + texture2D(tD, tu2) * tbw.y + texture2D(tD, tu3) * tbw.z;
      float triR = texture2D(tR, tu1).r * tbw.x + texture2D(tR, tu2).r * tbw.y + texture2D(tR, tu3).r * tbw.z;
      diffuseColor.rgb *= tc.rgb; float triH = dot(tc.rgb, vec3(0.333));
      float twn = texture2D(tN, vG.xz * 22.0).r; float dirtF = (1.0 - smoothstep(0.0, uH, vG.y + (twn - 0.5) * uH * 0.8)) * uDirt;
      diffuseColor.rgb = mix(diffuseColor.rgb, uDirtC * (0.75 + 0.5 * twn), clamp(dirtF, 0.0, 0.85));`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(roughness * (0.3 + triR) + dirtF * 0.3, 0.05, 1.0);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = triPerturb(-vViewPosition, normal, vec2(dFdx(triH), dFdy(triH)) * uBump, faceDirection);');
  };
  m.customProgramCacheKey = () => 'triplanar';
  return m;
}
function finishMini(g) { // every weathered mesh learns where its vertices sit in the miniature (for dirt near the ground and noise that does not swim)
  g.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(g.matrixWorld).invert(), mtx = new THREE.Matrix4(), v = new V3();
  g.traverse((o) => {
    if (!o.isMesh || o.isSprite) return; const mats = Array.isArray(o.material) ? o.material : [o.material]; if (!mats.some((m) => m.userData?.weather)) return;
    o.geometry = o.geometry.clone(); mtx.multiplyMatrices(inv, o.matrixWorld); const p = o.geometry.attributes.position, a = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(mtx); a[i * 3] = v.x; a[i * 3 + 1] = v.y - MINI_G; a[i * 3 + 2] = v.z; }
    o.geometry.setAttribute('aG', new THREE.BufferAttribute(a, 3));
    if (!o.geometry.attributes.normal) o.geometry.computeVertexNormals();
    const nm = new THREE.Matrix3().getNormalMatrix(mtx), nn = o.geometry.attributes.normal, b = new Float32Array(nn.count * 3);
    for (let i = 0; i < nn.count; i++) { v.fromBufferAttribute(nn, i).applyMatrix3(nm).normalize(); b[i * 3] = v.x; b[i * 3 + 1] = v.y; b[i * 3 + 2] = v.z; }
    o.geometry.setAttribute('aGN', new THREE.BufferAttribute(b, 3));
  });
  g.traverse((o) => { if (o.isMesh && !o.geometry.attributes.aG) { const mats = Array.isArray(o.material) ? o.material : [o.material]; if (mats.some((m) => m.userData?.weather)) console.warn('no aG'); } });
  return g;
}
const withBump = (tex, scale = 0.6) => ({ map: tex, bumpMap: tex, bumpScale: scale });
// cardboard and paper for loads: kraft with fibres and print scraps, white board, newsprint
const kraftTex = (variant, seed) => texN(256, 256, (c, w, h) => { const r = seeded(seed);
  const base = variant === 0 ? [184, 138, 92] : variant === 1 ? [226, 220, 206] : variant === 2 ? [206, 204, 196] : [160, 116, 74];
  c.fillStyle = `rgb(${base})`; c.fillRect(0, 0, w, h);
  for (let k = 0; k < 900; k++) { const v = (r() - 0.5) * 40; c.strokeStyle = `rgba(${base[0] + v},${base[1] + v},${base[2] + v},0.5)`; c.lineWidth = 1; const x = r() * w, y = r() * h, a = r() * 6.3, l = 3 + r() * 10; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke(); }
  if (variant === 2) { c.fillStyle = 'rgba(40,40,40,0.55)'; for (let y = 14; y < h; y += 9) for (let x = 10; x < w - 10; x += 40 + r() * 20) c.fillRect(x, y, 20 + r() * 30, 3); c.fillRect(10, 10, 120, 14); }
  if (variant === 0 && r() < 0.9) { c.fillStyle = 'rgba(30,60,120,0.55)'; c.font = '700 34px Arial'; c.save(); c.translate(40 + r() * 60, 90 + r() * 80); c.rotate((r() - 0.5) * 0.4); c.fillText(['FRAGILE', 'THIS SIDE UP', '↑↑', 'BOX 24'][Math.floor(r() * 4)], 0, 0); c.restore(); c.strokeStyle = 'rgba(120,80,40,0.6)'; c.lineWidth = 6; c.beginPath(); c.moveTo(0, h * 0.5); c.lineTo(w, h * 0.5); c.stroke(); }
  if (variant === 3) { c.fillStyle = 'rgba(230,200,140,0.7)'; c.fillRect(0, h * 0.45, w, 30); }
  grain(c, w, h, 0.07, 0.6, seed);
});
function bentSheet(w, d, fold, ang, wav = 0.0006, seed = 1) { // a flat piece of board/paper, folded once along a line and slightly wavy
  const geo = new THREE.PlaneGeometry(w, d, 8, 8); geo.rotateX(-Math.PI / 2); const p = geo.attributes.position, r = seeded(seed), ph = r() * 6, fx = (fold - 0.5) * w;
  for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = 0; const z = p.getZ(i); y += wav * Math.sin(x / w * 7 + ph) * Math.cos(z / d * 5 + ph);
    if (x > fx) { const dx = x - fx; x = fx + dx * Math.cos(ang); y += dx * Math.sin(ang); } p.setXYZ(i, x, y, z); }
  geo.computeVertexNormals(); return geo;
}
function crumple(rad, seed) { const geo = new THREE.IcosahedronGeometry(rad, 2), p = geo.attributes.position, r = seeded(seed), v = new V3();
  const k = Array.from({ length: 12 }, () => [new V3(r() - 0.5, r() - 0.5, r() - 0.5).normalize(), (r() - 0.5) * 0.5]);
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = v.clone().normalize(); let s = 1; for (const [dir, a] of k) s += a * Math.pow(Math.max(0, n.dot(dir)), 6); v.multiplyScalar(s); p.setXYZ(i, v.x, v.y * 0.8, v.z); }
  geo.computeVertexNormals(); return geo; }
// miniatures built in Blender at real scale, light baked with Cycles into a lightmap (TEXCOORD_1); no live lights on them
const LM_MINI_K = 4.0;
async function loadMini(name) {
  const [gl, lm] = await Promise.all([loadModel(`models/${name}.glb`), texLoader.loadAsync(`models/${name}_lm.jpg`)]);
  lm.flipY = false; lm.colorSpace = THREE.SRGBColorSpace; lm.channel = 1;
  const cache = new Map();
  gl.scene.traverse((o) => {
    if (!o.isMesh) return; const m = o.material; let mt = cache.get(m);
    if (!mt) {
      const shiny = /glass|chrome|mirror|paint|alu|rim|tank|lamp|reflector|hub/i.test(m.name);
      mt = new THREE.MeshStandardMaterial({ name: m.name, color: m.color, map: m.map || null, roughness: m.roughness, metalness: m.metalnessMap ? 0 : m.metalness, roughnessMap: m.roughnessMap || null, // the exporter packs a roughness photo into the metal channel too: such surfaces are not metal normalMap: m.normalMap || null, emissive: m.emissive, emissiveMap: m.emissiveMap || null, emissiveIntensity: m.emissiveIntensity,
        lightMap: lm, lightMapIntensity: Math.PI * LM_MINI_K * 0.62, envMap: roomEnv4, envMapIntensity: shiny ? 1.0 : 0.3, side: THREE.DoubleSide });
      mt.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_begin>', BAKED_BEGIN).replace('#include <lights_fragment_maps>', BAKED_MAPS); };
      mt.customProgramCacheKey = () => 'mini-baked'; cache.set(m, mt);
    }
    o.material = mt; o.castShadow = true;
    if (/_plinth$/.test(o.name)) o.position.y -= 0.06; // its top would lie exactly in the ground plane (flicker)
  });
  return gl.scene;
}
const MINI_SC = 0.017; // real metres -> miniature (plinth 8.82 m -> 0.15 m)
// photoreal miniatures: rendered in Blender (Cycles) as images – one for the map view (43.5 deg), 72 for turning in the close look (25 deg, 5 deg steps)
async function photoMini(name, { ortho, targetZ, floorZ }) {
  const ld = (f) => texLoader.loadAsync(`models/${name}_tt/${f}.webp`).then((t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; });
  const mapT = await ld('map'); const frames = new Array(72).fill(null); let loading = null;
  const loadFrames = () => loading || (loading = Promise.all(frames.map((_, i) => ld('t' + String(i).padStart(2, '0')).then((t) => { frames[i] = t; }))));
  const g = new THREE.Group(), sz = ortho * MINI_SC;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: mapT, transparent: true, depthWrite: false, toneMapped: false }));
  const baseY = (targetZ - floorZ) * MINI_SC; sp.scale.set(sz, sz, 1); sp.position.y = baseY; sp.renderOrder = 6; g.add(sp);
  // the image stands in a plane facing the camera; moved a little towards the camera so the table does not cut its lower edge, while people and furniture in front still cover it
  const toCam = new V3(), inv = new THREE.Matrix4();
  sp.onBeforeRender = (r, sc, cam) => { cam.getWorldDirection(toCam).negate(); inv.copy(g.matrixWorld).invert(); toCam.transformDirection(inv); sp.position.set(0, baseY, 0).addScaledVector(toCam, 0.14 / g.scale.x); sp.updateMatrixWorld(); };
  const proxy = new THREE.Mesh(new THREE.BoxGeometry(MINI_W, 0.07, MINI_W), new THREE.MeshBasicMaterial({ visible: false })); proxy.position.y = 0.035; g.add(proxy);
  g.userData.photo = { sp, mapT, frames, loadFrames, show: (i) => { if (i === 'map') sp.material.map = mapT; else { const t = frames[((i % 72) + 72) % 72]; if (t) sp.material.map = t; } }, proxy };
  return g;
}
// realistic miniatures as real 3D models: AI reconstruction from Chris's Higgsfield reference sheets (Hunyuan3D v3), cleaned in Blender; logos and print are projected from the sharp sheet views (tools/ai_*_fix.py)
const AI_ONCE = {}; // models used in several rooms are loaded once; every room gets its own copy with its own materials
async function aiModel(url) { const src = await (AI_ONCE[url] ??= aiLoad(url)), c = src.clone(true), mats = new Map(); c.traverse((o) => { if (o.isMesh) { if (!mats.has(o.material)) mats.set(o.material, o.material.clone()); o.material = mats.get(o.material); } }); return c; }
async function aiLoad(url) {
  const root = (await loadModel(url)).scene;
  root.traverse((o) => { if (!o.isMesh) return; const m = o.material, dec = /^DEC_/.test(m.name), mir = /^MIRROR/.test(m.name);
    o.material = new THREE.MeshStandardMaterial({ name: m.name, color: m.color, map: m.map || null, normalMap: m.normalMap || null, roughnessMap: m.roughnessMap || null, metalnessMap: m.metalnessMap || null,
      roughness: dec ? 0.8 : mir ? 0.06 : m.roughness, metalness: dec ? 0 : mir ? 0.85 : m.metalness, envMap: dec ? null : roomEnv4, envMapIntensity: mir ? 0.75 : 0.7, side: THREE.DoubleSide }); /* AI meshes have some faces turned the wrong way: show both sides */ if (mir) o.material.color.set('#c9d3d8'); /* cool glass tint so the mirror does not read as a peach panel */ /* printed curtains are matte: no room reflection */
    if (m.map) m.map.anisotropy = 8; o.castShadow = !mir; o.receiveShadow = !dec; });
  return root;
}
const [TRUCK_AI, WASH_AI, BIN_AI, HALL_AI, YARD_AI, MILL_AI] = await Promise.all([aiModel('models/mini_truck_ai.glb'), aiModel('models/mini_wash_ai.glb'), aiModel('models/satino_bin_ai.glb'), aiModel('models/mini_hall_ai.glb'), aiModel('models/mini_yard_ai.glb'), aiModel('models/mini_mill_ai.glb')]); // BIN_AI: the black Satino bin from Chris's product photo
// the objects on the six podiums: photoreal models (Higgsfield reference sheet -> Tripo H3.1), the bin from the product photo; size = the largest side in metres
const POD_AI = await Promise.all(['pod_case', 'pod_micro', 'pod_hat', 'pod_tools', 'pod_parts'].map((n) => aiModel(`models/${n}.glb`)));
{ // the spare parts: the taken-off front cover is the live HYGINITY front (built from the product photos, with the real Satino logo), standing in front of the open housing
  const parts = { body: new THREE.Group(), front: new THREE.Group(), paper: new THREE.Group() }; hyginity('S', parts); const f = parts.front, wrap = new THREE.Group();
  f.traverse((o) => { if (o.isMesh) { o.material = o.material.clone(); o.material.envMap = roomEnv4; } });
  const b = new THREE.Box3().setFromObject(f), c = b.getCenter(new V3()); f.position.set(-c.x, -b.min.y, -c.z); wrap.add(f); wrap.scale.setScalar(1.35); wrap.rotation.set(0, Math.PI / 2, 0); wrap.position.set(0.37, -0.297, 0.152); POD_AI[4].add(wrap); }
[[POD_AI[0], 0.39, -Math.PI / 2 + 0.3], [POD_AI[1], 0.46, Math.PI / 2 + 0.75], [POD_AI[2], 0.4, -Math.PI / 2 + 0.1], [POD_AI[3], 0.46, -Math.PI / 2 + 0.3], [POD_AI[4], 0.43, -Math.PI / 2 + 0.45], [BIN_AI.clone(true), 0.4, 0.35]].forEach(([src, size, yaw], i) => {
  const turn = new THREE.Group(), hold = new THREE.Group(), bb = new THREE.Box3().setFromObject(src), sz = bb.getSize(new V3()), c = bb.getCenter(new V3());
  src.position.sub(new V3(c.x, bb.min.y, c.z)); turn.add(src); turn.rotation.y = yaw; hold.add(turn); hold.scale.setScalar(size / Math.max(sz.x, sz.y, sz.z)); PODS[i].item.add(hold);
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: WALL_SH, transparent: true, depthWrite: false, opacity: 0.8 })), k = size / Math.max(sz.x, sz.y, sz.z); // contact shadow on the podium
  sh.rotation.x = -Math.PI / 2; sh.scale.set(sz.x * k * 1.35, sz.z * k * 1.35, 1); sh.position.y = 0.0015; PODS[i].item.add(sh);
  hold.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; podMeshes[i].push(o); if (o.material.envMap) { o.material = o.material.clone(); o.material.envMap = env; o.material.envMapIntensity = o.material.isMeshPhysicalMaterial ? 0.55 : [0.75, 0.5, 0.36, 0.6, 0.55, 1.0][i]; } } }); // neutral studio reflections, so black stays black and aluminium stays silver
});
const tiles4 = (src, tint, alpha, grout, gw) => { // 4 x 4 tiles drawn over a photo texture (keeps its natural variation), joints on the edges so it repeats seamlessly
  const c = document.createElement('canvas'); c.width = c.height = 1024; const x = c.getContext('2d'); x.drawImage(src.image, 0, 0, 1024, 1024);
  x.globalAlpha = alpha; x.fillStyle = tint; x.fillRect(0, 0, 1024, 1024); x.globalAlpha = 1; x.fillStyle = grout;
  for (let i = 0; i <= 4; i++) { x.fillRect(i * 256 - gw / 2, 0, gw, 1024); x.fillRect(0, i * 256 - gw / 2, 1024, gw); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };
const MILL_STACK = [0.077, 0.212, 0.31]; // chimney top of the mill model (Blender coordinates)
const enlarge = (g, s) => { const big = new THREE.Group(); g.scale.setScalar(s); big.add(g); return big; }; // a miniature shown larger (scale on the inner group: the station resets the outer one)
const fitMini = (src, size, yaw = 0) => { // scaled so its larger footprint side is `size`, standing on y = 0 of a turn group
  const t = src.clone(true), turn = new THREE.Group(); turn.rotation.y = yaw; turn.add(t); const b = new THREE.Box3().setFromObject(t), sz = b.getSize(new V3()), k = size / Math.max(sz.x, sz.z), c = b.getCenter(new V3());
  t.scale.setScalar(k); t.position.set(-c.x * k, -b.min.y * k, -c.z * k); return turn; };
const bakedMini = (root, cx) => { const g = new THREE.Group(); root.scale.setScalar(MINI_SC); root.position.set(-cx * MINI_SC, 0.701 * MINI_SC, 0); g.add(root); return g; };
const MINI_BUILD = [
  () => { // 1 the washroom: tiled corner with vanity, basin and tap, mirror, the black paper towel dispenser, soap dispenser and bin (AI model with its own base)
    const g = new THREE.Group(), turn = fitMini(WASH_AI, MINI_W), t = turn.children[0], k = t.scale.x; g.add(turn);
    const P = (bx, by, bz) => new V3(bx, bz, -by).multiplyScalar(k).add(t.position); // Blender point of the AI model -> miniature
    const place = (o, h, at, { wall = null, top = null, floor = false } = {}) => { // scale to height h (model units), back against the left wall, top or foot at the given height
      o.updateMatrixWorld(true); let b = new THREE.Box3().setFromObject(o); o.scale.multiplyScalar(h * k / (b.max.y - b.min.y)); o.updateMatrixWorld(true); b = new THREE.Box3().setFromObject(o);
      const c = b.getCenter(new V3()); o.position.x += P(wall, 0, 0).x - b.min.x; o.position.z += at.z - c.z; o.position.y += floor ? at.y - b.min.y : P(0, 0, top).y - b.max.y; g.add(o); return o; };
    const WALL = -0.1727 + 0.002, FLOOR = 0.0467;
    // clean walls and floor over the AI surfaces (they still carried marks of the removed objects): large tiles made from the stone photo with real joints – white glazed on the walls, grey stone on the floor
    const fx0 = -0.1727, fx1 = 0.412, fy0 = -0.367, fy1 = 0.1505, top = 0.84;
    const surf = (cx, cy, cz, w, h, ry, rx, tex, tile, o) => { const m = pt(g, new THREE.PlaneGeometry(w * k, h * k), lmat4({ map: tex, bumpMap: tex, ...o }), 0, 0, 0, rx, ry); m.position.copy(P(cx, cy, cz)); m.castShadow = false; m.receiveShadow = true;
      tex.repeat.set(w / (4 * tile[0]), h / (4 * tile[1])); return m; };
    surf((fx0 + fx1) / 2, (fy0 + fy1) / 2, FLOOR + 0.0012, fx1 - fx0, fy1 - fy0, 0, -Math.PI / 2, tiles4(TX_CONC, '#d9d8d4', 0.55, '#8d8c88', 5), [0.2, 0.2], { roughness: 0.45, bumpScale: 0.6, envMapIntensity: 0.6 });
    surf(fx0 + 0.0012, (fy0 + fy1) / 2, (FLOOR + top) / 2, fy1 - fy0, top - FLOOR, Math.PI / 2, 0, tiles4(TX_CONC, '#f6f6f3', 0.9, '#b3b6b4', 6), [0.105, 0.105], { roughness: 0.14, bumpScale: 0.4, envMapIntensity: 1 });
    surf((fx0 + fx1) / 2, 0.1500, (FLOOR + top) / 2, fx1 - fx0, top - FLOOR, 0, 0, tiles4(TX_CONC, '#f6f6f3', 0.9, '#b3b6b4', 6), [0.105, 0.105], { roughness: 0.14, bumpScale: 0.4, envMapIntensity: 1 });
    // the Satino products: HYGINITY towel dispenser with a towel, the soap dispenser beside it, the black Satino bin below
    const HYm = hyginity('R2'); HYm.g.rotation.y = Math.PI / 2; place(HYm.g, 0.235, P(0, -0.234, 0), { wall: WALL, top: 0.62 });
    hySheet(0.2, 0.06, HYm.g, 0, -HY_DIMS.R2[1] / 2 - 0.004, 0.13, 0.12, Object.assign(HYM_BASE.paper.clone(), { envMap: roomEnv4 }));
    const SO = hyginity('SOAP'); SO.g.rotation.y = Math.PI / 2; place(SO.g, 0.12, P(0, -0.088, 0), { wall: WALL, top: 0.535 });
    const bin = BIN_AI.clone(true); bin.rotation.y = Math.PI / 2; place(bin, 0.285, P(0, -0.236, FLOOR), { wall: WALL + 0.004, floor: true });
    for (const o of [HYm.g, SO.g, bin]) o.traverse((m) => { if (m.isMesh) { m.castShadow = true; if (m.material.envMap) m.material.envMap = roomEnv4; } });
    return g;
  },
  () => { // 2 separate disposal: the waste shelter (AI model) – corrugated walls and roof, 1100-litre containers (blue lid: paper towels only, black lid: residual waste); in front two real Satino bins
    const g = new THREE.Group(), turn = fitMini(HALL_AI, MINI_W), t = turn.children[0], k = t.scale.x; g.add(turn);
    const P = (bx, by, bz) => new V3(bx, bz, -by).multiplyScalar(k).add(t.position);
    for (const [bx, by, ry] of [[-0.225, -0.262, 0.12], [-0.095, -0.27, -0.1]]) {
      const b = BIN_AI.clone(true); b.rotation.y = ry; b.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(b); b.scale.multiplyScalar(0.17 * k / (bb.max.y - bb.min.y));
      b.updateMatrixWorld(true); const b2 = new THREE.Box3().setFromObject(b), c = b2.getCenter(new V3()), at = P(bx, by, 0.0716); b.position.add(new V3(at.x - c.x, at.y - b2.min.y, at.z - c.z)); g.add(b);
    }
    return enlarge(g, 1.6);
  },
  () => { // 3 collection in the backyard: brick wall with door, window and lamp, worn asphalt, the light blue skip full of cardboard and paper (AI model); a real Satino bin in the front corner
    const g = new THREE.Group(), turn = fitMini(YARD_AI, MINI_W), t = turn.children[0], k = t.scale.x; g.add(turn);
    const P = (bx, by, bz) => new V3(bx, bz, -by).multiplyScalar(k).add(t.position);
    // the AI painted door and window onto the back of the wall too: plain brick (photo texture) there
    const bk = P(-0.002, 0.1795, 0.27), bw = 0.80, bh = 0.445;
    const back = pt(g, new THREE.PlaneGeometry(bw * k, bh * k), lmat4({ map: rep(TX_BRICK, bw / 0.12, bh / 0.12), normalMap: rep(TX_BRICK_N, bw / 0.12, bh / 0.12), roughnessMap: rep(TX_BRICK_R, bw / 0.12, bh / 0.12), roughness: 1, envMapIntensity: 0.4 }), bk.x, bk.y, bk.z, 0, Math.PI);
    back.castShadow = false;
    const b = BIN_AI.clone(true); b.rotation.y = -0.25; b.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(b); b.scale.multiplyScalar(0.15 * k / (bb.max.y - bb.min.y));
    b.updateMatrixWorld(true); const b2 = new THREE.Box3().setFromObject(b), c = b2.getCenter(new V3()), at = P(0.3, -0.4, 0.0477); b.position.add(new V3(at.x - c.x, at.y - b2.min.y, at.z - c.z)); g.add(b);
    return enlarge(g, 1.6);
  },
  () => { // 4 transport to WEPA: the WEPA truck (AI 3D model) on a worn asphalt yard with markings
    const g = new THREE.Group();
    plinth(g, lmat4({ map: rep(TX_ASPH, 1.4, 1.4), roughnessMap: rep(TX_ASPH_R, 1.4, 1.4), bumpMap: rep(TX_ASPH, 1.4, 1.4), bumpScale: 1.4, roughness: 1, envMapIntensity: 0.5 }));
    for (const z of [-0.036, 0.036]) pt(g, new THREE.PlaneGeometry(0.13, 0.0012), lmat4({ color: '#e9e6dc', roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -1 }), 0, MINI_G + 0.0005, z, -Math.PI / 2).castShadow = false;
    const turn = fitMini(TRUCK_AI, 0.128, Math.PI / 2 + 0.28); turn.position.y = MINI_G + 0.0004; g.add(turn); // cab to the right, a little towards the viewer
    return enlarge(g, 1.8); // the truck miniature is shown larger, closer to the washroom and the other scenes
  },
  () => { // 5 new hygiene paper: the tissue mill (AI model) – paper machine hall, warehouse with loading docks, silos, chimney, trees, car park, pallets of finished packs; live steam from the chimney
    const g = new THREE.Group(), turn = fitMini(MILL_AI, MINI_W), t = turn.children[0], k = t.scale.x; g.add(turn);
    const P = (bx, by, bz) => new V3(bx, bz, -by).multiplyScalar(k).add(t.position);
    const puffT = texN(128, 128, (c, w, h) => { const rg = c.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w / 2); rg.addColorStop(0, 'rgba(255,255,255,0.85)'); rg.addColorStop(0.5, 'rgba(250,250,250,0.4)'); rg.addColorStop(1, 'rgba(250,250,250,0)'); c.fillStyle = rg; c.fillRect(0, 0, w, h); });
    const top = P(MILL_STACK[0], MILL_STACK[1], MILL_STACK[2]), sc = k / 0.19; // steam sized to the model
    const puffs = [0, 1, 2, 3, 4, 5].map(() => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffT, transparent: true, depthWrite: false, opacity: 0.8 })); sp.position.copy(top); g.add(sp); return sp; });
    const upV = new V3(); gsap.ticker.add(() => { const tt = performance.now() / 1000, upright = THREE.MathUtils.clamp((upV.setFromMatrixColumn(g.matrixWorld, 1).normalize().y - 0.9) / 0.08, 0, 1); /* steam only while the figure stands upright, not while it is tipped in the close look */
      puffs.forEach((sp, i) => { const f = (tt * 0.22 + i / 6) % 1; sp.position.set(top.x + f * 0.02 * sc, top.y + 0.002 + f * 0.05 * sc, top.z + f * 0.004 * sc); sp.scale.setScalar((0.008 + f * 0.03) * sc); sp.material.opacity = 0.7 * Math.sin(f * Math.PI) * upright; }); });
    return enlarge(g, 1.6);
  },
];
const MINI_SCALE = 1.0;
const solidBox = (g) => { // bounds of the solid parts only: steam sprites and other effects must not change pivot or close-look framing
  g.updateMatrixWorld(true); const b = new THREE.Box3(), t = new THREE.Box3();
  g.traverse((o) => { if (o.isMesh && o.visible && o.geometry) { if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); b.union(t.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld)); } }); return b; };
const SPQ = new THREE.Quaternion(), SPW = new THREE.Quaternion(), SPA = new V3();
const spinHome = (M, dur = 0.6) => { const sp = M.g.userData.spin; if (!sp) return; gsap.killTweensOf(sp.userData); const q0 = sp.quaternion.clone(), I = new THREE.Quaternion(); sp.userData.t = 0; gsap.to(sp.userData, { t: 1, duration: dur, ease: 'power2.inOut', onUpdate: () => sp.quaternion.slerpQuaternions(q0, I, sp.userData.t) }); };
await breathe();
const MINIS = (() => {
  const order = [3, 0, 4, 1, 2]; // shuffled on the rim of the table
  return MINI_BUILD.map((build, k) => {
    const g = finishMini(build());
    if (!g.userData.photo) { const box = solidBox(g), cy = (box.min.y + box.max.y) / 2, piv = new THREE.Group(); piv.position.y = cy; [...g.children].forEach((o) => { o.position.y -= cy; piv.add(o); }); g.add(piv); g.userData.spin = piv; } // turns about its own centre in the close look
    const s = order.indexOf(k), a = -2.30 + s * 0.29 + (s > 0 ? 0.04 : 0), R = 0.96, home = new V3(MAP_O.x + R * Math.cos(a), MAP_O.y, MAP_O.z - R * Math.sin(a));
    g.position.copy(home); g.scale.setScalar(MINI_SCALE); LIVE4.add(g);
    const meshes = []; if (g.userData.photo) meshes.push(g.userData.photo.proxy); else g.traverse((o) => { if (o.isMesh) meshes.push(o); });
    // a soft contact shadow under the plinth
    const cs = new THREE.Mesh(new THREE.PlaneGeometry(0.21, 0.21), new THREE.MeshBasicMaterial({ map: WALL_SH, transparent: true, depthWrite: false, opacity: 0.7 })); cs.rotation.x = -Math.PI / 2; cs.position.y = 0.0006; if (!g.userData.photo) g.add(cs); g.traverse((o) => { o.castShadow = false; }); // the contact shadow is enough: cast shadows fell through the table onto the floor
    const r = solidBox(g).getBoundingSphere(new THREE.Sphere()).radius; // close-look framing follows the figure's size
    return { g, home, meshes, k, r };
  });
})();
const mapView = () => ({ target: b4(3.7, 2.84, 0.76), dir: new V3(0, 0.95, 1).normalize(), up: UP, dist: 24, fov: fovFor(2.3) });
function resetMinis() {
  if (LP.off) LP.off(); LP.placed = [false, false, false, false, false]; LP.drag = null;
  LP.insp = null; LP.rot = null; MINIS.forEach((M) => { gsap.killTweensOf(M.g.position); gsap.killTweensOf(M.g.rotation); gsap.killTweensOf(M.g.scale); M.g.position.copy(M.home); M.g.rotation.set(0, 0, 0); M.g.scale.setScalar(1); const sp = M.g.userData.spin; if (sp) { gsap.killTweensOf(sp.userData); sp.quaternion.identity(); } });
  SLOTS4.forEach((S) => { S.set('idle'); S.beam.material.opacity = 0; }); clearTrails(); loopSlots();
}
const slotNear = (p) => { let best = -1, bd = 0.11; LOOP_SLOTS.forEach(([sx, sy], k) => { const c = mapL(sx, sy), d = Math.hypot(p.x - c.x, p.z - c.z); if (d < bd) { bd = d; best = k; } }); return best; };
async function loopEnter(fly, review = false) {
  await fly; if (station !== 'maptable') return;
  mode = 'close'; closeClick = null; closeHover = null; closeUI.dataset.fb = 'side';
  const cvs = renderer.domElement;
  const tip = el('div', 'm4tip'); tip.style.display = 'none'; closeUI.append(tip);
  const ICO_LOOK = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 21 21M10.5 7.5v6M7.5 10.5h6"/></svg>';
  const ICO_DRAG = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 13V5.5a1.5 1.5 0 0 1 3 0V12M11 11.5v-8a1.5 1.5 0 0 1 3 0v8M14 11.5v-6a1.5 1.5 0 0 1 3 0v7M17 12.5V9a1.5 1.5 0 0 1 3 0v5.5a7 7 0 0 1-7 7h-1.2a6 6 0 0 1-4.6-2.2L4 15.2a1.6 1.6 0 0 1 2.4-2.1L8 14.7"/></svg>';
  const showTip = (k, p, cta = false) => { // the figure's caption; on hover also the two calls to action: look closer, drag to place
    const [x, y] = toStage(p.clone().applyMatrix4(LIVE4.matrixWorld)); tip.textContent = ''; tip.append(el('div', 'm4tip-t', T['M4_LOOP_S' + (k + 1)]));
    if (cta) { const c = el('div', 'm4tip-cta'); c.innerHTML = `<span>${ICO_LOOK}</span><span></span><span>${ICO_DRAG}</span><span></span>`; c.children[1].textContent = T.M4_LOOP_CTA_LOOK; c.children[3].textContent = T.M4_LOOP_CTA_DRAG; tip.append(c); }
    Object.assign(tip.style, { left: x + 'px', top: y - 20 + 'px', display: 'block' }); };
  const back = () => { if (LP.off) LP.off(); stopNarration(); feedback(null); done.add('maptable'); leaveObject('maptable'); };
  hint(T.M4_LOOP_Q, T.M4_LOOP_HINT);
  let busy = true;
  const intro = narrate('M4_LOOP_01'); if (!review) await intro; if (station !== 'maptable') return;
  busy = false;
  if (review) actions([{ label: T.UI_BACK, ghost: true, onClick: back }]);
  const plane = new THREE.Plane(), hit = new V3(), LIFT = 0.07;
  const miniAt = () => { for (const M of MINIS) if (!LP.placed[M.k] && ray.intersectObjects(M.meshes, false).length) return M; return null; };
  const idleSlots = loopSlots; idleSlots();
  let press = null;
  const hitOne = (M) => ray.intersectObjects(M.meshes, false).length > 0;
  const inspect = async (M) => { // close look: the figure rises, grows and can be turned freely; "Back" returns to the map
    LP.insp = M; LP.yaw = 0; LP.tilt = 0; busy = true; tip.style.display = 'none'; feedback(null); idleSlots();
    const ph = M.g.userData.photo;
    if (ph) { ph.loadFrames().then(() => { if (LP.insp === M) ph.show(LP.frame = 0); }); gsap.to(M.g.position, { y: M.home.y + 0.06, duration: 0.6, ease: 'power2.out' }); }
    else { gsap.to(M.g.position, { y: M.home.y + 0.08, duration: 0.6, ease: 'power2.out' }); gsap.to(M.g.scale, { x: 1.6, y: 1.6, z: 1.6, duration: 0.6, ease: 'power2.out' }); }
    const c = LIVE4.localToWorld(M.home.clone().add(new V3(0, ph ? 0.06 + ph.sp.position.y : 0.08 + 1.6 * M.g.userData.spin.position.y, 0)));
    await flyTo({ target: c, dir: ph ? new V3(0, Math.tan(25 * Math.PI / 180), 1).normalize() : new V3(0, 0.5, 1).normalize(), up: UP, dist: 24, fov: fovFor(ph ? 0.34 : Math.max(0.44, 4.0 * (M.r || 0.11))) }, 1.0); // from the side, a little above if (station !== 'maptable') return;
    hint(T.M4_LOOP_Q, T.M4_LOOP_INSPECT); actions([{ label: T.M4_LOOP_BACK, onClick: uninspect }]); busy = false;
  };
  const uninspect = async () => {
    const M = LP.insp; if (!M) return; actions([]); busy = true; LP.rot = null;
    gsap.to(M.g.rotation, { x: 0, y: 0, z: 0, duration: 0.6 }); gsap.to(M.g.scale, { x: 1, y: 1, z: 1, duration: 0.6 }); spinHome(M); gsap.to(M.g.position, { y: M.home.y, duration: 0.6 }); if (M.g.userData.photo) M.g.userData.photo.show('map');
    await flyTo(mapView(), 1.0); LP.insp = null; if (station !== 'maptable') return;
    hint(T.M4_LOOP_Q, T.M4_LOOP_HINT); if (review) actions([{ label: T.UI_BACK, ghost: true, onClick: back }]); busy = false;
  };
  const down = (e) => {
    if (busy || LP.drag || station !== 'maptable') return; setNdc(e);
    if (LP.insp) { if (hitOne(LP.insp)) { e.preventDefault(); downAt = null; LP.rot = { x: e.clientX, y: e.clientY, yaw: LP.yaw || 0, tilt: LP.tilt || 0, f: LP.frame || 0 }; cvs.style.cursor = 'grabbing'; } return; }
    const M = miniAt(); if (!M) return;
    e.preventDefault(); downAt = null; press = { M, x: e.clientX, y: e.clientY }; // no click for the room
  };
  const startDrag = (M) => {
    gsap.killTweensOf(M.g.position); gsap.killTweensOf(M.g.rotation);
    plane.set(new V3(0, 1, 0), -LIVE4.localToWorld(MAP_O.clone().add(new V3(0, LIFT, 0))).y);
    const p0 = ray.ray.intersectPlane(plane, hit) ? LIVE4.worldToLocal(hit.clone()) : M.g.position.clone();
    LP.drag = { M, off: new V3(M.g.position.x - p0.x, 0, M.g.position.z - p0.z) };
    gsap.to(M.g.position, { y: MAP_O.y + LIFT, duration: 0.18, ease: 'power2.out' });
    feedback(null); cvs.style.cursor = 'grabbing'; showTip(M.k, M.g.position.clone().add(new V3(0, 0.16, 0)));
  };
  const move = (e) => {
    setNdc(e);
    if (LP.rot) { const M = LP.insp, ph = M.g.userData.photo; if (ph) { LP.frame = LP.rot.f + Math.round((e.clientX - LP.rot.x) / 9); ph.show(LP.frame); return; } const sp = M.g.userData.spin; LP.yaw = LP.rot.yaw + (e.clientX - LP.rot.x) * 0.011; LP.tilt = THREE.MathUtils.clamp(LP.rot.tilt + (e.clientY - LP.rot.y) * 0.007, 0, 1.15); // turntable: round and round sideways, tipped towards the viewer only as far as the top view
      M.g.getWorldQuaternion(SPW).invert(); SPA.set(1, 0, 0).applyQuaternion(camera.quaternion).applyQuaternion(SPW); SPA.y = 0; SPA.normalize();
      sp.quaternion.setFromAxisAngle(SPA, LP.tilt).multiply(SPQ.setFromAxisAngle(UP, LP.yaw)); return; }
    if (LP.insp) { if (!busy) cvs.style.cursor = hitOne(LP.insp) ? 'grab' : 'default'; return; }
    if (press && !LP.drag && Math.hypot(e.clientX - press.x, e.clientY - press.y) > 6) startDrag(press.M);
    if (!LP.drag) { if (!busy && mode === 'close') { const M = miniAt(); cvs.style.cursor = M ? 'grab' : 'default'; if (M) showTip(M.k, M.g.position.clone().add(new V3(0, 0.15, 0)), true); else tip.style.display = 'none'; } return; }
    const { M, off } = LP.drag; if (!ray.ray.intersectPlane(plane, hit)) return;
    const q = LIVE4.worldToLocal(hit.clone()).add(off), dx = q.x - MAP_O.x, dz = q.z - MAP_O.z, d = Math.hypot(dx, dz), lim = 1.02;
    if (d > lim) { q.x = MAP_O.x + dx / d * lim; q.z = MAP_O.z + dz / d * lim; }
    const vx = q.x - M.g.position.x, vz = q.z - M.g.position.z;
    M.g.position.x = q.x; M.g.position.z = q.z; if (!M.g.userData.photo) { M.g.rotation.z = THREE.MathUtils.clamp(-vx * 6, -0.25, 0.25); M.g.rotation.x = THREE.MathUtils.clamp(vz * 6, -0.25, 0.25); }
    idleSlots(slotNear(M.g.position)); cvs.style.cursor = 'grabbing'; showTip(M.k, M.g.position.clone().add(new V3(0, 0.16, 0)));
  };
  const goHome = (M, dur = 0.55) => new Promise((res) => { gsap.to(M.g.rotation, { x: 0, z: 0, y: 0, duration: 0.3 }); gsap.timeline({ onComplete: res }).to(M.g.position, { x: M.home.x, z: M.home.z, y: M.home.y + 0.04, duration: dur, ease: 'power2.inOut' }).to(M.g.position, { y: M.home.y, duration: 0.18, ease: 'power2.in' }); });
  const up = async () => {
    if (LP.rot) { LP.rot = null; cvs.style.cursor = 'grab'; return; }
    if (press && !LP.drag) { const M = press.M; press = null; inspect(M); return; }
    press = null; if (!LP.drag) return; const { M } = LP.drag; LP.drag = null; cvs.style.cursor = 'default'; tip.style.display = 'none';
    const sk = slotNear(M.g.position); idleSlots(); busy = true;
    if (sk < 0) { await goHome(M); busy = false; return; }
    const next = LP.placed.indexOf(false);
    if (sk !== next || sk !== M.k) { // not due yet (step by step, starting with 1) or the wrong figure: it shakes and goes back to the rim
      const S = SLOTS4[sk], p = slotPos(sk); S.set('bad');
      await new Promise((res) => gsap.timeline({ onComplete: res }).to(M.g.position, { x: p.x, z: p.z, y: p.y + 0.02, duration: 0.16, ease: 'power2.out' }).to(M.g.rotation, { y: 0.12, duration: 0.05, yoyo: true, repeat: 5, ease: 'sine.inOut' }));
      if (sk !== next) feedback(T.M4_LOOP_ORDER.replace('{n}', next + 1), [], 'bad'); else feedback(T.M4_LOOP_WRONG, [T['M4_LOOP_S' + (sk + 1)]], 'bad');
      await goHome(M); S.state = 'idle'; loopSlots(); busy = false; return;
    }
    feedback(null);
    const S = SLOTS4[sk], p = slotPos(sk); // it fits: snaps in, the place lights up
    await new Promise((res) => gsap.timeline({ onComplete: res }).to(M.g.rotation, { x: 0, z: 0, y: 0, duration: 0.2 }, 0).to(M.g.position, { x: p.x, z: p.z, y: p.y + 0.012, duration: 0.18, ease: 'power2.out' }, 0).to(M.g.position, { y: p.y, duration: 0.22, ease: 'bounce.out' }));
    LP.placed[sk] = true; S.set('placed');
    gsap.fromTo(S.beam.material, { opacity: 0.55 }, { opacity: 0.12, duration: 1.4, ease: 'power2.out' });
    gsap.fromTo(S.beam.scale, { x: 0.8, z: 0.8, y: 0.2 }, { x: 1, z: 1, y: 1, duration: 0.6, ease: 'power3.out' });
    showTip(sk, p.clone().add(new V3(0, 0.2, 0)));
    if (sk > 0) await loopTravel(sk - 1); else await sleep(1300); // the way from the previous station to this one
    tip.style.display = 'none'; loopSlots(); if (station !== 'maptable') return;
    if (LP.placed.every(Boolean)) {
      LP.off();
      await loopFinale(); if (station !== 'maptable') return;
      feedback(T.M4_LOOP_FIN, [], 'ok'); if (!review) await narrate('M4_LOOP_02'); if (station !== 'maptable') return;
      actions([{ label: review ? T.UI_BACK : T.UI_CONTINUE, onClick: back }]); return;
    }
    busy = false;
  };
  if (LP.off) LP.off();
  cvs.addEventListener('pointerdown', down); addEventListener('pointermove', move); addEventListener('pointerup', up);
  LP.off = () => { press = null; LP.rot = null; cvs.removeEventListener('pointerdown', down); removeEventListener('pointermove', move); removeEventListener('pointerup', up); LP.off = null; tip.remove(); cvs.style.cursor = 'default'; };
  if (LP.placed.every(Boolean)) { LP.off(); actions([{ label: T.UI_BACK, onClick: back }]); }
}
async function loopFinale() { // the cycle closes: a new roll flies in an arc of light from the mill (5) back to the washroom (1), then the whole road glows and every figure pulses once
  const mp = (k, h) => { const [x, y] = LOOP_SLOTS[k]; return new V3(x * RMS, TER.ROADH + h, -y * RMS); };
  const a = mp(4, 0.06), b = mp(0, 0.06), mid = a.clone().lerp(b, 0.5); mid.y += 0.42; mid.x += 0.55 * RMS;
  const curve = new THREE.CatmullRomCurve3([a, a.clone().lerp(mid, 0.45).add(new V3(0, 0.1, 0)), mid, b.clone().lerp(mid, 0.45).add(new V3(0, 0.1, 0)), b]);
  const TS = 160, RS = 8, tube = new THREE.Mesh(new THREE.TubeGeometry(curve, TS, 0.0032, RS, false), TRAIL_M.clone()); tube.geometry.setDrawRange(0, 0); tube.renderOrder = 5; MAPG.add(tube); LP.trails.push(tube);
  const roll = newRoll(), glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW_T, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); glow.scale.setScalar(0.11); MAPG.add(roll); MAPG.add(glow);
  roll.scale.setScalar(0.01); gsap.to(roll.scale, { x: 1.4, y: 1.4, z: 1.4, duration: 0.4, ease: 'back.out(2)' });
  const s = { t: 0 };
  await new Promise((res) => gsap.to(s, { t: 1, duration: 3.4, ease: 'power1.inOut', onComplete: res, onUpdate: () => { const p = curve.getPointAt(s.t); roll.position.copy(p); glow.position.copy(p); roll.rotation.set(s.t * Math.PI * 2, 0, s.t * Math.PI * 3); tube.geometry.setDrawRange(0, Math.floor(s.t * TS) * RS * 6); } }));
  tube.geometry.setDrawRange(0, Infinity);
  await new Promise((res) => gsap.to(roll.scale, { x: 0.01, y: 0.01, z: 0.01, duration: 0.35, ease: 'power2.in', onComplete: res })); MAPG.remove(roll); MAPG.remove(glow); glow.material.dispose();
  LP.trails.forEach((m) => gsap.fromTo(m.material, { opacity: 1 }, { opacity: 0.6, duration: 1.4, ease: 'power2.out' })); // the whole road lights up
  SLOTS4.forEach((S, i) => gsap.to(S.beam.material, { opacity: 0.5, duration: 0.3, delay: i * 0.12, yoyo: true, repeat: 1 }));
  MINIS.forEach((M, i) => { const sp = M.g.userData.spin; if (sp) gsap.fromTo(sp.scale, { x: 1, y: 1, z: 1 }, { x: 1.12, y: 1.12, z: 1.12, duration: 0.28, delay: 0.1 + i * 0.12, yoyo: true, repeat: 1, ease: 'sine.inOut' }); });
  await sleep(1400);
}

// ---------- Station 3: the sales counter – feature becomes benefit, the question comes out of the dispenser ----------
const DSP = { x: 6.6, y: 4.29, z: 1.62 }; // wall face of the display panel behind the counter; z = paper slot height
(() => { // display panel standing behind the counter, the HYGINITY dispenser on it facing the room
  const panel = new THREE.Mesh(roundBox(1.0, 2.25, 0.05, 0.01, 6), lmat4({ color: '#f6f4f0', roughness: 0.6 })); panel.position.copy(lp(DSP.x, DSP.y + 0.025, 1.125)); LIVE4.add(panel);
  const band = new THREE.Mesh(new THREE.BoxGeometry(1.002, 0.03, 0.052), lmat4({ color: PINK })); band.position.copy(lp(DSP.x, DSP.y + 0.025, 2.1)); LIVE4.add(band);
  const H = hyginity('R2'); H.g.position.copy(lp(DSP.x, DSP.y, DSP.z + HY_DIMS.R2[1] / 2 + 0.004)); LIVE4.add(H.g); DSP.front = H.front; DSP.meshes = [panel, band]; H.g.traverse((o) => { if (o.isMesh) DSP.meshes.push(o); }); // local +z (out of the panel) = towards the front of the room
  H.g.traverse((o) => { if (o.isMesh && o.material.envMap) { o.material.envMap = roomEnv4; o.material.needsUpdate = true; } });
  const tab = hySheet(TWL.W, 0.07, H.g, 0, -HY_DIMS.R2[1] / 2 - 0.004, 0.13, 0.12, Object.assign(HYM_BASE.paper.clone(), { envMap: roomEnv4 })); DSP.tab = tab;
})();
const DSP_SHADE = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: WALL_SH, transparent: true, depthWrite: false, opacity: 0 })); // soft shadow of the sheet on the panel, so the white paper stands out
LIVE4.add(DSP_SHADE);
DSP_SHADE.userData.fit = (pull) => { DSP_SHADE.material.opacity = Math.min(0.7, pull / 0.1); DSP_SHADE.scale.set(TWL.W + 0.1, pull + 0.08, 1); DSP_SHADE.position.copy(lp(DSP.x + 0.012, DSP.y - 0.004, DSP.z - pull / 2 - 0.012)); };
const TWL4 = { x: 0.13, y: 0, z: DSP.z, tab: 0.17, cta: () => T.M4_FB_CTA, shade: DSP_SHADE, toW: (out, lat, h) => b4(DSP.x + lat, DSP.y - out, h), env: () => roomEnv4 };
const ctrView = () => ({ target: b4(DSP.x, DSP.y - 0.1, 1.67), dir: new V3(0.08, 0.12, 1).normalize(), up: UP, dist: 24, fov: fovFor(1.3) });
const towelView = () => ({ target: b4(DSP.x, DSP.y - 0.2, DSP.z - 0.236), dir: new V3(0.03, 0.1, 1).normalize(), up: UP, dist: 24, fov: fovFor(0.585) }); // straight onto the pulled-out sheet: question and answers fill the stage
const FB_OK = [2, 2, 2]; // the benefit is the second statement in every round (shown in this order)
function drawFeature(g, w, h, st) {
  const pad = 40; g.fillStyle = PINK; g.font = '700 30px "Restart Hard"'; g.fillText(T.M4_FB_FEAT.toUpperCase(), pad, 120);
  g.fillStyle = '#1d1d1b'; g.font = '700 36px "Restart Hard"'; let y = wrapText(g, T['M4_FB_F' + st.r], pad, 168, w - pad * 2, 44) + 10;
  g.fillStyle = '#5a5a58'; g.font = '400 30px "Restart Hard"'; y = wrapText(g, T.M4_FB_ASK, pad, y + 8, w - pad * 2, 38) + 14;
  const regs = [];
  [1, 2, 3].forEach((k) => {
    const ok = st.answered && k === FB_OK[st.r - 1], bad = st.bad === k, r = { id: k, x: pad, y, w: w - pad * 2, h: 136 };
    g.fillStyle = ok ? 'rgba(46,139,87,0.16)' : bad ? 'rgba(192,57,43,0.14)' : st.hover === k ? 'rgba(225,0,125,0.08)' : 'rgba(255,255,255,0.55)';
    g.beginPath(); g.roundRect(r.x, r.y, r.w, r.h, 16); g.fill();
    g.setLineDash(ok || bad ? [] : [10, 8]); g.lineWidth = ok || bad || st.hover === k ? 6 : 4; g.strokeStyle = ok ? '#2e8b57' : bad ? '#c0392b' : st.hover === k ? PINK : '#a39684'; g.stroke(); g.setLineDash([]);
    g.fillStyle = ok ? '#1f6b41' : bad ? '#a0302a' : '#1d1d1b'; g.font = '500 30px "Restart Hard"';
    const n = (() => { let l = 1, line = ''; for (const wd of T[`M4_FB_O${st.r}${k}`].split(' ')) { const t = line ? line + ' ' + wd : wd; if (line && g.measureText(t).width > r.w - 44) { l++; line = wd; } else line = t; } return l; })(); // centred in its frame, one to three lines
    wrapText(g, T[`M4_FB_O${st.r}${k}`], r.x + 22, r.y + (r.h - n * 37) / 2 + 28, r.w - 44, 37);
    regs.push(r); y += r.h + 16;
  });
  if (st.answered) { g.fillStyle = '#1f6b41'; g.font = '500 27px "Restart Hard"'; wrapText(g, T.M4_FB_OK, pad, y + 30, w - pad * 2, 36); }
  return st.answered ? [] : regs;
}
let ctrRun = 0;
async function ctrEnter(fly, review = false) {
  const run = ++ctrRun, gone = () => station !== 'counter' || run !== ctrRun; // left, or left and opened again: the old run must not go on
  await fly; if (gone()) return;
  mode = 'close'; closeClick = null; closeHover = null; closeUI.dataset.fb = 'side'; useTowelSlot(TWL4);
  DSP.tab.visible = false;
  const back = () => { stopNarration(); note(null); feedback(null); closeClick = null; closeHover = null; removeTowels(); DSP.tab.visible = true; done.add('counter'); leaveObject('counter'); };
  if (review) actions([{ label: T.UI_BACK, onClick: back }]);
  hint(T.M4_FB_Q, T.M4_FB_PULL);
  const intro = narrate('M4_FB_01');
  const count = (n) => T.M4_FB_COUNT.replace('{n}', String(n));
  async function round(r) {
    const st = { r, out: false }; const t = makeTowel3D((g, w, h) => (st.out ? drawFeature(g, w, h, st) : [])); t.onOut = () => { st.out = true; t.redraw(); }; // the hanging end is plain paper, the print appears as the sheet slides out
    await new Promise((res) => pullTowel(t, res, r === 1 && !review ? intro : null));
    if (gone()) return;
    if (r > 1 && SHOW_REVIEW_NOTES) note('DRAFT FOR YOUR APPROVAL: We wrote feature ' + r + ' and its three statements (your concept contains one example). Please approve them or send us your changes.');
    hint(T.M4_FB_Q, count(r));
    flyTo(towelView(), 1.0); // close to the sheet, so question and answers are easy to read; the answers can be clicked at once
    await new Promise((res) => {
      closeHover = () => { const id = st.answered ? null : towelRegion(t); if (st.hover !== id) { st.hover = id; t.redraw(); } return id !== null; };
      closeClick = () => {
        const id = towelRegion(t); if (id === null || st.answered) return;
        if (id !== FB_OK[r - 1]) { st.bad = id; st.hover = null; t.redraw(); feedback(T.UI_NOT_QUITE, [T.M4_FB_NO], 'bad'); return; }
        st.answered = true; st.bad = null; st.hover = null; closeClick = null; closeHover = null; t.redraw(); feedback(T.UI_CORRECT, r === 3 ? [T.M4_FB_DONE] : [], 'ok'); res();
      };
    });
    if (gone() || r === 3) return; // the last sheet stays: right answer, "all done" and Continue are on the screen together
    await new Promise((res) => actions([{ label: T.M4_FB_NEXT, onClick: res }]));
    if (gone()) return;
    actions([]); feedback(null); note(null); hint(T.M4_FB_Q, T.M4_FB_PULL2); await Promise.all([tearTowel3D(t), flyTo(ctrView(), 1.0)]);
  }
  for (let r = 1; r <= 3; r++) { await round(r); if (gone()) return; }
  done.add('counter'); updateProgress(); hint(T.M4_FB_Q, T.M4_FB_DONE);
  actions([{ label: review ? T.UI_BACK : T.UI_CONTINUE, onClick: back }]);
  narrate('M4_FB_02');
}

function deskProps(src) { // crisp replacements for the small desk objects the AI mesh rendered mushy (cut out of desk_ai.glb): keyboard, mouse, mug, webcam, monitor foot, lamp; model units, Blender coordinates
  const T = 0.1408, P = (x, y, z) => new V3(x, z, -y), add = (geo, mat, at, ry = 0) => { const m = new THREE.Mesh(geo, mat); m.position.copy(at); m.rotation.y = ry; m.castShadow = m.receiveShadow = true; src.add(m); return m; };
  const alu = lmat4({ color: '#c8cacc', metalness: 0.85, roughness: 0.32, envMapIntensity: 1.0 }), black = lmat4({ color: '#1c1c1e', metalness: 0.25, roughness: 0.42 });
  const white = new THREE.MeshPhysicalMaterial({ color: '#f4f4f2', roughness: 0.32, clearcoat: 0.5, clearcoatRoughness: 0.25, envMap: roomEnv4, envMapIntensity: 0.8 });
  // keyboard: aluminium wedge with low white keys (main block, arrows, numpad) and printed legends
  { const W = 0.484, D = 0.17, g = new THREE.Group(); g.position.copy(P(-0.039, 0.212, T)); g.rotation.x = -0.055; src.add(g); // front edge low, back raised
    const base = new THREE.Mesh(new RoundedBoxGeometry(W, 0.009, D, 3, 0.0035), alu); base.position.set(0, 0.0045 + D / 2 * 0.055, 0); base.castShadow = base.receiveShadow = true; g.add(base);
    const top = 0.009 + D / 2 * 0.055, u = (W - 0.024) / 22.6, rows = [0.75, 1, 1, 1, 1, 1], keys = [];
    const L = [ // rows back to front: [width in u, legend] per key; '' = no legend; null width = gap
      [[1, 'esc'], ...'F1 F2 F3 F4 F5 F6 F7 F8 F9 F10 F11 F12'.split(' ').map((t) => [1, t]), [1, ''], [1, ''], [0.3], [1, ''], [1, ''], [1, ''], [0.3], [1, ''], [1, ''], [1, ''], [1, '']],
      [...'^ 1 2 3 4 5 6 7 8 9 0 ß ´'.split(' ').map((t) => [1, t]), [2, '⌫'], [0.3], [1, 'fn'], [1, '⇱'], [1, '⇞'], [0.3], [1, 'clr'], [1, '='], [1, '/'], [1, '*']],
      [[1.5, '⇥'], ...'Q W E R T Z U I O P Ü +'.split(' ').map((t) => [1, t]), [1.5, ''], [0.3], [1, '⌦'], [1, '⇲'], [1, '⇟'], [0.3], [1, '7'], [1, '8'], [1, '9'], [1, '−']],
      [[1.75, '⇪'], ...'A S D F G H J K L Ö Ä #'.split(' ').map((t) => [1, t]), [1.25, '↩'], [0.3], [3], [0.3], [1, '4'], [1, '5'], [1, '6'], [1, '+']],
      [[1.25, '⇧'], ...'< Y X C V B N M , . -'.split(' ').map((t) => [1, t]), [2.75, '⇧'], [0.3], [1], [1, '↑'], [1], [0.3], [1, '1'], [1, '2'], [1, '3'], [1, '⌤']],
      [[1, 'fn'], [1, 'ctrl'], [1.25, '⌥'], [1.5, '⌘'], [6.5, ''], [1.5, '⌘'], [1.25, '⌥'], [1, ''], [0.3], [1, '←'], [1, '↓'], [1, '→'], [0.3], [2, '0'], [1, ','], [1, '⌤']],
    ];
    const cv = document.createElement('canvas'), PX = 4096 / W; cv.width = 4096; cv.height = Math.round(D * PX); const cx = cv.getContext('2d'); cx.fillStyle = '#4a4c50'; cx.textAlign = 'center'; cx.textBaseline = 'middle';
    let z = -D / 2 + 0.03; // back margin
    L.forEach((row, ri) => { const h = rows[ri] * u; let x = -W / 2 + 0.012;
      row.forEach(([w, t]) => { const kw = w * u; if (t !== undefined) {
          const kg = new RoundedBoxGeometry(kw - 0.0028, 0.0042, h - 0.0028, 2, 0.0012); kg.translate(x + kw / 2, top + 0.0021, z + h / 2); keys.push(kg);
          if (t) { const fs = (t.length > 2 ? 0.0042 : t.length > 1 ? 0.005 : 0.0062) * PX; cx.font = `500 ${fs}px Helvetica, Arial, sans-serif`; cx.fillText(t, (x + kw / 2 + W / 2) * PX, (z + h / 2 + D / 2) * PX); } }
        x += kw; });
      z += h; });
    const km = new THREE.Mesh(mergeGeometries(keys), lmat4({ color: '#f7f7f5', roughness: 0.55 })); km.castShadow = km.receiveShadow = true; g.add(km);
    const lt = new THREE.CanvasTexture(cv); lt.colorSpace = THREE.SRGBColorSpace; lt.anisotropy = 16;
    const lg = new THREE.Mesh(new THREE.PlaneGeometry(W, D), new THREE.MeshBasicMaterial({ map: lt, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); lg.rotation.x = -Math.PI / 2; lg.position.y = top + 0.0043; g.add(lg); }
  // mouse: white glossy shell on a thin aluminium foot
  { const g = new THREE.Group(); g.position.copy(P(0.30, 0.194, T)); src.add(g);
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.003, 48), alu); foot.scale.set(0.044, 1, 0.055); foot.position.y = 0.0015; g.add(foot);
    const sh = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 24, 0, Math.PI * 2, 0, Math.PI / 2), white); sh.scale.set(0.045, 0.021, 0.056); sh.position.y = 0.003; sh.castShadow = sh.receiveShadow = true; g.add(sh);
    const seam = new THREE.Mesh(new THREE.BoxGeometry(0.0008, 0.0006, 0.03), lmat4({ color: '#9a9a98' })); seam.position.set(0, 0.0238, -0.03); seam.rotation.x = 0.35; g.add(seam); }
  // mug: white ceramic, coffee inside, handle to the right
  { const g = new THREE.Group(); g.position.copy(P(0.762, 0.19, T)); src.add(g); const R = 0.054, H = 0.112;
    const prof = [[0, 0.001], [R * 0.86, 0], [R * 0.97, 0.004], [R, 0.014], [R, H - 0.003], [R - 0.0015, H], [R - 0.0045, H], [R - 0.005, H - 0.004], [R - 0.005, 0.012], [0, 0.011]].map(([r, y]) => new THREE.Vector2(r, y));
    const mug = new THREE.Mesh(new THREE.LatheGeometry(prof, 72), white); mug.castShadow = mug.receiveShadow = true; g.add(mug);
    const cof = new THREE.Mesh(new THREE.CircleGeometry(R - 0.005, 48), lmat4({ color: '#2b1a10', roughness: 0.15, envMapIntensity: 1.1 })); cof.rotation.x = -Math.PI / 2; cof.position.y = H * 0.8; g.add(cof);
    const hd = new THREE.Mesh(new THREE.TorusGeometry(0.029, 0.0065, 20, 40, Math.PI * 1.15), white); hd.rotation.z = -Math.PI / 2 - Math.PI * 0.075; hd.scale.set(1, 1.25, 1); hd.position.set(R - 0.004, H * 0.52, 0); hd.castShadow = true; g.add(hd); }
  // webcam clipped on the monitor's top edge (top z 0.79, front face y 0.5105)
  { const g = new THREE.Group(); g.position.copy(P(0, 0.522, 0.79)); src.add(g);
    const body = new THREE.Mesh(new RoundedBoxGeometry(0.11, 0.034, 0.032, 6, 0.014), black); body.position.set(0, 0.022, 0.006); body.castShadow = true; g.add(body);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.0105, 0.0022, 12, 40), lmat4({ color: '#0c0c0d', metalness: 0.6, roughness: 0.25 })); ring.position.set(0, 0.022, 0.0225); g.add(ring);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.0095, 40), new THREE.MeshPhysicalMaterial({ color: '#05070c', roughness: 0.05, metalness: 0.2, clearcoat: 1, envMap: roomEnv4, envMapIntensity: 1.4 })); lens.position.set(0, 0.022, 0.0223); g.add(lens);
    const pup = new THREE.Mesh(new THREE.CircleGeometry(0.0035, 24), new THREE.MeshBasicMaterial({ color: '#1a2a4a' })); pup.position.set(0, 0.022, 0.0226); g.add(pup);
    const led = new THREE.Mesh(new THREE.CircleGeometry(0.0013, 16), new THREE.MeshBasicMaterial({ color: '#d8ffe6' })); led.position.set(0.03, 0.022, 0.0224); g.add(led);
    const clip = new THREE.Mesh(new RoundedBoxGeometry(0.05, 0.006, 0.05, 2, 0.002), black); clip.position.set(0, 0.003, -0.012); g.add(clip);
    const back = new THREE.Mesh(new RoundedBoxGeometry(0.045, 0.06, 0.006, 2, 0.002), black); back.position.set(0, -0.025, -0.036); back.rotation.x = 0.12; g.add(back); }
  // monitor foot: aluminium plate and the lower part of the column
  { const plate = add(new RoundedBoxGeometry(0.318, 0.009, 0.226, 4, 0.004), alu, P(-0.001, 0.606, T + 0.0045));
    const col = add(new RoundedBoxGeometry(0.056, 0.118, 0.042, 4, 0.008), alu, P(0, 0.611, T + 0.009 + 0.059)); }
  // desk lamp: black base, square pole, flat LED arm (as in the reference)
  { const g = new THREE.Group(); g.position.copy(P(-0.761, 0.5775, T)); g.rotation.y = -0.876; src.add(g); // base long axis along local x
    const b = new THREE.Mesh(new RoundedBoxGeometry(0.182, 0.013, 0.088, 4, 0.005), black); b.position.y = 0.0065; b.castShadow = b.receiveShadow = true; g.add(b);
    const btn = new THREE.Mesh(new THREE.CircleGeometry(0.006, 24), lmat4({ color: '#8a8a8c', metalness: 0.6, roughness: 0.3 })); btn.rotation.x = -Math.PI / 2; btn.position.set(0.055, 0.0131, 0); g.add(btn);
    const pl = new THREE.Mesh(new RoundedBoxGeometry(0.022, 0.43, 0.022, 2, 0.004), black); pl.position.set(-0.07, 0.013 + 0.215, 0); pl.castShadow = true; g.add(pl);
    const hinge = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.03, 24), black); hinge.rotation.x = Math.PI / 2; hinge.position.set(-0.07, 0.445, 0); g.add(hinge);
    const arm = new THREE.Group(); arm.position.set(-0.07, 0.445, 0); arm.rotation.z = -0.06; g.add(arm);
    const a = new THREE.Mesh(new RoundedBoxGeometry(0.33, 0.012, 0.036, 3, 0.005), black); a.position.set(0.155, 0, 0); a.castShadow = true; arm.add(a);
    const ledp = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.024), new THREE.MeshBasicMaterial({ color: '#fff6e8' })); ledp.rotation.x = Math.PI / 2; ledp.position.set(0.19, -0.0062, 0); arm.add(ledp); }
}
// ---------- Station 4: the lounge – a video call with a customer (three situations, then the knowledge check) ----------
const CALL_SIT = [ // customer question, the three answers (B is right), customer reactions
  { q: 'M4_CUST_S1_Q', ok: 1 }, { q: 'M4_CUST_S2_Q', ok: 1 }, { q: 'M4_CUST_S3_Q', ok: 1 },
];
const KC_OK = [0, 2, 4];
const CALL_NOTE = 'DRAFT FOR YOUR APPROVAL: We wrote this dialogue – the customer\'s questions, your answer options and his reactions. Please approve it or send us your changes.';
// the workstation for the call (replaces the lounge with sofa and wall TV): AI model from Chris's Higgsfield sheet (Tripo H3.1; small objects cut out and rebuilt in deskProps), desk 1.6 m wide, monitor facing into the room
await breathe();
const DESK = await (async () => {
  const src = await aiModel('models/desk_ai.glb'), k = 1.6 / 1.88, g = new THREE.Group(); // model units: desk 1.88 wide, floor at z = -0.741 (Blender)
  src.scale.setScalar(k); g.add(src); g.rotation.y = Math.PI / 2; g.position.copy(b4(0.74, 1.47, 0.741 * k)); scene.add(g);
  // the monitor's screen (Blender x -0.416..0.448, z 0.172..0.682, front face y 0.456): a black plane the call is laid onto
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.866 * k, 0.49 * k), new THREE.MeshBasicMaterial({ color: '#0d0e10' }));
  scr.position.set(0, 0.527 * k, -0.507 * k); g.add(scr); // three.js local: x = Blender x, y = Blender z, z = -Blender y
  src.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  deskProps(src);
  const plant = await aiModel('models/plant_ai.glb'); plant.position.set(-0.585, 0.1408, -0.535); plant.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; } }); src.add(plant); // own Higgsfield sheet (Tripo H3.1 multiview, soil repainted brown), pot covers the cut-out footprint
  g.updateMatrixWorld(true); return { g, scr, meshes: [src, scr] };
})();
showMeshes(['LNG_']).forEach((m) => { if (!/^LNG_(pot|leaf|stem)/.test(m.name)) retire(m); });
(() => { // the baked room light still carries the lounge: a framed brand print covers the dark patch where the TV hung, a rug the shadow of the side table
  const tv = new THREE.Box3().setFromObject(N4.LNG_screen_bezel), tb = new THREE.Box3().setFromObject(N4.LNG_table_top), c = tv.getCenter(new V3()), sz = tv.getSize(new V3());
  const W = Math.max(sz.z + 0.24, (sz.y + 0.24) * 16 / 9), H = W * 9 / 16, img = posterTex.clone(); img.flipY = true; img.needsUpdate = true;
  const pr = new THREE.Group(); pr.position.set(tv.min.x + 0.018, c.y + 0.04, c.z); pr.rotation.y = Math.PI / 2; scene.add(pr);
  const frame = new THREE.Mesh(roundBox(W + 0.07, H + 0.07, 0.03, 0.004, 2), lmat4({ color: '#1f1f22', roughness: 0.45 })); frame.position.z = -0.002; pr.add(frame);
  const mat = new THREE.Mesh(new THREE.PlaneGeometry(W + 0.02, H + 0.02), lmat4({ color: '#fbfaf7', roughness: 0.9 })); mat.position.z = 0.0135; pr.add(mat);
  const pic = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.06, H - 0.06), lmat4({ map: img, roughness: 0.55 })); pic.position.z = 0.0142; pr.add(pic);
  frame.castShadow = true;
  const tc = tb.getCenter(new V3()), rug = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 2.4), lmat4({ map: rep(TX.rug_albedo, 1.6, 2.2), normalMap: rep(TX.rug_normal, 1.6, 2.2), color: '#d9d6d0', roughness: 0.97, envMapIntensity: 0.2 }));
  rug.rotation.x = -Math.PI / 2; rug.position.set(tc.x - 0.05, Y4 + 0.004, tc.z); rug.receiveShadow = true; scene.add(rug);
})(); // sofa, side table and wall TV go; the plant stays
const callView = () => { const c = DESK.scr.getWorldPosition(new V3()); return { target: c.add(new V3(0, -0.13, 0)), dir: new V3(1, 0.16, 0.05).normalize(), up: UP, dist: 24, fov: fovFor(1.12) }; }; // monitor in the upper part, the dialogue menu below
function snapshotChar() { // a still of the player character from the front for the self view of the call
  const rt = new THREE.WebGLRenderTarget(320, 240); const cam = new THREE.PerspectiveCamera(26, 4 / 3, 0.1, 20);
  const p = player.root.position, yaw = player.yaw, fwd = new V3(Math.sin(yaw), 0, Math.cos(yaw));
  cam.position.copy(p).add(new V3(0, 1.52, 0)).addScaledVector(fwd, 1.25); cam.lookAt(p.clone().add(new V3(0, 1.45, 0)));
  const vis = scene.children.map((o) => [o, o.visible]); scene.children.forEach((o) => { if (o !== player.root && !o.isLight) o.visible = false; });
  const bg = scene.background; scene.background = new THREE.Color('#d9d3cb');
  const ops = charMeshes().map((m) => [m, m.material.opacity, m.visible]); ops.forEach(([m]) => { m.material.opacity = 1; m.visible = true; }); // the character is faded out in the close-up
  const rootVis = player.root.visible; player.root.visible = true; player.root.updateMatrixWorld(true);
  renderer.setRenderTarget(rt); renderer.render(scene, cam); renderer.setRenderTarget(null);
  scene.background = bg; vis.forEach(([o, v]) => { o.visible = v; }); ops.forEach(([m, o, v]) => { m.material.opacity = o; m.visible = v; }); player.root.visible = rootVis;
  const px = new Uint8Array(320 * 240 * 4); renderer.readRenderTargetPixels(rt, 0, 0, 320, 240, px); rt.dispose();
  const c = document.createElement('canvas'); c.width = 320; c.height = 240; const g = c.getContext('2d'), im = g.createImageData(320, 240);
  for (let y = 0; y < 240; y++) im.data.set(px.subarray((239 - y) * 1280, (240 - y) * 1280), y * 1280);
  for (let i = 0; i < im.data.length; i += 4) for (let j = 0; j < 3; j++) im.data[i + j] = 255 * Math.pow(im.data[i + j] / 255, 1 / 2.2); // linear -> sRGB
  g.putImageData(im, 0, 0); return c;
}
function liveSelf() { // live self view for the call: a copy of the player's character in its normal idle animation (not the thinking pose of the station), on its own small renderer; the dialogue portrait mirrors it
  const W = 480, H = 360, r = new THREE.WebGLRenderer({ antialias: true, alpha: false, preserveDrawingBuffer: true }); r.setSize(W, H, false); r.setPixelRatio(1);
  r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = renderer.toneMapping; r.toneMappingExposure = renderer.toneMappingExposure;
  const sc = new THREE.Scene(); sc.background = new THREE.Color('#d9d3cb');
  sc.add(new THREE.HemisphereLight('#fffaf2', '#cfc4b4', 1.6)); const key = new THREE.DirectionalLight('#ffffff', 2.2); key.position.set(1.2, 2.4, 2.2); sc.add(key);
  const fill = new THREE.DirectionalLight('#ffe9f4', 0.8); fill.position.set(-1.5, 1.6, 1.0); sc.add(fill);
  const ch = cloneSkinned(player.root); ch.position.set(0, 0, 0); ch.rotation.set(0, 0, 0); ch.visible = true;
  ch.traverse((o) => { if (o.isMesh && o.material) { o.visible = true; o.material = o.material.clone(); o.material.opacity = 1; o.material.transparent = false; } }); // the original is faded out and hidden (visible = false) in the close-up, the copy must not be
  ch.children.forEach((o) => { if (o.isMesh && (o.geometry.type === 'PlaneGeometry' || o.geometry.type === 'CylinderGeometry')) o.visible = false; }); // no floor blob, no hit cylinder
  sc.add(ch);
  const mx = new THREE.AnimationMixer(ch); mx.clipAction(player.acts.idle.getClip()).play();
  const cam = new THREE.PerspectiveCamera(26, W / H, 0.1, 20); cam.position.set(0, 1.5, 1.3); cam.lookAt(0, 1.43, 0);
  const por = document.createElement('canvas'); por.width = por.height = 240; const pg = por.getContext('2d');
  let seen = false, last = performance.now();
  const tick = () => {
    const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (r.domElement.isConnected) seen = true; else if (seen) { stop(); return; }
    mx.update(dt); r.render(sc, cam); const q = H * 0.66; pg.drawImage(r.domElement, (W - q) / 2, 4, q, q, 0, 0, 240, 240); // head and shoulders for the portrait
  };
  const stop = () => { gsap.ticker.remove(tick); mx.stopAllAction(); ch.traverse((o) => { if (o.isMesh && o.material) o.material.dispose(); }); r.dispose(); r.forceContextLoss(); };
  gsap.ticker.add(tick); tick();
  return { canvas: r.domElement, portrait: por };
}
function custClip(id) { // plays the customer's clip; until the videos are in, a still card with the line as subtitle and a reading time
  const box = document.querySelector('.m4cust'); if (!box) return Promise.resolve();
  const txt = box.querySelector('.m4sub'); txt.textContent = T[id]; txt.style.opacity = 1;
  const dlg = document.querySelector('.m4dlg'); if (dlg) gsap.to(dlg, { opacity: 0, y: 24, duration: 0.3 }); // the dialogue menu steps aside while the customer speaks (subtitles stay readable)
  const v = box.querySelector('video');
  return new Promise((res) => {
    let doneP = false; const fin = () => { if (doneP) return; doneP = true; gsap.to(txt, { opacity: 0, duration: 0.4, delay: 0.6 }); if (dlg) gsap.to(dlg, { opacity: 1, y: 0, duration: 0.35, delay: 0.3 }); res(); };
    v.onerror = () => { v.style.opacity = 0; setTimeout(fin, Math.max(2600, T[id].length * 62)); };
    v.onended = fin; v.src = `video/${id}.mp4`; v.muted = muted; v.style.opacity = 1;
    v.play().catch(() => { v.style.opacity = 0; setTimeout(fin, Math.max(2600, T[id].length * 62)); });
  });
}
async function callEnter(fly, review = false) {
  await fly; if (station !== 'lounge') return;
  mode = 'close'; closeClick = null; closeHover = null; closeUI.dataset.fb = 'top';
  const back = () => { stopNarration(); note(null); feedback(null); closeUI.querySelector('.m4call')?.remove(); closeUI.querySelector('.m4bubble')?.remove(); closeUI.querySelector('.m4dlg')?.remove(); done.add('lounge'); leaveObject('lounge'); };
  hint(T.M4_CALL_Q, '');
  const sr = (() => { const s = DESK.scr; s.updateWorldMatrix(true, false); const g = s.geometry; g.computeBoundingBox(); const b = g.boundingBox, xs = [], ys = [];
    for (const x of [b.min.x, b.max.x]) for (const y of [b.min.y, b.max.y]) for (const z of [b.min.z, b.max.z]) { const [px, py] = toStage(new V3(x, y, z).applyMatrix4(s.matrixWorld)); xs.push(px); ys.push(py); }
    return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; })();
  const call = el('div', 'm4call'); Object.assign(call.style, { left: sr[0] + 'px', top: sr[1] + 'px', width: sr[2] - sr[0] + 'px', height: sr[3] - sr[1] + 'px' });
  const cust = el('div', 'm4cust'); const vid = document.createElement('video'); vid.playsInline = true; vid.preload = 'auto'; cust.append(vid);
  const tag = el('div', 'm4tag'); tag.append(el('b', null, T.M4_CALL_WHO), el('span', null, T.M4_CALL_NAME)); cust.append(tag, el('div', 'm4sub'));
  const self = el('div', 'm4self'); const live = liveSelf(), shot = live.canvas; shot.className = 'm4shot'; self.append(shot);
  const bubble = el('div', 'm4bubble'); Object.assign(bubble.style, { right: 1920 - sr[2] + 'px', top: sr[3] + 26 + 'px' }); // the learner's line stands below the monitor, so it never covers the customer's face
  call.append(cust, self); closeUI.append(call, bubble);
  // dialogue menu as in a video game: portrait of the player's character, name, then the answers to choose from (the character does not speak; the chosen line appears as a speech bubble)
  const dlg = el('div', 'm4dlg'), por = el('div', 'm4por'), dbody = el('div', 'm4dbody'), panel = el('div', 'm4panel');
  const pshot = live.portrait; por.append(pshot); dbody.append(el('div', 'm4dname', T.M4_CALL_YOU), panel); dlg.append(por, dbody); closeUI.append(dlg);
  gsap.fromTo(dlg, { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.5, delay: 0.2 });
  gsap.fromTo(call, { opacity: 0, scale: 0.96 }, { opacity: 1, scale: 1, duration: 0.5 });
  if (!review) { await narrate('M4_CALL_01'); if (station !== 'lounge') return; }
  // the call comes in: incoming-call screen on the monitor with a ring, the call starts when the learner accepts it
  {
    const ring = el('div', 'm4ring'), ph = el('div', 'm4rphoto'), btn = el('button', 'm4accept');
    ring.style.backgroundImage = 'url(video/M4_CUST_poster.jpg)'; ph.style.backgroundImage = 'url(video/M4_CUST_poster.jpg)';
    btn.innerHTML = '<svg viewBox="0 0 24 24" width="30" height="30" fill="currentColor"><path d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1z"/></svg><span></span>';
    btn.querySelector('span').textContent = T.M4_CALL_ACCEPT;
    const box = el('div', 'm4rbox'); box.append(ph, el('div', 'm4rkind', T.M4_CALL_INCOMING), el('b', null, T.M4_CALL_WHO), el('span', null, T.M4_CALL_NAME), btn); ring.append(el('div', 'm4rblur'), box);
    cust.append(ring); self.style.opacity = 0; hint(T.M4_CALL_Q, T.M4_CALL_RING);
    let ringing = true; const tone = async () => { // a soft two-note ring, every 2.4 s, silent when the sound is off
      while (ringing && station === 'lounge') { if (!muted) { try { const a = ac(), t = a.currentTime; for (const [f, d] of [[880, 0], [660, 0.18], [880, 0.6], [660, 0.78]]) { const o = a.createOscillator(), g = a.createGain(); o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t + d); g.gain.exponentialRampToValueAtTime(0.12, t + d + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.16); o.connect(g).connect(a.destination); o.start(t + d); o.stop(t + d + 0.2); } } catch (e) {} }
        await sleep(2400); } };
    tone();
    await new Promise((res) => { btn.onclick = () => { ringing = false; res(); }; });
    if (station !== 'lounge') return;
    gsap.to(ring, { opacity: 0, duration: 0.45, onComplete: () => ring.remove() }); gsap.to(self, { opacity: 1, duration: 0.5, delay: 0.2 });
    await sleep(500);
  }
  const say = (text) => { const b = bubble; b.textContent = text; gsap.fromTo(b, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.35 }); gsap.fromTo(shot, { y: 0 }, { y: -3, duration: 0.25, yoyo: true, repeat: 3 }); };
  for (let i = 0; i < 3; i++) {
    hint(T.M4_CALL_Q, T.M4_CALL_SIT.replace('{i}', String(i + 1)));
    if (SHOW_REVIEW_NOTES) note(CALL_NOTE);
    panel.innerHTML = ''; bubble.textContent = '';
    await custClip(CALL_SIT[i].q); if (station !== 'lounge') return;
    panel.append(el('small', null, T.M4_CALL_HOW));
    let solved = false;
    while (!solved) {
      const pick = await new Promise((res) => { ['A', 'B', 'C'].forEach((L, k) => { const b = el('button', 'm4opt'); b.append(el('b', null, L), el('span', null, T[`M4_CALL_S${i + 1}_${L}`])); b.onclick = () => res(k); panel.append(b); }); });
      panel.querySelectorAll('.m4opt').forEach((b, k) => { b.disabled = true; if (k === pick) b.classList.add(pick === CALL_SIT[i].ok ? 'ok' : 'bad'); });
      say(T[`M4_CALL_S${i + 1}_${'ABC'[pick]}`]);
      await sleep(900); await custClip(`M4_CUST_S${i + 1}_${'ABC'[pick]}`); if (station !== 'lounge') return;
      bubble.textContent = '';
      solved = pick === CALL_SIT[i].ok;
      if (!solved) { feedback(T.UI_NOT_QUITE, [T.M4_CALL_AGAIN], 'bad'); await sleep(1200); panel.querySelectorAll('.m4opt').forEach((b) => b.remove()); feedback(null); }
    }
    feedback(T.UI_CORRECT, [], 'ok'); await sleep(1400); feedback(null);
  }
  // the knowledge check, asked by the customer at the end of the call
  hint(T.M4_CALL_Q, T.M4_CALL_KC); panel.innerHTML = ''; bubble.textContent = '';
  await custClip('M4_CUST_KC_Q'); if (station !== 'lounge') return;
  panel.append(el('small', null, T.M4_CALL_KC));
  const sel = new Set(), boxes = [1, 2, 3, 4, 5].map((k) => { const b = el('button', 'm4chk'); b.append(el('i'), el('span', null, T['M4_CALL_KCO' + k])); b.onclick = () => { if (b.disabled) return; if (sel.has(k - 1)) sel.delete(k - 1); else if (sel.size < 3) sel.add(k - 1); boxes.forEach((x, j) => x.classList.toggle('on', sel.has(j))); chk.disabled = sel.size !== 3; }; panel.append(b); return b; });
  const chk = el('button', 'm4check', T.M4_CALL_CHECK); chk.disabled = true; panel.append(chk);
  await new Promise((res) => { chk.onclick = res; });
  boxes.forEach((b, j) => { b.disabled = true; b.classList.add(KC_OK.includes(j) ? 'ok' : (sel.has(j) ? 'bad' : 'off')); });
  chk.remove();
  const right = [...sel].filter((j) => KC_OK.includes(j)).length;
  feedback(right === 3 ? T.UI_CORRECT : T.M4_CALL_SCORE.replace('{n}', String(right)), [T.M4_CALL_SOL], right === 3 ? 'ok' : 'bad');
  if (SHOW_REVIEW_NOTES) note(CALL_NOTE);
  await custClip('M4_CUST_KC_SUM'); if (station !== 'lounge') return;
  note(null); const end = el('div', 'm4ended', T.M4_CALL_END); cust.append(end); gsap.fromTo(end, { opacity: 0 }, { opacity: 1, duration: 0.5 });
  if (!review) { await narrate('M4_CALL_02'); if (station !== 'lounge') return; }
  actions([{ label: review ? T.UI_BACK : T.UI_CONTINUE, onClick: back }]);
}

// ---------- room 4 objects, nav and module end ----------
Object.assign(OBJ, {
  services: { spot: b4(3.15, 4.35, 0), yaw: Math.PI, meshes: [...showMeshes(['SRV_']), ...podMeshes.flat()], glow: showMeshes(['SRV_ring_']), view: srvView, enter: srvEnter, review: (fly) => srvEnter(fly, true), hide: () => charMeshes() },
  maptable: { spot: b4(3.7, 1.55, 0), yaw: Math.PI, meshes: [...showMeshes(['MAP_']), mapMesh, ...MINIS.flatMap((M) => M.meshes)], glow: showMeshes(['MAP_ring', 'MAP_top']), view: mapView, enter: loopEnter, review: (fly) => loopEnter(fly, true), hide: () => charMeshes() },
  counter: { spot: b4(6.6, 3.0, 0), yaw: Math.PI, meshes: [...showMeshes(['CTR_']), ...DSP.meshes, DSP.tab], glow: [...showMeshes(['CTR_top', 'CTR_body']), DSP.front], view: ctrView, enter: ctrEnter, review: (fly) => ctrEnter(fly, true), hide: () => charMeshes() },
  lounge: { spot: b4(1.62, 1.3, 0), yaw: -Math.PI / 2, meshes: DESK.meshes, glow: [DESK.scr], view: callView, enter: callEnter, review: (fly) => callEnter(fly, true), hide: () => charMeshes() },
});
addGlowable(['services', 'maptable', 'counter', 'lounge']);
makeHalos(['services', 'maptable', 'counter', 'lounge']);
ROOM_MESHES.showroom = meshesOf([showGltf.scene, doorLight4]);
LAYERS.showroom = scene.children.filter((o) => !o.isLight && !LAYERS.archive.includes(o) && !LAYERS.lobby.includes(o) && !LAYERS.customer.includes(o) && !LAYERS.strategy.includes(o) && ![catcher, key.target, bookSpot.target, CH.woman.root, CH.man.root].includes(o));
ROOMS.showroom = { key: 'showroom', n: 4, x: C4, y: Y4, nav: NAV_SHOWROOM, order: ['services', 'maptable', 'counter', 'lounge'], done: new Set(), doorOpen: false, endStarted: false, unlocked: false, introPlayed: false,
  view: fitRoomView(C4, 0.88, Y4), doors: showMeshes(['DOR_']), doorLight: doorLight4, start: [C4 + 6.3, -1.6, -2.3], intro: 'M4_ROOM_01',
  allDone: () => moduleEnd4(), reviewEnd: () => moduleEnd4(), exit: () => toNextRoom(), root: showGltf.scene };
ROOMS.strategy.exit = () => goToRoom('strategy', 'showroom');
SLOT_ROOM[4] = 'showroom';
async function moduleEnd4() {
  mode = 'busy'; hint(null); keys.clear();
  const card = el('div'); card.id = 'endcard'; card.classList.add('m2end');
  const sat = el('div'); sat.append(el('h3', null, T.M4_END_T)); const ul = el('ul', 'm3endlines');
  for (const k of [1, 2, 3]) { const li = el('li'); const dot = el('i'); dot.style.background = PINK; li.append(dot, el('span', null, T['M4_END_L' + k])); ul.append(li); }
  sat.append(ul); card.append(sat); closeUI.append(card);
  gsap.fromTo(card, { opacity: 0, scale: 0.96, xPercent: -50, yPercent: -50 }, { opacity: 1, scale: 1, xPercent: -50, yPercent: -50, duration: 0.5, ease: 'power2.out' });
  gsap.fromTo(ul.children, { opacity: 0, x: 16 }, { opacity: 1, x: 0, stagger: 0.7, delay: 1.0, duration: 0.5, clearProps: 'opacity,transform' });
  await narrate('M4_END_01');
  actions([{ label: T.UI_CONTINUE, onClick: async () => {
    actions([]); await new Promise((res) => gsap.to(card, { opacity: 0, duration: 0.4, onComplete: res })); card.remove();
    gsap.to(N4.DOR_leaf.rotation, { y: -1.35, duration: 1.8, ease: 'power2.inOut' }); R.doorOpen = true;
    mode = 'room'; updateRing(); hint(T.UI_DOOR_OPEN);
  } }]);
}

// ======================================================================
// Module 5 · The Story of Hygiene (concept Module 5: bringing the brand to life): the sixth baked room, house slot 5 (upstairs, middle)
// ======================================================================
await breathe();
const C5 = SLOTS[5][0], Y5 = SLOTS[5][1];
const b5 = (x, y, z) => new V3(C5 + x, Y5 + z, -y); // Blender -> three.js for this room
Object.assign(SURF, {
  M_walnut: { alb: 'walnut', nrm: ['walnut', 0.5], rgh: 'walnut', r: 1, env: 0.8 },
  M_curtain: { alb: 'fabric', tint: true, nrm: ['fabric', 0.6], r: 0.95, env: 0.12 }, M_acoustic_panel: { alb: 'fabric', tint: true, nrm: ['fabric', 0.7], r: 0.95, env: 0.12 },
  M_carpet_dark: { alb: 'wool', tint: true, nrm: ['wool', 0.9], r: 1, env: 0 }, M_foam: { r: 1, env: 0.05 }, M_foam_light: { r: 1, env: 0.05 }, M_signpanel: { alb: 'wall', tint: true, nrm: ['wall', 0.5], r: 0.85, env: 0.25 },
  M_paper_white: { r: 0.85, env: 0.2 }, M_paper_pink: { r: 0.7, env: 0.3 }, M_kraft: { r: 0.85, env: 0.2 }, M_cone: { r: 0.7, env: 0.5 }, M_popcorn: { r: 0.9, env: 0.1 }, M_blotter: { alb: 'leather', tint: true, nrm: ['leather', 0.4], r: 0.75, env: 0.4 },
});
const [storyGltf, storyLm, FILM_IMG1, FILM_IMG2, CURVE_IMG1, CURVE_IMG2] = await Promise.all([loadModel('models/story.glb'), texLoader.loadAsync('models/story_lm.webp'),
  loadImg('textures/story_film1.webp'), loadImg('models/satino_brand_video_poster.jpg'), loadImg('textures/story_curve1.webp'), loadImg('textures/story_curve2.webp'), document.fonts.load('600 40px "Caveat"')]);
storyLm.flipY = false; storyLm.colorSpace = THREE.SRGBColorSpace; storyLm.channel = 1;
const ENV_BOX_5 = { min: new V3(C5, Y5, -6), max: new V3(C5 + 8, Y5 + 3, 0), pos: new V3(C5 + 4, Y5 + 1.3, -3) };
const N5 = {}, bakedMats5 = [], RH = '"Restart Hard"';
const glbTex = (w, h, draw) => { const t = texN(w, h, draw); t.flipY = false; t.needsUpdate = true; return t; }; // canvas for a plane that comes from the Blender file
const basicMap = (map) => new THREE.MeshBasicMaterial({ map, toneMapped: false });
const ch5Tex = canvasTex(1420, 780, (g, w, h) => {
  g.fillStyle = '#fbfaf7'; g.fillRect(0, 0, w, h);
  g.fillStyle = PINK; g.font = `700 54px ${RH}`; g.fillText(T.M5_CH_T.toUpperCase(), 90, 170);
  g.fillStyle = '#1d1d1b'; g.font = `700 104px ${RH}`; const y = wrapText(g, T.M5_CH_H, 90, 310, w - 180, 118);
  g.fillStyle = '#4a4a48'; g.font = `400 46px ${RH}`; wrapText(g, T.M5_CH_S, 90, y + 10, w - 180, 60);
  g.fillStyle = PINK; g.fillRect(90, 690, 160, 10);
}, true);
storyGltf.scene.position.set(C5, Y5, 0);
storyGltf.scene.traverse((o) => {
  N5[o.name] = o; if (!o.isMesh) return;
  const m = o.material, n = o.name;
  if (/^(CIN_led|CIN_edge)/.test(n)) { o.material = new THREE.MeshBasicMaterial({ color: '#ff2f9c', toneMapped: false }); return; }
  if (n === 'PRF_lamp_bulb') { o.material = new THREE.MeshBasicMaterial({ color: '#fff1d6', toneMapped: false }); return; }
  if (!o.geometry.attributes.uv1) return;
  const map = n === 'CH5_print' ? ch5Tex : null; if (map) { map.flipY = false; map.needsUpdate = true; }
  o.material = bakedMat(m, storyLm, map, !!map, ENV_BOX_5); if (/curtain|popcorn/.test(n)) o.material.side = THREE.DoubleSide; bakedMats5.push(o.material);
});
scene.add(storyGltf.scene); storyGltf.scene.updateMatrixWorld(true);
await breathe();
const doorLight5 = doorLight.clone(); doorLight5.position.x += C5; doorLight5.position.y += Y5; scene.add(doorLight5);
const roomEnv5 = captureRoom(storyGltf.scene, [], ENV_BOX_5, [0.30, 0.28, 0.27], [0.26, 0.25, 0.24]);
for (const mt of bakedMats5) { mt.envMap = roomEnv5; mt.envMapIntensity = mt.userData.env; mt.needsUpdate = true; }
const storyMeshes = (p) => objMeshesIn(storyGltf.scene, p);
const LIVE5 = new THREE.Group(); LIVE5.name = 'LIVE5'; storyGltf.scene.add(LIVE5);
const lmat5 = (o = {}) => new THREE.MeshStandardMaterial({ roughness: 0.6, metalness: 0, envMap: roomEnv5, envMapIntensity: 0.85, ...o });
const NAV_STORY = { rects: [[1.98, 2.85, 0.66, 2.88], [0.5, 2.95, 4.72, 6], [3.62, 5.98, 2.55, 3.65], [4.32, 5.4, 4.78, 5.28], [5.74, 7.5, 0.64, 1.6]], circles: [[0.45, 3.85, 0.3], [1.72, 4.28, 0.32]] };
await breathe();
// photoreal furniture: AI models from reference sheets (Higgsfield sheet -> Tripo H3.1), their shadows are in the baked light
const SEATS = [], STOOL = new THREE.Group();
{
  const [chair, stool, plant] = await Promise.all([aiModel('models/story_seat.glb'), aiModel('models/story_stool.glb'), aiModel('models/plant_ai.glb')]);
  const put = (src, h, x, y, yaw, parent = LIVE5) => { // height h, standing on the floor, centred on x / y
    const g = new THREE.Group(), t = src.clone(true); t.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(t), c = b.getCenter(new V3()), k = h / (b.max.y - b.min.y);
    t.position.sub(new V3(c.x, b.min.y, c.z)); const s = new THREE.Group(); s.scale.setScalar(k); s.add(t); g.add(s); g.rotation.y = yaw; g.position.copy(lp(x, y, 0)); parent.add(g); return g; };
  for (const y of [1.05, 2.49]) SEATS.push(put(chair, 1.12, 2.42, y, -Math.PI / 2 + SEAT_YAW));
  STOOL.add(put(stool, 0.98, 1.72, 4.22, Math.PI + 0.35)); LIVE5.add(STOOL); put(plant, 1.25, 0.42, 3.85, 0.4);
  for (const g of [...SEATS, STOOL]) g.traverse((o) => { if (o.isMesh) { o.material = o.material.clone(); o.material.envMap = env; o.material.envMapIntensity = 0.38; o.material.roughnessMap = o.material.metalnessMap = null; o.material.roughness = 0.82; o.material.metalness = 0; o.material.side = THREE.FrontSide; o.material.color.setScalar(g === STOOL ? 0.95 : 0.8); } });
  LIVE5.traverse((o) => { if (o.isMesh) o.castShadow = false; });
}
const stoolMeshes = () => { const out = []; STOOL.traverse((o) => { if (o.isMesh) out.push(o); }); return out; };
// room light: the cinema dims everything (baked light, live furniture, the player), the pink light strips stay
const DIM5 = { k: 1 };
function dim5(k) {
  DIM5.k = k; setRoomLight(storyGltf.scene, k);
  const live = []; LIVE5.traverse((o) => { if (o.isMesh && o.material.isMeshStandardMaterial) live.push(o.material); }); if (player) charMeshes().forEach((o) => { if (o.material.isMeshStandardMaterial) live.push(o.material); });
  for (const m of new Set(live)) { m.userData.dim ??= { c: m.color.clone(), e: m.envMapIntensity }; m.color.copy(m.userData.dim.c).multiplyScalar(k); m.envMapIntensity = m.userData.dim.e * k; }
}
const lights5 = (k, dur) => new Promise((res) => { gsap.killTweensOf(DIM5); const s = { k: DIM5.k }; DIM5.tw?.kill(); DIM5.tw = gsap.to(s, { k, duration: dur, ease: k < DIM5.k ? 'power2.out' : 'power2.in', onUpdate: () => dim5(s.k), onComplete: res }); });
// speaks a line and reports how far it is (0..1), so pictures can follow the words; with the sound off the reading time drives it
function speak(id, step = null) {
  const st = station, t0 = performance.now(), read = Math.max(3000, (T[id] || '').length * 62); let f = 0;
  const tick = () => { const d = cur && cur.id === id ? cur.a.duration : 0; f = Math.max(f, Math.min(1, d > 0 ? cur.a.currentTime / d : (performance.now() - t0) / read)); if (station === st && step) step(f); };
  gsap.ticker.add(tick);
  const talk = muted ? sleep(read) : narrate(id); if (muted) narrate(id);
  return talk.then(() => { gsap.ticker.remove(tick); if (station === st && step) step(1); });
}
const CUE5 = {"M5_LIT_LOGO": {"On coloured": 0.1846, "and for HYGINITY": 0.3531, "There is always": 0.4673, "The S can": 0.7198, "a profile": 0.828, "a favicon": 0.8677, "or a design": 0.9256}, "M5_LIT_CURVE": {"It points": 0.5747, "and is placed": 0.7813}, "M5_LIT_COLOUR": {"with four": 0.1543, "Each product": 0.3457, "PureSoft is": 0.4553, "GreenGrow is": 0.5219, "HiCycle is": 0.5869, "HiLine is": 0.6497, "Liquify is": 0.7226, "HYGINITY is": 0.7943}, "M5_LIT_TYPE": {"Where it is": 0.1903, "Text is": 0.601, "and written": 0.6992}}; // measured in the recordings (share of the length)
const cueOf = (id, word) => CUE5[id]?.[word] ?? Math.max(0, (T[id] || '').indexOf(word)) / (T[id] || ' ').length; // where a word stands in the spoken line
const ramp = (f, a, w = 0.05) => { const t = Math.max(0, Math.min(1, (f - a) / w)); return t * t * (3 - 2 * t); };
const uvPx = (mesh, w, h, flipped = false) => { const q = ray.intersectObject(mesh, false)[0]; return q ? [q.uv.x * w, (flipped ? 1 - q.uv.y : q.uv.y) * h] : null; };
const inBox = (p, r) => p && p[0] >= r[0] && p[0] <= r[0] + r[2] && p[1] >= r[1] && p[1] <= r[1] + r[3];
const S5 = { off: null }; // listeners of the running station
function listen5(down, move, up) { S5.off?.(); const c = renderer.domElement; c.addEventListener('pointerdown', down); addEventListener('pointermove', move); addEventListener('pointerup', up); S5.off = () => { c.removeEventListener('pointerdown', down); removeEventListener('pointermove', move); removeEventListener('pointerup', up); S5.off = null; c.style.cursor = 'default'; }; }
const LOGO_S = await (async () => { // the S alone: the first three parts of the official logo file
  const d = (await (await fetch('models/satino_logo_medium_pink.svg')).text()).match(/ d="([^"]+)"/)[1], parts = d.match(/M[^M]+/g).filter((q) => parseFloat(q.slice(1)) < 1262);
  const p = new Path2D(); for (const q of parts) p.addPath(new Path2D(q)); return p;
})();
function drawS(g, x, y, s, col) { g.save(); g.translate(x, y); g.scale(s / 45, s / 45); g.translate(-1240, -977.3); g.fillStyle = col; g.fill(LOGO_S); g.restore(); } // centred on x / y, s = height
const logoOn = (g, col, cx, cy, w) => g.drawImage(tinted(logoImg, col, Math.round(w), Math.round(w * LOGO_AR)), cx - w / 2, cy - w * LOGO_AR / 2);
const tickMark = (g, x, y, r) => { g.fillStyle = '#2e8b57'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = r * 0.22; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(x - r * 0.42, y + r * 0.02); g.lineTo(x - r * 0.1, y + r * 0.34); g.lineTo(x + r * 0.46, y - r * 0.32); g.stroke(); };
function cover(g, img, x, y, w, h, r = 0) { g.save(); g.beginPath(); g.roundRect(x, y, w, h, r); g.clip(); if (img) { const k = Math.max(w / img.width, h / img.height); g.drawImage(img, x + (w - img.width * k) / 2, y + (h - img.height * k) / 2, img.width * k, img.height * k); } g.restore(); }

// ---------- the player sits down in the cinema: the legs bend on top of the running idle animation ----------
const SIT = { a: -0.05, f: -0.52, h: 0.18, k: 0, from: null, to: null };
const _q1 = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _q3 = new THREE.Quaternion();
function bendBone(b, axis, ang) { if (!b) return; b.parent.getWorldQuaternion(_q1); _q2.copy(_q1).multiply(b.quaternion); _q3.setFromAxisAngle(axis, ang).multiply(_q2); b.quaternion.copy(_q1.invert().multiply(_q3)); b.updateMatrixWorld(true); }
const boneOf = (n) => player.root.getObjectByName(n);
FRAME_HOOKS.push(() => {
  if (SIT.k <= 0 || !player) return; const k = SIT.k, ax = new V3(1, 0, 0).applyQuaternion(player.root.quaternion);
  player.root.updateMatrixWorld(true); SIT.hip ??= {}; const hh = (SIT.hip[player.name] ??= boneOf('LeftUpLeg').getWorldPosition(new V3()).y - Y5);
  player.root.position.y = Y5 - (hh - 0.565) * k; player.root.updateMatrixWorld(true);
  bendBone(boneOf('Hips'), ax, -0.16 * k);
  for (const s of ['Left', 'Right']) { bendBone(boneOf(s + 'UpLeg'), ax, -1.30 * k); bendBone(boneOf(s + 'Leg'), ax, 1.42 * k); bendBone(boneOf(s + 'Foot'), ax, 0.04 * k); bendBone(boneOf(s + 'Arm'), ax, SIT.a * k); bendBone(boneOf(s + 'ForeArm'), ax, SIT.f * k); bendBone(boneOf(s + 'Hand'), ax, SIT.h * k); }
});
function sit(on, dur = 1.0) {
  gsap.killTweensOf(SIT); const x0 = C5 + 1.70, x1 = C5 + 2.33;
  return new Promise((res) => gsap.to(SIT, { k: on ? 1 : 0, duration: dur, ease: 'power2.inOut', onUpdate: () => { player.root.position.x = x0 + (x1 - x0) * SIT.k; }, onComplete: () => { if (!on) player.root.position.y = Y5; res(); } }));
}

// ---------- Station 1: the cinema – pick a film like on a streaming service ----------
const CIN = { watched: new Set(), hover: 0, z: [0, 0], play: false };
const TILE = [[132, 420, 800, 450], [988, 420, 800, 450]];
const FILMS = [{ src: 'video/satino_identity_film.mp4', img: FILM_IMG1, t: 'M5_CIN_F1', d: '0:32', must: true }, { src: 'video/satino_brand_video.mp4', img: FILM_IMG2, t: 'M5_CIN_F2', d: '1:00', must: false }];
const cinTex = glbTex(1920, 1080, (g, w, h) => drawMenu(g, w, h));
function drawMenu(g, w, h) {
  const bg = g.createLinearGradient(0, 0, w, h); bg.addColorStop(0, '#2a1622'); bg.addColorStop(0.55, '#170f15'); bg.addColorStop(1, '#0d0a0c'); g.fillStyle = bg; g.fillRect(0, 0, w, h);
  const gl = g.createRadialGradient(w * 0.82, 60, 20, w * 0.82, 60, 900); gl.addColorStop(0, 'rgba(225,0,125,0.34)'); gl.addColorStop(1, 'rgba(225,0,125,0)'); g.fillStyle = gl; g.fillRect(0, 0, w, h);
  logoOn(g, PINK, 132 + 125, 118, 250);
  g.fillStyle = 'rgba(255,255,255,0.62)'; g.font = `500 30px ${RH}`; g.fillText(T.M5_CH_T, 132, 236);
  g.fillStyle = '#ffffff'; g.font = `700 76px ${RH}`; g.fillText(T.M5_CH_H, 132, 322);
  FILMS.forEach((F, i) => {
    const z = CIN.z?.[i] || 0, [x0, y0, w0, h0] = TILE[i], k = 1 + 0.035 * z, tw = w0 * k, th = h0 * k, x = x0 - (tw - w0) / 2, y = y0 - (th - h0) / 2, seen = CIN.watched.has(i);
    g.save(); g.shadowColor = 'rgba(0,0,0,0.6)'; g.shadowBlur = 40; g.shadowOffsetY = 16; g.fillStyle = '#000'; g.beginPath(); g.roundRect(x, y, tw, th, 22); g.fill(); g.restore();
    cover(g, F.img, x, y, tw, th, 22);
    g.save(); g.beginPath(); g.roundRect(x, y, tw, th, 22); g.clip(); const sh = g.createLinearGradient(0, y + th * 0.5, 0, y + th); sh.addColorStop(0, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,0,0.55)'); g.fillStyle = sh; g.fillRect(x, y, tw, th); g.restore();
    g.lineWidth = 3 + 5 * z; g.strokeStyle = z > 0.02 ? `rgba(255,75,160,${0.35 + 0.65 * z})` : 'rgba(255,255,255,0.14)'; g.beginPath(); g.roundRect(x, y, tw, th, 22); g.stroke();
    const cx = x + tw - 84, cy = y + th - 78; g.fillStyle = z > 0.5 ? PINK : 'rgba(255,255,255,0.94)'; g.beginPath(); g.arc(cx, cy, 44, 0, 7); g.fill(); g.fillStyle = z > 0.5 ? '#fff' : PINK; g.beginPath(); g.moveTo(cx - 13, cy - 21); g.lineTo(cx + 23, cy); g.lineTo(cx - 13, cy + 21); g.closePath(); g.fill();
    const lab = seen ? T.M5_CIN_SEEN : F.must ? T.M5_CIN_MUST : T.M5_CIN_FREE; g.font = `600 26px ${RH}`; const lw = g.measureText(lab).width + (seen ? 84 : 44);
    g.fillStyle = seen || F.must ? '#ffffff' : 'rgba(20,14,18,0.78)'; g.beginPath(); g.roundRect(x + 24, y + 24, lw, 50, 25); g.fill(); if (seen) tickMark(g, x + 52, y + 49, 16);
    g.fillStyle = seen ? '#1f6b41' : F.must ? PINK : '#ffffff'; g.fillText(lab, x + 24 + (seen ? 58 : 22), y + 58);
    g.fillStyle = '#ffffff'; g.font = `700 38px ${RH}`; g.fillText(T[F.t], x0, y0 + h0 + 74); g.fillStyle = 'rgba(255,255,255,0.62)'; g.font = `400 28px ${RH}`; g.fillText(`${F.d} · ${T[F.t + '_S']}`, x0, y0 + h0 + 116);
  });
}
N5.CIN_display.material = basicMap(cinTex);
const cinRedraw = () => cinTex.userData.redraw();
const cinView = () => ({ target: b5(0.1, 1.77, 1.68), dir: new V3(1, 0.075, 0.0), up: UP, dist: 24, fov: fovFor(1.72) });
function cinHover(i) { if (CIN.hover === i) return; CIN.hover = i; const z0 = [...CIN.z], s = { t: 0 }; CIN.tw?.kill(); CIN.tw = gsap.to(s, { t: 1, duration: 0.22, ease: 'power2.out', onUpdate: () => { [0, 1].forEach((q) => { const to = i === q + 1 ? 1 : 0; CIN.z[q] = z0[q] + (to - z0[q]) * s.t; }); if (!CIN.play) cinRedraw(); } }); }
async function cinEnter(fly, review = false) {
  playAnim(player, 'idle', 0.4); sit(true, 1.2); lights5(0.42, 1.8);
  await fly; if (station !== 'cinema') return;
  mode = 'close'; closeClick = null; closeHover = null;
  const back = () => { stopNarration(); done.add('cinema'); leaveObject('cinema'); };
  const mat = N5.CIN_display.material, must = () => CIN.watched.has(0);
  const buttons = () => actions(must() ? [{ label: review ? T.UI_BACK : T.UI_CONTINUE, onClick: back }] : review ? [{ label: T.UI_BACK, ghost: true, onClick: back }] : []);
  const film = (i) => new Promise((res) => { // the film plays on the screen itself
    const F = FILMS[i], v = document.createElement('video'); v.src = F.src; v.playsInline = true; v.preload = 'auto'; v.crossOrigin = 'anonymous';
    const vt = new THREE.VideoTexture(v); vt.colorSpace = THREE.SRGBColorSpace; vt.flipY = false; let over = false;
    v.addEventListener('playing', () => { mat.map = vt; mat.needsUpdate = true; }, { once: true });
    const end = (ok) => { if (over) return; over = true; curFilm = null; clearTimeout(guard); v.pause(); mat.map = cinTex; mat.needsUpdate = true; vt.dispose(); v.removeAttribute('src'); v.load(); res(ok); };
    const guard = setTimeout(() => { if (v.paused || v.readyState < 2) end(true); }, 6000); // if the film cannot play, carry on
    v.onended = () => end(true); v.onerror = () => end(true); curFilm = () => end(false); v.play().catch(() => end(true));
    if (!F.must || CIN.watched.has(i) || REVIEW_MODE) actions([{ label: T.UI_SKIP_VIDEO, ghost: true, onClick: () => end(true) }]); else actions([]); // the new film has to be watched once
  });
  hint(T.M5_CIN_Q, T.M5_CIN_HINT); buttons();
  const at = () => { const p = uvPx(N5.CIN_display, 1920, 1080); return p ? TILE.findIndex((r) => inBox(p, r)) + 1 : 0; };
  closeHover = () => { if (CIN.play) return false; const i = at(); cinHover(i); return i > 0; };
  closeClick = async () => {
    const i = at() - 1; if (CIN.play || i < 0) return;
    CIN.play = true; stopNarration(); hint(null); actions([]); renderer.domElement.style.cursor = 'default'; lights5(0.07, 1.6);
    const ok = await film(i); if (station !== 'cinema') return; actions([]);
    CIN.play = false; const first = i === 0 && ok && !must(); if (ok) CIN.watched.add(i); CIN.hover = 0; CIN.z = [0, 0]; cinRedraw(); lights5(0.42, 1.6);
    hint(T.M5_CIN_Q, must() ? T.M5_CIN_MORE : T.M5_CIN_HINT);
    if (first && !review) { await narrate('M5_FILM_01'); if (station !== 'cinema' || CIN.play) return; }
    buttons();
  };
}
function cinOut() { CIN.play = false; if (curFilm) curFilm(); lights5(1, 1.3); sit(false, 1.1); cinHover(0); }

// ---------- Station 2: the sound studio – four faders for four principles, then two takes: which one goes on air? ----------
const STU = { heard: new Set(), part: 1, talk: null, takes: new Set(), playing: null, air: 0, lvl: 0, pick: null, hot: null, solved: false };
const CONS = new THREE.Group(), CONS_A = Math.atan(0.1834);
CONS.position.copy(lp(1.72, 5.11, 0.7625 + 0.1108)); CONS.rotation.x = CONS_A; LIVE5.add(CONS);
const cAlu = lmat5({ color: '#c9ccd0', metalness: 0.9, roughness: 0.3 }), cBlack = lmat5({ color: '#1b1b1d', roughness: 0.45 }), cGrey = lmat5({ color: '#4a4a4e', roughness: 0.5, metalness: 0.2 }), cPink = lmat5({ color: PINK, roughness: 0.35 }), cWhite = lmat5({ color: '#efece7', roughness: 0.4 });
const cbox = (w, h, d, m, x, y, z, r = 0.002, p = CONS) => { const o = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.2, h / 2.2, d / 2.2)), m); o.position.set(x, y, z); p.add(o); return o; };
{ // face plate with engraved lines, small channel strips on both sides (instanced: they are only decoration)
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 0.515), lmat5({ roughness: 0.55, metalness: 0.25, map: texN(2500, 1030, (g, w, h) => {
    g.fillStyle = '#26262a'; g.fillRect(0, 0, w, h); const X = (m) => (m + 0.625) * 2000;
    for (let i = 0; i <= 4; i++) { g.fillStyle = '#3b3b41'; g.fillRect(X(-0.46 + i * 0.23) - 1, 30, 3, h - 60); }
    for (let i = 0; i < 4; i++) { const x = X(-0.345 + i * 0.23); g.fillStyle = '#0e0e10'; g.beginPath(); g.roundRect(x - 9, 300, 18, 470, 9); g.fill(); g.fillStyle = '#85858c'; for (let q = 0; q <= 10; q++) { const l = q % 5 ? 22 : 38; g.fillRect(x - 78 - l, 322 + q * 42.6, l, 3); g.fillRect(x + 78, 322 + q * 42.6, l, 3); } }
    for (const s of [-1, 1]) for (let i = 0; i < 2; i++) { const x = X(s * (0.505 + i * 0.075)); g.fillStyle = '#0e0e10'; g.beginPath(); g.roundRect(x - 5, 560, 10, 380, 5); g.fill(); }
  }) }));
  plate.rotation.x = -Math.PI / 2; CONS.add(plate);
  const knobG = mergeKnob(), xs = [-0.58, -0.505, 0.505, 0.58], kn = new THREE.InstancedMesh(knobG, cAlu, 16), cap = new THREE.InstancedMesh(new RoundedBoxGeometry(0.03, 0.016, 0.034, 2, 0.003), cWhite, 4), M = new THREE.Matrix4(), R0 = new THREE.Quaternion(); let q = 0;
  xs.forEach((x, i) => { for (let r = 0; r < 4; r++) { R0.setFromAxisAngle(UP, (i * 1.7 + r * 2.3) % 3 - 1.5); M.compose(new V3(x, 0, -0.215 + r * 0.056), R0, new V3(1, 1, 1)); kn.setMatrixAt(q++, M); } M.makeTranslation(x, 0.012, 0.06 + ((i * 37) % 11) * 0.011); cap.setMatrixAt(i, M); }); CONS.add(kn, cap);
}
function mergeKnob() { const a = new THREE.CylinderGeometry(0.0125, 0.0145, 0.02, 28); a.translate(0, 0.01, 0); const p = a.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); if (Math.abs(x) < 0.004 && z < -0.009 && p.getY(i) > 0.015) p.setY(i, 0.023); } a.computeVertexNormals(); return a; }
const FAD_Z0 = 0.105, FAD_Z1 = -0.075;
const FADERS = [0, 1, 2, 3].map((i) => {
  const x = -0.345 + i * 0.23, g = new THREE.Group(); g.position.set(x, 0, FAD_Z0); CONS.add(g);
  cbox(0.066, 0.02, 0.05, cBlack, 0, 0.014, 0, 0.005, g); const grip = cbox(0.062, 0.013, 0.034, cWhite, 0, 0.029, 0, 0.005, g); const line = cbox(0.063, 0.0022, 0.0045, cPink.clone(), 0, 0.0365, 0, 0.001, g);
  const lens = new THREE.Mesh(new THREE.SphereGeometry(0.014, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: '#5a1238', emissive: PINK, emissiveIntensity: 0, roughness: 0.15, clearcoat: 1, envMap: roomEnv5, envMapIntensity: 0.9 })); lens.position.set(x, 0.003, -0.205); CONS.add(lens);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.0155, 0.003, 12, 40), cAlu); ring.rotation.x = Math.PI / 2; ring.position.set(x, 0.002, -0.205); CONS.add(ring);
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(0.17, 0.17), new THREE.MeshBasicMaterial({ map: LAMP_POOL, color: '#ff4aa6', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); glow.rotation.x = -Math.PI / 2; glow.position.set(x, 0.004, -0.205); glow.renderOrder = 3; CONS.add(glow);
  const lab = new THREE.Mesh(new THREE.PlaneGeometry(0.212, 0.1), lmat5({ roughness: 0.6, map: texN(848, 400, (c, w, h) => { c.fillStyle = '#f7f4ef'; c.beginPath(); c.roundRect(0, 0, w, h, 24); c.fill(); c.fillStyle = '#1d1d1b'; c.font = `700 112px ${RH}`; c.textAlign = 'center'; const ls = wrapLines(c, T['M5_STU_N' + (i + 1)], w - 70); ls.forEach((l, q) => c.fillText(l, w / 2, h / 2 + 38 + (q - (ls.length - 1) / 2) * 116)); }) })); lab.material.map.anisotropy = 16; lab.rotation.x = -Math.PI / 2; lab.position.set(x, 0.0025, 0.205); CONS.add(lab);
  const hitB = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.06, 0.12), new THREE.MeshBasicMaterial({ visible: false })); hitB.position.y = 0.03; g.add(hitB);
  return { g, x, lens, glow, line, hitB, lab, k: 0, on: false };
});
const fadSet = (F, k) => { F.k = k; F.g.position.z = FAD_Z0 + (FAD_Z1 - FAD_Z0) * k; };
function fadLamp(F, on, now = false) { F.on = on; const s = F.st ??= { v: 0 }; gsap.killTweensOf(s); const set = () => { F.lens.material.emissiveIntensity = 2.2 * s.v; F.glow.material.opacity = 0.75 * s.v; }; if (now) { s.v = on ? 1 : 0; set(); return; } gsap.to(s, { v: on ? 1 : 0, duration: on ? 0.9 : 0.7, ease: on ? 'power2.in' : 'power2.out', onUpdate: set }); }
// the ON AIR sign: dark until the right take is on air
const airTex = glbTex(1200, 390, (g, w, h) => { const k = STU.air; g.fillStyle = `rgb(${38 + 187 * k},${20 - 20 * k},${31 + 94 * k})`; g.fillRect(0, 0, w, h); if (k > 0) { const r = g.createRadialGradient(w / 2, h / 2, 20, w / 2, h / 2, w * 0.55); r.addColorStop(0, `rgba(255,120,190,${0.55 * k})`); r.addColorStop(1, 'rgba(255,120,190,0)'); g.fillStyle = r; g.fillRect(0, 0, w, h); } g.fillStyle = k > 0.02 ? `rgba(255,255,255,${0.25 + 0.75 * k})` : 'rgba(255,255,255,0.22)'; g.font = `800 214px ${RH}`; g.textAlign = 'center'; g.fillText(T.M5_STU_AIR, w / 2, 270); });
N5.STU_onair_face.material = basicMap(airTex);
const airGlow = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 1.5), new THREE.MeshBasicMaterial({ map: LAMP_POOL, color: PINK, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); airGlow.position.copy(lp(1.72, 5.93, 1.98)); LIVE5.add(airGlow);
function setAir(k) { STU.air = k; airTex.userData.redraw(); airGlow.material.opacity = 0.5 * k; }
const airTo = (v, dur) => new Promise((res) => { const s = { v: STU.air }; STU.airTw?.kill(); STU.airTw = gsap.to(s, { v, duration: dur, ease: v > STU.air ? 'power2.in' : 'power2.out', onUpdate: () => setAir(s.v), onComplete: res }); });
// the monitor
const stuTex = glbTex(1920, 1080, (g, w, h) => drawStu(g, w, h));
const TAKE = [[60, 262, 885, 636], [975, 262, 885, 636]], AIRBTN = TAKE.map(([x, y, w, h]) => [x + 40, y + h - 136, w - 80, 104]);
function wave(g, x, y, w, h, f, live, col, seed) { // sound wave: played part in colour, the bars move while somebody speaks
  const n = 84, bw = w / n, t = performance.now() / 1000; for (let i = 0; i < n; i++) { const a = Math.abs(Math.sin(i * 0.41 + seed) * Math.cos(i * 0.137 + seed * 2) * 0.75 + 0.25 * Math.sin(i * 1.7 + seed)), m = live ? 0.55 + 0.45 * Math.abs(Math.sin(t * 7 + i * 0.9)) : 0.55, bh = Math.max(6, h * (0.12 + 0.88 * a) * m); g.fillStyle = i / n <= f ? col : 'rgba(255,255,255,0.2)'; g.beginPath(); g.roundRect(x + i * bw, y - bh / 2, bw * 0.58, bh, bw * 0.28); g.fill(); }
}
function drawStu(g, w, h) {
  g.fillStyle = '#17151a'; g.fillRect(0, 0, w, h); g.fillStyle = '#211d24'; g.fillRect(0, 0, w, 96); logoOn(g, PINK, 170, 48, 170);
  g.fillStyle = 'rgba(255,255,255,0.7)'; g.font = `500 32px ${RH}`; g.textAlign = 'right'; g.fillText(STU.part === 1 ? T.M5_STU_OPEN.replace('{n}', STU.heard.size) : T.M5_STU_T2, w - 60, 60); g.textAlign = 'left';
  if (STU.part === 1) {
    const i = STU.talk?.i ?? STU.last ?? null;
    if (i == null) { g.fillStyle = '#fff'; g.font = `700 96px ${RH}`; wrapText(g, T.M5_STU_T1, 110, 330, w - 220, 112); g.fillStyle = 'rgba(255,255,255,0.7)'; g.font = `400 46px ${RH}`; wrapText(g, T.M5_STU_H1, 110, 600, w - 220, 62); wave(g, 110, 850, w - 220, 150, 0, false, PINK, 1); return; }
    g.fillStyle = PINK; g.font = `800 150px ${RH}`; g.fillText(String(i + 1), 110, 300); g.fillStyle = '#fff'; g.font = `700 92px ${RH}`; g.fillText(T['M5_STU_N' + (i + 1)], 240, 296);
    g.fillStyle = 'rgba(255,255,255,0.88)'; g.font = `400 54px ${RH}`; wrapText(g, T['M5_STU_X' + (i + 1)], 110, 430, w - 220, 76);
    wave(g, 110, 900, w - 220, 190, STU.talk ? STU.talk.f : 1, !!STU.talk, '#ff3f9e', i * 3.1 + 1);
    return;
  }
  g.fillStyle = '#fff'; g.font = `700 80px ${RH}`; g.fillText(T.M5_STU_Q, 60, 212);
  ['A', 'B'].forEach((L, k) => {
    const [x, y, tw, th] = TAKE[k], on = STU.playing?.k === k, heard = STU.takes.has(k), win = STU.solved && k === 1, bad = STU.pick === 0 && k === 0;
    g.fillStyle = win ? '#3a1029' : '#25212a'; g.beginPath(); g.roundRect(x, y, tw, th, 26); g.fill(); g.lineWidth = win || on ? 6 : 3; g.strokeStyle = win ? PINK : on ? '#ff6db5' : bad ? '#e0533f' : 'rgba(255,255,255,0.16)'; g.stroke();
    const px = x + 86, py = y + 88; g.fillStyle = STU.hot === 'p' + k ? '#ff3f9e' : PINK; g.beginPath(); g.arc(px, py, 48, 0, 7); g.fill(); g.fillStyle = '#fff'; if (on) { g.fillRect(px - 17, py - 20, 12, 40); g.fillRect(px + 5, py - 20, 12, 40); } else { g.beginPath(); g.moveTo(px - 14, py - 22); g.lineTo(px + 24, py); g.lineTo(px - 14, py + 22); g.closePath(); g.fill(); }
    g.fillStyle = '#fff'; g.font = `700 60px ${RH}`; g.fillText(`${T.M5_STU_TAKE} ${L}`, x + 160, y + 109); if (heard) tickMark(g, x + tw - 66, y + 88, 24);
    if (heard || on) { g.fillStyle = 'rgba(255,255,255,0.9)'; g.font = `400 58px ${RH}`; wrapText(g, '“' + T['M5_STU_' + L] + '”', x + 40, y + 226, tw - 60, 74); } else wave(g, x + 40, y + 310, tw - 80, 170, 0, false, PINK, k * 5 + 2);
    if (on) wave(g, x + 520, y + 88, tw - 640, 60, STU.playing.f, true, '#ff6db5', k * 5 + 2);
    const [ax, ay, aw, ah] = AIRBTN[k], can = STU.takes.size === 2 && !STU.lock && !STU.solved && !(STU.pick === 0 && k === 0);
    g.globalAlpha = can || win ? 1 : 0.35; g.fillStyle = win ? PINK : STU.hot === 'a' + k && can ? PINK : '#ffffff'; g.beginPath(); g.roundRect(ax, ay, aw, ah, 52); g.fill(); g.fillStyle = win || (STU.hot === 'a' + k && can) ? '#fff' : '#1d1d1b'; g.font = `700 52px ${RH}`; g.textAlign = 'center'; g.fillText(win ? T.M5_STU_AIR : T.M5_STU_PUT.replace('{x}', L), ax + aw / 2, ay + 70); g.textAlign = 'left'; g.globalAlpha = 1;
  });
  g.fillStyle = 'rgba(255,255,255,0.72)'; g.font = `400 52px ${RH}`; wrapText(g, STU.solved ? T.M5_STU_DONE : STU.takes.size < 2 ? T.M5_STU_H2 : STU.pick === 0 ? T.M5_STU_H4 : T.M5_STU_H3, 60, 988, w - 120, 60);
}
N5.STU_display.material = basicMap(stuTex); const stuDraw = () => stuTex.userData.redraw(); let stuT = 0;
const stuTick = () => { const n = performance.now(); if (n - stuT > 45) { stuT = n; stuDraw(); } }; // the moving wave: about 20 pictures a second are enough
const stuView = () => ({ target: b5(1.72, 5.2, 1.24), dir: new V3(0, 0.50, 1).normalize(), up: UP, dist: 24, fov: fovFor(1.54) });
const airView = () => ({ target: b5(1.72, 5.4, 1.63), dir: new V3(0, 0.24, 1).normalize(), up: UP, dist: 24, fov: fovFor(1.56) }); // part 2: monitor and ON AIR sign
async function stuEnter(fly, review = false) {
  STU.part = 1; STU.talk = STU.playing = null; stuDraw(); await fly; if (station !== 'studio') return;
  mode = 'close'; closeClick = null; closeHover = null; closeUI.dataset.fb = 'top'; stuDraw();
  const here = () => station === 'studio', cvs = renderer.domElement;
  const back = () => { stopNarration(); note(null); feedback(null); done.add('studio'); leaveObject('studio'); };
  hint(T.M5_STU_T, T.M5_STU_HINT); if (SHOW_REVIEW_NOTES) note(T.M5_STU_NOTE);
  let busy = true; const intro = narrate('M5_STU_01'); if (!review) await intro; if (!here()) return; busy = false;
  let drag = null; const plane = new THREE.Plane(), hitP = new V3(), nrm = new V3();
  const fadAt = () => FADERS.findIndex((F) => ray.intersectObjects([F.hitB, F.lab], false).length);
  const zAt = () => { nrm.set(0, 1, 0).applyQuaternion(CONS.getWorldQuaternion(new THREE.Quaternion())); plane.setFromNormalAndCoplanarPoint(nrm, CONS.localToWorld(new V3(0, 0.03, 0))); return ray.ray.intersectPlane(plane, hitP) ? CONS.worldToLocal(hitP.clone()).z : FAD_Z0; };
  const principle = async (i) => {
    busy = true; stopNarration(); const F = FADERS[i], s = { k: F.k }; await new Promise((res) => gsap.to(s, { k: 1, duration: 0.35 * (1 - F.k) + 0.05, ease: 'power2.out', onUpdate: () => fadSet(F, s.k), onComplete: res }));
    fadLamp(F, true); STU.talk = { i, f: 0 }; const first = !STU.heard.has(i); busy = !first ? false : true; const me = STU.talk;
    await speak('M5_STU_P' + (i + 1), (f) => { if (STU.talk === me) { me.f = f; stuTick(); } }); if (!here() || STU.talk !== me) return;
    STU.heard.add(i); STU.last = i; STU.talk = null; stuDraw(); busy = false;
    if (STU.heard.size === 4) actions([{ label: T.UI_CONTINUE, onClick: part2 }]);
  };
  listen5((e) => { if (busy || STU.part !== 1) return; setNdc(e); const i = fadAt(); if (i < 0) return; e.preventDefault(); downAt = null; if (STU.heard.has(i)) { principle(i); return; } drag = { i, z: zAt(), k0: FADERS[i].k, moved: false }; cvs.style.cursor = 'grabbing'; },
    (e) => { setNdc(e); if (drag) { const d = (drag.z - zAt()) / (FAD_Z0 - FAD_Z1); if (Math.abs(d) > 0.04) drag.moved = true; fadSet(FADERS[drag.i], THREE.MathUtils.clamp(drag.k0 + d, 0, 1)); return; } if (STU.part === 1 && mode === 'close' && here()) cvs.style.cursor = !busy && fadAt() >= 0 ? 'grab' : 'default'; },
    () => { if (!drag) return; const { i, moved } = drag; drag = null; cvs.style.cursor = 'default'; const F = FADERS[i]; if (!moved || F.k > 0.45) principle(i); else { const s = { k: F.k }; gsap.to(s, { k: 0, duration: 0.3, ease: 'power2.in', onUpdate: () => fadSet(F, s.k) }); } });
  async function part2() {
    actions([]); stopNarration(); S5.off?.(); note(null); STU.part = 2; STU.talk = null; stuDraw(); hint(T.M5_STU_T2, T.M5_STU_HINT2); closeUI.dataset.fb = 'side'; await flyTo(airView(), 1.1); if (!here()) return; if (STU.solved) actions([{ label: T.UI_BACK, onClick: back }]);
    const zone = () => { const p = uvPx(N5.STU_display, 1920, 1080); if (!p) return null; for (const k of [0, 1]) { if (inBox(p, AIRBTN[k])) return STU.takes.size === 2 && !STU.lock && !STU.solved && !(STU.pick === 0 && k === 0) ? 'a' + k : null; if (inBox(p, TAKE[k])) return STU.lock ? null : 'p' + k; } return null; };
    closeHover = () => { const z = zone(); if (z !== STU.hot) { STU.hot = z; if (!STU.playing) stuDraw(); } return !!z; };
    closeClick = async () => {
      const z = zone(); if (!z) return; const k = +z[1];
      if (z[0] === 'p') { if (STU.playing?.k === k) { STU.playing = null; stopNarration(); stuDraw(); return; } const me = STU.playing = { k, f: 0 }; await speak('M5_STU_' + 'AB'[k], (f) => { if (STU.playing === me) { me.f = f; if (f > 0.9) STU.takes.add(k); stuTick(); } }); if (!here()) return; if (STU.playing === me) { STU.playing = null; STU.takes.add(k); } stuDraw(); return; }
      STU.playing = null; stopNarration(); const first = STU.pick === null; STU.pick = k; STU.lock = true; stuDraw();
      if (k === 1) { STU.solved = true; stuDraw(); keyClick(); airTo(1, 0.9); feedback(T.UI_CORRECT, [], 'ok'); }
      else { keyClick(); await airTo(0.4, 0.12); await airTo(0, 0.1); await airTo(0.28, 0.08); await airTo(0, 0.25); if (!here()) return; feedback(T.UI_NOT_QUITE, [T.M5_STU_BAD], 'bad'); }
      if (first) { await sleep(700); if (!here()) return; await speak('M5_STU_03'); if (!here()) return; } else await sleep(900);
      if (!here()) return; STU.lock = false; stuDraw(); if (k === 1) actions([{ label: review ? T.UI_BACK : T.UI_CONTINUE, onClick: back }]); else feedback(null);
    };
    await narrate('M5_STU_02');
  }
  if (STU.heard.size === 4) actions([...(review ? [{ label: T.UI_BACK, ghost: true, onClick: back }] : []), { label: T.UI_CONTINUE, onClick: part2 }]); else if (review) actions([{ label: T.UI_BACK, ghost: true, onClick: back }]);
}
function stuReset() { Object.assign(STU, { heard: new Set(), part: 1, talk: null, last: null, takes: new Set(), playing: null, pick: null, hot: null, lock: false, solved: false }); STU.airTw?.kill(); setAir(0); FADERS.forEach((F) => { fadSet(F, 0); fadLamp(F, false, true); }); stuDraw(); }

// ---------- Station 3: the light table – four slides, each shows one building block of the visual identity while the narrator explains it ----------
await breathe();
const TBL = { x: 4.80, y: 3.10, z: 0.838 };
const glassTex = glbTex(1260, 860, (g, w, h) => { g.fillStyle = '#fffdf7'; g.fillRect(0, 0, w, h); const r = g.createRadialGradient(w / 2, h / 2, 100, w / 2, h / 2, w * 0.62); r.addColorStop(0, 'rgba(255,255,255,0)'); r.addColorStop(1, 'rgba(214,205,196,0.5)'); g.fillStyle = r; g.fillRect(0, 0, w, h);
  g.setLineDash([16, 12]); g.lineWidth = 4; g.strokeStyle = 'rgba(225,0,125,0.45)'; for (const [x, y] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { g.beginPath(); g.roundRect(80 + x * 570, 34 + y * 406, 530, 386, 18); g.stroke(); } });
N5.LT_glass.material = basicMap(glassTex);
const TINTS = ['#e1007d', '#f24996', '#fa82b9', '#ffb4d7', '#ffd7eb'], LINES5 = [['PureSoft', '#c6a977'], ['GreenGrow', '#00762b'], ['HiCycle', '#fea400'], ['HiLine', '#86003b'], ['Liquify', '#00b5b5'], ['HYGINITY', '#090d13']];
const cl = (v) => Math.max(0, Math.min(1, v));
const SLIDE_DRAW = [
  (g, w, h, f) => { // logo: pink, white on colour, black for HYGINITY; clear space; the S alone
    const id = 'M5_LIT_LOGO', a = cueOf(id, 'On coloured'), b = cueOf(id, 'and for HYGINITY'), c = cueOf(id, 'There is always'), d = cueOf(id, 'The S can'), e = cueOf(id, 'a profile');
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
    const k1 = ramp(f, a), k2 = ramp(f, b), k3 = ramp(f, c), k4 = ramp(f, d);
    if (k3 < 1) { logoOn(g, PINK, w / 2, h / 2, 640);
      if (k1 > 0) { g.save(); g.beginPath(); g.rect(0, 0, w * k1, h); g.clip(); g.fillStyle = PINK; g.fillRect(0, 0, w, h); logoOn(g, '#ffffff', w / 2, h / 2, 640); g.restore(); }
      if (k2 > 0) { g.save(); g.beginPath(); g.rect(0, 0, w * k2, h); g.clip(); g.fillStyle = '#e9e9ea'; g.fillRect(0, 0, w, h); logoOn(g, '#0b0c0f', w / 2, h / 2 - 30, 640); g.fillStyle = '#0b0c0f'; g.font = `300 92px ${RH}`; g.textAlign = 'center'; g.fillText('HYGINITY', w / 2, h / 2 + 150); g.textAlign = 'left'; g.restore(); } }
    if (k3 > 0) { g.globalAlpha = k3; g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); const lw = 560, lh = lw * LOGO_AR, m = 96 * k3, x = w / 2 - lw / 2, y = h / 2 - lh / 2; g.fillStyle = '#ffe3f1'; g.fillRect(x - m, y - m, lw + 2 * m, lh + 2 * m); logoOn(g, PINK, w / 2, h / 2, lw); g.setLineDash([14, 10]); g.lineWidth = 4; g.strokeStyle = PINK; g.strokeRect(x - m, y - m, lw + 2 * m, lh + 2 * m); g.setLineDash([]); g.fillStyle = PINK; g.font = `600 36px ${RH}`; g.textAlign = 'center'; g.fillText(T.M5_LIT_CLEAR, w / 2, y + lh + m + 62); g.textAlign = 'left'; g.globalAlpha = 1; }
    if (k4 > 0) { g.globalAlpha = k4; g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); const q = [ramp(f, e, 0.05), ramp(f, cueOf(id, 'a favicon'), 0.05), ramp(f, cueOf(id, 'or a design'), 0.05)];
      g.globalAlpha = k4 * (1 - q[0]); drawS(g, w / 2, h / 2, 380, PINK);
      g.globalAlpha = q[0]; g.fillStyle = PINK; g.beginPath(); g.arc(290, h / 2 - 30, 160, 0, 7); g.fill(); drawS(g, 290, h / 2 - 30, 170, '#fff');
      g.globalAlpha = q[1]; g.fillStyle = '#eceaea'; g.beginPath(); g.roundRect(510, h / 2 - 90, 250, 120, [24, 24, 0, 0]); g.fill(); g.fillStyle = '#fff'; g.fillRect(510, h / 2 + 10, 250, 60); drawS(g, 565, h / 2 - 38, 56, PINK); g.fillStyle = '#5f5f5e'; g.font = `500 34px ${RH}`; g.fillText('Satino', 608, h / 2 - 26);
      g.globalAlpha = q[2]; g.save(); g.beginPath(); g.roundRect(830, h / 2 - 190, 320, 320, 20); g.clip(); g.fillStyle = PINK; g.fillRect(830, h / 2 - 190, 320, 320); drawS(g, 1040, h / 2 + 10, 420, '#f24996'); g.restore(); g.globalAlpha = 1; }
  },
  (g, w, h, f) => { // curve: taken from the dispenser edge (picture from the brand film), then on the billboard with angle and golden ratio
    const id = 'M5_LIT_CURVE', b = cueOf(id, 'It points'), c = cueOf(id, 'and is placed');
    g.fillStyle = '#000'; g.fillRect(0, 0, w, h); const p = ramp(f, 0.12, 0.35), S = h, ox = (w - S) / 2, z = S / 800, gd = g.createLinearGradient(ox + 102 * z, 0, ox + 420 * z, 0); gd.addColorStop(0, '#2b2a2f'); gd.addColorStop(0.7, '#3b3a41'); gd.addColorStop(1, '#55535c');
    g.fillStyle = gd; g.beginPath(); g.moveTo(ox + 102 * z, 66 * z); g.lineTo(ox + 384 * z, 62 * z); g.lineTo(ox + 384 * z, 430 * z); g.bezierCurveTo(ox + 384 * z, 510 * z, ox + 398 * z, 570 * z, ox + 420 * z, 680 * z); g.lineTo(ox + 102 * z, 738 * z); g.closePath(); g.fill(); g.globalCompositeOperation = 'lighten'; // the side view of the black dispenser, lifted a little so its shape reads
    g.save(); g.beginPath(); g.rect(0, 0, w, h * p); g.clip(); cover(g, CURVE_IMG1, (w - S) / 2, 0, S, S); g.restore();
    if (p < 1) { g.save(); g.beginPath(); g.rect(0, 0, w / 2 - 20, h); g.clip(); cover(g, CURVE_IMG1, (w - S) / 2, 0, S, S); g.restore(); } g.globalCompositeOperation = 'source-over';
    g.fillStyle = '#fff'; g.font = `600 38px ${RH}`; g.globalAlpha = ramp(f, 0.04); g.fillText(T.M5_LIT_EDGE, w / 2 + 130, 130); g.globalAlpha = 1;
    const k = ramp(f, b); if (k > 0) { g.globalAlpha = k; g.fillStyle = '#f6f6f6'; g.fillRect(0, 0, w, h); cover(g, CURVE_IMG2, 0, 0, w, h);
      const m = w / 1200, X = 416 * m, Y0 = 395 * m, X2 = 505 * m, Y2 = 572 * m, a = ramp(f, b + 0.03, 0.08); // the slanted part of the curve on the billboard
      g.strokeStyle = '#fff'; g.lineWidth = 5; g.setLineDash([12, 9]); g.beginPath(); g.moveTo(X2, Y2); g.lineTo(X2, Y2 - 190 * a); g.stroke(); g.setLineDash([]); g.beginPath(); g.moveTo(X2, Y2); g.lineTo(X2 - Math.sin(23 * Math.PI / 180) * 190 * a, Y2 - Math.cos(23 * Math.PI / 180) * 190 * a); g.stroke();
      if (a >= 1) { g.beginPath(); g.arc(X2, Y2, 130, -Math.PI / 2 - 23 * Math.PI / 180, -Math.PI / 2); g.stroke(); g.fillStyle = '#fff'; g.font = `800 56px ${RH}`; g.fillText('23°', X2 + 22, Y2 - 110); }
      const q = ramp(f, c, 0.08); if (q > 0) { const L = 90 * m, Rr = 1020 * m, gy = 690 * m, gx = Rr - (Rr - L) * 0.618; g.globalAlpha = q; g.strokeStyle = PINK; g.lineWidth = 7; for (const [u, v] of [[L, gx - 6], [gx + 6, Rr]]) { g.beginPath(); g.moveTo(u, gy); g.lineTo(u + (v - u) * q, gy); g.stroke(); g.beginPath(); g.moveTo(u, gy - 16); g.lineTo(u, gy + 16); g.moveTo(u + (v - u) * q, gy - 16); g.lineTo(u + (v - u) * q, gy + 16); g.stroke(); } g.fillStyle = PINK; g.font = `700 44px ${RH}`; g.textAlign = 'center'; g.fillText('1', (L + gx) / 2, gy + 58); g.fillText('1.618', (gx + Rr) / 2, gy + 58); g.textAlign = 'left'; } g.globalAlpha = 1; }
  },
  (g, w, h, f) => { // colour: pink and its tints, then the colours of the product lines fan out one by one
    const id = 'M5_LIT_COLOUR', a = cueOf(id, 'with four'), b = cueOf(id, 'Each product'); g.fillStyle = PINK; g.fillRect(0, 0, w, h); const k = ramp(f, a, 0.12), n = 5;
    for (let i = 1; i < n; i++) { const x0 = w - (w * (n - i) / n) * cl(k * 1.6 - i * 0.12); g.fillStyle = TINTS[i]; g.fillRect(x0, 0, w - x0, h); }
    g.fillStyle = '#fff'; g.font = `700 52px ${RH}`; T.M5_LIT_PINK.split(' ').forEach((t, i) => g.fillText(t, 40, h - 106 + i * 58));
    LINES5.forEach(([name, col], i) => { const q = ramp(f, Math.max(b, cueOf(id, name + ' is')) - 0.012, 0.035); if (q <= 0) return; const bw = w / 6, y = h * (1 - q); g.fillStyle = col; g.fillRect(i * bw, y, bw + 1, h); g.fillStyle = '#fff'; logoOn(g, '#ffffff', i * bw + bw / 2, y + h * 0.45, bw * 0.72); g.font = `300 ${name.length > 7 ? 34 : 38}px ${RH}`; g.textAlign = 'center'; g.fillText(name, i * bw + bw / 2, y + h * 0.45 + 70); g.textAlign = 'left'; });
  },
  (g, w, h, f) => { // type: Restart Hard, Aptos as the stand-in, then a centred headline in capitals becomes left-aligned upper and lower case
    const id = 'M5_LIT_TYPE', a = cueOf(id, 'Where it is'), b = cueOf(id, 'Text is'), c = cueOf(id, 'and written'); g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); const k = ramp(f, a), q = ramp(f, b);
    if (q < 1) { g.globalAlpha = 1 - q; g.fillStyle = '#1d1d1b'; g.font = `800 330px ${RH}`; const cx = w / 2 - (w * 0.23) * k; g.textAlign = 'center'; g.fillText('Aa', cx, h / 2 + 60); g.fillStyle = PINK; g.font = `700 60px ${RH}`; g.fillText('Restart Hard', cx, h / 2 + 170);
      if (k > 0) { g.globalAlpha = k * (1 - q); g.fillStyle = '#eadfd8'; g.fillRect(w / 2 - 1, 170, 3, h - 340); g.fillStyle = '#1d1d1b'; g.font = '700 330px Aptos, "Segoe UI", Carlito, sans-serif'; g.fillText('Aa', w * 0.74, h / 2 + 60); g.fillStyle = '#5f5f5e'; g.font = '600 60px Aptos, "Segoe UI", Carlito, sans-serif'; g.fillText('Aptos', w * 0.74, h / 2 + 170); g.font = `400 36px ${RH}`; g.fillText('PowerPoint · Word', w * 0.74, h / 2 + 226); } g.textAlign = 'left'; g.globalAlpha = 1; }
    if (q > 0) { g.globalAlpha = q; g.font = `700 92px ${RH}`; const up = ramp(f, c, 0.06), mv = ramp(f, b + 0.05, 0.08), L = T.M5_LIT_SAMPLE.split('|'); L.forEach((l, i) => { for (const [s, al] of [[l.toUpperCase(), 1 - up], [l, up]]) { if (al <= 0) continue; g.globalAlpha = q * al; g.fillStyle = '#1d1d1b'; const tw = g.measureText(s).width, x = (w - tw) / 2 * (1 - mv) + 130 * mv; g.fillText(s, x, h / 2 - 40 + i * 116); } }); g.globalAlpha = q * mv; g.fillStyle = PINK; g.fillRect(96, h / 2 - 130, 8, 260); g.globalAlpha = 1; }
  },
];
const SL_ID = ['LOGO', 'CURVE', 'COLOUR', 'TYPE'], SW = 0.46, SH = 0.352;
const SLIDES = SL_ID.map((id, i) => {
  const g = new THREE.Group(); LIVE5.add(g); const st = { f: 1 };
  const frame = new THREE.Mesh(new RoundedBoxGeometry(SW, 0.008, SH, 3, 0.0035), lmat5({ color: '#1b1b1d', roughness: 0.42 })); g.add(frame);
  const tex = texN(1200, 800, (c, w, h) => SLIDE_DRAW[i](c, w, h, st.f)), pic = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.28), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, color: '#ffffff' })); pic.rotation.x = -Math.PI / 2; pic.position.set(0, 0.0045, -0.018); g.add(pic);
  const lab = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.034), new THREE.MeshBasicMaterial({ transparent: true, map: texN(1260, 102, (c, w, h) => { c.fillStyle = '#ffffff'; c.font = `600 74px ${RH}`; c.textAlign = 'center'; c.fillText(T['M5_LIT_N' + (i + 1)], w / 2, 78); }) })); lab.rotation.x = -Math.PI / 2; lab.position.set(0, 0.0046, 0.148); g.add(lab);
  const home = lp(TBL.x + (i % 2 ? 1 : -1) * 0.90, TBL.y + (i < 2 ? 0.2 : -0.2), TBL.z - 0.0035), slot = lp(TBL.x + (i % 2 ? 0.285 : -0.285), TBL.y + (i < 2 ? 0.203 : -0.203), TBL.z + 0.005);
  g.position.copy(home); g.rotation.y = [0.03, -0.035, -0.025, 0.04][i];
  const lit = { v: 0 }, setLit = (v) => { lit.v = v; pic.material.color.setScalar(0.13 + 0.87 * v); }; setLit(0);
  return { i, g, frame, pic, lab, tex, st, home, ry: g.rotation.y, slotPos: slot, at: -1, lit, setLit, meshes: [frame, pic, lab] };
});
const LT = { seen: new Set() };
const ltView = () => ({ target: b5(TBL.x, TBL.y - 0.06, TBL.z), dir: new V3(0, 1.75, 1).normalize(), up: UP, dist: 24, fov: fovFor(1.46) });
const slideView = (S) => ({ target: storyGltf.scene.localToWorld(S.g.position.clone().add(new V3(S.i === 2 && SHOW_REVIEW_NOTES ? -0.04 : 0, 0, 0.012))), dir: new V3(0, 1.75, 0.55).normalize(), up: UP, dist: 24, fov: fovFor(0.44) });
function ltReset() { LT.seen = new Set(); SLIDES.forEach((S) => { gsap.killTweensOf([S.g.position, S.g.rotation, S.lit]); S.at = -1; S.g.position.copy(S.home); S.g.rotation.set(0, S.ry, 0); S.setLit(0); S.st.f = 1; S.tex.userData.redraw(); }); }
async function ltEnter(fly, review = false) {
  await fly; if (station !== 'lighttable') return;
  mode = 'close'; closeClick = null; closeHover = null; const here = () => station === 'lighttable', cvs = renderer.domElement;
  const back = () => { stopNarration(); note(null); done.add('lighttable'); leaveObject('lighttable'); };
  const left = () => hint(T.M5_LIT_T, LT.seen.size < 4 ? T.M5_LIT_HINT.replace('{n}', LT.seen.size) : T.M5_LIT_AGAIN);
  left(); let busy = true; const intro = narrate('M5_LIT_01'); if (!review) await intro; if (!here()) return; busy = false;
  if (review) actions([{ label: T.UI_BACK, ghost: true, onClick: back }]);
  const slotXY = SLIDES.map((S) => S.slotPos), plane = new THREE.Plane(new V3(0, 1, 0), -(Y5 + TBL.z + 0.05)), hitP = new V3(); let drag = null;
  const pick = () => { let b = null, d = 1e9; for (const S of SLIDES) { const q = ray.intersectObjects(S.meshes, false)[0]; if (q && q.distance < d) { d = q.distance; b = S; } } return b; };
  const pt = () => (ray.ray.intersectPlane(plane, hitP) ? storyGltf.scene.worldToLocal(hitP.clone()) : null);
  const show = async (S) => {
    busy = true; actions([]); stopNarration(); hint(null); cvs.style.cursor = 'default'; S.st.f = 0; S.tex.userData.redraw();
    gsap.to(S.lit, { v: 1, duration: 0.9, ease: 'power2.in', onUpdate: () => S.setLit(S.lit.v) }); if (S.i === 2 && SHOW_REVIEW_NOTES) note(T.M5_LIT_NOTE);
    await flyTo(slideView(S), 1.1); if (!here()) return;
    const id = 'M5_LIT_' + SL_ID[S.i], first = !LT.seen.has(S.i); let stop = false, last = -1;
    const over = async () => { if (stop) return; stop = true; actions([]); stopNarration(); note(null); S.st.f = 1; S.tex.userData.redraw(); await flyTo(ltView(), 1.0); if (!here()) return; left(); busy = false;
      if (LT.seen.size === 4) { if (!LT.closed && !review) { LT.closed = true; await narrate('M5_LIT_02'); if (!here() || busy) return; } actions([{ label: review ? T.UI_BACK : T.UI_CONTINUE, onClick: back }]); } };
    if (!first) actions([{ label: T.M5_LIT_BACK, onClick: over }]);
    await speak(id, (f) => { if (!stop && Math.abs(f - last) > 0.0018) { last = f; S.st.f = f; S.tex.userData.redraw(); } }); if (!here() || stop) return;
    LT.seen.add(S.i); actions([{ label: LT.seen.size < 4 ? T.M5_LIT_NEXT : T.M5_LIT_BACK, onClick: over }]);
  };
  listen5((e) => { if (busy) return; setNdc(e); const S = pick(); if (!S) return; e.preventDefault(); downAt = null; if (S.at >= 0) { show(S); return; } const p = pt(); if (!p) return; gsap.killTweensOf(S.g.position); drag = { S, ox: S.g.position.x - p.x, oz: S.g.position.z - p.z }; gsap.to(S.g.position, { y: TBL.z + 0.05, duration: 0.16 }); gsap.to(S.g.rotation, { y: 0, duration: 0.2 }); cvs.style.cursor = 'grabbing'; },
    (e) => { setNdc(e); if (drag) { const p = pt(); if (p) { drag.S.g.position.x = p.x + drag.ox; drag.S.g.position.z = p.z + drag.oz; } return; } if (mode === 'close' && here()) cvs.style.cursor = !busy && pick() ? (pick().at >= 0 ? 'pointer' : 'grab') : 'default'; },
    async () => {
      if (!drag) return; const { S } = drag; drag = null; cvs.style.cursor = 'default'; busy = true; const p = S.g.position, c = lp(TBL.x, TBL.y, 0), over = Math.abs(p.x - c.x) < 0.72 && Math.abs(p.z - c.z) < 0.5;
      if (!over) { await new Promise((res) => { gsap.to(S.g.rotation, { y: S.ry, duration: 0.4 }); gsap.timeline({ onComplete: res }).to(p, { x: S.home.x, z: S.home.z, duration: 0.45, ease: 'power2.inOut' }).to(p, { y: S.home.y, duration: 0.14, ease: 'power2.in' }); }); busy = false; return; }
      let b = -1, bd = 9; slotXY.forEach((q, i) => { if (SLIDES.some((o) => o.at === i)) return; const d = Math.hypot(p.x - q.x, p.z - q.z); if (d < bd) { bd = d; b = i; } });
      S.at = b; await new Promise((res) => gsap.timeline({ onComplete: res }).to(p, { x: slotXY[b].x, z: slotXY[b].z, duration: 0.2, ease: 'power2.out' }).to(p, { y: slotXY[b].y, duration: 0.2, ease: 'bounce.out' })); if (here()) show(S);
    });
}

// ---------- Station 4: the sign wall – six illuminated signs, right or wrong? ----------
const SIGNS5 = [['Clean&Care', 'Clean&Care', 1], ['Clean & Care', 'Clean&Care', 1], ['Green grow', 'GreenGrow', 2], ['GreenGrow', 'GreenGrow', 2], ['HiCycle', 'HiCycle', 3], ['Hi-Cycle', 'HiCycle', 3]];
const SG_ORDER = [5, 2, 0, 4, 1, 3]; // mixed, so the two spellings of a pair never follow each other
const align5 = (a, b) => { const out = []; let j = 0; for (let i = 0; i < a.length; i++) { if (j < b.length && a[i].toLowerCase() === b[j].toLowerCase()) out.push(j++); else out.push(-1); } return out; };
const SG = SIGNS5.map(([wrong, right, rule], i) => {
  const s = { i, wrong, right, rule, ok: wrong === right, on: 0, pink: 0, morph: 0, sub: 0, map: align5(wrong, right), state: 'off' };
  s.tex = glbTex(1285, 485, (g, w, h) => {
    const mix = (a, b, t) => Math.round(a + (b - a) * t), on = s.on, pk = s.pink; g.fillStyle = `rgb(${mix(30, mix(255, 225, pk), on)},${mix(27, mix(250, 0, pk), on)},${mix(30, mix(240, 125, pk), on)})`; g.fillRect(0, 0, w, h);
    const r = g.createRadialGradient(w / 2, h / 2, 60, w / 2, h / 2, w * 0.6); r.addColorStop(0, `rgba(255,255,255,${0.25 * on * (1 - 0.4 * pk)})`); r.addColorStop(1, `rgba(${pk > 0.5 ? '90,0,50' : '190,170,150'},${0.3 * on})`); g.fillStyle = r; g.fillRect(0, 0, w, h);
    if (s.state === 'off') return; g.font = `700 176px ${RH}`; const wa = g.measureText(s.wrong).width, wb = g.measureText(s.right).width, xa = (w - wa) / 2, xb = (w - wb) / 2, m = s.morph, y = h / 2 + 62 - 50 * s.sub, col = `rgba(${mix(29, 255, pk)},${mix(29, 255, pk)},${mix(27, 255, pk)},`;
    for (let q = 0; q < s.wrong.length; q++) { const x = xa + g.measureText(s.wrong.slice(0, q)).width, t = s.map[q]; if (t < 0) { g.fillStyle = col + on * (1 - m) + ')'; g.fillText(s.wrong[q], x, y); continue; } const x2 = xb + g.measureText(s.right.slice(0, t)).width, X = x + (x2 - x) * m; if (s.wrong[q] === s.right[t]) { g.fillStyle = col + on + ')'; g.fillText(s.wrong[q], X, y); } else { g.fillStyle = col + on * (1 - m) + ')'; g.fillText(s.wrong[q], X, y); g.fillStyle = col + on * m + ')'; g.fillText(s.right[t], X, y); } }
    if (s.sub > 0) { g.fillStyle = col + on * s.sub + ')'; g.font = `500 66px ${RH}`; g.textAlign = 'center'; g.fillText(T['M5_SIGN_R' + s.rule], w / 2, h - 70); g.textAlign = 'left'; }
  });
  s.face = N5['SGN_face_' + (i + 1)]; s.face.material = basicMap(s.tex); s.draw = () => s.tex.userData.redraw();
  s.glow = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 1.15), new THREE.MeshBasicMaterial({ map: LAMP_POOL, color: PINK, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); s.glow.position.copy(lp(4.86 - 0.72 + 1.44 * (i % 2), 5.955, 2.42 - 0.655 * Math.floor(i / 2))); LIVE5.add(s.glow);
  s.to = (p, dur, ease = 'power2.inOut') => new Promise((res) => gsap.to(s, { ...p, duration: dur, ease, onUpdate: () => { s.draw(); s.glow.material.color.set('#fff0dc').lerp(PINK_C, s.pink); s.glow.material.opacity = 0.30 * s.on; }, onComplete: res }));
  return s;
});
const BTN5 = [['#2e8b57', -1, 'M5_SIGN_YES'], ['#c8321f', 1, 'M5_SIGN_NO']].map(([col, sd, key], i) => {
  const g = new THREE.Group(); g.position.copy(lp(4.86 + sd * 0.24, 5.01, 0.9745)); LIVE5.add(g);
  const pts = [[0, 0.046], [0.03, 0.0445], [0.058, 0.038], [0.076, 0.026], [0.084, 0.010], [0.085, 0]].map(([x, y]) => new THREE.Vector2(x, y)).reverse();
  const dome = new THREE.Mesh(new THREE.LatheGeometry(pts, 56), new THREE.MeshPhysicalMaterial({ color: col, emissive: col, emissiveIntensity: 0.25, roughness: 0.25, clearcoat: 0.8, clearcoatRoughness: 0.15, envMap: roomEnv5, envMapIntensity: 0.9, side: THREE.DoubleSide })); g.add(dome);
  const icon = new THREE.Mesh(new THREE.PlaneGeometry(0.075, 0.075), new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false, map: texN(256, 256, (c) => { c.strokeStyle = '#fff'; c.lineWidth = 30; c.lineCap = c.lineJoin = 'round'; c.beginPath(); if (i === 0) { c.moveTo(58, 134); c.lineTo(108, 184); c.lineTo(202, 78); } else { c.moveTo(72, 72); c.lineTo(184, 184); c.moveTo(184, 72); c.lineTo(72, 184); } c.stroke(); }) })); icon.rotation.x = -Math.PI / 2; icon.position.y = 0.0475; g.add(icon);
  const lab = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.119), new THREE.MeshBasicMaterial({ transparent: true, map: texN(800, 170, (c, w, h) => { c.fillStyle = '#1d1d1b'; c.font = `700 104px ${RH}`; c.textAlign = 'center'; c.fillText(T[key], w / 2, 120); }) })); lab.position.copy(lp(4.86 + sd * 0.24, 4.8185, 0.665)); LIVE5.add(lab);
  return { g, dome, meshes: [dome, icon, lab], y: g.position.y };
});
const press5 = (B) => { keyClick(); gsap.timeline().to(B.g.position, { y: B.y - 0.022, duration: 0.08, ease: 'power2.out' }).to(B.g.position, { y: B.y, duration: 0.3, ease: 'back.out(2)' }); gsap.fromTo(B.dome.material, { emissiveIntensity: 1.3 }, { emissiveIntensity: 0.25, duration: 0.6 }); };
const SGS = { n: 0 };
const sgView = () => ({ target: b5(4.86, 5.7, 1.50), dir: new V3(0, 0.30, 1).normalize(), up: UP, dist: 24, fov: fovFor(3.0) });
function sgReset() { SGS.n = 0; SG.forEach((s) => { gsap.killTweensOf(s); Object.assign(s, { on: 0, pink: 0, morph: 0, sub: 0, state: 'off' }); s.glow.material.opacity = 0; s.draw(); }); }
async function sgEnter(fly, review = false) {
  await fly; if (station !== 'signs') return;
  mode = 'close'; closeClick = null; closeHover = null; closeUI.dataset.fb = 'side'; const here = () => station === 'signs';
  const back = () => { stopNarration(); feedback(null); done.add('signs'); leaveObject('signs'); };
  if (SGS.n >= 6) { hint(T.M5_SIGN_T, ''); actions([{ label: T.UI_BACK, onClick: back }]); return; }
  hint(T.M5_SIGN_T, T.M5_SIGN_HINT); const intro = narrate('M5_SIGN_01'); if (!review) await intro; if (!here()) return;
  const btn = () => BTN5.findIndex((B) => ray.intersectObjects(B.meshes, false).length); let wait = null;
  closeHover = () => !!wait && btn() >= 0; closeClick = () => { const b = btn(); if (b < 0 || !wait) return; const w = wait; wait = null; press5(BTN5[b]); w(b === 0); };
  while (SGS.n < 6) {
    const s = SG[SG_ORDER[SGS.n]]; hint(T.M5_SIGN_T, T.M5_SIGN_COUNT.replace('{n}', SGS.n + 1)); s.state = 'ask';
    for (const [v, d] of [[0.5, 0.05], [0.1, 0.07], [0.7, 0.06], [0.25, 0.09]]) await s.to({ on: v }, d, 'none'); await s.to({ on: 1 }, 0.5, 'power2.in'); if (!here()) return;
    const yes = await new Promise((res) => { wait = res; }); if (!here()) return; const hit = yes === s.ok;
    feedback(hit ? T.UI_CORRECT : T.UI_NOT_QUITE, [s.ok ? T.M5_SIGN_OK : T['M5_SIGN_R' + s.rule]], hit ? 'ok' : 'bad'); closeUI.querySelector('.fbcard')?.classList.add('desk5'); // next to the buttons, never over a sign
    if (!s.ok) { for (const [v, d] of [[0.3, 0.05], [0.9, 0.06], [0.2, 0.05], [1, 0.12]]) await s.to({ on: v }, d, 'none'); await s.to({ morph: 1 }, 0.7); }
    await s.to({ pink: 1, sub: s.ok ? 0 : 1 }, 0.6); s.state = 'done'; await sleep(hit ? 900 : 1700); if (!here()) return; feedback(null); SGS.n++;
  }
  closeClick = closeHover = null; SG.forEach((s, i) => gsap.fromTo(s, { on: 1 }, { on: 0.55, duration: 0.22, delay: i * 0.1, yoyo: true, repeat: 1, onUpdate: s.draw }));
  hint(T.M5_SIGN_T, T.M5_SIGN_FIN); if (!review) await narrate('M5_SIGN_02'); if (!here()) return;
  actions([{ label: review ? T.UI_BACK : T.UI_CONTINUE, onClick: back }]);
}

// ---------- Station 5: the proof desk – find the four mistakes with the red pen (knowledge check) ----------
const PRF = { found: new Set(), miss: 0, k: {}, stamp: 0, words: [], hover: null };
const PSH = { x: 6.62 - 0.08, y: 1.12 - 0.02, z: 0.7795, w: 0.60, h: 0.42 }, PW5 = 2000, PH5 = 1400;
const ERR = [['puresoft', 'PureSoft'], ['Clean & Care', 'Clean&Care'], ['satino-by-wepa.com', 'satino.com'], ['Hygiene, die sich gut anfühlt.', 'Hygiene that feels good.']];
const sheetTex = texN(PW5, PH5, (g, w, h) => drawSheet(g, w, h));
function drawSheet(g, w, h) {
  g.fillStyle = '#fdfcf9'; g.fillRect(0, 0, w, h); logoOn(g, PINK, 300, 150, 300); g.fillStyle = '#8b857e'; g.font = `400 34px ${RH}`; g.textAlign = 'right'; g.fillText(T.M5_PRF_DRAFT, w - 150, 160); g.textAlign = 'left'; g.fillStyle = '#e8e1d8'; g.fillRect(150, 230, w - 300, 3);
  const words = PRF.words = []; let y = 370; const X0 = 150, XM = w - 560, LH = 122, FS = 52; g.font = `400 ${FS}px ${RH}`; // the right side stays free for the corrections
  const token = (t, err) => { const tw = g.measureText(t).width; if (x + tw > X0 + XM) { x = X0; y += LH; } g.fillStyle = '#26231f'; if (PRF.hover === words.length) { g.save(); g.fillStyle = 'rgba(211,18,42,0.08)'; g.beginPath(); g.roundRect(x - 10, y - 50, tw + 20, 72, 12); g.fill(); g.restore(); g.fillStyle = '#26231f'; } g.fillText(t, x, y); words.push({ r: [x, y - 50, tw, 72], err }); x += tw + g.measureText(' ').width; };
  let x = X0; for (const para of T.M5_PRF_TEXT.split('|')) { x = X0; const parts = para.split(/(\[\d[^\]]*\])/); for (const p of parts) { const m = p.match(/^\[(\d)([^\]]*)\]$/); if (m) token(m[2], +m[1]); else for (const wd of p.split(' ')) if (wd) { if (/^[.,]$/.test(wd)) { x -= g.measureText(' ').width; } token(wd, null); } } y += LH * 1.12; }
  words.forEach((q) => { // red pen: circle, line to the margin, correction in handwriting
    if (q.err == null) return; const k = PRF.k[q.err] || 0; if (k <= 0) return; const [bx, by, bw, bh] = q.r, cx = bx + bw / 2, cy = by + bh / 2 + 4, a = bw / 2 + 26, b = 50; g.strokeStyle = '#d3122a'; g.lineCap = 'round'; g.lineWidth = 6.5;
    const k1 = cl(k / 0.55), n = 70; g.beginPath(); for (let i = 0; i <= n * k1; i++) { const t = -2.5 + (i / n) * 6.9, rr = 1 + 0.035 * Math.sin(t * 2.3 + q.err) + 0.012 * (i / n); const px = cx + Math.cos(t) * a * rr, py = cy + Math.sin(t) * b * rr; i ? g.lineTo(px, py) : g.moveTo(px, py); } g.stroke();
    const k2 = cl((k - 0.5) / 0.5); if (k2 > 0) { const s = ERR[q.err - 1][1]; g.font = `600 84px Caveat`; const sw = g.measureText(s).width, mx = Math.min(w - 90 - sw, Math.max(w - 480, cx + a + 60)), my = cy + 24, tx = q.err === 4 ? cx + a + 50 : mx; g.lineWidth = 5; g.beginPath(); if (tx - (cx + a) > 120) { const ly = by - 26, sx = cx + a * 0.8; g.moveTo(sx, cy - b * 0.62); g.quadraticCurveTo(sx + 24, ly, sx + 80, ly); g.lineTo(tx - 78, ly - 3); g.quadraticCurveTo(tx - 34, ly, tx - 22, cy - 10); } else { g.moveTo(cx + a + 6, cy); g.quadraticCurveTo((cx + a + tx) / 2, cy - 22, tx - 14, cy); } g.stroke(); g.save(); g.beginPath(); g.rect(tx - 10, my - 90, (sw + 30) * k2, 130); g.clip(); g.fillStyle = '#d3122a'; g.fillText(s, tx, my); g.restore(); g.font = `400 ${FS}px ${RH}`; }
  });
  if (PRF.stamp > 0) { const k = PRF.stamp; g.save(); g.translate(w - 420, h - 210); g.rotate(-0.16); const s = 1 + 0.9 * (1 - k); g.scale(s, s); g.globalAlpha = 0.86 * k; g.strokeStyle = '#2e8b57'; g.fillStyle = '#2e8b57'; g.lineWidth = 12; g.beginPath(); g.roundRect(-270, -86, 540, 172, 26); g.stroke(); g.lineWidth = 4; g.beginPath(); g.roundRect(-250, -66, 500, 132, 16); g.stroke(); g.font = `800 88px ${RH}`; g.textAlign = 'center'; g.fillText(T.M5_PRF_STAMP, 0, 32); g.restore(); }
}
const SHEET = new THREE.Mesh(new THREE.PlaneGeometry(PSH.w, PSH.h), lmat5({ map: sheetTex, roughness: 0.9, envMapIntensity: 0.55, emissive: '#ffffff', emissiveMap: sheetTex, emissiveIntensity: 0.22 })); SHEET.rotation.set(-Math.PI / 2, 0, 0); SHEET.position.copy(lp(PSH.x, PSH.y, PSH.z + 0.0012)); LIVE5.add(SHEET);
const shShadow = new THREE.Mesh(new THREE.PlaneGeometry(PSH.w + 0.05, PSH.h + 0.05), new THREE.MeshBasicMaterial({ map: WALL_SH, transparent: true, depthWrite: false, opacity: 0.6 })); shShadow.rotation.x = -Math.PI / 2; shShadow.position.copy(lp(PSH.x + 0.004, PSH.y - 0.005, PSH.z + 0.0004)); LIVE5.add(shShadow);
const PEN = (() => { const g = new THREE.Group(), red = lmat5({ color: '#c8102e', roughness: 0.3 }), t = new THREE.Group(); g.add(t); // tip at the origin
  const c = (r1, r2, h, y, m) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, 28), m); o.position.y = y; t.add(o); return o; }; c(0.0011, 0.0003, 0.006, 0.003, red); c(0.0048, 0.0014, 0.016, 0.014, lmat5({ color: '#efece7' })); c(0.0052, 0.0052, 0.095, 0.0695, red); c(0.0053, 0.0053, 0.004, 0.115, cAlu); c(0.0050, 0.0052, 0.022, 0.128, red); const clip = new THREE.Mesh(new RoundedBoxGeometry(0.0026, 0.034, 0.002, 2, 0.0008), cAlu); clip.position.set(0, 0.120, 0.0062); t.add(clip); t.rotation.set(-0.5, 0, -0.62); return g; })();
const penHome = lp(PSH.x + 0.36, PSH.y - 0.10, PSH.z + 0.005); LIVE5.add(PEN);
const penLie = () => { PEN.position.copy(penHome); PEN.children[0].rotation.set(-Math.PI / 2, 0, 0.35); }; penLie();
const prfView = () => ({ target: b5(PSH.x - 0.045, PSH.y - 0.022, PSH.z), dir: new V3(0, 1, 0.24).normalize(), up: UP, dist: 24, fov: fovFor(0.59) });
function prfReset() { Object.assign(PRF, { found: new Set(), miss: 0, k: {}, stamp: 0, hover: null }); sheetTex.userData.redraw(); penLie(); }
async function prfEnter(fly, review = false) {
  await fly; if (station !== 'proof') return;
  mode = 'close'; closeClick = null; closeHover = null; closeUI.dataset.fb = 'top'; const here = () => station === 'proof', cvs = renderer.domElement;
  const back = () => { stopNarration(); note(null); feedback(null); done.add('proof'); leaveObject('proof'); };
  const left = () => hint(T.M5_PRF_T, T.M5_PRF_COUNT.replace('{n}', PRF.found.size)); left(); if (SHOW_REVIEW_NOTES) note(T.M5_PRF_NOTE);
  if (PRF.found.size === 4) { actions([{ label: T.UI_BACK, onClick: back }]); return; }
  const intro = narrate('M5_PROOF_01'); if (!review) await intro; if (!here()) return;
  let busy = false; PEN.children[0].rotation.set(-0.5, 0, -0.62);
  const at = () => { const p = uvPx(SHEET, PW5, PH5, true); if (!p) return -1; return PRF.words.findIndex((q) => inBox(p, [q.r[0] - 8, q.r[1] - 16, q.r[2] + 16, q.r[3] + 32])); };
  closeHover = () => { const q = ray.intersectObject(SHEET, false)[0]; if (q && !busy) { PEN.position.copy(storyGltf.scene.worldToLocal(q.point.clone())); PEN.position.y += 0.004; } const i = busy ? -1 : at(), h = i >= 0 ? i : null; if (h !== PRF.hover) { PRF.hover = h; sheetTex.userData.redraw(); } cvs.style.cursor = q && !busy ? 'none' : 'default'; return false; };
  const mark = (n, dur = 1.5) => new Promise((res) => { const s = { k: 0 }; PRF.found.add(n); gsap.to(s, { k: 1, duration: dur, ease: 'none', onUpdate: () => { PRF.k[n] = s.k; sheetTex.userData.redraw(); }, onComplete: res }); });
  const solve = () => (PRF.miss >= 2 && PRF.found.size < 4 ? actions([{ label: T.M5_PRF_SOLVE, ghost: true, onClick: async () => { if (busy) return; busy = true; actions([]); feedback(null); for (const n of [1, 2, 3, 4]) if (!PRF.found.has(n)) { await mark(n, 1.1); if (!here()) return; left(); } finish(); } }]) : actions([]));
  const finish = async () => {
    busy = true; closeClick = null; closeHover = null; cvs.style.cursor = 'default'; actions([]); feedback(null); PRF.hover = null; penLie(); await sleep(400); if (!here()) return;
    await speak('M5_PROOF_02'); if (!here()) return; const s = { k: 0 }; await new Promise((res) => gsap.to(s, { k: 1, duration: 0.28, ease: 'power3.in', onUpdate: () => { PRF.stamp = s.k; sheetTex.userData.redraw(); }, onComplete: res })); keyClick(); if (!here()) return;
    actions([{ label: review ? T.UI_BACK : T.UI_CONTINUE, onClick: back }]);
  };
  closeClick = async () => {
    if (busy) return; const i = at(); if (i < 0) return; const q = PRF.words[i]; if (q.err != null && PRF.found.has(q.err)) return;
    if (q.err == null) { PRF.miss++; feedback(T.M5_PRF_FINE, PRF.miss >= 2 ? [T.M5_PRF_TIP] : [], ''); proofCard(); solve(); return; }
    busy = true; stopNarration(); feedback(T.UI_CORRECT, [T['M5_PRF_R' + q.err]], 'ok'); proofCard(); await mark(q.err); if (!here()) return; left(); busy = false; if (PRF.found.size === 4) { await sleep(900); if (here()) finish(); } else solve();
  };
  solve();
}

// ---------- room 5 objects, nav and module end ----------
Object.assign(OBJ, {
  cinema: { spot: b5(1.70, 1.05, 0), yaw: -Math.PI / 2, meshes: [...storyMeshes(['CIN_']), ...meshesOf(SEATS)], glow: storyMeshes(['CIN_frame']), view: cinView, enter: cinEnter, review: (fly) => cinEnter(fly, true), out: cinOut },
  studio: { spot: b5(2.45, 4.35, 0), yaw: Math.PI - 0.5, meshes: [...storyMeshes(['STU_']), ...meshesOf([CONS, STOOL])], glow: storyMeshes(['STU_mon_body', 'STU_console_body', 'STU_top']), view: stuView, enter: stuEnter, review: (fly) => stuEnter(fly, true), hide: () => [...charMeshes(), ...stoolMeshes()], out: () => { S5.off?.(); if (STU.playing || STU.talk) { STU.playing = STU.talk = null; stuDraw(); } } },
  lighttable: { spot: b5(4.8, 2.22, 0), yaw: Math.PI, meshes: [...storyMeshes(['LT_']), ...SLIDES.flatMap((S) => S.meshes)], glow: storyMeshes(['LT_top', 'LT_body']), view: ltView, enter: ltEnter, review: (fly) => ltEnter(fly, true), hide: () => charMeshes(), out: () => { S5.off?.(); SLIDES.forEach((S) => { S.st.f = 1; S.tex.userData.redraw(); if (S.at < 0) { gsap.to(S.g.position, { x: S.home.x, y: S.home.y, z: S.home.z, duration: 0.4 }); } }); } },
  signs: { spot: b5(4.86, 4.45, 0), yaw: Math.PI, meshes: [...storyMeshes(['SGN_']), ...BTN5.flatMap((B) => B.meshes)], glow: storyMeshes(['SGN_desk', 'SGN_panel']), view: sgView, enter: sgEnter, review: (fly) => sgEnter(fly, true), hide: () => charMeshes() },
  proof: { spot: b5(6.62, 2.05, 0), yaw: 0, meshes: [...storyMeshes(['PRF_']), SHEET], glow: storyMeshes(['PRF_top']), view: prfView, enter: prfEnter, review: (fly) => prfEnter(fly, true), hide: () => [...charMeshes(), ...storyMeshes(['PRF_lamp'])], out: () => { penLie(); renderer.domElement.style.cursor = 'default'; if (PRF.hover != null) { PRF.hover = null; sheetTex.userData.redraw(); } } },
});
const ORDER5 = ['cinema', 'studio', 'lighttable', 'signs', 'proof'];
Object.assign(RESET5, { cinema: () => { CIN.watched = new Set(); CIN.z = [0, 0]; CIN.hover = 0; cinRedraw(); }, studio: stuReset, lighttable: () => { LT.closed = false; ltReset(); }, signs: sgReset, proof: prfReset });
sheetTex.userData.redraw(); stuDraw();
addGlowable(ORDER5); makeHalos(ORDER5);
ROOM_MESHES.story = meshesOf([storyGltf.scene, doorLight5]);
LAYERS.story = scene.children.filter((o) => !o.isLight && !['archive', 'lobby', 'customer', 'strategy', 'showroom'].some((k) => LAYERS[k].includes(o)) && ![catcher, key.target, bookSpot.target, CH.woman.root, CH.man.root].includes(o));
ROOMS.story = { key: 'story', n: 5, x: C5, y: Y5, nav: NAV_STORY, order: ORDER5, done: new Set(), doorOpen: false, endStarted: false, unlocked: false, introPlayed: false,
  view: fitRoomView(C5, 0.88, Y5), doors: storyMeshes(['DOR_']), doorLight: doorLight5, start: [C5 + 6.5, -4.4, -0.7], intro: 'M5_ROOM_01',
  allDone: () => moduleEnd5(), reviewEnd: () => moduleEnd5(), exit: () => toNextRoom(), root: storyGltf.scene };
ROOMS.showroom.exit = () => goToRoom('showroom', 'story');
SLOT_ROOM[5] = 'story';
async function moduleEnd5() {
  mode = 'busy'; hint(null); keys.clear();
  const card = el('div'); card.id = 'endcard'; card.classList.add('m2end');
  const sat = el('div'); sat.append(el('h3', null, T.M4_END_T)); const ul = el('ul', 'm3endlines');
  for (const k of [1, 2, 3]) { const li = el('li'), dot = el('i'); dot.style.background = PINK; li.append(dot, el('span', null, T['M5_END_L' + k])); ul.append(li); }
  sat.append(ul); card.append(sat); closeUI.append(card);
  gsap.fromTo(card, { opacity: 0, scale: 0.96, xPercent: -50, yPercent: -50 }, { opacity: 1, scale: 1, xPercent: -50, yPercent: -50, duration: 0.5, ease: 'power2.out' });
  gsap.fromTo(ul.children, { opacity: 0, x: 16 }, { opacity: 1, x: 0, stagger: 0.7, delay: 1.0, duration: 0.5, clearProps: 'opacity,transform' });
  await narrate('M5_END_01');
  actions([{ label: T.UI_CONTINUE, onClick: async () => {
    actions([]); await new Promise((res) => gsap.to(card, { opacity: 0, duration: 0.4, onComplete: res })); card.remove();
    gsap.to(N5.DOR_leaf.rotation, { y: -1.35, duration: 1.8, ease: 'power2.inOut' }); R.doorOpen = true; mode = 'room'; updateRing(); hint(T.UI_DOOR_OPEN);
  } }]);
}


// door leaf: the free edge was hidden in the frame while the light was baked – it takes the light of the leaf's face
function edgeLight(leaf) { leaf.traverse((m) => { const g = m.isMesh && m.geometry, u = g && g.attributes.uv1, n = g && g.attributes.normal, p = g && g.attributes.position; if (!u || !n) return;
  g.computeBoundingBox(); const s = g.boundingBox.getSize(new V3()), t = s.x < s.z ? 'x' : 'z', w = t === 'x' ? 'z' : 'x', get = (a, i, c) => (c === 'x' ? a.getX(i) : a.getZ(i)); if (Math.min(s.x, s.z) > 0.12) return;
  let ref = -1, best = 1e9; const mid = g.boundingBox.getCenter(new V3());
  for (let i = 0; i < p.count; i++) if (Math.abs(get(n, i, t)) > 0.9) { const d = Math.abs(p.getY(i) - mid.y) + Math.abs(get(p, i, w) - mid[w]); if (d < best) { best = d; ref = i; } }
  if (ref >= 0) for (let i = 0; i < p.count; i++) if (Math.abs(get(n, i, t)) < 0.7) u.setXY(i, u.getX(ref), u.getY(ref)); u.needsUpdate = true; }); }
edgeLight(N5.DOR_leaf);
// subtitles sit lower in this room's stations so they never cover faders, buttons or the letter
FRAME_HOOKS.push(() => stage.classList.toggle('sublow', !!R && R.key === 'story' && mode === 'close'));

// the feedback card of the proof desk lies on the empty part of the sheet
function proofCard() { closeUI.querySelector('.fbcard')?.classList.add('sheet5'); }
// a saved visit: finished stations look finished
function restoreLook5() { const d = ROOMS.story.done;
  if (d.has('cinema')) { CIN.watched.add(0); cinRedraw(); }
  if (d.has('studio')) { Object.assign(STU, { heard: new Set([0, 1, 2, 3]), takes: new Set([0, 1]), last: 3, pick: 1, solved: true }); FADERS.forEach((F) => { fadSet(F, 1); fadLamp(F, true, true); }); setAir(1); stuDraw(); }
  if (d.has('lighttable')) { LT.closed = true; SLIDES.forEach((S, i) => { LT.seen.add(S.i); S.at = i; S.g.position.copy(S.slotPos ?? SLIDES[i].slotPos); S.g.rotation.set(0, 0, 0); S.setLit(1); }); }
  if (d.has('signs')) { SGS.n = 6; SG.forEach((q) => { Object.assign(q, { on: 1, pink: 1, morph: q.ok ? 0 : 1, sub: q.ok ? 0 : 1, state: 'done' }); q.glow.material.color.copy(PINK_C); q.glow.material.opacity = 0.3; q.draw(); }); }
  if (d.has('proof')) { for (const n of [1, 2, 3, 4]) { PRF.found.add(n); PRF.k[n] = 1; } PRF.stamp = 1; sheetTex.userData.redraw(); } }
// ======================================================================
// Module 6 · Design Studio (concept Module 6: knowledge test and completion): the seventh baked room, house slot 6 (upstairs, left)
// ======================================================================
await breathe();
const C6 = SLOTS[6][0], Y6 = SLOTS[6][1];
const b6 = (x, y, z) => new V3(C6 + x, Y6 + z, -y);
Object.assign(SURF, {
  M_cork: { alb: 'limestone', tint: true, nrm: ['limestone', 0.8], r: 1, env: 0.05 }, M_dark_steel: { r: 0.45, env: 0.7 }, M_laminate: { r: 0.5, env: 0.35 }, M_seat_pink: { alb: 'fabric', tint: true, nrm: ['fabric', 0.7], r: 0.95, env: 0.15 },
  M_smoke: { r: 0.12, env: 1 }, M_planter: { alb: 'concrete', tint: true, nrm: ['concrete', 0.5], r: 0.9, env: 0.2 },
});
const [studioGltf, studioLm, QUIZ] = await Promise.all([loadModel('models/studio.glb'), texLoader.loadAsync('models/studio_lm.webp'), fetch('questions.json').then((r) => r.json())]);
studioLm.flipY = false; studioLm.colorSpace = THREE.SRGBColorSpace; studioLm.channel = 1;
const ENV_BOX_6 = { min: new V3(C6, Y6, -6), max: new V3(C6 + 8, Y6 + 3, 0), pos: new V3(C6 + 4, Y6 + 1.3, -3) };
const N6 = {}, bakedMats6 = [];
const ch6Tex = canvasTex(1428, 852, (g, w, h) => {
  g.fillStyle = '#fbfaf7'; g.fillRect(0, 0, w, h); g.fillStyle = PINK; g.font = `700 58px ${RH}`; g.fillText(T.M6_CH_T.toUpperCase(), 90, 170);
  g.fillStyle = '#1d1d1b'; g.font = `700 108px ${RH}`; const y = wrapText(g, T.M6_CH_H, 90, 315, w - 180, 120);
  g.fillStyle = '#4a4a48'; g.font = `400 48px ${RH}`; wrapText(g, T.M6_CH_S, 90, y + 16, w - 180, 64); g.fillStyle = PINK; g.fillRect(90, h - 90, 160, 10);
}, true);
studioGltf.scene.position.set(C6, Y6, 0);
studioGltf.scene.traverse((o) => {
  N6[o.name] = o; if (!o.isMesh) return; const m = o.material, n = o.name;
  if (n === 'DSK_lbulb') { o.material = new THREE.MeshBasicMaterial({ color: '#fff1d6', toneMapped: false }); return; }
  if (!o.geometry.attributes.uv1) return;
  const map = n === 'CH6_print' ? ch6Tex : null; if (map) { map.flipY = false; map.needsUpdate = true; }
  o.material = bakedMat(m, studioLm, map, !!map, ENV_BOX_6); bakedMats6.push(o.material);
});
scene.add(studioGltf.scene); studioGltf.scene.updateMatrixWorld(true);
await breathe();
const doorLight6 = doorLight.clone(); doorLight6.position.x += C6; doorLight6.position.y += Y6; scene.add(doorLight6);
const roomEnv6 = captureRoom(studioGltf.scene, [], ENV_BOX_6, [0.32, 0.30, 0.28], [0.28, 0.27, 0.26]);
for (const mt of bakedMats6) { mt.envMap = roomEnv6; mt.envMapIntensity = mt.userData.env; mt.needsUpdate = true; }
{ const a = N6['BRF_frame_v-1'], b = N6.BRF_frame_v1.clone(); b.position.z = a.position.z; a.parent.add(b); retire(a); } // the left upright of the board was dark in the baked light: it takes the look of the right one
const studioMeshes = (p) => objMeshesIn(studioGltf.scene, p);
const LIVE6 = new THREE.Group(); LIVE6.name = 'LIVE6'; studioGltf.scene.add(LIVE6);
const PAPER_K = new THREE.Color(1.0, 1.075, 1.16);
const lmat6 = (o = {}) => new THREE.MeshStandardMaterial({ roughness: 0.8, metalness: 0, envMap: roomEnv6, envMapIntensity: 0.95, ...o });
const NAV_STUDIO = { rects: [[2.62, 4.88, 2.22, 3.72], [4.95, 5.6, 2.75, 3.35], [5.42, 7.42, 1.32, 2.12], [0, 1.4, 5.5, 6]], circles: [[3.35, 1.62, 0.3], [1.6, 5.52, 0.28], [0.46, 4.4, 0.34]] };
{ const p = await aiModel('models/plant_ai.glb'), g = new THREE.Group(); p.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(p), c = b.getCenter(new V3()), s = new THREE.Group(); s.scale.setScalar(1.22 / (b.max.y - b.min.y)); p.position.sub(new V3(c.x, b.min.y, c.z)); s.add(p); g.add(s); g.position.copy(lp(0.46, 4.40, 0)); LIVE6.add(g);
  g.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.material = o.material.clone(); o.material.envMap = env; o.material.envMapIntensity = 0.38; } }); }
const pmat6 = (o = {}) => { const m = lmat6({ roughness: 0.85, ...o }); m.color.multiply(PAPER_K); return m; }; // paper stays white in the warm light of the room
const SOFT = {}, softTex = (w, h) => (SOFT[`${w.toFixed(2)}_${h.toFixed(2)}`] ??= canvasTex(Math.round((w + 0.08) * 400), Math.round((h + 0.08) * 400), (g, W, H) => { g.clearRect(0, 0, W, H); g.filter = 'blur(6px)'; g.fillStyle = 'rgba(40,20,20,1)'; g.fillRect(17, 17, W - 34, H - 34); }, true)); // soft shadow under a sheet, 4 cm wider than the sheet
const shadowPlane = (w, h, op = 0.32) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w + 0.08, h + 0.08), new THREE.MeshBasicMaterial({ map: softTex(w, h), transparent: true, opacity: op, depthWrite: false, toneMapped: false })); m.raycast = () => {}; return m; };
const ROOM_NO = { archive: 1, customer: 2, strategy: 3, showroom: 4, story: 5 };
const roomName = (k) => `${T.M6_ROOM.replace('{n}', ROOM_NO[k])} · ${PLAN[ROOM_NO[k]].name}`;
const qOf = (id) => QUIZ.find((q) => q.id === id);
const mix = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const mixed = (n) => { const a = [...Array(n).keys()]; let m = mix(a); for (let i = 0; i < 8 && n > 1 && m.every((v, k) => v === k); i++) m = mix(a); return m; };
const NEED = 10, TRIES = 4;
Object.assign(CUE5, {"M6_BRF_01": {"Twelve": 0.0967, "You need": 0.2798, "four attempts": 0.4218, "Allow": 0.5164, "this yellow": 0.7635, "Good luck": 0.9452}, "M7_END_01": {"Hygiene that": 0.7498, "that feels": 0.8257, "feels good": 0.8506, "good.": 0.9117}}); // measured in the recordings (share of the length)

// ---------- the test: 12 of 23 questions, at least two from every room; topics that went wrong last time are always among them ----------
function newRun() {
  const miss = QZ.last && !QZ.last.pass ? QZ.last.res.filter((r) => !r.ok).map((r) => r.id) : [], pick = new Set(miss.slice(0, 12)), rooms = mix(Object.keys(ROOM_NO));
  const have = (k) => [...pick].filter((id) => qOf(id).room === k).length;
  for (let n = 1; n <= 2; n++) for (const k of rooms) if (have(k) < n && pick.size < 12) pick.add(mix(QUIZ.filter((q) => q.room === k && !pick.has(q.id)))[0].id);
  for (const q of mix(QUIZ)) if (pick.size < 12) pick.add(q.id);
  QZ.run = { i: 0, res: [], set: mix([...pick]).map((id) => { const q = qOf(id); return { id, o: mixed(q.o.length), l: q.l ? (q.fix ? [...q.l.keys()] : mixed(q.l.length)) : null }; }) };
}

// ---------- the poster: twelve pieces, one for every right answer ----------
const ART = document.createElement('canvas'); ART.width = 2400; ART.height = 1600;
{ const g = ART.getContext('2d'), w = 2400, h = 1600, sw = (x, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h * 0.44); g.bezierCurveTo(x, h * 0.64, x + 90 - h * 0.12 * Math.tan(23 * Math.PI / 180), h * 0.74, x + 90, h * 0.86); g.lineTo(x + 90 + h * 0.14 * Math.tan(23 * Math.PI / 180), h); g.lineTo(w, h); g.lineTo(w, 0); g.closePath(); g.fill(); };
  g.fillStyle = PINK; g.fillRect(0, 0, w, h); sw(1484, '#f24996'); sw(1790, '#fa82b9'); sw(2060, '#ffb4d7');
  logoOn(g, '#ffffff', 170 + 520, 470, 1040); g.fillStyle = '#ffffff'; g.font = `700 172px ${RH}`; g.fillText('Hygiene that', 165, 1230); g.fillText('feels good.', 165, 1420); }
const PST = { k: Array(12).fill(0), now: -1, wall: Array(12).fill(0) }, PSTW = 3.72, PSTH = 2.48, PSTX = 3.36, PSTZ = 1.66;
function blankField(g, x, y, w, h, i, on) { g.fillStyle = on ? '#fff0f7' : '#f1e9e2'; g.fillRect(x, y, w, h); g.strokeStyle = on ? PINK : '#d8a9c0'; g.lineWidth = w * (on ? 0.02 : 0.009); g.setLineDash(on ? [] : [w * 0.05, w * 0.035]); const m = w * 0.035; g.strokeRect(x + m, y + m, w - 2 * m, h - 2 * m); g.setLineDash([]); g.fillStyle = on ? PINK : '#d8a9c0'; g.font = `700 ${h * 0.3}px ${RH}`; g.textAlign = 'center'; g.fillText(i + 1, x + w / 2, y + h * 0.6); g.textAlign = 'left'; }
const TILES = [];
{ const blank = new THREE.Mesh(new THREE.PlaneGeometry(PSTW, PSTH), pmat6({ map: texN(1860, 1240, (g, w, h) => { for (let i = 0; i < 12; i++) blankField(g, (i % 4) * w / 4, Math.floor(i / 4) * h / 3, w / 4, h / 3, i, false); }) })); blank.position.copy(lp(PSTX, 5.966, PSTZ)); LIVE6.add(blank); blank.name = 'PST_blank';
  const tex = new THREE.CanvasTexture(ART); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = MAX_ANISO; const fm = pmat6({ map: tex, roughness: 0.55 }), side = lmat6({ color: '#fff5fa' });
  for (let i = 0; i < 12; i++) { const c = i % 4, r = Math.floor(i / 4), w = PSTW / 4 - 0.008, h = PSTH / 3 - 0.008, t = new THREE.Group(), box = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.012), side), p = new THREE.PlaneGeometry(w, h), uv = p.attributes.uv;
    for (let q = 0; q < 4; q++) uv.setXY(q, (c + uv.getX(q)) / 4, 1 - (r + 1 - uv.getY(q)) / 3); const f = new THREE.Mesh(p, fm); f.position.z = 0.0062; t.add(box, f); t.position.copy(lp(PSTX - PSTW / 2 + PSTW / 4 * (c + 0.5), 5.957, PSTZ + PSTH / 2 - PSTH / 3 * (r + 0.5))); t.visible = false; LIVE6.add(t); TILES.push(t); } }
const wallSet = (on) => TILES.forEach((t, i) => { gsap.killTweensOf([t.rotation, t.position]); t.visible = !!on[i]; t.rotation.y = 0; t.position.z = -5.957; });
function tileIn(i, delay = 0) { const t = TILES[i]; if (t.visible) return Promise.resolve(); return new Promise((res) => gsap.delayedCall(delay, () => { t.visible = true; t.rotation.y = -1.9; t.position.z = -5.45; gsap.to(t.rotation, { y: 0, duration: 0.85, ease: 'back.out(1.3)' }); gsap.to(t.position, { z: -5.957, duration: 0.75, ease: 'power3.in', onComplete: res }); })); }
const deskAll = () => [...studioMeshes(['DSK_', 'STL_', 'PRT_', 'SHF_bin', 'SHF_roll']), ...meshesOf([DSK, PRN])];
function toPoster(d) { PST.view = true; gsap.delayedCall(d * 0.3, () => fadeMeshes(deskAll(), 0, 0.5)); return flyTo(posterView(), d); }
const posterView = () => ({ target: b6(PSTX, 5.95, PSTZ - 0.06), dir: new V3(0, 0.05, 1), up: UP, dist: 24, fov: fovFor(3.35) });

// ---------- Station 1: the briefing wall ----------
const BRF = new THREE.Group(), BRF_N = {}; BRF.position.copy(lp(0.0285, 2.35, 1.62)); BRF.rotation.y = Math.PI / 2; LIVE6.add(BRF);
function pinned(id, w, h, x, y, rot, draw, px = 1000, pins = 1) { // a sheet pinned to the cork, the lower edge comes away a little
  const g = new THREE.Group(), geo = new THREE.PlaneGeometry(w, h, 1, 14), p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const t = 0.5 - p.getY(i) / h; p.setZ(i, 0.004 + 0.022 * t * t * h); } geo.computeVertexNormals();
  const tex = texN(Math.round(w * px), Math.round(h * px), draw), m = new THREE.Mesh(geo, pmat6({ map: tex })); const sh = shadowPlane(w, h, 0.34); sh.position.set(0.012, -0.016, 0.0015); g.add(sh, m);
  for (let i = 0; i < pins; i++) { const pin = new THREE.Mesh(PIN_G, lmat6({ color: PINK, roughness: 0.3 })); pin.position.set(pins > 1 ? (i ? 1 : -1) * (w / 2 - 0.05) : 0, h / 2 - 0.035, 0.004); g.add(pin); }
  g.position.set(x, y, 0); g.rotation.z = rot; BRF.add(g); BRF_N[id] = { g, m, tex, x, y, rot }; return g;
}
const PIN_G = (() => { const g = new THREE.LatheGeometry([[0, 0], [0.003, 0], [0.003, 0.006], [0.008, 0.008], [0.006, 0.012], [0.006, 0.020], [0.011, 0.024], [0.011, 0.027], [0, 0.029]].map((q) => new THREE.Vector2(...q)), 24); g.rotateX(Math.PI / 2); return g; })();
const paperFill = (g, w, h, c = '#fdfbf7') => { g.fillStyle = c; g.fillRect(0, 0, w, h); };
const pen = (g, pts, col, lw) => { g.strokeStyle = col; g.lineWidth = lw; g.lineCap = g.lineJoin = 'round'; g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.stroke(); };
pinned('head', 1.62, 0.27, -0.63, 0.655, 0.008, (g, w, h) => { g.fillStyle = PINK; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = `700 158px ${RH}`; g.fillText(T.M6_BRF_H, 84, h / 2 + 54); drawS(g, w - 150, h / 2, 130, '#ffffff'); }, 1000, 2);
[1, 2, 3, 4].forEach((n, i) => pinned('c' + n, 0.50, 0.58, -1.24 + i * 0.555, 0.17, [0.02, -0.016, 0.014, -0.022][i], (g, w, h) => {
  paperFill(g, w, h); g.textAlign = 'center'; g.fillStyle = PINK; g.font = `700 ${n === 2 ? 172 : 226}px ${RH}`; g.fillText(T['M6_BRF_' + n], w / 2, 262); g.fillStyle = '#1d1d1b'; g.font = `700 74px ${RH}`; g.fillText(T[`M6_BRF_${n}S`], w / 2, 368);
  if (n !== 3) { g.fillStyle = '#5f5f5e'; g.font = `400 45px ${RH}`; g.fillText(T[`M6_BRF_${n}T`], w / 2, 468); }
  else for (let q = 0; q < TRIES; q++) { const x = 62 + q * 100, y = 418; g.strokeStyle = '#2b2628'; g.lineWidth = 6; g.beginPath(); g.roundRect(x, y, 76, 76, 10); g.stroke(); if (q < QZ.att) pen(g, [[x - 12, y + 84], [x + 90, y - 10]], PINK, 13); }
}, 1000));
pinned('yellow', 0.60, 0.60, 1.16, 0.33, -0.045, (g, w, h) => { const q = g.createLinearGradient(0, 0, w * 0.2, h); q.addColorStop(0, '#fff3a8'); q.addColorStop(1, '#fbe272'); g.fillStyle = q; g.fillRect(0, 0, w, h); g.fillStyle = '#2b2628'; g.font = '600 78px Caveat'; wrapText(g, T.M6_BRF_N, 54, 160, w - 100, 84); }, 1000);
pinned('last', 0.50, 0.32, 1.17, -0.27, 0.03, (g, w, h) => { paperFill(g, w, h); g.textAlign = 'center'; g.fillStyle = '#5f5f5e'; g.font = `400 48px ${RH}`; g.fillText(T.M6_BRF_L, w / 2, 122); g.fillStyle = PINK; g.font = `700 92px ${RH}`; g.fillText(T.M6_BRF_LV.replace('{n}', QZ.last ? QZ.last.n : 0), w / 2, 232); }, 1000);
pinned('photo', 0.62, 0.40, -1.13, -0.53, -0.03, (g, w, h) => { paperFill(g, w, h, '#ffffff'); cover(g, CURVE_IMG2, 18, 18, w - 36, h - 36); }, 1000);
pinned('tints', 0.62, 0.30, -0.36, -0.52, 0.02, (g, w, h) => { paperFill(g, w, h); ['#e1007d', '#f24996', '#fa82b9', '#ffb4d7', '#ffd7eb'].forEach((c, i) => { g.fillStyle = c; g.fillRect(36 + i * 112, 36, 100, 168); }); g.fillStyle = '#2b2628'; g.font = '600 62px Caveat'; g.fillText('Satino Pink + tints', 40, 268); }, 1000);
pinned('sketch', 0.50, 0.42, 0.33, -0.53, -0.015, (g, w, h) => { paperFill(g, w, h, '#fbf7ee'); pen(g, [[150, 50], [150, 210]], '#55494f', 5); g.strokeStyle = PINK; g.lineWidth = 9; g.beginPath(); g.moveTo(240, 40); g.lineTo(240, 200); g.bezierCurveTo(240, 270, 262, 310, 306, 384); g.stroke(); g.fillStyle = '#2b2628'; g.font = '600 70px Caveat'; g.fillText('23°', 330, 330); }, 1000);
const brfDraw = () => { BRF_N.c3.tex.userData.redraw(); BRF_N.last.tex.userData.redraw(); BRF_N.last.g.visible = !!QZ.last && !QZ.last.pass; brfHang(ROOMS.studio?.done.has('briefing') || QZ.att > 0 || !!QZ.run); };
const BRF_IDS = ['c1', 'c2', 'c3', 'c4', 'yellow'];
function brfHang(on) { for (const k of BRF_IDS) { const q = BRF_N[k]; gsap.killTweensOf([q.g.position, q.g.scale, q.g.rotation]); q.g.visible = !!on; q.g.position.set(q.x, q.y, 0); q.g.scale.setScalar(1); q.g.rotation.z = q.rot; } N6.DSK_lbulb.material.color.set(on ? '#fff1d6' : '#a39a90'); } // before the first briefing the notes are not on the board yet and the lamp at the drafting table is off
function pinUp(id) { const q = BRF_N[id]; if (q.g.visible) return; q.g.visible = true; gsap.fromTo(q.g.position, { x: q.x + 0.10, y: q.y - 0.16, z: 0.42 }, { x: q.x, y: q.y, z: 0, duration: 0.55, ease: 'power3.in' }); gsap.fromTo(q.g.rotation, { z: q.rot - 0.16 }, { z: q.rot, duration: 0.55, ease: 'power2.out' }); gsap.fromTo(q.g.scale, { x: 0.96, y: 0.96 }, { x: 1, y: 1, duration: 0.3, delay: 0.55, ease: 'back.out(3)' }); }
const brfView = () => ({ target: b6(0.03, 2.35, 1.64), dir: new V3(1, 0.05, 0), up: UP, dist: 24, fov: fovFor(2.26) });
async function brfEnter(fly, review = false) {
  brfDraw(); await fly; if (station !== 'briefing') return; mode = 'close'; closeClick = null; closeHover = null;
  const start = async () => { stopNarration(); done.add('briefing'); brfDraw(); await leaveObject('briefing'); clickObject('desk'); };
  const btns = () => actions([{ label: T.UI_BACK, ghost: true, onClick: () => { stopNarration(); done.add('briefing'); leaveObject('briefing'); } }, ...(QZ.passed && !REVIEW_MODE ? [] : [{ label: QZ.run ? T.M6_BRF_ON : T.M6_BRF_GO, onClick: start }])]);
  hint(T.M6_BRF_H, T.M6_BRF_HINT); $('note').classList.add('brf'); if (SHOW_REVIEW_NOTES && !QZ.last) note('TO BE CONFIRMED BY THE DEPARTMENT: the 23 questions, four attempts (slide 33 says two), about five minutes.');
  if (review || QZ.att > 0) { btns(); return; }
  brfHang(false);
  const C = [['c1', 'Twelve'], ['c2', 'You need'], ['c3', 'four attempts'], ['c4', 'Allow'], ['yellow', 'this yellow'], [null, 'Good luck']]; let at = -1; // every note is pinned up when John mentions it
  await speak('M6_BRF_01', (f) => { C.forEach(([id, w], i) => { if (id && i > at && f >= cueOf('M6_BRF_01', w) - 0.02) { at = i; pinUp(id); } }); if (f >= 1) BRF_IDS.forEach(pinUp); });
  if (station === 'briefing') btns();
}

// ---------- Station 2: the drafting table – the question sheets ----------
const DSK = new THREE.Group(), DSK_A = 0.35; DSK.position.copy(lp(3.75, 2.95, 0.98)); DSK.rotation.x = DSK_A; LIVE6.add(DSK);
const QW = 2160, QH = 1400, SHW = 1.46, SHH = SHW * QH / QW, SHX = -0.235, SHZ = -0.015, TOP6 = 0.0156;
const qPos = (px, py, y = 0) => new V3(SHX + (px / QW - 0.5) * SHW, TOP6 + y, SHZ + (py / QH - 0.5) * SHH);
const QS = { q: null, it: null, sel: [], mk: [], at: [], phase: 'ask', fx: 0, hover: -1, ok: false, cards: [], lay: null, drag: null, lock: true };
const flat = (w, h, mat) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.rotation.x = -Math.PI / 2; return m; };
const sheetG = new THREE.Group(); DSK.add(sheetG);
for (let i = 0; i < 3; i++) { const p = flat(SHW, SHH, pmat6({ color: ['#f1ece4', '#f6f2eb', '#faf7f1'][i] })); p.position.set(SHX + [0.012, -0.008, 0.004][i], TOP6 + 0.0004 * (i + 1), SHZ + [0.006, 0.004, -0.004][i]); p.rotation.z = [0.022, -0.013, 0.006][i]; if (!i) { const s = shadowPlane(SHW, SHH, 0.3); s.rotation.x = -Math.PI / 2; s.position.set(SHX + 0.008, TOP6 + 0.0002, SHZ + 0.012); DSK.add(s); } DSK.add(p); }
const qTex = texN(QW, QH, (g, w, h) => drawQ(g, w, h)), qSheet = flat(SHW, SHH, pmat6({ map: qTex, envMapIntensity: 1.02 })); qSheet.position.copy(qPos(QW / 2, QH / 2, 0.002)); sheetG.add(qSheet);
const qRedraw = () => qTex.userData.redraw();
const wrapN = (g, text, w) => wrapLines(g, text, w);
function layQ(g) { // where everything stands on the sheet, in canvas pixels
  const q = QS.q, L = { rows: [] }; g.font = `700 70px ${RH}`; L.ql = wrapN(g, q.q, QW - 240); let y = 232 + L.ql.length * 84; L.iy = y; y += 56;
  if (q.type === 'one' || q.type === 'many') { const n = q.o.length, two = n > 4, cw = two ? 960 : QW - 240; g.font = `600 50px ${RH}`; const ls = QS.it.o.map((oi) => wrapN(g, q.o[oi], cw - 270)), rh = Math.max(122, Math.max(...ls.map((l) => l.length)) * 60 + 50);
    ls.forEach((l, p) => L.rows.push({ x: two ? 120 + (p % 2) * (cw + 0) : 120, y: y + (two ? Math.floor(p / 2) : p) * (rh + 14), w: two ? cw - 20 : cw, h: rh, l })); L.ey = Math.max(y + Math.ceil(n / (two ? 2 : 1)) * (rh + 14) + 24, 1010); }
  else if (q.type === 'match') { const n = q.o.length, rh = 124; L.cw = 900; L.ch = 106; g.font = `600 47px ${RH}`; for (let r = 0; r < n; r++) L.rows.push({ x: 120, y: y + r * rh, w: QW - 240, h: rh - 14, l: wrapN(g, q.l[QS.it.l[r]], 900), sx: 1130, sy: y + r * rh + 2 }); const y2 = y + n * rh + 40; L.home = q.o.map((_, i) => [120 + (i % 2) * 1010, y2 + Math.floor(i / 2) * 124]); L.ey = Math.max(y2, 1010); }
  else { const n = q.o.length, rh = 118; L.cw = 830; L.ch = 100; for (let r = 0; r < n; r++) L.rows.push({ x: 120, y: y + r * rh, w: 960, h: rh - 12, l: null, sx: 226, sy: y + r * rh + 3 }); L.home = q.o.map((_, i) => [1210, y + i * rh + 3]); L.ey = Math.max(y + n * rh + 24, 1010); }
  return L;
}
function loop6(g, cx, cy, rx, ry, k, s = 0) { if (k <= 0) return; g.strokeStyle = PINK; g.lineWidth = 11; g.lineCap = 'round'; g.beginPath(); const N = 60, e = Math.PI * 2.14 * k; for (let i = 0; i <= N; i++) { const a = -2.2 + s + e * i / N, d = 1 + 0.055 * Math.sin(a * 2.3 + s) - 0.05 * (i / N); const x = cx + rx * d * Math.cos(a), y = cy + ry * d * Math.sin(a) + 5 * Math.sin(a * 1.3); i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }
const crossMark = (g, x, y, r) => { g.fillStyle = '#c0392b'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = r * 0.22; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - r * 0.36, y - r * 0.36); g.lineTo(x + r * 0.36, y + r * 0.36); g.moveTo(x + r * 0.36, y - r * 0.36); g.lineTo(x - r * 0.36, y + r * 0.36); g.stroke(); };
function drawQ(g, w, h) {
  paperFill(g, w, h, '#fefdfb'); g.fillStyle = PINK; g.fillRect(0, 0, w, 14); const q = QS.q; if (!q) return; const L = QS.lay ??= layQ(g), fin = QS.phase === 'done';
  g.fillStyle = PINK; g.font = `700 42px ${RH}`; g.fillText(T.M6_QN.replace('{n}', QZ.run ? QZ.run.i + 1 : 1), 120, 122); g.textAlign = 'right'; g.fillStyle = '#8b8180'; g.font = `400 38px ${RH}`; g.fillText(roomName(q.room), w - 120, 122); g.textAlign = 'left';
  g.fillStyle = '#1d1d1b'; g.font = `700 70px ${RH}`; L.ql.forEach((l, i) => g.fillText(l, 120, 232 + i * 84));
  g.fillStyle = '#6b6265'; g.font = `400 40px ${RH}`; g.fillText(T['M6_I_' + q.type].replace('{n}', T['M6_N' + q.c.length] || ''), 120, L.iy - 4);
  if (q.type === 'one' || q.type === 'many') L.rows.forEach((r, p) => {
    const oi = QS.it.o[p], sel = QS.sel.includes(p), good = q.c.includes(oi), bg = fin && good ? '#e6f2e8' : fin && sel ? '#fbe9e7' : !fin && (sel || QS.hover === p) ? (sel ? '#fdeaf4' : '#f6f1ec') : null;
    if (bg) { g.fillStyle = bg; g.beginPath(); g.roundRect(r.x, r.y, r.w, r.h, 26); g.fill(); }
    g.strokeStyle = fin && good ? '#2e8b57' : fin && sel ? '#c0392b' : '#e4dad3'; g.lineWidth = fin && (good || sel) ? 5 : 3; g.setLineDash(fin && good && !sel ? [18, 12] : []); g.beginPath(); g.roundRect(r.x, r.y, r.w, r.h, 26); g.stroke(); g.setLineDash([]);
    const cx = r.x + 78, cy = r.y + r.h / 2; g.fillStyle = sel ? PINK : '#6b6265'; g.font = `700 48px ${RH}`; g.textAlign = 'center'; g.fillText('ABCDEF'[p], cx, cy + 17); g.textAlign = 'left'; loop6(g, cx, cy, 44, 38, QS.mk[p] || 0, p * 0.7);
    g.fillStyle = '#1d1d1b'; g.font = `${sel || (fin && good) ? 600 : 400} 50px ${RH}`; r.l.forEach((l, i) => g.fillText(l, r.x + 152, cy + 17 + (i - (r.l.length - 1) / 2) * 60));
    if (fin && (good || sel)) (good ? tickMark : crossMark)(g, r.x + r.w - 58, cy, 28);
  });
  else L.rows.forEach((r, i) => { const cy = r.sy + L.ch / 2;
    if (q.type === 'match') { g.fillStyle = '#1d1d1b'; g.font = `600 47px ${RH}`; r.l.forEach((l, k) => g.fillText(l, r.x, cy + 15 + (k - (r.l.length - 1) / 2) * 52)); }
    else { g.fillStyle = PINK; g.beginPath(); g.arc(r.x + 40, cy, 38, 0, 7); g.fill(); g.fillStyle = '#fff'; g.font = `700 42px ${RH}`; g.textAlign = 'center'; g.fillText(i + 1, r.x + 40, cy + 15); g.textAlign = 'left'; }
    g.fillStyle = QS.hover === i ? '#fdeaf4' : '#f6f1ec'; g.strokeStyle = QS.hover === i ? PINK : '#cdbfb6'; g.lineWidth = 4; g.setLineDash([16, 12]); g.beginPath(); g.roundRect(r.sx, r.sy, L.cw, L.ch, 20); g.fill(); g.stroke(); g.setLineDash([]); });
  if (QS.fx > 0) { const y = L.ey, bh = h - 60 - y; g.globalAlpha = QS.fx; g.fillStyle = QS.ok ? '#e6f2e8' : '#fbe9e7'; g.beginPath(); g.roundRect(120, y, w - 240, bh, 22); g.fill(); g.fillStyle = QS.ok ? '#2e8b57' : '#c0392b'; g.fillRect(120, y + 18, 12, bh - 36); g.font = `700 50px ${RH}`; g.fillText(QS.ok ? T.M6_RIGHT : T.M6_WRONG, 176, y + 82); g.fillStyle = '#1d1d1b'; g.font = `400 42px ${RH}`; wrapText(g, q.x, 176, y + 148, w - 360, 56); g.globalAlpha = 1; }
}
// the cards that are put into the gaps
function clearCards() { for (const c of QS.cards) { DSK.remove(c.g); c.tex.dispose(); } QS.cards = []; }
function makeCards() {
  clearCards(); const q = QS.q, L = QS.lay; if (!L.home) return; const w = L.cw / QW * SHW, h = L.ch / QH * SHH;
  QS.it.o.forEach((oi, k) => { const g = new THREE.Group(), c = { i: oi, slot: -1, home: L.home[k], st: 'idle', g };
    c.tex = texN(L.cw, L.ch, (x, W, H) => { x.fillStyle = { idle: '#ffffff', ok: '#e6f2e8', bad: '#fbe9e7', fix: '#eef6ef' }[c.st]; x.fillRect(0, 0, W, H); x.strokeStyle = { idle: PINK, ok: '#2e8b57', bad: '#c0392b', fix: '#2e8b57' }[c.st]; x.lineWidth = 7; x.setLineDash(c.st === 'fix' ? [18, 12] : []); x.beginPath(); x.roundRect(7, 7, W - 14, H - 14, 16); x.stroke(); x.setLineDash([]); x.fillStyle = '#1d1d1b'; x.font = `600 ${QS.q.o.some((t) => t.length > 48) ? 38 : 45}px ${RH}`; const ls = wrapN(x, q.o[oi], W - (c.st === 'idle' ? 70 : 140)); ls.forEach((l, i) => x.fillText(l, 36, H / 2 + 14 + (i - (ls.length - 1) / 2) * 43)); if (c.st !== 'idle') (c.st === 'bad' ? crossMark : tickMark)(x, W - 52, H / 2, 24); });
    const box = new THREE.Mesh(new RoundedBoxGeometry(w, 0.005, h, 2, 0.0024), pmat6({ color: '#fffdfb' })), top = flat(w * 0.996, h * 0.985, pmat6({ map: c.tex })); top.position.y = 0.0027; c.sh = shadowPlane(w, h, 0.3); c.sh.rotation.x = -Math.PI / 2; c.sh.position.set(0.004, -0.0022, 0.006); g.add(c.sh, box, top); c.top = top; DSK.add(g); g.position.copy(cardPos(c)); g.rotation.y = ((k * 37) % 5 - 2) * 0.006; QS.cards.push(c); });
}
const cardPx = (c) => { const L = QS.lay, p = c.slot >= 0 ? [L.rows[c.slot].sx, L.rows[c.slot].sy] : c.home; return [p[0] + L.cw / 2, p[1] + L.ch / 2]; };
const cardPos = (c) => qPos(...cardPx(c), 0.0055);
function moveCard(c, dur = 0.42) { gsap.killTweensOf(c.g.position); const p = cardPos(c); return new Promise((res) => { gsap.to(c.g.position, { x: p.x, z: p.z, duration: dur, ease: 'back.out(1.3)' }); gsap.to(c.g.position, { y: p.y, duration: dur, ease: 'power2.in', onComplete: res }); gsap.to(c.g.rotation, { y: 0, duration: dur }); gsap.to(c.sh.material, { opacity: 0.3, duration: dur }); }); }
// small print of the poster on the right of the sheet
const miniTex = texN(1080, 900, (g, w, h) => { paperFill(g, w, h, '#fffefb'); const X = 40, Y = 40, W = w - 80, H = W / 1.5; for (let i = 0; i < 12; i++) { const c = i % 4, r = Math.floor(i / 4), x = X + c * W / 4, y = Y + r * H / 3; blankField(g, x + 3, y + 3, W / 4 - 6, H / 3 - 6, i, PST.now === i && PST.k[i] < 0.5); if (PST.k[i] > 0) { g.globalAlpha = PST.k[i]; g.drawImage(ART, c * 600, r * 1600 / 3, 600, 1600 / 3, x, y, W / 4, H / 3); g.globalAlpha = 1; } } g.fillStyle = '#1d1d1b'; g.font = `700 62px ${RH}`; g.textAlign = 'center'; g.fillText(T.M6_SCORE.replace('{n}', PST.k.filter((v) => v > 0.5).length), w / 2, h - 66); });
const mini = new THREE.Group(); { const w = 0.40, h = w * 900 / 1080, p = flat(w, h, pmat6({ map: miniTex })), s = shadowPlane(w, h, 0.32); s.rotation.x = -Math.PI / 2; s.position.set(0.004, -0.0012, 0.006); mini.add(s, p); for (const q of [-1, 1]) { const t = flat(0.07, 0.022, lmat6({ color: '#f7a3cb', transparent: true, opacity: 0.8 })); t.rotation.z = q * -0.7; t.position.set(q * (w / 2 - 0.008), 0.001, -h / 2 + 0.008); mini.add(t); } mini.position.set(0.77, TOP6 + 0.0016, -0.31); mini.rotation.y = -0.02; DSK.add(mini); }
{ // steel ruler with a scale, the pink marker and an eraser on the table
  const rl = flat(0.52, 0.034, lmat6({ metalness: 0.35, roughness: 0.42, map: texN(2080, 136, (g, w, h) => { const q = g.createLinearGradient(0, 0, w, h); q.addColorStop(0, '#d9dcdf'); q.addColorStop(0.45, '#f3f4f5'); q.addColorStop(1, '#c4c8cc'); g.fillStyle = q; g.fillRect(0, 0, w, h); g.fillStyle = '#2b2628'; g.textAlign = 'center'; g.font = `600 40px ${RH}`; for (let i = 0; i <= 500; i++) { const x = 40 + i * 4, l = i % 10 ? (i % 5 ? 22 : 34) : 50; g.fillRect(x, 0, 1.6, l); if (i % 50 === 0 && i < 500) g.fillText(i / 10, x + (i ? 0 : 14), 92); } }) })); rl.position.set(-0.62, 0.0215, 0.612); DSK.add(rl); const fo = new THREE.Mesh(new RoundedBoxGeometry(0.062, 0.016, 0.066, 4, 0.006), lmat6({ color: '#3a3c40', metalness: 0.7, roughness: 0.45 })); fo.position.set(1.018, TOP6 + 0.007, -0.594); DSK.add(fo); // foot of the lamp clamp
  const pen6 = new THREE.Group(), pp = lmat6({ color: PINK, roughness: 0.35 }), pw = lmat6({ color: '#f6f1ec', roughness: 0.4 }), L = (pts, m) => { const o = new THREE.Mesh(new THREE.LatheGeometry(pts.map((q) => new THREE.Vector2(...q)), 40), m); pen6.add(o); return o; };
  L([[0, 0], [0.0080, 0], [0.0088, 0.001], [0.0088, 0.082], [0, 0.082]], pw); L([[0.0092, 0.080], [0.0098, 0.081], [0.0098, 0.132], [0.0086, 0.136], [0, 0.1365]], pp); L([[0.0090, 0.010], [0.0091, 0.0105], [0.0091, 0.020], [0.0090, 0.0205]], pp); const cl = new THREE.Mesh(new RoundedBoxGeometry(0.004, 0.046, 0.003, 3, 0.001), pp); cl.position.set(0, 0.106, 0.0112); pen6.add(cl);
  pen6.rotation.set(Math.PI / 2, 0, -0.95, 'YXZ'); pen6.rotation.z = -1.02; pen6.position.set(0.70, TOP6 + 0.0099, 0.02); DSK.add(pen6); const ps = shadowPlane(0.020, 0.128, 0.42); ps.rotation.set(-Math.PI / 2, 0, 1.02); ps.position.set(0.760, TOP6 + 0.0008, 0.060); DSK.add(ps);
  const er = new THREE.Group(), e1 = new THREE.Mesh(new RoundedBoxGeometry(0.062, 0.013, 0.026, 4, 0.004), pw), e2 = new THREE.Mesh(new RoundedBoxGeometry(0.036, 0.0138, 0.0268, 2, 0.001), pp); e2.position.x = 0.012; er.add(e1, e2); er.position.set(0.90, TOP6 + 0.0068, 0.13); er.rotation.y = 0.35; const es = shadowPlane(0.062, 0.026, 0.4); es.rotation.set(-Math.PI / 2, 0, 0.35); es.position.set(0.903, TOP6 + 0.0007, 0.135); DSK.add(er, es); }
const miniDraw = () => miniTex.userData.redraw();
const deskW = (x, y, z) => { DSK.updateWorldMatrix(true, false); return new V3(x, y, z).applyMatrix4(DSK.matrixWorld); };
const dskView = () => { const a = DSK_A + 0.09; return { target: deskW(0, TOP6, 0.012), dir: new V3(0, Math.cos(a), Math.sin(a)), up: new V3(0, Math.sin(a), -Math.cos(a)), dist: 24, fov: fovFor(1.23) }; };
function loadQ() { const it = QZ.run.set[QZ.run.i]; Object.assign(QS, { q: qOf(it.id), it, sel: [], mk: [], phase: 'ask', fx: 0, hover: -1, ok: false, lay: null, drag: null }); PST.now = QZ.run.i; qRedraw(); makeCards(); miniDraw(); }
async function sheetSwap() { // the finished sheet slides off, the next one comes from the pile
  QS.lock = true; const all = [sheetG, ...QS.cards.map((c) => c.g)];
  await new Promise((res) => { gsap.to(all.map((o) => o.position), { x: '-=1.9', y: '+=0.05', duration: 0.42, ease: 'power2.in', onComplete: res }); gsap.to(sheetG.rotation, { y: 0.10, duration: 0.42, ease: 'power2.in' }); });
  loadQ(); const cs = QS.cards.map((c) => c.g); cs.forEach((c) => { c.visible = false; c.scale.setScalar(0.6); });
  sheetG.position.set(0.5, 0.16, -1.3); sheetG.rotation.y = -0.12;
  await new Promise((res) => { gsap.to(sheetG.position, { x: 0, y: 0, z: 0, duration: 0.55, ease: 'power2.out', onComplete: res }); gsap.to(sheetG.rotation, { y: 0, duration: 0.55, ease: 'power2.out' }); });
  cs.forEach((c, i) => { c.visible = true; gsap.to(c.scale, { x: 1, y: 1, z: 1, duration: 0.35, delay: i * 0.06, ease: 'back.out(1.7)' }); }); QS.lock = false;
}
async function deskEnter(fly, review = false) {
  PST.view = false; const here = () => station === 'desk', back = () => { stopNarration(); leaveObject('desk'); };
  if (review && !QZ.run) { wallSet(PST.wall); await fly; await toPoster(1.2); if (!here()) return; mode = 'close'; closeClick = closeHover = null; hint(T.M6_POST_H, T.M6_POST_S); actions([{ label: T.UI_BACK, onClick: back }]); return; }
  if (!QZ.run) { newRun(); noteOff(); wallSet([]); PST.wall = Array(12).fill(0); }
  PST.k = Array.from({ length: 12 }, (_, i) => (QZ.run.res[i]?.ok ? 1 : 0)); sheetG.position.set(0, 0, 0); sheetG.rotation.y = 0; loadQ(); QS.lock = true; const saved = QZ.run.res[QZ.run.i];
  await fly; if (!here()) return; mode = 'close'; closeClick = closeHover = null;
  const ins = () => T['M6_I_' + QS.q.type].replace('{n}', T['M6_N' + QS.q.c.length] || ''), head = () => hint(T.M6_QN.replace('{n}', QZ.run.i + 1), ins());
  const ready = () => (QS.q.type === 'one' ? QS.sel.length === 1 : QS.q.type === 'many' ? QS.sel.length === QS.q.c.length : QS.cards.every((c) => c.slot >= 0));
  const btn = () => actions([{ label: T.M6_CHECK, disabled: !ready(), onClick: check }]);
  const px = (e) => { setNdc(e); const n = new V3(0, 1, 0).transformDirection(DSK.matrixWorld), p = ray.ray.intersectPlane(new THREE.Plane().setFromNormalAndCoplanarPoint(n, deskW(0, TOP6 + 0.004, 0)), new V3()); if (!p) return [-1, -1]; DSK.worldToLocal(p); return [((p.x - SHX) / SHW + 0.5) * QW, ((p.z - SHZ) / SHH + 0.5) * QH]; };
  const cardAt = (p) => QS.cards.find((c) => { const [x, y] = cardPx(c); return Math.abs(p[0] - x) < QS.lay.cw / 2 && Math.abs(p[1] - y) < QS.lay.ch / 2; });
  const slotAt = (p) => { let b = -1, bd = 1e9; QS.lay.rows.forEach((r, i) => { const dx = Math.abs(p[0] - r.sx - QS.lay.cw / 2), dy = Math.abs(p[1] - r.sy - QS.lay.ch / 2); if (dx < QS.lay.cw * 0.62 && dy < QS.lay.ch * 0.85 && dy < bd) { bd = dy; b = i; } }); return b; };
  const setHover = (h) => { if (QS.hover !== h) { QS.hover = h; qRedraw(); } };
  const optAt = (p) => (QS.q.type === 'one' || QS.q.type === 'many' ? QS.lay.rows.findIndex((r) => inBox(p, [r.x, r.y, r.w, r.h])) : -1);
  const choose1 = (i) => { const at = QS.sel.indexOf(i), max = QS.q.type === 'one' ? 1 : QS.q.c.length; const off = (k) => { QS.sel.splice(QS.sel.indexOf(k), 1); QS.mk[k] = 0; };
    if (at >= 0) off(i); else { if (QS.sel.length >= max) { if (max > 1) { toast(T.M6_MAX.replace('{n}', T['M6_N' + max])); return; } off(QS.sel[0]); } QS.sel.push(i); const s = { k: 0 }, q = QS.q; gsap.to(s, { k: 1, duration: 0.38, ease: 'power1.inOut', onUpdate: () => { if (QS.q === q && QS.sel.includes(i)) { QS.mk[i] = s.k; qRedraw(); } } }); } qRedraw(); btn(); };
  const put = (c, s) => { const old = QS.cards.find((o) => o !== c && o.slot === s && s >= 0); if (old) { old.slot = c.slot; moveCard(old); } c.slot = s; moveCard(c); btn(); };
  const cv = renderer.domElement;
  listen5((e) => { if (QS.lock || QS.phase !== 'ask') return; const p = px(e), i = optAt(p); if (i >= 0) { choose1(i); return; } const c = cardAt(p); if (!c) return; const [x, y] = cardPx(c); QS.drag = { c, dx: x - p[0], dy: y - p[1], p0: p, far: false }; gsap.killTweensOf(c.g.position); gsap.to(c.g.position, { y: TOP6 + 0.034, duration: 0.18 }); gsap.to(c.sh.material, { opacity: 0.18, duration: 0.18 }); cv.style.cursor = 'grabbing'; },
    (e) => { if (!here()) return; const p = px(e), D = QS.drag; if (D) { if (Math.hypot(p[0] - D.p0[0], p[1] - D.p0[1]) > 14) D.far = true; const q = qPos(p[0] + D.dx, p[1] + D.dy); D.c.g.position.x = q.x; D.c.g.position.z = q.z; setHover(D.far ? slotAt([p[0] + D.dx, p[1] + D.dy]) : -1); return; } if (QS.lock || QS.phase !== 'ask') { cv.style.cursor = 'default'; return; } const i = optAt(p); if (QS.lay.home == null) setHover(i); cv.style.cursor = i >= 0 ? 'pointer' : cardAt(p) ? 'grab' : 'default'; },
    (e) => { const D = QS.drag; if (!D) return; QS.drag = null; setHover(-1); const p = px(e); cv.style.cursor = 'grab'; if (!D.far) { const free = QS.lay.rows.findIndex((_, i) => !QS.cards.some((c) => c.slot === i)); put(D.c, D.c.slot >= 0 ? -1 : free); return; } put(D.c, slotAt([p[0] + D.dx, p[1] + D.dy])); });
  async function check() {
    if (QS.lock || !ready()) return; QS.lock = true; actions([]); const q = QS.q, it = QS.it; let a, ok;
    if (QS.lay.home) { const want = (s) => (q.type === 'match' ? it.l[s] : s); a = q.o.map((_, w) => QS.cards.find((c) => want(c.slot) === w).i); ok = a.every((v, w) => v === w);
      for (const c of QS.cards) { c.st = want(c.slot) === c.i ? 'ok' : 'bad'; c.tex.userData.redraw(); }
      if (!ok) { await sleep(1100); if (!here()) return; await Promise.all(QS.cards.filter((c) => c.st === 'bad').map((c) => { c.slot = QS.lay.rows.findIndex((_, s) => want(s) === c.i); c.st = 'fix'; gsap.set(c.g.position, { y: TOP6 + 0.03 }); return moveCard(c, 0.6).then(() => c.tex.userData.redraw()); })); if (!here()) return; }
    } else { a = QS.sel.map((p) => it.o[p]); ok = a.length === q.c.length && a.every((v) => q.c.includes(v)); }
    QS.ok = ok; QS.phase = 'done'; QS.hover = -1; QZ.run.res[QZ.run.i] = { id: q.id, ok, a }; saveProgress(); const s = { k: 0 }, n = QZ.run.i; gsap.to(s, { k: 1, duration: 0.45, onUpdate: () => { if (QS.q === q) { QS.fx = s.k; qRedraw(); } } });
    if (ok) { const m = { k: 0 }; gsap.to(m, { k: 1, duration: 0.7, delay: 0.25, onUpdate: () => { PST.k[n] = m.k; miniDraw(); } }); gsap.fromTo(mini.scale, { x: 1, z: 1 }, { x: 1.05, z: 1.05, duration: 0.25, delay: 0.25, yoyo: true, repeat: 1 }); }
    QS.lock = false; actions([{ label: n < 11 ? T.M6_NEXT : T.M6_LAST, onClick: next }]);
  }
  async function next() {
    if (QS.lock) return; actions([]); hint(null);
    if (QZ.run.i < 11) { QZ.run.i++; saveProgress(); await sheetSwap(); if (!here()) return; head(); btn(); return; }
    finish();
  }
  async function finish() {
    QS.lock = true; S5.off?.(); const res = QZ.run.res, n = res.filter((r) => r.ok).length; QZ.att++; QZ.last = { n, pass: n >= NEED, res, fresh: true }; if (QZ.last.pass) QZ.passed = true; QZ.run = null; done.add('desk'); done.delete('printer'); saveProgress(); brfDraw(); wallSet([]);
    await toPoster(1.6); if (!here()) return; hint(T.M6_POST_H, T.M6_POST_S); PST.wall = res.map((r) => (r.ok ? 1 : 0));
    await Promise.all(res.map((r, i) => (r.ok ? tileIn(i, 0.13 * res.slice(0, i).filter((q) => q.ok).length) : null))); if (!here()) return; await sleep(500);
    actions([{ label: T.M6_TO_PRN, onClick: async () => { await leaveObject('desk'); clickObject('printer'); } }]);
  }
  head(); note(null);
  if (saved) { QS.phase = 'done'; QS.ok = saved.ok; QS.fx = 1; if (!QS.lay.home) { QS.sel = saved.a.map((v) => QS.it.o.indexOf(v)); QS.sel.forEach((p) => { QS.mk[p] = 1; }); } else QS.cards.forEach((c) => { c.slot = QS.lay.rows.findIndex((_, s) => (QS.q.type === 'match' ? QS.it.l[s] : s) === c.i); c.st = saved.ok ? 'ok' : 'fix'; c.g.position.copy(cardPos(c)); c.tex.userData.redraw(); }); qRedraw(); QS.lock = false; actions([{ label: QZ.run.i < 11 ? T.M6_NEXT : T.M6_LAST, onClick: next }]); return; }
  if (!QZ.told) { QZ.told = true; await narrate('M6_TEST_01'); if (!here()) return; }
  QS.lock = false; btn();
}

// ---------- Station 3: the large-format printer – result, review of the questions, certificate ----------
const PRN = new THREE.Group(); PRN.position.copy(lp(6.42, 1.72, 0)); LIVE6.add(PRN);
const PAPW = 1.2, PAPH = 0.90, CROP = 216, PRT = { k: 0, n: 0, st: 'idle', mode: null, sel: -1, hover: -1 };
const dispTex = glbTex(1230, 900, (g, w, h) => { g.fillStyle = '#191619'; g.fillRect(0, 0, w, h); g.textAlign = 'center'; if (PRT.st === 'idle') { drawS(g, w / 2, h / 2, 330, PINK); return; } const good = PRT.st === 'pass', bad = PRT.st === 'fail'; g.fillStyle = good ? '#59c98a' : bad ? '#ffb4d7' : PINK; g.font = `700 400px ${RH}`; g.fillText(PRT.n, w / 2, 440); g.fillStyle = '#fff'; g.font = `400 96px ${RH}`; g.fillText(T.M6_D_OF, w / 2, 600); g.font = `700 100px ${RH}`; g.fillStyle = good ? '#59c98a' : bad ? '#ffb4d7' : 'rgba(255,255,255,.55)'; g.fillText(good ? T.M6_D_PASS : bad ? T.M6_D_FAIL : T.M6_D_WAIT, w / 2, 770); });
N6.PRT_display.material = basicMap(dispTex); const dispDraw = () => dispTex.userData.redraw();
const prnGeo = new THREE.PlaneGeometry(PAPW, PAPH, 1, 64), prnSheet = new THREE.Mesh(prnGeo, pmat6({ side: THREE.DoubleSide, envMapIntensity: 1.12 })); prnSheet.material.color.multiply(new THREE.Color(1, 1.02, 1.05)); const prnG = new THREE.Group(); prnG.add(prnSheet); prnG.visible = false; PRN.add(prnG);
function feed(k) { // the paper comes out of the slot, bends over the lip and hangs down
  PRT.k = k; const p = prnGeo.attributes.position, Z0 = 0.30, R0 = 0.05; for (let i = 0; i < p.count; i++) { const t = Math.floor(i / 2) / 64, d = k * PAPH - (1 - t) * PAPH; let y = 0.955, z = Z0 + d; if (d < 0) z = Z0 + Math.max(d, -0.22); const a0 = 0.055, al = R0 * Math.PI / 2; if (d > a0) { const a = Math.min((d - a0) / R0, Math.PI / 2); z = Z0 + a0 + R0 * Math.sin(a); y = 0.955 - R0 * (1 - Math.cos(a)); const v = d - a0 - al; if (v > 0) { y -= v; z += 0.018 * Math.sin(v / PAPH * 2.6); } } p.setY(i, y); p.setZ(i, z); } p.needsUpdate = true; prnGeo.computeVertexNormals(); }
const printOut = (tex, dur = 2.6) => { prnSheet.material.map = tex; prnSheet.material.needsUpdate = true; feed(0); prnG.visible = true; const s = { k: 0 }; gsap.killTweensOf(PRT); return new Promise((res) => { PRT.tw = gsap.to(s, { k: 1, duration: dur, ease: 'steps(46)', onUpdate: () => feed(s.k), onComplete: res }); }); };
const dispView_6 = () => { const o = N6.PRT_display, q = o.getWorldQuaternion(new THREE.Quaternion()), n = new V3(0, 0, 1).applyQuaternion(q), u = new V3(0, 1, 0).applyQuaternion(q); return { target: boxOf(o).getCenter(new V3()), dir: n, up: u, dist: 24, fov: fovFor(0.27) }; };
const prnView = () => ({ target: b6(6.52, 1.75, 0.98), dir: new V3(-0.16, 0.62, 1), up: UP, dist: 24, fov: fovFor(1.75) });
const papView = () => ({ target: b6(6.42, 1.32, 0.515), dir: new V3(0, 0.03, 1), up: UP, dist: 24, fov: fovFor(1.02) });
const EVW = 2160, EVH = 1404, evTex = texN(EVW, EVH + CROP, (g, w, h) => drawEv(g, w, h)), EV_Y = 268, EV_H = 90;
const ansText = (q, a) => (q.type === 'match' ? a.map((v, w) => `${q.l[w]} → ${q.o[v]}`) : q.type === 'order' ? a.map((v, w) => `${w + 1}. ${q.o[v]}`) : a.map((v) => q.o[v]));
function drawEv(g, w, h) {
  paperFill(g, w, h, '#fefdfb'); g.translate(0, CROP - 30); h -= CROP; const last = QZ.last; if (!last) return;
  g.fillStyle = '#1d1d1b'; g.font = `700 72px ${RH}`; g.fillText(T.M6_EV_H, 90, 150); g.textAlign = 'right'; g.fillStyle = last.pass ? '#2e8b57' : PINK; g.fillText(`${last.n} ${T.M6_D_OF}`, w - 90, 150); g.textAlign = 'left'; g.fillStyle = '#e4dad3'; g.fillRect(90, 204, w - 180, 3);
  last.res.forEach((r, i) => { const q = qOf(r.id), y = EV_Y + i * EV_H, on = PRT.sel === i; if (on || PRT.hover === i) { g.fillStyle = on ? '#fdeaf4' : '#f6f1ec'; g.beginPath(); g.roundRect(70, y - 40, 860, EV_H - 8, 18); g.fill(); } (r.ok ? tickMark : crossMark)(g, 118, y + 1, 24); g.fillStyle = '#8b8180'; g.font = `600 34px ${RH}`; g.fillText(i + 1, 170, y + 13); g.fillStyle = '#1d1d1b'; g.font = `${on ? 700 : 400} 40px ${RH}`; g.fillText(q.t, 226, y + 14); });
  g.fillStyle = '#e4dad3'; g.fillRect(972, 240, 3, h - 320); const r = last.res[PRT.sel]; if (!r) return; const q = qOf(r.id), X = 1030, W = w - X - 90; let y = 282;
  g.fillStyle = '#8b8180'; g.font = `400 36px ${RH}`; g.fillText(roomName(q.room), X, y); y += 66; g.fillStyle = '#1d1d1b'; g.font = `700 46px ${RH}`; y = wrapN(g, q.q, W).reduce((v, l) => (g.fillText(l, X, v), v + 56), y); y += 22;
  const block = (head, col, ls) => { g.fillStyle = col; g.font = `700 36px ${RH}`; g.fillText(head, X, y); y += 48; g.fillStyle = '#1d1d1b'; g.font = `400 38px ${RH}`; for (const t of ls) { y = wrapN(g, t, W).reduce((v, l) => (g.fillText(l, X, v), v + 46), y); y += 6; } y += 24; };
  if (!r.ok) block(T.M6_EV_YOU, '#c0392b', ansText(q, r.a)); block(T.M6_EV_RIGHT, '#2e8b57', ansText(q, q.type === 'one' || q.type === 'many' ? q.c : q.o.map((_, i) => i)));
  if (y < h - 200) { g.fillStyle = '#6b6265'; g.font = `400 36px ${RH}`; wrapText(g, q.x, X, y + 4, W, 46); }
}
const certTex_6 = texN(EVW, EVH + CROP, (g, w, h) => drawCert(g, w, h, CROP));
function drawCert(g, w, h, crop = 0) {
  paperFill(g, w, h, '#fffefb'); h -= crop; if (crop) { [[1620, '#ffd7eb'], [1790, '#f24996'], [1930, PINK]].forEach(([x, c]) => { g.fillStyle = c; g.fillRect(x, 0, w - x, crop + 2); }); g.translate(0, crop); } const sw = (x, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h * 0.44); g.bezierCurveTo(x, h * 0.64, x + 90 - h * 0.12 * Math.tan(23 * Math.PI / 180), h * 0.74, x + 90, h * 0.86); g.lineTo(x + 90 + h * 0.14 * Math.tan(23 * Math.PI / 180), h); g.lineTo(w, h); g.lineTo(w, 0); g.closePath(); g.fill(); }; sw(1620, '#ffd7eb'); sw(1790, '#f24996'); sw(1930, PINK);
  logoOn(g, PINK, 130 + 210, 180, 420); g.fillStyle = '#1d1d1b'; g.font = `700 150px ${RH}`; g.fillText(T.M6_C_H, 124, 480); g.fillStyle = PINK; let fs = 108; do { g.font = `700 ${fs}px ${RH}`; fs -= 4; } while (g.measureText(QZ.name || ' ').width > 1400 && fs > 40); g.fillText(QZ.name || '', 128, 680); g.fillStyle = '#d9cdc5'; g.fillRect(130, 716, 1380, 4);
  g.fillStyle = '#1d1d1b'; g.font = `400 52px ${RH}`; g.fillText(T.M6_C_S, 130, 806); g.fillStyle = '#5f5f5e'; g.font = `400 42px ${RH}`; g.fillText(T.M6_C_R.replace('{n}', QZ.last ? QZ.last.n : 12), 130, 878); g.fillText(`${T.M6_C_D}: ${QZ.date || ''}`, 130, 990);
  g.fillStyle = '#fff4d6'; g.strokeStyle = '#e0a800'; g.lineWidth = 5; g.beginPath(); g.roundRect(130, 1150, 1330, 104, 18); g.fill(); g.stroke(); g.fillStyle = '#6b4e00'; g.font = `600 40px ${RH}`; g.fillText(T.M6_C_TBD, 170, 1216);
}
// a small PDF writer: one picture per page, A4 landscape or portrait
function pdfOf(canvases) {
  const enc = new TextEncoder(), parts = [], off = []; let len = 0; const add = (d) => { const b = typeof d === 'string' ? enc.encode(d) : d; parts.push(b); len += b.length; }, obj = (n, d) => { off[n] = len; add(`${n} 0 obj\n`); d(); add('\nendobj\n'); };
  add('%PDF-1.4\n'); obj(1, () => add('<</Type/Catalog/Pages 2 0 R>>')); obj(2, () => add(`<</Type/Pages/Count ${canvases.length}/Kids[${canvases.map((_, i) => `${3 + i * 3} 0 R`).join(' ')}]>>`));
  canvases.forEach((c, i) => { const land = c.width > c.height, W = land ? 842 : 595, H = land ? 595 : 842, k = Math.min(W / c.width, H / c.height), iw = c.width * k, ih = c.height * k, bin = Uint8Array.from(atob(c.toDataURL('image/jpeg', 0.94).split(',')[1]), (q) => q.charCodeAt(0)), cs = `q ${iw.toFixed(2)} 0 0 ${ih.toFixed(2)} ${((W - iw) / 2).toFixed(2)} ${((H - ih) / 2).toFixed(2)} cm /I Do Q`, n = 3 + i * 3;
    obj(n, () => add(`<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${W} ${H}]/Resources<</XObject<</I ${n + 1} 0 R>>>>/Contents ${n + 2} 0 R>>`)); obj(n + 1, () => { add(`<</Type/XObject/Subtype/Image/Width ${c.width}/Height ${c.height}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${bin.length}>>\nstream\n`); add(bin); add('\nendstream'); }); obj(n + 2, () => add(`<</Length ${cs.length}>>\nstream\n${cs}\nendstream`)); });
  const x = len, N = off.length; add(`xref\n0 ${N}\n0000000000 65535 f \n${off.slice(1).map((o) => String(o).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<</Size ${N}/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`); return new Blob(parts, { type: 'application/pdf' });
}
function download(blob, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 20000); }
const saveCert = () => { const c = document.createElement('canvas'); c.width = EVW; c.height = EVH; drawCert(c.getContext('2d'), EVW, EVH); download(pdfOf([c]), 'Satino_Certificate.pdf'); };
async function askName() { // the name for the certificate is typed on a small card next to the printer
  const c = el('div', 'namecard'), i = document.createElement('input'), b = el('button', 'btn', T.M6_NAME_GO); i.maxLength = 48; i.placeholder = T.M6_NAME_P; i.value = QZ.name || ''; i.setAttribute('aria-label', T.M6_NAME_H); c.append(el('h3', null, T.M6_NAME_H), i, b); closeUI.append(c); gsap.fromTo(c, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.45, ease: 'back.out(1.5)' }); const ok = () => { b.disabled = !i.value.trim(); }; ok(); i.focus();
  return new Promise((res) => { const go = () => { if (!i.value.trim()) return; QZ.name = i.value.trim(); QZ.date = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }); gsap.to(c, { opacity: 0, duration: 0.3, onComplete: () => { c.remove(); res(); } }); }; i.oninput = ok; for (const n of ['keydown', 'keyup']) i.addEventListener(n, (e) => { e.stopPropagation(); if (n === 'keydown' && e.key === 'Enter') go(); }); b.onclick = go; });
}
const evHit = () => { const q = ray.intersectObject(prnSheet, false)[0]; if (!q) return -1; const x = q.uv.x * EVW, y = (1 - q.uv.y) * (EVH + CROP) - CROP + 30, i = Math.floor((y - EV_Y + 44) / EV_H); return x > 60 && x < 950 && i >= 0 && i < 12 ? i : -1; };
function evOn() { PRT.mode = 'ev'; const w = QZ.last.res.findIndex((r) => !r.ok); PRT.sel = w < 0 ? 0 : w; evTex.userData.redraw(); prnSheet.material.map = evTex; closeHover = () => { if (PRT.mode !== 'ev') return false; const i = evHit(); if (i !== PRT.hover) { PRT.hover = i; evTex.userData.redraw(); } return i >= 0; }; closeClick = () => { if (PRT.mode !== 'ev') return; const i = evHit(); if (i >= 0) { PRT.sel = i; evTex.userData.redraw(); } }; }
async function prnEnter(fly, review = false) {
  PST.view = false; const here = () => station === 'printer', back = () => { stopNarration(); leaveObject('printer'); }; prnG.visible = false; PRT.mode = null;
  await fly; if (!here()) return; mode = 'close'; closeClick = closeHover = null;
  if (!QZ.last) { // review link only: nobody has taken the test yet
    const pick = await new Promise((res) => { hint(T.M6_DEMO); actions([{ label: T.M6_DEMO_F, ghost: true, onClick: () => res(8) }, { label: T.M6_DEMO_P, onClick: () => res(11) }]); }); actions([]); newRun(); const bad = new Set(mix([...Array(12).keys()]).slice(0, 12 - pick));
    const res = QZ.run.set.map((s, i) => { const q = qOf(s.id), ok = !bad.has(i), id = q.o.map((_, k) => k); if (ok) return { id: s.id, ok, a: q.type === 'one' || q.type === 'many' ? q.c : id }; const wr = id.filter((k) => !q.c.includes(k)); return { id: s.id, ok, a: q.type === 'one' ? [wr[0]] : q.type === 'many' ? [...q.c.slice(1), wr[0] ?? q.c[0]] : [id[1], id[0], ...id.slice(2)] }; });
    QZ.att++; QZ.last = { n: pick, pass: pick >= NEED, res, fresh: true }; QZ.passed = QZ.last.pass; QZ.run = null; PST.wall = res.map((r) => (r.ok ? 1 : 0)); wallSet(PST.wall);
  }
  const L = QZ.last;
  const passBtns = () => actions([{ label: PRT.mode === 'ev' ? T.M6_CERT : T.M6_REVIEW, ghost: true, onClick: () => { actions([]); if (PRT.mode === 'ev') { PRT.mode = 'cert'; closeClick = closeHover = null; hint(null); printOut(certTex_6, 1.6).then(() => here() && passBtns()); } else { evOn(); hint(`${L.n} ${T.M6_D_OF}`, T.M6_EV_HINT); printOut(evTex, 1.6).then(() => here() && passBtns()); } } }, { label: T.M6_DOWN, ghost: true, onClick: saveCert }, { label: T.UI_CONTINUE, onClick: back }]);
  if (!L.fresh) { PRT.n = L.n; PRT.st = L.pass ? 'pass' : 'fail'; dispDraw(); await flyTo(papView(), 1.2); if (!here()) return; if (L.pass && QZ.name) { certTex_6.userData.redraw(); PRT.mode = 'cert'; await printOut(certTex_6, 1.6); if (here()) passBtns(); } else { evOn(); await printOut(evTex, 1.6); if (!here()) return; hint(`${L.n} ${T.M6_D_OF}`, T.M6_EV_HINT); actions([{ label: T.UI_BACK, onClick: back }]); } return; }
  // the score counts up on the display
  PRT.st = 'count'; PRT.n = 0; dispDraw(); await flyTo(dispView_6(), 1.3); if (!here()) return; const s = { n: 0 }; await new Promise((res) => gsap.to(s, { n: L.n, duration: 0.17 * L.n + 0.3, ease: 'power1.out', onUpdate: () => { const v = Math.round(s.n); if (v !== PRT.n) { PRT.n = v; dispDraw(); } }, onComplete: res })); await sleep(450); PRT.st = L.pass ? 'pass' : 'fail'; dispDraw(); await sleep(1100); if (!here()) return;
  if (L.pass) {
    done.add('printer'); const talk = narrate('M6_PASS_01'); await toPoster(1.4); if (!here()) return; await sleep(300); const miss = [...Array(12).keys()].filter((i) => !TILES[i].visible); await Promise.all(miss.map((i, k) => tileIn(i, 0.35 * k))); PST.wall = Array(12).fill(1); await talk; if (!here()) return;
    PST.view = false; fadeMeshes(deskAll(), 1, 0.6); await flyTo(prnView(), 1.3); if (!here()) return; if (SHOW_REVIEW_NOTES) note('TO BE CONFIRMED BY THE DEPARTMENT: the certificate template (logo, text, signature).'); await askName(); if (!here()) return; note(null); certTex_6.userData.redraw(); PRT.mode = 'cert'; const out = printOut(certTex_6, 3.2); await sleep(700); flyTo(papView(), 1.6); await out; if (!here()) return;
    L.fresh = false; gsap.to(N6.DOR_leaf.rotation, { y: -1.35, duration: 1.8, ease: 'power2.inOut' }); ROOMS.studio.doorOpen = true; saveProgress(); await narrate('M6_PASS_02'); if (here()) passBtns(); return;
  }
  evOn(); const talk = narrate('M6_FAIL_01'), out = printOut(evTex, 3.2); await sleep(500); await Promise.all([flyTo(papView(), 1.6), out, talk]); if (!here()) return; hint(`${L.n} ${T.M6_D_OF}`, T.M6_EV_HINT);
  actions([{ label: T.UI_CONTINUE, onClick: async () => { actions([]); L.fresh = false; QZ.lock = QZ.att >= TRIES; noteNew(L.res.filter((r) => !r.ok).map((r) => r.id)); done.delete('desk'); done.delete('printer'); saveProgress(); await narrate(QZ.lock ? 'M6_FAIL_03' : 'M6_FAIL_02'); if (here()) actions([{ label: T.UI_BACK, onClick: back }]); } }]);
}

// ---------- the yellow note: it stays at the edge of the screen and leads back to the rooms ----------
const NT_EL = el('div', 'nz hidden'), NT_TAB = el('button', 'nztab hidden'), NT_MK = el('div', 'nzmk hidden'), NT_RG = el('div', 'nzrg hidden'); stage.insertBefore(NT_EL, $('hud')); stage.insertBefore(NT_TAB, $('hud')); stage.insertBefore(NT_RG, $('hud')); stage.insertBefore(NT_MK, $('hud'));
NT_TAB.textContent = T.M6_NT_H; NT_TAB.onclick = () => { NT.min = false; noteDraw(); };
NT_MK.innerHTML = `<div>${T.M6_NT_CLICK}</div><svg viewBox="0 0 58 66" fill="none" stroke="#e1007d" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"><path d="M30 5C27 22 31 38 29 57M10 39C17 45 24 52 29 59C34 51 41 45 48 40"/></svg>`; NT_RG.innerHTML = '<i></i><i></i><i></i>';
const NT_BOX = (ok) => `<svg class="c" viewBox="0 0 34 34" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M5 6.5C12 5 22 5.6 29 6c.8 7 .6 15-.3 22.5C21 29.5 12 29 5.500 28.500 4.600 21 4.500 13 5 6.500Z" stroke="#2b2628" stroke-width="2.6"/>${ok ? '<path d="M9 17c3 3 4.500 5 6 8C18 17 23 9 31 3" stroke="#2e8b57" stroke-width="4.5"/>' : ''}</svg>`;
function noteNew(ids) { QZ.note = { on: true, items: ids.map((id) => ({ id, ok: false })).sort((a, b) => a.id.localeCompare(b.id)) }; NT.min = false; NT.cur = null; noteDraw(); // it comes off the printed sheet and sticks to the left edge
  gsap.fromTo(NT_EL, { x: 900, y: 120, rotation: 9, opacity: 0, scale: 0.5 }, { x: 0, y: 0, rotation: -2.2, opacity: 1, scale: NT_EL.classList.contains('many') ? 0.8 : 0.86, duration: 1.1, ease: 'power3.out' }); }
function noteOff() { if (QZ.note) QZ.note.on = false; NT.cur = null; noteDraw(); }
function noteDraw() {
  const N = QZ.note; if (!N?.on) return; const n = N.items.filter((i) => i.ok).length, m = N.items.length, all = n === m; NT_EL.classList.toggle('many', m > 5); NT_EL.innerHTML = '';
  const min = el('button', 'min', '–'); min.onclick = () => { NT.min = true; }; NT_EL.append(min, el('h3', null, T.M6_NT_H), el('div', 's', T.M6_NT_N.replace('{n}', n).replace('{m}', m)));
  for (const it of N.items) { const q = qOf(it.id), r = el('button', 'r' + (it.ok ? ' ok' : '') + (NT.cur === it.id ? ' on' : '')); r.innerHTML = NT_BOX(it.ok) + '<b></b><span></span>'; r.querySelector('b').textContent = m > 5 ? T.M6_ROOM.replace('{n}', ROOM_NO[q.room]) : roomName(q.room); r.querySelector('span').textContent = q.t; r.onclick = () => noteGo(it.id); NT_EL.append(r); }
  const b = el('button', 'btn2 ' + (all ? 'go' : 'later'), T.M6_NT_GO); b.disabled = !!QZ.lock && !all; b.onclick = noteBack; NT_EL.append(b);
}
async function jumpRoom(k) { // straight into another room, without the walk through the house
  mode = 'busy'; updateRing(); keys.clear(); walk.path = []; walk.onArrive = null; hint(null); actions([]); stopNarration(); glowOn = false; R.lastPos = null;
  await fadeVeil(1, 0.35); enterRoom(k); R.unlocked = true; await fadeMeshes(ROOM_MESHES[k], 1, 0.01); setRoomLight(R.root || roomGltf.scene, 1); setLayers({ [k]: true }); jumpToView(R.view); placeChar(player, ...R.start); player.root.visible = true; playAnim(player, 'idle', 0); await sleep(120); await fadeVeil(0, 0.45); mode = 'room'; glowOn = true; updateRing(); R.introPlayed = true;
}
const noteFree = async () => { if (mode === 'close' && station === 'printer') { stopNarration(); await leaveObject('printer'); } return mode === 'room'; }; // the note already works while the printed sheet is still open
async function noteGo(id) { if (!(await noteFree())) return; const q = qOf(id); NT.cur = id; noteDraw(); if (R.key !== q.room) await jumpRoom(q.room); hint(T.M6_NT_H, T.M6_NT_GLOW); }
async function noteBack() { if (!(await noteFree())) return; if (QZ.lock) { QZ.lock = false; QZ.att = 0; } brfDraw(); NT.cur = null; if (R.key !== 'studio') await jumpRoom('studio'); noteOff(); done.add('briefing'); done.delete('desk'); done.delete('printer'); saveProgress(); await narrate('M6_RETRY_01'); }
ROOMS_BG.noteLeft = (k) => { const N = QZ.note; if (!N?.on || !R) return; let hit = false; for (const it of N.items) { const q = qOf(it.id); if (q.room === R.key && q.st === k && !it.ok) { it.ok = true; hit = true; } } if (hit) { const nx = N.items.find((i) => !i.ok && qOf(i.id).room === R.key); NT.cur = nx ? nx.id : null; noteDraw(); if (N.items.every((i) => i.ok)) setTimeout(() => mode === 'room' && hint(T.M6_NT_H, T.M6_NT_ALL), 1800); } };
ROOMS_BG.noteTarget = () => { if (!QZ.note?.on || !R || R.key === 'studio') return null; const it = QZ.note.items.find((i) => i.id === NT.cur && qOf(i.id).room === R.key) || QZ.note.items.find((i) => !i.ok && qOf(i.id).room === R.key); return it ? qOf(it.id) : null; };
ROOMS_BG.noteBlock = (k) => { if (k === 'desk' && QZ.lock) { toast(T.M6_NT_LOCK); return true; } return false; };
const slideAt = (i) => () => { const v = SLIDES[i].g.getWorldPosition(new V3()); v.z -= 0.09; return v; };
const NT_AT = { '1.3': () => [1330, 330], '2.1': () => [725, 700], '2.3': () => [1207, 700], '3.4': () => [986, 225], '3.5': () => [1018, 480], '4.1': () => [218, 470], '4.3': () => [960, 520], '4.5': () => [960, 520], '5.1': () => [727, 700], '5.3': slideAt(1), '5.4': slideAt(3), '5.5': slideAt(0) }; // the exact place inside a station, per question
ROOMS_BG.noteOpen = (k) => { if (k === 'vitrines') VT.placed = [true, true, true, true]; if (k === 'case') CS.placed = [...CASE_OK]; }; // looking things up shows the solved station
FRAME_HOOKS.push((dt) => {
  const on = !!QZ.note?.on && !!R && !!player && !stageMode && mode !== 'house' && mode !== 'start' && mode !== 'choose' && !houseUI.children.length, close = !!station, prn = station === 'printer', open = on && !NT.min && (!close || prn);
  NT_EL.classList.toggle('hidden', !open); NT_TAB.classList.toggle('hidden', !on || !NT.min || close);
  const want = !open ? 0 : close ? -80 : -215; NT.off += (want - NT.off) * (1 - Math.exp(-6 * dt)); if (Math.abs(NT.off) > 0.5) { camera.setViewOffset(1920, 1080, NT.off, 0, 1920, 1080); } else if (camera.view?.enabled) { NT.off = 0; camera.clearViewOffset(); }
  const q = on ? ROOMS_BG.noteTarget() : null; let p = null;
  if (q && mode === 'room') { const b = (NT.box ??= {})[q.room + q.st] ??= (() => { const x = new THREE.Box3(); for (const m of OBJ[q.st].glow) x.expandByObject(m); return x; })(); p = b.getCenter(new V3()); p.y = b.max.y - Math.min(0.12, (b.max.y - b.min.y) * 0.1); }
  else if (q && mode === 'close' && station === q.st && !NT.seen) p = NT_AT[q.id]?.() || null;
  if (mode === 'room') NT.seen = false; NT_MK.classList.toggle('hidden', !p); NT_RG.classList.toggle('hidden', !p); if (p) { const [x, y] = Array.isArray(p) ? p : toStage(p), yy = Math.max(y, 190); NT_MK.style.left = NT_RG.style.left = x + 'px'; NT_MK.style.top = yy - 22 + 'px'; NT_RG.style.top = yy + 'px'; }
});
renderer.domElement.addEventListener('pointerdown', () => { if (mode === 'close') NT.seen = true; });

// ---------- room 6 objects ----------
Object.assign(OBJ, {
  briefing: { spot: b6(1.35, 2.35, 0), yaw: -Math.PI / 2, meshes: [...studioMeshes(['BRF_']), ...Object.values(BRF_N).map((q) => q.m)], glow: studioMeshes(['BRF_frame', 'BRF_tray']), view: brfView, enter: brfEnter, review: (fly) => brfEnter(fly, true), hide: () => [...charMeshes(), ...studioMeshes(['DSK_', 'STL_', 'PRT_']), ...meshesOf([DSK, PRN])], out: () => { $('note').classList.remove('brf'); brfDraw(); } },
  desk: { spot: b6(4.02, 1.88, 0), yaw: Math.PI, meshes: [...studioMeshes(['DSK_', 'STL_']), qSheet], glow: studioMeshes(['DSK_top', 'DSK_core']), view: dskView, enter: deskEnter, review: (fly) => deskEnter(fly, true), hide: () => [...charMeshes(), ...studioMeshes(['DSK_l', 'STL_']), ...(PST.view ? deskAll() : [])], out: () => { S5.off?.(); renderer.domElement.style.cursor = 'default'; } },
  printer: { spot: b6(6.42, 0.98, 0), yaw: Math.PI, meshes: [...studioMeshes(['PRT_']), prnSheet], glow: studioMeshes(['PRT_body', 'PRT_cheek']), view: prnView, enter: prnEnter, review: (fly) => prnEnter(fly, true), hide: () => [...charMeshes(), ...(PST.view ? deskAll() : [])], out: () => { PRT.tw?.kill(); PRT.mode = null; } },
});
const ORDER6 = ['briefing', 'desk', 'printer'];
Object.assign(RESET5, { briefing: () => {}, desk: () => {}, printer: () => { if (QZ.last) QZ.last.fresh = !QZ.last.seen; } });
QS.q = null; qRedraw();
addGlowable(ORDER6); makeHalos(ORDER6);
ROOM_MESHES.studio = meshesOf([studioGltf.scene, doorLight6]);
LAYERS.studio = scene.children.filter((o) => !o.isLight && !['archive', 'lobby', 'customer', 'strategy', 'showroom', 'story'].some((k) => LAYERS[k].includes(o)) && ![catcher, key.target, bookSpot.target, CH.woman.root, CH.man.root, HOUSE].includes(o));
ROOMS.studio = { key: 'studio', n: 6, x: C6, y: Y6, nav: NAV_STUDIO, order: ORDER6, done: new Set(), doorOpen: false, endStarted: false, unlocked: false, introPlayed: false,
  view: fitRoomView(C6, 0.88, Y6), doors: studioMeshes(['DOR_']), doorLight: doorLight6, start: [C6 + 6.5, -4.4, -0.7], intro: 'M6_ROOM_01',
  allDone: () => { mode = 'room'; hint(T.UI_DOOR_OPEN); }, exit: () => toNextRoom(), root: studioGltf.scene };
ROOMS.story.exit = () => goToRoom('story', 'studio'); brfDraw();
SLOT_ROOM[6] = 'studio';
FRAME_HOOKS.push(() => stage.classList.toggle('sublow', !!R && (R.key === 'story' || R.key === 'studio') && mode === 'close'));
function restoreLook6() { PST.wall = QZ.passed ? Array(12).fill(1) : QZ.last ? QZ.last.res.map((r) => (r.ok ? 1 : 0)) : Array(12).fill(0); wallSet(PST.wall); brfDraw(); if (QZ.last) { PRT.n = QZ.last.n; PRT.st = QZ.last.pass ? 'pass' : 'fail'; dispDraw(); } noteDraw(); }
// door leaf: the free edge was hidden in the frame while the light was baked – it takes the light of the leaf's face
edgeLight(N6.DOR_leaf);

// ======================================================================
// Module 7 · Brand Terrace (concept Module 6: look back, transfer, completion): the roof terrace on the lobby wing, house slot 7
// Two lights are baked with one layout: dusk (on arrival) and night (once the big sign is on); the shader blends them.
// ======================================================================
await breathe();
const C7 = SLOTS[7][0], Y7 = SLOTS[7][1];
const b7 = (x, y, z) => new V3(C7 + x, Y7 + z, -y);
Object.assign(SURF, {
  M_deck: { alb: 'oak', tint: true, nrm: ['oak', 0.7], r: 0.85, env: 0.35 }, M_teak: { alb: 'oak', tint: true, nrm: ['oak', 0.5], r: 0.7, env: 0.4 }, M_outdoor_cloth: { alb: 'fabric', tint: true, nrm: ['fabric', 0.7], r: 0.95, env: 0.1 }, M_cloth_pink: { alb: 'fabric', tint: true, nrm: ['fabric', 0.7], r: 0.92, env: 0.12 },
  M_deck_b: { alb: 'oak', tint: true, nrm: ['oak', 0.7], r: 0.85, env: 0.35 }, M_deck_c: { alb: 'oak', tint: true, nrm: ['oak', 0.7], r: 0.85, env: 0.35 },
  M_rug_terrace: { alb: 'wool', tint: true, nrm: ['wool', 0.9], r: 1, env: 0 }, M_rug_terrace_b: { alb: 'wool', tint: true, nrm: ['wool', 0.9], r: 1, env: 0 }, M_parasol: { alb: 'fabric', tint: true, nrm: ['fabric', 0.5], r: 0.9, env: 0.12 }, M_letter_side: { r: 0.45, env: 0.6 }, M_soil: { r: 1, env: 0 }, M_grass: { r: 0.8, env: 0.15 }, M_mbx_pink: { r: 0.35, env: 0.8 }, M_fascia: { alb: 'concrete', tint: true, nrm: ['concrete', 0.4], r: 0.9, env: 0.15 }, M_lantern: { r: 0.4, env: 0.8 },
});
const [terrGltf, terrDusk, terrNight, SKY1, SKY2] = await Promise.all([loadModel('models/terrace.glb'), texLoader.loadAsync('models/terrace_dusk.webp'), texLoader.loadAsync('models/terrace_night.webp'), loadImg('textures/sky_dusk.webp'), loadImg('textures/sky_night.webp')]);
for (const t of [terrDusk, terrNight]) { t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.channel = 1; }
const ENV_BOX_7 = { min: new V3(C7, Y7, -6), max: new V3(C7 + 8, Y7 + 3.4, 0), pos: new V3(C7 + 4, Y7 + 1.4, -3) };
const N7 = {}, bakedMats7 = [], NIGHT = { mix: { value: 0 }, lm: { value: terrNight }, words: [0, 0, 0, 0], bulbs: [], house: 0, sky: 0, final: false };
function duskNight(mt) { const base = mt.onBeforeCompile, key = mt.customProgramCacheKey; mt.onBeforeCompile = (sh, r) => { base(sh, r); sh.uniforms.uLm2 = NIGHT.lm; sh.uniforms.uMix7 = NIGHT.mix; const a = 'texture2D( lightMap, vLightMapUv ).rgb'; if (!sh.fragmentShader.includes(a)) console.warn('terrace light: shader text not found'); sh.fragmentShader = 'uniform sampler2D uLm2;\nuniform float uMix7;\n' + sh.fragmentShader.replace(a, `mix( ${a}, texture2D( uLm2, vLightMapUv ).rgb, uMix7 )`); }; mt.customProgramCacheKey = () => 'two-lights' + key(); return mt; }
terrGltf.scene.position.set(C7, Y7, 0);
const glass7 = new THREE.MeshStandardMaterial({ color: '#cfdcf2', roughness: 0.06, metalness: 0, transparent: true, opacity: 0.16, depthWrite: false });
const LETTER = [];
terrGltf.scene.traverse((o) => {
  N7[o.name] = o; if (!o.isMesh) return; const n = o.name;
  if (n.startsWith('GLS_')) { o.material = glass7; o.renderOrder = 2; return; }
  if (n.startsWith('LTR_')) { o.material = new THREE.MeshBasicMaterial({ color: '#d9b9c9', toneMapped: false }); LETTER[+n.slice(4)] = o; return; }
  if (!o.geometry.attributes.uv1) return;
  const nm = o.material.name.startsWith('M_satino_pink') && n.startsWith('MBX') ? 'M_mbx_pink' : o.material.name.replace(/[._]\d+$/, ''); o.material = duskNight(bakedMat({ name: nm, color: o.material.color, roughness: o.material.roughness, metalness: o.material.metalness }, terrDusk, null, false, ENV_BOX_7)); if (/grass|PAR_cloth/.test(n)) o.material.side = THREE.DoubleSide; bakedMats7.push(o.material);
});
scene.add(terrGltf.scene); terrGltf.scene.updateMatrixWorld(true);
await breathe();
for (const n in N7) if (n.startsWith('TER_board')) { const u = N7[n].geometry.attributes.uv1, q = N7[n].geometry.attributes.normal; for (let i = 0; i < u.count; i++) if (Math.abs(q.getY(i)) < 0.62) u.setXY(i, 0.28491, 0.79272); u.needsUpdate = true; } // the sides of the boards take a dark spot of the light map, so the gaps read as gaps
const roomEnv7 = captureRoom(terrGltf.scene, [], ENV_BOX_7, [0.40, 0.29, 0.34], [0.30, 0.25, 0.36]);
for (const mt of [...bakedMats7, glass7]) { mt.envMap = roomEnv7; mt.envMapIntensity = mt.userData.env ?? 0.9; mt.needsUpdate = true; }
const terrMeshes = (p) => objMeshesIn(terrGltf.scene, p);
const LIVE7 = new THREE.Group(); LIVE7.name = 'LIVE7'; terrGltf.scene.add(LIVE7);
const TONED = []; // live things take the colour of the evening: warm mauve at dusk, dark at night
const DUSK_C = new THREE.Color(0.86, 0.70, 0.76), NIGHT_C = new THREE.Color(0.40, 0.31, 0.36), PRINT_D = new THREE.Color(0.985, 0.945, 0.935), PRINT_N = new THREE.Color(0.90, 0.845, 0.84), _c7 = new THREE.Color();
const lmat7 = (o = {}) => { const m = new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0, envMap: env, envMapIntensity: 0.62, ...o }); TONED.push({ m, c: m.color.clone() }); return m; };
{ const p = await aiModel('models/plant_ai.glb'), g = new THREE.Group(); p.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(p), c = b.getCenter(new V3()), s = new THREE.Group(); s.scale.setScalar(1.30 / (b.max.y - b.min.y)); p.position.sub(new V3(c.x, b.min.y, c.z)); s.add(p); g.add(s); g.position.copy(lp(0.62, 3.95, 0)); g.rotation.y = 1.1; LIVE7.add(g);
  g.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.material = o.material.clone(); o.material.envMap = env; o.material.envMapIntensity = 0.36; TONED.push({ m: o.material, c: o.material.color.clone() }); } }); }
const pap7 = (map, col = '#ffffff') => { const m = new THREE.MeshBasicMaterial({ map, color: col, toneMapped: false }); TONED.push({ m, c: m.color.clone(), print: true }); return m; }; // paper stays easy to read: printed colours, only slightly warmer at dusk and dimmer at night
// ---------- the sky: the same view over the city at dusk and at night ----------
const skyTex = (() => { const c = document.createElement('canvas'); c.width = 1920; c.height = 1080; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; return t; })(), BG0 = scene.background;
let skyAt = '';
function skyDraw() { const k = NIGHT.sky, m = NIGHT.mix.value, s = k.toFixed(3) + m.toFixed(3); if (s === skyAt) return; skyAt = s; const g = skyTex.image.getContext('2d'); g.globalAlpha = 1; g.fillStyle = '#f1eeea'; g.fillRect(0, 0, 1920, 1080); g.globalAlpha = k; if (SKY1) g.drawImage(SKY1, 0, 0, 1920, 1080); if (m > 0 && SKY2) { g.globalAlpha = k * m; g.drawImage(SKY2, 0, 0, 1920, 1080); } g.globalAlpha = 1; skyTex.needsUpdate = true; }
// ---------- string lights, lantern flames, the glow of the sign ----------
const dot7 = canvasTex(256, 256, (g) => { const q = g.createRadialGradient(128, 128, 0, 128, 128, 128); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(0.18, 'rgba(255,255,255,0.55)'); q.addColorStop(0.5, 'rgba(255,255,255,0.13)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.clearRect(0, 0, 256, 256); g.fillStyle = q; g.fillRect(0, 0, 256, 256); }, true);
const glow7 = (col, size, op = 0) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot7, color: col, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); s.scale.setScalar(size); s.raycast = () => {}; s.renderOrder = 4; return s; };
{ const cab = new THREE.MeshBasicMaterial({ color: '#17151a' }), soc = new THREE.CylinderGeometry(0.013, 0.015, 0.032, 16), bul = new THREE.SphereGeometry(0.031, 24, 18);
  for (const [p, q, sag, n] of [[[0.10, 0.14, 2.93], [0.10, 5.90, 2.93], 0.42, 12], [[0.10, 5.90, 2.93], [1.45, 5.80, 3.36], 0.14, 4], [[4.65, 5.80, 3.36], [7.96, 5.92, 2.93], 0.34, 8]]) {
    const at = (t) => lp(p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t - 4 * sag * t * (1 - t)); LIVE7.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([...Array(25).keys()].map((i) => at(i / 24))), 72, 0.0055, 8), cab));
    for (let i = 0; i < n; i++) { const v = at((i + 0.5) / n), s = new THREE.Mesh(soc, cab), b = new THREE.Mesh(bul, new THREE.MeshBasicMaterial({ color: '#8d7568', toneMapped: false })); s.position.copy(v); s.position.y -= 0.018; b.position.copy(v); b.position.y -= 0.058; b.scale.y = 1.18; const gl = glow7('#ffb765', 0.46); gl.position.copy(b.position); LIVE7.add(s, b, gl); NIGHT.bulbs.push({ b, gl, k: 0 }); } } }
const FLAMES = [[4.42, 0.86, 0.34], [4.70, 1.10, 0.25]].map(([x, y, h], i) => { const f = new THREE.Mesh(new THREE.SphereGeometry(0.010, 16, 12), new THREE.MeshBasicMaterial({ color: '#ffd58c', toneMapped: false })), z = 0.018 + h * 0.42 + 0.018, gl = glow7('#ff9a3c', 0.62, 0.5); f.scale.set(0.8, 1.9, 0.8); f.position.copy(lp(x, y, z)); gl.position.copy(f.position); LIVE7.add(f, gl); return { f, gl, i }; });
const SIGN_GLOW = LETTER.map((o, i) => { // a soft halo in the shape of the word
  const b = boxOf(o), w = b.max.x - b.min.x, h = b.max.y - b.min.y, pad = 0.42, W = w + pad * 2, H = h + pad * 2, pos = o.geometry.attributes.position, ix = o.geometry.index, t = canvasTex(Math.round(W * 220), Math.round(H * 220), (g, cw, ch) => {
    g.clearRect(0, 0, cw, ch); const X = (v) => (v - b.min.x + pad) / W * cw, YY = (v) => (b.max.y + pad - v) / H * ch, v = new V3(); g.fillStyle = '#fff'; g.beginPath(); for (let k = 0; k < ix.count; k += 3) { for (let q = 0; q < 3; q++) { v.fromBufferAttribute(pos, ix.getX(k + q)).applyMatrix4(o.matrixWorld); q ? g.lineTo(X(v.x), YY(v.y)) : g.moveTo(X(v.x), YY(v.y)); } g.closePath(); } g.fill();
    const c = document.createElement('canvas'); c.width = cw; c.height = ch; c.getContext('2d').drawImage(g.canvas, 0, 0); g.clearRect(0, 0, cw, ch); for (const [r, a] of [[46, 0.95], [22, 0.75], [9, 0.55]]) { g.filter = `blur(${r}px)`; g.globalAlpha = a; g.drawImage(c, 0, 0); } g.filter = 'none'; }, true);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshBasicMaterial({ map: t, color: '#ff1f8f', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); m.position.set((b.min.x + b.max.x) / 2 - C7, (b.min.y + b.max.y) / 2 - Y7, b.max.z + 0.012); m.renderOrder = 4; m.raycast = () => {}; LIVE7.add(m); return m; });
const L_OFF = new THREE.Color('#c9a5b7'), L_OFFN = new THREE.Color('#4c3445'), L_ON = new THREE.Color('#ffe4f1'), B_OFF = new THREE.Color('#8d7568'), B_OFFN = new THREE.Color('#3d3230'), B_ON = new THREE.Color('#ffe9c4');
let tone7At = -1, char7 = null;
FRAME_HOOKS.push((dt) => {
  const here = !!R && R.key === 'terrace', want = NIGHT.final || (here && mode !== 'house' && !houseUI.children.length) ? 1 : 0;
  if (NIGHT.sky !== want) { NIGHT.sky = want > NIGHT.sky ? Math.min(1, NIGHT.sky + dt / 1.5) : Math.max(0, NIGHT.sky - dt / 0.8); }
  if (NIGHT.sky > 0) { skyDraw(); if (scene.background !== skyTex) scene.background = skyTex; } else if (scene.background === skyTex) scene.background = BG0;
  stage.classList.toggle('sky', NIGHT.sky > 0.5);
  if (player && char7 !== (here ? player : null)) { charMeshes().forEach((o) => { const m = o.material; if (!m.color) return; m.userData.c7 ??= m.color.clone(); m.userData.e7 ??= m.envMapIntensity; if (!here) { m.color.copy(m.userData.c7); m.envMapIntensity = m.userData.e7; } }); char7 = here ? player : null; tone7At = -1; }
  if (!terrGltf.scene.visible) return;
  const x = NIGHT.mix.value, t = performance.now() / 1000;
  if (x !== tone7At) { tone7At = x; for (const q of TONED) { q.m.color.copy(q.c).multiply(_c7.copy(q.print ? PRINT_D : DUSK_C).lerp(q.print ? PRINT_N : NIGHT_C, x)); } if (char7) charMeshes().forEach((o) => { const m = o.material; if (m.userData.c7) m.color.copy(m.userData.c7).multiply(_c7.set(0.92, 0.78, 0.82).lerp(new THREE.Color(0.50, 0.38, 0.42), x)); }); for (const m of bakedMats7) m.envMapIntensity = (m.userData.env ?? 0.5) * (1 - 0.68 * x); glass7.envMapIntensity = 0.9 - 0.6 * x; }
  LETTER.forEach((o, i) => { const k = NIGHT.words[i]; o.material.color.copy(L_OFF).lerp(L_OFFN, x).lerp(L_ON, k); SIGN_GLOW[i].material.opacity = 0.85 * k; });
  for (const q of NIGHT.bulbs) { q.b.material.color.copy(B_OFF).lerp(B_OFFN, x).lerp(B_ON, q.k); q.gl.material.opacity = 0.62 * q.k; }
  for (const q of FLAMES) { const f = 0.86 + 0.09 * Math.sin(t * 7.3 + q.i * 2) + 0.05 * Math.sin(t * 17.1 + q.i); q.f.scale.y = 1.9 * f; q.gl.material.opacity = (0.34 + 0.22 * x) * f; }
});
// the evening turns into night; the string lights warm up one after the other
function toNight(dur = 4.2) { gsap.killTweensOf(NIGHT.mix); const p = new Promise((res) => gsap.to(NIGHT.mix, { value: 1, duration: dur, ease: 'sine.inOut', onComplete: res })); NIGHT.bulbs.forEach((q, i) => { gsap.killTweensOf(q); gsap.to(q, { k: 1, duration: 0.9, delay: dur * 0.45 + i * 0.085, ease: 'power2.in' }); }); return p; }
function wordOn(i) { const s = { k: 0 }; if (NIGHT.words[i] === 1) return; const set = (k) => { NIGHT.words[i] = k; }; gsap.timeline({ onUpdate: () => set(s.k) }).to(s, { k: 0.75, duration: 0.05 }).to(s, { k: 0.08, duration: 0.07 }).to(s, { k: 0.55, duration: 0.05, delay: 0.09 }).to(s, { k: 0.2, duration: 0.06 }).to(s, { k: 1, duration: 0.55, ease: 'power2.out', delay: 0.05 }); }
function night7(on) { gsap.killTweensOf(NIGHT.mix); NIGHT.bulbs.forEach((q) => { gsap.killTweensOf(q); q.k = on ? 1 : 0; }); NIGHT.mix.value = on ? 1 : 0; NIGHT.words = [0, 0, 0, 0].map(() => (on ? 1 : 0)); }

// ---------- Station 1: the postcard from the lobby ----------
const CW7 = 1760, CH7 = 1200, CARDW = 0.44, CARDH = 0.30, PCD = { stamp: 0, turned: false, out: false };
const cardAns = () => (CARD.sel.length ? CARD.sel : REVIEW_MODE ? ['M0_CARD_O1', 'M0_CARD_O2'] : []);
const pcTexA = texN(CW7, CH7, (g, w, h) => {
  paperFill(g, w, h, '#fffdf8'); g.fillStyle = '#fde3ef'; g.fillRect(0, 0, 520, h); logoOn(g, PINK, 260, 250, 380); g.strokeStyle = '#e9b9cf'; g.lineWidth = 5; g.setLineDash([16, 14]); g.beginPath(); g.moveTo(520, 0); g.lineTo(520, h); g.stroke(); g.setLineDash([]);
  g.fillStyle = PINK; g.font = '600 78px Caveat'; g.save(); g.translate(72, 960); g.rotate(-0.09); g.fillText('From the lobby', 0, 0); g.restore(); const A = cardAns(); let y = 130; g.fillStyle = '#1d1d1b'; g.font = `700 58px ${RH}`; g.fillText(T.M7_C_Q, 590, y); y += 40;
  for (const id of A) { g.fillStyle = '#e9dfd8'; g.fillRect(590, y, w - 670, 3); y += 78; tickMark(g, 618, y - 16, 26); g.fillStyle = '#1d1d1b'; g.font = `600 48px ${RH}`; y = wrapN(g, T[id], w - 760).reduce((v, l) => (g.fillText(l, 672, v), v + 58), y); y += 22; g.fillStyle = PINK; g.font = `700 36px ${RH}`; g.fillText(T.M7_C_NOW, 672, y); y += 52; g.fillStyle = '#4a4a48'; g.font = `400 42px ${RH}`; y = wrapN(g, T['M7_C_N' + id.slice(-1)], w - 760).reduce((v, l) => (g.fillText(l, 672, v), v + 52), y); y += 14; }
});
const LINE0 = 430, LINEH = 118;
const pcTexB = texN(CW7, CH7, (g, w, h) => {
  paperFill(g, w, h, '#fffdf8'); g.fillStyle = PINK; g.fillRect(0, 0, w, 20); g.fillStyle = '#1d1d1b'; g.font = `700 60px ${RH}`; g.fillText(T.M7_B_Q, 110, 150);
  g.strokeStyle = '#d9cdc5'; g.lineWidth = 4; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(110, LINE0 + i * LINEH); g.lineTo(w - 110, LINE0 + i * LINEH); g.stroke(); }
  g.strokeStyle = '#e7b6cd'; g.setLineDash([14, 12]); g.strokeRect(1390, 84, 250, 268); g.setLineDash([]); g.fillStyle = '#8b8180'; g.font = `400 36px ${RH}`; g.fillText(T.M7_B_S, 110, 214);
  if (QZ.pledge) { g.fillStyle = '#2b2f7a'; g.font = '600 96px Caveat'; wrapN(g, QZ.pledge, w - 230).slice(0, 5).forEach((l, i) => g.fillText(l, 116, LINE0 - 16 + i * LINEH)); }
  if (PCD.stamp > 0) { const k = PCD.stamp; g.save(); g.translate(1515, 222); g.rotate(-0.16); g.scale(2 - k, 2 - k); g.globalAlpha = Math.min(1, k * 1.4) * 0.94; g.fillStyle = PINK; g.fillRect(-112, -122, 224, 244); drawS(g, 0, -20, 124, '#ffffff'); g.fillStyle = '#fff'; g.font = `700 30px ${RH}`; g.textAlign = 'center'; g.fillText('SATINO', 0, 92); g.strokeStyle = '#fffdf8'; g.lineWidth = 9; g.setLineDash([2, 16]); g.lineCap = 'round'; g.strokeRect(-112, -122, 224, 244); g.restore(); }
});
const PCG = new THREE.Group(), PCI = new THREE.Group(); { const body = new THREE.Mesh(new RoundedBoxGeometry(CARDW, CARDH, 0.0022, 2, 0.001), pap7(null, '#efe9e2')), f = new THREE.Mesh(new THREE.PlaneGeometry(CARDW, CARDH), pap7(pcTexA)), k = new THREE.Mesh(new THREE.PlaneGeometry(CARDW, CARDH), pap7(pcTexB)); f.position.z = 0.0013; k.position.z = -0.0013; k.rotation.y = Math.PI; PCI.add(body, f, k); PCG.add(PCI); PCG.visible = false; LIVE7.add(PCG); }
const V_DIR = new V3(0.10, 0.34, 1).normalize(), CARDP = lp(2.42, 1.10, 1.46), PULT_P = lp(2.945, 1.475, 1.0095);
const faceQ = (d) => new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(d, new V3(), UP)), lieQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0.10 + 0.06, 'XYZ')), lieBackQ = lieQ.clone().multiply(new THREE.Quaternion().setFromAxisAngle(new V3(0, 1, 0), Math.PI));
const postView = () => ({ target: b7(2.42, 1.62, 1.02), dir: new V3(0.16, 0.42, 1).normalize(), up: UP, dist: 24, fov: fovFor(1.62) });
const cardView = () => ({ target: b7(2.42, 1.10, 1.445), dir: V_DIR.clone(), up: UP, dist: 24, fov: fovFor(0.45) });
function moveCard7(p, q, dur, ease = 'power2.inOut') { const p0 = PCG.position.clone(), q0 = PCG.quaternion.clone(), s = { t: 0 }; PCD.tw?.kill(); return new Promise((res) => { PCD.tw = gsap.to(s, { t: 1, duration: dur, ease, onUpdate: () => { PCG.position.lerpVectors(p0, p, s.t); PCG.position.y += 0.08 * Math.sin(Math.PI * s.t); PCG.quaternion.slerpQuaternions(q0, q, s.t); }, onComplete: res }); }); }
function cardTurn(back, dur = 0.9) { PCD.turned = back; gsap.killTweensOf(PCI.rotation); return new Promise((res) => gsap.to(PCI.rotation, { y: back ? Math.PI : 0, duration: dur, ease: 'power2.inOut', onComplete: res })); }
function cardOnDesk() { PCG.visible = true; PCI.rotation.y = 0; PCG.position.copy(PULT_P); PCG.quaternion.copy(lieBackQ); }
async function postEnter(fly, review = false) {
  const here = () => station === 'postbox', back = () => { stopNarration(); leaveObject('postbox'); }, flap = N7.MBX_flap; pcTexA.userData.redraw(); PCD.stamp = review ? 1 : 0; pcTexB.userData.redraw();
  await fly; if (!here()) return; mode = 'close'; closeClick = closeHover = null; hint(T.M7_BOX_H, T.M7_BOX_S);
  if (review) { cardOnDesk(); moveCard7(CARDP, faceQ(V_DIR), 1.1); PCI.rotation.y = 0; await flyTo(cardView(), 1.3); if (!here()) return; const b = () => actions([{ label: T.UI_BACK, ghost: true, onClick: back }, { label: T.M7_TURN, onClick: async () => { actions([]); await cardTurn(!PCD.turned); if (here()) b(); } }]); PCD.turned = false; b(); return; }
  // the flap opens, the card slides out and comes up to the visitor
  const sl = terrGltf.scene.worldToLocal(boxOf(N7.MBX_slot).getCenter(new V3())), yaw = 0.22, out = new V3(Math.sin(yaw), 0, Math.cos(yaw)), flatQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2 + 0.12, 0, yaw)); flatQ.setFromEuler(new THREE.Euler(-1.45, yaw, 0, 'YXZ'));
  gsap.to(flap.rotation, { x: -0.95, duration: 0.45, ease: 'back.out(1.6)' }); await sleep(420); if (!here()) return;
  PCI.rotation.y = 0; PCD.turned = false; PCG.scale.setScalar(0.55); PCG.quaternion.copy(flatQ); PCG.position.copy(sl).addScaledVector(out, -0.07); PCG.visible = true; const p1 = sl.clone().addScaledVector(out, 0.13);
  await new Promise((res) => gsap.to(PCG.position, { x: p1.x, y: p1.y - 0.004, z: p1.z, duration: 0.7, ease: 'power2.out', onComplete: res })); if (!here()) return; gsap.to(PCG.scale, { x: 1, y: 1, z: 1, duration: 1.2, ease: 'power2.inOut' }); moveCard7(CARDP, faceQ(V_DIR), 1.35); gsap.to(flap.rotation, { x: 0, duration: 0.5, delay: 0.5, ease: 'bounce.out' }); await flyTo(cardView(), 1.6); if (!here()) return;
  await narrate('M7_CARD_01'); if (!here()) return;
  actions([{ label: T.M7_TURN, onClick: async () => {
    actions([]); await cardTurn(true); if (!here()) return; hint(T.M7_B_Q.replace(/:$/, '')); const ta = document.createElement('textarea'); ta.className = 'pledge'; ta.maxLength = 150; ta.placeholder = T.M7_B_PH; ta.value = QZ.pledge || ''; ta.setAttribute('aria-label', T.M7_B_Q); const w = QZ.pledge; QZ.pledge = ''; pcTexB.userData.redraw();
    const at = (px, py) => toStage(PCI.localToWorld(new V3(-(px / CW7 - 0.5) * CARDW, (0.5 - py / CH7) * CARDH, -0.0014))), [x0, y0] = at(110, LINE0 - 100), [x1] = at(CW7 - 110, 0), [, y1] = at(0, LINE0 + 4 * LINEH + 18), k = (x1 - x0) / (CW7 - 220);
    Object.assign(ta.style, { left: x0 + 'px', top: y0 + 'px', width: x1 - x0 + 'px', height: y1 - y0 + 'px', fontSize: 96 * k + 'px', lineHeight: LINEH * k + 'px' }); for (const n of ['keydown', 'keyup']) ta.addEventListener(n, (e) => e.stopPropagation()); closeUI.append(ta); ta.focus();
    const fit7 = () => { while (ta.scrollHeight > ta.clientHeight + 4 && ta.value) ta.value = ta.value.slice(0, -1); }; ta.oninput = fit7; ta.value = w || ''; narrate('M7_CARD_02');
    actions([{ label: T.M7_DONE, onClick: async () => {
      actions([]); stopNarration(); hint(null); QZ.pledge = ta.value.replace(/\s+/g, ' ').trim(); ta.remove(); pcTexB.userData.redraw(); saveProgress(); await sleep(250); if (!here()) return;
      const s = { k: 0 }; await new Promise((res) => gsap.to(s, { k: 1, duration: 0.34, ease: 'power3.in', onUpdate: () => { PCD.stamp = s.k; pcTexB.userData.redraw(); }, onComplete: res })); gsap.fromTo(PCI.position, { z: 0 }, { z: -0.012, duration: 0.09, yoyo: true, repeat: 1 }); if (!here()) return;
      await narrate('M7_CARD_03'); if (!here()) return; const mv = moveCard7(PULT_P, lieBackQ.clone().multiply(new THREE.Quaternion()), 1.3); PCI.rotation.y = Math.PI; gsap.to(PCI.rotation, { y: 0, duration: 1.2, ease: 'power2.inOut' }); await Promise.all([mv, flyTo(postView(), 1.4)]); if (!here()) return; cardOnDesk(); done.add('postbox'); await sleep(300); if (here()) back();
    } }]);
  } }]);
}

// ---------- Station 2: the big sign, then the table with everything to take away ----------
const sumCanvas = document.createElement('canvas'); sumCanvas.width = 1654; sumCanvas.height = 2339;
function drawSum() { // personal summary: the essentials of every room, the test result, the own sentence
  const g = sumCanvas.getContext('2d'), w = 1654, h = 2339; paperFill(g, w, h, '#ffffff'); g.fillStyle = PINK; g.fillRect(0, 0, w, 300); const sw = (x, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 120); g.bezierCurveTo(x, 190, x + 12, 215, x + 34, 262); g.lineTo(x + 34 + 38 * Math.tan(23 * Math.PI / 180), 300); g.lineTo(w, 300); g.lineTo(w, 0); g.fill(); }; sw(1230, '#f24996'); sw(1400, '#fa82b9'); logoOn(g, '#ffffff', 120 + 190, 150, 380);
  g.fillStyle = '#1d1d1b'; g.font = `700 84px ${RH}`; g.fillText(T.M7_S_H, 120, 440); g.fillStyle = '#5f5f5e'; g.font = `400 38px ${RH}`; g.fillText([QZ.name, QZ.date].filter(Boolean).join(' · '), 120, 500); let y = 590;
  const L = { 1: T.M7_S_1, 2: T.M7_S_2, 3: T.M7_S_3, 4: [1, 2, 3].map((k) => T['M4_END_L' + k]), 5: [1, 2, 3].map((k) => T['M5_END_L' + k]) };
  for (const n of [1, 2, 3, 4, 5]) { g.fillStyle = PINK; g.beginPath(); g.arc(146, y - 12, 27, 0, 7); g.fill(); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = `700 32px ${RH}`; g.fillText(n, 146, y - 1); g.textAlign = 'left'; g.fillStyle = '#1d1d1b'; g.font = `700 42px ${RH}`; g.fillText(PLAN[n].name, 200, y + 2); y += 54; g.font = `400 34px ${RH}`; for (const t of L[n]) { g.fillStyle = PINK; g.fillRect(202, y - 14, 14, 5); g.fillStyle = '#3a3a38'; y = wrapN(g, t, w - 370).reduce((v, l) => (g.fillText(l, 236, v), v + 44), y); y += 5; } y += 42; }
  g.fillStyle = '#fdeaf4'; g.beginPath(); g.roundRect(120, y - 20, w - 240, 110, 20); g.fill(); g.fillStyle = '#1d1d1b'; g.font = `700 38px ${RH}`; g.fillText(T.M7_S_R, 160, y + 49); g.fillStyle = PINK; g.fillText(T.M7_S_RV.replace('{n}', QZ.last ? QZ.last.n : '–'), 420, y + 49); y += 160;
  if (QZ.pledge) { g.fillStyle = '#1d1d1b'; g.font = `700 38px ${RH}`; g.fillText(T.M7_S_P, 120, y); y += 84; g.fillStyle = '#2b2f7a'; g.font = '600 72px Caveat'; wrapN(g, QZ.pledge, w - 260).slice(0, 4).forEach((l) => { g.fillText(l, 130, y); y += 78; }); }
}
const coverTex_7 = (t, pink) => texN(900, 1272, (g, w, h) => { const sw = (x, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h * 0.44); g.bezierCurveTo(x, h * 0.64, x + 60 - h * 0.12 * Math.tan(23 * Math.PI / 180), h * 0.74, x + 60, h * 0.86); g.lineTo(x + 60 + h * 0.14 * Math.tan(23 * Math.PI / 180), h); g.lineTo(w, h); g.lineTo(w, 0); g.fill(); };
  paperFill(g, w, h, pink ? PINK : '#fffefb'); sw(610, pink ? '#f24996' : '#ffd7eb'); sw(740, pink ? '#fa82b9' : '#f24996'); if (!pink) sw(830, PINK); logoOn(g, pink ? '#ffffff' : PINK, 80 + 170, 160, 340); g.fillStyle = pink ? '#fff' : '#1d1d1b'; g.font = `700 104px ${RH}`; t.split(' ').forEach((l, i) => g.fillText(l, 78, h - 330 + i * 112)); g.font = `400 36px ${RH}`; g.fillText('tbd', 82, h - 90); });
const DOCS = [0, 1, 2, 3].map((i) => {
  const land = i === 0, w = land ? 0.300 : 0.222, h = land ? 0.195 : 0.314, tex = i === 0 ? certTex_6 : i === 1 ? new THREE.CanvasTexture(sumCanvas) : coverTex_7(T['M7_D' + (i + 1)], i === 2); if (i === 1) { tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = MAX_ANISO; }
  const g = new THREE.Group(), th = i > 1 ? 0.010 : 0.0022, box = new THREE.Mesh(new RoundedBoxGeometry(w, th, h, 2, 0.001), pap7(null, i === 2 ? '#d98db2' : '#ddd6d0')), pg = new THREE.PlaneGeometry(w, h); if (i === 0) { const uv = pg.attributes.uv; for (let q = 0; q < 4; q++) uv.setY(q, uv.getY(q) * EVH / (EVH + CROP)); }
  const face = new THREE.Mesh(pg, pap7(tex)); face.rotation.x = -Math.PI / 2; face.position.y = th / 2 + 0.0004; const sh = shadowPlane(w, h, 0.42); sh.rotation.x = -Math.PI / 2; sh.position.set(0.004, -th / 2 + 0.0006, 0.006); g.add(sh, box, face);
  const home = lp(5.55 - 0.535 + [0, 0.335, 0.635, 0.935][i] + (i ? 0.02 : 0), 3.05 + [-0.02, 0.01, -0.01, 0.015][i], 0.4325 + th / 2 + 0.0004); g.position.copy(home); const ry = [0.05, -0.05, 0.035, -0.06][i]; g.rotation.y = ry; LIVE7.add(g); return { i, g, face, sh, home, ry, tex, meshes: [box, face], land, h, k: 0 }; });
const docsDraw = () => { drawSum(); DOCS[1].tex.needsUpdate = true; certTex_6.userData.redraw(); };
const signView = () => ({ target: b7(3.05, 5.7, 2.03), dir: new V3(0, 0.05, 1), up: UP, dist: 24, fov: fovFor(3.15) });
const T_DIR = new V3(0, 1, 0.62).normalize(), tableView_7 = () => ({ target: b7(5.55, 2.99, 0.43), dir: T_DIR.clone(), up: UP, dist: 24, fov: fovFor(1.0) });
const DOC_UP = { open: null };
function docHome(D, dur = 0.55) { gsap.killTweensOf([D.g.position, D.g.rotation, D.g.scale]); gsap.to(D.g.position, { x: D.home.x, y: D.home.y, z: D.home.z, duration: dur, ease: 'power2.inOut' }); gsap.to(D.g.rotation, { x: 0, y: D.ry, z: 0, duration: dur }); gsap.to(D.g.scale, { x: 1, y: 1, z: 1, duration: dur }); gsap.to(D.sh.material, { opacity: 0.42, duration: dur }); }
async function neonEnter(fly, review = false) {
  const here = () => station === 'neon'; docsDraw(); await fly; if (!here()) return; mode = 'close'; closeClick = closeHover = null;
  if (!review) {
    hint(T.M7_NEON_H); const n = toNight(4.2), W = ['Hygiene that', 'that feels', 'feels good', 'good.']; let at = 0; await sleep(700); if (!here()) return;
    await speak('M7_END_01', (f) => { while (at < 4 && f >= cueOf('M7_END_01', W[at])) wordOn(at++); if (f >= 1) while (at < 4) wordOn(at++); }); await n; await sleep(1100); if (!here()) return; done.add('neon'); saveProgress();
  } else night7(true);
  hint(null); await flyTo(tableView_7(), 1.9); if (!here()) return; if (!review) { hint(T.M7_TABLE_H, T.M7_TABLE_S); narrate('M7_END_02'); }
  const idle = () => { DOC_UP.open = null; note(null); hint(T.M7_TABLE_H, T.M7_TABLE_S); actions([{ label: T.UI_BACK, ghost: true, onClick: () => { stopNarration(); leaveObject('neon'); } }, { label: T.M7_FINISH, onClick: finale }]); };
  const hit = () => { let b = null, d = 1e9; for (const D of DOCS) { const q = ray.intersectObjects(D.meshes, false)[0]; if (q && q.distance < d) { d = q.distance; b = D; } } return b; };
  const hov = (D) => DOCS.forEach((q) => { const up = q === D ? 1 : 0; if (q.k !== up && DOC_UP.open !== q) { q.k = up; gsap.to(q.g.position, { y: q.home.y + up * 0.018, duration: 0.25, ease: 'power2.out' }); } });
  const open = async (D) => { DOC_UP.open = D; hov(null); actions([]); hint(T['M7_D' + (D.i + 1)]); gsap.to(D.sh.material, { opacity: 0, duration: 0.25 }); const V = tableView_7(), up = 0.55, p = terrGltf.scene.worldToLocal(V.target.clone().addScaledVector(V.dir, up)), s = D.land ? 2.55 : 2.16; p.y += 0.03; p.z -= 0.03;
    gsap.killTweensOf([D.g.position, D.g.rotation, D.g.scale]); gsap.to(D.g.rotation, { x: Math.atan2(V.dir.z, V.dir.y), y: 0, z: 0, duration: 0.65, ease: 'power2.inOut' }); gsap.to(D.g.scale, { x: s, y: s, z: s, duration: 0.65, ease: 'power2.inOut' }); await new Promise((res) => gsap.to(D.g.position, { x: p.x, y: p.y, z: p.z, duration: 0.65, ease: 'power2.inOut', onComplete: res })); if (!here()) return;
    const file = D.i === 0 ? saveCert : D.i === 1 ? () => { drawSum(); download(pdfOf([sumCanvas]), 'My_Satino_summary.pdf'); } : null; if (!file) note('TO BE CONFIRMED BY THE DEPARTMENT: the file for “' + T['M7_D' + (D.i + 1)] + '”.');
    actions([{ label: T.M7_PUT, ghost: true, onClick: () => { docHome(D); idle(); } }, file ? { label: T.M7_DOWN, onClick: file } : { label: T.M7_TBD, disabled: true }]); };
  closeHover = () => { const D = DOC_UP.open ? null : hit(); hov(D); return !!D; }; closeClick = () => { if (DOC_UP.open) return; const D = hit(); if (D) open(D); }; idle();
}
// the last picture: the whole house at night, every window lit
const HM0 = Object.fromEntries(Object.entries(HM).map(([k, m]) => [k, m.color.clone()]));
const houseNight = (k) => { NIGHT.house = k; for (const n in HM) HM[n].color.copy(HM0[n]).multiply(_c7.set(1, 1, 1).lerp(new THREE.Color(0.17, 0.15, 0.25), k)); };
async function finale() {
  stopNarration(); actions([]); hint(null); note(null); closeClick = closeHover = null; mode = 'busy'; station = null; updateBackBtn(); done.add('neon'); done.add('postbox'); R.endStarted = true; saveProgress(); updateProgress(); NIGHT.final = true; glowOn = false; $('housebtn').disabled = true; fadeMeshes(OBJ.neon.hide(), 1, 0.01); player.root.visible = false; houseNight(1);
  await houseOut(4.4); const c = el('div', 'fin7'); c.append(el('h2', null, T.M7_FIN_H), el('p', null, T.M7_FIN_S)); closeUI.append(c); gsap.fromTo(c.children, { opacity: 0, y: 18 }, { opacity: 1, y: 0, stagger: 0.35, duration: 0.8, ease: 'power2.out' }); await sleep(1400);
  actions([{ label: T.M7_FIN_BACK, ghost: true, onClick: async () => { actions([]); clearCloseUI(); R.lastPos = null; await diveInto('terrace', 2.6); NIGHT.final = false; houseNight(0); } }]);
}

// ---------- room 7 objects ----------
Object.assign(OBJ, {
  postbox: { spot: b7(2.36, 0.72, 0), yaw: Math.PI, meshes: [...terrMeshes(['MBX_', 'PUL_']), ...meshesOf([PCG])], glow: terrMeshes(['MBX_body']), view: postView, enter: postEnter, review: (fly) => postEnter(fly, true), hide: () => charMeshes(), out: () => { PCD.tw?.kill(); gsap.killTweensOf([PCG.position, PCG.scale, PCI.rotation]); gsap.to(N7.MBX_flap.rotation, { x: 0, duration: 0.3 }); if (ROOMS.terrace.done.has('postbox') || PCD.stamp) { PCG.scale.setScalar(1); cardOnDesk(); } else PCG.visible = false; } },
  neon: { spot: b7(3.05, 4.55, 0), yaw: Math.PI, meshes: [...terrMeshes(['LTR_', 'LTS_', 'SIG_']), ...terrMeshes(['LOU_']), ...DOCS.flatMap((D) => D.meshes)], glow: terrMeshes(['LTS_']), view: signView, enter: neonEnter, review: (fly) => neonEnter(fly, true), hide: () => charMeshes(), out: () => { DOC_UP.open = null; DOCS.forEach((D) => { D.k = 0; docHome(D, 0.4); }); } },
});
const ORDER7 = ['postbox', 'neon'];
Object.assign(RESET5, { postbox: () => { PCD.stamp = 0; QZ.pledge = QZ.pledge || ''; PCG.visible = false; }, neon: () => night7(false) });
addGlowable(ORDER7); makeHalos(ORDER7);
ROOM_MESHES.terrace = meshesOf([terrGltf.scene]).filter((m) => m !== PCG);
LAYERS.terrace = scene.children.filter((o) => !o.isLight && !['archive', 'lobby', 'customer', 'strategy', 'showroom', 'story', 'studio'].some((k) => LAYERS[k].includes(o)) && ![catcher, key.target, bookSpot.target, CH.woman.root, CH.man.root, HOUSE].includes(o));
{ const v = fitRoomView(C7, 0.80, Y7); v.target.y += 0.16; ROOMS.terrace = { key: 'terrace', n: 7, x: C7, y: Y7, nav: { rects: [[2.45, 3.6, 1.1, 1.9], [4.5, 6.72, 4.08, 5.05], [6.8, 7.78, 2.08, 3.82], [4.68, 6.42, 2.58, 3.52], [0.2, 1.64, 5.12, 5.75], [1.2, 4.95, 5.5, 6]], circles: [[1.72, 1.72, 0.24], [0.62, 3.95, 0.36], [4.42, 0.86, 0.17], [4.70, 1.10, 0.15], [7.42, 5.28, 0.34]] }, order: ORDER7, done: new Set(), doorOpen: false, endStarted: false, unlocked: false, introPlayed: false,
  view: v, doors: [], doorLight: new THREE.Group(), start: [C7 + 6.6, -1.2, -1.2], intro: 'M7_ROOM_01', allDone: () => { mode = 'room'; }, exit: () => {}, root: terrGltf.scene }; }
ROOMS.studio.exit = () => goToRoom('studio', 'terrace');
SLOT_ROOM[7] = 'terrace';
FRAME_HOOKS.push(() => stage.classList.toggle('sublow', !!R && ['story', 'studio', 'terrace'].includes(R.key) && mode === 'close'));
function restoreLook7() { const d = ROOMS.terrace.done; if (d.has('postbox')) { PCD.stamp = 1; pcTexB.userData.redraw(); cardOnDesk(); } night7(d.has('neon')); docsDraw(); }
docsDraw();

// ---------- all rooms are built: open them ----------
ROOMS_BG.building = false; ROOMS_BG.done = true;
for (const k of ['customer', 'strategy', 'showroom', 'story', 'studio', 'terrace']) { openDoorsReview(k); if (ROOMS_BG.saved) restoreRoom(k, ROOMS_BG.saved[k]); for (const o of LAYERS[k]) o.visible = false; }
ROOMS_BG.saved = null; scanCrisp(); ROOMS_BG.open();
if (window.satinoLoad) satinoLoad.finished = true;
