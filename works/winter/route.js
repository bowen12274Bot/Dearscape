import * as T from 'three';

export const trackHeight=6.16,railYaw=.135,railOffsetZ=-2;
export const highLine=new T.CatmullRomCurve3([[-59,-22],[-43,-12],[-28,-7],[-18,-7],[25,-7],[34,-7],[43,-10],[59,-22]].map(([x,z])=>new T.Vector3(x,trackHeight,z)));
highLine.arcLengthDivisions=4096;
const points=highLine.getSpacedPoints(360).map(p=>p.applyAxisAngle(new T.Vector3(0,1,0),railYaw).add(new T.Vector3(0,0,railOffsetZ)));

// The terrain and village use the same transformed centreline as the train.
export function railZ(x) {
  let left=0,right=points.length-1;
  while(right-left>1){const mid=(left+right)>>1;if(points[mid].x<x)left=mid;else right=mid;}
  const a=points[left],b=points[right];
  return T.MathUtils.lerp(a.z,b.z,T.MathUtils.clamp((x-a.x)/(b.x-a.x),0,1));
}

