import * as T from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {buildStreet} from './street.js';
import {composeCard,fontReady} from './card.js';
import {settingsFrom,readHash} from './settings.js';

export const shots=[{start:0,title:'街口初燈'},{start:3,title:'簷下瓷光'},{start:9,title:'萬家燈火'}];
export const duration=18;
// Each pair is an independent take: eye xyz, look-at xyz, vertical field of view.
// The camera cuts between takes; the lamps keep their shared clock.
const landscapeTakes=[
  [[-.37,1.68,9.75,.39,2.21,-11.4,50],[-.32,1.70,8.56,.38,2.22,-12,51]],
  [[-1.14,1.12,-5.13,2.25,1.45,-6.66,55],[-1.09,1.03,-6.29,2.55,1.36,-6.12,51]],
  [[-.67,1.52,-1.9,1.04,1.88,-9.3,54],[2.7,12.7,18.9,-.50,2.25,-7.4,48]]
];
const portraitTakes=[
  [[-.26,1.62,10.95,.35,1.98,-10.5,54],[-.24,1.64,9.80,.27,2.04,-11,54]],
  [[-1.25,1.08,-4.9,1.75,1.48,-6.54,61],[-1.35,1.0,-6.22,2.42,1.36,-6.01,58]],
  [[-.58,1.53,-1.45,.49,1.95,-9.2,61],[1.8,12.8,17.5,-.14,2.35,-8.4,55]]
];
const shotAt=time=>time<shots[1].start?0:time<shots[2].start?1:2;
const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
function frame(camera,aspect,time){
  const index=shotAt(time);
  const [a,b]=(aspect<.9?portraitTakes:landscapeTakes)[index];
  const blend=T.MathUtils.smoothstep(time,shots[index].start,shots[index+1]?.start??(duration-.9));
  const value=j=>T.MathUtils.lerp(a[j],b[j],blend);
  camera.aspect=aspect;camera.fov=value(6);
  // Track through the lit shops below the cords. Swing outward and rise only
  // as the camera approaches the open end of the lane.
  const lift=index===2?blend**2.65:blend;
  const swing=index===2?T.MathUtils.smoothstep(blend,.42,1):blend;
  camera.position.set(T.MathUtils.lerp(a[0],b[0],swing),T.MathUtils.lerp(a[1],b[1],lift),value(2));
  camera.lookAt(value(3),value(4),value(5));camera.updateProjectionMatrix();
}

function release(scene){
  const geos=new Set(),mats=new Set(),textures=new Set();
  scene.traverse(n=>{
    n.shadow?.dispose();
    if(n.geometry)geos.add(n.geometry);if(n.isInstancedMesh)n.dispose();
    for(const m of [].concat(n.material||[])){mats.add(m);for(const v of Object.values(m))if(v?.isTexture)textures.add(v);}
  });
  for(const obj of [...textures,...geos,...mats])obj.dispose();
  if(scene.background?.isTexture)scene.background.dispose();
}

export async function createLantern(host,options={}){
  if(options.signal?.aborted)throw new DOMException('Mount cancelled','AbortError');
  const low=options.quality==='low'||(!options.quality&&host.clientWidth<620);
  const [atlas,finishSheet,foliage]=await Promise.all([
    new T.TextureLoader().loadAsync(new URL('./assets/shop-interiors.webp',import.meta.url).href).catch(()=>null),
    new T.ImageLoader().loadAsync(new URL('./assets/finishes.webp',import.meta.url).href).catch(()=>null),
    new T.TextureLoader().loadAsync(new URL('./assets/lane-foliage.webp',import.meta.url).href).catch(()=>null)
  ]);
  if(atlas){atlas.colorSpace=T.SRGBColorSpace;atlas.anisotropy=4;}
  if(foliage){foliage.colorSpace=T.SRGBColorSpace;foliage.anisotropy=4;}
  if(options.signal?.aborted){atlas?.dispose();foliage?.dispose();throw new DOMException('Mount cancelled','AbortError');}
  if(!atlas||!finishSheet||!foliage){
    atlas?.dispose();foliage?.dispose();
    throw new Error('Lantern scene textures unavailable');
  }
  let renderer;
  try {
    renderer=new T.WebGLRenderer({antialias:!low,alpha:false,powerPreference:'high-performance'});
  } catch(error) {
    atlas.dispose();foliage.dispose();throw error;
  }
  const canvas=renderer.domElement;Object.assign(canvas.style,{width:'100%',height:'100%',display:'block',opacity:'1'});canvas.setAttribute('aria-hidden','true');
  renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
  renderer.shadowMap.enabled=!low;renderer.shadowMap.type=T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
  renderer.info.autoReset=false;
  const scene=new T.Scene();scene.background=new T.Color('#646183');scene.fog=new T.FogExp2('#72677d',.017);
  const camera=new T.PerspectiveCamera(54,1,.07,100);
  let lane;
  try{lane=buildStreet(scene,low,atlas,finishSheet,foliage);}catch(e){release(scene);renderer.dispose();throw e;}finally{atlas?.dispose();}
  let composer=null;
  if(!low&&renderer.extensions.has('EXT_color_buffer_float')){
    composer=new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene,camera));
    composer.addPass(new UnrealBloomPass(new T.Vector2(1,1),.27,.34,.55));
    composer.addPass(new OutputPass());
  }
  let time=0,settings=settingsFrom(options.settings),playing=false,visible=true,dead=false,lost=false,raf=0,last=0;
  let w=1,h=1,dpr=1,frames=0,currentShot=-1;
  function render(at,width,height){
    lane.update(at,settings);frame(camera,width/height,at);renderer.info.reset();
    if(composer)composer.render(0);else renderer.render(scene,camera);frames++;
  }
  function show(){
    if(dead||lost)return;render(time,w,h);
    const index=shotAt(time);
    if(index!==currentShot){currentShot=index;options.onShotChange?.(shots[index].title,index);}
  }
  function resize(width=host.clientWidth,height=host.clientHeight,ratio=devicePixelRatio){
    if(dead)return;w=Math.max(1,Math.round(width));h=Math.max(1,Math.round(height));dpr=Math.min(Math.max(.5,ratio||1),low?1:1.5);
    sizeRenderer(w,h,dpr);show();
  }
  function sizeRenderer(width,height,ratio){
    renderer.setPixelRatio(ratio);renderer.setSize(width,height,false);
    if(composer){composer.setPixelRatio(ratio);composer.setSize(width,height);}
  }
  function tick(now){
    if(last)time+=Math.min(.25,(now-last)/1000);
    last=now;
    if(options.onEnded && time>=duration){
      time=duration;show();pause();options.onEnded();return;
    }
    show();raf=requestAnimationFrame(tick);
  }
  function sync(){cancelAnimationFrame(raf);raf=0;last=0;if(!dead&&!lost&&visible&&!document.hidden&&playing)raf=requestAnimationFrame(tick);}
  function pause(){playing=false;sync();}
  function start(){if(!playing&&!dead){playing=true;sync();}}
  function setTime(t){time=Math.max(0,Number(t)||0);last=0;show();}
  function replay(){setTime(0);start();}
  function updateSettings(patch){settings=settingsFrom({...settings,...patch});show();}
  async function captureStill({width=1440,height=1080,time:at=8.6,personalized=true}={}){
    await fontReady();if(dead||lost)throw Error('場景已離場或顯示裝置暫停。');
    const cw=Math.round(width),ch=Math.round(height);
    if(!Number.isFinite(cw+ch)||Math.min(cw,ch)<64||Math.max(cw,ch)>4096)throw RangeError('64–4096 px');
    const ph=personalized?Math.round(ch*.625):ch;
    let copy;
    try{
      sizeRenderer(cw,ph,1);render(at,cw,ph);
      if(personalized)copy=composeCard(canvas,cw,ch,settings);
      else{copy=document.createElement('canvas');copy.width=cw;copy.height=ch;copy.getContext('2d').drawImage(canvas,0,0);}
    }finally{sizeRenderer(w,h,dpr);show();}
    return new Promise((ok,fail)=>copy.toBlob(blob=>blob?ok(blob):fail(Error('PNG encoding failed')),'image/png'));
  }
  const ro=new ResizeObserver(()=>resize()),io=new IntersectionObserver(([e])=>{visible=e.isIntersecting;sync();});
  function onLost(e){e.preventDefault();lost=true;canvas.style.opacity='0';sync();options.onUnavailable?.();}
  function onRestore(){lost=false;canvas.style.opacity='1';resize();sync();}
  function dispose(){if(dead)return;dead=true;pause();ro.disconnect();io.disconnect();document.removeEventListener('visibilitychange',sync);canvas.removeEventListener('webglcontextlost',onLost);canvas.removeEventListener('webglcontextrestored',onRestore);canvas.remove();lane.floor.getRenderTarget().dispose();if(composer){for(const pass of composer.passes)pass.dispose();composer.dispose();}release(scene);renderer.dispose();renderer.forceContextLoss();}
  try{
    host.append(canvas);resize();ro.observe(host);io.observe(host);document.addEventListener('visibilitychange',sync);
    canvas.addEventListener('webglcontextlost',onLost);canvas.addEventListener('webglcontextrestored',onRestore);
    if(options.autoplay!==false&&!reduced())start();
    return {start,pause,replay,resize,updateSettings,captureStill,dispose,setTime,nextShot:()=>setTime(shots[(currentShot+1)%3].start),
      stats:()=>({time,playing,shot:currentShot,quality:low?'low':'high',width:w,height:h,dpr,frames,calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,...renderer.info.memory})};
  }catch(e){dispose();throw e;}
}

export async function prepareScene(host,work,options){
  const scene=await createLantern(host,{...options,autoplay:false});
  return {start:scene.start,dispose:scene.dispose,hasEnding:true};
}

export function mountScene(host,work){
  if(reduced())return ()=>{};
  let instance,closed=false;const loading=new AbortController();
  createLantern(host,{signal:loading.signal,settings:location.hash.startsWith('#view/3?')?readHash(location.hash):undefined}).then(value=>{if(closed)value.dispose();else instance=value;}).catch(e=>{if(!closed)console.warn('Lantern fallback:',e.message);});
  return ()=>{closed=true;loading.abort();instance?.dispose();};
}
