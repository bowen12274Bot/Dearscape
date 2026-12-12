import * as T from 'three';
import {painted,randomStream} from '../winter/model-kit.js';
import {Reflector} from 'three/addons/objects/Reflector.js';

export function materials(k,finishSheet){
  const rand=randomStream(2303);
  function finish(x,y){
    const side=finishSheet.naturalWidth/2;
    const tex=painted(512,512,c=>c.drawImage(finishSheet,x*side+3,y*side+3,side-6,side-6,0,0,512,512));
    tex.wrapS=tex.wrapT=T.MirroredRepeatWrapping;return tex;
  }
  const wood=finishSheet?finish(0,0):painted(192,384,(c,w,h)=>{
    c.fillStyle='#cdb9a1';c.fillRect(0,0,w,h);
    for(let i=0;i<1500;i++){const x=rand()*w,y=rand()*h;c.strokeStyle=rand()>.4?'#492b2330':'#fae4be58';c.lineWidth=.3+rand()*1.6;c.beginPath();c.moveTo(x,y);c.bezierCurveTo(x+4,y+18,x-3,y+42,x+rand()*2,y+88*rand());c.stroke();}
  });
  const windowMap=painted(96,144,(c,w,h)=>{
    const g=c.createRadialGradient(w*.46,h*.68,4,w*.52,h*.4,h*.8);
    g.addColorStop(0,'#ffdd99');g.addColorStop(.56,'#efad64');g.addColorStop(1,'#88533a');c.fillStyle=g;c.fillRect(0,0,w,h);
    for(let i=0;i<450;i++){c.fillStyle='#7d46261b';c.fillRect(rand()*w,rand()*h,2,4);}
    c.strokeStyle='#6f442d44';c.lineWidth=1;
    for(let x=2;x<w;x+=5){c.beginPath();c.moveTo(x,0);c.lineTo(x,h);c.stroke();}
  });
  const paper=painted(768,384,(c,w,h)=>{
    const g=c.createLinearGradient(0,0,0,h);for(const [stop,col] of [[0,'#57151d'],[.14,'#a82029'],[.36,'#e83c2b'],[.56,'#fc6531'],[.70,'#ff9b4e'],[.84,'#f06332'],[1,'#88211c']])g.addColorStop(stop,col);
    c.fillStyle=g;c.fillRect(0,0,w,h);
    for(let i=0;i<1600;i++){c.fillStyle=rand()<.5?'#ffebc018':'#72261b16';c.fillRect(rand()*w,rand()*h,1+rand()*4,1);}
    for(let x=0;x<w;x+=w/16){
      const fold=c.createLinearGradient(x,0,x+w/16,0);
      fold.addColorStop(0,'#50162466');fold.addColorStop(.12,'#75262721');fold.addColorStop(.46,'#fff1a118');fold.addColorStop(1,'#65152539');
      c.fillStyle=fold;c.fillRect(x,0,w/16,h);
    }
    for(let y=4;y<h;y+=14){c.fillStyle='#671b1c88';c.fillRect(0,y,w,1.65);c.fillStyle='#ffcb805a';c.fillRect(0,y+2,w,1);}
    for(const y of [h*.17,h*.84]){
      c.strokeStyle='#f4bb5cba';c.lineWidth=1.5;c.beginPath();c.moveTo(0,y);
      for(let x=0;x<w;x+=24){c.bezierCurveTo(x+4,y-8,x+16,y-7,x+18,y);c.quadraticCurveTo(x+20,y+4,x+24,y);}
      c.stroke();c.fillStyle='#f5bd6377';c.fillRect(0,y+5,w,1);
    }
  });
  const masonry=finishSheet?finish(0,1):painted(256,256,(c,w,h)=>{
    c.fillStyle='#c4bdb7';c.fillRect(0,0,w,h);
    for(let i=0;i<3600;i++){
      const x=rand()*w,y=rand()*h,r=rand()**4*14+.4;
      c.fillStyle=rand()<.5?'#544b4a19':'#faf0df25';c.beginPath();c.ellipse(x,y,r*1.7,r,-.3,0,Math.PI*2);c.fill();
    }
  });
  const halo=painted(64,64,(c,w,h)=>{const g=c.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'#ffae736a');g.addColorStop(.25,'#ff71383b');g.addColorStop(.64,'#ff672413');g.addColorStop(1,'#ff572000');c.fillStyle=g;c.fillRect(0,0,w,h);});
  const glazed=finishSheet?finish(1,0):masonry,plasterMap=finishSheet?finish(1,1):masonry;
  const timber=k.mat(finishSheet?'#ded0bc':'#75513d',{map:wood,bumpMap:wood,bumpScale:.032,roughness:.53});
  const dark=k.mat(finishSheet?'#9d9084':'#4b3937',{map:wood,bumpMap:wood,bumpScale:.029,roughness:.61});
  const couplets=['春到門庭添喜氣','福臨巷陌照人家'].map(text=>{
    const map=painted(72,512,(c,w,h)=>{
      c.fillStyle='#912f26';c.fillRect(0,0,w,h);c.strokeStyle='#be7944';c.lineWidth=2;c.strokeRect(4,5,w-8,h-10);
      c.font='bold 50px KaiTi,DFKai-SB,serif';c.textAlign='center';c.textBaseline='middle';c.fillStyle='#edb66a';
      Array.from(text).forEach((ch,i)=>c.fillText(ch,w*.50,h*(i+.56)/7.1));
    });
    return new T.MeshStandardMaterial({map,roughness:.92});
  });
  const pane=new T.MeshBasicMaterial({map:windowMap,color:new T.Color(1.2,.91,.72)});
  return {timber,dark,pane,wood,paper,halo,masonry,couplets,red:k.mat(finishSheet?'#be866a':'#834638',{map:wood,bumpMap:wood,bumpScale:.023}),plaster:k.mat('#c7b8aa',{map:plasterMap,bumpMap:plasterMap,bumpScale:.035}),tile:k.mat('#a8adbc',{map:glazed,bumpMap:glazed,bumpScale:.024,roughness:.45}),edge:k.mat('#afb7c7',{map:glazed,roughness:.34}),stone:k.mat('#bcb1a7',{map:masonry,bumpMap:masonry,bumpScale:.05}),gold:k.mat('#c2945c',{roughness:.56})};
}

export function sign(text,vertical=false){
  const map=painted(vertical?100:384,vertical?288:100,(c,w,h)=>{
    c.fillStyle='#392823';c.fillRect(0,0,w,h);c.strokeStyle='#bd8b53';c.lineWidth=3;c.strokeRect(5,5,w-10,h-10);c.lineWidth=1;c.strokeRect(9,9,w-18,h-18);
    c.fillStyle='#f5cc84';c.textAlign='center';c.textBaseline='middle';c.font='bold '+(vertical?64:53)+'px "PMingLiU","Noto Serif TC",serif';
    if(vertical)Array.from(text).forEach((ch,i)=>c.fillText(ch,w*.50,(i+.55)*h/text.length));else c.fillText(text,w*.50,h*.54);
  });
  return new T.MeshBasicMaterial({map,color:'#d7baa2'});
}

// Paper transmits more of the inner flame face-on. Across the rim the same sheet
// reads as saturated dyed silk. Derive the angle separately for every instance.
export function litSilk(paper){
  const m=new T.MeshBasicMaterial({map:paper,toneMapped:false});
  m.onBeforeCompile=shader=>{
    shader.vertexShader='varying float facing;\n'+shader.vertexShader;
    shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>',`
      #include <project_vertex>
      vec3 surfaceNormal=normal;
      #ifdef USE_INSTANCING
        surfaceNormal=mat3(instanceMatrix)*surfaceNormal;
      #endif
      facing=clamp(dot(normalize(normalMatrix*surfaceNormal),normalize(-mvPosition.xyz)),0.,1.);
    `);
    shader.fragmentShader='varying float facing;\n'+shader.fragmentShader;
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      // Interpolation can undershoot zero at the silhouette. Keep pow finite
      // before the HDR lantern highlights reach the bloom blur.
      float incidence=clamp(facing,0.,1.);
      float core=pow(incidence,2.8)*(1.-smoothstep(.03,.57,abs(vMapUv.y-.36)));
      diffuseColor.rgb*=mix(vec3(.61,.35,.36),vec3(1.04,.98,.94),incidence);
      diffuseColor.rgb+=vec3(.34,.135,.035)*core*diffuse;
    `);
  };
  return m;
}

export function wetPaving(low,stoneMap){
  const shader=Reflector.ReflectorShader;
  const floor=new Reflector(new T.PlaneGeometry(9,50),{textureWidth:low?384:800,textureHeight:low?384:640,multisample:0,clipBias:.003,shader:{
    ...shader,uniforms:{...shader.uniforms,stoneMap:{value:null},mirrorSize:{value:new T.Vector2(low?384:800,low?384:640)},streetLights:{value:Array.from({length:6},()=>new T.Vector3())}},
    vertexShader:shader.vertexShader.replace('varying vec4 vUv;','varying vec4 vUv; varying vec2 groundXY;').replace('vUv =','groundXY=position.xy; vUv ='),
    fragmentShader:`
    uniform sampler2D tDiffuse,stoneMap;uniform vec2 mirrorSize;uniform mat4 textureMatrix;
    uniform vec3 streetLights[6];varying vec4 vUv;varying vec2 groundXY;
    float hash(vec2 p){
      vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
      q+=dot(q,q.yzx+33.33);
      return fract((q.x+q.y)*q.z);
    }
    float noise(vec2 p){vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+1.),u.x),u.y);}
    void main(){
      vec2 p=groundXY;vec2 warped=p+.014*vec2(noise(p*3.),noise(p*4.1));
      warped.y+=.12*(noise(vec2(p.y*.8,1.3))-.5);
      float row=floor(warped.y/.48);float shift=hash(vec2(row,3.));
      vec2 brick=vec2(warped.x/(.78+.5*shift)+shift,warped.y/.48);vec2 f=fract(brick);
      vec2 slabSize=vec2(.78+.5*shift,.48);
      vec2 edge=min(f,1.-f)*slabSize;
      float border=min(edge.x,edge.y),footprint=max(fwidth(p.x),fwidth(p.y));
      float aa=clamp(.5*footprint,.001,.018);
      float id=hash(floor(brick));
      vec2 stoneUv=p*.58+vec2(id,shift);
      // The UV offset changes at joints. Use the stone's own footprint to select its mip.
      vec3 minerals=textureGrad(stoneMap,stoneUv,dFdx(p)*.58,dFdy(p)*.58).rgb;
      float grain=dot(minerals,vec3(.2126,.7152,.0722));
      float face=smoothstep(.003-aa,.012+aa+.013*grain,border);
      float damp=.56*noise(p*vec2(.78,.52))+.29*noise(p*2.3)+.15*id;
      // The water film breaks over raised mineral grains, even within one slab.
      float film=smoothstep(.32,.66,damp+.72*(.19-grain));
      vec2 worldXZ=vec2(p.x,-6.-p.y);
      vec3 view=normalize(cameraPosition-vec3(worldXZ.x,0.,worldXZ.y));
      float grazing=pow(1.-clamp(view.y,0.,1.),5.);
      const vec3 luma=vec3(.2126,.7152,.0722);
      vec2 grainSlope=vec2(
        dot(textureGrad(stoneMap,stoneUv+vec2(.012,0.),dFdx(p)*.58,dFdy(p)*.58).rgb,luma),
        dot(textureGrad(stoneMap,stoneUv+vec2(0.,.012),dFdx(p)*.58,dFdy(p)*.58).rgb,luma))-grain;
      vec2 relief=vec2(noise(p*vec2(4.,9.)),noise(p*vec2(6.,3.)+.7))-.5;
      relief+=clamp(grainSlope*2.8,vec2(-.55),vec2(.55));
      relief*=1.-smoothstep(.04,.20,footprint);
      // Displace the reflection on the paving plane so its scale follows the camera.
      vec2 offset=(relief+(id-.5)*.32)*mix(.21,.075,film);
      vec4 projected=vUv+textureMatrix[0]*offset.x+textureMatrix[1]*offset.y;
      vec2 uv=projected.xy/projected.w;
      float spread=mix(.019,.0025,film);
      float lod=log2(max(1.,mirrorSize.y*spread));
      vec2 blur=vec2(0.,spread*.86);
      vec3 reflected=.5*textureLod(tDiffuse,uv,lod).rgb+
        .25*(textureLod(tDiffuse,uv-blur,lod).rgb+textureLod(tDiffuse,uv+blur,lod).rgb);
      float reflectance=mix(.032+.15*grazing,.025+.95*grazing,film);
      vec3 stone=(vec3(.016,.021,.030)+grain*vec3(.17,.185,.21))*(.82+.33*id);
      stone*=mix(1.,.56,film);
      vec3 normal=normalize(vec3(relief.x*.21,1.,-relief.y*.21));
      float rough=mix(.55,.25,film),alpha2=pow(rough,4.);
      float nv=max(.025,dot(normal,view)),bounce=0.,highlights=0.;
      for(int i=0;i<6;i++){
        vec2 delta=streetLights[i].xy-worldXZ,d=delta*vec2(.92,.62);
        bounce+=(.22+streetLights[i].z)/(1.4+dot(d,d));
        // Direct light from the practicals: a GGX lobe that follows the view and
        // stone relief. Fade it with the actual distance and light range.
        vec3 toLight=vec3(delta.x,2.37,delta.y);
        float dist2=dot(toLight,toLight);
        vec3 light=toLight*inversesqrt(dist2),halfDir=normalize(view+light);
        float nl=max(dot(normal,light),0.),nh=clamp(dot(normal,halfDir),0.,1.);
        float denom=nh*nh*(alpha2-1.)+1.;
        float distribution=alpha2/(3.14159*denom*denom);
        float visibility=.5/max(.005,nl*sqrt(nv*nv*(1.-alpha2)+alpha2)+nv*sqrt(nl*nl*(1.-alpha2)+alpha2));
        float fresnel=.028+.972*pow(1.-clamp(dot(view,halfDir),0.,1.),5.);
        float range=1.-smoothstep(24.,77.44,dist2);
        highlights+=nl*distribution*visibility*fresnel*range*(1.7+9.*streetLights[i].z)/dist2;
      }
      stone*=vec3(.72,.78,.94)+bounce*vec3(.94,.42,.15);
      stone*=mix(1.,.64,smoothstep(1.12,2.80,abs(p.x)));
      vec3 rgb=stone*mix(.41,1.,face)*(1.-reflectance)
        +reflected*reflectance*mix(.35,1.,face)
        +vec3(1.,.34,.105)*highlights*mix(.18,1.,face);
      gl_FragColor=vec4(rgb,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`
  }});
  const mirror=floor.getRenderTarget().texture;
  mirror.generateMipmaps=true;mirror.minFilter=T.LinearMipmapLinearFilter;
  floor.material.uniforms.stoneMap.value=stoneMap;
  floor.rotation.x=-Math.PI/2;floor.position.set(0,.005,-6);return floor;
}
