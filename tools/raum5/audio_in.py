import subprocess,re,glob,json
OUT='/home/claude/satino-training/audio/'
def lufs(f):
    e=subprocess.run(['ffmpeg','-hide_banner','-i',f,'-af','ebur128=peak=true','-f','null','-'],capture_output=True,text=True).stderr; s=e[e.rindex('Summary'):]
    return float(re.search(r'I:\s+(-?[\d.]+)',s)[1]),float(re.search(r'Peak:\s+(-?[\d.]+)',s)[1])
for f in sorted(glob.glob('/mnt/user-data/uploads/*-M5_*.mp3')):
    k=f.split('-')[-1]; i,_=lufs(f)
    subprocess.run(['ffmpeg','-y','-v','error','-i',f,'-af',f'volume={-18.9-i:.2f}dB,aresample=176400,alimiter=limit=0.89:attack=3:release=60:level=false,aresample=44100','-ac','1','-ar','44100','-b:a','128k','-map_metadata','-1',OUT+k],check=True); print(k,i,'->',lufs(OUT+k))
