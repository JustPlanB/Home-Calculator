import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from lib import *
from human import build_human
from claude_cat import build_claude, build_cat
from rig import rig_human, rig_claude, rig_cat
import bpy
out=os.path.join(os.path.dirname(__file__),'..','assets','models')
for name,fn,rg in (('human',build_human,rig_human),('human_seated',lambda: build_human(seated=True),rig_human),('claude',build_claude,rig_claude),('cat',build_cat,rig_cat)):
    clear(); r=fn(); rg(r)
    bpy.ops.export_scene.gltf(filepath=os.path.abspath(os.path.join(out,name+'.glb')),export_format='GLB',export_apply=True,export_yup=True)
    print('OK',name)
