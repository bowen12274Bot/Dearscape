// The hull sections narrow towards the ends and rise above the waterline.
export function harborBoat(T,finishes={}){
  const group=new T.Group(),vertices=[],indices=[];
  const hull=new T.MeshStandardMaterial({color:0x492c28,roughness:.75,side:T.DoubleSide});
  const timber=new T.MeshStandardMaterial({color:finishes.wood?0xc5a88b:0x614034,map:finishes.wood||null}),rope=new T.MeshStandardMaterial({color:0x584743});
  const brass=new T.MeshStandardMaterial({color:0x856748});
  const canvas=new T.MeshStandardMaterial({color:0xb59a86,roughness:.97});
  const light=new T.MeshBasicMaterial({color:new T.Color(1.32,.62,.20)});
  const lampGeo=new T.SphereGeometry(.063,8,6);
  const sections=[[-3.55,.04,.92],[-2.7,.60,.63],[-1.3,.85,.53],[1.1,.87,.54],[2.75,.54,.72],[3.55,.045,1.05]];
  for(const [x,w,y] of sections)vertices.push(x,y,-w*.97,x,-.10,-w*.56,x,-.10,w*.56,x,y,w*.97);
  for(let j=0;j<sections.length-1;j++)for(let i=0;i<4;i++){
    const a=j*4+i,b=j*4+(i+1)%4;indices.push(a,b,b+4,a,b+4,a+4);
  }
  const shell=new T.BufferGeometry();shell.setAttribute('position',new T.Float32BufferAttribute(vertices,3));shell.setIndex(indices);shell.computeVertexNormals();group.add(new T.Mesh(shell,hull));
  // Spiled planks follow the changing hull sections. The slight open seams
  // let the darker hull read between the boards at water level.
  const planks=new T.MeshStandardMaterial({color:finishes.wood?0xab8875:0x654635,map:finishes.wood||null,side:T.DoubleSide,roughness:.69});
  for(const sign of [-1,1]){
    const p=[],uv=[],ix=[];
    for(let row=0;row<6;row++)for(let i=0;i<sections.length;i++){
      const [x,w,h]=sections[i];
      for(const v of [(row+.026)/6,(row+.96)/6]){
        p.push(x,-.1+(h+.10)*v,sign*(w*(.59+.41*v)+.009));
        uv.push((x+3.55)/7.1,(row%3+v*1.2)/4);
      }
      if(i){const a=p.length/3-1;ix.push(a-3,a-2,a,a-3,a,a-1);}
    }
    const side=new T.BufferGeometry();side.setAttribute('position',new T.Float32BufferAttribute(p,3));side.setAttribute('uv',new T.Float32BufferAttribute(uv,2));side.setIndex(ix);side.computeVertexNormals();group.add(new T.Mesh(side,planks));
  }
  const vector=a=>new T.Vector3(...a);
  function spar(a,b,r,material){
    const start=vector(a),end=vector(b),delta=end.clone().sub(start);
    const mesh=new T.Mesh(new T.CylinderGeometry(r,r*1.12,delta.length(),6),material);
    mesh.position.copy(start).lerp(end,.5);mesh.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize());group.add(mesh);
  }
  for(const sign of [-1,1])for(let i=1;i<sections.length;i++){
    const [x,w,h]=sections[i],[px,pw,ph]=sections[i-1];spar([px,ph,pw*sign],[x,h,w*sign],.044,brass);
  }
  for(const [x,h] of [[-1.28,3.8],[1.02,4.9]]){
    spar([x,.52,0],[x+.12,h,0],.046,timber);
    spar([x-1.05,h-.96,-.09],[x+.64,h-.63,-.09],.034,brass);
    for(let j=0;j<6;j++){
      const t=j/6,from=[x-1.02+1.63*t,h-.99+.32*t,-.10],to=[from[0]+.27,from[1]+.052,-.10];
      spar(from,to,.054+.025*Math.sin(Math.PI*t),canvas);
    }
    for(const sign of [-1,1])spar([x+.1,h-.27,0],[x+sign*1.15,.60,sign*.47],.014,rope);
  }
  function box(size,pos,mat){const m=new T.Mesh(new T.BoxGeometry(...size),mat);m.position.set(...pos);group.add(m);}
  for(let i=0;i<21;i++){
    const x=-2.65+i*.265,w=(.68+.87*Math.sin(Math.PI*i/20));
    box([.249,.038,w],[x,.591+.10*Math.pow(x/2.65,2),0],i%4===1?hull:timber);
  }
  box([1.48,.48,1.02],[.08,.85,0],timber);box([1.78,.10,1.25],[.08,1.13,0],hull);
  for(let i=0;i<4;i++)for(const z of [-.52,.52]){
    const x=-.47+i*.34;box([.245,.30,.02],[x,.86,z],brass);
    box([.19,.24,.032],[x,.86,z],light);box([.017,.24,.04],[x,.86,z],timber);
    box([.19,.018,.04],[x,.89,z],timber);
  }
  for(const sign of [-1,1]){
    spar([-.88,1.10,sign*.64],[.97,1.10,sign*.64],.032,brass);
    for(let i=0;i<5;i++){const x=-2.62+i*1.31,w=(.61+.21*Math.sin(Math.PI*i/4))*sign;
      spar([x,.62,w],[x,.88,w],.024,timber);
      if(i<4)spar([x,.88,w],[x+1.31,.88,(.61+.21*Math.sin(Math.PI*(i+1)/4))*sign],.012,rope);
    }
  }
  for(let i=0;i<=12;i++){
    const x=-2.9+i*.47,y=1.18+.22*Math.pow(x/3,2);
    const lamp=new T.Mesh(lampGeo,light);lamp.position.set(x,y,.47);group.add(lamp);
    if(i<12)spar([x,y,.47],[x+.47,1.18+.22*Math.pow((x+.47)/3,2),.47],.012,rope);
  }
  return group;
}
