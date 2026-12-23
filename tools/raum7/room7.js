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
  g.fillStyle = PINK; g.font = '600 92px Caveat'; g.save(); g.translate(78, 960); g.rotate(-0.09); g.fillText('From the lobby', 0, 0); g.restore(); const A = cardAns(); let y = 130; g.fillStyle = '#1d1d1b'; g.font = `700 58px ${RH}`; g.fillText(T.M7_C_Q, 590, y); y += 40;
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

