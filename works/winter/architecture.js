import * as T from 'three';
import {signMaterial} from './surfaces.js';
import {TAU} from './model-kit.js';
import {railZ} from './route.js';
import {inhabitedWindow} from './hearths.js';

export function buildVillage(world,kit,s,ground,random,lamps,warmth,flues,clock) {
  const {put,beam,group,mat}=kit;
  const walls=[s.plaster,s.wood,s.ivory,mat('#b5a49d'),mat('#b58d75')];
  const slate=mat('#495468'), bronze=mat('#7f674b',{metalness:.68}), black=mat('#2a2730');
  const shape=new T.Shape();shape.moveTo(-.5,0);shape.lineTo(.5,0);shape.lineTo(0,1);shape.closePath();
  const gable=new T.ExtrudeGeometry(shape,{depth:1,bevelEnabled:false});
  const signs=['BOULANGERIE','CAFÉ DE LA GARE','JOUETS','LA POSTE'].map(signMaterial);
  function roof(node,w,d,y,rise,wall) {
    put(node,gable,wall,0,y,-d/2,w,rise,d);
    const half=w*.5+.23, angle=Math.atan2(rise,w*.5),len=half/Math.cos(angle);
    for(const side of [-1,1]){
      const x=side*half*.5, h=y+rise-half*.5*Math.tan(angle);
      put(node,'box',s.timber,x,h,0,len,.19,d+.46,0,0,-side*angle);
      put(node,'box',s.snow,x,h+.12,0,len+.035,.16,d+.52,0,0,-side*angle);
      beam(node,[side*(w*.5+.18),y-.06,d/2+.14],[0,y+rise,d/2+.14],.10,s.trim,.14);
    }
    put(node,'box',s.timber,0,y+rise*.44,d*.5+.035,.10,rise*.88,.11);
    put(node,'box',s.trim,0,y+.015,d*.5+.04,w,.13,.13);
  }
  function window(node,x,y,z,w,h,shutters=false,pane=s.pane) {
    put(node,'box',s.timber,x,y,z,w+.15,h+.16,.12);
    put(node,'plane',pane,x,y,z+.068,w,h,1);
    put(node,'box',s.snow,x,y-h*.5-.035,z+.05,w+.25,.075,.23);
    if(shutters)for(const side of [-1,1]){
      put(node,'box',s.trim,x+side*(w*.69+.06),y,z,w*.29,h,.08);
      put(node,'box',s.timber,x+side*(w*.69+.06),y-h*.22,z+.05,w*.29,.045,.04);
    }
  }
  function house(x,z,w,h,d,type,rot=0,shop=-1){
    const track=railZ(x),limit=1.42+Math.abs(Math.sin(rot))*w*.5+Math.abs(Math.cos(rot))*d*.5;
    if(Math.abs(z-track)<limit)z=track+Math.sign(z-track||1)*limit;
    const y=ground(x,z),node=group(world,shop>=0?'Market shop':'Timber chalet',x,y,z);node.rotation.y=rot;
    const wall=walls[type%walls.length];
    put(node,'box',s.stone,0,-.32,0,w+.1,.95,d+.1);
    put(node,'box',wall,0,h/2,0,w,h,d);
    roof(node,w,d,h,w*(.36+.05*(type%3)),wall);
    const front=d/2+.035,rows=h>2.35?2:1;
    for(const side of [-1,1]){
      put(node,'box',s.timber,side*(w/2-.035),h*.5,front,.14,h,.12);
      const wing=group(node,'Side elevation',side*w/2,0,0);wing.rotation.y=side*Math.PI/2;
      for(const offset of [-.26,.23])window(wing,offset*d,h*.62,.02,Math.min(.58,d*.19),h*.30);
    }
    for(let row=0;row<rows;row++){
      const wy=rows===1?h*.51:h*(row===0?.28:.76);
      for(const side of [-1,1]){
        const occupied=row===0&&side===-1&&(shop===0||shop===2||x===-10||x===-10.8);
        window(node,side*w*.276,wy,front,w*(shop>=0&&row===0?.36:.18),h*(rows===2?.26:.39),shop<0&&w>2.8,occupied?inhabitedWindow(s.pane,clock,x):s.pane);
      }
    }
    if(rows===2){
      put(node,'box',s.timber,0,h*.52,front,w,.13,.15);
      for(const side of [-1,1]){
        const bx=side*w*.43;
        beam(node,[bx,h*.56,front+.038],[bx-side*w*.13,h*.91,front+.038],.075,s.trim,.10);
      }
    }
    // Exposed rafter tails, bargeboards and scalloped cornices under the snow.
    for(const side of [-1,1]){
      for(let j=0;j<8;j++){
        const dz=d*(j/7-.5);
        put(node,'box',s.trim,side*(w*.5+.13),h-.09,dz,.31,.11,.11,0,0,-side*.37);
        const drift=.11+random()*.08;
        put(node,'sphere',s.snow,side*(w*.5+.12),h+.055,dz,drift,.07+random()*.035,.22);
      }
      beam(node,[side*w*.35,h+.08,front+.06],[side*w*.14,h+w*.23,front+.06],.081,s.trim,.12);
    }
    if(type%2===0){
      const dormer=group(node,'Snow dormer',w*.30,h+w*.15,-d*.07);dormer.rotation.y=Math.PI/2;
      put(dormer,'box',s.wood,0,.31,0,.69,.62,.6);roof(dormer,.72,.65,.62,.36,s.plaster);window(dormer,0,.32,.31,.40,.40);
    }
    put(node,'box',s.trim,0,.47,front,.48,.96,.12);
    put(node,'box',s.gold,.15,.47,front+.08,.04,.05,.05);
    if(w>2.6)window(node,0,h+w*.12,front,.35,.38);
    const cx=-w*.29;
    put(node,'box',s.stone,cx,h+w*.34,-d*.20,.40,.92,.48);
    put(node,'box',s.snow,cx,h+w*.34+.48,-d*.20,.49,.10,.57);
    put(node,'cylinder',s.trim,cx,h+w*.34+.63,-d*.20,.13,.27,.14);
    put(node,'cylinder',s.metal,cx,h+w*.34+.772,-d*.20,.145,.035,.145);
    if(shop===0||shop===2||[-10,-16,-5.7,-6.1].includes(x)){
      flues.push({origin:node.localToWorld(new T.Vector3(cx,h+w*.34+.80,-d*.2))});
    }
    if(shop>=0){
      put(node,'plane',signs[shop%4],0,h*.53,front+.10,w*.79,.34,1);
      const count=13;
      for(let i=0;i<count;i++){
        const mx=w*((i+.5)/count-.5)*.97;
        const color=i%2?s.ivory:s.red;
        put(node,'box',color,mx,h*.49,front+.37,w*.98/count,.08,.78,.24);
        put(node,'sphere',color,mx,h*.49-.11,front+.74,w*.49/count,.14,.055);
      }
      for(const side of [-1,1]) {
        const lx=side*w*.44;put(node,'sphere',s.bulb,lx,h*.51,front+.16,.065,.08,.065);
        for(let j=0;j<12;j++){
          const bx=side*w*j/25,by=h*.67-.11*Math.abs(Math.cos(j/12*Math.PI));
          put(node,'stone',s.spruce,bx,by,front+.12,.11,.092,.10,0,j);
          if(j%3===1)put(node,'sphere',j%2?s.bulb:s.red,bx,by-.035,front+.21,.043,.043,.043);
        }
      }
    }
    if(type%3===0||shop>=0){
      for(let i=0;i<17;i++){
        const u=i/16, bx=(u-.5)*(w+.28),by=h+(1-Math.abs(u*2-1))*w*(.36+.05*(type%3))-.07;
        put(node,'sphere',s.bulb,bx,by,front+.19,.033,.033,.033);
      }
    }
    node.updateWorldMatrix(true,false);
    const pool=new T.Vector3(0,.2,front+.65).applyMatrix4(node.matrixWorld);
    warmth.push([pool.x,pool.z,shop>=0?1.6:1]);return node;
  }

  // Buildings step up the left bank. Keep the market square and rail corridor free.
  const homes=[
    [-17,-4,3.6,2.7,3,1,.24],[-13,-3.9,3.5,3,2.8,2,-.24],[-10,1.2,3.1,2.7,2.6,0,.22],
    [-14,2.5,3.4,2.8,3,4,-.13],[-16,7.6,4.4,3.5,3.4,1,.26],[-10.8,5.5,3.7,2.7,2.8,2,-.18],
    [-5.7,-6,2.7,2.6,2.3,1,-.16],[-1.8,-9.8,2.6,2.3,2.3,4,.22],[-6.1,-11.3,3.4,3,2.7,0,-.15],
    [14,5.3,3.4,2.9,2.9,1,-.35,3],[12.2,10.2,4.1,3.3,3.2,0,-.41,0],
    [16.2,13.3,3.5,3.2,3.4,4,-.35,1],[13.3,.6,2.7,2.5,2.5,3,-.36,2],
    [10.3,-2,2.1,1.9,2.2,2,-.19],[17,1.4,2.7,2.2,2.2,2,.11]
  ];
  for(const a of homes)house(...a);
  for(let j=0;j<3;j++)for(let i=0;i<11;i++){
    const x=-32+i*4.8+random()*1.4,z=-15-j*6+random()*1.6;
    if(Math.abs(x-(1.45+1.5*Math.sin(z*.17+.8)+.042*z))<4)continue;
    house(x,z,2+random()*1.4,1.7+random(),2+random(),(i+j)%5,(random()-.5)*.75);
  }

  const x=-9,z=-3.75,base=ground(x,z);
  const church=group(world,'Saint Nicholas • clock and bell tower',x,base,z);church.rotation.y=.12;
  const cream=mat('#d8c3a4');
  put(church,'box',cream,0,1.6,0,3.3,3.2,4.6);
  roof(church,3.3,4.6,3.2,2.02,cream);
  const tower=group(church,'Campanile',1,0,-.4),tw=1.56;
  put(tower,'box',s.stone,0,3.23,0,tw,6.46,tw);
  for(const y of [.4,4.65,5.95,6.43,7.75]){
    put(tower,'box',s.trim,0,y,0,tw+.18,.14,tw+.18);
    put(tower,'box',s.snow,0,y+.09,0,tw+.24,.07,tw+.24);
  }
  for(let i=0;i<4;i++){
    const face=group(tower,'Clock dial');face.rotation.y=i*Math.PI/2;
    put(face,'cylinder',s.gold,0,5.38,tw*.5+.03,.54,.09,.54,Math.PI/2);
    put(face,'plane',s.clock,0,5.38,tw*.5+.086,.94,.94,1);
  }
  for(const xx of [-.64,.64])for(const zz of [-.64,.64]){
    put(tower,'box',s.ivory,xx,7.10,zz,.26,1.35,.26);
    put(tower,'box',s.trim,xx,7.65,zz,.35,.19,.35);
  }
  put(tower,'taper',bronze,0,6.99,0,.38,.55,.38);
  put(tower,'sphere',s.bulb,0,6.68,0,.14,.10,.14);
  const spire=new T.ConeGeometry(1,1,4);
  put(tower,spire,slate,0,9.0,0,1.43,2.54,1.43,0,Math.PI/4);
  put(tower,spire,s.snow,0,9.14,0,1.33,2.42,1.33,0,Math.PI/4);
  put(tower,'sphere',s.gold,0,10.45,0,.13,.13,.13);
  put(tower,'box',bronze,0,10.8,0,.05,.7,.05);put(tower,'box',bronze,0,10.86,0,.33,.05,.05);
  window(church,0,2.63,2.32,.72,.85);
  const entry=group(church,'Carved portico',0,.03,2.38);
  put(entry,'box',s.timber,0,.84,0,.95,1.68,.19);
  put(entry,'cylinder',s.timber,0,1.62,.01,.48,.18,.48,Math.PI/2);
  put(entry,'cylinder',s.gold,0,1.68,.112,.28,.04,.28,Math.PI/2);
  put(entry,'cylinder',s.pane,0,1.68,.142,.23,.04,.23,Math.PI/2);
  for(const side of [-1,1]){
    put(entry,'box',s.trim,side*.53,.94,0,.15,1.9,.30);
    put(entry,'box',s.gold,side*.064,.86,.104,.028,.13,.04);
    put(entry,'cylinder',s.ivory,side*.67,.80,.28,.095,1.55,.095);
  }
  roof(entry,1.44,.75,1.69,.40,s.timber);
  for(let i=0;i<3;i++)put(entry,'box',s.stone,0,.15-i*.067,.40+i*.18,1.55+i*.18,.12,.48);
  for(const side of [-1,1]){
    const wing=group(church,'Nave clerestory',side*1.65,0,0);wing.rotation.y=side*Math.PI/2;
    for(const j of [-1.25,0,1.25])window(wing,j,1.96,.02,.43,1.24);
  }
  put(church,'ring',s.spruce,0,3.79,2.34,.45,.45,.45);
  for(let i=0;i<12;i++)put(church,'sphere',i%2?s.red:s.gold,.44*Math.cos(i*TAU/12),3.79+.44*Math.sin(i*TAU/12),2.39,.06,.06,.06);

  function lamp(x,z){
    const y=ground(x,z), n=group(world,'Cast iron lantern',x,y,z);
    put(n,'cylinder',s.metal,0,.86,0,.047,1.72,.047);
    put(n,'taper',s.metal,0,.18,0,.13,.35,.13);
    put(n,'box',s.gold,0,1.74,0,.25,.08,.25);
    put(n,'box',s.bulb,0,1.92,0,.18,.29,.18);
    for(const a of [-.1,.1])for(const b of [-.1,.1])put(n,'box',s.metal,a,1.92,b,.025,.32,.025);
    put(n,'cone',s.metal,0,2.16,0,.23,.22,.23,0,Math.PI/4);
    lamps.push([x,y+1.93,z]);warmth.push([x,z,1]);
  }
  [[-7.3,4.1],[-5.5,1.4],[-3.1,-2.4],[-13,7.5],[8.7,10],[8.7,5.6],[9.2,1.2],[12,13.6],[-11,-.9]].forEach(a=>lamp(...a));
  // Wooden snow fences trace the bank and the square.
  function fence(line){
    let prev;
    for(const [fx,fz] of line){
      const y=ground(fx,fz);
      put(world,'box',s.trim,fx,y+.39,fz,.14,.84,.15);put(world,'sphere',s.snow,fx,y+.83,fz,.13,.085,.13);
      if(prev)for(const h of [.25,.58])beam(world,[prev[0],prev[1]+h,prev[2]],[fx,y+h,fz],.09,s.timber,.10);
      prev=[fx,y,fz];
    }
  }
  fence(Array.from({length:13},(_,i)=>[-13+i*.88,5.0-i*.43]));
  fence(Array.from({length:14},(_,i)=>[6.0+.018*(i-5)**2,-2+i*1.2]));
  const man=group(world,'Snowman',8.91,ground(8.91,6.07),6.07);
  for(const [y,r] of [[.33,.38],[.78,.28],[1.13,.20]])put(man,'sphere',s.snow,0,y,0,r,r,r);
  put(man,'cylinder',black,0,1.35,0,.26,.055,.26);put(man,'cylinder',black,0,1.46,0,.16,.20,.16);
  put(man,'cylinder',s.red,0,.97,0,.23,.10,.23);
  for(const xx of [-.072,.072])put(man,'sphere',black,xx,1.17,.175,.022,.022,.022);
  put(man,'cone',mat('#d77e3f'),0,1.1,.22,.04,.14,.04,Math.PI/2);
}

