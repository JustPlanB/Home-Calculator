import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from lib import *
import bpy, bmesh, math
from mathutils import Vector
FR,DK,TP='#e07838','#b84a24','#f0a074'
def build_claude(x=0,y=0,yaw=0,wave=True):
    objs=[]; A=objs.append
    for i,dx in enumerate((-.33,-.11,.11,.33)): A(prim('box','leg',DK if dx<0 else FR,(x+dx,y,.11),(.19,.42,.22),bevel=.012))
    A(prim('box','gap','#7d3418',(x,y,.235),(.96,.46,.03)))
    A(prim('box','body',FR,(x,y,.58),(1.0,.5,.66),bevel=.02))
    A(prim('box','top',TP,(x,y,.93),(1.0,.5,.04),bevel=.01))
    for s in (-1,1): A(prim('box','eye','#3a1a22',(x+s*.2,y-.255,.62),(.13,.02,.13)))
    for side,A in ((1,0.9),(-1,-0.1)):
        piv=Vector((x+side*.5,y,.6)); th=-A if side==1 else math.pi+A
        d=Vector((side*math.cos(A),0,math.sin(A)))
        o=prim('box','arm',FR,(0,0,0),(.2,.15,.15),bevel=.012); o.location=piv+d*.09; o.rotation_euler=(0,th,0); objs.append(o)
    root=bpy.data.objects.new('claude',None); bpy.context.collection.objects.link(root); root.location=(x,y,0)
    for o in objs: o.parent=root; o.matrix_parent_inverse=root.matrix_world.inverted()
    root.rotation_euler=(0,0,yaw); return root
def build_cat(x=0,y=0,yaw=0):
    objs=[]; A=objs.append; W1,W2='#d6d9ea','#e6e8f4'
    bm=bmesh.new(); bmesh.ops.create_cone(bm,cap_ends=True,segments=20,radius1=.64,radius2=.62,depth=.17)
    top=max(bm.faces,key=lambda f:f.calc_center_median().z)
    r=bmesh.ops.inset_region(bm,faces=[top],thickness=.14,depth=0)
    bmesh.ops.translate(bm,verts=top.verts,vec=(0,0,-.06))
    A(obj_from_bm(bm,'cushion','#efe0c6',(x,y,.085),bevel=.02))
    A(prim('ico','body',W1,(x+.1,y+.2,.33),(1.15,1.7,.8),r=.25,sub=1,jitter=.05,seed=5))
    A(prim('ico','head',W2,(x-.12,y-.2,.33),(1.2,1.0,.95),r=.17,sub=1,jitter=.03,seed=9))
    for s in (-1,1):
        A(prim('cone','ear',W1,(x-.12+s*.1,y-.21,.5),rot=(0,0,0),r1=.07,d=.12,seg=3))
        A(prim('cone','earin','#e9a2b8',(x-.12+s*.1,y-.235,.5),r1=.042,d=.085,seg=3))
        A(prim('box','eye','#3d9bff' if s<0 else '#e0a21c',(x-.12+s*.075,y-.375,.4),(.065,.012,.045)))
        A(prim('box','pupil','#15121a',(x-.12+s*.075,y-.38,.4),(.016,.012,.045)))
        A(prim('box','paw',W2,(x-.12+s*.09,y-.27,.2),(.08,.34,.06),bevel=.01))
    for s in (-1,1): A(prim('box','lid',W2,(x-.12+s*.075,y-.388,.405),(.082,.012,.066)))   # پلک: با استخوان lid_L/lid_R بسته/باز می‌شود
    A(prim('cone','nose','#ee8fae',(x-.12,y-.385,.35),rot=(math.pi/2,math.pi,0),r1=.022,d=.025,seg=3))
    # دم
    pts=[(x+.3,y+.45,.2),(x+.5,y+.38,.2),(x+.58,y+.15,.2),(x+.5,y-.08,.2),(x+.4,y-.14,.2)]
    # دم: یک تکه (لولهٔ چهارضلعی) که فقط نوکش کمی مخروطی است
    bm=bmesh.new(); rings=[]
    for i,c in enumerate(pts):
        a=pts[i-1] if i else c; b2=pts[i+1] if i<len(pts)-1 else c
        dx,dy=b2[0]-a[0],b2[1]-a[1]; n=math.hypot(dx,dy); vx,vy=-dy/n,dx/n
        rings.append([bm.verts.new((c[0]+.06*(math.sin(t)*vx),c[1]+.06*(math.sin(t)*vy),c[2]-.03+.06*math.cos(t))) for t in [k*math.pi/3 for k in range(6)]])
    for r0,r1 in zip(rings,rings[1:]):
        for k in range(6): bm.faces.new((r0[k],r0[(k+1)%6],r1[(k+1)%6],r1[k]))
    bm.faces.new(rings[0][::-1])
    lc=pts[-1]; dx,dy=lc[0]-pts[-2][0],lc[1]-pts[-2][1]; n=math.hypot(dx,dy)
    ap=bm.verts.new((lc[0]+dx/n*.1,lc[1]+dy/n*.1,lc[2]-.03))
    for k in range(6): bm.faces.new((rings[-1][k],rings[-1][(k+1)%6],ap))
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    A(obj_from_bm(bm,'tail',W1,(0,0,0)))
    for o in objs[1:-1]: o.location.z-=.03
    root=bpy.data.objects.new('cat',None); bpy.context.collection.objects.link(root); root.location=(x,y,0)
    for o in objs: o.parent=root; o.matrix_parent_inverse=root.matrix_world.inverted()
    root.rotation_euler=(0,0,yaw); return root
if __name__=='__main__':
    from human import build_human
    view=sys.argv[sys.argv.index('--')+1] if '--' in sys.argv else 'lineup'
    clear(); prim('ico','floor','#2a2438',(0,0,-.01),(8,8,.01),r=1,sub=3)
    if view=='lineup':
        build_human(-.7,0,.0); build_claude(.7,.3,-.3); build_cat(-.1,-1.1,0)
        setup_render('/tmp/blender/lineup.png',w=1080,h=1920,loc=(0.0,-5.6,1.1),look=(0.0,-0.2,.8),lens=28)
    elif view=='claude': build_claude(0,0,.45); setup_render('/tmp/blender/claude.png',w=900,h=700,loc=(1.5,-3.3,1.0),look=(0,0,.45),lens=50)
    else: build_cat(0,0,0); setup_render('/tmp/blender/cat.png',w=900,h=700,loc=(0.6,-2.3,1.2),look=(0,0,.3),lens=50)
    render()
