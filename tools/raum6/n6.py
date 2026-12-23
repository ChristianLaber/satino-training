import sys,os; src=open('/tmp/t/p6.py').read(); a=src.index("h.go(pg,'desk'); seen"); b=src.index("    print(pg.evaluate(\"[__g.QZ.note,"); body=src[:a]+"seenr=set()\ntime.sleep(2);S('room6')\n"+"\n".join(l[4:] if l.startswith('    ') else l for l in src[b:].split("\n"))
exec(compile(body,'n6','exec'))
