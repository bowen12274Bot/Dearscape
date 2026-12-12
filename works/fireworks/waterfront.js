import * as T from 'three';

// The wharf, arcade roofs and stone bridge use the harbor's shared batches.
export function waterfront({rand,box,beam,part,pane,cube,scene,atlas}){
  const walls=[],uv=[],colors=[];
  function elevation(cx,floor,z,width,height,panel,tint){
    if(!atlas)return;
    const x=cx-width/2,top=floor+height,right=x+width,col=panel%3,row=Math.floor(panel/3);
    const u0=col/3+.002,u1=(col+1)/3-.002,v1=1-row*.5-.002,v0=v1-.496;
    walls.push(x,floor,z,right,floor,z,right,top,z,x,floor,z,right,top,z,x,top,z);
    uv.push(u0,v0,u1,v0,u1,v1,u0,v0,u1,v1,u0,v1);
    const rgb=new T.Color(tint);for(let i=0;i<6;i++)colors.push(rgb.r,rgb.g,rgb.b);
  }
  const slate=['#514c56','#615662','#56515b'],plaster=['#ab9387','#8c7b7a','#b79a89','#938185'];
  const windows=['#ffcb8a','#d79769','#edc395','#ac9397','#f6af66'];
  function face(x,y,z,w,h,color){part(pane,x,y,z,w,h,1,color,true);}
  function slope(x,y,z,w,d,rise,col){
    const angle=Math.atan2(rise,d*.5),axis=new T.Vector3(1,0,0);
    for(const sign of [-1,1])part(cube,x,y+rise/2,z+sign*d*.25,w,.11,Math.hypot(rise,d/2),col,false,new T.Quaternion().setFromAxisAngle(axis,sign*angle));
    box(x,y+rise+.045,z,w+.10,.13,.13,'#7c6d70');
  }
  // Rear districts: articulated cornices, corner piers, lantern rooms and
  // stepped crowns create a skyline with parcels of different ages.
  for(let row=0;row<2;row++){
    for(let x=-109;x<110;){
      const w=2.2+rand()*3.8,h=(2.2+rand()*5.2)*(row===0?1.25:.74),d=2.4+rand()*2,z=-87+row*7+rand()*1.8;
      const cx=x+w/2,front=z+d/2,base=['#756776','#73636d','#827078'][Math.floor(rand()*3)];
      box(cx,h*.5,z,w,h,d,base);
      box(cx,h-.15,z,w+.19,.15,d+.17,'#857582');
      box(cx,h+.34,z,w*.77,.7,d*.78,base);
      if(rand()<.58){box(cx,h+.82,z,w*.50,.36,d*.53,'#897984');slope(cx,h+1.01,z,w*.60,d*.61,.42,'#706573');}
      elevation(cx,0,front+.082,w-.12,h-.18,3+Math.floor(rand()*3),'#d5c1cc');
      for(const side of [-1,1])box(cx+side*w*.48,h*.5,front,.09,h,.13,'#98828a');
      for(let wy=.75;wy<h-.4;wy+=.86){
        if(!atlas)for(let wx=x+.40;wx<x+w-.26;wx+=.61)if(rand()<.70)face(wx,wy,front+.045,.23,.32,windows[Math.floor(rand()*5)]);
      }
      x+=w+.26+rand()*.63;
    }
  }
  // Frontage follows the quay in shallow steps. Shutters, projecting roofs,
  // shop lights and columns remain legible in the reflection.
  for(let x=-110,i=0;x<110;i++){
    const w=3.3+rand()*4.1,floors=1+Math.floor(rand()*3),h=.72+floors*1.03;
    const z=-70.8+1.15*Math.sin(x*.15)+rand()*.6,front=z+1.45,cx=x+w/2,bays=Math.max(3,Math.round(w/1.21));
    box(cx,h/2,z,w,h,2.9,plaster[i%4]);slope(cx,h,z,w+.56,3.65,.68+rand()*.65,slate[i%3]);
    box(cx,.28,front+.32,w+.28,.56,.94,'#7e6b6b');
    elevation(cx,.48,front+.106,w-.08,h-.48,(i+Math.floor(rand()*2))%3,'#ffe6cc');
    for(let k=0;k<bays;k++){
      const wx=x+(k+.5)*w/bays,light=windows[(k+i)%5],bay=w/bays;
      box(wx,1.02,front,bay*.83,.94,.11,'#635355');
      if(!atlas)face(wx,1.03,front+.07,bay*.66,.65,light);
      for(let f=1;f<floors;f++){
        const y=1.19+f*.98;box(wx,y,front,bay*.75,.70,.16,'#665258');
        if(!atlas&&(i+k+f)%4)face(wx,y,front+.09,bay*.55,.42,light);
        box(wx,y,front+.105,.053,.49,.05,'#715956');
      }
      box(wx-bay*.46,1.0,front+.65,.10,1.5,.1,'#604e4c');
    }
    slope(cx,1.62,front+.34,w+.27,1.2,.38,slate[(i+1)%3]);
    x+=w+.34+rand()*.55;
  }
  // Three accessible galleries on a single watchtower break up the roofline.
  function octagonalRoof(cx,y,z,r,rise){
    const p=[],idx=[];
    for(let ring=0;ring<4;ring++)for(let i=0;i<16;i++){
      const a=i*Math.PI/8,corner=i%2===0,rad=[1,.82,.52,.23][ring]*r*(corner?1:.94);
      p.push(cx+rad*Math.cos(a),y+[0,.10,.45,1][ring]*rise+(corner?.23:0)*(1-ring/3),z+rad*Math.sin(a));
      if(ring){const k=16*ring+i,n=16*ring+(i+1)%16;idx.push(k-16,k,n,k-16,n,n-16);}
    }
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(idx);g.computeVertexNormals();
    part(g,0,0,0,1,1,1,'#615361');g.dispose();
  }
  const tx=18.5,tz=-68;
  for(let j=0;j<3;j++){
    const y=.55+j*2.0,r=2.10-j*.37;
    box(tx,y+.76,tz,2*r,1.56,2*r,'#96786c');
    elevation(tx,y+.1,tz+r+.06,2*r-.12,1.38,1,'#ffddac');
    for(let k=-1;k<=1;k++){
      if(!atlas)face(tx+k*r*.6,y+.83,tz+r+.01,r*.35,.78,'#ffd18a');
      box(tx+k*r*.88,y+.72,tz+r+.15,.11,1.47,.13,'#825840');
    }
    octagonalRoof(tx,y+1.42,tz,r*1.6,1.17);
  }
  beam([tx,7.0,tz],[tx,8.75,tz],.083,'#897363');
  if(walls.length){
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(walls,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    scene.add(new T.Mesh(g,new T.MeshBasicMaterial({map:atlas,vertexColors:true})));
  }

  // Masonry bridge from the wooded bank to a low ferry landing. The underside
  // and the faces of the arch are open geometry, visible again below the water.
  const bx=-15.8,bz=-30,span=7.8,depth=2.30;
  for(let i=0;i<30;i++){
    const x0=-span+i*span/15,x1=x0+span/15;
    const arch=x=>.10+2.16*Math.sqrt(Math.max(0,1-(x/span)**2));
    const y0=arch(x0),y1=arch(x1),deck=x=>2.85-.009*x*x;
    const v=[],idx=[];
    for(const [x,b,t] of [[x0,y0,deck(x0)],[x1,y1,deck(x1)]])for(const dz of [-1,1])v.push(bx+x,b,bz+dz*depth/2,bx+x,t,bz+dz*depth/2);
    idx.push(0,4,6,0,6,2,1,3,7,1,7,5,2,6,7,2,7,3,0,1,5,0,5,4);
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(idx);g.computeVertexNormals();
    part(g,0,0,0,1,1,1,['#a29288','#938787','#ad9c8d','#9c8981'][i%4]);g.dispose();
    for(const s of [-1,1]){
      const z=bz+s*1.18;beam([bx+x0,y0+.055,z],[bx+x1,y1+.055,z],.102,'#c0aa90');
      const xm=(x0+x1)/2,ym=arch(xm);
      for(let k=0;k<Math.floor((deck(xm)-ym)/.19);k++){
        box(bx+xm,ym+.16+k*.19,z,.486,.163,.075,['#a89789','#95867e','#b0a190'][(i+k)%3]);
      }
      beam([bx+x0,deck(x0)+.55,z],[bx+x1,deck(x1)+.55,z],.06,'#a28c7e');
      if(i%2===0)box(bx+x0,deck(x0)+.32,z,.15,.70,.16,'#ab978b');
    }
  }
  for(const s of [-1,1]){
    const x=bx+s*(span+2.65);box(x,.15,bz,5.65,.52,3.7,'#746970');
    for(let i=0;i<12;i++){
      const top=2.30-i*.157,px=bx+s*(span+i*.31);
      box(px,top/2,bz,.325,top,2.47,'#867974');
      box(px,top+.018,bz,.339,.045,2.52,'#ae9e8e');
      for(let k=0;k<Math.floor(top/.25);k++)box(px,.18+k*.25,bz+1.247,.286,.223,.035,['#968780','#a39389','#93847d'][(i+k)%3]);
    }
    box(x,.82,bz+.95,.32,.91,.32,'#67585d');box(x,1.39,bz+.95,.4,.38,.4,'#ffd294',true);
    slope(x,1.58,bz+.95,.66,.63,.22,'#68575a');
  }
}
