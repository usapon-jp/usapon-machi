# 狛うさぎ（阿・吽）: フミオさんが選んだ見本画（Gemini、正面・横・後ろ・上）から。形は距離関数を なめらかに足して彫る。
# /Applications/Blender.app で:  blender -b -P tools/komausagi/build.py -- <出力フォルダ> [見本画]
# 1目もり = 見本画の 100px。y が上、z が前。うさぎの足もとが y=0。
import sys,math,os
import numpy as np, bpy, openvdb
from mathutils import Vector,Matrix
OUT=sys.argv[sys.argv.index('--')+1];os.makedirs(OUT,exist_ok=True)
STONE=np.array([.60,.605,.60]);RED=(.60,.022,.026);GOLD=(.66,.40,.06);DARK=(.022,.022,.026);LINE=(.13,.13,.135)

def ell(p,c,r,rz=0,rx=0):
    q=p-np.array(c)
    if rz:
        s,k=math.sin(-rz),math.cos(-rz);q=np.stack([q[...,0]*k-q[...,1]*s,q[...,0]*s+q[...,1]*k,q[...,2]],-1)
    if rx:
        s,k=math.sin(-rx),math.cos(-rx);q=np.stack([q[...,0],q[...,1]*k-q[...,2]*s,q[...,1]*s+q[...,2]*k],-1)
    r=np.array(r);a=np.linalg.norm(q/r,axis=-1);b=np.linalg.norm(q/r**2,axis=-1)
    return a*(a-1)/np.maximum(b,1e-6)
def cap(p,a,b,ra,rb):
    a,b=np.array(a),np.array(b);ab=b-a;t=np.clip(((p-a)@ab)/max(ab@ab,1e-9),0,1)
    return np.linalg.norm(p-a-t[...,None]*ab,axis=-1)-(ra+(rb-ra)*t)
def join(a,b,k):
    h=np.maximum(k-np.abs(a-b),0)/k;return np.minimum(a,b)-h*h*k*.25
def cut(a,b,k):return -join(-a,b,k)

# 体は 首(NECK)を そのままに、背を ひくく・横と前後に ふっくら
NECK=3.44;FAT=np.array([1.06,.88,1.04]);FLOOR=NECK*(1-FAT[1])
squash=lambda p:(p-[0,NECK,0])/FAT+[0,NECK,0]
def torso(p):
    return join(ell(p,(0,1.46,-.14),(2.38,1.72,1.94)),ell(p,(0,2.80,-.10),(1.76,1.52,1.46)),.6)
# 鼻の下の Y。口は 線を かかず、ふっくらした 口もとの 下の くぼみで 見せる（見本と同じ 彫り）
MOUTH_LINES=[[(s*.205*u,4.700+.145*u**1.15) for u in np.linspace(0,1,8)] for s in (-1,1)]+[[(0,4.700-.17*u) for u in np.linspace(0,1,5)]]
def smooth(x):x=np.clip(x,0,1);return x*x*(3-2*x)
# 口もとは 部品を つながず、顔の面を ふわっと 前へ 押し上げる（つなぎ目の 段が 出ない）。段は 口の まん中の 下だけ
# 口をあけた子（MOUTH）は あごを 落とさず、上くちびるを ふわっと 持ち上げて「わーっ」と 笑う
def omega(x):
    a=np.abs(x)
    if MOUTH:return 4.570-.082*np.sin(np.pi*np.clip(a/.40,0,1))+.07*smooth((a-.28)/.20)
    return 4.488-.105*np.sin(np.pi*np.clip(a/.50,0,1))+.10*np.clip(a-.50,0,1)
def swell(p):
    x,y=np.abs(p[...,0]),p[...,1];a=np.sqrt(x*x+.0006)
    lobe=np.exp(-(((a-.20)/.27)**2+((y-4.57-.065*MOUTH)/.26)**2)**1.15)
    low=np.exp(-((x/.62)**2+((y-4.66)/.36)**2))
    edge=smooth((y-omega(x))/(.055+.42*smooth((x-(.31 if MOUTH else .16))/.34))+.5)
    return (.05*low+(.125+.02*MOUTH)*lobe*edge)*smooth((p[...,2]-1.0)/.4)
def nose(p):
    # 鼻先も 押し上げ。上は おでこまで ゆっくり きえて、段は 下の V だけ
    x,y=np.abs(p[...,0]),p[...,1];t=y-4.92
    bump=np.exp(-((x/(.24+.20*smooth(t/.45)))**2+(t/np.where(t>0,.25,.215))**2)**1.2) # まるい 鼻先（とがらせない）
    return .115*bump*smooth((y-4.705-.68*np.sqrt(x*x+.0004))/(.14+.20*smooth((x-.13)/.16))+.5)*smooth((p[...,2]-1.0)/.4)
def gape(p):
    # 上が ひろく、下へ いくほど すぼまる 笑った口
    q=p.copy();q[...,0]=p[...,0]*(1+.13*smooth((4.50-p[...,1])/.36))
    return cut(ell(q,(0,4.52,2.10),(.325,.355,.25)),omega(p[...,0])+.012-p[...,1],.015)
# 鼻ペチャ: 鼻と口の 出っぱりを まとめて 低く する（1 で もとの高さ）
PECHA=float(os.environ.get('PECHA','.55'))
def flat(p):
    q=p.copy();q[...,2]=p[...,2]+(1/PECHA-1)*.05*np.logaddexp(0,(p[...,2]-1.92)/.05);return q
def ground(p):
    d=join(ell(p,(0,5.27,.10),(1.86,1.60,1.86)),ell(p,(0,4.38,.0),(1.92,1.07,1.66)),.55)
    # ふっくらした ほっぺ
    for s in (-1,1):d=join(d,ell(p,(s*1.10,4.36,.16),(.99,.82,1.16)),.60)
    # あごは ほっぺと ひとつづきの 丸い面。首ひもまで すき間なく つづき、下へ いくほど 後ろへ
    d=join(d,ell(p,(0,3.98,.12),(1.74,.70,1.50)),.50)
    d=join(d,ell(p,(0,4.12,1.02),(1.28,.62,.84)),.60)
    # 口もとの 土台は なだらかに。口をあけた子は ここを くりぬく
    d=join(d,ell(p,(0,4.64,1.42),(.80,.50,.58)),.62)
    d=join(d,cap(p,(0,5.10,1.50),(0,4.86,1.80),.36,.27),.40) # 鼻すじの 坂
    # 口の下は まっすぐ おりてから あごへ 丸まる（口もとより 前へは 出さない）
    d=join(d,ell(p,(0,4.07,1.36),(.88,.46,.67)),.36)
    return d
def face(p):
    p=flat(p)
    d=ground(p)-swell(p)-nose(p)
    if not MOUTH:return d
    g=gape(p);d=d-.032*np.exp(-((g-.035)/.05)**2)*smooth((4.47-p[...,1])/.20) # 下くちびるの ふち
    return cut(d,g,.045)
def crease(p):
    # 口の線の 影。はしへ いくほど うすく きえる
    x=np.abs(p[...,0]);return np.exp(-((p[...,1]-omega(x)+.004)/.030)**2)*(1-smooth((x-(.30 if MOUTH else .18))/(.12 if MOUTH else .24)))*(p[...,2]>1.5)
def surface(f,x,y):
    z=np.linspace(3,.2,1401);return z[np.argmax(f(np.stack([np.full(1401,x),np.full(1401,y),z],-1))<0)]
_lines=None
def line(p,first=0):
    # 顔の線までの 近さ（顔の前だけ 計算する）
    global _lines
    if _lines is None:_lines=[[(x,max(y,omega(0)+.03),surface(face,x,max(y,omega(0)+.03))+.012) for x,y in l] for l in MOUTH_LINES]
    out=np.full(p.shape[:-1],1.0);m=(np.abs(p[...,0])<.85)&(p[...,1]>4.1)&(p[...,1]<5.1)&(p[...,2]>1.2);q=p[m];d=np.full(len(q),1.0)
    for l in _lines[first:]:
        for a,b in zip(l,l[1:]):d=np.minimum(d,cap(q,a,b,0,0))
    out[m]=d;return out
def head(p,mouth):
    d=face(p)
    d=cut(d,line(p)-.012,.035)
    for s in (-1,1):
        # 耳は すこし後ろへ たおれて、くぼみは ななめ前の外がわ
        ear=ell(p,(s*.98,7.03,-.74),(.55,1.10,.54),-s*.26,-.26)
        ear=cut(ear,ell(p,(s*1.33,7.10,-.55),(.33,.82,.40),-s*.26,-.26),.07)
        d=join(d,ear,.22)
    return d
def body(p):
    d=torso(p)
    for s in (-1,1):
        arm=join(cap(p,(s*1.50,2.80,-.10),(s*1.64,2.42,.72),.56,.50),cap(p,(s*1.64,2.42,.72),(s*1.24,2.06,1.46),.50,.38),.15)
        arm=join(arm,ell(p,(s*1.20,2.02,1.52),(.42,.36,.33)),.10)
        for u in (-.23,0,.23):arm=join(arm,ell(p,(s*(1.17+u*.55),1.82+abs(u)*.12,1.66),(.12,.14,.13)),.09)
        d=join(d,arm,.14)
        leg=join(ell(p,(s*1.50,.74,.55),(.82,.80,1.15)),ell(p,(s*1.58,.80,1.55),(.57,.88,.42),-s*.24,.24),.30)
        d=join(d,leg,.38)
    d=join(d,ell(p,(0,.86,-2.16),(.60,.60,.54)),.06)
    return np.maximum(d,-p[...,1]+.02)
def stone(p,mouth):return join(body(squash(p))*.9,head(p,mouth),.22)
def bib(p):
    x,y,z=p[...,0],p[...,1],p[...,2]
    w=torso(squash(p))*.95;shell=np.maximum(w-.17-.035*np.cos(x*5.2)*np.clip((3.3-y),0,1.2),-(w-.03))
    side=np.abs(x)-1.30+.05*(y-2.3);low=2.06+.10*x*x-y
    return np.maximum(np.maximum(np.maximum(shell,side),low),np.maximum(y-3.45,.3-z))
def collar(p):
    x,y,z=p[...,0],p[...,1]-3.45+.12*p[...,2],p[...,2]-.02
    a=np.arctan2(z/1.50,x/1.74);e=np.stack([1.74*np.cos(a),1.50*np.sin(a)],-1)
    return np.sqrt((x-e[...,0])**2+(z-e[...,1])**2+(y*.72)**2)-.115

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
    if name=='stone':refine(o,f)
    paint(o,color,f);return o
def feature(p):
    # 口と鼻の 線までの 近さ
    x,y=np.abs(p[...,0]),p[...,1];d=np.minimum(line(p),np.hypot(y-omega(x),np.maximum(x-.46,0)));p=flat(p)
    return np.minimum(d,np.hypot(gape(p),ground(p)-swell(p))) if MOUTH else d # 口の ふち
def refine(o,f):
    # 口と鼻の 線に そって 面を こまかくし、もとの形に すいつける（線が カクカクしない）
    import bmesh
    b=bmesh.new();b.from_mesh(o.data);P=lambda vs:np.array([(v.co.x,v.co.z,-v.co.y) for v in vs])
    for near in (.30,.14,.065,.030):
        vs=[v for v in b.verts if abs(v.co.x)<.9 and 3.8<v.co.z<5.2 and v.co.y<-1.2];near_=set(v for v,d in zip(vs,feature(P(vs))) if d<near)
        n=len(b.verts);bmesh.ops.subdivide_edges(b,edges=[e for e in b.edges if e.verts[0] in near_ and e.verts[1] in near_],cuts=1,use_grid_fill=True)
        bmesh.ops.triangulate(b,faces=[t for t in b.faces if len(t.verts)>3])
        vs=[v for v in b.verts if abs(v.co.x)<.9 and 3.8<v.co.z<5.2 and v.co.y<-1.2];vs=[v for v,d in zip(vs,feature(P(vs))) if d<near*1.2]
        for _ in range(3):
            bmesh.ops.smooth_vert(b,verts=vs,factor=.35,use_axis_x=True,use_axis_y=True,use_axis_z=True);q=P(vs)
            for _ in range(3):
                d=f(q);g=np.stack([(f(q+h)-f(q-h))/.008 for h in np.eye(3)*.004],-1);q=q-np.clip(d/np.maximum((g*g).sum(-1),.2),-.05,.05)[:,None]*g
            for v,c in zip(vs,q):v.co=(c[0],-c[2],c[1])
    b.normal_update();b.to_mesh(o.data);b.free();o.data.update()
    d=o.modifiers.new('d','DECIMATE');d.ratio=min(1,23000/len(o.data.polygons));bpy.ops.object.modifier_apply(modifier='d') # 平らな所だけ へらす
def points(o):
    n=len(o.data.vertices);a=np.empty(n*3);o.data.vertices.foreach_get('co',a);a=a.reshape(-1,3);b=np.empty(n*3);o.data.vertices.foreach_get('normal',b);b=b.reshape(-1,3)
    return a[:,[0,2,1]]*[1,1,-1],b[:,[0,2,1]]*[1,1,-1]
def normals(p,f):
    # 光り方は 面ではなく もとの なめらかな形から（面を へらした むらが 出ない）
    g=np.stack([f(p+h)-f(p-h) for h in np.eye(3)*.008],-1);return g/np.maximum(np.linalg.norm(g,axis=-1,keepdims=True),1e-9)
def paint(o,color,f=None):
    for s in o.data.polygons:s.use_smooth=True
    p,n=points(o)
    if o.name.startswith('stone') and f is not None:n=normals(p,f);o.data.normals_split_custom_set_from_vertices((n[:,[0,2,1]]*[1,-1,1]).tolist())
    c=np.tile(np.array(color,float),(len(p),1))
    if o.name[:4] not in ('ston','base'):c/=.92
    if f is not None:
        # くぼみは すこし暗く
        ao=np.ones(len(p))
        for h,w in ((.12,.34),(.30,.40),(.65,.26)):ao-=w*np.clip(1-f(p+n*h)/h,0,1)
        c*=np.clip(ao,.35,1)[:,None]
        if o.name.startswith('stone') and MOUTH:c*=(1-(.48+.30*smooth((p[:,1]-4.20)/.24))*smooth((4.46-p[:,1])/.05)*(1-smooth((gape(flat(p))-.008)/.02)))[:,None]
        if o.name.startswith('stone'):c*=((1-.90*np.exp(-(line(p)/.026)**2))*(1-.90*crease(p)))[:,None]
    a=o.data.color_attributes.new('Color','FLOAT_COLOR','POINT');a.data.foreach_set('color',np.c_[np.clip(c,0,1),np.ones(len(p))].astype(np.float32).ravel())
    # 石のつぶは 小さな絵を 6方向から はる。石ではない所は 無地の角（.92）を ひろう
    uv=(o.data.uv_layers.get('UVMap') or o.data.uv_layers.new(name='UVMap')).data
    for face in o.data.polygons:
        ax=max(range(3),key=lambda i:abs(face.normal[i]));i,j=[k for k in range(3) if k!=ax]
        for l in face.loop_indices:
            v=o.data.vertices[o.data.loops[l].vertex_index].co
            uv[l].uv=(v[i]*.30+.5,v[j]*.30+.5) if o.name[:4] in ('ston','base') else (.01,.01)
    o.data.materials.clear();o.data.materials.append(MAT)
def solid(kind,name,c,s,color,**k):
    getattr(bpy.ops.mesh,kind)(location=(c[0],-c[2],c[1]),**k);o=bpy.context.object;o.name=name;o.scale=(s[0],s[2],s[1]);bpy.ops.object.transform_apply(location=True,rotation=True,scale=True);paint(o,color);return o
def tube(name,pts,r,color,f,lift=.012):
    # 正面から見た線を 石の表面に はりつける
    out=[]
    for x,y in pts:
        z=np.linspace(3,.2,561);d=f(np.stack([np.full(561,x),np.full(561,y),z],-1));out.append((x,y,z[np.argmax(d<0)]))
    cu=bpy.data.curves.new(name,'CURVE');cu.dimensions='3D';cu.bevel_depth=r;cu.bevel_resolution=1;cu.use_fill_caps=True
    s=cu.splines.new('POLY');s.points.add(len(out)-1)
    for i,(x,y,z) in enumerate(out):s.points[i].co=(x,-z-lift,y,1);s.points[i].radius=1 if 0<i<len(out)-1 else .45
    o=bpy.data.objects.new(name,cu);bpy.context.collection.objects.link(o)
    bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o;bpy.ops.object.convert(target='MESH');o=bpy.context.object;paint(o,color);return o

def granite(n=256):
    r=np.random.default_rng(3);k=np.fft.fftfreq(n);f=np.hypot(*np.meshgrid(k,k))
    def grain(size):
        a=np.fft.ifft2(np.fft.fft2(r.normal(size=(n,n)))*np.exp(-(f*size)**2)).real;return a/a.std()
    g=.92+.012*grain(9)+.022*grain(2.0);g=np.where(grain(2.4)>2.3,g*.74,g);g=np.where(grain(2.4)<-2.3,g*1.08,g);g[:10,:10]=.92
    im=bpy.data.images.new('granite',n,n);im.pixels.foreach_set(np.dstack([np.clip(g,0,1)]*3+[np.ones((n,n))]).astype(np.float32).ravel());im.file_format='PNG';im.pack();return im

def polished(n=128):
    # 目: みがいた黒い石。上のほうが ぼんやり にぶく光り、ふちは くぼみの影（点の ハイライトは 描かない）
    y,x=np.mgrid[0:n,0:n]/(n-1)*2-1;r=np.random.default_rng(5);k=np.fft.fftfreq(n);f=np.hypot(*np.meshgrid(k,k))
    def grain(size):
        a=np.fft.ifft2(np.fft.fft2(r.normal(size=(n,n)))*np.exp(-(f*size)**2)).real;return a/a.std()
    g=.135+.045*y+.34*np.exp(-((x/.62)**2+((y-.40)/.44)**2)**1.15)
    g*=1+.045*grain(1.6)+.05*grain(5);g=np.where(grain(2.2)>2.5,g*1.22,g)
    g*=1-.72*np.clip((np.hypot(x,y+.05)-.80)/.18,0,1)
    im=bpy.data.images.new('polished',n,n);im.pixels.foreach_set(np.dstack([g,g,g*1.05,np.ones((n,n))]).clip(0,1).astype(np.float32).ravel());im.file_format='PNG';im.pack();return im

WANT=os.environ.get('ONLY','').split(',') # 片方だけ・見る向きだけ 作る時
for mouth,name in ((0,'komausagi-un'),(1,'komausagi-a')):
    if WANT[0] not in ('',name[10:]):continue
    MOUTH=mouth;_lines=None
    bpy.ops.wm.read_factory_settings(use_empty=True)
    MAT=bpy.data.materials.new('komausagi');MAT.use_nodes=True
    nt=MAT.node_tree;bs=next(n for n in nt.nodes if n.type=='BSDF_PRINCIPLED');at=nt.nodes.new('ShaderNodeVertexColor');at.layer_name='Color';tx=nt.nodes.new('ShaderNodeTexImage');tx.image=granite();nt.links.new(tx.outputs[0],bs.inputs['Base Color']);bs.inputs['Roughness'].default_value=.75
    EYE=bpy.data.materials.new('eye');EYE.use_nodes=True;en=EYE.node_tree;eb=next(n for n in en.nodes if n.type=='BSDF_PRINCIPLED');et=en.nodes.new('ShaderNodeTexImage');et.image=polished();en.links.new(et.outputs[0],eb.inputs['Base Color']);eb.inputs['Roughness'].default_value=.45
    f=lambda p:stone(p,mouth)
    print('PROFILE',name,[(y,round(float(surface(face,0,y)),2)) for y in (4.9,4.6,4.4,4.2,4.0,3.8,3.6)])
    parts=[mesh('stone',f,(-2.9,.2,-3.0),(2.9,8.4,3.0),.036,10000,STONE),
        mesh('bib',bib,(-1.7,1.8,0),(1.7,3.7,2.5),.045,900,RED),mesh('collar',collar,(-2.1,3.0,-1.9),(2.1,3.9,1.9),.05,700,RED)]
    for s in (-1,1):
        # 目: 顔の丸みに そわせて はめこむ
        x,y=s*.86,5.07;ez=surface(f,x,y);e=.05;n=np.array([(surface(f,x-e,y)-surface(f,x+e,y))/(2*e),(surface(f,x,y-e)-surface(f,x,y+e))/(2*e),1.]);n[:2]*=.55;n/=np.linalg.norm(n)
        eye=solid('primitive_uv_sphere_add','eye',(0,0,0),(.192,.211,.13),(.92,.92,.92),segments=24,ring_count=14)
        for l in eye.data.loops:v=eye.data.vertices[l.vertex_index].co;eye.data.uv_layers.active.data[l.index].uv=(v.x/.192*.49+.5,v.z/.211*.49+.5)
        eye.data.materials.clear();eye.data.materials.append(EYE)
        eye.data.transform(Matrix.Rotation(-s*.30,4,'Y')) # たまご形の 上を すこし内がわへ
        eye.rotation_euler=(-math.asin(n[1]),0,math.atan2(n[0],n[2]));eye.location=(x+n[0]*.045,-(ez+n[2]*.045),y+n[1]*.045);parts.append(eye)
        for u in (-.15,.13):parts.append(tube('toe',[(s*(1.76+u)*FAT[0],NECK+(1.30+.055*k-NECK)*FAT[1]) for k in range(4)],.017,LINE,f))
        for u in (-.10,.10):parts.append(tube('finger',[(s*(1.17+u*.60)*FAT[0],NECK+(1.72+.06*k-NECK)*FAT[1]) for k in range(4)],.018,LINE,f))
    z=np.linspace(3,.2,561);bz=z[np.argmax(torso(squash(np.stack([np.full(561,0.),np.full(561,2.77),z],-1)))*.95<.17)]+.15
    parts+=[solid('primitive_uv_sphere_add','bell',(0,2.77,bz),(.33,.33,.33),GOLD,segments=18,ring_count=12),
        solid('primitive_torus_add','band',(0,2.82,bz),(1,1,1),(.86,.60,.16),major_radius=.33,minor_radius=.035,major_segments=20,minor_segments=6),
        solid('primitive_torus_add','ring',(0,3.13,bz-.03),(1,1,1),(.86,.60,.16),major_radius=.07,minor_radius=.025,major_segments=10,minor_segments=5,rotation=(math.pi/2,0,0)),
        solid('primitive_uv_sphere_add','hole',(0,2.66,bz+.285),(.06,.06,.035),DARK,segments=8,ring_count=6),
        solid('primitive_cube_add','slit',(0,2.57,bz+.255),(.018,.08,.025),DARK,size=2)]
    def back(x,y):
        z=np.linspace(-3,.2,561);return z[np.argmax(f(np.stack([np.full(561,x),np.full(561,y),z],-1))<0)]
    by=3.60;kz=back(0,3.45)-.12
    for s in (-1,1):
        loop=solid('primitive_uv_sphere_add','loop',(0,0,0),(.48,.23,.17),RED,segments=16,ring_count=10);loop.rotation_euler=(0,s*.50,0);loop.location=(s*.47,-(kz-.05),by-.24);parts.append(loop)
        ux,uy=s*.40,by-.68;tail=solid('primitive_cube_add','tail',(0,0,0),(.125,.42,.035),RED,size=2);tail.rotation_euler=(-.20,-s*.24,0);tail.location=(ux,-(back(ux,uy)-.05),uy);parts.append(tail)
    parts.append(solid('primitive_uv_sphere_add','knot',(0,by-.03,kz-.06),(.20,.21,.17),RED,segments=14,ring_count=8))
    base=solid('primitive_cube_add','base',(0,FLOOR-.54,0),(3.0,.55,3.0),STONE*.9,size=2)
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
    for view,pos,at,lens in (('front',(0,-24,5.2),3.35,85),('side',(17,-16,7.5),3.35,85),('face',(0,-24,5.2),4.8,165),('face2',(12,-20,6),4.8,165),('diag',(11.2,-20.6,7.2),4.75,165),('face3',(24,-1,5.2),4.8,165),('right',(24,0,5.2),3.35,85),('back',(0,24,5.2),3.35,85),('top',(0,-9,23),3.35,85)):
        if WANT[1:] and view not in WANT[1:]:continue
        sc.render.film_transparent=view=='right';ca.lens=lens;co.location=pos;co.rotation_euler=(Vector((0,0,at+(.3 if at<4 else 0)))-Vector(pos)).to_track_quat('-Z','Y').to_euler();sc.render.filepath=f'{OUT}/{name}-{view}.png';bpy.ops.render.render(write_still=True)
