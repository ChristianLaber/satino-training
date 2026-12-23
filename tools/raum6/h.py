import asyncio, json, os, sys, time, functools, threading, http.server
from playwright.sync_api import sync_playwright
ROOT=os.environ.get('ROOT','/home/claude/satino-training')
EXPOSE='''
window.__g={get station(){return station},get mode(){return mode},get R(){return R},get player(){return player},get muted(){return muted},get cur(){return cur&&cur.id},
 click:(k)=>clickObject(k),PODS,podMeshes,OBJ,DSP,TWS,toStage,camera,scene,renderer,THREE,gsap,TWL,charMeshes,SV,flyTo,get closeClick(){return closeClick},ray,CALL_SIT,T,LP,MINIS,
 abort:()=>abortStation(), slot:(k)=>{const p=slotPos(k).clone().applyMatrix4(LIVE4.matrixWorld);return toStage(p)}, TWL4W:(o,l,h)=>TWL4.toW(o,l,h), towel:(id)=>{const t=TWS.items[TWS.items.length-1];const r=t.regions.find(q=>q.id===id);const u=(r.x+r.w/2)/TWL.CW,v=(r.y+r.h/2)/TWL.CH;const p=t.mesh.geometry.attributes.position;const i=Math.round(v*50)*11+Math.round(u*10);const q=new THREE.Vector3().fromBufferAttribute(p,i).applyMatrix4(t.mesh.matrixWorld);return toStage(q);}};
gsap.ticker.lagSmoothing(0);
{const _r=renderer.render.bind(renderer);window.__draw=0;0;renderer.render=(s,c)=>{if(window.__draw>0||renderer.getRenderTarget()){window.__draw--;_r(s,c);window.__drawn=(window.__drawn||0)+1;}else{s.updateMatrixWorld();c.updateMatrixWorld();}};}
'''
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(s,*a,**k): super().__init__(*a,directory=ROOT,**k)
    def log_message(s,*a): pass
    def do_GET(s):
        if s.path.split('?')[0]=='/main.js':
            b=open(ROOT+'/main.js',encoding='utf8').read()
            if os.environ.get('NORMAL'): b=b.replace('const REVIEW_MODE = true;','const REVIEW_MODE = false;')
            b=b.replace("if (window.satinoLoad) satinoLoad.started();","window.__e={get mode(){return mode},get R(){return R&&R.key},get done(){return ROOMS_BG.done},get player(){return player},scene,LAYERS,ROOMS,click:(k)=>{clickObject(k)},door:()=>{throughDoor()},toStage,THREE,gsap}; gsap.ticker.lagSmoothing(0); {const _r=renderer.render.bind(renderer);let n=0;renderer.render=(s,c)=>{if(renderer.getRenderTarget()||window.__draw>0||(n++%40)===0){if(window.__draw>0){window.__draw--;window.__drawn=(window.__drawn||0)+1}_r(s,c)}else{s.updateMatrixWorld();c.updateMatrixWorld()}}}\nif (window.satinoLoad) satinoLoad.started();")
            b=(b+(EXPOSE if not os.environ.get('EARLY') else '')).encode()
            s.send_response(200); s.send_header('Content-Type','text/javascript'); s.send_header('Content-Length',str(len(b))); s.end_headers(); s.wfile.write(b)
        else:
            sl=float(os.environ.get('SLOW','0'))
            if sl and ('models/' in s.path): time.sleep(sl)
            super().do_GET()
def start(W=1280,Ht=720,room='showroom',done=None,char='woman',wait_ready=True):
    srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),H); threading.Thread(target=srv.serve_forever,daemon=True).start()
    p=sync_playwright().start()
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'],executable_path='/usr/bin/google-chrome' if os.environ.get('GC') else None)
    c=b.new_context(viewport={'width':W,'height':Ht}); pg=c.new_page()
    errs=[]; pg.on('pageerror',lambda e: errs.append(str(e))); pg.on('console',lambda m: errs.append(m.text) if m.type=='error' else None)
    pg.on('requestfailed',lambda r: errs.append('FAIL '+r.url))
    pos={'showroom':None}
    save={'v':1,'char':char,'room':room,'pos':[0,0,0],'rooms':{},'card':[],'book':[]}
    pg.add_init_script('''window.__log=[];const _p=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(){const e={src:this.src.split('/').pop(),muted:this.muted,vol:this.volume,t:Math.round(performance.now())};__log.push(e);this.addEventListener('ended',()=>{e.end=Math.round(performance.now())},{once:true});this.addEventListener('error',()=>{e.err=1},{once:true});const r=_p.call(this);r.then(()=>e.ok=1,x=>e.rej=String(x));return r;};''')
    url=f'http://127.0.0.1:{srv.server_port}/index.html'
    return pg,url,errs,save,(b,p,srv)

def shot(pg,path):
    n=pg.evaluate("()=>{const n=window.__drawn||0;window.__draw=2;return n}"); pg.wait_for_function("n=>(window.__drawn||0)>=n+2",arg=n,timeout=60000); pg.screenshot(path=path,timeout=60000)
def enter(pg,url,save,errs):
    pg.goto(url); pg.evaluate("s=>localStorage.setItem('satino_progress_v1',JSON.stringify(s))",save); pg.reload()
    pg.wait_for_function("window.__g&&!document.getElementById('start').classList.contains('hidden')",timeout=240000)
    pg.click('#startbtn'); pg.wait_for_function("__g.mode==='room'",timeout=120000)
    pg.evaluate("()=>{const r=__g.R;__g.player.root.position.set(r.start[0],r.y,r.start[2])}")
def go(pg,k):
    pg.evaluate("k=>{__g.click(k)}",k); pg.wait_for_function("__g.mode==='close'",timeout=90000)
def log(pg): return pg.evaluate("__log.map(e=>[e.src,e.ok?'ok':e.rej||'?',e.end?Math.round((e.end-e.t)/100)/10:'-'].join(' '))")
def tap(pg,xy): # stage px -> viewport
    r=pg.evaluate("()=>{const b=document.querySelector('#stage').getBoundingClientRect();return [b.left,b.top,b.width/1920]}"); pg.mouse.move(r[0]+xy[0]*r[2],r[1]+xy[1]*r[2]); time.sleep(.15); pg.mouse.down(); time.sleep(.05); pg.mouse.up()
