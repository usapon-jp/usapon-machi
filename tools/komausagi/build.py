# 狛うさぎ（阿・吽）: フミオさんが選んだ見本画（Gemini）から。形は距離関数を なめらかに足して彫る。
# /Applications/Blender.app で:  blender -b -P tools/komausagi/build.py -- <出力フォルダ> [見本画]
# 1目もり = 見本画の 100px。y が上、z が前。うさぎの足もとが y=0。
import sys,math,os
import numpy as np, bpy, openvdb
from mathutils import Vector
OUT=sys.argv[sys.argv.index('--')+1];os.makedirs(OUT,exist_ok=True)
STONE=np.array([.66,.665,.655]);RED=(.60,.022,.026);GOLD=(.66,.40,.06);DARK=(.022,.022,.026);LINE=(.13,.13,.135)

def ell(p,c,r,rz=0,rx=0):
    q=p-np.array(c)
    if rz:
        s,k=math.sin(-rz),math.cos(-rz);q=np.stack([q[...,0]*k-q[...,1]*s,q[...,0]*s+q[...,1]*k,q[...,2]],-1)
    if rx:
        s,k=math.sin(-rx),math.cos(-rx);q=np.stack([q[...,0],q[...,1]*k-q[...,2]*s,q[...,1]*s+q[...,2]*k],-1)
    r=np.array(r);a=np.linalg.norm(q/r,axis=-1);b=np.linalg.norm(q/r**2,axis=-1)
    return a*(a-1)/np.maximum(b,1e-6)
def cap(p,a,b,ra,rb):
    a,b=np.array(a),np.array(b);ab=b-a;t=np.clip(((p-a)@ab)/(ab@ab),0,1)
    return np.linalg.norm(p-a-t[...,None]*ab,axis=-1)-(ra+(rb-ra)*t)
def join(a,b,k):
    h=np.maximum(k-np.abs(a-b),0)/k;return np.minimum(a,b)-h*h*k*.25
def cut(a,b,k):return -join(-a,b,k)

def torso(p):
    return join(ell(p,(0,1.42,-.15),(2.36,1.72,1.95)),ell(p,(0,2.80,-.08),(1.80,1.50,1.48)),.8)
def gape(p):return np.maximum(ell(p,(0,4.22,1.72),(.34,.44,.36)),p[...,1]-4.34+.10*np.abs(p[...,0]))
def head(p,mouth):
    d=join(ell(p,(0,5.22,-.05),(1.86,1.55,1.60)),ell(p,(0,4.36,.08),(2.10,1.16,1.70)),.6)
    for s in (-1,1):d=join(d,ell(p,(s*.30,4.52,1.70),(.43,.27,.34)),.12)
    d=join(d,ell(p,(0,4.90,1.80),(.21,.13,.18)),.08)
    if mouth:d=cut(d,gape(p),.05)
    for s in (-1,1):
        ear=ell(p,(s*.95,6.98,-.10),(.56,1.12,.38),-s*.25)
        ear=cut(ear,ell(p,(s*1.16,7.04,.26),(.27,.82,.32),-s*.25),.08)
        d=join(d,ear,.22)
    return d
def body(p):
    d=torso(p)
    for s in (-1,1):
        arm=join(cap(p,(s*1.50,2.95,.35),(s*1.60,2.05,1.15),.58,.50),cap(p,(s*1.60,2.05,1.15),(s*1.02,1.76,1.72),.50,.36),.15)
        arm=join(arm,ell(p,(s*1.0,1.74,1.76),(.43,.38,.33)),.10)
        for u in (-.23,0,.23):arm=join(arm,ell(p,(s*(.86+u*.55)-.0,1.50+abs(u)*.10,1.92),(.13,.17,.14)),.07)
        d=join(d,arm,.14)
        leg=join(ell(p,(s*1.62,.72,.95),(.78,.72,1.15)),ell(p,(s*1.60,.68,1.98),(.60,.80,.36),-s*.16,-.12),.22)
        for u in (-.33,-.11,.11,.33):leg=join(leg,ell(p,(s*1.73+u*1.05,1.37-abs(u)*.36-u*s*.14,2.06),(.165,.19,.24)),.035)
        d=join(d,leg,.20)
    return np.maximum(d,-p[...,1]+.02)
def stone(p,mouth):return join(body(p),head(p,mouth),.22)
def bib(p):
    x,y,z=p[...,0],p[...,1],p[...,2]
    shell=np.maximum(torso(p)-.17-.035*np.cos(x*5.2)*np.clip((3.3-y),0,1.2),-(torso(p)-.03))
    side=np.abs(x)-1.30+.05*(y-2.3);low=1.93+.10*x*x-y
    return np.maximum(np.maximum(np.maximum(shell,side),low),np.maximum(y-3.45,.3-z))
def collar(p):
    x,y,z=p[...,0],p[...,1]-3.44+.09*p[...,2],p[...,2]+.02
    a=np.arctan2(z/1.54,x/1.72);e=np.stack([1.72*np.cos(a),1.54*np.sin(a)],-1)
    return np.sqrt((x-e[...,0])**2+(z-e[...,1])**2+(y*.80)**2)-.16

def mesh(name,f,lo,hi,h,faces,color):
    lo,hi=np.array(lo),np.array(hi);n=np.ceil((hi-lo)/h).astype(int)
    ax=[lo[i]+np.arange(n[i])*h for i in range(3)];P=np.stack(np.meshgrid(*ax,indexing='ij'),-1)
    g=openvdb.FloatGrid(1.0);g.copyFromArray(np.clip(f(P),-3*h,3*h).astype(np.float32))
    v,q=g.convertToQuads(0);v=v*h+lo
    m=bpy.data.meshes.new(name);m.from_pydata([(a,-c,b) for a,b,c in v],[],[tuple(int(i) for i in r) for r in q]);o=bpy.data.objects.new(name,m);bpy.context.collection.objects.link(o)
    bpy.context.view_layer.objects.active=o
    m.update()
    tri=len(m.polygons)*2
    if tri>faces:
        d=o.modifiers.new('d','DECIMATE');d.ratio=faces/tri;bpy.ops.object.modifier_apply(modifier='d')
    import bmesh
    b=bmesh.new();b.from_mesh(m);bmesh.ops.recalc_face_normals(b,faces=b.faces);b.to_mesh(m);b.free()
    paint(o,color,f);return o
def points(o):
    n=len(o.data.vertices);a=np.empty(n*3);o.data.vertices.foreach_get('co',a);a=a.reshape(-1,3);b=np.empty(n*3);o.data.vertices.foreach_get('normal',b);b=b.reshape(-1,3)
    return a[:,[0,2,1]]*[1,1,-1],b[:,[0,2,1]]*[1,1,-1]
def paint(o,color,f=None):
    for s in o.data.polygons:s.use_smooth=True
    p,n=points(o);c=np.tile(np.array(color,float),(len(p),1))
    if f is not None:
        # くぼみは すこし暗く
        ao=np.ones(len(p))
        for h,w in ((.12,.30),(.30,.30),(.65,.22)):ao-=w*np.clip(1-f(p+n*h)/h,0,1)
        c*=np.clip(ao,.35,1)[:,None]
        if o.name.startswith('stone') and MOUTH:c*=np.where(gape(p)<.05,.62,1)[:,None]
    a=o.data.color_attributes.new('Color','FLOAT_COLOR','POINT');a.data.foreach_set('color',np.c_[np.clip(c,0,1),np.ones(len(p))].astype(np.float32).ravel())
    # 石のつぶは 小さな絵を 6方向から はる。石ではない所は 白い角を ひろう
    uv=(o.data.uv_layers.get('UVMap') or o.data.uv_layers.new(name='UVMap')).data
    for face in o.data.polygons:
        ax=max(range(3),key=lambda i:abs(face.normal[i]));i,j=[k for k in range(3) if k!=ax]
        for l in face.loop_indices:
            v=o.data.vertices[o.data.loops[l].vertex_index].co
            uv[l].uv=(v[i]*.30+.5,v[j]*.30+.5) if o.name[:4] in ('ston','base') else (.01,.01)
    o.data.materials.clear();o.data.materials.append(MAT)
def solid(kind,name,c,s,color,**k):
    getattr(bpy.ops.mesh,kind)(location=(c[0],-c[2],c[1]),**k);o=bpy.context.object;o.name=name;o.scale=(s[0],s[2],s[1]);bpy.ops.object.transform_apply(location=True,rotation=True,scale=True);paint(o,color);return o
def tube(name,pts,r,color,f):
    # 正面から見た線を 石の表面に はりつける
    out=[]
    for x,y in pts:
        z=np.linspace(3,.2,561);d=f(np.stack([np.full(561,x),np.full(561,y),z],-1));out.append((x,y,z[np.argmax(d<0)]))
    cu=bpy.data.curves.new(name,'CURVE');cu.dimensions='3D';cu.bevel_depth=r;cu.bevel_resolution=1;cu.use_fill_caps=True
    s=cu.splines.new('POLY');s.points.add(len(out)-1)
    for i,(x,y,z) in enumerate(out):s.points[i].co=(x,-z+.012,y,1);s.points[i].radius=1 if 0<i<len(out)-1 else .45
    o=bpy.data.objects.new(name,cu);bpy.context.collection.objects.link(o)
    bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o;bpy.ops.object.convert(target='MESH');o=bpy.context.object;paint(o,color);return o

def granite(n=256):
    r=np.random.default_rng(3);k=np.fft.fftfreq(n);f=np.hypot(*np.meshgrid(k,k))
    def grain(size):
        a=np.fft.ifft2(np.fft.fft2(r.normal(size=(n,n)))*np.exp(-(f*size)**2)).real;return a/a.std()
    g=.92+.012*grain(9)+.022*grain(2.0);g=np.where(grain(2.4)>2.3,g*.74,g);g=np.where(grain(2.4)<-2.3,g*1.08,g);g[:10,:10]=1
    im=bpy.data.images.new('granite',n,n);im.pixels.foreach_set(np.dstack([np.clip(g,0,1)]*3+[np.ones((n,n))]).astype(np.float32).ravel());im.file_format='PNG';im.pack();return im

for mouth,name in ((0,'komausagi-un'),(1,'komausagi-a')):
    MOUTH=mouth
    bpy.ops.wm.read_factory_settings(use_empty=True)
    MAT=bpy.data.materials.new('komausagi');MAT.use_nodes=True
    nt=MAT.node_tree;bs=next(n for n in nt.nodes if n.type=='BSDF_PRINCIPLED');at=nt.nodes.new('ShaderNodeVertexColor');at.layer_name='Color';tx=nt.nodes.new('ShaderNodeTexImage');tx.image=granite();nt.links.new(tx.outputs[0],bs.inputs['Base Color']);bs.inputs['Roughness'].default_value=.75
    f=lambda p:stone(p,mouth)
    parts=[mesh('stone',f,(-2.7,-.2,-2.4),(2.7,8.4,2.8),.05,6400,STONE),
        mesh('bib',bib,(-1.7,1.7,0),(1.7,3.7,2.2),.045,900,RED),mesh('collar',collar,(-2.1,3.0,-1.9),(2.1,3.9,1.9),.05,700,RED)]
    for s in (-1,1):
        z=np.linspace(3,.2,561);d=f(np.stack([np.full(561,s*1.0),np.full(561,5.10),z],-1));ez=z[np.argmax(d<0)]
        parts.append(solid('primitive_uv_sphere_add','eye',(s*1.0,5.10,ez-.055),(.235,.255,.18),DARK,segments=16,ring_count=10))
        parts.append(solid('primitive_uv_sphere_add','glint',(s*1.0-.06,5.18,ez+.085),(.04,.04,.02),(.55,.55,.56),segments=8,ring_count=6))
        t=np.linspace(0,1,9);parts.append(tube('smile',[(s*(.0+.58*u),4.42-.13*math.sin(u*math.pi*.80)+.05*u) for u in t],.040,LINE,f))
        parts.append(tube('nose',[(s*.21*u,4.77+.15*u) for u in t],.034,LINE,f))
        for u in (-.23,0,.23):parts.append(tube('toe',[(s*1.73+u*1.0,1.24-abs(u)*.36-u*s*.14+.07*k) for k in range(4)],.020,LINE,f))
        for u in (-.10,.10):parts.append(tube('finger',[(s*(.88+u*.65),1.36+.08*k) for k in range(4)],.022,LINE,f))
    parts.append(tube('lip',[(0,4.77-.044*i) for i in range(9)],.034,LINE,f))
    z=np.linspace(3,.2,561);bz=z[np.argmax(torso(np.stack([np.full(561,0.),np.full(561,2.77),z],-1))<.17)]+.24
    parts+=[solid('primitive_uv_sphere_add','bell',(0,2.77,bz),(.33,.33,.33),GOLD,segments=18,ring_count=12),
        solid('primitive_torus_add','band',(0,2.82,bz),(1,1,1),(.86,.60,.16),major_radius=.33,minor_radius=.035,major_segments=20,minor_segments=6),
        solid('primitive_torus_add','ring',(0,3.13,bz-.03),(1,1,1),(.86,.60,.16),major_radius=.07,minor_radius=.025,major_segments=10,minor_segments=5,rotation=(math.pi/2,0,0)),
        solid('primitive_uv_sphere_add','hole',(0,2.66,bz+.285),(.06,.06,.05),DARK,segments=8,ring_count=6),
        solid('primitive_cube_add','slit',(0,2.55,bz+.245),(.018,.09,.05),DARK,size=2)]
    base=solid('primitive_cube_add','base',(0,-.54,.05),(3.0,.55,2.75),STONE*.9,size=2)
    m=base.modifiers.new('b','BEVEL');m.width=.09;m.segments=2;bpy.context.view_layer.objects.active=base;bpy.ops.object.modifier_apply(modifier='b');paint(base,STONE*.9)
    for s in base.data.polygons:s.use_smooth=False
    parts.append(base)
    # うさぎの落ち影を 台座に
    bpy.ops.object.select_all(action='DESELECT')
    for o in parts:o.select_set(True)
    bpy.context.view_layer.objects.active=parts[0];bpy.ops.object.join();o=bpy.context.object;o.name=name
    o.data.calc_loop_triangles();print('TRIS',name,len(o.data.loop_triangles))
    bpy.ops.export_scene.gltf(filepath=f'{OUT}/{name}.glb',export_format='GLB',use_selection=True,export_yup=True,export_vertex_color='ACTIVE',export_image_format='JPEG',export_image_quality=80,export_draco_mesh_compression_enable=False)
    mx=nt.nodes.new('ShaderNodeMixRGB');mx.blend_type='MULTIPLY';mx.inputs[0].default_value=1;nt.links.new(tx.outputs[0],mx.inputs[1]);nt.links.new(at.outputs[0],mx.inputs[2]);nt.links.new(mx.outputs[0],bs.inputs['Base Color'])
    sc=bpy.context.scene;sc.render.engine='CYCLES';sc.cycles.samples=24;sc.cycles.use_denoising=True;sc.render.resolution_x=640;sc.render.resolution_y=760;sc.view_settings.view_transform='Standard'
    w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;next(n for n in w.node_tree.nodes if n.type=='BACKGROUND').inputs[0].default_value=(1,1,1,1);next(n for n in w.node_tree.nodes if n.type=='BACKGROUND').inputs[1].default_value=.62
    L=bpy.data.lights.new('s','SUN');L.energy=1.7;L.angle=.6;lo=bpy.data.objects.new('s',L);lo.rotation_euler=(.75,.25,.3);sc.collection.objects.link(lo)
    ca=bpy.data.cameras.new('c');co=bpy.data.objects.new('c',ca);sc.collection.objects.link(co);sc.camera=co;ca.lens=85
    for view,pos in (('front',(0,-24,5.2)),('side',(17,-16,7.5))):
        co.location=pos;co.rotation_euler=(Vector((0,0,3.35))-Vector(pos)).to_track_quat('-Z','Y').to_euler();sc.render.filepath=f'{OUT}/{name}-{view}.png';bpy.ops.render.render(write_still=True)
