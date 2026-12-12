import * as T from 'three';
import {ground} from './landscape.js';
import {glowPoints,signMaterial} from './surfaces.js';
import {painted} from './model-kit.js';

export function winterMarket(world,k,s,random,lamps,pools,flues){
  const {mat,put,beam,group}=k;
  const evergreen=mat('#2e4640'),cream=mat('#e8d0ab'),green=mat('#35524c');
  const crust=mat('#b87941'),cranberry=mat('#9b3042'),wicker=mat('#9b714c');
  const copper=mat('#bf8654',{metalness:.54,roughness:.43}),glaze=mat('#b4c8bd',{roughness:.29});
  function stall(x,z,rot,canvas){
    const y=ground(x,z),n=group(world,'Advent market kiosk',x,y,z);n.rotation.y=rot;
    put(n,'box',s.trim,0,.055,0,1.58,.13,1.15);
    put(n,'box',s.wood,0,.51,.54,1.58,1.02,.10);
    for(const side of [-1,1])put(n,'box',s.wood,side*.75,.51,0,.08,1.02,1.15);
    put(n,'box',s.trim,0,.98,.48,1.81,.11,.51);
    for(const a of [-.77,.77])for(const b of [-.46,.46])put(n,'box',s.timber,a,1.45,b,.08,1.17,.08);
    put(n,'box',canvas,0,1.40,-.49,1.55,.81,.08);
    for(const side of [-1,1]){
      put(n,'box',s.timber,0,2.05,side*.33,1.92,.10,.77,side*.32);
      put(n,'box',s.snow,0,2.12,side*.33,1.97,.09,.80,side*.32);
    }
    for(let j=0;j<13;j++){
      const xx=(j-6)*.137;
      put(n,'sphere',j%2?canvas:cream,xx,1.89,.63,.076,.11,.047);
      if(j%2===0)put(n,'sphere',s.bulb,xx,1.77,.63,.032,.037,.032);
    }
    const bakery=canvas===cranberry;
    put(n,'plane',signMaterial(bakery?'PAIN CHAUD':'CHOCOLAT'),0,.61,.600,1.28,.26,1);
    put(n,'box',canvas,.32,1.046,.49,.73,.018,.48);
    put(n,'box',canvas,.32,.92,.735,.73,.26,.018);
    for(const x of [.0,.06,.58,.64])put(n,'box',cream,x,.92,.747,.018,.26,.01);
    if(bakery){
      for(const x of [-.45,.36]){
        put(n,'taper',wicker,x,1.097,.40,.37,.11,.23);
        for(let i=0;i<4;i++){
          const xx=x+(i-1.5)*.145;
          put(n,'sphere',crust,xx,1.164,.41,.083,.081,.202,-.23,-.19);
          for(const z of [.32,.43,.53])put(n,'sphere',cream,xx,1.229,z,.051,.014,.015,0,.29);
        }
      }
    }else{
      const kettle=group(n,'Copper kettle',.21,0,.035);
      put(kettle,'sphere',copper,.34,1.24,.38,.202,.203,.186);
      put(kettle,'sphere',s.metal,.34,1.415,.38,.152,.038,.145);
      put(kettle,'sphere',s.trim,.34,1.46,.38,.041,.033,.04);
      put(kettle,'ring',copper,.53,1.30,.38,.108,.137,.089);
      put(kettle,'taper',copper,.14,1.32,.38,.066,.231,.067,0,0,.73);
      flues.push({origin:kettle.localToWorld(new T.Vector3(.068,1.41,.38)),kettle:true});
      for(const x of [-.50,.03]){
        put(n,'cylinder',glaze,x,1.116,.54,.077,.137,.077);
        put(n,'cylinder',mat('#663f32'),x,1.188,.54,.060,.008,.06);
        put(n,'ring',glaze,x+.079,1.13,.54,.045,.047,.04);
      }
    }
    lamps.push([x,y+1.80,z+.55]);pools.push([x,z+.7,1.7]);
  }
  stall(-7.45,2.65,.16,cranberry);stall(-4.20,3.07,-.24,green);
  function bench(x,z,rot){
    const n=group(world,'Bench',x,ground(x,z),z);n.rotation.y=rot;
    for(const xx of [-.46,.46])for(const zz of [-.12,.12])put(n,'box',s.metal,xx,.18,zz,.06,.36,.06);
    for(const zz of [-.14,0,.14])put(n,'box',s.trim,0,.38,zz,1.16,.065,.105);
    for(const xx of [-.47,.47])put(n,'box',s.metal,xx,.60,-.16,.045,.51,.046);
    for(const yy of [.65,.80])put(n,'box',s.wood,0,yy,-.16,1.16,.10,.07);
    put(n,'box',s.snow,0,.86,-.16,1.18,.045,.095);
  }
  bench(9.06,8.14,-.50);bench(-5.4,2.0,-.64);
  // Parcels waiting for the morning post. The skis sit under a slatted deck.
  const sled=group(world,'Parcel sledge',10.63,ground(10.63,7.94),7.94);sled.rotation.y=-.48;
  for(const side of [-1,1]){
    put(sled,'box',s.trim,side*.23,.074,0,.07,.073,1.12);
    beam(sled,[side*.23,.076,.51],[side*.23,.17,.65],.064,s.trim);
    for(const z of [-.34,.33])put(sled,'box',s.metal,side*.23,.166,z,.048,.17,.048);
  }
  for(let i=0;i<5;i++)put(sled,'box',s.wood,(i-2)*.115,.26,0,.102,.063,.95);
  for(const [x,y,z,w,h,d,paper] of [[0,.44,-.16,.50,.30,.46,wicker],[-.055,.68,-.17,.33,.18,.32,cream],[.04,.40,.23,.37,.22,.27,cream]]){
    put(sled,'box',paper,x,y,z,w,h,d);
    put(sled,'box',cranberry,x,y,z,.026,h+.008,d+.008);
    put(sled,'box',s.trim,x,y,z,w+.008,h+.012,.018);
  }
  const sole=painted(64,112,(ctx)=>{
    ctx.fillStyle='rgba(65,57,72,.62)';
    ctx.beginPath();ctx.ellipse(32,39,19,29,-.08,0,Math.PI*2);ctx.fill();
    ctx.beginPath();ctx.roundRect(17,72,30,28,7);ctx.fill();
  });
  const imprint=new T.MeshBasicMaterial({map:sole,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2});
  for(const [x0,z0,x1,z1,steps] of [[-7.32,4.60,-4.82,4.35,9],[9.95,3.33,10.15,7.10,13]]){
    const dx=x1-x0,dz=z1-z0,angle=Math.atan2(dx,dz),up=new T.Vector3(0,1,0);
    for(let i=0;i<steps;i++){
      const side=i%2?1:-1,u=i/(steps-1),x=x0+u*dx+.085*side*Math.cos(angle),z=z0+u*dz-.085*side*Math.sin(angle);
      const n=new T.Vector3(ground(x-.10,z)-ground(x+.10,z),.2,ground(x,z-.10)-ground(x,z+.10)).normalize();
      const mark=put(world,'plane',imprint,x,ground(x,z)+.030,z,.14,.25,1);
      mark.quaternion.setFromUnitVectors(up,n);mark.rotateY(angle+side*.10);mark.rotateX(-Math.PI/2);
    }
  }
  // The wreath and a lit garland mark the entrance to the square.
  const bulbs=[];
  function festoon(a,b){
    let prev=new T.Vector3(...a);
    for(let i=1;i<=26;i++){
      const t=i/26,p=new T.Vector3(...a).lerp(new T.Vector3(...b),t);p.y-=.59*Math.sin(Math.PI*t);
      beam(world,prev.toArray(),p.toArray(),.025,evergreen);
      if(i%2){put(world,'sphere',s.bulb,p.x,p.y-.04,p.z,.033,.048,.033);bulbs.push([p.x,p.y-.055,p.z]);}prev=p;
    }
  }
  const posts=[[-10.1,3.15],[-6.6,2.0],[-3.7,.91]];
  const tops=posts.map(([x,z])=>{const y=ground(x,z);put(world,'cylinder',s.trim,x,y+1.35,z,.052,2.7,.052);return [x,y+2.68,z];});
  festoon(tops[0],tops[1]);festoon(tops[1],tops[2]);world.add(glowPoints(bulbs,s.halo,.58,.88));
  // Smaller terrace lamps are embedded into the retaining wall along the stream.
  for(let i=0;i<18;i++){
    const z=3.6-i*.37,x=-3.83+.043*i,y=ground(x,z);
    put(world,'box',s.stone,x,y-.26,z,.46,.66,.405,0,-.10);
    put(world,'stone',s.snow,x,y+.081,z,.26,.083,.27,0,i);
  }
}

