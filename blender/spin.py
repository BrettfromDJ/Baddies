"""Turntables: python spin.py SIZE SAMPLES name… Each charm turns once in 36 steps. Frame 0 matches the still picture."""
import sys; sys.path.insert(0,__file__.rsplit('/',1)[0] if '/' in __file__ else '.')
from kit import *; import charms as C
res,sm=int(sys.argv[1]),int(sys.argv[2])
for n in sys.argv[3:]:
    f,sc,r=C.ALL[n]; start(res,res,sc,sm); bpy.context.scene.render.use_persistent_data=True
    turn=empty((0,0,-.05 if n!='strawberry' else -.12)); f(empty((0,0,0),r,1,turn))
    for i in range(36): turn.rotation_euler=(0,0,math.radians(10*i)); shoot(f'spin/{n}-{i:02d}')
