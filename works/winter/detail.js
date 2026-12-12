import * as T from 'three';
import {painted,randomStream,TAU} from './model-kit.js';
import {ground,riverX} from './landscape.js';

// Tileable multi-scale relief. World coordinates keep gravity-facing snow and
// vertical stone at the same physical grain size on differently scaled meshes.
export function reliefMap(){
  const rand=randomStream(486), sizes=[4,8,16,32,64,128];
  const grids=sizes.map(n=>Float32Array.from({length:n*n},()=>rand()));
  return painted(512,512,(ctx,w,h)=>{
    const data=ctx.createImageData(w,h);
    function sample(x,y,n,g){
      const i=Math.floor(x),j=Math.floor(y);
      let a=x-i,b=y-j;a=a*a*(3-2*a);b=b*b*(3-2*b);
      const get=(xx,yy)=>g[(yy%n)*n+xx%n];
      return (get(i,j)*(1-a)+get(i+1,j)*a)*(1-b)+(get(i,j+1)*(1-a)+get(i+1,j+1)*a)*b;
    }
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const v=sizes.map((n,i)=>sample(x/w*n,y/h*n,n,grids[i]));
      const base=v[0]*.24+v[1]*.22+v[2]*.18+v[3]*.16+v[4]*.11+v[5]*.09,idx=(y*w+x)*4;
      data.data[idx]=base*255;data.data[idx+1]=v[2]*255;data.data[idx+2]=rand()*255;data.data[idx+3]=255;
    }
    ctx.putImageData(data,0,0);
  });
}
export function detailMaterial(material,texture,strength=.23,scale=.44){
  texture.wrapS=texture.wrapT=T.RepeatWrapping;texture.colorSpace=T.NoColorSpace;
  material.userData.grain=texture;
  material.customProgramCacheKey=()=>String(strength)+'/'+scale;
  material.onBeforeCompile=shader=>{
    shader.uniforms.grainMap={value:texture};
    shader.vertexShader='varying vec3 surfaceWorld;\n'+shader.vertexShader.replace('#include <project_vertex>',`
    vec4 grainPosition=vec4(transformed,1.);
    #ifdef USE_INSTANCING
      grainPosition=instanceMatrix*grainPosition;
    #endif
    surfaceWorld=(modelMatrix*grainPosition).xyz;
    #include <project_vertex>`);
    shader.fragmentShader='varying vec3 surfaceWorld; uniform sampler2D grainMap;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec3 wp=surfaceWorld*${scale.toFixed(3)};
      vec3 rawNormal=normalize(cross(dFdx(surfaceWorld),dFdy(surfaceWorld)));
      vec3 axis=pow(abs(rawNormal),vec3(4.));axis/=max(.0001,axis.x+axis.y+axis.z);
      vec3 gr=texture2D(grainMap,wp.yz).rgb*axis.x+texture2D(grainMap,wp.xz).rgb*axis.y+texture2D(grainMap,wp.xy).rgb*axis.z;
      float relief=gr.r*.62+gr.g*.27+gr.b*.11;
      diffuseColor.rgb*=1.+(relief-.5)*${(strength*2.9).toFixed(3)};
    `).replace('#include <normal_fragment_maps>',`
      #include <normal_fragment_maps>
      vec3 q0=dFdx(vViewPosition),q1=dFdy(vViewPosition);
      vec3 r1=cross(q1,normal),r2=cross(normal,q0);
      float det=dot(q0,r1);
      normal=normalize(abs(det)*normal+sign(det)*(dFdx(relief)*r1+dFdy(relief)*r2)*${(strength*.033).toFixed(3)});
    `);
  };
}
export function wildBank(world,kit,s,random,branch){
  const {put,beam}=kit;
  const dried=kit.mat('#746259'),seed=kit.mat('#7e695b'),rock=kit.mat('#686571');
  const stems=[],tips=[];
  function tuft(x,z,size) {
    const y=ground(x,z);
    for(let j=0;j<5;j++){
      const a=random()*TAU,r=size*(.1+random()*.5),h=size*(.55+random()*.5);
      const top=[x+Math.sin(a)*r,y+h,z+Math.cos(a)*r];
      stems.push(x,y-.015,z,...top);tips.push(...top);
      for(let k=0;k<2;k++){
        const t=.50+.16*k;
        stems.push(x+(top[0]-x)*t,y+h*t,z+(top[2]-z)*t,top[0]+.08*Math.sin(a+k),top[1]-.07,top[2]+.08*Math.cos(a+k));
      }
    }
  }
  for(let i=0;i<440;i++){
    const z=random()*33-10,side=random()<.68?-1:1;
    const x=riverX(z)+side*(1.75+random()**1.8*4.1);
    if(x>5.1&&z>0)continue;
    tuft(x,z,.13+random()**2*.45);
  }
  for(let i=0;i<96;i++){
    const z=3+random()*16,x=-1-random()*13,r=.09+random()**2*.38;
    const y=ground(x,z);
    if(i%3===0)tuft(x,z,.2+random()*.4);
    if(x>-7.95&&x< -3.70&&z>2.65&&z<4.99)continue;
    put(world,'stone',rock,x,y-.025,z,r,r*.72,r*.9,0,i);
    put(world,'stone',s.snow,x,y+r*.23,z,r*.98,r*.66,r*.91,0,i);
  }
  const geom=new T.BufferGeometry();geom.setAttribute('position',new T.Float32BufferAttribute(stems,3));
  const lines=new T.LineSegments(geom,new T.LineBasicMaterial({color:dried.color}));lines.name='Meadow stalks in the snow';world.add(lines);
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(tips,3));
  world.add(new T.Points(g,new T.PointsMaterial({color:seed.color,size:.038})));

  // A near spruce limb crosses the upper corner. Each spray has individual
  // needles, snow cushions and pendant cones on a tapering wooden twig.
  const stem=kit.mat('#60473d'),cone=kit.mat('#805b47'),scale=kit.mat('#a98067');
  const needlePos=[],needleCol=[];
  function twig(a,b,r){
    const delta=b.clone().sub(a),mid=a.clone().lerp(b,.5);
    const wood=put(branch,'taper',stem,mid.x,mid.y,mid.z,r,delta.length(),r);
    wood.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize());
  }
  function spray(a,b,size){
    twig(a,b,.019*size);
    const dir=b.clone().sub(a).normalize(),u=new T.Vector3().crossVectors(dir,new T.Vector3(0,1,0)).normalize(),v=new T.Vector3().crossVectors(dir,u);
    const col=new T.Color();
    for(let i=0;i<82;i++){
      const t=i/82,root=a.clone().lerp(b,t),angle=i*2.399+random()*.62,len=(.10+.10*random())*(1-t*.50)*size;
      const radial=u.clone().multiplyScalar(Math.cos(angle)).addScaledVector(v,Math.sin(angle));
      const tip=root.clone().addScaledVector(radial,len).addScaledVector(dir,len*.79),edge=root.clone().addScaledVector(u,.013*size);
      needlePos.push(...root.toArray(),...edge.toArray(),...tip.toArray());
      col.set(random()<.17?'#819d93':random()<.5?'#465d51':'#3c4946');needleCol.push(col.r,col.g,col.b,col.r,col.g,col.b,col.r*1.4,col.g*1.3,col.b*1.2);
    }
    if(random()<.78){
      const pos=a.clone().lerp(b,.48);put(branch,'stone',s.snow,pos.x,pos.y+.056*size,pos.z,.15*size,.084*size,.12*size,.1,random()*6);
    }
  }
  const a=new T.Vector3(-6.7,10.7,15),b=new T.Vector3(-1.9,11.5,17);
  twig(a,b,.105);
  for(let i=0;i<24;i++){
    const t=i/24,root=a.clone().lerp(b,t),side=i%2?1:-1;
    const end=root.clone().add(new T.Vector3(.3+random()*.4,-.23-random()*.35,side*(.35+random()*.66)));
    twig(root,end,.038);
    for(let j=0;j<9;j++){
      const q=root.clone().lerp(end,j/9),tip=q.clone().add(new T.Vector3(.13+random()*.28,-.12-random()*.18,side*(random()*.25+.12)*(j%2?1:-1)));
      spray(q,tip,1.15);
    }
    if(i%6===1){
      const c=end.clone();c.y-=.15;put(branch,'sphere',cone,c.x,c.y,c.z,.10,.19,.10);
      for(let k=0;k<41;k++){
        const v=k/41,r=Math.sin(Math.PI*v)**.55*.095,angle=k*2.4;
        put(branch,'stone',scale,c.x+r*Math.cos(angle),c.y+.16-v*.33,c.z+r*Math.sin(angle),.044,.035,.042,.43,angle);
      }
    }
  }
  const foliage=new T.BufferGeometry();foliage.setAttribute('position',new T.Float32BufferAttribute(needlePos,3));foliage.setAttribute('color',new T.Float32BufferAttribute(needleCol,3));
  const needles=new T.Mesh(foliage,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}));needles.name='Foreground spruce needles';branch.add(needles);
}

