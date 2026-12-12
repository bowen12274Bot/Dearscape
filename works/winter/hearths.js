import * as T from 'three';
import {randomStream} from './model-kit.js';

// The painted mullions stay in front of the figure crossing the lamplit room.
export function inhabitedWindow(pane,clock,phase) {
  const material=pane.clone();
  material.onBeforeCompile=shader=>{
    shader.uniforms.roomClock=clock;shader.uniforms.roomPhase={value:phase};
    shader.fragmentShader='uniform float roomClock, roomPhase;\n'+shader.fragmentShader;
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      vec2 uv=vMapUv;
      float t=roomClock*.35+roomPhase;
      vec2 p=uv-vec2(.50+.63*sin(t),.38+.015*cos(t*4.));
      float head=1.-smoothstep(.083,.115,length((p-vec2(0.,.19))*vec2(1.,1.22)));
      float shoulders=1.-smoothstep(.14,.21,length(p*vec2(1.,.85)));
      float apron=(1.-smoothstep(.13,.19,abs(p.x)))*(1.-smoothstep(-.04,.02,p.y));
      float lit=smoothstep(.20,.72,diffuseColor.r);
      diffuseColor.rgb*=1.-.50*lit*max(apron,max(head,shoulders));
      diffuseColor.rgb*=1.+.023*sin(t*6.)+.015*sin(t*11.4);
    `);
  };
  return material;
}

// Instanced camera-facing wisps originate at the actual transformed flue tips.
export function risingSteam(scene,sources,clock,low) {
  const random=randomStream(1127),base=new T.PlaneGeometry(),geo=new T.InstancedBufferGeometry();
  geo.index=base.index;geo.attributes=base.attributes;
  const anchors=[],seeds=[];
  for(const {origin,kettle} of sources){
    const count=low?9:16;
    for(let i=0;i<count;i++){
      anchors.push(origin.x,origin.y,origin.z);
      seeds.push((i+random()*.55)/count,random()*6.28,kettle?1:0,random());
    }
  }
  geo.setAttribute('anchor',new T.InstancedBufferAttribute(new Float32Array(anchors),3));
  geo.setAttribute('seed',new T.InstancedBufferAttribute(new Float32Array(seeds),4));geo.instanceCount=anchors.length/3;
  const material=new T.ShaderMaterial({uniforms:{clock},transparent:true,depthWrite:false,
    vertexShader:`
      attribute vec3 anchor;attribute vec4 seed;uniform float clock;
      varying vec2 st;varying float age,angle,kettle;
      void main(){
        kettle=seed.z;age=fract(seed.x+clock*mix(.18,.66,kettle));angle=seed.y+age*1.3;
        float spread=mix(1.,.21,kettle);
        vec3 center=anchor+spread*vec3(
          -1.62*age*age+.23*sin(age*7.+seed.y)*age,
          age*(2.65+.43*seed.w),
          .27*age*sin(age*5.+seed.y));
        vec4 eye=modelViewMatrix*vec4(center,1.);
        eye.xy+=position.xy*spread*(.19+age*1.62);
        gl_Position=projectionMatrix*eye;st=uv-.5;
      }`,
    fragmentShader:`
      varying vec2 st;varying float age,angle,kettle;
      void main(){
        float s=sin(angle),c=cos(angle);vec2 p=mat2(c,-s,s,c)*st;
        float radius=length(p*vec2(1.08,.93))+
          .035*sin(p.y*16.+age*3.)+.027*sin((p.x+p.y)*19.-angle);
        float mask=(1.-smoothstep(.10,.50,radius))*smoothstep(0.,.12,age)*(1.-smoothstep(.40,1.,age));
        gl_FragColor=vec4(mix(vec3(.48,.43,.49),vec3(.94,.79,.65),kettle),mask*mix(.20,.34,kettle));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`});
  const plume=new T.Mesh(geo,material);plume.name='Chimney smoke and kettle steam';plume.frustumCulled=false;scene.add(plume);
}
