import * as T from 'three';
import {painted, randomStream, TAU} from './model-kit.js';

function noise(ctx,w,h,strength,random) {
  const raw = ctx.getImageData(0,0,w,h);
  for(let i=0;i<raw.data.length;i+=4) {
    const d=(random()-.5)*strength;
    for(let k=0;k<3;k++) raw.data[i+k]+=d;
  }
  ctx.putImageData(raw,0,0);
}
function fill(ctx,color,x,y,w,h) {ctx.fillStyle=color;ctx.fillRect(x,y,w,h);}
function line(c,color,width,points) {
  c.beginPath(); c.moveTo(...points[0]);for(const p of points.slice(1))c.lineTo(...p);
  c.strokeStyle=color;c.lineWidth=width;c.stroke();
}
export function makeSurfaces(kit) {
  const random=randomStream(1846);
  const masonry=painted(512,256,(c,w,h)=>{
    fill(c,'#756e72',0,0,w,h);
    for(let row=0;row<10;row++){
      let x=-(row%2)*23-12;
      while(x<w){
        const bw=25+random()*54, bh=h/10, l=54+random()*19;
        fill(c,'hsl('+(21+random()*10)+' 10% '+l+'%)',x+1,row*bh+1,bw-2,bh-2);
        fill(c,'#ffffff30',x+1,row*bh+1,bw-3,1.8);
        fill(c,'#251c2a36',x+2,row*bh+bh-3,bw-4,2.1);x+=bw;
      }
    }
    noise(c,w,h,24,random);
  });
  masonry.wrapS=masonry.wrapT=T.RepeatWrapping;
  const siding=painted(512,512,(c,w,h)=>{
    for(let j=0;j<22;j++){
      fill(c,'hsl(27 28% '+(35+random()*12)+'%)',0,j*h/22,w,h/22+1);
      fill(c,'#352c32',0,j*h/22,w,2);
      for(let k=0;k<16;k++){
        const x=random()*w,y=(j+random())*h/22;
        line(c,'#2c1c242c',1,[[x,y],[x+40,y+.7],[x+98,y]]);
      }
    }
    noise(c,w,h,15,random);
  });
  const pane=painted(128,160,(c,w,h)=>{
    const g=c.createRadialGradient(67,108,4,64,88,105);
    g.addColorStop(0,'#fff4bd');g.addColorStop(.49,'#ffd076');g.addColorStop(1,'#ae522c');
    c.fillStyle=g;c.fillRect(0,0,w,h);
    for(let i=0;i<7;i++){fill(c,'#a35c3c35',i*19+random()*6,0,4,h);}
    c.fillStyle='#9b522779';
    for(const x of [0,w]){c.beginPath();c.moveTo(x,0);c.lineTo(x===0?46:w-46,0);c.quadraticCurveTo(x===0?28:w-28,56,x===0?12:w-12,81);c.lineTo(x===0?20:w-20,h);c.lineTo(x,h);c.fill();}
    for(const x of [0,61,123])fill(c,'#56382e',x,0,5,h);
    for(const y of [0,49,106,155])fill(c,'#624132',0,y,w,4);
    noise(c,w,h,8,random);
  });
  const roof=painted(256,256,(c,w,h)=>{
    fill(c,'#d4dced',0,0,w,h);
    for(let i=0;i<190;i++){
      const x=random()*w,y=random()*h;
      line(c,'#8392ad25',random()*3+.4,[[x,y],[x+random()*20,y+random()*5]]);
    }
    noise(c,w,h,10,random);
  });
  const halo=painted(128,128,(c)=>{
    const g=c.createRadialGradient(64,64,0,64,64,64);
    g.addColorStop(0,'rgba(255,245,200,1)');g.addColorStop(.07,'rgba(255,211,143,.9)');
    g.addColorStop(.23,'rgba(255,150,74,.26)');g.addColorStop(.55,'rgba(253,136,75,.08)');g.addColorStop(1,'rgba(255,140,75,0)');
    c.fillStyle=g;c.fillRect(0,0,128,128);
  });
  const clock=painted(200,200,(c)=>{
    const g=c.createRadialGradient(94,104,4,100,100,95);
    g.addColorStop(0,'#ffedbf');g.addColorStop(.85,'#f6cc86');g.addColorStop(1,'#795342');
    c.fillStyle=g;c.beginPath();c.arc(100,100,99,0,TAU);c.fill();
    c.save();c.translate(100,100);for(let i=0;i<60;i++){c.rotate(TAU/60);fill(c,'#624536',-1,-89,2,i%5===0?14:5);}c.restore();
    c.textAlign='center';c.textBaseline='middle';c.font='bold 24px Georgia';
    ['XII','III','VI','IX'].forEach((s,i)=>{c.fillStyle='#543728';c.fillText(s,100+Math.sin(i*Math.PI/2)*66,100-Math.cos(i*Math.PI/2)*66);});
    line(c,'#41322c',7,[[72,69],[100,100],[147,74]]);
  });
  const s={
    stone:kit.mat('#d6c7c3',{map:masonry}), wood:kit.mat('#c6a690',{map:siding}),
    plaster:kit.mat('#cbab94'), ivory:kit.mat('#e6cfb0'), timber:kit.mat('#50382f'),
    trim:kit.mat('#825541'), snow:kit.mat('#e1e6fc',{map:roof}), metal:kit.mat('#373c48',{metalness:.48}),
    gold:kit.mat('#d8a661',{metalness:.48,roughness:.42}), red:kit.mat('#8d2231'),
    pane:new T.MeshBasicMaterial({map:pane, color:new T.Color().setRGB(1.3,1.07,.89)}),
    spruce:kit.mat('#213d39'), bulb:new T.MeshBasicMaterial({color:new T.Color(2.7,1.55,.64)}),
    clock:new T.MeshBasicMaterial({map:clock,transparent:true,alphaTest:.05}),halo,masonry
  };
  return s;
}

export function signMaterial(text) {
  const map=painted(384,72,(c,w,h)=>{
    fill(c,'#332b30',0,0,w,h);c.strokeStyle='#cfac7a';c.lineWidth=2;c.strokeRect(4,4,w-8,h-8);
    c.textAlign='center';c.textBaseline='middle';c.font='bold 36px Georgia';c.fillStyle='#ffe4ab';c.fillText(text,w/2,h/2+2);
  });
  return new T.MeshBasicMaterial({map});
}

export function glowPoints(points,map,size,opacity) {
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(points.flat(),3));
  const mat=new T.PointsMaterial({map,size,color:0xffdaaa,transparent:true,opacity,depthWrite:false,blending:T.AdditiveBlending});
  return new T.Points(geo,mat);
}

