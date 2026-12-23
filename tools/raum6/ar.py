import sys,time,os
sys.path.insert(0,'/tmp/t'); os.environ['NORMAL']='1'; import h
h.EXPOSE=h.EXPOSE.replace("window.__g={","window.__g={ROOMS,QZ,")
pg,url,errs,save,x=h.start(1920,1080); r=sys.argv[1]
O=dict(lobby=['screen','board','postcards'],archive=['book','wall','typewriter'],customer=['pillars','case','hyginity','terminal'],strategy=['washroom','vitrines','dispwall','table','sboard'],showroom=['services','maptable','counter','lounge'],story=['cinema','studio','lighttable','signs','proof'],studio=[])
save['room']=r; save['rooms']={k:{'done':o,'unlocked':True,'introPlayed':True,'doorOpen':k!='studio','endStarted':k!='studio'} for k,o in O.items()}
h.enter(pg,url,save,errs); time.sleep(2); h.shot(pg,f'/tmp/t/x_{r}.png'); print(r,errs)
if r=='studio':
    time.sleep(5); h.shot(pg,'/tmp/t/x_room.png'); h.go(pg,'briefing')
    for i in range(5): time.sleep(2.2); h.shot(pg,f'/tmp/t/y{i}.png')
    pg.wait_for_function("document.querySelectorAll('#actions button').length===2",timeout=60000); time.sleep(1); h.shot(pg,'/tmp/t/x_b3.png')
    pg.locator('#actions button').last.click(); pg.wait_for_function("__g.station==='desk'&&__g.mode==='close'",timeout=60000); print('desk [ok]',errs)
os._exit(0)
