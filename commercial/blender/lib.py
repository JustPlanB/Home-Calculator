# ابزارهای مدل‌سازی Blender (z بالا، سطح رو به -y). اجرا: blender -b -P blender/human.py
import bpy, bmesh, math, random
from mathutils import Vector
def hexc(h): h=h.lstrip('#'); return [pow(int(h[i:i+2],16)/255,2.2) for i in (0,2,4)]+[1]
_mats={}
def mat(hexs, rough=0.85):
    if hexs in _mats: return _mats[hexs]
    m=bpy.data.materials.new(hexs); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value=hexc(hexs); b.inputs['Roughness'].default_value=rough
    _mats[hexs]=m; return m
def clear():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    _mats.clear()
def obj_from_bm(bm, name, hexs, loc=(0,0,0), flat=True, bevel=0.0):
    me=bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o=bpy.data.objects.new(name,me); bpy.context.collection.objects.link(o)
    o.location=loc; o.data.materials.append(mat(hexs))
    if flat:
        for p in me.polygons: p.use_smooth=False
    if bevel:
        md=o.modifiers.new('bv','BEVEL'); md.width=bevel; md.segments=1; md.limit_method='ANGLE'
    return o
def prim(kind, name, hexs, loc=(0,0,0), scale=(1,1,1), rot=(0,0,0), bevel=0.0, jitter=0.0, seed=1, **kw):
    bm=bmesh.new()
    if kind=='cyl': bmesh.ops.create_cone(bm, cap_ends=True, segments=kw.get('seg',8), radius1=kw.get('r1',0.1), radius2=kw.get('r2',0.1), depth=kw.get('d',0.2))
    elif kind=='box': bmesh.ops.create_cube(bm, size=1.0)
    elif kind=='ico': bmesh.ops.create_icosphere(bm, subdivisions=kw.get('sub',2), radius=kw.get('r',0.1))
    elif kind=='cone': bmesh.ops.create_cone(bm, cap_ends=True, segments=kw.get('seg',3), radius1=kw.get('r1',0.05), radius2=0, depth=kw.get('d',0.1))
    if jitter:
        rnd=random.Random(seed); cache={}
        for v in bm.verts:
            k=(round(v.co.x,4),round(v.co.y,4),round(v.co.z,4))
            if k not in cache: cache[k]=Vector([(rnd.random()-.5)*jitter for _ in range(3)])
            v.co+=cache[k]
    o=obj_from_bm(bm,name,hexs,loc,bevel=bevel); o.scale=scale; o.rotation_euler=rot; return o
def setup_render(path, w=1080, h=1920, loc=(0,-6,1.2), look=(0,0,0.9), lens=60, samples=48, bg='#1a1d3a'):
    s=bpy.context.scene; s.render.engine='CYCLES'; s.cycles.samples=samples; s.cycles.device='CPU'
    s.cycles.use_denoising=False; s.render.resolution_x=w; s.render.resolution_y=h; s.render.filepath=path
    s.view_settings.view_transform='Standard'
    wd=bpy.data.worlds.new('w'); s.world=wd; wd.use_nodes=True; n=wd.node_tree.nodes['Background']; n.inputs[0].default_value=hexc(bg); n.inputs[1].default_value=1.0
    def light(kind,loc_,energy,color,size=3):
        l=bpy.data.lights.new('l',kind); l.energy=energy; l.color=color
        if kind=='AREA': l.size=size
        if kind=='SUN': l.angle=0.3
        o=bpy.data.objects.new('l',l); bpy.context.collection.objects.link(o); o.location=loc_; return o
    k=light('AREA',(3,-4,5),600,(1,.92,.82),4); r=light('AREA',(-4,2,3),300,(.5,.65,1),4); f=light('AREA',(-2,-5,2),250,(1,1,1),5)
    for l in (k,r,f):
        d=(Vector(look)-l.location); l.rotation_euler=d.to_track_quat('-Z','Y').to_euler()
    c=bpy.data.cameras.new('c'); c.lens=lens; co=bpy.data.objects.new('c',c); bpy.context.collection.objects.link(co); co.location=loc
    co.rotation_euler=(Vector(look)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); s.camera=co
def render(): bpy.ops.render.render(write_still=True)
