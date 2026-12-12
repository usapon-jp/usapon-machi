import * as T from 'three';

const tau=Math.PI*2,V=T.Vector3;
const honey=0xffb525,cream=0xffeb99,ruby=0xe51b45,berry=0x9b1231;

// Bake each design into a single indexed mesh shared by every copy on the course.
function model(build){
  const positions=[],normals=[],colors=[],finish=[],index=[];
  const p=new V(),n=new V(),m=new T.Matrix4(),nm=new T.Matrix3(),q=new T.Quaternion(),c=new T.Color();
  function add(geo,col,at,scale=[1,1,1],rot=[0,0,0],shine=.4){
    const {position,normal}=geo.attributes,base=positions.length/3;
    m.compose(p.fromArray(at),q.setFromEuler(new T.Euler(...rot)),n.fromArray(scale));
    nm.getNormalMatrix(m);c.setHex(col);
    for(let i=0;i<position.count;i++){
      p.fromBufferAttribute(position,i).applyMatrix4(m);
      n.fromBufferAttribute(normal,i).applyNormalMatrix(nm);
      positions.push(p.x,p.y,p.z);normals.push(n.x,n.y,n.z);
      colors.push(c.r,c.g,c.b);finish.push(shine);
    }
    for(let i=0;i<(geo.index?.count??position.count);i++)index.push(base+(geo.index?geo.index.getX(i):i));
  }
  const orb=new T.SphereGeometry(1,12,8);
  const ball=(color,at,scale,rot,shine)=>add(orb,color,at,scale,rot,shine);
  // Rounded edges on all six sides, including the corners of the lid.
  function box(col,at,w,h,d,r,rot,shine){
    const g=new T.BoxGeometry(w,h,d,4,4,4),{position,normal}=g.attributes;
    const a=new V(),b=new V(),half=new V(w/2,h/2,d/2),inner=half.clone().subScalar(r),min=inner.clone().negate();
    for(let i=0;i<position.count;i++){
      a.fromBufferAttribute(position,i);
      for(const k of ['x','y','z'])if(Math.abs(a[k])<half[k]*.75)a[k]=Math.sign(a[k])*inner[k];
      b.copy(a).clamp(min,inner);a.sub(b).normalize();b.addScaledVector(a,r);
      position.setXYZ(i,b.x,b.y,b.z);normal.setXYZ(i,a.x,a.y,a.z);
    }
    add(g,col,at,undefined,rot,shine);
  }
  function bow(y,size,col,knot,z=0){
    // Flat satin tape, curled back onto itself with a contrasting inner fold.
    for(const side of [-1,1]){
      const curve=new T.CatmullRomCurve3([[.02,.04],[.19,.22],[.34,.25],[.39,.14],[.31,.055],[.06,.04]].map(([x,h])=>new V(side*x*size,y+h*size,0)));
      const tape=new T.TubeGeometry(curve,24,(z ? .048 : .031)*size,10);
      tape.scale(1,1,z ? 2.1 : 3.2);
      add(tape,col,[0,0,z],undefined,undefined,.86);
      ball(col,[side*.19*size,y-.028*size,z+.014*size],[.235*size,(z ? .062 : .041)*size,.087*size],[0,0,-side*.29],.7);
    }
    ball(knot,[0,y+.055*size,z],[.114*size,.103*size,.127*size],undefined,.85);
  }
  build({add,ball,box,bow});
  const geo=new T.BufferGeometry();
  for(const [key,data] of Object.entries({position:positions,normal:normals,color:colors,finish}))
    geo.setAttribute(key,new T.Float32BufferAttribute(data,key==='finish'?1:3));
  geo.setIndex(index);
  return geo;
}

function present(gold){
  return model(({box,bow,add})=>{
    const ribbon=gold?0xfff6c3:cream;
    box(gold?0xffad0e:0xd91a46,[0,-.09,0],.83,.66,.83,.065);
    box(gold?0xce670b:berry,[0,.163,0],.84,.046,.84,.016);
    box(gold?0xffcd37:0xff4157,[0,.272,0],.9,.204,.9,.048);
    for(let i=0;i<2;i++){
      const rot=[0,i*Math.PI/2,0];
      box(ribbon,[0,-.11,0],.158,.634,.847,.017,rot,.73);
      box(ribbon,[0,.275+i*.002,0],.169,.216,.914,.018,rot,.73);
    }
    const diamond=new T.OctahedronGeometry(1);
    for(let i=0;i<4;i++)for(const side of [-1,1]){
      const a=i*Math.PI/2;
      const at=new V(side*.244,-.116,.418).applyAxisAngle(new V(0,1,0),a);
      add(diamond,cream,at.toArray(),[.055,.081,.014],[0,a,0],.85);
    }
    bow(.38,.96,gold?0xfff3b2:honey,gold?ruby:cream);
  });
}

function wreath({add,ball,bow}){
  const rim=(r,w,col,z)=>add(new T.TorusGeometry(r,w,8,80),col,[0,0,z]);
  rim(1.77,.151,0x075344,0);rim(1.609,.031,honey,.035);rim(1.954,.028,cream,0);
  const leaf=new T.SphereGeometry(1,7,4),pearl=new T.SphereGeometry(1,9,6);
  const at=(a,r,z)=>[Math.sin(a)*r,Math.cos(a)*r,z];
  for(let i=0;i<64;i++){
    const a=tau*i/64;
    for(const s of [-1,1]){
      add(leaf,[0x00825a,0x17ab76,0x106c52,0x43b982][(i+s+1)%4],
        at(a,1.77+s*.094,.089),[.203,.091,.083],[0,0,-a+s*.58],.09);
    }
    if(i%2===1)add(pearl,0xfff4b0,at(a,1.77,.167),[.044,.044,.044],undefined,1.25);
    if(i%4===0&&i!==0){
      const r=i%8===0 ? .124 : .101;
      add(pearl,i%8===0?ruby:honey,at(a,1.77,.177),[r,r,r],undefined,.96);
      if(i%8===0)for(const s of [-1,1])add(pearl,ruby,at(a+s*.091,1.835,.153),[.071,.071,.071],undefined,.69);
    }
  }
  bow(1.78,1.72,ruby,cream,.26);
  const bell=new T.LatheGeometry([[.02,.113],[.08,.083],[.106,.034],[.121,-.082],[.159,-.129],[.152,-.152],[0,-.152]].map(v=>new T.Vector2(...v)),20);
  for(const s of [-1,1]){
    add(bell,honey,[s*.147,1.638,.306],undefined,[.17,0,s*.38],.95);
    ball(0xe27413,[s*.207,1.489,.287],[.053,.066,.054]);
  }
}

function star({add,ball}){
  const shape=new T.Shape(),tips=[];
  for(let i=0;i<10;i++){
    const a=i*Math.PI/5,r=i%2 ? .29 : .637;
    tips.push(new T.Vector2(Math.sin(a)*r,Math.cos(a)*r));
  }
  tips.forEach((v,i)=>{
    const a=v.clone().lerp(tips[(i+9)%10],.16),b=v.clone().lerp(tips[(i+1)%10],.16);
    shape[i?'lineTo':'moveTo'](a.x,a.y);
    shape.quadraticCurveTo(v.x,v.y,b.x,b.y);
  });
  shape.closePath();
  add(new T.ExtrudeGeometry(shape,{curveSegments:4,depth:.13,bevelThickness:.11,bevelSize:.082,bevelSegments:5}),0xffc322,[0,0,-.065],undefined,undefined,.91);
  for(const s of [-1,1]){
    ball(0x542639,[s*.126,.036,.178],[.037,.064,.016],undefined,.05);
    ball(0xffffff,[s*.126-.009,.062,.195],[.012,.015,.006]);
    ball(0xff8157,[s*.209,-.05,.177],[.071,.038,.009],undefined,.1);
  }
  add(new T.TorusGeometry(.056,.013,6,12,Math.PI),0x632938,[0,-.045,.181],undefined,[0,0,Math.PI],.02);
}

function magnet({add,box,ball}){
  add(new T.TorusGeometry(.345,.159,16,32,Math.PI),ruby,[0,-.06,0],undefined,[0,0,Math.PI],.81);
  for(const s of [-1,1]){
    const x=s*.345;
    add(new T.CylinderGeometry(.159,.159,.304,16),ruby,[x,.091,0],undefined,undefined,.81);
    box(0xc6efff,[x,.363,0],.337,.282,.337,.051,undefined,.82);
    box(honey,[x,.237,0],.356,.077,.357,.029,undefined,.81);
    ball(0xff8892,[x-.054,.083,.15],[.013,.097,.009]);
  }
  add(new T.OctahedronGeometry(),cream,[0,.275,0],[.104,.177,.075],undefined,1.1);
}

// Soft camera-side key, warm rim and narrow lacquer highlight in the night sky.
export function treasures(){
  const shapes={ring:model(wreath),gift:present(false),gold:present(true),star:model(star),magnet:model(magnet)};
  const material=new T.ShaderMaterial({
    vertexColors:true,
    vertexShader:`
      attribute float finish;
      varying vec3 tint,axis;
      varying float gloss;
      void main(){
        tint=color;axis=normalMatrix*normal;gloss=finish;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec3 tint,axis;
      varying float gloss;
      void main(){
        vec3 n=normalize(axis);
        vec3 l=normalize(vec3(-.52,.81,.63));
        float light=max(dot(n,l),0.);
        float rim=pow(1.-clamp(n.z,0.,1.),3.);
        float spec=pow(max(dot(n,normalize(l+vec3(0.,0.,1.))),0.),42.);
        vec3 c=tint*(.49+.73*light+.14*n.y)+vec3(1.,.89,.62)*gloss*(1.3*spec+.34*rim);
        c+=max(0.,gloss-1.)*vec3(2.,1.6,.7);
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`
  });
  return {
    create(kind){return new T.Mesh(shapes[kind],material);},
    wrap(mesh,gold){mesh.geometry=gold?shapes.gold:shapes.gift;},
    dispose(){material.dispose();for(const g of Object.values(shapes))g.dispose();}
  };
}
