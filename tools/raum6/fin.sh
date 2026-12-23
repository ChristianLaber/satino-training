set -e; cd /home/claude/r6; (. ./env.sh; python3 lm.py $1) ; /home/claude/gt/node_modules/.bin/gltf-transform meshopt studio_raw.glb studio.glb >/dev/null; cp studio.glb ../satino-training/models/studio.glb
python3 -c "
from PIL import Image; import numpy as np
a=Image.open('studio_lm.png').convert('RGB'); a.save('../satino-training/models/studio_lm.webp',quality=94,method=6); x=np.asarray(a); print(a.size,'mean',x[x.sum(2)>0].mean()/255,'clip',(x>=254).any(2).mean())"
ls -la ../satino-training/models/studio.glb ../satino-training/models/studio_lm.webp
