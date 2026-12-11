import { works, groups } from './works.js';
import { Exhibition, deckMarkup } from './gallery/deck.js';
import { roomKeys } from './gallery/config.js';

const exhibitionGroups=groups.map(([label,en,ids],i)=>({
 label:i===0?'節日限定賀卡':label,en,items:ids.map(id=>works.find(w=>w.id===id))
}));
const fixtureCount=Number(new URLSearchParams(location.search).get('galleryTest'));
if([1,2,3,5,10].includes(fixtureCount)){
 const {testWorks}=await import('./review/phase-02/fixtures.js');
 exhibitionGroups[0]={label:'測試長廊 · '+fixtureCount+' 件',en:'Study',items:testWorks(fixtureCount,works)};
}
const allWorks=new Map([...works,...exhibitionGroups.flatMap(g=>g.items)].map(w=>[w.id,w]));
const memory=exhibitionGroups.map(()=>({start:0,pinned:null}));
let deck=null,lastRoom=1;

const app=document.querySelector('#app');
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const icons={left:'<path d="m14 5-7 7 7 7"/>',right:'<path d="m9 5 7 7-7 7"/>',down:'<path d="M12 3v17m-7-7 7 7 7-7"/>',open:'<path d="M5 17 18 4M7 4h11v11"/>',mail:'<rect x="3" y="5" width="18" height="14" rx="1"/><path d="m3 6 9 7 9-7"/>',play:'<path d="m8 5 11 7-11 7z"/>',pause:'<path d="M9 5v14m6-14v14"/>'};
const icon=(key,size=20)=>`<svg aria-hidden="true" viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${icons[key]}</svg>`;
const star=`<svg class="crest" viewBox="0 0 36 36" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.3"><path d="M18 2c1 11 5 15 16 16-11 1-15 5-16 16C17 23 13 19 2 18 13 17 17 13 18 2Z"/><path d="m7 7 5 5m12 12 5 5m0-22-5 5M7 29l5-5"/></g></svg>`;
const logo=()=>`<a class="brand" href="#home" aria-label="Dearscape 首頁">${star}Dearscape</a>`;
const byId=id=>allWorks.get(id)||works[0];
const drafts=new Map();
const draft=w=>{if(!drafts.has(w.id))drafts.set(w.id,{to:'親愛的你',from:'遠方的朋友',message:w.wish,email:''});return drafts.get(w.id)};
const stamp=w=>`<span class="stamp" aria-hidden="true"><span>${star}<small>DS · ${w.num}</small></span></span>`;
const mark=w=>`<span class="record">No. ${w.num}<i></i>${w.occasion}${w.moving?'':' · 構圖色稿'}</span>`;
let selected=1,route='',current,cleanup=()=>{},epoch=0,timer=0,heroVisible=true,hold=matchMedia('(prefers-reduced-motion: reduce)').matches;
function theme(w){document.body.classList.toggle('day',w.id===5);document.body.style.setProperty('--ink',w.ink);document.body.style.setProperty('--accent',w.accent)}
function teardown(){epoch++;cleanup();cleanup=()=>{};clearTimeout(timer)}
async function live(w){const el=document.querySelector('.stage');if(!el||!w.moving)return;const token=epoch;try{const mod=await import('./scene.js');if(token===epoch)cleanup=mod.mountScene(el,w)}catch{/* Poster is available independently of WebGL. */}}
const header=(back='')=>`<header>${logo()}${back?`<a class="toplink" href="${back==='風景目錄'?'#index':'#home'}">${icon('left',15)} ${back}</a>`:''}</header>`;
const stage=w=>`<div class="stage" style="background-image:url('${w.art}')" aria-hidden="true"></div><div class="veil" aria-hidden="true"></div>`;
function reel(w){
 const dots=works.map(work=>`<button type="button" class="scene-dot" data-scene="${work.id}" aria-label="切換至${work.title}" aria-current="${work.id===w.id}" tabindex="${work.id===w.id?0:-1}"><span></span></button>`).join('');
 return `<footer class="scene-dock"><div class="scene-dots" role="group" aria-label="切換作品">${dots}</div><button type="button" class="hold" data-act="hold" aria-label="${hold?'繼續輪播':'暫停輪播'}">${icon(hold?'play':'pause',14)}</button><a class="descend" href="#index" aria-label="向下瀏覽風景目錄">${icon('down',21)}</a></footer>`;
}
function hero(w){return `${stage(w)}${header()}<button class="arrow prev" data-act="prev" aria-label="上一件作品">${icon('left')}</button><button class="arrow next" data-act="next" aria-label="下一件作品">${icon('right')}</button><div class="caption" aria-live="off">${mark(w)}<h1>${w.title}</h1><div class="english">${w.en}</div><a class="enter" href="#mail/${w.id}">${icon('mail',17)} 展開這張賀卡 ${icon('open',14)}</a></div>${reel(w)}`}
function schedule(){
 clearTimeout(timer);
 if(route!=='home'||!heroVisible||hold||document.hidden)return;
 timer=setTimeout(()=>{
  const focused=document.activeElement;
  const dock=app.querySelector('.scene-dock');
  const hovering=matchMedia('(hover:hover)').matches && dock?.matches(':hover');
  if(hovering || (focused?.closest('.hero') && focused.matches('a,button') && !focused.matches('.hold')))schedule();
  else change(1);
 },current.moving?19000:8500);
}
function watch(w){live(w);schedule()}
function showSection(index){
 teardown();
 heroVisible=index===0;
 route=heroVisible?'home':'index';
 if(heroVisible)watch(current);else lastRoom=index;
 const hash=heroVisible?'#home/'+selected:'#index/'+roomKeys[index-1];
 if(location.hash!==hash)history.replaceState(history.state,'',hash);
 document.title='Dearscape｜'+(heroVisible?current.title:exhibitionGroups[index-1].label);
}
function change(delta){
 const next=byId((selected-1+delta+works.length)%works.length+1);
 if(next===current)return;
 const prev=current, hero=document.querySelector('.hero');
 const dotFocused=document.activeElement?.matches('.scene-dot');
 teardown();
 selected=next.id;
 current=next;
 theme(next);
 hero.querySelector('.stage').style.backgroundImage=`url("${next.art}")`;
 hero.querySelector('.record').outerHTML=mark(next);
 hero.querySelector('h1').textContent=next.title;
 hero.querySelector('.english').textContent=next.en;
 hero.querySelector('.enter').href=`#mail/${next.id}`;
 hero.querySelectorAll('.scene-dot').forEach(dot=>{
  const active=Number(dot.dataset.scene)===next.id;
  dot.setAttribute('aria-current',String(active));
  dot.tabIndex=active?0:-1;
  if(active && dotFocused)dot.focus({preventScroll:true});
 });
 hero.querySelector('.old-frame')?.remove();
 const fade=document.createElement('div');
 fade.className='old-frame';
 fade.style.backgroundImage=`url("${prev.art}")`;
 hero.prepend(fade);
 setTimeout(()=>fade.remove(),650);
 if(route==='home')history.replaceState(history.state,'',`#home/${next.id}`);
 document.title='Dearscape｜'+next.title;
 watch(next);
}
function setHold(value){
 hold=value;
 const button=app.querySelector('.hold');
 button.setAttribute('aria-label',hold?'繼續輪播':'暫停輪播');
 button.innerHTML=icon(hold?'play':'pause',14);
 schedule();
}
function recipientUrl(w,data){const p=new URLSearchParams({to:data.to,from:data.from,message:data.message});return `#view/${w.id}?${p}`}
function stationary(w,data){return `<article class="letter" aria-label="收件者靜態賀卡"><div class="still"><img src="${w.art}" alt="${w.title}靜態場景"><div class="still-title"><i>${w.en}</i><h2>${w.title}</h2></div>${stamp(w)}</div><div class="writing"><span class="to" data-out="to">${esc(data.to)}</span><p data-out="message">${esc(data.message)}</p><span class="from" data-out="from">${esc(data.from)}</span></div><footer><span>Dearscape</span><small>Correspondence Nº ${w.num}</small></footer></article>`}
function field(key,label,value,options=''){return `<label>${label}<input name="${key}" value="${esc(value)}" ${options}></label>`}
function sheet(w){const data=draft(w),editing=route==='edit';return `<div class="desk">${header('風景目錄')}<div class="workspace"><div class="paper-wrap">${stationary(w,data)}${editing?'':`<div class="mail-links"><a href="${esc(recipientUrl(w,data))}">${icon('play',15)} 欣賞動態賀卡</a><a href="#home">前往 Dearscape ${icon('open',13)}</a></div>`}</div><section class="notes">${mark(w)}<p class="english">${editing?'Your inscription':'The correspondence'}</p><h1>${editing?'寫下祝福':'靜態郵件範例'}</h1>${editing?`<form id="edit-form">${field('email','收件者 Email',data.email,'type="email" required maxlength="254" placeholder="name@example.com" autocomplete="off"')}${field('to','收件人稱呼',data.to,'maxlength="40" required')}<label>祝福文字<textarea name="message" maxlength="180" required>${esc(data.message)}</textarea></label>${field('from','署名',data.from,'maxlength="40" required')}<button class="primary" type="submit">預覽模擬寄送 ${icon('right',16)}</button><a class="quiet" href="#mail/${w.id}">返回賀卡範例</a></form>`:`<p class="prose">收件人打開郵件時，會先看到這張靜態賀卡，也能循連結走進動態風景。</p><a class="primary" href="#edit/${w.id}">選用這張賀卡 ${icon('right',16)}</a><a class="quiet" href="#index">回目錄挑選</a>`}</section></div></div>`}
function confirmDialog(){const data=draft(current);const dlg=document.createElement('dialog');dlg.innerHTML=`<p class="english">Delivery preview</p><h2>確認模擬寄送</h2><p>收件人　${esc(data.to)}<br>${esc(data.email)}</p><p>此原型只預演收件流程，不會寄出郵件。</p><button class="primary" data-act="confirm">確認模擬並欣賞 ${icon('right',16)}</button><button class="quiet" data-act="cancel">返回修改</button>`;app.append(dlg);dlg.addEventListener('close',()=>dlg.remove(),{once:true});dlg.showModal()}
function presentation(w,q){const d={};for(const [k,v] of Object.entries(draft(w)))d[k]=(q.get(k)??v).slice(0,k==='message'?180:40);
return `<section class="hero recipient">${stage(w)}${header('返回首頁')}<div class="caption">${mark(w)}<p class="dedication">${esc(d.to)}</p><h1>${w.title}</h1><p class="wish">${esc(d.message)}</p><div class="signature">— ${esc(d.from)}</div><a class="enter" href="#home">挑選一張自己的賀卡 ${icon('open',14)}</a></div></section>`}
function render(){
 const [path,query='']=location.hash.slice(1).split('?');const [name,id]=path.split('/');
 const next=['index','mail','edit','view'].includes(name)?name:'home';
 const previous=route;
 if(next==='home'||next==='index'){
  const section=next==='home'?0:(roomKeys.indexOf(id)+1||((previous==='home')?1:lastRoom));
  if(deck){
   deck.set(section);
   if(!section && id && works[Number(id)-1])change(Number(id)-selected);
   return;
  }
  teardown();route=next;
  if(next==='home'&&works[Number(id)-1])selected=Number(id);
  heroVisible=section===0;
  current=byId(selected);theme(current);
  document.body.classList.add('in-exhibition');
  app.innerHTML=deckMarkup(hero(current),exhibitionGroups,logo);
  deck=new Exhibition(app.firstElementChild,exhibitionGroups,memory,section,showSection);
  showSection(section);
 }else{
  if(deck){deck.destroy();deck=null}
  teardown();route=next;heroVisible=false;
  document.body.classList.remove('in-exhibition');
  current=byId(Number(id));theme(current);document.title='Dearscape｜'+current.title;
  app.innerHTML=route==='view'?presentation(current,new URLSearchParams(query)):sheet(current);
  scrollTo({top:0,behavior:'instant'});if(route==='view')live(current);
  if(previous){const head=app.querySelector('h1');head.tabIndex=-1;head.focus({preventScroll:true})}
 }
}
let pageTransition;
function navigate(){
 pageTransition?.skipTransition();
 const match=/^#mail\/(\d+)$/.exec(location.hash);
 if(!deck?.section||!match||!document.startViewTransition||matchMedia('(prefers-reduced-motion: reduce)').matches){render();return}
 const origin=deck.rooms[deck.section].querySelector('.art-piece[aria-hidden="false"][data-work="'+match[1]+'"] img');
 if(!origin){render();return}
 origin.style.viewTransitionName='picked-art';
 const transition=document.startViewTransition(()=>{
  render();
  const dest=app.querySelector('.still img');
  if(dest)dest.style.viewTransitionName='picked-art';
 });
 pageTransition=transition;
 transition.finished.finally(()=>{
  if(pageTransition!==transition)return;
  pageTransition=null;
  app.querySelector('.still img')?.style.removeProperty('view-transition-name');
 });
}
app.addEventListener('pointerdown',e=>{
 const dock=app.querySelector('.scene-dock');
 if(dock)dock.classList.toggle('touch-open',e.pointerType==='touch' && dock.contains(e.target));
});
app.addEventListener('click',e=>{
 const dot=e.target.closest('.scene-dot');
 if(dot){setHold(true);change(Number(dot.dataset.scene)-selected);return}
 const button=e.target.closest('[data-act]');if(button){const act=button.dataset.act;
 if(act==='next'||act==='prev'){setHold(true);change(act==='next'?1:-1)}
 if(act==='hold')setHold(!hold);
 if(act==='cancel')button.closest('dialog').close();
 if(act==='confirm'){button.closest('dialog').close();location.hash=recipientUrl(current,draft(current))}
 }else{const a=e.target.closest('a');if(a?.hash==='#home'&&route==='home')scrollTo({top:0,behavior:'smooth'});if(a?.hash==='#index'&&deck?.section===0){e.preventDefault();deck.set(1)}}});
app.addEventListener('input',e=>{if(e.target.form?.id!=='edit-form')return;const k=e.target.name;draft(current)[k]=e.target.value;const out=app.querySelector(`[data-out="${k}"]`);if(out)out.textContent=e.target.value});
app.addEventListener('submit',e=>{if(e.target.id==='edit-form'){e.preventDefault();confirmDialog()}});
window.addEventListener('keydown',e=>{if(!['home','index'].includes(route)||e.metaKey||e.ctrlKey||e.altKey||e.isComposing||e.target.closest('input,textarea,select,[contenteditable]'))return;
 if(deck?.key(e))return;
 if(heroVisible && /^[1-7]$/.test(e.key)){e.preventDefault();location.hash=`mail/${e.key}`}
 if(['ArrowRight','ArrowLeft'].includes(e.key)&&heroVisible){e.preventDefault();setHold(true);change(e.key==='ArrowRight'?1:-1)}
});
window.addEventListener('hashchange',navigate);document.addEventListener('visibilitychange',schedule);render();
