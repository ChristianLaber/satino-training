import sys,time,os,json
sys.path.insert(0,'/tmp/t'); import h
h.EXPOSE=h.EXPOSE.replace("window.__g={","window.__g={QZ,QS,NT,PRT,PST,TILES,noteNew,noteGo,noteBack,qOf,DSK,qPos,N6,OBJ,ROOMS,QUIZ,cardPx,get done(){return done},deskW,TOP6,SHX,SHZ,SHW,SHH,QW,QH,")
MODE=sys.argv[1]; WANT=int(sys.argv[2]) # fail/pass, number right
W=int(os.environ.get('W','1920')); pg,url,errs,save,x=h.start(W,W*9//16)
save['room']='studio'; save['rooms']={k:{'done':o,'unlocked':True,'introPlayed':True,'doorOpen':True,'endStarted':True} for k,o in dict(lobby=['screen','board','postcards'],archive=['book','wall','typewriter'],customer=['pillars','case','hyginity','terminal'],strategy=['washroom','vitrines','dispwall','table','sboard'],showroom=['services','maptable','counter','lounge'],story=['cinema','studio','lighttable','signs','proof']).items()}
att=int(os.environ.get('ATT','0')); save['quiz']={'att':att,**json.loads(os.environ.get('QZ','{}'))}
save['rooms']['studio']={'done':['briefing'],'unlocked':True,'introPlayed':True}
h.enter(pg,url,save,errs); print('entered',errs[:4],flush=True)
if not os.environ.get('SOUND'): pg.click('#mutebtn')
S=lambda n:(h.shot(pg,f'/tmp/t/w_{MODE}_{n}.png'),print('shot',n,errs,flush=True))
px=lambda p:pg.evaluate("p=>__g.toStage(__g.deskW(...__g.qPos(p[0],p[1],.004).toArray()))",p)
def btn(i=0): pg.wait_for_function("document.querySelector('#actions button:not([disabled])')",timeout=60000); pg.locator('#actions button:not([disabled])').last.click()
h.go(pg,'desk'); seen=set(); n=0
for k in range(12):
    pg.wait_for_function("k=>__g.QZ.run&&__g.QZ.run.i===k&&!__g.QS.lock&&__g.QS.phase==='ask'",arg=k,timeout=60000); time.sleep(.5)
    q=pg.evaluate("()=>({id:__g.QS.q.id,type:__g.QS.q.type,c:__g.QS.q.c,o:__g.QS.it.o,l:__g.QS.it.l,rows:__g.QS.lay.rows,cw:__g.QS.lay.cw,ch:__g.QS.lay.ch})"); ok=k<WANT
    first=q['type'] not in seen
    if q['type'] in('one','many'):
        good=[q['o'].index(c) for c in q['c']]; bad=[p for p in range(len(q['o'])) if p not in good]; pick=good if ok else (bad[:1] if q['type']=='one' else good[1:]+(bad[:1] or good[:1]))
        for p in pick: r=q['rows'][p]; h.tap(pg,px([r['x']+r['w']/2,r['y']+r['h']/2])); time.sleep(.45)
    else:
        N=len(q['o']); want=[(q['l'][s] if q['type']=='match' else s) for s in range(N)]
        if not ok: want[0],want[1]=want[1],want[0]
        for s in range(N):
            c=pg.evaluate("i=>__g.cardPx(__g.QS.cards.find(c=>c.i===i))",want[s]); a=px(c); r=q['rows'][s]; b=px([r['sx']+q['cw']/2,r['sy']+q['ch']/2]); R=pg.evaluate("()=>{const b=document.querySelector('#stage').getBoundingClientRect();return [b.left,b.top,b.width/1920]}"); f=lambda z:(R[0]+z[0]*R[2],R[1]+z[1]*R[2])
            pg.mouse.move(*f(a)); pg.mouse.down(); pg.mouse.move(*f([(a[0]+b[0])/2,(a[1]+b[1])/2]),steps=3); pg.mouse.move(*f(b),steps=3)
            if (first or q['type']=='order') and s==1: time.sleep(.3); S(f'drag_{q["type"]}')
            pg.mouse.up(); time.sleep(.6)
    if first: S(f'ask_{q["type"]}')
    btn(); pg.wait_for_function("__g.QS.phase==='done'&&__g.QS.fx===1",timeout=30000); r=pg.evaluate("k=>__g.QZ.run.res[k].ok",k); print(k,q['id'],q['type'],r,flush=True); assert r==ok
    tag=(q['type'],ok)
    if tag not in seen: time.sleep(1); S(f'done_{q["type"]}_{"ok" if ok else "bad"}'); seen.add(tag)
    seen.add(q['type'])
    if k==11: S('last')
    btn()
pg.wait_for_function("document.querySelector('#actions button')",timeout=60000); time.sleep(.5); S('poster'); btn()
pg.wait_for_function("__g.station==='printer'&&__g.mode==='close'",timeout=60000); time.sleep(.5)
pg.wait_for_function("__g.PRT.st==='pass'||__g.PRT.st==='fail'",timeout=60000); time.sleep(.6); S('display')
if WANT>=10:
    pg.wait_for_selector('.namecard input',timeout=90000); time.sleep(1); S('name0'); pg.keyboard.type('Wanda Asda Sample'); S('name'); pg.click('.namecard button'); time.sleep(2.2); S('printing')
    pg.wait_for_function("document.querySelectorAll('#actions button').length===3",timeout=60000); time.sleep(1); S('cert')
    with pg.expect_download() as d: pg.locator('#actions button').nth(1).click()
    d.value.save_as('/tmp/t/cert.pdf'); pg.locator('#actions button').first.click(); time.sleep(3); S('review'); pg.wait_for_function("document.querySelectorAll('#actions button').length===3"); btn(); pg.wait_for_function("__g.mode==='room'",timeout=60000); time.sleep(1.5); S('room'); print(pg.evaluate("[__g.R.doorOpen,[...__g.done],__g.QZ.att]"))
else:
    time.sleep(3); S('printing'); pg.wait_for_function("document.querySelector('#actions button')",timeout=60000); time.sleep(1); S('eval'); btn(); time.sleep(2); S('note')
    if os.environ.get('JUMP'):
        pg.locator('.nz .r').nth(0).click(); pg.wait_for_function("__g.mode==='room'&&__g.R.key!=='studio'",timeout=60000); time.sleep(2.5); S('jump'); print('jump',pg.evaluate("[__g.R.key,__g.QZ.note.items.map(i=>i.ok),[...__g.ROOMS.studio.done]]"),errs)
        pg.locator('.nz .btn2').click(); pg.wait_for_function("__g.mode==='room'&&__g.R.key==='studio'",timeout=60000); time.sleep(1.5); print('back',pg.evaluate("[__g.QZ.note.on,[...__g.done]]"),errs); os._exit(0)
    pg.wait_for_function("document.querySelector('#actions button')",timeout=60000); btn(); pg.wait_for_function("__g.mode==='room'",timeout=60000); time.sleep(2); S('room6')
    print(pg.evaluate("[__g.QZ.note,__g.QZ.lock,__g.QZ.att,[...__g.done]]"))
    if os.environ.get('STOP'): os._exit(0)
    seenr=set()
    for i in range(pg.locator('.nz .r').count()):
        it=pg.evaluate("i=>{const q=__g.qOf(__g.QZ.note.items[i].id);return [q.id,q.room,q.st]}",i)
        if pg.evaluate("i=>__g.QZ.note.items[i].ok",i): continue
        pg.locator('.nz .r').nth(i).click(); time.sleep(1.2); pg.wait_for_function("r=>__g.mode==='room'&&__g.R.key===r",arg=it[1],timeout=60000); time.sleep(2.2); S(f'back_{it[1]}_{it[2]}')
        h.go(pg,it[2]); time.sleep(3.5); S(f'in_{it[0]}'); 
        # leave: any back button, else abort
        for t in range(6):
            pg.evaluate("()=>{if(__g.mode==='close')__g.abort()}"); time.sleep(1.5)
            if pg.evaluate("__g.mode==='room'"): break
        pg.wait_for_function("__g.mode==='room'",timeout=60000); time.sleep(1.8); print(it,pg.evaluate("[__g.QZ.note.items.map(i=>i.ok),__g.muted]"),flush=True)
    time.sleep(1); S('allread'); pg.locator('.nz .btn2').click(); time.sleep(1); pg.wait_for_function("__g.mode==='room'&&__g.R.key==='studio'",timeout=60000); time.sleep(2); S('again'); print(pg.evaluate("[__g.QZ.note.on,__g.QZ.lock,__g.QZ.att,[...__g.done]]"))
    h.go(pg,'desk'); time.sleep(1); miss=pg.evaluate("__g.QZ.last.res.filter(r=>!r.ok).map(r=>r.id)"); st=pg.evaluate("__g.QZ.run.set.map(s=>s.id)"); print('missed in next',all(m in st for m in miss),st)
print('ERR',errs); os._exit(0)
