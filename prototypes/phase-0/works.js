export const works = [
 ['winter','冬夜小鎮','A Winter’s Tale','聖誕','願這座小鎮的燈火，陪你度過溫暖的冬夜。','#17223d','#f5be98'],
 ['fireworks','璀璨跨年夜','After Midnight','跨年','願新年的第一束光，照亮你期待的日子。','#30213d','#ffd79a'],
 ['lantern','萬家燈火','Lantern Hours','新春','把一盞燈留給你，願新的一年平安團圓。','#481d34','#ffc694'],
 ['candle','為你點亮的燭光','A Wish for You','生日','為你留了一盞燭光，祝你生日快樂。','#59364e','#ffd9b7'],
 ['coast','來自海邊的問候','Letters from the Sea','海島旅行','把今天的海風寄給你，願你的日子也有晴天。','#d3eee0','#155655'],
 ['camp','山野星空','Under the Stars','山野旅行','山裡的星星很亮，想分一點安靜給你。','#273446','#efd0a1'],
 ['case','旅途的收藏','Things We Carry','旅行紀念','一路收下的風景裡，總有一幕想和你分享。','#384c50','#ffdda8']
].map(([key,title,en,occasion,wish,ink,accent],i)=>({key,title,en,occasion,wish,ink,accent,id:i+1,num:String(i+1).padStart(2,'0'),art:'art/'+key+'.webp',moving:i===0||i===4}));
export const groups=[['節日限定','Festivities',[1,2,3]],['生日與紀念','Occasions',[4]],['旅行與出遊','Voyages',[5,6,7]]];
