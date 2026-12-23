import sys,time,os
sys.path.insert(0,'/tmp/t'); os.environ['NORMAL']='1'; import h
h.EXPOSE=h.EXPOSE.replace("window.__g={","window.__g={ROOMS,openHouse,door:()=>throughDoor(),restoreLook6,")
pg,url,errs,save,x=h.start(1920,1080)
O=dict(lobby=['screen','board','postcards'],archive=['book','wall','typewriter'],customer=['pillars','case','hyginity','terminal'],strategy=['washroom','vitrines','dispwall','table','sboard'],showroom=['services','maptable','counter','lounge'],story=['cinema','studio','lighttable','signs','proof'])
save['room']='story'; save['rooms']={k:{'done':o,'unlocked':True,'introPlayed':True,'doorOpen':True,'endStarted':True} for k,o in O.items()}
h.enter(pg,url,save,errs); time.sleep(1); pg.evaluate("__g.door()"); time.sleep(8.5); h.shot(pg,'/tmp/t/x_house.png'); pg.wait_for_function("__g.mode==='room'&&__g.R.key==='studio'",timeout=90000); time.sleep(3); h.shot(pg,'/tmp/t/x_in.png'); print('in',errs)
pg.wait_for_function("!__g.cur",timeout=60000); time.sleep(1.2); h.shot(pg,'/tmp/t/x_room.png'); h.go(pg,'briefing'); time.sleep(5.5); h.shot(pg,'/tmp/t/x_b1.png'); time.sleep(8); h.shot(pg,'/tmp/t/x_b2.png'); pg.wait_for_function("document.querySelectorAll('#actions button').length===2",timeout=60000); time.sleep(1); h.shot(pg,'/tmp/t/x_b3.png'); print(errs)
pg.locator('#actions button').last.click(); pg.wait_for_function("__g.station==='desk'&&__g.mode==='close'",timeout=60000); print('auto to desk ok')
for r in ('lobby','archive','customer','strategy','showroom'):
    pg.evaluate("s=>localStorage.setItem('satino_progress_v1',JSON.stringify(s))",{**save,'room':r}); 
    p2=pg.context.new_page(); p2.goto(url); p2.evaluate("s=>localStorage.setItem('satino_progress_v1',JSON.stringify(s))",{**save,'room':r}); p2.reload(); p2.wait_for_function("window.__g&&!document.getElementById('start').classList.contains('hidden')",timeout=240000); p2.click('#startbtn'); p2.wait_for_function("__g.mode==='room'",timeout=120000); time.sleep(1.5); h.shot(p2,f'/tmp/t/x_{r}.png'); p2.close(); print(r,errs,flush=True)
os._exit(0)
