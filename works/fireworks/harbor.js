import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {atmosphere} from './sky.js';
import {harborBoat} from './authoring/harbor-boat.js';
import {teahouse} from './authoring/teahouse.js';
import {waterfront} from './waterfront.js';
import {glowFactory} from './glow.js';

export function randomSeed(seed){
  return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
}

export function buildHarbor(scene,low,finishes){
  const rand=randomSeed(2691),water=atmosphere(scene,low),solid=[],luminous=[];
  const cube=new T.BoxGeometry(),pane=new T.PlaneGeometry(1,1),tube=new T.CylinderGeometry(1,1,1,6);
  const temp=new T.Object3D(),up=new T.Vector3(0,1,0);
  function part(geometry,x,y,z,sx,sy,sz,color,glow=false,rotation=null){
    temp.position.set(x,y,z);temp.quaternion.identity();if(rotation)temp.quaternion.copy(rotation);
    temp.scale.set(sx,sy,sz);temp.updateMatrix();
    const geo=geometry.index?geometry.toNonIndexed():geometry.clone();geo.applyMatrix4(temp.matrix);geo.deleteAttribute('uv');
    const rgb=new T.Color(color),count=geo.attributes.position.count,colors=new Float32Array(count*3);
    for(let i=0;i<count;i++)rgb.toArray(colors,3*i);
    geo.setAttribute('color',new T.BufferAttribute(colors,3));(glow?luminous:solid).push(geo);
  }
  function box(x,y,z,w,h,d,col,glow){part(cube,x,y,z,w,h,d,col,glow);}
  function beam(a,b,r,col){
    const start=new T.Vector3(...a),end=new T.Vector3(...b),dir=end.clone().sub(start),mid=start.lerp(end,.5),length=dir.length();
    part(tube,mid.x,mid.y,mid.z,r,length,r,col,false,new T.Quaternion().setFromUnitVectors(up,dir.normalize()));
  }
  // Hazy ranges sit behind the luminous waterfront, with no repeated peaks.
  for(let layer=0;layer<3;layer++){
    const vertices=[],colors=[],indices=[],z=-130+layer*16;
    const haze=new T.Color(['#997784','#877080','#745e70'][layer]);
    const crest=new T.Color(['#85697b','#735c71','#604e65'][layer]);
    for(let i=0;i<=160;i++){
      const x=(i-80)*2.4;
      const h=6+3.6*Math.sin(x*.049+layer*2.4)+2.7*Math.sin(x*.091+layer*.67)+1.1*Math.sin(x*.23)+rand()*.8+(2-layer)*1.6;
      vertices.push(x,-2,z+4,x,h*.44,z+2.4,x,h,z);
      for(const t of [.04,.44+Math.sin(x*.07+layer)*.13,1]){
        const c=haze.clone().lerp(crest,t);colors.push(c.r,c.g,c.b);
      }
      if(i){const a=3*i;for(let j=0;j<2;j++)indices.push(a+j-3,a+j-2,a+j,a+j,a+j-2,a+j+1);}
    }
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.setIndex(indices);
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3));scene.add(new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})));
  }
  const makeGlow=glowFactory(),quayGlow=makeGlow('#ffb35f',.64),quayHaze=makeGlow('#f89860',.16);
  waterfront({rand,box,beam,part,pane,cube,scene,atlas:finishes.facades});
  box(0,.20,-66,226,.4,2.8,'#524454');
  for(let x=-110;x<110;x+=2.6){box(x,.93,-64.8,.042,1.46,.042,'#594864');box(x,1.68,-64.8,.14,.13,.14,'#ffcf91',true);}
  for(let x=-106;x<106;x+=2.8+rand()*2.4){
    const lamp=new T.Sprite(quayGlow);lamp.position.set(x,1.56,-64.52);lamp.scale.set(2.3,1.9,1);scene.add(lamp);
    if(rand()<.42){
      const haze=new T.Sprite(quayHaze);haze.position.set(x,2.25,-66);haze.scale.set(12.5,5.5,1);scene.add(haze);
      for(let j=0;j<9;j++)box(x+j*.28-1.12,1.04,-65.6,.13,.57,.08,'#ffc476',true);
    }
  }

  const house=teahouse(T,finishes,low);
  house.position.set(-7.45,0,3.65);house.rotation.y=-.18;scene.add(house);
  const annexe=low?house.clone():teahouse(T,finishes,true);annexe.scale.set(.72,.66,.71);annexe.rotation.y=.68;annexe.position.set(-12.60,0,-3.0);scene.add(annexe);
  const ferry=annexe.clone();ferry.scale.set(.49,.46,.48);ferry.position.set(-3.65,.42,-30.9);ferry.rotation.y=-.31;scene.add(ferry);
  box(-10,.0,1.3,12,.78,11.1,'#675c62');
  // A stone picket edge, landing cleats and staggered paving finish the
  // terrace where its otherwise flat surface faces the panoramic camera.
  for(let row=0;row<8;row++)for(let col=0;col<3;col++){
    const x=-4.22-col*.57,z=-3.65+row*1.36+(col%2)*.15;
    box(x,.399,z,.55,.055,1.31,['#8b8082','#877a79','#948580','#817577'][(row+col)%4]);
  }
  for(const [a,b] of [[-3.8,1.7],[5.12,6.70]]){
    beam([-4.10,.92,a],[-4.10,.92,b],.047,'#76685f');
    for(let i=0;i<=Math.ceil(b-a);i++){
      const z=a+(b-a)*i/Math.ceil(b-a);box(-4.1,.70,z,.15,.61,.15,'#958883');box(-4.1,1.03,z,.19,.085,.19,'#ab9b8e');
    }
  }
  // Descending stone steps and worn corner blocks touch the actual waterline.
  for(let i=0;i<5;i++){
    const top=.53-i*.12;
    box(-4.1+i*.26,top/2-.08,3.45,.38,top+.16,2.8,'#91847f');
  }
  for(let i=0;i<15;i++)box(-4.0,.18,-3.86+i*.67,.19,.34,.64,['#807178','#958781','#827477'][i%3]);
  box(-40,-.18,-32,29,.92,13,'#605861');
  // Wind-trained pine at the edge of the terrace.
  function pine(x,z,scale){
    const map=v=>[x+v[0]*scale,v[1]*scale,z+v[2]*scale];
    const trunk=[[0,0,0],[.12,1.3,0],[-.33,2.45,.12],[.22,3.55,.1],[.66,4.28,.04]];
    for(let i=1;i<trunk.length;i++)beam(map(trunk[i-1]),map(trunk[i]),(.19-.028*i)*scale,'#392d38');
    const sprays=[],tints=[];
    for(let i=0;i<32;i++){
      const y=1.32+i*.095,ang=i*2.42,r=(4.9-y)*(.36+.25*rand());
      const tx=Math.cos(ang)*r+(y-2.4)*.24,tz=Math.sin(ang)*r;
      beam(map([.07,y-.32,0]),map([tx,y,tz]),.039*scale,'#403344');
      for(let k=0;k<12;k++){
        const a=ang+(rand()-.5)*2.7,len=.22+rand()*.40;
        const tip=[tx+len*Math.cos(a),y+.06+rand()*.25,tz+len*Math.sin(a)];
        beam(map([tx,y,tz]),map(tip),.009*scale,'#544039');
        for(let m=0;m<25;m++){
          const u=rand(),xx=tx+(tip[0]-tx)*u,yy=y+(tip[1]-y)*u,zz=tz+(tip[2]-tz)*u;
          const direction=a+(rand()-.5)*4.6,l=.11+rand()*.19,w=.018+rand()*.016;
          const nx=Math.cos(direction),nz=Math.sin(direction),end=map([xx+l*nx,yy+.035+rand()*.13,zz+l*nz]);
          sprays.push(...map([xx-w*nz,yy,zz+w*nx]),...map([xx+w*nz,yy,zz-w*nx]),...end);
          const color=new T.Color(['#33403d','#414b43','#4b5647','#53584a'][m%4]);
          for(let j=0;j<3;j++)tints.push(color.r,color.g,color.b);
        }
      }
    }
    const foliage=new T.BufferGeometry();foliage.setAttribute('position',new T.Float32BufferAttribute(sprays,3));foliage.setAttribute('color',new T.Float32BufferAttribute(tints,3));
    scene.add(new T.Mesh(foliage,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})));
  }
  pine(-6.2,1.7,1.38);pine(-12.9,1.3,1.16);
  for(const [parts,material] of [[solid,new T.MeshStandardMaterial({vertexColors:true,roughness:.85})],[luminous,new T.MeshBasicMaterial({vertexColors:true})]]){
    scene.add(new T.Mesh(mergeGeometries(parts),material));parts.forEach(g=>g.dispose());
  }
  cube.dispose();pane.dispose();tube.dispose();
  const model=harborBoat(T,finishes),boat=new T.Group(),batches=new Map(),originals=new Set();
  model.updateMatrixWorld();
  for(const mesh of model.children){
    originals.add(mesh.geometry);
    const geo=mesh.geometry.index?mesh.geometry.toNonIndexed():mesh.geometry.clone();
    if(!geo.hasAttribute('uv'))geo.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(geo.attributes.position.count*2),2));
    geo.applyMatrix4(mesh.matrixWorld);
    if(!batches.has(mesh.material))batches.set(mesh.material,[]);batches.get(mesh.material).push(geo);
  }
  for(const [material,parts] of batches){boat.add(new T.Mesh(mergeGeometries(parts),material));parts.forEach(p=>p.dispose());}
  originals.forEach(g=>g.dispose());boat.scale.setScalar(1.22);scene.add(boat);
  const fill=new T.HemisphereLight('#ffdbd1','#6d607a',1.48);scene.add(fill);
  const rim=new T.DirectionalLight('#ffc891',1.65);rim.position.set(10,20,-15);scene.add(rim);
  return {water,update(time){water.material.uniforms.clock.value=time;boat.position.set(7+.21*Math.sin(time*.26),.09+.04*Math.sin(time*1.1),-7+.14*Math.cos(time*.27));boat.rotation.set(.011*Math.sin(time),-.29+.022*Math.sin(time*.33),.009*Math.cos(time*.85));}};
}
