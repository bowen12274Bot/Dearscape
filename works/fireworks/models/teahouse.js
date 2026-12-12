// Timber hall on a stone river terrace. Geometry is batched by finish before
// it is attached, so the individual tiles and lattice bars cost no extra draws.
export function teahouse(T, finishes = {}, simplified = false){
  const group = new T.Group();
  const surface = (name, map, roughness) => new T.MeshStandardMaterial({
    name, map:map || null, vertexColors:true, roughness, side:T.DoubleSide
  });
  const wood=surface('Oiled elm',finishes.wood,.70), tile=surface('Glazed grey tile',finishes.tile,.42);
  const stone=surface('Cut granite',finishes.tile,.94), trim=surface('Carved joinery',null,.77);
  const paper=new T.MeshBasicMaterial({name:'Lantern silk',vertexColors:true});
  const rooms=[0,1].map(i=>new T.MeshBasicMaterial({name:'Tea room '+i,map:finishes.rooms?.[i]||null,vertexColors:true,side:T.DoubleSide}));
  const batches=new Map(),cube=new T.BoxGeometry(),rod=new T.CylinderGeometry(1,1,1,8),orb=new T.SphereGeometry(1,16,12),panel=new T.PlaneGeometry(1,1);
  const transform=new T.Object3D(),current=new T.Vector3(),normal=new T.Vector3(),normalMatrix=new T.Matrix3(),rgb=new T.Color(),up=new T.Vector3(0,1,0);
  function stamp(geo,mat,color,x,y,z,sx,sy,sz,rotation){
    let b=batches.get(mat);
    if(!b){b={pos:[],norm:[],color:[],uv:[],faces:[]};batches.set(mat,b);}
    transform.position.set(x,y,z);transform.scale.set(sx,sy,sz);transform.quaternion.identity();if(rotation)transform.quaternion.copy(rotation);
    transform.updateMatrix();normalMatrix.getNormalMatrix(transform.matrix);rgb.set(color);
    const p=geo.attributes.position,n=geo.attributes.normal,uv=geo.attributes.uv,offset=b.pos.length/3;
    for(let i=0;i<p.count;i++){
      current.fromBufferAttribute(p,i).applyMatrix4(transform.matrix);normal.fromBufferAttribute(n,i).applyMatrix3(normalMatrix).normalize();
      b.pos.push(current.x,current.y,current.z);b.norm.push(normal.x,normal.y,normal.z);b.color.push(rgb.r,rgb.g,rgb.b);
      b.uv.push(uv?.getX(i)??0,uv?.getY(i)??0);
    }
    if(geo.index)for(const i of geo.index.array)b.faces.push(offset+i);
    else for(let i=0;i<p.count;i++)b.faces.push(offset+i);
  }
  const tint=finishes.wood?'#debda1':'#784c39',tileTint=finishes.tile?'#939fb3':'#4e4b58';
  const box=(x,y,z,w,h,d,mat=wood,col=tint)=>stamp(cube,mat,col,x,y,z,w,h,d);
  function bar(a,b,r,mat,col){
    const v=new T.Vector3(...a),to=new T.Vector3(...b),dir=to.clone().sub(v),l=dir.length();if(l<.0001)return;
    v.lerp(to,.5);stamp(rod,mat,col,v.x,v.y,v.z,r,l,r,new T.Quaternion().setFromUnitVectors(up,dir.normalize()));
  }
  function roof(w,d,y,rise){
    const ridge=w*.55;
    function point(side,u,t){
      const s=side%2===0?1:-1;
      const x=side<2?u*(ridge+(w-ridge)*t):s*(ridge+(w-ridge)*t);
      const z=side<2?s*d*t:u*d*t;
      return [x,y+rise*(1-t)**1.65+.48*t*t*Math.abs(u)**4,z];
    }
    for(let side=0;side<4;side++){
      const runs=simplified?(side<2?16:10):(side<2?34:20),cols=runs*4,rows=simplified?7:15,pos=[],uv=[],index=[];
      for(let i=0;i<=cols;i++)for(let j=0;j<=rows;j++){
        const u=2*i/cols-1,t=j/rows,p=point(side,u,t);
        // Barrel profiles and individual overlapping tile courses belong to the roof surface.
        p[1]+=.047*Math.cos(i*Math.PI/2)*Math.min(1,t*5+.1)+.027*(j%2);
        pos.push(...p);uv.push(i/20,j/5);
        if(i&&j){const a=i*(rows+1)+j;index.push(a-rows-2,a-rows-1,a,a-rows-2,a,a-1);}
      }
      const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
      // Keep exterior normals facing up for all four slopes.
      if(side===1||side===2)index.reverse();
      g.setIndex(index);g.computeVertexNormals();stamp(g,tile,tileTint,0,0,0,1,1,1);g.dispose();
      for(let i=0;i<=runs;i++){
        const u=2*i/runs-1,end=point(side,u,1),inner=point(side,u,.974);
        if(!simplified)bar(inner,end,.066,tile,finishes.tile?'#bfbdc3':'#686775');
        if(i<runs){const next=point(side,2*(i+1)/runs-1,1),lower=end.map((v,k)=>k===1?v-.082:v),lowerNext=next.map((v,k)=>k===1?v-.082:v);
          bar(lower,lowerNext,.055,wood,tint);}
      }
      // Raised hip ridges curve into an upswept swallowtail at each corner.
      if(side<2)for(const u of [-1,1]){
        for(let i=0;i<12;i++)bar(point(side,u,i/12),point(side,u,(i+1)/12),.105,tile,tileTint);
        const e=point(side,u,1),sgn=side===0?1:-1;
        const mid=[e[0]+u*.19,e[1]+.20,e[2]+sgn*.12],tip=[e[0]+u*.23,e[1]+.47,e[2]+sgn*.16];
        bar(e,mid,.092,tile,tileTint);bar(mid,tip,.047,tile,tileTint);
      }
    }
    bar([-ridge,y+rise+.065,0],[ridge,y+rise+.065,0],.13,tile,tileTint);
    for(const s of [-1,1])bar([s*ridge,y+rise+.07,0],[s*(ridge+.19),y+rise+.34,0],.078,tile,tileTint);
  }
  function lantern(x,y,z){
    bar([x,y+.26,z],[x,y+.55,z],.012,trim,'#785638');
    stamp(orb,paper,'#ff9f4f',x,y,z,.169,.25,.169);
    for(const sign of [-1,1])box(x,y+.217*sign,z,.205,.055,.205,trim,'#69452f');
    for(let k=0;k<8;k++){const a=k*Math.PI/4,s=Math.sin(a),c=Math.cos(a);
      bar([x+.10*c,y-.21,z+.10*s],[x+.176*c,y,z+.176*s],.007,trim,'#bd8147');
      bar([x+.176*c,y,z+.176*s],[x+.10*c,y+.21,z+.10*s],.007,trim,'#bd8147');
    }
    bar([x,y-.23,z],[x,y-.39,z],.023,trim,'#b85d38');
  }
  function storey(w,d,bottom,height,upper){
    const wall='#413334',balcony=.39;
    box(0,bottom+height*.5,0,2*w-.55,height,2*d-.55,wood,wall);
    for(let side=0;side<4;side++){
      const alongX=side<2,sgn=side%2===0?1:-1,extent=alongX?w:d,face=alongX?d:w;
      const loc=(u,y,v)=>alongX?[u,y,sgn*(face+v)]:[sgn*(face+v),y,u];
      const block=(u,y,v,a,h,c,mat=wood,col=tint)=>box(...loc(u,y,v),alongX?a:c,h,alongX?c:a,mat,col);
      const count=alongX?4:3,pitch=2*extent/count;
      const angle=alongX?(sgn>0?0:Math.PI):(sgn>0?Math.PI/2:-Math.PI/2);
      const rot=new T.Quaternion().setFromAxisAngle(up,angle);
      for(let j=0;j<count;j++){
        const u=-extent+(j+.5)*pitch;
        const opening=pitch-.19;
        const room=rooms[(side+j)%2];
        stamp(panel,room,finishes.rooms?'#ffeac9':'#efb777',...loc(u,bottom+height*.54,-.25),opening,height*.80,1,rot);
        if(!simplified&&(side+2*j+(upper?1:0))%4===0){
          // A half-lowered slatted shade gives neighboring bays different light.
          for(let k=0;k<11;k++)block(u,bottom+height*(.85-k*.026),-.115,opening*.94,.035,.031,trim,k%3===0?'#c19464':'#a97c4f');
        }
        // Recessed illuminated interior behind a projecting lintel and a carved transom.
        block(u,bottom+height*.14,-.03,pitch,.22,.19);
        block(u,bottom+height*.82,.0,pitch,.084,.14);
        block(u,bottom+height*.92,-.025,pitch,.22,.11,wood,'#a87348');
        for(let k=-2;k<=2;k++)block(u+k*pitch*.144,bottom+height*.855,.045,.034,height*.096,.05,trim,'#b58754');
        for(const s of [-1,1]){
          block(u+s*opening*.41,bottom+height*.48,.015,.038,height*.67,.057,trim,'#86613e');
          block(u+s*opening*.35,bottom+height*.72,.015,pitch*.14,.034,.057,trim,'#926d43');
        }
      }
      for(let i=0;i<=count;i++){
        const u=-extent+i*pitch;
        block(u,bottom+height/2,.06,.135,height,.16);
        block(u,bottom+.12,.07,.21,.23,.225,stone,'#84777a');
        for(let k=0;k<3;k++)block(u,bottom+height-.24+k*.09,.09+k*.053,.24+.14*k,.082,.24+.095*k);
      }
      block(0,bottom+height-.005,.09,2*extent+.30,.155,.35);
      block(0,bottom+height-.10,.21,2*extent+.24,.035,.12,trim,'#a0774c');
      // A waist-high balustrade sits forward of the window bays.
      for(const h of [.14,.48])block(0,bottom+h,balcony,2*extent+.17,.066,.095);
      for(let j=0;j<=count*4;j++)block(-extent+2*extent*j/(count*4),bottom+.30,balcony,.048,.39,.052);
      block(0,bottom-.02,balcony*.55,2*extent+.33,.16,balcony+.39);
      if(!upper && (side===0||side===2))for(const u of [-extent*.62,extent*.62])lantern(...loc(u,bottom+height-.56,balcony+.05));
    }
  }
  // Base, cycling stone joints and timber deck sit above the high-water line.
  box(0,.30,0,6.8,.60,4.95,stone,'#544b54');
  for(let row=0;row<3;row++)for(let i=0;i<9;i++){
    box(-3.05+i*.75+(row%2)*.09,.13+row*.18,2.49,.725,.158,.11,stone,['#938a8b','#827980','#9c8e84'][(row+i)%3]);
  }
  storey(2.8,1.94,.68,2.08,false);roof(3.62,2.72,2.79,.97);
  storey(2.18,1.37,3.48,1.51,true);roof(3.09,2.19,4.99,1.14);
  for(const [mat,b] of batches){
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(b.pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(b.norm,3));
    g.setAttribute('color',new T.Float32BufferAttribute(b.color,3));g.setAttribute('uv',new T.Float32BufferAttribute(b.uv,2));g.setIndex(b.faces);
    group.add(new T.Mesh(g,mat));
  }
  for(const g of [cube,rod,orb,panel])g.dispose();
  return group;
}
