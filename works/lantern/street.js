import * as T from 'three';
import {makeKit,randomStream,batch,painted} from '../winter/model-kit.js';
import {materials,sign,wetPaving,litSilk} from './materials.js';
import {paperLantern} from './authoring/paper-lantern.js';
import {shopfronts} from './shopfronts.js';
import {addTownscape,roofTiles} from './townscape.js';

export function buildStreet(scene,low,atlas,finishSheet,foliage){
  const k=makeKit(),s=materials(k,finishSheet),random=randomStream(3031);
  const {put,beam,group,mat}=k,world=group(scene,'Lantern Lane');
  const tile=s.tile,wood=s.timber,trim=s.dark,ochre=mat('#c5a67d',{map:s.masonry}),base=mat('#706469',{map:s.masonry,bumpMap:s.masonry,bumpScale:.06});
  const roofing=roofTiles();
  const shops=shopfronts(k,s,atlas),stoneColours=[base,s.stone,mat('#928277',{map:s.masonry})];
  const green=[mat('#45533d'),mat('#727c4b'),mat('#364937')],flower=mat('#b74966'),blush=mat('#de7891'),pot=mat('#9b7459',{map:s.masonry,roughness:.46});
  const names=['春和茶行','永安布莊','滿庭芳','南街茶舖','和記香鋪','杏花樓','瑞豐號','春水堂'];
  const boards=names.map(x=>sign(x)),blades=['茶','春','香'].map(x=>sign(x,true));
  const leaf=new T.SphereGeometry(1,6,4);
  const narrowRod=new T.CylinderGeometry(1,1,1,8,1,true),tileTip=new T.SphereGeometry(1,8,5);
  const leafVertices=leaf.attributes.position;
  for(let i=0;i<leafVertices.count;i++){
    const y=leafVertices.getY(i);
    leafVertices.setXYZ(i,leafVertices.getX(i)*(1-.64*Math.abs(y)),y,leafVertices.getZ(i)*.21+y*y*.36);
  }
  leaf.computeVertexNormals();
  const rod=(n,a,b,r,m)=>{
    const mid=new T.Vector3(...a),delta=new T.Vector3(...b).sub(mid);mid.addScaledVector(delta,.5);
    const mesh=put(n,narrowRod,m,mid.x,mid.y,mid.z,r,delta.length(),r);
    mesh.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize());
  };
  // The curved branch planes share one alpha atlas. Offset their stems to the
  // pot centre and fan them out in depth, so they hold up through the travelling shot.
  const fronds=[0,1].map(kind=>{
    const g=new T.PlaneGeometry(1,1,4,8),p=g.attributes.position,uv=g.attributes.uv;
    for(let i=0;i<p.count;i++){
      const t=p.getY(i)+.5,x=p.getX(i)+(kind?.04:.24);
      p.setXYZ(i,x,t,.25*t*t+.20*x*x);
      uv.setX(i,(kind+uv.getX(i))*.5);
    }
    g.computeVertexNormals();return g;
  });
  const leafInk=foliage?new T.MeshStandardMaterial({map:foliage,emissiveMap:foliage,emissive:'#9a8b76',emissiveIntensity:.26,color:'#9e997c',roughness:.98,side:T.DoubleSide,alphaTest:.34}):null;
  function spray(n,kind,x,y,z,h,yaw,tilt){
    put(n,fronds[kind],leafInk,x,y,z,h*(kind?.49:.47),h,h,.11,yaw,tilt);
  }
  function roof(n,width,y,projection){
    const hw=width/2+.22,contour=[[0,.64],[projection*.38,.25],[projection*.73,.06],[projection,0]];
    for(let strip=0;strip<8;strip++){
      const x0=hw*(strip/4-1),x1=hw*((strip+1)/4-1);
      const lift=x=>.18*(Math.abs(x)/hw)**5;
      for(let j=0;j<3;j++){
        const [z0,h0]=contour[j],[z1,h1]=contour[j+1];
        const slab=put(n,'box',tile,(x0+x1)/2,y+(h0+h1)/2+lift((x0+x1)/2),(z0+z1)/2,x1-x0+.025,.105,Math.hypot(z1-z0,h1-h0)+.035,Math.atan2(h0-h1,z1-z0));
        slab.receiveShadow=true;
      }
    }
    for(let x=-hw;x<hw+.01;x+=.235){
      const lift=.18*(Math.abs(x)/hw)**5;
      for(let j=0;j<3;j++)rod(n,[x,y+contour[j][1]+lift+.066,contour[j][0]],[x,y+contour[j+1][1]+lift+.066,contour[j+1][0]],.052,s.edge);
      put(n,tileTip,s.edge,x,y+lift+.038,projection,.061,.061,.038);
    }
    put(n,'box',trim,0,y-.075,projection-.16,width+.36,.15,.18);
    for(let x=-hw+.14;x<hw;x+=.43){
      beam(n,[x,y+.22,.22],[x,y-.09,projection+.015],.085,wood,.115);
      put(n,tileTip,trim,x,y+.011,projection+.025,.033,.033,.028);
    }
    for(const x of [-width*.39,0,width*.39]){
      for(let j=0;j<3;j++)put(n,'box',j%2?wood:trim,x,y-.32+j*.095,projection-.38+j*.07,.18+j*.16,.089,.21);
    }
  }
  function window(n,x,y,z,w,h,lit=true){
    put(n,'box',trim,x,y,z,w+.10,h+.10,.09);
    put(n,'plane',lit?s.pane:s.plaster,x,y,z+.053,w,h,1);
    for(const dx of [-.31,0,.31])put(n,'box',wood,x+w*dx,y,z+.07,.045,h,.042);
    for(const dy of [-.31,.13,.35])put(n,'box',wood,x,y+h*dy,z+.072,w,.043,.045);
    for(const dx of [-.16,.15])put(n,'box',wood,x+w*dx,y+h*.24,z+.075,.036,h*.21,.04);
    put(n,'box',trim,x,y-h/2,z+.10,w+.14,.085,.18);
  }
  function planter(n,x,z,blossom,compact=false){
    const q=group(n,'Courtyard planting',x,.25,z);
    put(q,'taper',pot,0,.24,0,.255,.47,.255,0,0,Math.PI);
    put(q,'cylinder',trim,0,.46,0,.239,.05,.239);
    for(const y of [.16,.36,.46])put(q,'cylinder',pot,0,y,0,.16+y*.19,.026,.16+y*.19);
    if(compact){
      // Short jade stems and opposing fleshy leaves, seen in profile on the shop take.
      for(let i=0;i<5;i++){
        const angle=i*2.4,reach=.12+.025*(i%3),height=.72+.06*Math.cos(angle);
        const dx=Math.cos(angle)*reach,dz=Math.sin(angle)*reach;
        rod(q,[0,.46,0],[dx,height,dz],.012,wood);
        for(let j=1;j<=3;j++){
          const t=j/3,axis=angle+j*1.52;
          for(const side of [-1,1]){
            const yaw=axis+(side<0?Math.PI:0);
            put(q,leaf,green[i%3],dx*t+.045*Math.sin(yaw),.48+(height-.46)*t,dz*t+.045*Math.cos(yaw),.04,.074,.082,.90,yaw,.10);
          }
        }
      }
      return q;
    }
    if(leafInk){
      for(let i=0;i<7;i++){
        const a=i*2.4;
        spray(q,blossom&&i%3!==0?0:1,.05*Math.sin(a),.44,.045*Math.cos(a),(.79+.39*Math.cos(i*2.1))*(blossom?1.14:.81),a,.38+.26*Math.sin(i));
      }
      return q;
    }
    for(let i=0;i<7;i++){
      const a=i*2.4,r=.16+random()*.24,h=.72+random()*(blossom?.98:.48);
      const end=[Math.sin(a)*r,h,Math.cos(a)*r];
      rod(q,[0,.43,0],end,.019,wood);
      for(let j=0;j<9;j++){
        const t=.49+random()*.51,b=a+j*2.4;
        const x=end[0]*t+.095*Math.sin(b),y=.43+(h-.43)*t,z=end[2]*t+.095*Math.cos(b);
        put(q,leaf,green[j%3],x,y,z,.059,.15,.12,.63,b,.73);
        if(blossom&&j%2===0)for(let m=0;m<4;m++)put(q,'stone',flower,x+.05*Math.sin(m*2.4),y+.052*m,z+.04*Math.cos(m*2.4),.038,.027,.037);
      }
    }
    return q;
  }
  function vine(n,x,side){
    const q=group(n,'Flowering vine',x,.22,.98);
    if(leafInk){
      for(let j=0;j<4;j++){
        const xx=(j-1.5)*.14,h=1.34+.24*j,depth=.08+.11*Math.sin(j);
        rod(q,[0,0,0],[xx,h*.76,depth],.018,wood);
        for(let i=0;i<4;i++)spray(q,i%3?0:1,xx,h*.19*i,depth,.65+.11*j,i*1.72+j,-.48+.32*i);
      }
      return;
    }
    for(let b=0;b<5;b++){
      let prev=[0,.20,0];const height=1.18+b*.24,reach=(b-2)*.24;
      for(let j=1;j<=10;j++){
        const t=j/10,xx=reach*t*t+.085*Math.sin(6*t+b),yy=height*t,zz=.09*Math.cos(4*t+b);
        rod(q,prev,[xx,yy,zz],.019-.010*t,wood);prev=[xx,yy,zz];
        for(let a=0;a<3;a++){
          const u=a*2.4+j*1.7+b,dx=xx+.092*Math.sin(u),dz=zz+.084*Math.cos(u);
          put(q,leaf,green[(j+a)%3],dx,yy+.035*a,dz,.047,.088,.082,.7,u,side*.65);
          if(j>3&&(j+b+a)%4===1)for(let petal=0;petal<4;petal++){
            const angle=petal*Math.PI/2;put(q,tileTip,a%2?flower:blush,dx+.023*Math.cos(angle),yy+.041*a+.020*Math.sin(angle),dz+.035,.031,.021,.013,.18,u,angle);
          }
        }
      }
    }
  }
  function shop(side,z,w,index){
    const setback=.18*Math.sin(index*2+side)+.09*(index%3);
    const bend=.33*Math.sin((z-3)*.16);
    const n=group(world,'Timber shop',bend+side*(2.78+setback),0,z);n.rotation.y=-side*Math.PI/2+.031*Math.sin(index+side);
    const upper=4.8+.34*Math.sin(index*5+side);
    put(n,'box',s.plaster,0,upper*.55,-1.32,w-.08,upper*1.1,2.68);
    put(n,'box',base,0,.11,.29,w+.03,.24,.92);
    put(n,'box',trim,0,1.44,.03,w-.09,2.7,.11);
    const bay=w/3;
    for(let i=-1;i<=1;i++){
      const x=i*bay;
      if(i===0){
        put(n,'box',wood,x,1.24,.117,bay*.86,2.05,.10);
        window(n,x,1.55,.20,bay*.66,.96);
        put(n,'box',s.gold,x+.22,.98,.24,.051,.092,.058);
      }else{
        shops.display(n,x,bay*.82,index+(side>0?1:0),side);
        for(const d of [-1,0,1])put(n,'box',wood,x+d*bay*.27,.61,.18,bay*.235,.66,.06);
      }
      window(n,x,upper-.18,.035,bay*.67,.96,(index+i+side)%4!==0);
    }
    for(let j=0;j<4;j++){
      const x=(j-1.5)*bay;
      put(n,'box',trim,x,upper*.5,.10,.138,upper,.19);
      put(n,'cylinder',s.red,x,1.42,.72,.075,2.45,.075);
      put(n,'cylinder',base,x,.32,.72,.119,.23,.119);
      beam(n,[x,2.18,.72],[x,2.65,.13],.096,wood);
      for(const offset of [-1,1])beam(n,[x,2.22,.72],[x+offset*.29,2.49,.72],.069,wood);
    }
    put(n,'box',s.red,0,2.58,.70,w+.06,.18,.17);
    put(n,'plane',boards[(index*3+(side>0?1:0))%8],0,2.50,.806,w*.33,.31,1);
    const eave=1.28+.09*Math.cos(index+side);
    roof(n,w,2.82+.075*Math.sin(index+side),eave);
    roof(n,w,upper+.51,1.24);
    put(n,'box',roofing,0,upper+.84,-1.43,w+.38,.14,3.10,-.21);
    put(n,'box',s.edge,0,upper+1.22,-.04,w+.50,.15,.19);
    put(n,'box',wood,0,upper-.88,.12,w,.16,.22);
    if(index%2===0){
      put(n,'box',wood,-w*.39,2.48,.97,.07,.09,.77);
      put(n,'box',trim,-w*.39,2.05,1.26,.12,.72,.42);
      const face=put(n,'plane',blades[index/2%3],-w*.39-.065,2.05,1.26,.39,.67,1,0,-Math.PI/2);
      const back=face.clone();back.position.x+=.13;back.rotation.y=Math.PI/2;n.add(back);
    }
    for(let i=0;i<6;i++)put(n,'box',stoneColours[(i+index)%3],(i-2.5)*w/6,.107+.009*Math.cos(i),.94,w/6-.013,.22,.50+.035*Math.sin(i*2));
    shops.fittings(n,w,index);
    // Two adjoining bays share the porcelain close-up. Keep their shelves and lintels clear.
    if(side===1&&(index===3||index===4)){
      planter(n,-w*.14,.86,false,true);
      return;
    }
    if(index%2===0||side<0)planter(n,w*.37,1.09,(index+(side<0?0:1))%3===0);
    if((index+(side>0?1:0))%3===1){
      vine(n,-w*.415,side);
      const curling=group(n,'Leaves along the lintel',-w*.35,2.52,1.12);
      for(let b=0;b<6;b++){
        let prev=[b*.22,0,0];const length=.33+.53*(.5+.5*Math.sin(b*2.8));
        if(leafInk){
          spray(curling,b%4?1:0,b*.23,0,.045,length*1.25,side*.88+.17*b,Math.PI+.26*Math.sin(b));
          continue;
        }
        for(let j=1;j<=9;j++){
          const u=j/9,xx=b*.22+.16*Math.sin(u*4+b),yy=-length*u,zz=.08+.102*Math.cos(b+u*3);
          rod(curling,prev,[xx,yy,zz],.009,wood);prev=[xx,yy,zz];
          for(let a=0;a<3;a++)put(curling,leaf,green[(a+b+j)%3],xx+.057*Math.sin(j+a*2.4),yy,zz+.054*Math.cos(j+a*2.4),.035,.072,.063,.64,j+a,.6);
        }
      }
    }
  }
  for(const side of [-1,1]){
    let cursor=13.8+(side>0?.52:0);
    for(let i=0;i<6;i++){const w=4.65+random()*.9;shop(side,cursor-w/2,w,i);cursor-=w+.12;}
  }
  // The reverse shot looks across the junction to a house on the far street.
  const across=group(world,'House opposite the lane',.38,0,17.75);
  across.rotation.y=Math.PI-.13;
  put(across,'box',s.plaster,0,2.0,-.95,7.8,4.0,1.9);
  put(across,'box',base,0,.19,.06,7.92,.38,.23);
  for(const x of [-2.9,-1.48,0,1.48,2.9]){
    window(across,x,3.10,.04,.89,1.14);
    if(x!==0)window(across,x,1.43,.05,1.10,1.24);
  }
  put(across,'box',wood,0,1.08,.13,1.04,2.16,.15);
  put(across,'plane',boards[0],0,2.24,.24,1.35,.27,1);
  roof(across,7.84,2.43,.85);roof(across,7.84,4.03,1.03);
  // The steps climb to a cross street. The smaller uphill houses terminate the sightline.
  const landing=group(world,'Turn onto the upper lane',-.33,0,6.3);landing.rotation.y=-.055;
  put(landing,'box',base,.1,.91,-25,11.9,1.84,3.5);
  put(landing,'box',s.plaster,0,1.85,-26.88,14,3.7,.42);
  for(let i=0;i<10;i++){
    for(let j=0;j<3;j++)put(landing,'box',stoneColours[(i+j)%3],-.28+(j-1)*.84,.096*(i+1),-18.9-.34*i,.837,.192*(i+1),.37+.018*Math.cos(i+j));
    for(const a of [-1,1])put(landing,'box',base,-.28+a*1.38,.11*(i+1),-18.9-.34*i,.24,.22*(i+1),.37);
    if(i%2===0)put(landing,'box',s.stone,-.28,.192*(i+1)-.017,-18.71-.34*i,2.48,.039,.052);
  }
  put(landing,'box',base,-.28,.96,-24.85,6.0,1.92,5.78);
  for(const side of [-1,1]){const q=group(landing,'Terraced wall',side*2.32,0,-21.15);put(q,'box',s.stone,0,.53,0,1.02,1.06,4.75);planter(q,0,.5,true).position.y=1.07;}
  const ricePaper=new T.MeshBasicMaterial({map:s.pane.map,color:new T.Color(1.75,1.11,.63)});
  for(const [side,z,y] of [[-1,-19.51,.49],[1,-21.83,1.84]]){
    const q=group(landing,'Stone stair lantern',-.28+side*1.40,y,z);
    put(q,'box',s.stone,0,.13,0,.28,.26,.28);put(q,'box',wood,0,.30,0,.31,.07,.31);
    put(q,'box',ricePaper,0,.53,0,.225,.40,.225);put(q,'box',s.tile,0,.76,0,.40,.075,.40);
    for(const x of [-.12,.12])for(const zz of [-.12,.12])put(q,'box',trim,x,.52,zz,.027,.42,.027);
  }
  for(let i=0;i<9;i++){
    const x=(i%3-1)*4.25+Math.sin(i)*.89,z=-25-Math.floor(i/3)*3.3,y=1.94+Math.floor(i/3)*2.76+.33*Math.sin(i);
    const n=group(landing,'Uphill house',x,y,z);n.rotation.y=.22*Math.sin(i);
    const h=2.8+.4*(i%3);put(n,'box',i%2?s.plaster:ochre,0,h/2,-1.30,3.85,h,2.6);
    put(n,'box',base,0,-.62,-1.29,3.88,1.28,2.64);
    for(const dx of [-1,0,1]){
      if(i===1&&dx===0){
        put(n,'box',trim,0,1.03,.08,1.14,2.06,.15);
        for(const side of [-1,1]){put(n,'box',wood,side*.255,.98,.18,.49,1.95,.09);window(n,side*.255,1.37,.238,.38,.91);put(n,'sphere',s.gold,side*.074,.97,.249,.024,.035,.018);}
        put(n,'plane',boards[5],0,2.32,.21,1.85,.37,1);
      }else window(n,dx*1.15,h*.54,.08,.76,1.12,i%3!==0||dx===0);
    }
    roof(n,4,h,.92);
    put(n,'box',tile,0,h+.76,-.78,4.28,.18,1.78,-.20);
    put(n,'box',trim,0,h+.98,-1.64,4.38,.135,.15);
    for(const dx of [-1.87,1.87])put(n,'box',trim,dx,h*.5,.12,.13,h,.15);
  }
  const hills=mat('#44435c');
  for(let i=0;i<15;i++)put(world,'stone',hills,(i-7)*5,-1.8,-48-random()*4,8,2+random()*2,6,0,i);
  addTownscape(world,k,s,roofing);
  const floor=wetPaving(low,s.masonry);scene.add(floor);
  const lamp=paperLantern(T),zones=[];
  for(let i=0;i<9;i++){
    const silk=litSilk(s.paper);
    const glow=new T.SpriteMaterial({map:s.halo,transparent:true,blending:T.AdditiveBlending,depthWrite:false,color:'#ffc0a0'});
    zones.push({silk,glow});
  }
  const shade=lamp.getObjectByName('Silk').material,fringe=mat('#b4562c');
  function hang(x,y,z,scale,zone){
    const n=lamp.clone(true);n.position.set(x,y,z);n.scale.setScalar(scale);world.add(n);
    n.getObjectByName('Silk').material=zones[zone].silk;n.getObjectByName('Fringe').material=fringe;
    const light=new T.Sprite(zones[zone].glow);light.position.copy(n.position);light.scale.setScalar(scale*1.60);world.add(light);
  }
  function string(a,b,sag,count,scale,zone){
    const at=t=>[T.MathUtils.lerp(a[0],b[0],t),T.MathUtils.lerp(a[1],b[1],t)-sag*Math.sin(Math.PI*t),T.MathUtils.lerp(a[2],b[2],t)];
    let prev=a;
    for(let j=1;j<=12;j++){const p=at(j/12);rod(world,prev,p,.014,trim);prev=p;}
    for(let j=0;j<count;j++){
      const p=at((j+.48)/count),r=scale*(.93+.12*random());hang(p[0],p[1]-.54*r,p[2],r,zone);
    }
  }
  for(const side of [-1,1]){
    const x=side*.94+.20;
    rod(world,[x,4.91,-18.2],[x,4.65,-18.2],.018,trim);
    hang(x,4.40,-18.2,.52,7);
  }
  for(let i=0;i<7;i++){
    const z=7.75-i*3.72;
    const leftH=i%2?3.86:4.52,rightH=i%2?4.36:3.72;
    const nearLeft=i%3!==1,depth=i===0?5.72:2.45+.54*(i%3);
    string([-2.74,leftH,z-(nearLeft?0:depth)],[2.73,rightH,z-(nearLeft?depth:0)],.53,i%2?4:3,i<2?.81:.72,i+1);
    if(i>0&&i%2===0)for(const side of [-1,1]){
      const x=side*1.38;rod(world,[side*2.78,2.67,z+.42],[x,2.67,z+.42],.039,wood);
      hang(x,2.32,z+.42,.65,i+1);
    }
  }
  // One near lantern on each eave anchors the opening at eye level.
  for(const [side,z,y,r] of [[-1,6.00,2.60,.96],[1,4.12,2.52,.90]]){
    rod(world,[side*2.86,y+.54*r,z],[side*1.38,y+.54*r,z],.039,wood);
    hang(side*1.38,y,z,r,0);
  }
  // Broken foliage silhouettes between ridgelines make the upper lane feel inhabited.
  for(let i=0;i<14;i++){
    const x=(i%2?1:-1)*(2.6+random()*4),z=-19-random()*13,y=4+random()*3;
    for(let j=0;j<4;j++){
      const dx=(random()-.5)*2,h=.9+random()*1.5;
      rod(world,[x,y-1.3,z],[x+dx,y+h,z+.4],.075,trim);
      for(let t=0;t<9;t++)put(world,'stone',green[(i+j)%3],x+dx+(random()-.5)*1.18,y+h+random()*.5,z+(random()-.5)*1.12,.42+random()*.42,.17+random()*.21,.44,0,random()*6);
    }
  }
  batch(world);shade.dispose();
  const sky=painted(512,256,(c,w,h)=>{
    const g=c.createLinearGradient(0,h*.30,0,h*.68);g.addColorStop(0,'#282d50');g.addColorStop(.47,'#55557f');g.addColorStop(.74,'#987581');g.addColorStop(1,'#aa8889');c.fillStyle=g;c.fillRect(0,0,w,h);
    for(let i=0;i<550;i++){const x=random()*w,y=h*(.36+random()*.17),r=2+random()*13;c.fillStyle=i%3?'#3637520b':'#d8978810';c.beginPath();c.ellipse(x,y,r*2,r*.25,0,0,Math.PI*2);c.fill();}
  });sky.mapping=T.EquirectangularReflectionMapping;scene.background=sky;
  scene.add(new T.HemisphereLight('#a8a7d0','#956449',.88));
  const moon=new T.DirectionalLight('#e1c8ba',.82);moon.position.set(-6,10,5);moon.target.position.set(0,1,-5);scene.add(moon,moon.target);
  if(!low){
    moon.castShadow=true;moon.shadow.mapSize.set(1536,1536);
    Object.assign(moon.shadow.camera,{left:-15,right:15,bottom:-16,top:16,near:.1,far:46});
    moon.shadow.camera.updateProjectionMatrix();moon.shadow.normalBias=.025;
    world.traverse(n=>{if(n.isMesh&&!n.material.transparent&&n.material.isMeshStandardMaterial){n.castShadow=true;n.receiveShadow=true;}});
  }
  const practicals=[];
  for(const [x,z,zone] of [[-1.45,7,0],[1.45,3,2],[-1.45,-2,3],[1.26,-6.71,5],[-1.45,-11,6],[1.45,-16,7]]){
    const light=new T.PointLight('#ffa15b',15,8.8,1.65);light.position.set(x,2.37,z);scene.add(light);practicals.push({light,zone});
  }
  function update(time,settings){
    zones.forEach((z,i)=>{
      const t=i===0?1:T.MathUtils.smoothstep(time,1.05+(i-1)*.89,1.80+(i-1)*.89);
      z.level=(.26+.74*t)*(.65+.65*settings.warmth)*(1+.019*Math.sin(time*1.26+i));
      z.silk.color.setRGB(.56+1.46*z.level,.30+.88*z.level,.27+.67*z.level);z.glow.opacity=.18+.72*z.level;
    });
    for(const [i,{light,zone}] of practicals.entries()){
      light.intensity=1.7+9*zones[zone].level;
      floor.material.uniforms.streetLights.value[i].set(light.position.x,light.position.z,zones[zone].level);
    }
  }
  return {update,floor};
}
