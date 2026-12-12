import {Vector3,MathUtils} from 'three';

// Eye and look-at moves are in world metres. The bridge shot is relative to the locomotive.
// Portrait compositions have their own camera distances so the town reads across both banks.
export const shots = [
  {name:'雪谷遠眺', start:0, end:6,
    landscape:[[-17,19,33],[-9,15.8,30],[1.6,4.9,-13],[.8,5.1,-9],47],
    portrait:[[-14,20.6,44],[-8,17.5,40],[.7,4.9,-9],[.4,5.3,-8],63]},
  {name:'夜車過橋', start:6, end:12, follow:true,
    landscape:[[6,3.6,12],[4.4,3.0,11],[-2.8,.0,0],[-2,.45,0],45],
    portrait:[[6,4.8,15],[4.8,4.1,14],[-1.1,.1,0],[-.9,.45,0],57]},
  {name:'鐘樓市集', start:12, end:18,
    landscape:[[2,8.4,13],[-1.8,7.9,12],[-6.9,7.2,-1.4],[-7.2,7.5,-1.8],48],
    portrait:[[1,8.4,17],[-1.2,8,16],[-6.4,7.5,-1.5],[-6.9,7.9,-1.8],59]},
  {name:'兩岸燈火', start:18, end:26,
    landscape:[[7.2,8.5,23],[10.5,13.5,33],[-.8,5.4,-7],[-.7,4.8,-8],45],
    portrait:[[4.3,9.7,32],[8,15,44],[0,5.6,-6],[0,5,-8],61]},
];

export function shotAt(time) {
  const index=shots.findIndex(shot=>time<shot.end);
  return index<0?shots.length-1:index;
}

export function createStoryCamera(camera,engine) {
  const target=new Vector3(),end=new Vector3(),anchor=new Vector3();
  return function frame(aspect,time) {
    const shot=shots[shotAt(time)];
    const [eye0,eye1,look0,look1,fov]=aspect<.85?shot.portrait:shot.landscape;
    const progress=MathUtils.smoothstep(time,shot.start,shot.end);
    camera.position.fromArray(eye0).lerp(end.fromArray(eye1),progress);
    target.fromArray(look0).lerp(end.fromArray(look1),progress);
    if(shot.follow){
      engine.getWorldPosition(anchor);
      camera.position.add(anchor);
      target.add(anchor);
    }
    camera.aspect=aspect;
    camera.fov=fov;
    camera.lookAt(target);
    camera.updateProjectionMatrix();
  };
}
