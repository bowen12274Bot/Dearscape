const frame=document.querySelector('#stage');
const full=document.querySelector('#full');
const faces=[...document.querySelectorAll('input[name="face"]')];
const query=new URLSearchParams(location.search);
let face=faces.find(r=>r.value===query.get('face'))?.value||faces.find(r=>r.checked).value;
faces.find(r=>r.value===face).checked=true;
function sync(){
 const hash=frame.contentWindow.location.hash||'#home/1';
 full.href='stage.html?face='+face+hash;
}
function apply(){
 frame.contentDocument.documentElement.dataset.face=face;
 sync();
}
function connect(){
 apply();
 const win=frame.contentWindow;
 win.addEventListener('hashchange',sync);
 // Manual selection in the real hero replaces the hash in place.
 win.document.addEventListener('click',sync);
 win.document.addEventListener('keyup',sync);
}
frame.addEventListener('load',connect);
if(frame.contentDocument.readyState==='complete')connect();
document.querySelector('fieldset').addEventListener('change',e=>{
 face=e.target.value;
 const url=new URL(location.href);url.searchParams.set('face',face);history.replaceState(null,'',url);
 apply();
});
for(const button of document.querySelectorAll('[data-work]')){
 button.addEventListener('click',()=>{
  const win=frame.contentWindow;
  win.location.hash='home/'+button.dataset.work;
  win.scrollTo({top:0,behavior:'instant'});
  sync();
 });
}
