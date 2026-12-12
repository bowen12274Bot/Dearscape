import * as T from 'three';

// Linear-light centre and a broad, faint halo. Sprite scale is in world units
// so the reflected camera sees the same source as the camera above water.
export function glowFactory(){
  const canvas=document.createElement('canvas');canvas.width=128;canvas.height=128;
  const ctx=canvas.getContext('2d'),image=ctx.createImageData(128,128);
  for(let y=0;y<128;y++)for(let x=0;x<128;x++){
    const r=Math.hypot((x-63.5)/63.5,(y-63.5)/63.5);
    const i=4*(x+128*y);image.data[i]=image.data[i+1]=image.data[i+2]=255;
    image.data[i+3]=Math.round(255*Math.max(0,Math.exp(-3.5*r*r)-.0302)**2);
  }
  ctx.putImageData(image,0,0);
  const map=new T.CanvasTexture(canvas);
  return function glow(color,opacity){
    return new T.SpriteMaterial({color,map,opacity,transparent:true,depthWrite:false,blending:T.AdditiveBlending});
  };
}

export function smokeVeil(){
  const canvas=document.createElement('canvas');canvas.width=192;canvas.height=128;
  const ctx=canvas.getContext('2d'),pixels=ctx.createImageData(192,128);
  function hash(x,y){const v=Math.sin(143.1*x+273.7*y)*43758.5453;return v-Math.floor(v);}
  function noise(x,y){
    const a=Math.floor(x),b=Math.floor(y);let u=x-a,v=y-b;u=u*u*(3-2*u);v=v*v*(3-2*v);
    return T.MathUtils.lerp(T.MathUtils.lerp(hash(a,b),hash(a+1,b),u),T.MathUtils.lerp(hash(a,b+1),hash(a+1,b+1),u),v);
  }
  for(let y=0;y<128;y++)for(let x=0;x<192;x++){
    const u=x/192,v=y/128,r=Math.hypot((u-.5)*2,(v-.5)*2);
    const n=.55*noise(u*6,v*5)+.29*noise(u*13+4,v*11)+.16*noise(u*27,v*29);
    const i=(y*192+x)*4;pixels.data[i]=255;pixels.data[i+1]=210;pixels.data[i+2]=195;
    pixels.data[i+3]=Math.round(255*Math.max(0,1-r*r)**2*T.MathUtils.smoothstep(n,.37,.72));
  }
  ctx.putImageData(pixels,0,0);const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;
  return new T.SpriteMaterial({map:texture,color:'#df9a8c',transparent:true,depthWrite:false,blending:T.AdditiveBlending});
}
