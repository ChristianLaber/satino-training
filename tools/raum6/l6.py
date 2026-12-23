import os; src=open('/tmp/t/p6.py').read(); a=src.index("h.go(pg,'desk'); seen"); 
body=src[:a]+'''
time.sleep(2); S('many')
pg.evaluate("__g.click('desk')"); time.sleep(.8); S('locked'); print(pg.evaluate("[__g.mode,__g.station,document.querySelector('.nz .btn2').disabled]"))
for st,room in (('case','2.2'),('vitrines','3.2'),('wall','1.1')):
    i=pg.evaluate("id=>__g.QZ.note.items.findIndex(x=>x.id===id)",room); pg.locator('.nz .r').nth(i).click(); time.sleep(1.5); pg.wait_for_function("__g.mode==='room'",timeout=60000); time.sleep(1); h.go(pg,st); time.sleep(4); S('solved_'+st); pg.evaluate("__g.abort()"); pg.wait_for_function("__g.mode==='room'",timeout=60000); time.sleep(2)
pg.evaluate("()=>{__g.QZ.note.items.forEach(i=>i.ok=true)}"); i=0; pg.locator('.nz .r').nth(0).click(); time.sleep(3); print(pg.evaluate("document.querySelector('.nz .btn2').disabled")); pg.locator('.nz .btn2').click(); pg.wait_for_function("__g.mode==='room'&&__g.R.key==='studio'",timeout=60000); time.sleep(2); print(pg.evaluate("[__g.QZ.att,__g.QZ.lock]"))
pg.evaluate("()=>{const q=__g.QUIZ.find(q=>q.id==='4.2');__g.QZ.run={i:3,res:[{ok:true},{ok:false},{ok:true}],set:Array(12).fill({id:'4.2',o:[3,0,4,2,1],l:null})}}"); h.go(pg,'desk'); time.sleep(1); S('order'); print('ERR',errs); os._exit(0)
'''
exec(compile(body,'l6','exec'))
