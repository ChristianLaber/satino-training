set -e; cd /home/claude/r7; (. ./env.sh; python3 lm.py $1 dusk; python3 lm.py $2 night); /home/claude/gt/node_modules/.bin/gltf-transform meshopt terrace_raw.glb terrace.glb >/dev/null; cp terrace.glb ../satino-training/models/
python3 -c "
from PIL import Image; import numpy as np
for n in ('dusk','night'):
    a=Image.open(f'terrace_{n}.png').convert('RGB'); a.save(f'../satino-training/models/terrace_{n}.webp',quality=94,method=6); x=np.asarray(a); print(n,a.size,'mean',x[x.sum(2)>0].mean()/255,'clip',(x>=254).any(2).mean())"
ls -la ../satino-training/models/terrace*
