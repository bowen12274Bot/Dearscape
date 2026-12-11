// Only loaded from an explicitly selected galleryTest URL. IDs never overlap the featured seven.
export function testWorks(count, originals){
  return Array.from({length:count},(_,i)=>{
    const art=originals[i%originals.length], num=String(i+1).padStart(2,'0');
    return {...art,id:101+i,num:'T'+num,title:'測試 '+num+' · '+art.title,moving:false};
  });
}
