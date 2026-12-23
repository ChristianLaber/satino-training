import json,re,subprocess,glob
from pocketsphinx import Decoder
OUT='/home/claude/satino-training/audio/'
T={**json.load(open('/home/claude/r6/src/texts6.json')),**json.load(open('/home/claude/r7/src/texts7.json'))}
T['M0_PLAN_02']="Each room ends with a short knowledge check. In the Design Studio you take the final test: twelve questions, and you need eighty per cent to pass. You have four attempts."
def lufs(f):
    e=subprocess.run(['ffmpeg','-hide_banner','-i',f,'-af','ebur128=peak=true','-f','null','-'],capture_output=True,text=True).stderr; s=e[e.rindex('Summary'):]
    return float(re.search(r'I:\s+(-?[\d.]+)',s)[1]),float(re.search(r'Peak:\s+(-?[\d.]+)',s)[1])
D=Decoder(samprate=16000,loglevel='FATAL')
for w,p in {'satino':'S AH T IY N OW','satino(2)':'S AE T IY N OW','hygiene':'HH AY JH IY N','terrace':'T EH R AH S','mailbox':'M EY L B AA K S','studio':'S T UW D IY OW'}.items():
    try: D.add_word(w,p,True)
    except Exception: pass
R={}; F=sorted(glob.glob('/mnt/user-data/uploads/*-M[067]_*.mp3')); keys=[]
for f in F:
    k=f.split('-')[-1][:-4]
    if k not in T or not re.match(r'M0_PLAN_02|M[67]_',k): continue
    keys.append(k); raw=subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','1','-ar','16000','-f','s16le','-'],capture_output=True,check=True).stdout
    words=[m[0].lower().strip("'") for m in re.finditer(r"[A-Za-z']+",T[k].replace('’',"'"))]; dur=len(raw)/32000; miss=[w for w in words if D.lookup_word(w) is None]
    if miss: print(k,'unbekannt',miss)
    try:
        D.set_align_text(' '.join(words)); D.start_utt(); D.process_raw(raw,full_utt=True); D.end_utt()
        seg=[(re.sub(r'\(\d\)','',q.word),q.start_frame/100,q.end_frame/100) for q in D.seg() if q.word not in('<s>','</s>','<sil>','(NULL)') and not q.word.startswith('[')]
    except Exception as e: seg=[]; print(k,'FEHLER',e)
    ok=[q[0] for q in seg]==words; i,_=lufs(f)
    subprocess.run(['ffmpeg','-y','-v','error','-i',f,'-af',f'volume={-18.9-i:.2f}dB,aresample=176400,alimiter=limit=0.89:attack=3:release=60:level=false,aresample=44100','-ac','1','-ar','44100','-b:a','128k','-map_metadata','-1',OUT+k+'.mp3'],check=True)
    print(k,'dur',round(dur,2),'ok' if ok else 'ABWEICHUNG %d/%d'%(len(seg),len(words)),'Start',seg[0][1] if seg else None,'Ende',seg[-1][2] if seg else None,'max Wort',round(max((b-a for _,a,b in seg),default=0),2),i,'->',lufs(OUT+k+'.mp3')); R[k]={'dur':dur,'seg':seg}
json.dump(R,open('align.json','w')); print(len(keys),sorted({k for k in T if re.match(r'M6_(ROOM|BRF|TEST|PASS|FAIL|RETRY)_0\d$|M7_(ROOM|CARD|END)_0\d$',k)}-set(keys)))
