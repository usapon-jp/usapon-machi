// お店のサーバーには canvas がない。omamori/draw.js の描き方をそのまま使って、同じ絵を SVG にする筆。
// draw.js が使っている命令だけ用意してある。draw.js で新しい命令を使ったら、ここにも足す（draw.test.mjs が気づく）。
const n=v=>+v.toFixed(3);
const times=([a,b,c,d,e,f],[g,h,i,j,k,l])=>[a*g+c*h,b*g+d*h,a*i+c*j,b*i+d*j,a*k+c*l+e,b*k+d*l+f];
const escape=text=>text.replace(/[&<>"]/g,c=>`&#${c.charCodeAt(0)};`);
// 文字の「まんなか」を、書体の上下（Kaisei Decol）から決める
const MIDDLE=(.88-.12)/2;

export class Pen{
  constructor(width,height){Object.assign(this,{width,height,out:[],stack:[],path:[],at:null,m:[1,0,0,1,0,0],
    fillStyle:'#000',strokeStyle:'#000',lineWidth:1,lineCap:'butt',lineJoin:'miter',font:'',textAlign:'start',textBaseline:'alphabetic',dash:[]});}
  save(){const {m,fillStyle,strokeStyle,lineWidth,lineCap,lineJoin,font,textAlign,textBaseline,dash}=this;this.stack.push({m,fillStyle,strokeStyle,lineWidth,lineCap,lineJoin,font,textAlign,textBaseline,dash});}
  restore(){Object.assign(this,this.stack.pop());}
  translate(x,y){this.m=times(this.m,[1,0,0,1,x,y]);}
  rotate(a){const c=Math.cos(a),s=Math.sin(a);this.m=times(this.m,[c,s,-s,c,0,0]);}
  scale(x,y){this.m=times(this.m,[x,0,0,y,0,0]);}
  setLineDash(dash){this.dash=dash;}
  clearRect(){}

  beginPath(){this.path=[];this.at=null;}
  to(command,...v){this.path.push(command+v.map(n).join(' '));this.at=v.slice(-2);}
  moveTo(x,y){this.to('M',x,y);}
  lineTo(x,y){this.to(this.at?'L':'M',x,y);}
  bezierCurveTo(...v){this.to('C',...v);}
  quadraticCurveTo(...v){this.to('Q',...v);}
  closePath(){this.path.push('Z');}
  arc(x,y,r,from,to,back){this.ellipse(x,y,r,r,0,from,to,back);}
  ellipse(x,y,rx,ry,turn,from,to,back=false){
    const TAU=Math.PI*2,c=Math.cos(turn),s=Math.sin(turn);
    const point=a=>[x+rx*Math.cos(a)*c-ry*Math.sin(a)*s,y+rx*Math.cos(a)*s+ry*Math.sin(a)*c];
    let sweep=to-from;
    if(Math.abs(sweep)>=TAU)sweep=back?-TAU:TAU;else if(!back&&sweep<0)sweep+=TAU;else if(back&&sweep>0)sweep-=TAU;
    this.lineTo(...point(from));
    // 半円ずつに分けると、どちら回りかが あいまいにならない
    for(const part of [.5,1]){const p=point(from+sweep*part);this.path.push(`A${n(rx)} ${n(ry)} ${n(turn*180/Math.PI)} 0 ${sweep>0?1:0} ${p.map(n).join(' ')}`);this.at=p;}
  }
  arcTo(x1,y1,x2,y2,r){
    const [x0,y0]=this.at,ax=x0-x1,ay=y0-y1,bx=x2-x1,by=y2-y1,al=Math.hypot(ax,ay),bl=Math.hypot(bx,by);
    const half=Math.acos((ax*bx+ay*by)/al/bl)/2,d=r/Math.tan(half);
    this.lineTo(x1+ax/al*d,y1+ay/al*d);
    const end=[x1+bx/bl*d,y1+by/bl*d];
    this.path.push(`A${n(r)} ${n(r)} 0 0 ${ax*by-ay*bx<0?1:0} ${end.map(n).join(' ')}`);this.at=end;
  }
  roundRect(x,y,w,h,r){
    r=Math.min(r,w/2,h/2);
    this.path.push(`M${n(x+r)} ${n(y)}h${n(w-2*r)}a${n(r)} ${n(r)} 0 0 1 ${n(r)} ${n(r)}v${n(h-2*r)}a${n(r)} ${n(r)} 0 0 1 ${n(-r)} ${n(r)}h${n(2*r-w)}a${n(r)} ${n(r)} 0 0 1 ${n(-r)} ${n(-r)}v${n(2*r-h)}a${n(r)} ${n(r)} 0 0 1 ${n(r)} ${n(-r)}Z`);
    this.at=[x,y];
  }

  put(tag,attributes,inside){this.out.push(`<${tag} transform="matrix(${this.m.map(v=>+v.toFixed(5)).join(' ')})" ${attributes}${inside===undefined?'/>':`>${inside}</${tag}>`}`);}
  line(){return `fill="none" stroke="${this.strokeStyle}" stroke-width="${n(this.lineWidth)}" stroke-linecap="${this.lineCap}" stroke-linejoin="${this.lineJoin}"${this.dash.length?` stroke-dasharray="${this.dash.join(' ')}"`:''}`;}
  fill(){this.put('path',`d="${this.path.join('')}" fill="${this.fillStyle}"`);}
  stroke(){this.put('path',`d="${this.path.join('')}" ${this.line()}`);}
  fillRect(x,y,w,h){this.put('rect',`x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" fill="${this.fillStyle}"`);}
  text(letter,x,y,look){
    const size=parseFloat(this.font.split(' ')[1]);
    this.put('text',`x="${n(x)}" y="${n(y+(this.textBaseline==='middle'?size*MIDDLE:0))}" font-family="Kaisei Decol" font-weight="700" font-size="${n(size)}" text-anchor="${this.textAlign==='center'?'middle':'start'}" ${look}`,escape(letter));
  }
  fillText(letter,x,y){this.text(letter,x,y,`fill="${this.fillStyle}"`);}
  strokeText(letter,x,y){this.text(letter,x,y,this.line());}
  drawImage(image,x,y,w,h){this.put('image',`x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" href="${image.href}"`);}
  svg(){return `<svg xmlns="http://www.w3.org/2000/svg" width="${this.width}" height="${this.height}" viewBox="0 0 ${this.width} ${this.height}">${this.out.join('')}</svg>`;}
}
