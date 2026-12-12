import * as T from 'three';
import {randomSeed} from './harbor.js';
import {glowFactory,smokeVeil} from './glow.js';

// Times specify the first opening of each flower. Negative times give the
// opening shot a small fading shell while the first new comet climbs.
const score=[
  [-1.25,-14,12,-48,6.5], [.82,1,18,-51,9.0],[2.5,16,13,-58,5.8],
  [4.7,-11,15,-57,7.0],[6.0,8,17,-52,8.6],[8.3,23,12,-60,5.9],
  [10,-20,13,-61,6.3],[11.1,4,20,-53,10.6],[13.4,-13,14,-59,7.2],
  [14.65,17,16,-54,8.1],[15.55,-1.4,22,-50,21.0],[17.0,-21,12,-60,6.4],[17.32,22,13,-59,6.3],
];

export function fireworksScore(scene,low){
  const rand=randomSeed(9310),data={position:[],flight:[],shell:[],tint:[],strand:[]};
  const heads={position:[],flight:[],shell:[],tint:[],strand:[]};
  const ink=[new T.Color(2.7,1.04,.23),new T.Color(2.6,.72,.16),new T.Color(3.,1.6,.60),new T.Color(2.5,.90,.39)];
  const ranges=[],drawables=[];
  const glow=glowFactory(),halos=score.map(([,x,y,z,r])=>{
    const halo=new T.Sprite(glow('#ffae63',0));halo.position.set(x,y,z-.3);halo.scale.setScalar(r*2.7);scene.add(halo);return halo;
  });
  const smoke=smokeVeil(),veils=score.map(([,x,y,z],i)=>{
    const material=i===0?smoke:smoke.clone();material.rotation=.12*Math.sin(i*2.4);
    const veil=new T.Sprite(material);veil.position.set(x,y,z-1);scene.add(veil);return veil;
  });
  function vertex(dst,center,dir,r,t,offset,life,jitter,color){
    dst.position.push(...center);dst.flight.push(...dir,r);dst.shell.push(t,offset,life,jitter);dst.tint.push(color.r,color.g,color.b);
  }
  for(const [time,x,y,z,radius] of score){
    ranges.push([data.strand.length,heads.strand.length]);
      const count=(low?88:158)+Math.round(radius*2.8),segments=low?16:27;
    for(let i=0;i<count;i++){
      const height=1-2*(i+.5)/count,angle=i*2.39996+rand()*.20,spread=Math.sqrt(1-height*height);
      const willow=radius>10;
      const launch=[Math.cos(angle)*spread,willow?height*.74+.32:height*.91+.12,Math.sin(angle)*spread*.91];
      const r=radius*(.77+.27*rand()),life=2.15+rand()*1.15,jitter=rand(),color=ink[Math.floor(rand()*ink.length)];
      const base=[x,y,z],delay=time+rand()*.052;
      const add=(dst,u)=>{vertex(dst,base,launch,r,delay,u,life,jitter,color);dst.strand.push(i);};
      for(let s=0;s<segments;s++){add(data,s/segments);add(data,(s+1)/segments);}
      add(heads,0);
      for(let fleck=0;fleck<(low?3:7);fleck++)add(heads,rand()*.91);
    }
  }
  const uniforms={clock:{value:0},brilliance:{value:1}};
  function mat(points){
    return new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
      vertexShader:`attribute vec4 flight,shell;attribute vec3 tint;attribute float strand;
      uniform float clock,brilliance;varying vec3 lightColor;
      void main(){
        float age=clock-shell.x,u=shell.y,life=shell.z;
        float a=max(0.,age-u*min(1.52,max(0.,age))*(.69+.3*shell.w));
        float spread=1.-exp(-1.58*a);
        vec3 p=position+flight.xyz*flight.w*spread;
        p.y-=flight.w*.099*a*a;p.x+=.095*a*a+.055*sin(a*3.1+strand)*a;
        float fade=smoothstep(0.,.045,age)*(1.-smoothstep(life*.62,life,age));
        float cooling=mix(1.,.15,u)*(.38+.62*shell.w);
        float glitter=mix(1.,.34+.66*pow(.5+.5*sin(a*32.+strand*7.2),2.),smoothstep(1.,2.2,age));
        lightColor=tint*vec3(1.,1.-.44*u,1.-.78*u)*fade*cooling*glitter*(.43+.52*brilliance);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
        if(age<0. || age>life)gl_Position=vec4(2.,2.,2.,1.);
        gl_PointSize=clamp(155./max(1.,gl_Position.w),1.3,4.6)*(.65+.45*fade)*(.54+.46*glitter);
      }`,
      fragmentShader:`varying vec3 lightColor;void main(){float intensity=${points?'exp(-6.*dot(gl_PointCoord-.5,gl_PointCoord-.5))':'0.83'};
      gl_FragColor=vec4(lightColor*intensity,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`});
  }
  for(const [attributes,isHead] of [[data,false],[heads,true]]){
    const g=new T.BufferGeometry();
    for(const [k,size] of Object.entries({position:3,flight:4,shell:4,tint:3,strand:1}))g.setAttribute(k,new T.Float32BufferAttribute(attributes[k],size));
    const m=isHead?new T.Points(g,mat(true)):new T.LineSegments(g,mat(false));m.frustumCulled=false;scene.add(m);
    drawables.push(g);
  }
  ranges.push([data.strand.length,heads.strand.length]);
  const paths=[],launchColor=[],liftDuration=1.18,steps=25;
  for(const [,x,,z] of score)for(let i=0;i<steps;i++)for(const n of [i,i+1]){
    paths.push(x,0,z);launchColor.push(1,n/steps,.64*n/steps);
  }
  const trails=new T.BufferGeometry();trails.setAttribute('position',new T.Float32BufferAttribute(paths,3));trails.setAttribute('color',new T.Float32BufferAttribute(launchColor,3));
  const launches=new T.LineSegments(trails,new T.LineBasicMaterial({vertexColors:true,transparent:true,blending:T.AdditiveBlending,depthWrite:false}));launches.frustumCulled=false;scene.add(launches);
  return (time,settings,riverLights)=>{
    uniforms.clock.value=time;uniforms.brilliance.value=settings.brilliance;
    const first=score.findIndex(([t])=>time-t<3.45),future=score.findIndex(([t])=>t>time);
    const start=first<0?score.length:first,end=future<0?score.length:future;
    drawables.forEach((g,i)=>g.setDrawRange(ranges[start][i],ranges[end][i]-ranges[start][i]));
    for(const light of riverLights)light.w=0;
    let lightIndex=0;
    const buffer=trails.attributes.position;
    score.forEach(([b,x,y,z],i)=>{
      const age=time-b,halo=halos[i];
      const veil=veils[i],radius=score[i][4];veil.visible=age>=0&&age<4.5;
      if(veil.visible){
        const size=radius*(.35+1.6*(1-Math.exp(-age*.98))+.12*age);
        veil.position.set(x+.35*age,y-.66*age,z-1);
        veil.scale.set(size*1.45,size*.92,1);
        veil.material.opacity=.31*(1-Math.exp(-age*2.6))*Math.exp(-.55*age)*(.5+.6*settings.brilliance);
      }
      halo.visible=age>=0&&age<3.35;
      if(halo.visible){
        halo.material.opacity=(.32*Math.exp(-age*.8)+.46*Math.exp(-age*6.0))*(.48+settings.brilliance*.62);
        halo.scale.setScalar(score[i][4]*(1.1+2.3*(1-Math.exp(-age*1.7))));
        halo.position.y=y-.24*age*age;
        if(lightIndex<riverLights.length)riverLights[lightIndex++].set(x,y,z,
          (1-Math.exp(-age*17))*Math.exp(-age*.88)*settings.brilliance*score[i][4]/11);
      }
      const progress=(time-b+liftDuration)/liftDuration,visible=progress>0&&progress<1;
      for(let j=0;j<steps;j++)for(let k=0;k<2;k++){
        const u=(j+k)/steps,a=visible?Math.max(0,progress-(1-u)*.16):0;
        buffer.setXYZ(i*steps*2+j*2+k,x-(1-a)*1.3,y*(1-Math.pow(1-a,1.25)),z);
      }
    });buffer.needsUpdate=true;
  };
}
