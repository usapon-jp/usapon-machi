import * as T from 'three';
import {canWalk, pavedPaths, tree} from './layout.js';

// Sparkling stardust trail along the town's paved paths: guides Piyo from her feet
// around obstacles (like the giant tree) to a target door or waiting Santa.
function starTexture(){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=64;
  const g=canvas.getContext('2d');
  const glow=g.createRadialGradient(32,32,0,32,32,32);
  glow.addColorStop(0,'rgba(255,255,255,1)');
  glow.addColorStop(.28,'rgba(255,238,176,.85)');
  glow.addColorStop(.65,'rgba(255,204,102,.25)');
  glow.addColorStop(1,'rgba(255,204,102,0)');
  g.fillStyle=glow;g.fillRect(0,0,64,64);
  g.fillStyle='#fffef6';g.beginPath();
  for(let i=0;i<8;i++){
    const a=i/8*Math.PI*2-Math.PI/2,r=i%2?6:26;
    if(i===0)g.moveTo(32+Math.cos(a)*r,32+Math.sin(a)*r);
    else g.lineTo(32+Math.cos(a)*r,32+Math.sin(a)*r);
  }
  g.closePath();g.fill();
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  return map;
}

function lineClear(ax,az,bx,bz,pad=.2){
  const len=Math.hypot(bx-ax,bz-az);
  const steps=Math.max(2,Math.ceil(len/.65));
  for(let i=1;i<steps;i++){
    const u=i/steps;
    if(!canWalk(ax+(bx-ax)*u,az+(bz-az)*u,pad))return false;
  }
  return true;
}

function buildRoadGraph(){
  const nodes=[];
  const addNode=(x,z,pathIndex)=>{
    // Keep nodes cleanly outside the big tree planter rim so floor sparkles never clip it.
    const dx=x-tree.x,dz=z-tree.z,td=Math.hypot(dx,dz);
    if(td>0&&td<tree.radius+.45){const s=(tree.radius+.45)/td;x=tree.x+dx*s;z=tree.z+dz*s;}
    const id=nodes.length;
    nodes.push({x,z,pathIndex,edges:[]});
    return id;
  };
  const link=(a,b,weight)=>{
    nodes[a].edges.push({to:b,w:weight});
    nodes[b].edges.push({to:a,w:weight});
  };
  pavedPaths.forEach((path,pathIndex)=>{
    const pts=path.points;
    let prev=-1;
    for(let i=0;i<pts.length;i++){
      if(i===0){
        prev=addNode(pts[0][0],pts[0][1],pathIndex);
        continue;
      }
      const [ax,az]=pts[i-1],[bx,bz]=pts[i];
      const segLen=Math.hypot(bx-ax,bz-az);
      const count=Math.max(1,Math.ceil(segLen/1.8));
      for(let k=1;k<=count;k++){
        const u=k/count;
        const id=addNode(ax+(bx-ax)*u,az+(bz-az)*u,pathIndex);
        link(prev,id,segLen/count);
        prev=id;
      }
    }
  });
  // Stitch intersections, plaza edges, and doorstep paths across different polylines.
  for(let i=0;i<nodes.length;i++){
    for(let j=i+1;j<nodes.length;j++){
      if(nodes[i].pathIndex===nodes[j].pathIndex)continue;
      const d=Math.hypot(nodes[i].x-nodes[j].x,nodes[i].z-nodes[j].z);
      if(d<4.2&&(d<.9||lineClear(nodes[i].x,nodes[i].z,nodes[j].x,nodes[j].z,.18))){
        link(i,j,d);
      }
    }
  }
  return nodes;
}

function findRoute(graph,startX,startZ,goalX,goalZ){
  const direct=Math.hypot(goalX-startX,goalZ-startZ);
  if(direct<6.5&&lineClear(startX,startZ,goalX,goalZ,.24)){
    return [[startX,startZ],[goalX,goalZ]];
  }
  const n=graph.length;
  const startId=n,goalId=n+1;
  const extra=new Map([[startId,[]],[goalId,[]]]);
  const nearestFor=(x,z,limit,maxDist)=>{
    const ranked=[];
    for(let i=0;i<n;i++){
      const d=Math.hypot(graph[i].x-x,graph[i].z-z);
      if(d<=maxDist)ranked.push({i,d});
    }
    ranked.sort((a,b)=>a.d-b.d);
    const chosen=[];
    for(const item of ranked){
      if(chosen.length>=limit)break;
      if(item.d<1.2||lineClear(x,z,graph[item.i].x,graph[item.i].z,.16))chosen.push(item);
    }
    if(!chosen.length&&ranked.length)chosen.push(ranked[0]);
    return chosen;
  };
  const startLinks=nearestFor(startX,startZ,5,14);
  const goalLinks=nearestFor(goalX,goalZ,5,14);
  if(!startLinks.length||!goalLinks.length)return [[startX,startZ],[goalX,goalZ]];
  for(const {i,d} of startLinks)extra.get(startId).push({to:i,w:d});
  const goalSet=new Map(goalLinks.map(({i,d})=>[i,d]));

  const dist=new Float64Array(n+2).fill(Infinity);
  const prev=new Int32Array(n+2).fill(-1);
  const visited=new Uint8Array(n+2);
  dist[startId]=0;
  for(let iter=0;iter<n+2;iter++){
    let u=-1,best=Infinity;
    for(let i=0;i<n+2;i++)if(!visited[i]&&dist[i]<best){best=dist[i];u=i;}
    if(u<0||u===goalId)break;
    visited[u]=1;
    const edges=u<n?graph[u].edges:extra.get(u);
    for(const {to,w} of edges){
      const nd=best+w;
      if(nd<dist[to]){dist[to]=nd;prev[to]=u;}
    }
    if(goalSet.has(u)){
      const nd=best+goalSet.get(u);
      if(nd<dist[goalId]){dist[goalId]=nd;prev[goalId]=u;}
    }
  }
  if(!Number.isFinite(dist[goalId]))return [[startX,startZ],[goalX,goalZ]];
  const raw=[];
  for(let at=goalId;at>=0;at=prev[at]){
    if(at===startId)raw.push([startX,startZ]);
    else if(at===goalId)raw.push([goalX,goalZ]);
    else raw.push([graph[at].x,graph[at].z]);
  }
  raw.reverse();
  // Remove redundant sharp zigzags when a straight walkable shortcut exists.
  const pruned=[raw[0]];
  let cursor=0;
  while(cursor<raw.length-1){
    let furthest=cursor+1;
    for(let probe=Math.min(raw.length-1,cursor+6);probe>cursor+1;probe--){
      const [ax,az]=raw[cursor],[bx,bz]=raw[probe];
      if(Math.hypot(bx-ax,bz-az)<10&&lineClear(ax,az,bx,bz,.26)){furthest=probe;break;}
    }
    pruned.push(raw[furthest]);
    cursor=furthest;
  }
  return pruned;
}

function samplePath(points,walkHeight){
  const dense=[];
  let total=0;
  for(let i=0;i<points.length;i++){
    if(i===0){
      const [x,z]=points[0];
      dense.push({x,y:walkHeight(x,z),z,s:0});
      continue;
    }
    const [ax,az]=points[i-1],[bx,bz]=points[i];
    const seg=Math.hypot(bx-ax,bz-az);
    const steps=Math.max(1,Math.ceil(seg/.45));
    for(let k=1;k<=steps;k++){
      const u=k/steps,x=ax+(bx-ax)*u,z=az+(bz-az)*u;
      total+=seg/steps;
      dense.push({x,y:walkHeight(x,z),z,s:total});
    }
  }
  // Light corner smoothing in XZ only where it stays walkable.
  for(let i=1;i<dense.length-1;i++){
    const sx=(dense[i-1].x+dense[i].x*2+dense[i+1].x)*.25;
    const sz=(dense[i-1].z+dense[i].z*2+dense[i+1].z)*.25;
    if(canWalk(sx,sz,.16)){
      dense[i].x=sx;dense[i].z=sz;dense[i].y=walkHeight(sx,sz);
    }
  }
  return {dense,total:Math.max(.5,total)};
}

function atDistance(sampled,d){
  const {dense,total}=sampled;
  if(d<=0)return dense[0];
  if(d>=total)return dense[dense.length-1];
  let lo=0,hi=dense.length-1;
  while(lo+1<hi){
    const mid=(lo+hi)>>1;
    if(dense[mid].s<=d)lo=mid;else hi=mid;
  }
  const a=dense[lo],b=dense[hi];
  const span=Math.max(.0001,b.s-a.s);
  const t=(d-a.s)/span;
  return {x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,z:a.z+(b.z-a.z)*t};
}

export function createHintTrail({scene,walkHeight}){
  const graph=buildRoadGraph();
  const MAX=220;
  const pos=new Float32Array(MAX*3);
  const col=new Float32Array(MAX*3);
  const alpha=new Float32Array(MAX);
  const size=new Float32Array(MAX);
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.BufferAttribute(pos,3));
  geometry.setAttribute('tint',new T.BufferAttribute(col,3));
  geometry.setAttribute('alpha',new T.BufferAttribute(alpha,1));
  geometry.setAttribute('size',new T.BufferAttribute(size,1));
  const material=new T.ShaderMaterial({
    uniforms:{map:{value:starTexture()},scale:{value:420}},
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:
      'attribute vec3 tint;attribute float alpha;attribute float size;uniform float scale;'+
      'varying vec3 vC;varying float vA;'+
      'void main(){vC=tint;vA=alpha;vec4 mv=modelViewMatrix*vec4(position,1.0);'+
      'gl_PointSize=min(84.0,size*scale/max(.2,-mv.z));gl_Position=projectionMatrix*mv;}',
    fragmentShader:
      'uniform sampler2D map;varying vec3 vC;varying float vA;'+
      'void main(){vec4 t=texture2D(map,gl_PointCoord);gl_FragColor=vec4(vC*t.rgb*t.a*vA,t.a*vA);}'
  });
  geometry.setDrawRange(0,0);
  const points=new T.Points(geometry,material);
  points.frustumCulled=false;
  points.renderOrder=18;
  const bufSize=new T.Vector2();
  points.onBeforeRender=(renderer,sc,cam)=>{
    renderer.getDrawingBufferSize(bufSize);
    material.uniforms.scale.value=bufSize.y*cam.projectionMatrix.elements[5]/2;
  };
  scene.add(points);

  const PALETTE=[
    new T.Color(0xfff5cc),
    new T.Color(0xffd778),
    new T.Color(0xffe7a8),
    new T.Color(0xffc9e0)
  ];

  let active=false,age=0,duration=11,sampled=null,goal=null,beacon=true;
  let routeCoords=null;

  function show(fromPos,targetPos,opts={}){
    const raw=findRoute(graph,fromPos.x,fromPos.z,targetPos.x,targetPos.z);
    sampled=samplePath(raw,walkHeight);
    routeCoords=raw;
    goal={x:targetPos.x,y:walkHeight(targetPos.x,targetPos.z),z:targetPos.z};
    duration=opts.duration??11.5;
    beacon=opts.beacon??true;
    age=0;
    active=true;
  }
  function clear(){
    active=false;
    sampled=null;
    goal=null;
    routeCoords=null;
    geometry.setDrawRange(0,0);
    points.visible=false;
  }
  function update(dt){
    if(!active||!sampled){points.visible=false;return;}
    age+=dt;
    if(age>=duration){clear();return;}
    const fade=Math.min(1,age/.45)*Math.min(1,(duration-age)/1.6);
    const total=sampled.total;
    const trailCount=Math.min(176,Math.max(48,Math.round(total*5.2)));
    const beaconCount=beacon?36:0;
    let j=0;
    // Flowing golden waves along the road surface from Piyo to the destination.
    const waveSpeed=7.4;
    const waveGap=Math.max(8,Math.min(14,total*.55));
    for(let i=0;i<trailCount&&j<MAX;i++){
      const u=i/Math.max(1,trailCount-1);
      const d=u*total;
      const p=atDistance(sampled,d);
      const sway=Math.sin(i*2.37+age*2.2)*.24;
      const angle=i*1.618;
      const phase=((d-age*waveSpeed)%waveGap+waveGap)%waveGap;
      const pulse=Math.exp(-Math.pow(Math.min(phase,waveGap-phase)/1.9,2));
      const twinkle=.55+.45*Math.sin(age*5.4+i*1.9);
      const lift=.14+pulse*.28+Math.sin(age*3.2+i)*.05;
      const c=PALETTE[i%PALETTE.length];
      pos[j*3]=p.x+Math.cos(angle)*sway;
      pos[j*3+1]=p.y+lift;
      pos[j*3+2]=p.z+Math.sin(angle)*sway;
      col[j*3]=c.r;col[j*3+1]=c.g;col[j*3+2]=c.b;
      alpha[j]=fade*(.28+.72*pulse)*twinkle;
      size[j]=(.16+.20*pulse)*(.85+.3*Math.sin(i*3.1));
      j++;
    }
    // Gentle rising stardust shimmer above the destination doorway so it peeks over bushes/trees.
    if(beacon&&goal){
      for(let i=0;i<beaconCount&&j<MAX;i++){
        const k=(age*.42+i/beaconCount)%1;
        const a=i*2.399+age*1.1;
        const r=.25+.65*(1-k*.55);
        const h=.35+k*3.9;
        const glow=Math.sin(k*Math.PI);
        const c=PALETTE[(i+1)%PALETTE.length];
        pos[j*3]=goal.x+Math.cos(a)*r;
        pos[j*3+1]=goal.y+h;
        pos[j*3+2]=goal.z+Math.sin(a)*r;
        col[j*3]=c.r;col[j*3+1]=c.g;col[j*3+2]=c.b;
        alpha[j]=fade*glow*.88;
        size[j]=.22+.18*glow;
        j++;
      }
    }
    geometry.setDrawRange(0,j);
    points.visible=j>0;
    for(const name of ['position','tint','alpha','size'])geometry.attributes[name].needsUpdate=true;
  }
  return {show,clear,update,active:()=>active,target:()=>active?goal:null,route:()=>active?routeCoords:null};
}
