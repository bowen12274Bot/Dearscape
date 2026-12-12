import * as T from 'three';
import {Reflector} from 'three/addons/objects/Reflector.js';

const noise = `
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise2(vec2 p){
  vec2 c=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(c),hash(c+vec2(1,0)),f.x),mix(hash(c+vec2(0,1)),hash(c+1.),f.x),f.y);
}
float mist(vec2 p){
  return .52*noise2(p)+.26*noise2(p*2.04+17.)+.14*noise2(p*4.17)+.08*noise2(p*8.3);
}`;

export function atmosphere(scene,low){
  const sky=new T.Mesh(new T.SphereGeometry(215,48,24),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    vertexShader:`varying vec3 dir; void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 dir; ${noise}
    void main(){
      vec3 d=normalize(dir); float y=max(0.,d.y);
      vec2 uv=vec2(atan(d.x,-d.z),d.y);
      float clouds=mist(uv*vec2(4.8,15.)+vec2(1.8,12.7));
      vec3 sky=mix(vec3(.22,.095,.128),vec3(.023,.017,.047),smoothstep(-.02,.58,y));
      sky+=vec3(.068,.038,.065)*(clouds-.48)*1.25;
      sky+=vec3(.14,.052,.021)*exp(-12.*abs(d.y-.035))*max(0.,1.-abs(d.x)*1.5);
      vec2 stars=uv*vec2(320.,315.);float s=hash(floor(stars));
      sky+=vec3(.48,.38,.36)*step(.988,s)*(1.-smoothstep(.03,.29,length(fract(stars)-.5)))*smoothstep(.05,.46,y);
      gl_FragColor=vec4(sky,1.);
      #include <colorspace_fragment>
    }`
  }));sky.renderOrder=-10;scene.add(sky);
  // A thin bank of harbor air diffuses the lit frontage and its reflection.
  const haze=new T.Mesh(new T.PlaneGeometry(210,13),new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,
    vertexShader:`varying vec2 coord;void main(){coord=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 coord;${noise}
      void main(){
        float f=mist(coord*vec2(17.,3.4)+vec2(3.9,2.));
        float bank=exp(-4.8*max(0.,coord.y-.15))*(.36+.64*f);
        vec3 air=mix(vec3(.18,.098,.14),vec3(.56,.29,.145),f*f);
        gl_FragColor=vec4(air,.31*bank);
        #include <colorspace_fragment>
      }`
  }));haze.position.set(0,5.0,-57);haze.renderOrder=1;scene.add(haze);
  const base=Reflector.ReflectorShader;
  const water=new Reflector(new T.PlaneGeometry(285,245),{
    textureWidth:low?512:1024,textureHeight:low?512:768,multisample:0,clipBias:.002,
    shader:{name:'HarborWater',uniforms:{...base.uniforms,clock:{value:0},flowers:{value:Array.from({length:4},()=>new T.Vector4())}},
      vertexShader:base.vertexShader.replace('void main()', 'varying vec3 world; void main()').replace('vUv =','world=(modelMatrix*vec4(position,1.)).xyz; vUv ='),
      fragmentShader:`uniform sampler2D tDiffuse; uniform float clock;uniform vec4 flowers[4];varying vec4 vUv;varying vec3 world;${noise}
      void main(){
        vec2 p=world.xz; vec2 uv=vUv.xy/vUv.w;
        float n=noise2(p*vec2(.27,1.3)+vec2(clock*.12,-clock*.16));
        float swell=sin(p.y*2.5+p.x*.34+2.8*n+clock*.9);
        float grain=noise2(p*vec2(1.4,6.)+vec2(0.,clock*.32))-.5;
        float distanceFade=1./(1.+.016*length(world-cameraPosition));
        vec2 offset=vec2((n-.5)*.011+swell*.002,(swell*.017+grain*.022))*distanceFade;
        vec3 mirror=texture2D(tDiffuse,clamp(uv+offset,.001,.999)).rgb;
        vec3 blurred=texture2D(tDiffuse,clamp(uv+offset+vec2(.002,.004),.001,.999)).rgb;
        vec3 river=vec3(.017,.012,.027)+mix(mirror,blurred,.26)*(.46+.23*n);
        vec3 toEye=normalize(cameraPosition-world);
        for(int i=0;i<4;i++){
          vec3 h=normalize(toEye+normalize(flowers[i].xyz-world));
          float across=h.x+.08*sin(.14*p.y+n)+.045*grain;
          float along=h.z+.16*swell+.09*grain;
          float lobe=exp(-across*across*185.-along*along*10.);
          float glint=pow(clamp(.40+.34*swell+.60*grain,0.,1.),2.);
          river+=vec3(1.5,.64,.22)*flowers[i].w*lobe*glint;
        }
        gl_FragColor=vec4(river,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`}}
  );water.rotation.x=-Math.PI/2;water.position.z=-32;scene.add(water);
  return water;
}
