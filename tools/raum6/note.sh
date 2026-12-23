ids="$1"; export ATT=${ATT:-1}; export QZ=$(python3 -c "
import json;Q={q['id']:q for q in json.load(open('/home/claude/satino-training/questions.json'))}
b='$ids'.split();g=[i for i in ['1.4','2.1','3.1','4.4','5.1','5.2','3.5','2.3','1.2'] if i not in b][:12-len(b)];w=lambda q:[1,0,2,3,4][:len(q['o'])] if q['type'] in('match','order') else [2]
res=[{'id':i,'ok':False,'a':w(Q[i])} for i in b]+[{'id':i,'ok':True,'a':Q[i]['c']} for i in g]
print(json.dumps({'last':{'n':12-len(b),'pass':False,'res':res,'fresh':False},'told':True,'lock':$ATT>3,'note':{'on':True,'items':[{'id':i,'ok':False} for i in b]}}))"); cd /tmp/t; timeout 595 python3 ${SCR:-n6.py} fail 8 2>&1 | tail -30
