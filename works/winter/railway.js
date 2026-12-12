import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {batch,painted,TAU} from './model-kit.js';
import {ground} from './landscape.js';
import {glowPoints,signMaterial} from './surfaces.js';
import spanUrl from './assets/viaduct.glb?url';

import {highLine,railYaw,railOffsetZ} from './route.js';
export async function loadSpan() {return (await new GLTFLoader().loadAsync(spanUrl)).scene;}
export function railway(world,kit,s,span,lamps) {
  const {put,group,mat,beam}=kit;
  const upper=group(world,'High line on a receding diagonal');
  upper.rotation.y=railYaw;upper.position.z=railOffsetZ;
  const curve=highLine;
  const length=curve.getLength();
  function pose(distance) {
    const u=T.MathUtils.euclideanModulo(distance,length)/length,p=curve.getPointAt(u),t=curve.getTangentAt(u);
    return {p,angle:-Math.atan2(t.z,t.x)};
  }
  // Give the GLB's structural shell weathered coursed masonry in world units.
  span.traverse(m=>{
    if(!m.isMesh)return;
    if(m.name.startsWith('Pier')){
      const geo=m.geometry.clone(),p=geo.attributes.position,uv=[];
      for(let i=0;i<p.count;i++)uv.push((p.getX(i)+p.getZ(i)*.48)/3.4,p.getY(i)/2.2);
      geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));m.geometry.dispose();m.geometry=geo; m.material=s.stone;
    } else if(m.name.includes('Snow'))m.material=s.snow;
    else if(m.name.startsWith('Voussoir')||m.name.startsWith('Quoin'))m.material=s.plaster;
    else m.material=s.trim;
  });
  for(let i=-4;i<=5;i++){
    const n=span.clone(true);n.position.set(i*6,-.12,-7);upper.add(n);
  }
  const rail=mat('#9b97a0',{metalness:.52});
  function track(parent,n,fn,step) {
    let prev;
    for(let i=0;i<=n;i++){
      const p=fn(i*step),next=fn(i*step+.02);
      const direction=next.clone().sub(p);direction.y=0;direction.normalize();
      const side=new T.Vector3(-direction.z,0,direction.x);
      const a=p.clone().addScaledVector(side,-.49),b=p.clone().addScaledVector(side,.49);
      if(prev){
        for(const [from,to] of [[prev.a,a],[prev.b,b]])beam(parent,from.toArray(),to.toArray(),.066,rail,.09);
      }
      put(parent,'box',s.timber,p.x,p.y-.105,p.z,.18,.12,1.30,0,-Math.atan2(direction.z,direction.x));
      prev={a,b,p};
    }
  }
  track(upper,Math.floor((length-.4)/.43),d=>curve.getPointAt(d/length),.43);
  // Out-of-view approaches have a solid fill between the portals and the viaduct.
  for(let d=.5;d<length;d+=.83){
    const {p,angle}=pose(d);
    if(p.x>=-27&&p.x<=33)continue;
    put(upper,'box',s.stone,p.x,2.86,p.z,.91,6.34,2.45,0,angle);
    put(upper,'box',s.snow,p.x,5.99,p.z,.91,.11,2.47,0,angle);
  }
  const lower=d=>{const z=41-d,x=7.0+.024*(z-4)**2;return new T.Vector3(x,ground(x,z)+.25,z);};
  // The valley branch disappears behind the east bank; its curve is independent of the high line.
  track(world,196,lower,.39);
  for(let i=-21;i<32;i+=1.5)for(const side of [-1,1]){
    const z=-7+side*1.18;
    put(upper,'box',s.metal,i,6.25,z,.046,.56,.046);
    put(upper,'box',s.metal,i+.75,6.49,z,1.51,.047,.052);
  }
  for(const x of [-3,3,9,15,21]){
    put(upper,'box',s.metal,x,2.72,-5.72,.25,.21,.26);
    put(upper,'sphere',s.bulb,x,2.86,-5.60,.076,.067,.076);lamps.push(upper.localToWorld(new T.Vector3(x,2.88,-5.56)).toArray());
  }
  const enamel=mat('#9e2638',{metalness:.26,roughness:.39}), oxblood=mat('#652331',{metalness:.35});
  const iron=mat('#222833',{metalness:.56,roughness:.46}),rim=mat('#8f8990',{metalness:.58});
  const brass=mat('#ce9146',{metalness:.53});
  const nameplate=signMaterial('Nº  01');
  const train=group(world.parent,'Alpine night express'), vehicles=[], wheels=[];
  const wheelParts=[new T.TorusGeometry(.91,.095,7,36).toNonIndexed(),new T.CylinderGeometry(.24,.24,.25,16).rotateX(Math.PI/2).toNonIndexed()];
  for(let k=0;k<7;k++)wheelParts.push(new T.BoxGeometry(.10,1.72,.115).rotateZ(k*Math.PI/7).toNonIndexed());
  train.rotation.copy(upper.rotation);train.position.copy(upper.position);
  const casting=mergeGeometries(wheelParts);
  wheelParts.forEach(g=>g.dispose());
  function wheelset(node,x,r){
    for(const side of [-1,1]){
      const wheel=put(node,casting,rim,x,r+.025,side*.49,r,r,r);
      wheels.push({wheel,r});
      put(node,'cylinder',iron,x,.42,side*.40,.18,.13,.18,Math.PI/2);
    }
  }
  const coachGlass=new T.MeshBasicMaterial({map:painted(196,130,(c,w,h)=>{
    const light=c.createLinearGradient(0,0,w,h);light.addColorStop(0,'#f1bf76');light.addColorStop(.55,'#ffdf9a');light.addColorStop(1,'#d39358');
    c.fillStyle=light;c.fillRect(0,0,w,h);
    for(const side of [0,1]){
      c.save();if(side){c.translate(w,0);c.scale(-1,1);}
      c.fillStyle='#85453b';c.beginPath();c.moveTo(0,0);c.lineTo(49,0);c.quadraticCurveTo(39,48,15,57);c.lineTo(27,h);c.lineTo(0,h);c.fill();
      c.strokeStyle='#d3a35e';c.lineWidth=3;c.beginPath();c.moveTo(0,57);c.lineTo(17,60);c.stroke();c.restore();
    }
    c.fillStyle='#855842';c.fillRect(0,94,68,36);c.fillRect(140,97,56,33);
    c.fillStyle='#956f4d';c.beginPath();c.ellipse(54,84,13,11,-.2,0,TAU);c.fill();c.fillRect(47,88,20,15);
    c.fillStyle='#6e4937';c.fillRect(0,25,w,5);c.fillRect(92,0,5,h);
  })});
  function carriageRoof(node,x,y,length,width,rise){
    const roofShape=new T.Shape();roofShape.moveTo(-width/2,0);roofShape.quadraticCurveTo(0,rise*1.8,width/2,0);
    roofShape.lineTo(width/2,-.06);roofShape.quadraticCurveTo(0,rise*1.8-.08,-width/2,-.06);roofShape.closePath();
    const g=new T.ExtrudeGeometry(roofShape,{depth:length,bevelEnabled:false,curveSegments:12});g.rotateY(Math.PI/2);
    put(node,g,iron,x-length/2,y,0);
  }
  function vehicle(name,offset,len) {
    const n=group(train,name),body=group(n,'Frame and carriage');
    put(body,'box',iron,0,.68,0,len,.21,1.16);
    put(body,'box',brass,0,.78,0,len,.055,1.24);
    put(body,'box',iron,-len/2-.10,.46,0,.32,.10,.15);
    vehicles.push({n,offset});return {n,body};
  }
  const {n:engine,body}=vehicle('Locomotive',0,3.72);
  put(body,'cylinder',enamel,.36,1.20,0,.48,2.49,.48,0,0,Math.PI/2);
  put(body,'cylinder',iron,1.51,1.20,0,.50,.45,.50,0,0,Math.PI/2);
  for(const x of [-.68,-.02,.65,1.72])put(body,'cylinder',brass,x,1.2,0,.489,.041,.489,0,0,Math.PI/2);
  put(body,'taper',iron,1.29,1.96,0,.15,.64,.15);put(body,'cylinder',iron,1.29,2.28,0,.22,.12,.22);
  put(body,'sphere',brass,.26,1.73,0,.18,.24,.18);put(body,'sphere',enamel,-.28,1.68,0,.22,.18,.22);
  put(body,'box',enamel,-1.22,1.32,0,1.02,1.16,1.24);
  for(const side of [-1,1]){
    put(body,'box',brass,-1.22,1.60,side*.632,.76,.50,.035);
    put(body,'box',s.pane,-1.22,1.60,side*.655,.66,.40,.025);
    put(body,'plane',nameplate,-1.22,1.12,side*.64,.60,.16,1,0,side<0?Math.PI:0);
  }
  carriageRoof(body,-1.24,1.93,1.37,1.55,.17);
  // Smokebox dog bolts, safety valves, running boards and exposed steam lines.
  put(body,'cylinder',iron,1.78,1.20,0,.46,.12,.46,0,0,Math.PI/2);
  put(body,'cylinder',rim,1.86,1.20,0,.29,.037,.29,0,0,Math.PI/2);
  put(body,'cylinder',iron,1.89,1.20,0,.26,.039,.26,0,0,Math.PI/2);
  for(let k=0;k<12;k++){
    const a=k*TAU/12;put(body,'sphere',brass,1.854,1.2+.396*Math.sin(a),.396*Math.cos(a),.026,.033,.033);
  }
  for(const side of [-1,1]){
    const z=side*.50;
    beam(body,[-.82,1.41,z],[1.63,1.41,z],.033,brass);
    for(const x of [-.71,-.12,.52,1.20,1.57])put(body,'sphere',brass,x,1.41,z,.047,.047,.047);
    put(body,'cylinder',iron,1.21,.55,side*.57,.175,.49,.175,0,0,Math.PI/2);
    for(let j=0;j<2;j++)put(body,'box',iron,-1.53,.38+j*.15,side*(.78-.04*j),.40,.04,.19);
    for(let j=0;j<10;j++)put(body,'sphere',brass,-1.65+j*.097,1.01,side*.65,.014,.014,.014);
    put(body,'box',brass,-1.22,1.77,side*.64,.98,.025,.032);
    beam(body,[1.78,.70,side*.60],[2.15,.19,side*.32],.049,rim);
    for(let j=0;j<4;j++)beam(body,[1.79,.67,side*(.09+j*.14)],[2.16,.25,side*(.05+j*.11)],.033,iron);
  }
  put(body,'taper',brass,.62,1.78,0,.072,.27,.072);
  put(body,'sphere',brass,.62,1.94,0,.088,.065,.088);
  put(body,'cylinder',brass,1.85,1.47,0,.16,.22,.16,0,0,Math.PI/2);
  put(body,'sphere',s.bulb,1.99,1.47,0,.09,.11,.11);
  body.add(glowPoints([[2.01,1.49,.03]],s.halo,1.68,1));
  for(const x of [-1.29,-.47,.36,1.21])wheelset(engine,x,x>1?.27:.35);
  for(const side of [-1,1])put(body,'box',rim,-.42,.34,side*.68,2.16,.07,.054);
  batch(body);
  const tender=vehicle('Coal tender',-3.2,2.10);
  put(tender.body,'box',oxblood,0,.99,0,2.07,.51,1.20);
  for(let i=0;i<62;i++)put(tender.body,'stone',iron,(i%11-5)*.165,1.26+.075*Math.sin(i*7.39),(Math.floor(i/11)-2.4)*.18,.15,.11,.14,0,i);
  for(const side of [-1,1]){
    put(tender.body,'box',brass,0,1.15,side*.61,1.98,.025,.032);
    put(tender.body,'plane',nameplate,0,1.0,side*.62,.52,.145,1,0,side<0?Math.PI:0);
  }
  wheelset(tender.n,-.64,.24);wheelset(tender.n,.64,.24);batch(tender.body);
  for(let i=0;i<3;i++){
    const car=vehicle('Sleeping carriage '+(i+1),-6.39-i*4.27,4.0);
    put(car.body,'box',enamel,0,1.15,0,3.95,.92,1.29);
    carriageRoof(car.body,0,1.61,4.07,1.54,.19);
    put(car.body,'box',oxblood,0,1.79,0,3.40,.14,.49);
    carriageRoof(car.body,0,1.86,3.53,.65,.064);
    for(const xx of [-1.28,1.28])put(car.body,'box',iron,xx,.41,0,.80,.20,.91);
    for(const xx of [-2.04,2.04])put(car.body,'box',iron,xx,1.05,0,.14,.82,.72);
    for(const side of [-1,1]){
      const z=side*.656;
      put(car.body,'box',brass,0,1.1,z,3.87,.042,.04);
      put(car.body,'box',brass,0,.87,z,3.88,.042,.04);
      for(let j=0;j<7;j++){
        const x=-1.58+j*.525;
        put(car.body,'box',brass,x,1.38,z,.44,.37,.046);
        put(car.body,'plane',coachGlass,x,1.38,z+side*.031,.36,.29,1,0,side<0?Math.PI:0);
        put(car.body,'box',oxblood,x,.981,z,.40,.135,.035);
      }
    }
    for(const x of [-1.46,-.94,.94,1.46])wheelset(car.n,x,.25);
    batch(car.body);
  }
  const start=curve.getLength()*.581;
  return {engine,update(t){
    const distance=start+t*1.08;
    for(const {n,offset} of vehicles){const {p,angle}=pose(distance+offset);n.position.copy(p);n.rotation.y=angle;}
    for(const {wheel,r} of wheels)wheel.rotation.z=-distance/r;
  },chimney(t,age){
    const {p,angle}=pose(start+(t-age)*1.08);
    p.x+=1.29*Math.cos(angle);p.y+=2.39;p.z-=1.29*Math.sin(angle);return train.localToWorld(p);
  },length};
}

export function weather(scene,rail,s,random,low) {
  const count=low?430:990,positions=new Float32Array(count*3);
  for(let i=0;i<count;i++){positions[3*i]=(random()-.5)*53;positions[3*i+1]=random()*19;positions[3*i+2]=random()*41-16;}
  const flakes=new T.BufferGeometry();flakes.setAttribute('position',new T.BufferAttribute(positions,3));
  const t={value:0},amount={value:1},pixel={value:1};
  const snow=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{t,amount,pixel},
    vertexShader:`uniform float t,amount,pixel;varying float alpha;void main(){vec3 p=position;
    float id=fract(sin(dot(p.xz,vec2(12.981,21.233)))*4128.44);
    p.y=mod(p.y-t*(.42+id*.48),19.);p.x+=.42*sin(t*.36+p.z)+.30*sin(t*.18+p.y);
    vec4 mv=modelViewMatrix*vec4(p,1.);
    alpha=step(id,amount)*.65*smoothstep(2.,6.,-mv.z)*(1.-smoothstep(30.,47.,-mv.z));
    gl_PointSize=clamp((24.+32.*id)/max(1.,-mv.z),1.,5.)*pixel;gl_Position=projectionMatrix*mv;}`,
    fragmentShader:'varying float alpha;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(.82,.87,.99,alpha*(1.-smoothstep(.18,1.,d)));}'});
  const points=new T.Points(flakes,snow);points.frustumCulled=false;points.name='Drifting snow';scene.add(points);
  const mist=painted(128,128,(c)=>{
    for(let i=0;i<135;i++){
      const a=random()*TAU,r=random()**.65*40,x=64+Math.cos(a)*r,y=64+Math.sin(a)*r,sz=9+random()*16;
      const g=c.createRadialGradient(x,y,0,x,y,sz);
      g.addColorStop(0,'rgba(225,218,232,.25)');g.addColorStop(1,'rgba(181,175,204,0)');c.fillStyle=g;c.fillRect(x-sz,y-sz,sz*2,sz*2);
    }
  });
  const smoke=Array.from({length:low?18:30},(_,i)=>{
    const m=new T.SpriteMaterial({map:mist,transparent:true,depthWrite:false,color:'#ede3e9'});
    const sprite=new T.Sprite(m);sprite.name='Chimney steam '+i;scene.add(sprite);return sprite;
  });
  return {pixel,update(seconds,settings,trainTime=seconds){
    t.value=seconds;amount.value=settings.snow;
    smoke.forEach((spr,i)=>{
      const age=(i/smoke.length*4.8+seconds)%4.8,p=rail.chimney(trainTime,age);
      spr.position.copy(p);spr.position.x-=age*.55;spr.position.y+=Math.pow(age,.72)*.97+.10*Math.sin(i*2.4+seconds*.4)*age;
      spr.position.z+=.16*Math.sin(i*13+age*.54)*age;
      spr.scale.setScalar(.26+age*.47);spr.material.rotation=i*12+age*.24;
      spr.material.opacity=.77*Math.min(age*7,1)*(1-age/4.8);
    });
  }};
}

