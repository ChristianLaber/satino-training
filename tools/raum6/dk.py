import os; src=open('/tmp/t/p6.py').read(); a=src.index("h.go(pg,'desk'); seen"); 
exec(compile(src[:a]+"h.go(pg,'desk'); time.sleep(1.5); S('dk'); print(errs); os._exit(0)",'d','exec'))
