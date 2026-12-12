import * as T from 'three';
import {buildHarbor} from './harbor.js';
import {fireworksScore} from './bursts.js';
import {composeCard,fontReady} from './card.js';
import {settingsFrom,readHash} from './settings.js';

export const shots=[{start:0,title:'簷下候夜'},{start:5.7,title:'船燈映水'},{start:11.05,title:'金瀑滿港'}];
export const duration=21;
const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const shotAt=t=>t<shots[1].start?0:t<shots[2].start?1:2;
// Eye, subject and vertical FOV for each endpoint of a camera move.
const wide=[
  [[.8,5.3,18,0,9.1,-39,45],[.05,5.1,16,1,9.3,-42,44]],
  [[13.8,2.05,6.9,5,4.6,-19,45],[11.4,2.65,6.2,4.1,6.1,-24,47]],
  [[2.9,4.5,12.8,1,13,-47,43],[1.15,6.6,23,0,10.3,-38,48]]
];
const tall=[
  [[1.2,5.6,26,-.6,9.6,-46,50],[.7,5.4,25,-.6,10,-46,50]],
  [[12,2.2,8,7.3,4.9,-16,52],[10.7,2.8,8.4,6,5.8,-18,53]],
  [[2.2,3.9,21,1,12,-45,48],[-.9,5.8,32,-1.1,9.9,-42,46]]
];
function frame(camera,aspect,time){
  const i=shotAt(time),[a,b]=(aspect<.9?tall:wide)[i];
  const blend=T.MathUtils.smoothstep(time,shots[i].start,shots[i+1]?.start??duration);
  const value=j=>T.MathUtils.lerp(a[j],b[j],blend);
  camera.position.set(value(0),value(1),value(2));
  camera.lookAt(value(3),value(4),value(5));camera.aspect=aspect;camera.fov=value(6);camera.updateProjectionMatrix();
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

async function teaFinishes(){
  const [source,facades]=await Promise.all([
    new T.ImageLoader().loadAsync(new URL('./assets/teahouse.webp',import.meta.url).href).catch(()=>null),
    new T.TextureLoader().loadAsync(new URL('./assets/quayside.webp',import.meta.url).href).catch(()=>null)
  ]);
  if(!source||!facades){
    facades?.dispose();
    throw new Error('Fireworks waterfront textures unavailable');
  }
  facades.colorSpace=T.SRGBColorSpace;facades.anisotropy=4;
  function swatch(col,row){
    const w=source.width/2,h=source.height/2,canvas=document.createElement('canvas');
    canvas.width=512;canvas.height=512;
    canvas.getContext('2d').drawImage(source,col*w+2,row*h+2,w-4,h-4,0,0,512,512);
    const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;
    texture.wrapS=texture.wrapT=T.RepeatWrapping;texture.anisotropy=4;return texture;
  }
  return {facades,wood:swatch(0,1),tile:swatch(1,1),rooms:[swatch(0,0),swatch(1,0)]};
}

export async function createFireworks(host,options={}){
  if(options.signal?.aborted)throw new DOMException('Mount cancelled','AbortError');
  const low=options.quality==='low'||(!options.quality&&host.clientWidth<620);
  const finishes=await teaFinishes();
  let renderer;
  try {
    options.signal?.throwIfAborted();
    renderer=new T.WebGLRenderer({antialias:!low,alpha:false,powerPreference:'high-performance'});
  } catch(error) {
    for(const map of [finishes.facades,finishes.wood,finishes.tile,...finishes.rooms])map.dispose();
    throw error;
  }
  const canvas=renderer.domElement;Object.assign(canvas.style,{width:'100%',height:'100%',display:'block',opacity:'1'});canvas.setAttribute('aria-hidden','true');
  renderer.info.autoReset=false;
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(45,1,.1,310);
  let harbor,score;
  try{
    harbor=buildHarbor(scene,low,finishes);score=fireworksScore(scene,low);
  }
  catch(error){harbor?.water.getRenderTarget().dispose();release(scene);renderer.dispose();renderer.forceContextLoss();throw error;}
  let time=0,settings=settingsFrom(options.settings),playing=false,visible=true,dead=false,lost=false,raf=0,last=0;
  let w=1,h=1,dpr=1,frames=0,currentShot=-1;
  function render(at,width,height){
    harbor.update(at);score(at,settings,harbor.water.material.uniforms.flowers.value);frame(camera,width/height,at);renderer.info.reset();
    renderer.render(scene,camera);frames++;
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

  }
  function tick(now){
    if(last)time+=Math.min(.25,(now-last)/1000);
    last=now;
    if(time>=duration && options.onEnded){
      time=duration;show();pause();options.onEnded();return;
    }
    time%=duration;
    show();raf=requestAnimationFrame(tick);
  }
  function sync(){cancelAnimationFrame(raf);raf=0;last=0;if(!dead&&!lost&&visible&&!document.hidden&&playing)raf=requestAnimationFrame(tick);}
  function pause(){playing=false;sync();}
  function start(){if(!playing&&!dead){playing=true;sync();}}
  function setTime(t){time=Math.max(0,Number.isFinite(t)?Math.min(t,duration):0);last=0;show();}
  function replay(){setTime(0);start();}
  function updateSettings(patch){settings=settingsFrom({...settings,...patch});show();}
  async function captureStill({width=1440,height=1080,time:at=16.55,personalized=true}={}){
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
  function dispose(){if(dead)return;dead=true;pause();ro.disconnect();io.disconnect();document.removeEventListener('visibilitychange',sync);canvas.removeEventListener('webglcontextlost',onLost);canvas.removeEventListener('webglcontextrestored',onRestore);canvas.remove();harbor.water.getRenderTarget().dispose();release(scene);renderer.dispose();renderer.forceContextLoss();}
  try{
    host.append(canvas);resize();ro.observe(host);io.observe(host);document.addEventListener('visibilitychange',sync);
    canvas.addEventListener('webglcontextlost',onLost);canvas.addEventListener('webglcontextrestored',onRestore);
    if(options.autoplay!==false&&!reduced())start();
    return {start,pause,replay,resize,updateSettings,captureStill,dispose,setTime,nextShot:()=>setTime(shots[(currentShot+1)%3].start),
      stats:()=>({time,playing,shot:currentShot,quality:low?'low':'high',width:w,height:h,dpr,frames,calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,...renderer.info.memory})};
  }catch(e){dispose();throw e;}
}

export async function prepareScene(host,work,options){
  const scene=await createFireworks(host,{...options,autoplay:false});
  return {start:scene.start,dispose:scene.dispose,hasEnding:true};
}

export function mountScene(host,work){
  if(reduced())return ()=>{};
  let instance,closed=false;const loading=new AbortController();
  createFireworks(host,{signal:loading.signal,settings:location.hash.startsWith('#view/2?')?readHash(location.hash):undefined}).then(value=>{if(closed)value.dispose();else instance=value;}).catch(e=>{if(!closed)console.warn('Fireworks fallback:',e.message);});
  return ()=>{closed=true;loading.abort();instance?.dispose();};
}
