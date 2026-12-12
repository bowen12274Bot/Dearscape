import * as T from 'three';
import {ground} from './landscape.js';
import {TAU,painted} from './model-kit.js';

// Separate pivots keep hands, parcels and hat brims attached through each gesture.
// All the coloured pieces across the cast share one instanced draw per shape.
export function townspeople(scene,kit) {
  const poses=new T.Group(), shapes=new Map();
  const cloth=new T.MeshStandardMaterial({roughness:.91});
  const coatShape=new T.LatheGeometry([[.16,0],[.183,.025],[.17,.15],[.14,.33],[.17,.47],[.125,.53],[.07,.55]].map(([x,y])=>new T.Vector2(x,y)),16);
  const ink='#322f38', boot='#503b35', brass='#d2a55d', wool='#e4ceb0';
  function joint(parent,x=0,y=0,z=0){
    const node=new T.Object3D();node.position.set(x,y,z);parent.add(node);return node;
  }
  function piece(parent,geometry,color,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0){
    const g=kit.geometry[geometry]||geometry;
    const n=joint(parent,x,y,z);n.scale.set(sx,sy,sz);n.rotation.set(rx,ry,rz);
    if(!shapes.has(g))shapes.set(g,[]);
    shapes.get(g).push([n,color]);return n;
  }
  const oval=(p,c,x,y,z,a,b,d)=>piece(p,'sphere',c,x,y,z,a,b,d);
  function person({x,z,yaw,size=1,coat,scarf,skin,hair,cap,apron,bag,bagHand=0}){
    const root=joint(poses,x,ground(x,z),z);root.rotation.y=yaw;root.scale.setScalar(size);
    const hips=joint(root,0,.64,0),torso=joint(hips);
    piece(torso,coatShape,coat,0,-.16,0,1,1.24,.82);
    piece(torso,'box',scarf,-.023,.20,.13,.018,.43,.012);
    for(const y of [.04,.16,.28])oval(torso,brass,.015,y,.133,.014,.014,.008);
    if(apron){
      piece(torso,'box',apron,0,.06,.138,.25,.40,.015);
      piece(torso,'box',boot,0,.13,.149,.28,.027,.012);
      piece(torso,'box',apron,0,.22,.148,.15,.25,.013);
    }
    const head=joint(torso,0,.56,0);
    oval(head,hair,0,.064,-.025,.122,.156,.115);
    oval(head,skin,0,.061,.027,.109,.142,.102);
    oval(head,skin,0,.059,.124,.030,.035,.034);
    for(const a of [-1,1]){
      oval(head,skin,a*.105,.056,.01,.025,.041,.024);
      oval(head,ink,a*.047,.094,.115,.011,.012,.007);
      piece(head,'box',hair,a*.046,.111,.114,.037,.008,.008,0,0,a*.09);
    }
    oval(head,cap,0,.190,-.015,.134,.102,.132);
    piece(head,'cylinder',cap,0,.158,.003,.136,.040,.13);
    if(apron)oval(head,cap,0,.153,.086,.125,.023,.086);
    else{
      oval(head,scarf,0,.28,-.033,.045,.040,.045);
      for(let i=0;i<15;i++){
        const a=TAU*i/15;
        oval(head,cap,.132*Math.sin(a),.16,.128*Math.cos(a),.009,.021,.009);
      }
    }
    oval(torso,scarf,0,.495,.012,.138,.055,.125);
    piece(torso,'box',scarf,.065,.385,.131,.072,.20,.028,0,0,.27);
    for(const y of [.31,.335])piece(torso,'box',wool,.085,y,.149,.066,.009,.009,0,0,.27);
    const arms=[],legs=[];
    for(const a of [-1,1]){
      const arm=joint(torso,a*.15,.407,0),elbow=joint(arm,0,-.181,0);
      arm.rotation.z=a*.12;
      oval(arm,coat,0,-.075,0,.072,.143,.070);
      oval(elbow,coat,0,-.085,0,.057,.128,.058);
      piece(elbow,'cylinder',scarf,0,-.17,0,.052,.032,.052);
      const hand=joint(elbow,0,-.213,.006);
      oval(hand,apron?skin:boot,0,0,0,.051,.061,.045);
      oval(hand,apron?skin:boot,-a*.031,.005,.030,.025,.038,.022);
      arms.push({arm,elbow,hand});
      const thigh=joint(hips,a*.087,-.045,0),knee=joint(thigh,0,-.274,0);
      oval(thigh,ink,0,-.112,0,.069,.176,.074);
      oval(knee,ink,0,-.119,0,.059,.166,.059);
      piece(knee,'cylinder',boot,0,-.203,0,.062,.126,.064);
      oval(knee,boot,0,-.238,.037,.071,.055,.113);
      legs.push({thigh,knee});
    }
    if(bag){
      const hand=arms[bagHand].hand;
      piece(hand,'ring',boot,0,-.076,0,.105,.10,.09,0,Math.PI/2);
      piece(hand,'taper',bag,0,-.20,0,.097,.18,.145);
      for(const y of [-.14,-.19,-.25])piece(hand,'cylinder',brass,0,y,0,.099,.012,.146);
    }
    return {root,hips,torso,head,arms,legs,x,z,yaw,size};
  }
  const common={skin:'#bc805f',hair:'#563e38',cap:'#39464c',scarf:wool};
  function cast(x,z,yaw,coat,extra={}){return person({...common,x,z,yaw,coat,...extra});}
  const baker=cast(-7.42,2.74,.16,'#6b665b',{apron:'#ded2b8',cap:'#ddc5a1',size:1.07});
  const server=cast(-4.39,3.20,-.20,'#3f5550',{apron:'#dec295',cap:'#a34a48',size:1.12});
  const shopper=cast(-4.70,4.00,2.25,'#99404b',{bag:'#a4794e',bagHand:1,cap:'#dbb888',size:1.05});
  const courier=cast(-6.4,4.45,0,'#344d59',{cap:'#885449',scarf:'#cb975f',bag:'#76533b'});
  const parent=cast(9.47,6.95,-2.52,'#8d4544',{cap:'#c9bcb1',bag:'#a07b4e',size:1.06});
  const child=cast(9.93,6.78,-2.32,'#37666a',{cap:'#ab4144',scarf:'#d6a456',size:.74});
  const postman=cast(10.32,4.9,0,'#455574',{cap:'#383b47',scarf:'#b69773',bag:'#9c7055',size:1.05});
  const castList=[baker,server,shopper,courier,parent,child,postman];
  const cup=joint(poses);
  piece(cup,'cylinder','#488884',0,.016,0,.075,.14,.075);
  piece(cup,'cylinder','#f2d9a6',0,.083,0,.077,.012,.077);
  piece(cup,'cylinder','#6d4939',0,.084,0,.060,.005,.060);
  piece(cup,'ring','#d0dccb',.076,.025,0,.043,.045,.035);
  const servingHand=new T.Vector3(),receivingHand=new T.Vector3();
  const dog=joint(poses,9.65,ground(9.65,7.56),7.56);dog.rotation.y=-1.26;
  const fur='#b97d51',muzzle='#e5c597',paw='#87573e';
  oval(dog,fur,0,.32,0,.12,.14,.26);
  const neck=joint(dog,0,.38,.175);
  oval(neck,fur,0,.085,.045,.111,.135,.134);
  oval(neck,muzzle,0,.044,.16,.077,.062,.093);
  oval(neck,ink,0,.066,.232,.043,.031,.033);
  for(const a of [-1,1]){
    oval(neck,paw,a*.095,.078,.036,.044,.114,.067);
    oval(neck,ink,a*.055,.111,.15,.014,.017,.012);
    for(const z of [-.149,.141]){
      oval(dog,fur,a*.081,.178,z,.048,.145,.057);
      oval(dog,paw,a*.081,.060,z+.022,.049,.048,.077);
    }
  }
  const tail=joint(dog,0,.36,-.198);
  piece(tail,'sphere',fur,0,.085,-.095,.049,.149,.051,-.75);
  const shade=painted(64,64,(c,w,h)=>{
    const g=c.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);
    g.addColorStop(0,'rgba(51,43,66,.62)');g.addColorStop(.45,'rgba(51,43,66,.38)');g.addColorStop(1,'rgba(51,43,66,0)');c.fillStyle=g;c.fillRect(0,0,w,h);
  });
  const shadow=new T.MeshBasicMaterial({map:shade,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2});
  for(const p of castList){
    p.contact=kit.put(scene,'plane',shadow,p.x,0,p.z,.69*p.size,.43*p.size,1,-Math.PI/2);
  }
  const batches=[];
  for(const [geo,nodes] of shapes){
    const mesh=new T.InstancedMesh(geo,cloth,nodes.length);mesh.name='Townspeople';mesh.frustumCulled=false;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.receiveShadow=true;
    nodes.forEach(([,color],i)=>mesh.setColorAt(i,new T.Color(color)));
    scene.add(mesh);batches.push([mesh,nodes]);
  }
  function reach(p,which,upper,lower){
    const a=p.arms[which];a.arm.rotation.set(-upper,0,which===0?-.12:.12);a.elbow.rotation.set(-lower,0,0);
  }
  // Keep the palms together during the transfers, even on the sloping terrace.
  const down=new T.Vector3(0,-1,0),axis=new T.Vector3(),bend=new T.Vector3(),elbowAt=new T.Vector3();
  const local=new T.Vector3(),goal=new T.Vector3(),meet=new T.Vector3(),forearm=new T.Quaternion();
  function guideHand(limb,weight){
    if(weight<=0)return;
    const {arm,elbow,hand}=limb;
    local.copy(meet);arm.parent.worldToLocal(local);local.sub(arm.position);
    goal.setFromMatrixPosition(hand.matrixWorld);arm.parent.worldToLocal(goal);
    goal.sub(arm.position).lerp(local,weight);
    const a=elbow.position.length(),b=hand.position.length(),d=T.MathUtils.clamp(goal.length(),.08,a+b-.001);
    axis.copy(goal).normalize();bend.copy(down).addScaledVector(axis,-down.dot(axis)).normalize();
    const along=(a*a-b*b+d*d)/(2*d);
    elbowAt.copy(axis).multiplyScalar(along).addScaledVector(bend,Math.sqrt(Math.max(0,a*a-along*along)));
    arm.quaternion.setFromUnitVectors(down,local.copy(elbowAt).normalize());
    forearm.setFromUnitVectors(local.copy(hand.position).normalize(),goal.copy(axis).multiplyScalar(d).sub(elbowAt).normalize());
    elbow.quaternion.copy(arm.quaternion).invert().multiply(forearm);arm.updateMatrixWorld(true);
  }
  const up=new T.Vector3(0,1,0),normal=new T.Vector3();
  function stroll(p,t,travelX,travelZ,period){
    // Walk an elongated loop with rounded turns. Stride shortens as the walker slows.
    const u=t*TAU/period,dx=travelX*Math.cos(u),dz=-travelZ*Math.sin(u);
    p.root.position.x=p.x+travelX*Math.sin(u);p.root.position.z=p.z+travelZ*Math.cos(u);
    p.root.rotation.y=Math.atan2(dx,dz);
    const speed=Math.min(1,Math.hypot(dx,dz)*TAU/period/.56);
    const step=t*TAU/1.17;
    p.hips.position.y=.64+.022*speed*Math.abs(Math.cos(step));
    p.legs.forEach(({thigh,knee},i)=>{
      const gait=Math.sin(step+i*Math.PI)*speed;
      thigh.rotation.x=-.45*gait;knee.rotation.x=.48*Math.max(0,-gait);
      reach(p,i,-.31*gait,.24);
    });
  }
  return function update(t){
    castList.forEach((p,i)=>{
      const beat=Math.sin(.95*t+i);p.torso.rotation.z=.016*beat;
      p.head.rotation.y=.16*Math.sin(.65*t+i);p.head.rotation.x=.038*beat;
      reach(p,0,.07,.28);reach(p,1,.03,.32);
    });
    const phase=T.MathUtils.euclideanModulo(t-14.75,12);
    const serve=Math.max(0,1-Math.min(phase,12-phase)/2.0,1-Math.abs(phase-6)/1.9);
    const sip=T.MathUtils.smoothstep(phase,.38,1.9)*(1-T.MathUtils.smoothstep(phase,3.7,5.4));
    reach(server,0,.93+.57*serve,1.32-.74*serve);server.head.rotation.x=.10*serve;
    reach(shopper,0,.31+1.15*serve+.78*sip,.68+1.42*sip);shopper.torso.rotation.x=.09*serve;
    const knead=.5+.5*Math.sin(t*2);
    for(let i=0;i<2;i++)reach(baker,i,.71+.22*knead,.58-.24*knead);
    baker.torso.rotation.x=.10+.13*knead;
    const point=.5+.5*Math.cos((t-9)*TAU/12);
    reach(child,0,.12+1.52*point,.27);parent.head.rotation.y=-.45-.22*point;
    neck.rotation.x=.27+.28*Math.sin(t*1.38);neck.rotation.y=.22*Math.sin(t*.98);
    tail.rotation.y=.77*Math.sin(t*5.7);
    stroll(courier,t+.31,1.00,.29,14);stroll(postman,t+1,.26,1.37,18);
    for(const p of castList){
      const {x,z}=p.root.position,y=ground(x,z);
      const counterPlatform=(p===baker||p===server) ? .12 : 0;
      p.root.position.y=y+counterPlatform;
      p.contact.position.set(x,y+.027,z);
      normal.set(ground(x-.1,z)-ground(x+.1,z),.2,ground(x,z-.1)-ground(x,z+.1)).normalize();
      p.contact.quaternion.setFromUnitVectors(up,normal);p.contact.rotateY(p.root.rotation.y);p.contact.rotateX(-Math.PI/2);
    }
    poses.updateMatrixWorld(true);
    const vendor=server.arms[0],guest=shopper.arms[0];
    meet.setFromMatrixPosition(vendor.hand.matrixWorld).lerp(receivingHand.setFromMatrixPosition(guest.hand.matrixWorld),.5);
    const contact=T.MathUtils.smoothstep(serve,.60,.84);
    guideHand(vendor,contact);guideHand(guest,contact);
    servingHand.setFromMatrixPosition(vendor.hand.matrixWorld);
    receivingHand.setFromMatrixPosition(guest.hand.matrixWorld);
    const take=T.MathUtils.smoothstep(phase,0,.32)*(1-T.MathUtils.smoothstep(phase,5.8,6.15));
    cup.position.lerpVectors(servingHand,receivingHand,take);cup.position.y+=.022;
    cup.rotation.z=-.19*sip;cup.updateMatrixWorld(true);
    for(const [mesh,nodes] of batches){
      nodes.forEach(([n],i)=>mesh.setMatrixAt(i,n.matrixWorld));
      mesh.instanceMatrix.needsUpdate=true;
    }
  };
}
