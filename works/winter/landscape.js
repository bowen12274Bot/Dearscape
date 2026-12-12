import * as T from 'three';
import {painted,randomStream,TAU} from './model-kit.js';
import {railZ,trackHeight} from './route.js';

function hash(x,z) {
  const v=Math.sin(x*127.1+z*311.7)*43758.5453;return v-Math.floor(v);
}
function smooth(a,b,x) {
  const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);
}
function noise(x,z){
  const i=Math.floor(x),j=Math.floor(z),a=smooth(0,1,x-i),b=smooth(0,1,z-j);
  return T.MathUtils.lerp(T.MathUtils.lerp(hash(i,j),hash(i+1,j),a),T.MathUtils.lerp(hash(i,j+1),hash(i+1,j+1),a),b);
}
export function riverX(z){return 1.45+1.5*Math.sin(z*.17+.8)+.042*z;}
export function ground(x,z) {
  const bank=x-riverX(z), dist=Math.abs(bank), n=noise(x*.33,z*.33);
  const shore=smooth(1.25,3.5,dist);
  const highLeft=smooth(-.5,8,-bank)*(4.1+.55*Math.sin(z*.33))*(1-.45*smooth(3,15,z))*(1-.45*smooth(12,39,-z));
  const approach=smooth(17,27,x)*Math.exp(-((z+7)**2)/36)*4.8;
  const front=smooth(4,17,z)*smooth(1,12,-bank)*2.0;
  const far=smooth(12,49,-z)*(1.2+4.9*noise(x*.065,z*.07));
  const y=-.75+shore*(1.53+highLeft+approach+front+far)+(.45*n+.13*Math.sin(x*1.2+z*.35))*shore;
  return T.MathUtils.lerp(Math.min(y,trackHeight-.26),y,smooth(1.45,3.1,Math.abs(z-railZ(x))));
}
function grid(width,depth,cols,rows,x0,z0,sample){
  const pos=[],colors=[],idx=[];
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
    const x=x0+i*width/cols,z=z0+j*depth/rows,[y,c]=sample(x,z);
    pos.push(x,y,z);if(c)colors.push(c.r,c.g,c.b);
    if(i<cols&&j<rows){const n=j*(cols+1)+i;idx.push(n,n+cols+1,n+1,n+1,n+cols+1,n+cols+2);}
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  if(colors.length)g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  g.setIndex(idx);g.computeVertexNormals();return g;
}

function sky(scene){
  const random=randomStream(1921);
  const map=painted(2048,720,(c,w,h)=>{
    const grad=c.createLinearGradient(0,0,0,h);
    for(const [v,color] of [[0,'#030a23'],[.53,'#091839'],[.72,'#162951'],[.88,'#454370'],[.95,'#a27791'],[1,'#c495a9']])grad.addColorStop(v,color);
    c.fillStyle=grad;c.fillRect(0,0,w,h);
    const raw=c.getImageData(0,0,w,h);
    for(let j=0;j<h;j+=1)for(let i=0;i<w;i+=1){
      const n=noise(i*.007,j*.016)*.6+noise(i*.032,j*.043)*.3+noise(i*.082,j*.097)*.1;
      const cloud=Math.max(0,n-.43)*Math.exp(-((j/h-.64-.20*Math.sin(i/w*TAU*2))**2)/.016)*75;
      const low=Math.max(0,n-.47)*smooth(.76,.98,j/h)*64;
      const k=(j*w+i)*4;
      raw.data[k]+=cloud*.52+low;raw.data[k+1]+=cloud*.61+low*.53;raw.data[k+2]+=cloud+low*.40;
    }
    c.putImageData(raw,0,0);
    for(let i=0;i<8000;i++){
      const x=random()*w,y=random()*h*.91,r=.22+random()**5*1.5;
      c.fillStyle='rgba(224,231,255,'+(.13+random()*.72)*(1-smooth(.73,.93,y/h))+')';
      c.beginPath();c.arc(x,y,r,0,TAU);c.fill();
      if(r>1.51){const g=c.createRadialGradient(x,y,0,x,y,5);g.addColorStop(0,'#cddcff66');g.addColorStop(1,'#a0b8fc00');c.fillStyle=g;c.fillRect(x-5,y-5,10,10);}
    }
  });
  map.wrapS=T.RepeatWrapping;
  const material=new T.ShaderMaterial({uniforms:{skyMap:{value:map}},side:T.BackSide,depthWrite:false,
    vertexShader:'varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`uniform sampler2D skyMap;varying vec3 dir;void main(){vec3 n=normalize(dir);float u=atan(n.x,-n.z)/1.5708+.5;float v=clamp((asin(n.y)-.041)/.63,0.,1.);gl_FragColor=texture2D(skyMap,vec2(u,v));
    #include <colorspace_fragment>
    }`});
  const mesh=new T.Mesh(new T.SphereGeometry(290,48,32),material);mesh.name='Star field and dusk';scene.add(mesh);
}

export function environment(scene,kit,s,warmth,random,low){
  sky(scene);
  // Ridges have real depth, with wind-scoured rock faces and pink snow along their crests.
  const ranges=[[-148,31,13],[-106,21,9],[-75,13,5]];
  const ridgeColumns=low?310:510,ridgeRows=low?56:89;
  ranges.forEach(([center,height,step],layer)=>{
    const peaks=Array.from({length:20},(_,i)=>[-198+i*20+random()*10,.57+random()*.6,13+random()*12,random()*9-4]);
    const terrain=(x,z)=>{
      const warp=noise(x*.063,z*.041)*5;
      let summit=0;
      for(const [px,amp,r,pz] of peaks){
        const a=Math.abs((x-px+warp)/r),b=Math.abs((z-center-pz+3*Math.sin(x*.16))/(16+step));
        summit=Math.max(summit,amp*Math.max(0,1-(.57*a+.77*b+.17*Math.abs(a-b))));
      }
      const ridge=(f)=>1-Math.abs(noise(x*f+(z-center)*.08,z*f*.68)*2-1);
      const fr=(ridge(.12)-.42)*5.8+(ridge(.35)-.48)*2.2+(ridge(.76)-.48)*.85;
      const apron=(height+12)*smooth(center+17,center+24,z);
      return .7+summit*height*.85+fr-apron;
    };
    const geo=grid(310,46,ridgeColumns,ridgeRows,-155,center-22,(x,z)=>[terrain(x,z)]);
    const ridgeSurface=new T.ShaderMaterial({uniforms:{layer:{value:layer}},
      vertexShader:`varying vec3 wp;varying vec3 hillNormal;
      void main(){wp=position;hillNormal=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`varying vec3 wp;varying vec3 hillNormal;uniform float layer;
      float h(vec2 a){return fract(sin(dot(a,vec2(12.17,78.44)))*43758.5);}
      float n(vec2 a){vec2 i=floor(a),f=fract(a);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
      void main(){
        float grain=n(wp.xz*1.9);vec3 face=normalize(hillNormal+vec3((grain-.5)*.30,0.,(n(wp.xz*2.7)-.5)*.32));
        float gully=abs(fract(wp.x*.21+wp.y*.12+n(wp.xz*.22)*1.45)-.5);
        float slope=face.y+face.x*.42+face.z*.12+.18*(grain-.5)-.15*smoothstep(.12,.46,gully);
        float snow=smoothstep(.34,.68,slope);float sun=clamp(dot(face,normalize(vec3(-.82,.38,.60))),0.,1.);
        vec3 shadedRock=mix(vec3(.034,.047,.102),vec3(.125,.112,.184),grain*.70+sun*.30);
        vec3 litSnow=mix(vec3(.115,.144,.245),vec3(.78,.447,.527),pow(sun,1.35));
        vec3 c=mix(shadedRock,litSnow,snow)*(.78+.19*grain+.16*n(wp.xz*.55));
        c=mix(c,vec3(.232,.208,.316),clamp(.14+.095*layer+.19*(1.-smoothstep(4.,22.,wp.y)),0.,.65));
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`});
    const mesh=new T.Mesh(geo,ridgeSurface);mesh.name='Alpine ridge '+layer;scene.add(mesh);
  });

  const ice=new T.Color('#aab9d6'),dark=new T.Color('#62748f'),amber=new T.Color('#efb783');
  const geo=grid(102,113,205,228,-51,-58,(x,z)=>{
    const bank=Math.abs(x-riverX(z)),y=ground(x,z);
    const c=dark.clone().lerp(ice,.28+.62*noise(x*.16,z*.12));
    c.multiplyScalar(.80+.25*noise(x*.8,z*.62));
    for(const [lx,lz,power] of warmth){
      const d=(x-lx)**2+(z-lz)**2;if(d<11)c.lerp(amber,Math.min(.93,.87*power*Math.exp(-d/2.6)));
    }
    c.multiplyScalar(.56+.44*smooth(1.5,3.0,bank));
    if(z>5&&x<0)c.multiplyScalar(1-.24*smooth(4,17,z));
    return [y,c];
  });
  const terrain=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,roughness:.93}));terrain.name='Snow terraces and stream banks';scene.add(terrain);
  const time={value:0};
  const waterMat=new T.ShaderMaterial({uniforms:{t:time},vertexShader:'varying vec3 p;void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',
    fragmentShader:`varying vec3 p;uniform float t;
    float h(vec2 a){return fract(sin(dot(a,vec2(12.173,78.431)))*43758.5);}
    float n(vec2 a){vec2 i=floor(a),f=fract(a);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
    void main(){
    vec2 q=p.xz;float broad=n(q*vec2(1.1,.55)+vec2(0,t*.16));float fine=n(q*vec2(3.,12.)+vec2(broad,t*.65));
    float a=sin(p.z*17.+broad*11.+fine*3.-t*1.4)+.55*sin(p.z*31.-p.x*3.+broad*5.-t);
    float ribbon=exp(-pow((p.x-1.7-.5*sin(p.z*.55)-broad*.4)/.79,2.));
    vec3 col=mix(vec3(.009,.020,.042),vec3(.15,.20,.30),smoothstep(.12,1.45,a)*(.25+.75*fine));
    col+=vec3(.73,.35,.13)*ribbon*pow(max(0.,a*.72),4.)*(.40+.6*fine);
    gl_FragColor=vec4(col,1.);
    #include <colorspace_fragment>
    }`});
  const water=new T.Mesh(new T.PlaneGeometry(26,111),waterMat);
  water.rotation.x=-Math.PI/2;water.position.set(1,.04,-1);water.name='Moving creek reflections';scene.add(water);
  const rockMat=kit.mat('#666975');
  for(let i=0;i<300;i++){
    const z=random()*52-29,side=random()<.5?-1:1,x=riverX(z)+side*(1.25+random()*1.55);
    const r=.11+random()**2*.62,y=ground(x,z)+r*.13;
    const rot=random()*TAU,sy=r*(.65+random()*.42);
    kit.put(scene,'stone',rockMat,x,y,z,r,sy,r*.8,0,rot);
    kit.put(scene,'stone',s.snow,x,y+sy*.37,z,r*.96,sy*.74,r*.78,0,rot);
  }
  return time;
}

