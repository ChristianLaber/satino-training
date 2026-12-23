import json,re,subprocess
R='/home/claude/satino-training/'
s=subprocess.check_output(['git','-C',R,'show','f0251df:main.js'],text=True)
def r(a,b,n=1):
    global s; assert s.count(a)==n,(s.count(a),a[:80]); s=s.replace(a,b)
room=open('src/room5.js').read()
room=room.replace("const S_PATH = new Path2D('M1259.75 954.52Z'); // replaced below by the S of the real logo\n","")
room=re.sub(r"parts = d\.match\(.*?\n","parts = d.match(/M[^M]+/g).filter((q) => parseFloat(q.slice(1)) < 1262);\n",room)
r("// ---------- all rooms are built: open them ----------",room+"// ---------- all rooms are built: open them ----------")
r("const TWS = { items: [], off: null, hand: null, cta: null };","const TWS = { items: [], off: null, hand: null, cta: null };\nconst FRAME_HOOKS = [], RESET5 = {}, SEAT_YAW = 0; // room 5: extra work per frame, restart of its stations, front direction of the cinema seat model")
r("  if (stageMode) updateStage(dt);\n","  for (const f of FRAME_HOOKS) f(dt);\n  if (stageMode) updateStage(dt);\n")
r("function resetStation(k) {\n","function resetStation(k) {\n  RESET5[k]?.();\n")
r("async function leaveObject(k, prep) {\n  station = null; updateBackBtn();","async function leaveObject(k, prep) {\n  station = null; updateBackBtn(); OBJ[k].out?.();")
r("station === 'counter' || station === 'lounge'","['counter', 'lounge', 'studio', 'lighttable', 'proof'].includes(station)")
r("  if (i === 4) continue;\n","  if (i === 4 || i === 5) continue;\n")
r("(room 4 brings its own walls)","(rooms 4 and 5 bring their own walls)")
r("'customer', 'strategy', 'showroom'].includes(p.room)","'customer', 'strategy', 'showroom', 'story'].includes(p.room)")
r("for (const k of ['customer', 'strategy', 'showroom']) if (ROOMS[k]) setRoomLight","for (const k of ['customer', 'strategy', 'showroom', 'story']) if (ROOMS[k]) setRoomLight")
r("for (const k of ['customer', 'strategy', 'showroom']) { openDoorsReview(k);","for (const k of ['customer', 'strategy', 'showroom', 'story']) { openDoorsReview(k);")
r("k === 'strategy' ? NS.DOR_leaf : null","k === 'strategy' ? NS.DOR_leaf : k === 'showroom' ? N4.DOR_leaf : k === 'story' ? N5.DOR_leaf : null",2)
r("lounge: 1.5 };","lounge: 1.5, cinema: 1.4, studio: 1.3, lighttable: 1.2, signs: 1.2, proof: 1.4 };")
r("'models/plant_ai.glb',\n];","'models/plant_ai.glb',\n  'models/story.glb', 'models/story_lm.webp', 'models/story_seat.glb', 'models/story_stool.glb',\n];")
T=json.load(open(R+'texts.json'))
new=json.load(open('src/texts5.json'))
pend=[k for k in new if re.match(r'M5_(ROOM|FILM|STU|LIT|SIGN|PROOF|END)_(\d\d|P\d|A|B|LOGO|CURVE|COLOUR|TYPE)$',k)]
import os
pend=[k for k in pend if not os.path.exists(R+f'audio/{k}.mp3')]
r("const PENDING_AUDIO = new Set([]); // all re-worded lines are recorded (Dec 2026)","const PENDING_AUDIO = new Set(["+', '.join(f"'{k}'" for k in pend)+"]); // room 5: recordings to come")
r("k === 'story' ? N5.DOR_leaf : null; if (leaf) leaf.rotation.y = -1.35;\n}\n\nscanCrisp","k === 'story' ? N5.DOR_leaf : null; if (leaf) leaf.rotation.y = -1.35;\n  if (k === 'story') restoreLook5();\n}\n\nscanCrisp"); open(R+'main.js','w').write(s); T.update(new)
t=json.dumps(T,ensure_ascii=False,indent=1); open(R+'texts.json','w').write(t+'\n')
h=subprocess.check_output(['git','-C',R,'show','f0251df:index.html'],text=True)
h=h.replace("@font-face { font-family: 'Restart Hard'; src: url('fonts/RestartHard-Bold.woff2')","@font-face { font-family: 'Caveat'; src: url('fonts/Caveat-SemiBold.woff2') format('woff2'); font-weight: 600; } /* handwriting on the proof sheet, SIL Open Font License */\n@font-face { font-family: 'Restart Hard'; src: url('fonts/RestartHard-Bold.woff2')",1)
h=h.replace('#actions { position: absolute;','.sublow:not(:has(#actions button)) #subs { bottom: 48px; }\n.fbcard.sheet5 { left: 1045px !important; top: 690px !important; bottom: auto !important; }\n.fbcard.desk5 { left: 1190px !important; right: auto !important; top: 792px !important; bottom: auto !important; max-width: 420px; }\n#actions { position: absolute;',1); assert '.sublow' in h
h=h.replace('const START = 10.0, ROOMS = 20.7','const START = 10.0, ROOMS = 23.1'); assert 'ROOMS = 23.1' in h
open(R+'index.html','w').write(h); print('pending',len(pend))
