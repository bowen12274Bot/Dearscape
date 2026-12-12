import * as T from 'three';
import {makeKit,batch,randomStream} from './model-kit.js';
import {makeSurfaces,glowPoints} from './surfaces.js';
import {winterMarket} from './market.js';
import {townspeople} from './townspeople.js';
import {risingSteam} from './hearths.js';
import {winterFilm} from './film.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {ground,environment} from './landscape.js';
import skyUrl from './assets/winter-sky.png';
import {buildVillage} from './architecture.js';
import {forest} from './evergreens.js';
import {railway,loadSpan,weather} from './railway.js';
import {defaults,settingsFrom,readHash} from './settings.js';
import {composeCard,fontReady} from './card.js';
import {reliefMap,detailMaterial,wildBank} from './detail.js';
import {shots,shotAt,createStoryCamera} from './storyboard.js';

function release(scene) {
  const geometries=new Set(),materials=new Set(),textures=new Set();
  scene.traverse(n=>{
    if(n.geometry)geometries.add(n.geometry);
    if(n.isInstancedMesh)n.dispose();
    for(const m of [].concat(n.material||[])){
      materials.add(m);for(const v of [...Object.values(m),...Object.values(m.userData)])if(v?.isTexture)textures.add(v);
      for(const u of Object.values(m.uniforms||{}))if(u.value?.isTexture)textures.add(u.value);
    }
  });
  for(const x of [...textures,...geometries,...materials])x.dispose();
}

export async function createWinter(host,options={}) {
  const [span,skyImage]=await Promise.all([loadSpan(),new T.ImageLoader().loadAsync(skyUrl)]);
  if(options.signal?.aborted){release(span);throw new DOMException('Mount cancelled','AbortError');}
  const low=options.quality==='low'||(!options.quality&&host.clientWidth<620);
  const renderer=new T.WebGLRenderer({antialias:!low,alpha:false,powerPreference:'high-performance'});
  const canvas=renderer.domElement;canvas.setAttribute('aria-hidden','true');
  Object.assign(canvas.style,{width:'100%',height:'100%',display:'block',opacity:'1'});
  const scene=new T.Scene();
  const room=new RoomEnvironment(),pmrem=new T.PMREMGenerator(renderer),reflections=pmrem.fromScene(room,.04);
  scene.environment=reflections.texture;scene.environmentIntensity=.115;
  const film=!low&&renderer.extensions.has('EXT_color_buffer_float')?winterFilm(renderer):null;
  renderer.info.autoReset=false;
  room.dispose();pmrem.dispose();
  try {
    const random=randomStream(251225),kit=makeKit(),s=makeSurfaces(kit),lamps=[],pools=[];
    scene.fog=new T.FogExp2('#736f94',.0061);
    const staticWorld=kit.group(scene,'Winter valley');
    const flues=[],clock={value:0};
    buildVillage(staticWorld,kit,s,ground,random,lamps,pools,flues,clock);
    winterMarket(staticWorld,kit,s,random,lamps,pools,flues);
    const tree=forest(staticWorld,kit,s,random);
    const riverTime=environment(staticWorld,kit,s,pools,random,low,skyImage);
    const rail=railway(staticWorld,kit,s,span,lamps);
    const framingBranch=kit.group(scene,'Foreground framing branch');
    wildBank(staticWorld,kit,s,random,framingBranch);
    batch(framingBranch);
    const grain=reliefMap();
    for(const [m,strength,size] of [[s.snow,.24,.68],[s.plaster,.22,1.15],[s.ivory,.22,1.2],[s.stone,.30,1.3],[s.timber,.15,1.8],[s.trim,.15,1.8],[s.wood,.20,.9]])detailMaterial(m,grain,strength,size);
    detailMaterial(staticWorld.getObjectByName('Snow terraces and stream banks').material,grain,.37,.75);
    staticWorld.add(glowPoints(lamps,s.halo,2.35,1));
    const nearbyWindows=pools.filter(([,z])=>z>-13).map(([x,z])=>[x,ground(x,z)+1.25,z]);
    staticWorld.add(glowPoints(nearbyWindows,s.halo,2.3,.45));
    batch(staticWorld);
    const updatePeople=townspeople(scene,kit);
    risingSteam(scene,flues,clock,low);
    const air=weather(scene,rail,s,random,low);
    scene.add(new T.HemisphereLight('#a8bcf4','#51425e',.78));
    const moon=new T.DirectionalLight('#f0c7d7',1.12);moon.position.set(-24,34,8);scene.add(moon);
    if(!low){
      renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
      renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
      moon.castShadow=true;Object.assign(moon.shadow.camera,{left:-29,right:29,top:25,bottom:-25,near:.5,far:93});
      moon.shadow.camera.updateProjectionMatrix();moon.shadow.mapSize.set(2048,2048);moon.shadow.normalBias=.035;moon.shadow.bias=-.00022;
      staticWorld.traverse(n=>{if(n.isMesh&&!n.material.transparent&&n.material.isMeshStandardMaterial){n.castShadow=true;n.receiveShadow=true;}});
    }
    const practicals=[];
    function lamp(x,y,z,power,range,color){
      const light=new T.PointLight(color,power,range,1.58);
      light.position.set(x,y,z);scene.add(light);practicals.push([light,power]);
    }
    lamp(...tree,21,10,'#ffad57');lamp(-8,9.4,-2.1,13,9,'#ffb368');
    lamp(-5.79,ground(-5.79,4.44)+2.13,4.44,3.6,4.6,'#ffd099');
    lamp(10.5,2.6,10.8,29,10,'#ffb769');lamp(7,1.8,-4.95,23,13,'#ffad6e');
    const camera=new T.PerspectiveCamera(43,1,.15,340);
    const frameStory=createStoryCamera(camera,rail.engine);
    let time=0,settings=settingsFrom(options.settings),view='story',w=1,h=1,dpr=1,visible=true,disposed=false;
    let reportedShot=-1;
    let playing=false,raf=0,last=0,frames=0;
    function aim(kind,aspect,sec) {
      framingBranch.visible=kind==='wide'||kind==='square';
      if(kind==='story'){frameStory(aspect,sec);return;}
      camera.aspect=aspect;camera.fov=aspect<.85?62:42;
      const drift=Math.sin(sec*.11)*.15;
      if(kind==='engine'){
        const at=rail.engine.getWorldPosition(new T.Vector3());at.x=T.MathUtils.clamp(at.x,5,13.2);at.z=T.MathUtils.clamp(at.z,-10.9,-9.6);
        camera.position.set(at.x+4.6,at.y+2.6,at.z+7.7);camera.lookAt(at.x-.8,at.y+.95,at.z);
      }else if(kind==='square'){
        camera.position.set(-1,9.2,9);camera.lookAt(-7.4,8.5,-3.5);
      }else if(kind==='reverse'){
        camera.position.set(12,9.4,22);camera.lookAt(-3,5.6,-6.6);
      }else if(aspect<.85){
        camera.position.set(4.4+drift,9.7,33.8);camera.lookAt(.32,5.7,-6.4);
      }else{
        camera.position.set(.6+drift,8.0,23.8);camera.lookAt(-.7,5.95,-8);
      }
      camera.updateProjectionMatrix();
    }
    function render(sec,width=w,height=h,kind=view){
      const trainTime=kind==='story'?sec-9:sec;
      clock.value=sec;updatePeople(sec);
      rail.update(trainTime);riverTime.value=sec;air.update(sec,settings,trainTime);
      practicals.forEach(([l,p],i)=>l.intensity=p*(.36+.81*settings.warmth)*(1+.018*Math.sin(sec*.94+i)));
      aim(kind,width/height,sec);renderer.info.reset();
      if(film)film.draw(scene,camera);else renderer.render(scene,camera);
      frames++;
    }
    function display(){
      render(time);
      const index=view==='story'?shotAt(time):-1;
      if(index!==reportedShot){
        reportedShot=index;
        options.onShotChange?.(index<0?null:shots[index].name,index);
      }
    }
    function resize(width=host.clientWidth,height=host.clientHeight,ratio=devicePixelRatio){
      if(disposed)return;
      w=Math.max(1,Math.round(width));h=Math.max(1,Math.round(height));dpr=Math.min(Math.max(.5,ratio||1),low?1:1.5);
      renderer.setPixelRatio(dpr);renderer.setSize(w,h,false);air.pixel.value=dpr;display();
    }
    function sync(){
      cancelAnimationFrame(raf);raf=0;last=0;
      if(playing&&visible&&!document.hidden&&!disposed)raf=requestAnimationFrame(tick);
    }
    function tick(now){
      if(disposed)return;
      time+=last?Math.min((now-last)/1000,.20):0;last=now;
      if(options.onEnded && time>=shots.at(-1).end){
        time=shots.at(-1).end;display();pause();options.onEnded();return;
      }
      display();raf=requestAnimationFrame(tick);
    }
    function start(){if(!playing){playing=true;sync();}}
    function pause(){playing=false;sync();}
    function setTime(value){if(disposed)return;time=Math.max(0,Number(value)||0);last=0;display();}
    function updateSettings(value){if(disposed)return;settings=settingsFrom({...settings,...value});render(time);}
    function setView(kind){if(disposed)return;view=kind;display();}
    function nextShot(){
      const next=view==='story'?(shotAt(time)+1)%shots.length:0;
      view='story';setTime(shots[next].start);
    }
    if(film) await film.prepare(scene,camera);
    else await renderer.compileAsync(scene,camera);
    options.signal?.throwIfAborted();
    const ro=new ResizeObserver(()=>resize());ro.observe(host);
    const io=new IntersectionObserver(([e])=>{visible=e.isIntersecting;sync();});io.observe(host);
    document.addEventListener('visibilitychange',sync);
    let resumeOnRestore=false;
    function lost(e){e.preventDefault();resumeOnRestore=playing;pause();canvas.style.opacity='0';options.onUnavailable?.();}
    function restored(){if(disposed)return;resize();canvas.style.opacity='1';if(resumeOnRestore)start();}
    canvas.addEventListener('webglcontextlost',lost);canvas.addEventListener('webglcontextrestored',restored);
    function dispose(){
      if(disposed)return;disposed=true;pause();io.disconnect();ro.disconnect();document.removeEventListener('visibilitychange',sync);
      canvas.removeEventListener('webglcontextlost',lost);canvas.removeEventListener('webglcontextrestored',restored);
      canvas.remove();release(scene);film?.dispose();reflections.dispose();renderer.dispose();renderer.forceContextLoss();
    }
    async function captureStill({width=1440,height=1080,time:at=2.1,personalized=true,view:shot='wide'}={}){
      await fontReady();if(disposed)throw new Error('The winter scene is closed.');
      const cw=Math.round(width),ch=Math.round(height);
      if(!Number.isFinite(cw+ch)||Math.min(cw,ch)<64||Math.max(cw,ch)>4096)throw new RangeError('Image dimensions must be 64–4096 px.');
      const ph=personalized?Math.round(ch*.625):ch;
      let result;
      try{
        renderer.setPixelRatio(1);renderer.setSize(cw,ph,false);air.pixel.value=1;render(at,cw,ph,shot);
        if(personalized)result=composeCard(canvas,cw,ch,settings);
        else{result=document.createElement('canvas');result.width=cw;result.height=ch;result.getContext('2d').drawImage(canvas,0,0);}
      }finally{
        renderer.setPixelRatio(dpr);renderer.setSize(w,h,false);air.pixel.value=dpr;render(time);
      }
      return new Promise((ok,fail)=>result.toBlob(b=>b?ok(b):fail(new Error('PNG encoding failed.')),'image/png'));
    }
    function stats(){
      const gl=renderer.getContext(),debug=gl.getExtension('WEBGL_debug_renderer_info');
      return {time,playing,view,shot:view==='story'?shotAt(time):null,frames,width:w,height:h,dpr,quality:low?'low':'high',calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,
        geometries:renderer.info.memory.geometries,textures:renderer.info.memory.textures,gpu:debug?gl.getParameter(debug.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER)};
    }
    resize();host.append(canvas);
    if(options.autoplay!==false&&!matchMedia('(prefers-reduced-motion: reduce)').matches)start();
    return {start,pause,replay:()=>{view='story';setTime(0);start();},nextShot,resize,updateSettings,captureStill,dispose,setTime,setView,stats};
  }catch(error){release(scene);film?.dispose();reflections.dispose();renderer.dispose();renderer.forceContextLoss();canvas.remove();throw error;}
}

// Existing Dearscape contract returns its cleanup synchronously, including during loading.
export async function prepareScene(host,work,options){
  const scene=await createWinter(host,{...options,autoplay:false});
  return {start:scene.start,dispose:scene.dispose,hasEnding:true};
}

export function mountScene(host,work) {
  let active=true,instance;
    const loading=new AbortController();
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return ()=>{};
  createWinter(host,{signal:loading.signal,settings:location.hash.startsWith('#view/1?')?readHash(location.hash):defaults}).then(scene=>{
    if(active)instance=scene;else scene.dispose();
  }).catch(error=>{if(active)console.warn('Winter scene fallback:',error.message);});
  return ()=>{active=false;loading.abort();instance?.dispose();};
}

