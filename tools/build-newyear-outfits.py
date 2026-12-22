# お正月の きせかえ4つを つくる。
#   Blender -b --python tools/build-newyear-outfits.py
# ピヨ（assets/piyo.glb）の からだに 光線をあてて、表面に そわせている。Blender では 前が -y、上が z。
import bpy,os,math,random
from mathutils import Vector,Matrix
from mathutils.bvhtree import BVHTree
ROOT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','assets')
OUT=os.path.join(ROOT,'piyo-outfit','newyear')

def fresh():
    bpy.ops.wm.read_factory_settings(use_empty=True)
def load(path):
    before=set(bpy.data.objects);bpy.ops.import_scene.gltf(filepath=os.path.join(ROOT,path))
    return [o for o in bpy.data.objects if o not in before]
def world_tree(objects):
    v,f=[],[]
    for o in objects:
        if o.type!='MESH':continue
        n=len(v);v+=[o.matrix_world@p.co for p in o.data.vertices];f+=[[n+i for i in p.vertices] for p in o.data.polygons]
    return BVHTree.FromPolygons(v,f)
def piyo():
    # 読みこみが 骨の目じるしに つくる球は、骨の重みを もたない
    objects=load('piyo.glb');bpy.context.view_layer.update();tree=world_tree([o for o in objects if o.vertex_groups])
    for o in objects:bpy.data.objects.remove(o,do_unlink=True)
    return tree
def lin(h):
    c=[((h>>s)&255)/255 for s in (16,8,0)];return [x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4 for x in c]+[1]
MATS={}
def mat(name,color,rough=.85,metal=0):
    m=bpy.data.materials.new(name);m.use_nodes=True
    b=next(n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value=lin(color);b.inputs['Roughness'].default_value=rough;b.inputs['Metallic'].default_value=metal
    return m
def add(name,verts,faces,material,smooth=True):
    d=bpy.data.meshes.new(name);d.from_pydata([tuple(v) for v in verts],[],faces);d.materials.append(material)
    for p in d.polygons:p.use_smooth=smooth
    o=bpy.data.objects.new(name,d);bpy.context.collection.objects.link(o);d.update();return o
def ball(material,at,size,basis=None,seg=14,ring=9):
    v,f=[],[];B=basis or Matrix.Identity(3)
    for i in range(ring+1):
        a=math.pi*i/ring
        for j in range(seg):
            b=2*math.pi*j/seg;v.append(Vector(at)+B@Vector((math.sin(a)*math.cos(b)*size[0],math.sin(a)*math.sin(b)*size[1],math.cos(a)*size[2])))
    for i in range(ring):
        for j in range(seg):k=(j+1)%seg;f.append((i*seg+j,(i+1)*seg+j,(i+1)*seg+k,i*seg+k))
    return add('ball',v,f,material)
def tube(material,points,radius,seg=9,closed=False):
    P=[Vector(p) for p in points];n=len(P);v,f=[],[];up=None
    for i,p in enumerate(P):
        t=(P[(i+1)%n]-P[i-1]) if closed else (P[min(i+1,n-1)]-P[max(i-1,0)]);t.normalize()
        up=(up-t*up.dot(t)).normalized() if up else t.orthogonal().normalized()
        s=t.cross(up);r=radius(i/n if closed else i/(n-1)) if callable(radius) else radius
        for j in range(seg):a=2*math.pi*j/seg;v.append(p+(up*math.cos(a)+s*math.sin(a))*r)
    for i in range(n if closed else n-1):
        for j in range(seg):k=(j+1)%seg;q=(i+1)%n;f.append((i*seg+j,i*seg+k,q*seg+k,q*seg+j))
    if not closed:f+=[tuple(range(seg))[::-1],tuple((n-1)*seg+j for j in range(seg))]
    return add('tube',v,f,material)
# 高さ z の まわりを ひとまわり。angle=0 が 前
def outline(tree,height,gap,n=120,center=Vector((0,0,0))):
    r=[]
    for i in range(n):
        a=2*math.pi*i/n;d=Vector((math.sin(a),-math.cos(a),0));z=height(a) if callable(height) else height
        o=Vector((center.x,center.y,z));hit=tree.ray_cast(o+d*2,-d,2)
        r.append((hit[0]-o).length if hit[0] else .3)
    for _ in range(5):r=[(r[i-1]+2*r[i]+r[(i+1)%n])/4 for i in range(n)]
    def at(a,extra=0,dz=0):
        u=(a/(2*math.pi)*n)%n;i=int(u);q=r[i%n]+(r[(i+1)%n]-r[i%n])*(u-i)+gap+extra
        z=height(a) if callable(height) else height
        return Vector((center.x+math.sin(a)*q,center.y-math.cos(a)*q,z+dz))
    return at
def frame(normal,up=Vector((0,0,1))):
    n=normal.normalized();x=up.cross(n)
    if x.length<.01:x=Vector((1,0,0))
    x.normalize();y=n.cross(x);return Matrix((x,y,n)).transposed()
def flower(at,normal,size,petal,heart,turn=0,flat=.34,seg=12):
    B=frame(normal);o=[]
    for i in range(5):
        a=turn+i*2*math.pi/5;o.append(ball(petal,Vector(at)+B@Vector((math.sin(a)*size*.60,math.cos(a)*size*.60,size*.10)),(size*.50,size*.50,size*flat),B,seg,seg//2+1))
    o.append(ball(heart,Vector(at)+B@Vector((0,0,size*.34)),(size*.25,size*.25,size*.20),B,seg-2,seg//2))
    for i in range(5):
        a=turn+(i+.5)*2*math.pi/5;o.append(ball(heart,Vector(at)+B@Vector((math.sin(a)*size*.40,math.cos(a)*size*.40,size*.40)),(size*.075,)*3,B,6,4))
    return o
def join(objects,name):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objects:o.select_set(True)
    bpy.context.view_layer.objects.active=objects[0];bpy.ops.object.join();o=bpy.context.object;o.name=name;return o
def save(name):
    path=os.path.join(OUT,name+'.glb')
    bpy.ops.export_scene.gltf(filepath=path,export_format='GLB',export_yup=True,export_animations=False)
    print('SAVED',name,os.path.getsize(path)//1024,'KB')
def twist(at,strands,turns,width,thick,steps=260):
    out=[]
    for s,m in enumerate(strands):
        pts=[]
        for i in range(steps):
            a=2*math.pi*i/steps;p=a*turns+s*2*math.pi/len(strands);w=width(a) if callable(width) else width
            pts.append(at(a,math.cos(p)*w,math.sin(p)*w))
        out.append(tube(m,pts,(lambda t:thick(t*2*math.pi)) if callable(thick) else thick,9,True))
    return out

# 1. はれぎケープ: サンタケープの かたちに、うめの花と 金の ふちかざり
fresh();objects=load('piyo-outfit/santa-cape-wing-follow.glb');bpy.context.view_layer.update()
cape=[o for o in objects if o.type=='MESH' and o.data.vertices and o.vertex_groups];tree=world_tree(cape)
for m in bpy.data.materials:
    b=next((n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED'),None)
    if b and m.name.startswith('santa_red'):b.inputs['Base Color'].default_value=lin(0xc5304a)
    if b and m.name.startswith('santa_fur'):b.inputs['Base Color'].default_value=lin(0xfff4e4)
white,pink,gold=mat('ume_white',0xfff7f0),mat('ume_pink',0xf4a3b4),mat('gold',0xf0bd4e,.45)
random.seed(27);spots=[];made=[]
for z,count,shift in ((.27,11,0),(.375,10,.5),(.465,8,.1)):
    for i in range(count):
        a=2*math.pi*(i+shift)/count+random.uniform(-.07,.07);d=Vector((math.sin(a),-math.cos(a),0));hit=tree.ray_cast(Vector((0,0,z+random.uniform(-.012,.012)))+d*2,-d,2.2)
        if not hit[0] or hit[0].dot(d)<.18:continue
        n=hit[1] if hit[1].dot(d)>0 else -hit[1]
        big=(i+int(shift*2))%2==0;made+=flower(hit[0]+n*.001,n,.046 if big else .031,white if big else pink,gold,random.random()*2,.20,8)
print('flowers',len(made)//11)
deco=join(made,'ume pattern')
# 布の いちばん近い点と おなじ重みで うごく
from mathutils.kdtree import KDTree
source=max(cape,key=lambda o:len(o.data.vertices));kd=KDTree(sum(len(o.data.vertices) for o in cape));ref=[]
for o in cape:
    for v in o.data.vertices:kd.insert(o.matrix_world@v.co,len(ref));ref.append((o,v.index))
kd.balance()
for g in source.vertex_groups:deco.vertex_groups.new(name=g.name)
# 花は 1輪ずつ おなじ重みにして 形をくずさない
per=len(deco.data.vertices)//(len(made)//11)
for start in range(0,len(deco.data.vertices),per):
    ids=list(range(start,start+per));c=sum((deco.data.vertices[i].co for i in ids),Vector())/per
    o,i=ref[kd.find(c)[1]]
    for g in o.data.vertices[i].groups:deco.vertex_groups[o.vertex_groups[g.group].name].add(ids,g.weight,'REPLACE')
arm=next(o for o in bpy.data.objects if o.type=='ARMATURE')
M=deco.matrix_world.copy();deco.parent=arm;deco.matrix_world=M;deco.modifiers.new('Armature','ARMATURE').object=arm
save('haregi-cape')

# 2. しめなわの くびかざり
fresh();body=piyo()
for z in (.44,.48,.52,.56,.60,.64,.80,.86,.90):
    at=outline(body,z,0);print('BODY',z,[round((at(a)-Vector((0,0,z))).length,3) for a in (0,.785,1.57,2.36,3.14)])
rope,rope2,paper,red,orange,leaf,gold=mat('rope',0xe2c583),mat('rope_shade',0xcfaa62),mat('paper',0xfffdf8),mat('red',0xd3343b),mat('daidai',0xf49a2e,.6),mat('leaf',0x4f8a4c),mat('gold',0xf0bd4e,.45)
neck=outline(body,lambda a:.535-.065*math.cos(a),.026)
fat=lambda a:.55+.45*(.5+.5*math.cos(a))
parts=twist(neck,[rope,rope2,rope],19,lambda a:.021*fat(a)+.004,lambda a:.0265*fat(a)+.003)
for a,s in ((-.80,.9),(-.42,1),(.42,1),(.80,.9)):
    p=neck(a,.034,-.035);d=Vector((math.sin(a),-math.cos(a),.0));x=Vector((math.cos(a),math.sin(a),0))
    shape=[[(-.018,0),(.018,0),(.018,-.045),(-.018,-.045)],[(-.004,-.036),(.034,-.036),(.034,-.082),(-.004,-.082)],[(-.020,-.073),(.020,-.073),(.020,-.122),(-.020,-.122)]]
    for k,q in enumerate(shape):
        v=[p+x*u*s+Vector((0,0,w*s))+d*(.012+k*.004+t-w*.10) for t in (0,.005) for u,w in q]
        parts.append(add('shide',v,[(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],paper,False))
p=neck(0,.058,-.012);parts.append(ball(orange,p,(.052,.050,.047)))
for s in (-1,1):
    B=Matrix.Rotation(s*.75,3,'Y');parts.append(ball(leaf,p+Vector((s*.040,.010,.045)),(.018,.010,.042),B))
    B=Matrix.Rotation(-s*.55,3,'Y');parts.append(ball(red,p+Vector((s*.060,.010,-.020)),(.046,.017,.026),B))
    parts.append(ball(red,p+Vector((s*.030,.006,-.075)),(.015,.009,.046),Matrix.Rotation(-s*.35,3,'Y')))
parts.append(ball(leaf,p+Vector((0,0,.047)),(.012,.012,.009)))
join(parts,'shimenawa');save('shimenawa')

# 3. こうはく ねじりはちまき
fresh();body=piyo();red,white=mat('red',0xd3343b),mat('white',0xfffaf2)
band=outline(body,lambda a:.845-.025*math.cos(a),.014)
parts=twist(band,[red,white],15,.0165,.0245)
a=.62;p=band(a,.040);d=Vector((math.sin(a),-math.cos(a),.15)).normalized();B=frame(d)
parts.append(ball(red,p,(.040,.040,.032),B))
for s,m in ((-1,white),(1,red)):
    parts.append(tube(m,[p+B@Vector((s*(.02+.105*t),.012+.085*t-.02*t*t,.012+.022*math.sin(t*3.1))) for t in [i/10 for i in range(11)]],lambda t:.017+.016*math.sin(min(1,t*1.12)*math.pi*.62),10))
join(parts,'hachimaki');save('hachimaki')

# 4. うめの かみかざり
fresh();body=piyo();white,pink,rose,gold,leaf,red=mat('ume_white',0xfff7f0),mat('ume_pink',0xf7a9b8),mat('ume_rose',0xe4617c),mat('gold',0xf0bd4e,.45),mat('leaf',0x6a9a58),mat('cord_red',0xd3343b)
def surface(a,z):
    o=Vector((0,0,.72));d=(Vector((math.sin(a)*math.cos(z),-math.cos(a)*math.cos(z),math.sin(z)))).normalized();h=body.ray_cast(o+d*2,-d,2);n=h[1] if h[1].dot(d)>0 else -h[1];return h[0],(n+d).normalized()
parts=[]
for a,z,s,m,t in ((.98,.58,.098,rose,.2),(1.42,.40,.076,white,.6),(.72,.86,.066,pink,.9)):
    p,n=surface(a,z);parts+=flower(p+n*.012,n,s,m,gold,t,.36)
for a,z,r in ((1.30,.70,.7),(.66,.60,-.9),(1.20,.24,2.4)):
    p,n=surface(a,z);parts.append(ball(leaf,p+n*.012,(.024,.056,.012),frame(n)@Matrix.Rotation(r,3,'Z')))
p,n=surface(1.12,.30)
for i,m in enumerate((gold,red,gold)):
    parts.append(tube(m,[p+n*(.018+.050*math.sin(t*2.6))+Vector((.018*i-.018,.0,0))*(1+t)+Vector((.02*t,.02*t,-.17*t)) for t in [k/10 for k in range(11)]],.0055,7))
    q=p+n*(.018+.050*math.sin(2.6))+Vector((.018*i-.018,0,0))*2+Vector((.02,.02,-.17));parts.append(ball(m,q,(.013,)*3))
join(parts,'ume');save('ume')
