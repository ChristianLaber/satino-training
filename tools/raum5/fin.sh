set -e; cd /home/claude/r5; (. ./env.sh; python3 lm.py $1) ; /home/claude/gt/node_modules/.bin/gltf-transform meshopt story_raw.glb story.glb >/dev/null; cp story.glb ../satino-training/models/story.glb
python3 -c "
from PIL import Image; import numpy as np
a=Image.open('story_lm.png').convert('RGB'); a.save('../satino-training/models/story_lm.webp',quality=94,method=6); x=np.asarray(a); print(a.size,'mean',x[x.sum(2)>0].mean()/255,'clip',(x>=254).any(2).mean())"
ls -la ../satino-training/models/story.glb ../satino-training/models/story_lm.webp
