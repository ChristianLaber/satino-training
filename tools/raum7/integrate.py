import json,re,subprocess,os
R='/home/claude/satino-training/'; B='1c078d4'; S6='/home/claude/r6/src/'
def show(f): return subprocess.check_output(['git','-C',R,'show',f'{B}:{f}'],text=True)
s=show('main.js')
def r(a,b,n=1):
    global s; assert s.count(a)==n,(s.count(a),a[:90]); s=s.replace(a,b)
T=json.loads(show('texts.json')); new={**json.load(open(S6+'texts6.json')),**json.load(open('src/texts7.json'))}
r("// ---------- all rooms are built: open them ----------",open(S6+'room6.js').read()+open('src/room7.js').read()+"// ---------- all rooms are built: open them ----------")
r("SEAT_YAW = 0; //","SEAT_YAW = 0;\nconst QZ = { att: 0, run: null, last: null, passed: false, lock: false, note: null, name: '', date: '', told: false, pledge: '' }; // the final test (room 6): attempts, running test, last result, note with the topics to read again – saved with the progress\nconst NT = { min: false, cur: null, off: 0, seen: false }; //")
r("  const review = REVIEW_MODE ? false : done.has(k); // finished objects can be opened again to look things up\n  if (!REVIEW_MODE && !review && k !== nextObj())","  const back = !!QZ.note?.on && R.key !== 'studio'; // on the way back with the yellow note: every station opens for looking things up\n  if (ROOMS_BG.noteBlock?.(k)) return;\n  const review = back ? true : REVIEW_MODE ? false : done.has(k); // finished objects can be opened again to look things up\n  if (!REVIEW_MODE && !review && k !== nextObj())")
r("  if (REVIEW_MODE) resetStation(k);","  if (back) ROOMS_BG.noteOpen(k); else if (REVIEW_MODE) resetStation(k);")
r("  if (!R.endStarted && ORDER.every((o) => done.has(o)))","  ROOMS_BG.noteLeft?.(k);\n  if (!R.endStarted && !(QZ.note?.on && R.key !== 'studio') && ORDER.every((o) => done.has(o)))")
r("nk = nextObj(); // clear heartbeat","nt = ROOMS_BG.noteTarget?.(), nk = nt ? nt.st : nextObj(); // clear heartbeat")
r("const glowKeys = REVIEW_MODE ? ORDER","const glowKeys = nt ? [nt.st] : REVIEW_MODE ? ORDER")
r("  if (i === 4 || i === 5) continue;\n  hbox(8.4, 3.0, 0.2, HM.inner, x + 4, y + 1.5, -6.1);\n  hbox(0.4, 3.0, 6.2, HM.wall, x - 0.2, y + 1.5, -3.05);\n","  if (i === 6) hbox(0.22, 3.0, 6.2, HM.wall, x - 0.29, y + 1.5, -3.05); // outer wall towards the terrace\n")
r("the rooms still to come: empty shells (rooms 4 and 5 bring their own walls)","floors of the upper storey (the rooms bring their own walls)")
s=s.replace("'customer', 'strategy', 'showroom', 'story'].includes(p.room)","'customer', 'strategy', 'showroom', 'story', 'studio', 'terrace'].includes(p.room)")
s=s.replace("for (const k of ['customer', 'strategy', 'showroom', 'story'])","for (const k of ['customer', 'strategy', 'showroom', 'story', 'studio', 'terrace'])")
assert s.count("'story', 'studio', 'terrace']")>=4
r("k === 'story' ? N5.DOR_leaf : null","k === 'story' ? N5.DOR_leaf : k === 'studio' ? N6.DOR_leaf : null",2)
r("  if (k === 'story') restoreLook5();","  if (k === 'story') restoreLook5(); if (k === 'studio') restoreLook6(); if (k === 'terrace') restoreLook7();")
r("signs: 1.2, proof: 1.4 };","signs: 1.2, proof: 1.4, briefing: 1.5, desk: 1.3, printer: 1.4, postbox: 2.6, neon: 1.6 };")
r("'models/story_stool.glb',\n];","'models/story_stool.glb',\n  'models/studio.glb', 'models/studio_lm.webp',\n  'models/terrace.glb', 'models/terrace_dusk.webp', 'models/terrace_night.webp',\n];")
r("'lighttable', 'proof'].includes(station)","'lighttable', 'proof', 'briefing', 'printer', 'neon'].includes(station)")
r("cardSent: CARD.sent, book: BK.sel }","cardSent: CARD.sent, book: BK.sel, quiz: QZ }")
r("  if (!ROOMS_BG.done) ROOMS_BG.saved = p.rooms;","  Object.assign(QZ, p.quiz || {});\n  if (!ROOMS_BG.done) ROOMS_BG.saved = p.rooms;")
a=s.index("  hbox(8.4, 0.35, 6.2, HM.slab, x + 4, y - 0.175, -3.05);\n  hbox(8.2, 0.05, 6.0, HM.deck"); b=s.index("\n}\n",a); s=s[:a]+"  hbox(8.4, 0.24, 6.2, HM.slab, x + 4, y - 0.225, -3.05); // the terrace itself is room 7"+s[b:]
a=s.index("N5.DOR_leaf.traverse((m) => {"); b=s.index("u.needsUpdate = true; });",a)+len("u.needsUpdate = true; });")
s=s[:a]+"function edgeLight(leaf) { "+s[a:b].replace("N5.DOR_leaf.traverse","leaf.traverse",1)+" }\nedgeLight(N5.DOR_leaf);"+s[b:]
r("  drawPlaque(1); hint(T.M1_WALL_POS_H);\n  actions([{ label: T.UI_CONTINUE","  drawPlaque(1); if (ROOMS_BG.noteTarget?.()?.id === '1.1') { wallNeon(true); return; } hint(T.M1_WALL_POS_H); // the note about the claim leads straight to the neon sign\n  actions([{ label: T.UI_CONTINUE")
r("  if (review) { actions([{ label: T.UI_BACK, onClick: back }]); locked = false; return; }\n  await narrate('M2_CASE_01');","  if (review && CS.placed.every((v) => v !== null)) { zones.forEach((z, i) => { z.className = 'm2drop m2plaque'; z.textContent = T['M2_PIL_NAME' + (CS.placed[i] + 1)]; cards[i].classList.add('ok'); }); row.remove(); hint(T.M2_CASE_Q); actions([{ label: T.UI_BACK, onClick: back }]); return; } // looking it up: the solved case\n  if (review) { actions([{ label: T.UI_BACK, onClick: back }]); locked = false; return; }\n  await narrate('M2_CASE_01');")
r("async function aiModel(url) {\n  const root = (await loadModel(url)).scene;","const AI_ONCE = {}; // models used in several rooms are loaded once; every room gets its own copy with its own materials\nasync function aiModel(url) { const src = await (AI_ONCE[url] ??= aiLoad(url)), c = src.clone(true), mats = new Map(); c.traverse((o) => { if (o.isMesh) { if (!mats.has(o.material)) mats.set(o.material, o.material.clone()); o.material = mats.get(o.material); } }); return c; }\nasync function aiLoad(url) {\n  const root = (await loadModel(url)).scene;")
pend=[k for k in new if re.match(r'M[67]_(ROOM|BRF|TEST|PASS|FAIL|RETRY|CARD|END)_0\d$',k) and not os.path.exists(R+f'audio/{k}.mp3')]
m=re.search(r"const PENDING_AUDIO = new Set\(\[(.*?)\]\);",s); s=s.replace(m[0],"const PENDING_AUDIO = new Set(["+', '.join(f"'{k}'" for k in pend)+"]);")
open(R+'main.js','w').write(s)
T.update(new); T['M0_PLAN_02']='Each room ends with a short knowledge check. In the Design Studio you take the final test: twelve questions, and you need eighty per cent to pass. You have four attempts.'; T['M0_PLAN_R6']='Design Studio – Knowledge test · about 5 min'; T['M0_PLAN_R7']='Brand Terrace – Completion · about 4 min'
open(R+'texts.json','w').write(json.dumps(T,ensure_ascii=False,indent=1)+'\n')
h=show('index.html'); css=open(S6+'room6.css').read()+open('src/room7.css').read(); a='#actions { position: absolute;'; assert h.count(a)==1; h=h.replace(a,css+a)
h=h.replace('ROOMS = 23.1','ROOMS = 25.7'); open(R+'index.html','w').write(h); print('pending',len(pend),m[1][:80])
