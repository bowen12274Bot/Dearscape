import * as T from 'three';

// Shop furnishings sit between the back wall and a separate timber window frame.
export function shopfronts(k,s,atlas){
  const {put,group,mat,beam}=k;
  const ceramic=[mat('#80968c',{roughness:.27}),mat('#dbc39b',{roughness:.31}),mat('#94704c',{roughness:.4})];
  const rim=mat('#9f8055'),indigo=mat('#4f5966'),red=mat('#a75447'),linen=mat('#cbb184');
  const clay=mat('#74544a'),shadow=mat('#352a2b');
  const jar=new T.LatheGeometry([[.06,0],[.09,.016],[.124,.08],[.12,.18],[.089,.23],[.065,.24],[.066,.265],[.076,.27]].map(([x,y])=>new T.Vector2(x,y)),14);
  const cupboards=atlas?Array.from({length:3},(_,i)=>{
    const t=atlas.clone();t.repeat.set(.33,1);t.offset.set(i/3+.0015,0);t.needsUpdate=true;
    return new T.MeshBasicMaterial({map:t,color:new T.Color(1.18,.99,.80)});
  }):[s.pane,s.pane,s.pane];
  function jarAt(n,x,y,z,scale,index){
    put(n,jar,ceramic[index%3],x,y,z,scale,scale,scale);
    put(n,'cylinder',rim,x,y+.276*scale,z,.068*scale,.021*scale,.068*scale);
    put(n,'sphere',rim,x,y+.299*scale,z,.023*scale,.016*scale,.023*scale);
    if(index%3===0)put(n,'cylinder',indigo,x,y+.132*scale,z,.125*scale,.012*scale,.125*scale);
  }
  function display(n,x,w,index,side){
    const q=group(n,'Recessed shop display',x,1.43,.37);
    q.rotation.y=side*(.22+.04*(index%3));
    put(q,'plane',cupboards[index%3],0,.05,0,w,1.35,1);
    for(const side of [-1,1]){
      put(q,'box',s.timber,side*w*.51,.05,.10,.055,1.45,.21);
      put(q,'box',s.dark,0,.05+side*.70,.13,w+.09,.065,.28);
    }
    for(let row=0;row<2;row++){
      const y=-.59+row*.47;
      put(q,'box',s.timber,0,y-.018,.12,w*.97,.033,.22);
      for(let i=0;i<3;i++){
        const xx=(i-1)*w*.265;
        if(index%3===2){
          for(let j=0;j<2+i%2;j++)put(q,'box',[indigo,red,linen][(i+j+row)%3],xx,y+.036+j*.055,.13,w*.226,.055,.18,0,.05*i);
        }else jarAt(q,xx,y,.12,.62+.16*((i+row+index)%3),i+index+row);
      }
    }
    for(const dx of [-.5,-.16,.17,.5])put(q,'box',s.dark,dx*w,.04,.26,.030,1.45,.043);
    for(const yy of [-.62,.42,.71])put(q,'box',s.dark,0,yy,.26,w,.036,.043);
    for(const dx of [-.33,0,.34]){const mid=dx*w;beam(q,[mid-.10,.56,.26],[mid,.69,.26],.025,s.timber);beam(q,[mid,.69,.26],[mid+.10,.56,.26],.025,s.timber);}
    put(q,'box',s.timber,0,-.69,.20,w+.18,.09,.38);
  }
  function fittings(n,w,index){
    for(const side of [-1,1]){
      // Faded vermilion couplets flank the doorway.
      put(n,'plane',s.couplets[(index+(side>0?1:0))%2],side*w*.148,1.43,.245,.127,1.19,1);
      put(n,'box',rim,side*w*.148,2.06,.247,.145,.018,.018);
    }
    if(index%2===0){
      const x=-w*.32;put(n,'box',s.timber,x,.53,.91,1.00,.075,.36);
      for(const dx of [-.41,.41])put(n,'box',s.dark,x+dx,.35,.91,.07,.33,.20);
      jarAt(n,x-.21,.57,.91,.93,index);jarAt(n,x+.17,.57,.93,.66,index+1);
    }else{
      const x=w*.34;for(let i=0;i<2;i++){
        put(n,'cylinder',clay,x+.22*i,.34,.98,.14,.20,.14);
        put(n,'cylinder',shadow,x+.22*i,.445,.98,.113,.012,.113);
      }
    }
  }
  return {display,fittings};
}
