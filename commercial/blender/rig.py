# اسکلت سخت (rigid) برای کارکترها: هر قطعه به یک استخوان وصل می‌شود (سبک کم‌چندضلعی، بدون تغییر شکل)
# هیچ هندسه‌ای تغییر نمی‌کند؛ فقط والد قطعه‌ها از «ریشه» به «استخوان» عوض می‌شود. محورها: z بالا، رو به -y.
import bpy, math
from mathutils import Vector, Matrix
def add_rig(root, name, bones, assign):
    """bones: {نام:(والد,(سر),(دم))} نسبت به ریشه؛ assign(obj)->نام استخوان"""
    rw=root.matrix_world.copy(); kids=list(root.children)
    arm_d=bpy.data.armatures.new(name+'_arm'); arm=bpy.data.objects.new(name+'_rig',arm_d)
    bpy.context.collection.objects.link(arm); arm.matrix_world=rw
    bpy.context.view_layer.objects.active=arm; arm.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT')
    eb={}
    todo=dict(bones)
    while todo:
        for n in list(todo):
            par,h,t=todo[n]
            if par and par not in eb: continue
            b=arm_d.edit_bones.new(n); b.head=Vector(h); b.tail=Vector(t)
            if par: b.parent=eb[par]
            eb[n]=b; del todo[n]
    bpy.ops.object.mode_set(mode='OBJECT')
    bpy.context.view_layer.update()
    for o in kids:
        bn=assign(o); mw=o.matrix_world.copy()
        o.parent=arm; o.parent_type='BONE'; o.parent_bone=bn
        pb=arm.pose.bones[bn]
        o.matrix_parent_inverse=(arm.matrix_world@pb.matrix@Matrix.Translation((0,pb.bone.length,0))).inverted()
        o.matrix_basis=mw   # موقعیت جهانی قطعه بدون تغییر
    root.hide_viewport=False
    return arm
def rig_human(root):
    p=root.matrix_world.translation; X,Y=p.x,p.y
    seated=any(o.name.split('.')[0]=='thigh' for o in root.children)
    lg=((lambda sx:((X+sx*.11,Y+.03,.54),(X+sx*.11,Y-.47,.54))) if seated else (lambda sx:((X+sx*.11,Y,.65),(X+sx*.11,Y,.05))))
    if seated: lgb={'thigh_L':('hips',(X-.11,Y+.03,.54),(X-.11,Y-.47,.54)),'thigh_R':('hips',(X+.11,Y+.03,.54),(X+.11,Y-.47,.54)),'shin_L':('thigh_L',(X-.11,Y-.47,.54),(X-.11,Y-.47,.05)),'shin_R':('thigh_R',(X+.11,Y-.47,.54),(X+.11,Y-.47,.05))}
    else: lgb={'leg_L':('hips',)+lg(-1),'leg_R':('hips',)+lg(1)}
    B={**lgb,'hips':(None,(X,Y,.70),(X,Y,.80)),'spine':('hips',(X,Y,.80),(X,Y,1.30)),'head':('spine',(X,Y,1.40),(X,Y,1.72)),
       'arm_L':('spine',(X-.295,Y,1.245),(X-.295,Y,.95)),'arm_R':('spine',(X+.295,Y,1.245),(X+.295,Y,.95))}
    def a(o):
        n=o.name.split('.')[0]; s=o.matrix_world.translation.x-X
        sd='R' if s>0 else 'L'
        if n in('thigh','knee'): return 'thigh_'+sd
        if n in('shin','shoe'): return 'shin_'+sd if seated else 'leg_'+sd
        if n=='leg': return 'leg_'+sd
        if n in('puff','yoke','pocket','zip','buff'): return 'spine'
        if n in('sleeve','shoulder','fist'): return 'arm_R' if s>0 else 'arm_L'
        return 'head'
    return add_rig(root,'human',B,a)
def rig_claude(root):
    p=root.matrix_world.translation; X,Y=p.x,p.y
    B={'root':(None,(X,Y,.05),(X,Y,.2)),'torso':('root',(X,Y,.3),(X,Y,.9)),
       'arm_R':('torso',(X+.5,Y,.6),(X+.8,Y,.6)),'arm_L':('torso',(X-.5,Y,.6),(X-.8,Y,.6))}
    def a(o):
        n=o.name.split('.')[0]
        if n in('leg','gap'): return 'root'
        if n=='arm': return 'arm_R' if o.matrix_world.translation.x-X>0 else 'arm_L'
        return 'torso'
    return add_rig(root,'claude',B,a)
def rig_cat(root):
    p=root.matrix_world.translation; X,Y=p.x,p.y
    B={'root':(None,(X,Y,.0),(X,Y,.1)),'body':('root',(X+.1,Y+.2,.25),(X+.1,Y+.05,.3)),
       'head':('body',(X-.12,Y-.2,.33),(X-.12,Y-.3,.33)),'tail':('body',(X+.3,Y+.45,.2),(X+.5,Y+.38,.2)),
       'lid_L':('head',(X-.195,Y-.388,.408),(X-.195,Y-.388,.342)),'lid_R':('head',(X-.045,Y-.388,.408),(X-.045,Y-.388,.342))}
    def a(o):
        n=o.name.split('.')[0]
        if n=='cushion': return 'root'
        if n in('body','paw'): return 'body'
        if n=='tail': return 'tail'
        if n=='lid': return 'lid_L' if o.matrix_world.translation.x-X<-.12 else 'lid_R'
        return 'head'
    return add_rig(root,'cat',B,a)
