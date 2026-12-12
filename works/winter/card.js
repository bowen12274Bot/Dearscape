const serif='"PMingLiU","Songti TC","Noto Serif CJK TC",serif';
function rows(ctx,text,width) {
  const lines=[];
  for(const paragraph of text.split('\n')){
    let line='';
    for(const ch of paragraph){
      if(line&&ctx.measureText(line+ch).width>width){lines.push(line);line='';}
      line+=ch;
    }
    lines.push(line);
  }
  return lines;
}
function fit(ctx,text,width,maxHeight,size) {
  // Newline runs may fill an entire card with blank rows. Preserve paragraph breaks
  // where they fit, then let typographic spacing carry the remaining breaks.
  let source=text;
  for(let i=0;i<2;i++){
    for(let px=size;px>=size*.53;px-=.5){
      ctx.font=px+'px '+serif;
      const lines=rows(ctx,source,width),leading=px*1.39;
      if(lines.length*leading<=maxHeight)return {lines,leading,font:ctx.font};
    }
    source=source.replace(/\s*\n\s*/g,' ');
  }
  ctx.font=size*.49+'px '+serif;
  return {lines:rows(ctx,source,width),leading:size*.62,font:ctx.font};
}
export async function fontReady(){
  if(document.fonts){await document.fonts.load('20px '+serif,'冬夜小鎮・平安');await document.fonts.ready;}
}
export function composeCard(picture,w,h,settings) {
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
  const c=canvas.getContext('2d'),edge=w*.032,photoH=Math.round(h*.625);
  c.fillStyle='#172135';c.fillRect(0,0,w,h);
  c.drawImage(picture,0,0,w,photoH);
  const wash=c.createLinearGradient(0,photoH*.76,0,photoH);
  wash.addColorStop(0,'#18203600');wash.addColorStop(1,'#182036a8');c.fillStyle=wash;c.fillRect(0,photoH*.76,w,photoH*.24);
  c.strokeStyle='#be9968';c.lineWidth=Math.max(1,w*.0009);c.beginPath();c.moveTo(edge,photoH+.012*h);c.lineTo(w-edge,photoH+.012*h);c.stroke();
  c.fillStyle='#f0d3a6';c.font='italic '+w*.031+'px Georgia,serif';c.fillText('A Winter’s Tale',edge,photoH-.024*h);
  c.fillStyle='#d9c9b4';c.textAlign='right';c.font=w*.012+'px Georgia,serif';c.fillText('DEARSCAPE   /   Nº 01',w-edge,photoH-.024*h);c.textAlign='left';
  function draw(text,y,height,size,color,align='left') {
    const block=fit(c,text,w-edge*2,height,size);c.font=block.font;c.fillStyle=color;c.textAlign=align;
    block.lines.forEach((line,i)=>c.fillText(line,align==='right'?w-edge:edge,y+(i+.82)*block.leading));
  }
  draw(settings.recipientName,h*.653,h*.065,w*.022,'#dcb586');
  draw(settings.message,h*.73,h*.157,w*.026,'#f8eddc');
  draw(settings.senderName,h*.906,h*.065,w*.020,'#ddc6a8','right');
  return canvas;
}

