import * as T from 'three';
import {painted,TAU,randomStream} from './model-kit.js';
import {ground,riverX} from './landscape.js';
import {railZ} from './route.js';
import {glowPoints} from './surfaces.js';

function boughMap() {
  const random=randomStream(492);
  return painted(224,256,(c)=>{
    function stroke(x,y,u,v,color,width){c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.lineWidth=width;c.strokeStyle=color;c.stroke();}
    c.lineCap='round';stroke(112,0,112,250,'#434c48',6);
    // Individual sprays taper to the growing tip. Short silver needles catch moonlight.
    for(let i=0;i<39;i++)for(const side of [-1,1]){
      const t=i/40, y=t*232, span=(1-t*.86)*(63+random()*36);
      const ex=112+side*span,ey=y+17+span*.49;
      stroke(112,y,ex,ey,'#38504c',3.8);
      for(let j=0;j<19;j++){
        const u=j/19, bx=112+(ex-112)*u,by=y+(ey-y)*u;
        const len=(1-u*.58)*(9+random()*12);
        for(const k of [-1,1]){
          const col=random()<.34?'#71918a':random()<.43?'#465f60':'#32494b';
          stroke(bx,by,bx+side*len*.77,by+len*k*.76+5,col,1.7+random()*1.4);
        }
      }
      if(random()<.82){
        for(let j=0;j<9;j++){
          const u=j/11,bx=112+(ex-112)*u,by=y+(ey-y)*u;
          c.fillStyle=j%3===0?'#e0e4ea':j%2?'#c8d2e2':'#9eafc8';
          c.beginPath();c.ellipse(bx,by,4+random()*6,2+random()*3,side*.36,0,TAU);c.fill();
        }
      }
    }
  });
}
function canopyGeometry(random) {
  const pos=[],uv=[],colors=[],idx=[];
  for(let tier=0;tier<18;tier++){
    const t=tier/18, branches=Math.round(12-6*t),offset=random()*TAU;
    for(let i=0;i<branches;i++){
      const a=offset+i*TAU/branches+random()*.27;
      const radius=(1-t)**.77*(.19+random()*.12)+.016;
      const y=.11+t*.87+random()*.027,base=pos.length/3;
      for(let j=0;j<=4;j++){
        const u=j/4,reach=.008+radius*u,span=radius*(.59-.18*u);
        const by=y+radius*(.12*Math.sin(Math.PI*u)-.42*u+.18*u**4);
        for(const sign of [-1,0,1]){
          const droop=Math.abs(sign)*span*(.75+.24*u);
          pos.push(Math.cos(a)*reach-Math.sin(a)*span*sign,by-droop,Math.sin(a)*reach+Math.cos(a)*span*sign);
          uv.push((sign+1)/2,1-u);
          const v=.80+.20*u-.13*Math.abs(sign);colors.push(v,v,v);
        }
        if(j<4)for(let c=0;c<2;c++){const k=base+3*j+c;idx.push(k,k+1,k+3,k+1,k+4,k+3);}
      }
    }
  }
  const g=new T.BufferGeometry();g.setIndex(idx);g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals();return g;
}
function distantTree(){
  const random=randomStream(192);
  return painted(168,300,(c)=>{
    c.fillStyle='#495363';c.fillRect(81,13,6,285);c.lineCap='round';
    function stroke(x,y,u,v,col,w){c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke();}
    for(let j=34;j>=0;j--){
      const y=6+j*7.8,rad=(j/35)**.86*74+2;
      for(let i=0;i<17;i++){
        const dx=(random()-.5)*2*rad,dy=4+Math.abs(dx)*.39+random()*7;
        stroke(84,y,84+dx,y+dy,'#354856',2+j*.12);
        for(let k=0;k<7;k++){
          const u=k/7,bx=84+u*dx,by=y+dy*u;
          stroke(bx,by,bx+dx*.17,by+5+random()*7,'#445763',1.8+j*.055);
          if(random()<.65)stroke(bx,by-2,bx+dx*.14,by+dy*.09-2,random()<.4?'#afbbce':'#8295a7',2+j*.044);
        }
      }
    }
  });
}

export function forest(world,kit,s,random) {
  const needles=new T.MeshLambertMaterial({map:boughMap(),color:'#d8e3e9',vertexColors:true,side:T.DoubleSide,alphaTest:.32});
  const varieties=Array.from({length:3},()=>canopyGeometry(random));
  function pine(x,z,h,variant,y){
    const track=railZ(x),limit=.92+h*.27;
    if(Math.abs(z-track)<limit)z=track+Math.sign(z-track||1)*limit;
    const n=kit.group(world,'Snow-laden fir',x,y??ground(x,z),z);
    kit.put(n,'taper',s.timber,0,h*.46,0,h*.026,h*.92,h*.026);
    for(const angle of [0,1.54])kit.put(n,'plane',farMaterial,0,h*.49,0,h*.46,h*.96,1,0,angle+variant*.13);
    kit.put(n,varieties[variant%3],needles,0,0,0,h,h,h,0,variant*1.83);
    return n;
  }
  const farMaterial=new T.MeshLambertMaterial({map:distantTree(),alphaTest:.31,color:'#dbe0ea',emissive:'#202840',side:T.DoubleSide});
  for(let i=0;i<1320;i++){
    const z=-11-random()*43,x=(random()-.5)*110;
    if(z>-30&&x>-28&&x<20&&random()<.86)continue;
    if(Math.abs(x-riverX(z))<2.3||Math.abs(z-railZ(x))<2.6)continue;
    const h=1.6+random()**1.4*5.4,y=ground(x,z);
    kit.put(world,'plane',farMaterial,x,y+h*.48,z,h*.57,h,1,0,(random()-.5)*.75);
  }
  const positions=[[-15,1,5.3],[-18,7,6],[-7.6,5.4,3.25],[-3.1,3.1,3.5],[-2.1,-1.6,3.1],[3.6,-1.2,2.4],
    [14,-3.7,5.0],[17,-7.8,5.1],[8.8,-10.0,3.6],[4.7,-13.4,3],[-16.8,-6.7,5.2],[-5.6,8.6,2.7],
    [-19,9.0,6.2],[-10,12.7,2.8],[21,7,5.8],[9.8,-3.4,2.3]];
  positions.forEach(([x,z,h],i)=>pine(x,z,h,i));
  const x=-4.7,z=-.35,h=5.9,n=pine(x,z,h,2);
  const bulbs=[],colors=[s.red,s.gold,kit.mat('#a84a38',{metalness:.38})];
  for(let i=0;i<262;i++){
    const u=(i+.5)/262,a=u*TAU*8.8,r=(1-u)**.81*h*.215+.035;
    const xx=Math.cos(a)*r, zz=Math.sin(a)*r, y=(.09+u*.88)*h;
    kit.put(n,'sphere',s.bulb,xx,y,zz,.033,.037,.033);
    if(i%3===0)bulbs.push([xx,y,zz]);
    if(i%4===0)kit.put(n,'sphere',colors[i%3],xx,y-.12,zz,.086,.092,.086);
  }
  n.add(glowPoints(bulbs,s.halo,.42,.69));
  const star=new T.Shape();
  for(let i=0;i<10;i++){
    const a=Math.PI/2+i*Math.PI/5,r=i%2?.12:.28;
    if(i===0)star.moveTo(r*Math.cos(a),r*Math.sin(a));else star.lineTo(r*Math.cos(a),r*Math.sin(a));
  }
  star.closePath();kit.put(n,new T.ExtrudeGeometry(star,{depth:.065,bevelEnabled:false}),s.bulb,0,h+.12,0);
  n.add(glowPoints([[0,h+.12,.06]],s.halo,1.4,.9));
  // One overhanging foreground spruce provides near-camera parallax.
  pine(-11.6,13.0,10.7,1,ground(-11.6,13)-.5);
  return [x,ground(x,z)+h*.47,z];
}

