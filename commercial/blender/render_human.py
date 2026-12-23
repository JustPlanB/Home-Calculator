import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from human import *
view=sys.argv[sys.argv.index('--')+1] if '--' in sys.argv else 'full'
clear(); build_human(yaw=0.0 if view!='side' else math.pi/3)
prim('ico','floor','#2a2438',(0,0,-.01),(8,8,.01),r=1,sub=3)
if view=='head': setup_render('/tmp/blender/head.png',w=900,h=900,loc=(0.5,-2.2,1.62),look=(0,0,1.55),lens=60)
elif view=='side': setup_render('/tmp/blender/side.png',w=800,h=1200,loc=(1.2,-6.5,1.0),look=(0,0,.85),lens=55)
else: setup_render('/tmp/blender/human.png',w=800,h=1200,loc=(1.2,-6.5,1.0),look=(0,0,.85),lens=55)
render()
