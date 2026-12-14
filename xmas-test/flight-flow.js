import * as T from 'three';

// A translucent strip below the course. Its lights are anchored to the town,
// so they sweep past the rider at the actual speed of travel, even on bends.
export function flightFlow(world,frame,length,calm){
  const group=new T.Group();
  world.add(group);
  const uniforms={travel:{value:0},push:{value:0},wind:{value:0},aspect:{value:1},scenery:{value:0}};
  function surface(pos,uv,index,vertexShader,fragmentShader){
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geo.setIndex(index);
    const mat=new T.ShaderMaterial({uniforms,vertexShader,fragmentShader,
      transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending});
    mat.forceSinglePass=true;
    const mesh=new T.Mesh(geo,mat);
    mesh.frustumCulled=false;
    group.add(mesh);
    return mesh;
  }
  const pos=[],uv=[],index=[];
  const count=Math.ceil(length*3);
  for(let i=0;i<=count;i++){
    const {p,right}=frame(i/count);
    for(const x of [-4.6,4.6]){
      pos.push(p.x+x*right.x,p.y-3.35,p.z+x*right.z);
      uv.push(x,length*i/count);
    }
    const j=2*i;
    if(i)index.push(j-2,j-1,j,j,j-1,j+1);
  }
  surface(pos,uv,index,`
    varying vec2 track;
    void main(){
      track=uv;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,`
    varying vec2 track;
    uniform float travel,push,scenery;
    void main(){
      float d=track.y-travel;
      float fade=smoothstep(-9.,-4.,d)*(1.-smoothstep(10.,23.,d));
      if(fade<=0.)discard;
      float x=abs(track.x);
      float edge=abs(x-3.85);
      float rim=1.-smoothstep(.01,.055+fwidth(x),edge);
      float glow=1.-smoothstep(0.,.68,edge);
      float bead=length(vec2(edge,mod(track.y,1.25)-.625));
      float light=1.-smoothstep(.04,.14,bead);
      float flare=1.-smoothstep(.0,.43,bead);
      float pulse=pow(.5+.5*cos(2.8*track.y),6.);
      vec3 ice=mix(vec3(.33,.78,1.),vec3(1.,.64,.25),push);
      vec3 c=ice*(rim*.46+glow*glow*(.22+.18*pulse))+
             vec3(1.,.84,.46)*(light+.46*flare*flare);
      // Alternating brush strokes give the eye nearby distance cues.
      float dash=fract((track.y+.55*x)/2.45);
      float stripe=1.-smoothstep(.025,.105,abs(x-3.24));
      float tip=smoothstep(.42,.94,dash)*(1.-smoothstep(.94,1.,dash));
      c+=ice*stripe*tip*(.52+.3*push);
      gl_FragColor=vec4(c,fade*(1.-.67*scenery));
    }`);
  // Peripheral snow passes in perspective. Keep the centre clear for aiming.
  if(!calm){
    const v=[],t=[],ix=[];
    for(let i=0;i<96;i++){
      const j=i*4;
      for(const [x,y] of [[-1,0],[1,0],[-1,1],[1,1]]){
        v.push(i*2.399963,(i*.41397)%1,(i*.37187)%1);
        t.push(x,y);
      }
      ix.push(j,j+1,j+2,j+2,j+1,j+3);
    }
    const snow=surface(v,t,ix,`
      uniform float wind,push,aspect;
      varying float opacity;
      varying vec2 streak;
      void main(){
        vec2 dir=vec2(cos(position.x),sin(position.x));
        float age=fract(wind*(.7+.55*position.z)+position.y);
        float r=.31+.96*age*age;
        vec2 p=dir*(r+uv.y*(.046+.18*push)*age*age);
        p+=vec2(-dir.y,dir.x)*uv.x*.004*vec2(1./aspect,1.);
        opacity=smoothstep(.12,.7,age)*(.52+.38*push)*(1.-smoothstep(.83,1.,age));
        streak=uv;
        gl_Position=vec4(p.x,p.y-.11,0.,1.);
      }`,`
      varying float opacity;
      varying vec2 streak;
      void main(){
        gl_FragColor=vec4(.8,.94,1.,opacity*(1.-abs(streak.x))*(1.-streak.y));
      }`);
    snow.material.depthTest=false;
    snow.renderOrder=10;
  }
  return {
    update(u,push,aspect,running,scenery=0){
      group.visible=running;
      uniforms.travel.value=u*length;
      uniforms.wind.value=u*length*.185;
      uniforms.push.value=push;
      uniforms.aspect.value=aspect;
      uniforms.scenery.value=scenery;
    },
    hide(){group.visible=false;},
    dispose(){for(const obj of group.children){obj.geometry.dispose();obj.material.dispose();}}
  };
}

// One draw call for all airborne sparkles. Fade as they get close to the lens.
export function sparkField(world){
  const geometry=new T.PlaneGeometry(1,1);
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
      varying vec2 ray;
      varying float strength;
      void main(){
        vec4 center=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
        strength=smoothstep(.8,3.8,-center.z);
        center.xy+=position.xy*instanceMatrix[0].x;
        gl_Position=projectionMatrix*center;
        ray=uv*2.-1.;
      }`,
    fragmentShader:`
      varying vec2 ray;
      varying float strength;
      void main(){
        vec2 p=abs(ray);
        float r=length(ray);
        float glow=pow(max(0.,1.-r),3.);
        float crossLight=(1.-smoothstep(.0,.12,min(p.x,p.y)))*max(0.,1.-r);
        gl_FragColor=vec4(1.,.72+.27*glow,.22+.77*glow,strength*(glow+crossLight));
      }`
  });
  const stars=new T.InstancedMesh(geometry,material,192);
  stars.frustumCulled=false;
  stars.instanceMatrix.setUsage(T.DynamicDrawUsage);
  stars.count=0;
  world.add(stars);
  const sparks=[],matrix=new T.Matrix4();
  return {
    add(p,v,life,size){sparks.push({p,v,life,size});},
    step(dt){
      stars.count=0;
      for(let i=sparks.length-1;i>=0;i--){
        const a=sparks[i];
        a.life-=dt;
        if(a.life<=0){sparks.splice(i,1);continue;}
        a.p.addScaledVector(a.v,dt);
        a.v.y-=dt*5;
        const r=a.size*Math.min(1,a.life*3.6);
        if(stars.count<stars.instanceMatrix.count)
          stars.setMatrixAt(stars.count++,matrix.makeScale(r,r,r).setPosition(a.p));
      }
      stars.instanceMatrix.needsUpdate=true;
    },
    hide(){stars.visible=false;},
    dispose(){stars.dispose();geometry.dispose();material.dispose();}
  };
}
