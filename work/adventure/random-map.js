// Seeded geography is stored in the run; reward RNG is independent.
function generateMap(seed){
 const rng={rng:(seed^0x9e3779b9)>>>0},pick=xs=>xs[Math.floor(random(rng)*xs.length)],shuffle=xs=>{const a=[...xs];for(let i=a.length-1;i>0;i--){const j=Math.floor(random(rng)*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
 const factions=['time','beat','spellcontrol'],campLayer=pick([3,4]),restLayer=pick([7,8]),rows=[],nodes=[];
 const names={time:{battle:['灰烬搜寻者','余火集会','失控仪轨'],elite:['焚身守仪者','残炉执仪官'],boss:['余烬主祭']},beat:{battle:['雪线巡逻队','驻防哨卡','流动补给队'],elite:['灰垒指挥官','雪线重装队'],boss:['封锁区统领']},spellcontrol:{battle:['树影勘察组','残式追踪者','林间情报站'],elite:['封缄执行官','树影监察组'],boss:['终刻观测者']}};
 const prose={time:'烬契的失败仪式散落在整片遗址。循着残存火焰而来的执仪者，正在回收尚未熄灭的术式。',beat:'雪线部队的驻守范围远超主堡。巡逻、运输与封锁线交错延伸，这里的驻军同样察觉了魔网的异常。',spellcontrol:'树影的调查者与情报人员已深入各处。他们追踪仪式残留和驻军动向，试图记录正在成形的你。'};
 const places={rest:['断流泉眼','地脉回流处','静息魔泉'],camp:['失联织点','折光织室','残网结点'],shop:['流动行商','回声交易所','林缘货摊'],chest:['遗落物资','封存祭箱','无主记忆匣']};
 const factionCycle=shuffle(factions);let encounters=0;
 for(let depth=0;depth<10;depth++){
  const width=depth===0||depth===9?1:pick([2,3]),row=[];
  for(let i=0;i<width;i++){
   const type=depth===0?'battle':depth===9?'boss':depth===campLayer?'camp':depth===restLayer?'rest':pick(depth<2?['battle','battle','rest','chest','shop']:['battle','battle','elite','rest','chest','shop','camp']);
   const combat=['battle','elite','boss'].includes(type),faction=combat?factionCycle[encounters++%3]:pick(factions),x=Math.round(85+depth*151+(random(rng)-.5)*30),y=Math.round(width===1?240+random(rng)*180:130+i*(370/(width-1))+(random(rng)-.5)*45);
   const name=pick(combat?names[faction][type]:places[type]);
   const n={id:`route_${depth}_${i}`,type,name,x,y,faction,depth,next:[],story:combat?prose[faction]:type==='camp'?'断裂的魔网仍在此留下织构。你可以停下，将已经同化的记忆重新排列。':type==='rest'?'地脉中尚有游离的魔力。吸收它们，可以修补你正在散逸的轮廓。':type==='shop'?'行商沿各方势力留下的道路流动，以残响结晶交换被封存的记忆。':'撤离的人留下了未能带走的记忆。它们不再属于任何一方。'};row.push(n);nodes.push(n);
  }rows.push(row);
 }
 // Monotone adjacent-layer links: branches and merges, no crossings or dead ends.
 for(let d=0;d<rows.length-1;d++){
  const a=rows[d],b=rows[d+1],link=(i,j)=>{if(!a[i].next.includes(b[j].id))a[i].next.push(b[j].id);};
  if(a.length===1)b.forEach((_,j)=>link(0,j));else if(b.length===1)a.forEach((_,i)=>link(i,0));else{
   let i=0,j=0;link(i,j);while(i<a.length-1||j<b.length-1){if(i===a.length-1)j++;else if(j===b.length-1)i++;else if(random(rng)<.5)i++;else j++;link(i,j);}
  }
 }
 return nodes;
}
