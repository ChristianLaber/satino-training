import bpy, bmesh, math
import numpy as np
from mathutils import Vector
bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene
bpy.ops.import_scene.gltf(filepath='truck_ai.glb')
o = [x for x in S.objects if x.type == 'MESH'][0]
bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
P = np.array([v.co[:] for v in o.data.vertices]); x, y, z = P.T
print('bbox', P.min(0), P.max(0))
hi = z > 0.40
y0, y1 = y[hi].min(), y[hi].max(); zt = z.max()
cabEnd = 'neg' if z[y < y.min() + 0.1].max() < z[y > y.max() - 0.1].max() else 'pos'
print('box y', y0, y1, 'top', zt, 'cab at', cabEnd)
band = hi & (y > y0 + 0.05) & (y < y1 - 0.05)
xL, xR = np.percentile(x[band], 1), np.percentile(x[band], 99)
print('box x', xL, xR)
# curtain bottom: lowest z of vertices on the side planes within the box length
side = (np.abs(x - xR) < 0.008) & (y > y0 + 0.05) & (y < y1 - 0.05)
zb = np.percentile(z[side], 2); print('curtain bottom', zb, 'n', side.sum())
cabTop = z[(y < y0 - 0.03) if cabEnd == 'neg' else (y > y1 + 0.03)].max(); print('cab top', cabTop)
open('dims.txt', 'w').write(repr(dict(y0=float(y0), y1=float(y1), zt=float(zt), zb=float(zb), xL=float(xL), xR=float(xR), cab=cabEnd, cabTop=float(cabTop))))
