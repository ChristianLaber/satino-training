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

