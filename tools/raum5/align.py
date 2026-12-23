import json,re,subprocess,sys
from pocketsphinx import Decoder
T=dict(re.findall(r'^(M5_\w+) = (.*)$',open('/home/claude/r5/src/texts5.py').read(),re.M))
X={'satino':'S AH T IY N OW','satino(2)':'S AE T IY N OW','hyginity':'HH AY JH IH N IH T IY','hyginity(2)':'HH IH JH IH N IH T IY','puresoft':'P Y UH R S AO F T','greengrow':'G R IY N G R OW','hicycle':'HH AY S AY K AH L','hiline':'HH AY L AY N','liquify':'L IH K W IH F AY','aptos':'AE P T AA S','favicon':'F AE V IH K AA N','colour':'K AH L ER','colours':'K AH L ER Z','coloured':'K AH L ER D','recognisable':'R EH K AH G N AY Z AH B AH L','fader':'F EY D ER','ampersand':'AE M P ER S AE N D','cliches':'K L IY SH EY Z','bureaucratic':'B Y UH R AH K R AE T IH K','hygiene':'HH AY JH IY N','dispensers':'D IH S P EH N S ER Z','typeface':'T AY P F EY S','tints':'T IH N T S','innovations':'IH N AH V EY SH AH N Z','studio':'S T UW D IY OW'}
D=Decoder(samprate=16000,loglevel='FATAL')
for w,p in X.items(): 
    try: D.add_word(w,p,True)
    except Exception as e: pass
R={}
for k,t in T.items():
    f=f'/home/claude/satino-training/audio/{k}.mp3'
    try: raw=subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','1','-ar','16000','-f','s16le','-'],capture_output=True,check=True).stdout
    except Exception: continue
    s=t.replace('&',' and ').replace('satino.com','satino dot com').replace('é','e').replace('’',"'"); W=[(m[0].lower().strip("'"),0) for m in re.finditer(r"[A-Za-z']+",s)]; words=[w for w,_ in W if w]; dur=len(raw)/32000
    miss=[w for w in words if D.lookup_word(w) is None]
    if miss: print(k,'unbekannt',miss)
    try:
        D.set_align_text(' '.join(words)); D.start_utt(); D.process_raw(raw,full_utt=True); D.end_utt()
        seg=[(re.sub(r'\(\d\)','',q.word),q.start_frame/100,q.end_frame/100) for q in D.seg() if q.word not in('<s>','</s>','<sil>','(NULL)') and not q.word.startswith('[')]
    except Exception as e: seg=[]; print(k,'FEHLER',e)
    ok=[q[0] for q in seg]==words; mx=max((b-a for _,a,b in seg),default=0); print(k,'dur',round(dur,2),'ok' if ok else 'ABWEICHUNG',len(seg),len(words),'erstes',seg[0][1] if seg else None,'Ende',seg[-1][2] if seg else None,'laengstes Wort',round(mx,2))
    R[k]={'dur':dur,'seg':seg}
json.dump(R,open('/home/claude/r5/align.json','w'))
