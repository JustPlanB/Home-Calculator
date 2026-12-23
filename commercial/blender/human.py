import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from lib import *
import bpy, bmesh, math
from mathutils import Vector
ORG,NAVY,LIME,BUFF,SK,HAIR='#e8441f','#1f3558','#c3dc2a','#4a93dc','#e3b08c','#3a2620'
def build_human(x=0, y=0, yaw=0, seated=False):
    objs=[]
    A=objs.append
    # پاها و کفش (ایستاده یا نشسته: ران افقی، ساق عمودی)
    for s in (-1,1):
        if not seated:
            A(prim('cyl','leg','#c3dc2a',(x+s*.11,y,.34),(1,0.95,1),bevel=.012,r1=.088,r2=.105,d=.62,seg=7))
            shoe=prim('box','shoe','#26262e',(x+s*.11,y-.05,.05),(.19,.36,.1),bevel=.018)
            yy=y-.05
        else:
            A(prim('cyl','thigh','#c3dc2a',(x+s*.11,y-.22,.54),bevel=.01,r1=.078,r2=.084,d=.5,seg=7,rot=(math.pi/2,0,0)))
            A(prim('ico','knee','#c3dc2a',(x+s*.11,y-.47,.54),r=.064,sub=1))   # مفصل زانوی ظریف
            A(prim('cyl','shin','#c3dc2a',(x+s*.11,y-.46,.28),bevel=.01,r1=.062,r2=.074,d=.52,seg=7))
            shoe=prim('box','shoe','#26262e',(x+s*.11,y-.5,.05),(.19,.36,.1),bevel=.018)
        bm=bmesh.new(); bm.from_mesh(shoe.data)
        for v in bm.verts:
            if v.co.y<0: v.co.x*=.7; v.co.z-=.15
        bm.to_mesh(shoe.data); bm.free(); A(shoe)
    # تن: کاپشن پفی (حلقه‌های روی هم) + یوک سرمه‌ای
    for i,z in enumerate((.72,.84,.96,1.08)):
        A(prim('cyl','puff',ORG,(x,y,z),(1,.66,1),bevel=.02,r1=.225 if i==0 else .23,r2=.235,d=.125,seg=10))
    A(prim('cyl','yoke',NAVY,(x,y,1.235),(1,.68,1),bevel=.02,r1=.245,r2=.25,d=.18,seg=10))
    for s in (-1,1): A(prim('box','pocket','#1a2c4c',(x+s*.1,y-.158,1.0),(.065,.02,.2)))
    A(prim('box','zip','#a82a12',(x,y-.16,.95),(.012,.02,.5)))
    A(prim('cyl','buff',BUFF,(x,y,1.37),(1,.9,1),bevel=.015,r1=.125,r2=.15,d=.075,seg=10))
    A(prim('cyl','neck',SK,(x,y,1.42),bevel=.01,r1=.065,r2=.07,d=.07,seg=7))
    # بازوها: آستین یک‌تکه با خم آرنج + شانهٔ گرد + مشت کوچک مثلثی
    for s in (-1,1):
        bm=bmesh.new(); bmesh.ops.create_cone(bm,cap_ends=True,segments=7,radius1=.064,radius2=.082,depth=.62)
        vert=[e for e in bm.edges if abs(e.verts[0].co.z-e.verts[1].co.z)>.3]
        bmesh.ops.subdivide_edges(bm,edges=vert,cuts=7)
        ze=0.0; th=.62   # آرنج در وسط آستین؛ ساعد به جلو (-y) خم می‌شود
        for v in bm.verts:
            if v.co.z<ze:
                dz=v.co.z-ze; yy=v.co.y
                v.co.y=yy*math.cos(th)+dz*math.sin(th)
                v.co.z=ze-yy*math.sin(th)+dz*math.cos(th)
                v.co.x+=s*dz*.3   # ساعد کمی به داخل
        o=obj_from_bm(bm,'sleeve',ORG,(x+s*.295,y,.94)); 
        md=o.modifiers.new('bv','BEVEL'); md.width=.012; md.segments=1; md.limit_method='ANGLE'; A(o)
        A(prim('ico','shoulder',ORG,(x+s*.295,y,1.245),(1,1,.9),r=.082,sub=2))
        A(prim('ico','fist',SK,(x+s*.202,y-.18,.66),(1,1,1),r=.058,sub=0,jitter=.025,seed=5+s))
    # سر: کرهٔ مثلثی، فک V
    bm=bmesh.new(); bmesh.ops.create_icosphere(bm,subdivisions=2,radius=.5)
    for v in bm.verts:
        v.co.x*=.4; v.co.y*=.38; v.co.z*=.36
        if v.co.z<0:
            t=min(1,-v.co.z/.18); v.co.x*=1-.1*t; v.co.y*=1-.05*t; v.co.z*=1+.08*t
    import random; rnd=random.Random(3)
    for v in bm.verts: v.co+=Vector([(rnd.random()-.5)*.012 for _ in range(3)])
    head=obj_from_bm(bm,'head',SK,(x,y,1.55)); A(head)
    # مو
    bm=bmesh.new(); bmesh.ops.create_icosphere(bm,subdivisions=2,radius=.5)
    for v in bm.verts: v.co.x*=.435; v.co.y*=.41; v.co.z*=.39; v.co.z+=.012
    dele=[f for f in bm.faces if not ((-f.calc_center_median().y>.07 and f.calc_center_median().z>.105) or (-f.calc_center_median().y<=.07 and f.calc_center_median().z>-.02))]
    bmesh.ops.delete(bm,geom=dele,context='FACES')
    rnd=random.Random(9)
    for v in bm.verts: v.co+=Vector([(rnd.random()-.5)*.02 for _ in range(3)])
    hair=obj_from_bm(bm,'hair',HAIR,(x,y,1.57)); A(hair)
    for dx,dz,r in ((-.1,.18,-.45),(0,.2,.05),(.1,.18,.5)): A(prim('cone','spike',HAIR,(x+dx,y,1.57+dz),rot=(0,r,0),r1=.035,d=.09,seg=4))
    for s in (-1,1):
        A(prim('ico','ear',SK,(x+s*.195,y,1.56),(.6,.8,1),r=.055,sub=1))
        A(prim('ico','eye','#111114',(x+s*.08,y-.178,1.575),(.85,.35,1.3),r=.03,sub=1))
        A(prim('box','brow','#2e2018',(x+s*.083,y-.172,1.64),(.095,.014,.02)))
    nose=prim('cone','nose',SK,(x,y-.19,1.53),rot=(math.pi/2,0,0),r1=.04,d=.09,seg=3); A(nose)
    A(prim('box','mouth','#c4705c',(x,y-.158,1.465),(.1,.012,.014)))
    root=bpy.data.objects.new('human',None); bpy.context.collection.objects.link(root); root.location=(x,y,0)
    for o in objs: o.parent=root; o.matrix_parent_inverse=root.matrix_world.inverted()
    root.rotation_euler=(0,0,yaw); return root
if __name__=='__main__':
    clear(); build_human()
    fl=prim('ico','floor','#2a2438',(0,0,-.01),(8,8,.01),r=1,sub=3); 
    setup_render('/tmp/blender/human.png',w=800,h=1200,loc=(1.2,-6.5,1.0),look=(0,0,.85),lens=55)
    render()
