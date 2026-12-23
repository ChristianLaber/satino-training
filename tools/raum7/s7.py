import sys,time,os,json
sys.path.insert(0,'/tmp/t'); import h
h.EXPOSE=h.EXPOSE.replace("window.__g={","window.__g={QZ,CARD,NIGHT,PCG,DOCS,N7,ROOMS,night7,toNight,finale,deskOf:0,setMode:(m)=>{mode=m},")
W=int(os.environ.get('W','1920')); pg,url,errs,save,x=h.start(W,W*9//16)
O=dict(lobby=['screen','board','postcards'],archive=['book','wall','typewriter'],customer=['pillars','case','hyginity','terminal'],strategy=['washroom','vitrines','dispwall','table','sboard'],showroom=['services','maptable','counter','lounge'],story=['cinema','studio','lighttable','signs','proof'],studio=['briefing','desk','printer'])
save['room']='terrace'; save['card']=['M0_CARD_O2','M0_CARD_O3']; save['rooms']={k:{'done':o,'unlocked':True,'introPlayed':True,'doorOpen':True,'endStarted':True} for k,o in O.items()}; save['rooms']['terrace']={'done':json.loads(os.environ.get('DONE','[]')),'unlocked':True,'introPlayed':True}
save['quiz']={'att':1,'passed':True,'name':'Alex Sample','date':'23 December 2026','told':True,'last':{'n':11,'pass':True,'res':[],'fresh':False}}
h.enter(pg,url,save,errs); print('entered',errs[:5],flush=True)
S=lambda n:(h.shot(pg,f'/tmp/t/t_{n}.png'),print('shot',n,errs[-3:],flush=True))
last=lambda t=90000:(pg.wait_for_function("document.querySelector('#actions button:not([disabled])')",timeout=t),pg.locator('#actions button:not([disabled])').last.click())
for k in sys.argv[1].split(','):
    if k=='room': time.sleep(6); S('room')
    if k=='nroom': pg.evaluate("__g.night7(true)"); time.sleep(1); S('nroom'); pg.evaluate("__g.night7(false)")
    if k=='post':
        pg.evaluate("()=>{__g.click('postbox')}"); pg.wait_for_function("__g.mode==='close'",timeout=90000); time.sleep(.9); S('p1'); time.sleep(.6); S('p2'); time.sleep(2.2); S('p3'); last(); time.sleep(2); S('p4'); pg.keyboard.type('I listen first and ask what exactly the customer needs. Then I show the benefit, not the feature.'); time.sleep(.5); S('p5'); last(); time.sleep(1.6); S('p6'); pg.wait_for_function("__g.mode==='room'",timeout=90000); time.sleep(1.5); S('p7'); print(pg.evaluate("[__g.QZ.pledge,[...__g.R.done]]"))
    if k=='neon':
        pg.evaluate("()=>{__g.click('neon')}"); pg.wait_for_function("__g.mode==='close'",timeout=90000); time.sleep(.4); S('n1'); time.sleep(2.6); S('n2'); pg.wait_for_function("__g.NIGHT.words[3]===1",timeout=60000); time.sleep(.6); S('n3'); pg.wait_for_function("document.querySelectorAll('#actions button').length===2",timeout=60000); time.sleep(1); S('n4')
        for i in range(4):
            p=pg.evaluate("i=>__g.toStage(__g.DOCS[i].g.getWorldPosition(new __g.THREE.Vector3()))",i); h.tap(pg,p); time.sleep(1.6); S(f'd{i}')
            if i<2:
                with pg.expect_download() as d: pg.locator('#actions button').nth(1).click()
                d.value.save_as(f'/tmp/t/doc{i}.pdf')
            pg.locator('#actions button').first.click(); time.sleep(1.2)
    if k=='fin': last(); time.sleep(7.5); S('f1'); last(); pg.wait_for_function("__g.mode==='room'",timeout=60000); time.sleep(1.5); S('f2')
    if k=='sign2': # review link: the first round warms everything up, the second one is photographed
        for rnd in (0,1):
            pg.evaluate("()=>{__g.click('neon')}"); pg.wait_for_function("__g.mode==='close'",timeout=90000)
            if rnd: 
                for i in range(6): S(f'g{i}'); time.sleep(1.0)
                pg.wait_for_function("__g.NIGHT.words[3]===1",timeout=60000); time.sleep(.5); S('g7')
            else: time.sleep(9)
            pg.evaluate("__g.abort()"); pg.wait_for_function("__g.mode==='room'",timeout=60000); time.sleep(2)
    if k=='card2':
        for rnd in (0,1):
            pg.evaluate("()=>{__g.click('postbox')}"); pg.wait_for_function("__g.mode==='close'",timeout=90000)
            if rnd:
                for i in range(5): S(f'c{i}'); time.sleep(.12)
            else: time.sleep(9)
            pg.evaluate("__g.abort()"); pg.wait_for_function("__g.mode==='room'",timeout=60000); time.sleep(2)
print('ERR',errs); os._exit(0)
