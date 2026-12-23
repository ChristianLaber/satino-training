import json,re
T=dict(re.findall(r'^(M5_\w+) = (.*)$',open('src/texts5.py').read(),re.M)); A=json.load(open('align.json')); s=open('src/room5.js').read(); C={}
def words(t): return [m[0].lower().strip("'") for m in re.finditer(r"[A-Za-z']+",t.replace('&',' and ').replace('satino.com','satino dot com').replace('é','e'))]
def add(k,p):
    i=len(words(T[k][:T[k].index(p)])); q=A[k]['seg'][i]; assert q[0]==words(p)[0],(k,p,q); C.setdefault(k,{})[p]=round(max(0,(q[1]-.12)/A[k]['dur']),4); print(k,p,q[1],'geschaetzt war',round(T[k].index(p)/len(T[k])*A[k]['dur'],2))
for blk in re.finditer(r"const id = '(M5_\w+)'(.*?)(?=const id = 'M5_|const SL_ID)",s,re.S):
    for p in re.findall(r"cueOf\(id, '([^']+)'\)",blk[2]): add(blk[1],p)
for n in ['PureSoft','GreenGrow','HiCycle','HiLine','Liquify','HYGINITY']: add('M5_LIT_COLOUR',n+' is')
new='const CUE5 = '+json.dumps(C)+'; // measured in the recordings (share of the length)\nconst cueOf = (id, word) => CUE5[id]?.[word] ?? Math.max('
s=re.sub(r'const CUE5 = .*\n','',s); s=s.replace('const cueOf = (id, word) => CUE5[id]?.[word] ?? Math.max(','const cueOf = (id, word) => Math.max('); assert s.count('const cueOf = (id, word) => Math.max(')==1
open('src/room5.js','w').write(s.replace('const cueOf = (id, word) => Math.max(',new))
