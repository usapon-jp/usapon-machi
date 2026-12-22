# だるまうさぎ2ひき（福・寿）を うさぽんの絵から つくる。
#   Blender -b --python tools/daruma/build.py [-- <見本のとなりに おく 画像の場所>]
# 前が -y、上が z。からだの高さ（耳をのぞく）が 1。
import bpy,json,math,os,sys
from mathutils import Vector
from mathutils.geometry import delaunay_2d_cdt
HERE=os.path.dirname(os.path.abspath(__file__))
OUT=os.path.join(HERE,'..','..','shogatsu','props')
SHAPES=json.load(open(os.path.join(HERE,'shapes.json')))
PX=540
# 絵から はかった からだの はば（下からの高さ, 半分のはば）。単位は 絵の点
SIDE=[(0,0),(3,95),(12,140),(27,180),(50,216),(80,242),(110,259),(140,269),(170,272),(200,271),(230,266),(262,259),(300,249),(340,236),(380,222),(420,204),(455,182),(485,155),(510,122),(528,84),(537,44),(540,0)]
DEPTH=.93
LOOK={
  'fuku':{'middle':414,'floor':757,'body':0xf7f3ea,'face':0x8f8f9b,
    'eyes':[(354,399),(490,365)],'nose':[[(413,415),(440,432)],[(461,409),(440,432)],[(440,432),(447,455)]],
    'ears':[[(322,300),(296,238),(238,157),62],[(432,270),(430,205),(428,122),56]]},
  'kotobuki':{'middle':1138,'floor':748,'body':0xd8210f,'face':0x937660,
    'eyes':[(1058,373),(1200,404)],'nose':[[(1100,413),(1120,430)],[(1154,428),(1120,430)],[(1120,430),(1119,460)]],
    'ears':[[(1120,275),(1121,210),(1128,130),56],[(1225,305),(1252,245),(1303,166),62]]}
}
def half(z):
    h=max(0,min(540,z*PX))
    for (a,r),(b,s) in zip(SIDE,SIDE[1:]):
        if h<=b:
            t=(h-a)/(b-a);return (r+(s-r)*t)/PX
    return 0
# 折れ線を なめらかに: まわりの高さで ならす。底と てっぺんは 丸いまま
ROUND=[half(i/400) for i in range(401)]
for _ in range(60):ROUND=[ROUND[0]]+[(ROUND[i-1]+2*ROUND[i]+ROUND[i+1])/4 for i in range(1,400)]+[ROUND[400]]
def radius(z):
    t=max(0,min(399.999,z*400));i=int(t);return ROUND[i]+(ROUND[i+1]-ROUND[i])*(t-i)
def surface(x,z,lift=0):
    def at(x,z):
        r=max(.02,radius(z));return Vector((x,-DEPTH*r*math.sqrt(max(.0004,1-(x/r)**2)),z))
    p=at(x,z);e=.004
    n=(at(x+e,z)-at(x-e,z)).cross(at(x,z+e)-at(x,z-e)).normalized()
    if n.y>0:n=-n
    return p+n*lift,n
def lin(h):
    c=[((h>>s)&255)/255 for s in (16,8,0)];return [x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4 for x in c]+[1]
def mat(name,color,rough):
    m=bpy.data.materials.new(name);m.use_nodes=True
    b=next(n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value=lin(color);b.inputs['Roughness'].default_value=rough;return m
def add(name,verts,faces,material):
    d=bpy.data.meshes.new(name);d.from_pydata([tuple(v) for v in verts],[],faces);d.materials.append(material)
    for p in d.polygons:p.use_smooth=True
    d.validate();d.update()
    o=bpy.data.objects.new(name,d);bpy.context.collection.objects.link(o);return o
def rings(name,material,loops,cap=True):
    n=len(loops[0]);v=[p for l in loops for p in l];f=[]
    for i in range(len(loops)-1):
        for j in range(n):k=(j+1)%n;f.append((i*n+j,i*n+k,(i+1)*n+k,(i+1)*n+j))
    if cap:f+=[tuple(range(n))[::-1],tuple((len(loops)-1)*n+j for j in range(n))]
    return add(name,v,f,material)
def tube(name,material,points,thick,seg=10,closed=False):
    n=len(points);loops=[]
    for i,(p,normal) in enumerate(points):
        t=(points[(i+1)%n][0]-points[i-1][0]) if closed else (points[min(i+1,n-1)][0]-points[max(i-1,0)][0])
        t.normalize();s=t.cross(normal).normalized();up=s.cross(t)
        end=1 if closed else [.55,.9,1][min(i,n-1-i,2)]
        loops.append([p+(s*math.cos(a)+up*math.sin(a))*thick*end for a in [2*math.pi*j/seg for j in range(seg)]])
    if closed:loops.append(loops[0])
    return rings(name,material,loops,not closed)
def resample(line,step):
    pts=[Vector(p) for p in line];out=[];carry=0
    for a,b in zip(pts,pts[1:]+pts[:1]):
        d=(b-a).length;t=carry
        while t<d:out.append(a+(b-a)*(t/d));t+=step
        carry=t-d
    return out
def smooth(line,times):
    for _ in range(times):line=[(line[i-1]+2*line[i]+line[(i+1)%len(line)])/4 for i in range(len(line))]
    return line
def inside(p,line):
    c=False;j=len(line)-1
    for i in range(len(line)):
        a,b=line[i],line[j]
        if (a.y>p.y)!=(b.y>p.y) and p.x<(b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x:c=not c
        j=i
    return c
def edge_gap(p,line):
    best=9
    for a,b in zip(line,line[1:]+line[:1]):
        d=b-a;t=max(0,min(1,(p-a).dot(d)/max(1e-9,d.length_squared)));best=min(best,(p-a-d*t).length)
    return best
# 輪かくの中を こまかく わけて、からだの表面に そわせる
def patch(name,material,lines,grid,lift):
    points,edges=[],[]
    for l in lines:
        n=len(points);points+=l;edges+=[(n+i,n+(i+1)%len(l)) for i in range(len(l))]
    xs=[p.x for p in lines[0]];ys=[p.y for p in lines[0]]
    x=min(xs)
    while x<max(xs):
        y=min(ys)
        while y<max(ys):
            p=Vector((x,y))
            if inside(p,lines[0]) and not any(inside(p,h) for h in lines[1:]) and min(edge_gap(p,l) for l in lines)>grid*.45:points.append(p)
            y+=grid
        x+=grid
    v,_,f,*_=delaunay_2d_cdt(points,edges,[],0,1e-6)
    keep=[]
    for t in f:
        c=sum((v[i] for i in t),Vector((0,0)))/len(t)
        if inside(c,lines[0]) and not any(inside(c,h) for h in lines[1:]):keep.append(tuple(t))
    out=[]
    for p in v:
        d=min(edge_gap(p,l) for l in lines);out.append(surface(p.x,p.y,lift(d))[0])
    o=add(name,out,keep,material)
    if o.data.polygons and sum(p.normal.y for p in o.data.polygons)>0:o.data.flip_normals()
    return o
def ball(name,material,at,normal,size):
    up=Vector((0,0,1));side=up.cross(normal).normalized();up=normal.cross(side)
    loops=[]
    for i in range(1,12):
        a=math.pi*i/12;loops.append([at+side*(math.sin(a)*math.cos(b)*size[0])+up*(math.sin(a)*math.sin(b)*size[1])+normal*(math.cos(a)*size[2]) for b in [2*math.pi*j/20 for j in range(20)]])
    o=rings(name,material,loops);fix(o);return o
def fix(o):
    bpy.context.view_layer.objects.active=o;o.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.mesh.normals_make_consistent(inside=False);bpy.ops.object.mode_set(mode='OBJECT');o.select_set(False)
def ear(material,base,bend,tip,width,place):
    a,b,c=[Vector(place(p)) for p in (base,bend,tip)];loops=[];n=18
    for i in range(n+1):
        t=i/n;p=(a*(1-t)**2+b*2*t*(1-t)+c*t*t);d=((b-a)*(1-t)+(c-b)*t).normalized()
        # 絵の耳は 先が とがって すこし丸い
        w=width*1.22/PX*(1-t**1.7)**.62*(1-.12*t) if t<1 else 0
        w=max(w,.004);s=Vector((d.y,-d.x))
        loops.append([Vector((p.x+s.x*w*math.cos(q),.0+w*.62*math.sin(q),p.y+s.y*w*math.cos(q))) for q in [2*math.pi*j/22 for j in range(22)]])
    o=rings('ear',material,loops);fix(o);return o
def build(name):
    L=LOOK[name];place=lambda p:((p[0]-L['middle'])/PX,(L['floor']-p[1])/PX)
    body=mat('body',L['body'],.46);skin=mat('face',L['face'],.72);dark=mat('ink',0x2b2927,.25);gold=mat('gold',0xf6c21c,.34);shine=mat('shine',0xffffff,.2)
    loops=[]
    heights=[.010,.014,.022,.034,.05]+[.05+.90*i/34 for i in range(1,35)]+[.965,.978,.988,.995]
    for z in heights:
        r=max(.03,radius(z));loops.append([Vector((r*math.sin(a),-DEPTH*r*math.cos(a),max(.0,z-.010 if z<.05 else z))) for a in [2*math.pi*j/56 for j in range(56)]])
    made=[rings('body',body,loops)];fix(made[0])
    for e in L['ears']:made.append(ear(body,*e,place))
    line=smooth(resample([place(p) for p in SHAPES[name]['face']],.022),2)
    made.append(patch('face',skin,[line],.034,lambda d:.006+.036*(1-math.exp(-d*13))))
    # ずきんの ふち
    made.append(tube('rim',body,[surface(p.x,p.y,.010) for p in line],.026,12,True));fix(made[-1])
    for shape in SHAPES[name]['gold']:
        made.append(patch('gold',gold,[[Vector(place(p)) for p in l] for l in shape],.05,lambda d:.007))
    for p in L['eyes']:
        x,z=place(p);at,n=surface(x,z,.040);made.append(ball('eye',dark,at,n,(.031,.037,.018)))
        made.append(ball('shine',shine,at+n*.0145+Vector((-.004,0,.015)),n,(.0085,.0085,.005)))
    for a,b in L['nose']:
        a,b=Vector(place(a)),Vector(place(b))
        made.append(tube('nose',dark,[surface(*(a+(b-a)*t),.043) for t in (0,.15,.35,.6,.8,1)],.0125));fix(made[-1])
    bpy.ops.object.select_all(action='DESELECT')
    for o in made:o.select_set(True)
    bpy.context.view_layer.objects.active=made[0];bpy.ops.object.join();o=bpy.context.object;o.name='daruma-'+name;return o
def picture(path):
    s=bpy.context.scene
    for engine in ('BLENDER_EEVEE_NEXT','BLENDER_EEVEE'):
        try:s.render.engine=engine;break
        except TypeError:pass
    s.world=bpy.data.worlds.new('w');s.world.use_nodes=True
    b=next(n for n in s.world.node_tree.nodes if n.type=='BACKGROUND');b.inputs[0].default_value=(1,1,1,1);b.inputs[1].default_value=.75
    l=bpy.data.lights.new('sun','SUN');l.energy=2.2;l.angle=.5;lo=bpy.data.objects.new('sun',l);lo.rotation_euler=(.75,-.35,0);s.collection.objects.link(lo)
    c=bpy.data.cameras.new('c');c.type='ORTHO';c.ortho_scale=2.85;co=bpy.data.objects.new('c',c);s.collection.objects.link(co);s.camera=co
    s.view_settings.view_transform='Standard';s.render.resolution_x=1140;s.render.resolution_y=620
    for turn in (0,.7,3.14):
        for o in s.objects:
            if o.name.startswith('daruma'):o.rotation_euler=(0,0,turn)
        co.location=(0,-6,.62);co.rotation_euler=(math.pi/2,0,0);s.render.filepath=f'{path}_{int(turn*10)}.png';bpy.ops.render.render(write_still=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
for i,name in enumerate(LOOK):
    o=build(name);bpy.ops.object.select_all(action='DESELECT');o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=os.path.join(OUT,o.name+'.glb'),use_selection=True,export_format='GLB',export_apply=True,export_yup=True)
    print(o.name,len(o.data.vertices),len(o.data.polygons));o.location.x=(-.67,.67)[i]
if '--' in sys.argv:picture(sys.argv[sys.argv.index('--')+1])
