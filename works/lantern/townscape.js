import * as T from 'three';
import {painted,randomStream} from '../winter/model-kit.js';

// A curved tile course repeats across each roof slope. Its ridges follow the fall of the roof.
export function roofTiles(){
  const random=randomStream(331);
  const map=painted(384,192,c=>{
    c.fillStyle='#46515b';c.fillRect(0,0,384,192);
    for(let row=0;row<6;row++)for(let col=0;col<24;col++){
      const x=col*16,y=row*32,v=Math.floor(random()*19);
      const glaze=c.createLinearGradient(x,y,x+16,y);
      for(const [stop,shade] of [[0,81],[.18,107],[.38,79],[.72,58],[1,72]]){
        glaze.addColorStop(stop,'rgb('+[shade+v,shade+v+5,shade+v+12].join(',')+')');
      }
      c.fillStyle=glaze;c.fillRect(x,y,16,32);
      c.strokeStyle='#333b46';c.beginPath();c.moveTo(x,y+29);c.quadraticCurveTo(x+8,y+33,x+16,y+29);c.stroke();
    }
  });
  return new T.MeshStandardMaterial({map,bumpMap:map,bumpScale:.015,roughness:.64,color:'#d1d3d9'});
}

export function addTownscape(world,k,s,tile){
  const {put,group,mat}=k,random=randomStream(703);
  const ground=mat('#514b51'),frame=mat('#544341');
  const warmWall=mat('#b7a598',{map:s.plaster.map}),coolWall=mat('#a8a1a2',{map:s.plaster.map});
  const paper=['#e1a15b','#c37c48','#8d6151','#635459'].map(color=>new T.MeshBasicMaterial({color}));
  const gable=new T.Shape();
  gable.moveTo(-.5,0);gable.lineTo(.5,0);gable.lineTo(0,1);gable.closePath();
  const gableFace=new T.ShapeGeometry(gable);
  put(world,'box',ground,0,-.34,-16,134,.6,115);

  function house(x,z,width,depth,height,yaw){
    const n=group(world,'Lane-side residence',x,0,z);n.rotation.y=yaw;
    const wall=random()>.48?warmWall:coolWall;
    put(n,'box',wall,0,height/2,0,width,height,depth);
    const rise=.82+random()*.65,half=depth*.5+.37,slope=Math.atan2(rise,half);
    for(const side of [-1,1]){
      put(n,'box',tile,0,height+rise*.5,side*half*.5,width+.65,.14,Math.hypot(half,rise)+.05,side*slope);
      put(n,'box',frame,0,height-.07,side*(depth*.5+.20),width+.51,.16,.19);
    }
    for(const side of [-1,1]){
      const yaw=side*Math.PI/2,xx=side*(width*.5+.02);
      put(n,gableFace,wall,xx,height,0,depth,rise,1,0,yaw);
      put(n,'box',frame,xx,height-.18,0,.12,.16,depth);
      for(const zz of [-.22,.22]){
        put(n,'box',frame,xx,height-1.23,zz*depth,.11,1.12,.84);
        put(n,'plane',paper[Math.floor(random()*4)],xx+side*.063,height-1.23,zz*depth,.71,.96,1,0,yaw);
        put(n,'box',frame,xx+side*.072,height-1.23,zz*depth,.025,1,.04);
        put(n,'box',frame,xx+side*.072,height-1.1,zz*depth,.025,.035,.75);
      }
    }
    put(n,'box',s.edge,0,height+rise+.09,0,width+.86,.19,.23);
    for(const bay of [-.31,0,.31]){
      const xx=bay*width,yy=height-1.04,zz=depth*.5+.025,ww=width*.15;
      put(n,'box',frame,xx,yy,zz,ww+.12,1.09,.10);
      put(n,'plane',paper[Math.floor(random()*4)],xx,yy,zz+.056,ww,.91,1);
      put(n,'box',frame,xx,yy,zz+.07,.055,.91,.032);
      put(n,'box',frame,xx,yy+.12,zz+.071,ww,.055,.033);
      put(n,'box',frame,xx+width*.142,height*.5,zz,.11,height,.10);
    }
    put(n,'box',frame,0,height-1.70,depth*.5+.05,width,.14,.13);
    if(random()<.35){
      const ledge=depth*.5+.52,level=height-1.67;
      put(n,'box',s.timber,0,level,ledge,width*.86,.13,.95);
      put(n,'box',frame,0,level+.55,ledge+.41,width*.86,.07,.07);
      for(let i=-4;i<=4;i++)put(n,'box',frame,i*width*.101,level+.28,ledge+.41,.055,.54,.055);
    }
  }
  for(const side of [-1,1]){
    for(let row=0;row<3;row++){
      for(let block=0;block<8;block++){
        const z=16-block*7.3-row*1.6+random()*1.2;
        const x=side*(8.4+row*6.8+random()*.65);
        const height=3.15+random()*2.5+Math.max(0,-z-14)*.13;
        house(x,z,4.8+random()*1.4,3.9+random()*.8,height,(random()-.5)*.40+side*.25);
      }
    }
  }
  // Solid terraces anchor the staggered uphill houses, which can now be seen from above.
  for(let i=0;i<3;i++)put(world,'box',ground,.56,.90+i*1.13,-20.1-i*3.30,13.45,1.80+i*2.26,3.62);
  for(let i=-3;i<=3;i++)house(i*6.1,-35.4-random()*2.1,5.1,4.3,5.0+random()*3.0,(random()-.5)*.4);

  // Closed terrain silhouettes keep the distant valley continuous at wide aspect ratios.
  for(const [z,base,shade] of [[-61,11,'#595777'],[-51,8,'#504d66'],[-42,4.8,'#484552']]){
    const pos=[],colors=[],indices=[],summit=new T.Color(shade),valley=new T.Color('#695c70');
    for(let j=0;j<=180;j++){
      const x=(j-90)*2,height=base+2.1*Math.sin(x*.11+z)+1.5*Math.sin(x*.24-z*.3)+.75*Math.cos(x*.35);
      pos.push(x,-2,z,x,height,z);colors.push(valley.r,valley.g,valley.b,summit.r,summit.g,summit.b);
      if(j){const v=j*2;indices.push(v-2,v,v+1,v-2,v+1,v-1);}
    }
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(indices);
    world.add(new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,fog:false})));
  }
}
