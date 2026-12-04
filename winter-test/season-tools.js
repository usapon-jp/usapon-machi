(() => {
  const halloweenKey='usapon-halloween-machi-v1';
  function read(key) {
    try { return JSON.parse(localStorage.getItem(key)) || {}; }
    catch { return {}; }
  }
  const owns=key=>read('usapon-village-'+key+'-v1')===true;
  function grant(key) {
    try {
      localStorage.setItem('usapon-village-'+key+'-v1','true');
      return true;
    } catch { return false; }
  }
  function inventory() {
    const old=read(halloweenKey);
    const valid=Array.isArray(old.found);
    return {
      halloweenBroom:valid&&(old.broom===undefined?!!old.done:!!old.broom),
      halloweenWand:valid&&!!old.wand,
      winterWand:owns('winter-wand'),
      winterBroom:owns('winter-broom'),
    };
  }
  // The Christmas broom (design: AI_POST attachments/20261204-christmas-broom, broom_design_v1.png).
  // Handle forward (+z) with a gold star at its tip, red-and-cream ribbon wound round the wood, a quilted
  // green cushion where the rider sits (z≈0, on top), and behind a gold band, a red bow with holly, berries
  // and a gold bell, over a full cream-gold brush. Built once and cloned for every broom.
  let broomModel=null;
  function whiteBroom(T) {
    if(broomModel)return broomModel.clone();
    const broom=new T.Group();
    const std=(color,o={})=>new T.MeshStandardMaterial({color,roughness:.7,...o});
    const wood=std(0x7b4a2b,{roughness:.8}),gold=std(0xf2c35a,{metalness:.15,roughness:.38,emissive:0x3d2700});
    const red=std(0xc52236,{roughness:.5,side:T.DoubleSide}),cream=std(0xf6e7c8,{roughness:.6});
    const green=std(0x2f6a44,{roughness:.85}),leaf=std(0x2f7a3c,{roughness:.55,side:T.DoubleSide});
    const straw=std(0xf1d79c,{roughness:.9}),strawDeep=std(0xe2bd72,{roughness:.9});
    const add=(geometry,material,x=0,y=0,z=0,rx=0,ry=0,rz=0)=>{
      const m=new T.Mesh(geometry,material);m.position.set(x,y,z);m.rotation.set(rx,ry,rz);broom.add(m);return m;};
    // Wooden handle, a little thicker toward the brush.
    add(new T.CylinderGeometry(.042,.052,1.86,12),wood,0,0,.27,Math.PI/2);
    // Candy-stripe ribbon wound round the handle, in front of and behind the cushion.
    for(const [from,to] of [[.32,1.08],[-.5,-.2]])for(const [k,material] of [[0,red],[Math.PI,cream]]){
      const turns=(to-from)/.3,points=[];
      for(let i=0;i<=48;i++){const u=i/48,a=k+u*turns*Math.PI*2;points.push(new T.Vector3(Math.cos(a)*.055,Math.sin(a)*.055,from+(to-from)*u));}
      add(new T.TubeGeometry(new T.CatmullRomCurve3(points),64,.022,5),material);
    }
    // Gold star at the tip, upright so it shows from the side, behind a gold collar.
    const star=new T.Shape();
    for(let i=0;i<10;i++){const a=i*Math.PI/5,r=i%2?.075:.17;star[i?'lineTo':'moveTo'](Math.sin(a)*r,Math.cos(a)*r);}
    star.closePath();
    const starGeometry=new T.ExtrudeGeometry(star,{depth:.05,bevelEnabled:true,bevelSize:.025,bevelThickness:.03,bevelSegments:3});
    starGeometry.center();
    add(starGeometry,gold,0,0,1.36,0,Math.PI/2,0);
    add(new T.CylinderGeometry(.068,.068,.1,14),gold,0,0,1.18,Math.PI/2);
    // Quilted green cushion with a gold rim and two gold straps.
    const cushion=add(new T.SphereGeometry(.5,18,10),green,0,.1,.1);cushion.scale.set(.3,.15,.5);
    const rim=add(new T.SphereGeometry(.5,18,8),gold,0,.06,.1);rim.scale.set(.33,.06,.54);
    for(const z of [-.06,.26]){
      const strap=add(new T.TorusGeometry(.065,.016,6,14),gold,0,.02,z);strap.scale.set(1,1.15,1);
    }
    for(const [x,z] of [[-.07,-.02],[.07,-.02],[-.07,.22],[.07,.22],[0,.1]])add(new T.SphereGeometry(.014,6,5),gold,x,.165,z);
    // Gold band where the brush is tied.
    add(new T.CylinderGeometry(.085,.085,.11,16),gold,0,0,-.6,Math.PI/2);
    // The brush: a full rounded bundle with long cream-gold strands over it.
    const profile=[[0,.07],[.06,.09],[.18,.17],[.36,.26],[.56,.31],[.72,.31],[.84,.26],[.93,.16],[.97,0]].map(([d,r])=>new T.Vector2(r,-d));
    const bundle=add(new T.LatheGeometry(profile,16),straw,0,0,-.62,Math.PI/2);bundle.scale.set(1,1,.82);
    // Strands lying along the bundle and flaring out a little at the end.
    for(let i=0;i<34;i++){
      const a=i*2.39996,t=.25+(i%7)/7*.6,r=.17+.12*Math.sin(Math.min(1,t)*Math.PI*.8),len=.34+(i%3)*.06;
      const strand=add(new T.ConeGeometry(.05,len,5),i%3?straw:strawDeep,Math.cos(a)*r,Math.sin(a)*r*.82,-.7-t*.72);
      strand.rotation.set(Math.PI/2-Math.sin(a)*.22,0,0);strand.rotateOnWorldAxis(new T.Vector3(0,1,0),-Math.cos(a)*.22);
    }
    // A big red bow on each side of the band (loops up, tails down), with holly and berries.
    for(const side of [-1,1]){
      const x=side*.1;
      for(const [dz,tilt] of [[.1,-.55],[-.1,.55]]){
        const loop=add(new T.TorusGeometry(.1,.042,8,18),red,x,.1,-.6+dz,tilt,Math.PI/2,0);loop.scale.set(1,.5,.6);
      }
      for(const [dz,tilt] of [[.05,.35],[-.05,-.35]])add(new T.BoxGeometry(.012,.26,.07),red,x,-.1,-.6+dz,tilt,0,0);
      add(new T.SphereGeometry(.045,10,8),red,x,.02,-.6);
      for(const [dz,dy,turn] of [[-.13,.07,.7],[-.08,.15,-.4]]){
        const holly=add(new T.SphereGeometry(.08,8,6),leaf,x*1.2,dy,-.6+dz,turn,0,0);holly.scale.set(.25,.5,1);
      }
      for(const [dy,dz] of [[.06,-.04],[.03,-.08],[.09,-.09]])add(new T.SphereGeometry(.026,8,6),red,x*1.35,dy,-.6+dz);
    }
    // A gold bell hanging under the bow, and a little gold star on a chain from the brush.
    add(new T.LatheGeometry([[0,.06],[.025,.058],[.04,.03],[.05,-.01],[.062,-.045],[.066,-.05],[0,-.05]].map(([r,y])=>new T.Vector2(r,y)),14),gold,0,-.14,-.62);
    add(new T.SphereGeometry(.018,6,5),gold,0,-.2,-.62);
    for(let i=0;i<4;i++)add(new T.SphereGeometry(.012,5,4),gold,.24,.12-i*.04,-.86);
    add(starGeometry.clone().scale(.35,.35,.35),gold,.25,-.06,-.86,0,Math.PI/2,0);
    broomModel=broom;
    return broom.clone();
  }
  // Test build: start the Christmas town over. Clears the winter progress (clothes, stick, broom,
  // letters, lights, tips) but keeps photos and the Halloween save. Open with ?reset to do it on load.
  function resetWinter() {
    try {
      for(const key of Object.keys(localStorage)){
        if(key.includes('album')||key==='usapon-village-halloween-visited-v1')continue;
        if(key.startsWith('usapon-village-')||key.startsWith('usapon-winter-'))localStorage.removeItem(key);
      }
      return true;
    } catch { return false; }
  }
  const params=new URLSearchParams(location.search);
  if(params.has('reset')){
    resetWinter();
    params.delete('reset');
    const query=params.toString();
    history.replaceState(null,'',location.pathname+(query?'?'+query:'')+location.hash);
  }
  window.VillageSeasons={inventory,owns,grant,whiteBroom,resetWinter};
})();
