import sys,time,os,json
sys.path.insert(0,'/tmp/t'); import h
h.EXPOSE=h.EXPOSE.replace("window.__g={","window.__g={QZ,QS,NT,PRT,PST,TILES,wallSet,noteNew,noteGo,noteBack,qOf,DSK,qPos,N6,OBJ,ROOMS,QUIZ,cardPx,")
W=int(os.environ.get('W','1280'));H=W*9//16
pg,url,errs,save,x=h.start(W,H)
save['room']='studio'; save['quiz']=json.loads(os.environ.get('QZ','{}'))
h.enter(pg,url,save,errs)
print('entered',errs[:6])
for k in sys.argv[1].split(','):
    if k=='room': pg.evaluate("()=>{__g.player.root.position.set(5.6,3.35,-2.6);document.querySelector('#hint').style.visibility='hidden'}"); time.sleep(2); h.shot(pg,'/tmp/t/v_room.png'); continue
    pg.evaluate("()=>setTimeout(()=>0)"); 
    try: h.go(pg,k)
    except Exception as e: print('go fail',k,str(e)[:200],pg.evaluate("[__g.mode,__g.station]")); break
    pg.evaluate("document.querySelector('#hint').style.visibility=''"); time.sleep(2.5); h.shot(pg,f'/tmp/t/v_{k}.png'); print(k,errs)
    pg.evaluate("__g.abort()"); pg.wait_for_function("__g.mode==='room'",timeout=60000); time.sleep(2)
print(errs)
os._exit(0)
