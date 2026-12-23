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
const S_PATH = new Path2D('M1259.75 954.52Z'); // replaced below by the S of the real logo
const LOGO_S = await (async () => { // the S alone: the first three parts of the official logo file
  const d = (await (await fetch('models/satino_logo_medium_pink.svg')).text()).match(/ d="([^"]+)"/)[1], parts = d.match(/M[^M]+/g).filter((q) => parseFloat(q.slice(1)) < 1262 || /^M\s*12[2-5]\d/.test(q));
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
N5.DOR_leaf.traverse((m) => { const g = m.isMesh && m.geometry, u = g && g.attributes.uv1, n = g && g.attributes.normal, p = g && g.attributes.position; if (!u || !n) return;
  g.computeBoundingBox(); const s = g.boundingBox.getSize(new V3()), t = s.x < s.z ? 'x' : 'z', w = t === 'x' ? 'z' : 'x', get = (a, i, c) => (c === 'x' ? a.getX(i) : a.getZ(i)); if (Math.min(s.x, s.z) > 0.12) return;
  let ref = -1, best = 1e9; const mid = g.boundingBox.getCenter(new V3());
  for (let i = 0; i < p.count; i++) if (Math.abs(get(n, i, t)) > 0.9) { const d = Math.abs(p.getY(i) - mid.y) + Math.abs(get(p, i, w) - mid[w]); if (d < best) { best = d; ref = i; } }
  if (ref >= 0) for (let i = 0; i < p.count; i++) if (Math.abs(get(n, i, t)) < 0.7) u.setXY(i, u.getX(ref), u.getY(ref)); u.needsUpdate = true; });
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
