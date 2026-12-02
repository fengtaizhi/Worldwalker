function layoutCampaignPaths(nodes,seed,random,{prefix='',campNames,campStory}={}) {
 const rows=Array.from({length:30},(_,depth)=>nodes.filter(node=>node.depth===depth));
 const geography={rng:(seed^0xa419c840)>>>0};
 const roll=()=>random(geography);
 const joins=rows.flatMap((row,depth)=>row.length===1?[depth]:[]);
 const yFor=(lane,depth)=>750+52*Math.sin(depth*.29+(seed%37))+
  (lane-1)*Math.min(224,84+Math.min(...joins.map(join=>Math.abs(depth-join)))*42);
 for(let depth=0;depth<rows.length;depth++){
  const row=rows[depth];
  row.forEach((node,index)=>{
   const lane=row.length===1?1:index;
   node.x=Math.round(105+depth*196+(lane-1)*18+(roll()-.5)*34);
   node.y=Math.round(yFor(lane,depth)+(roll()-.5)*48);
   node.next=[];
  });
 }
 for(let depth=0;depth<rows.length-1;depth++){
  const row=rows[depth],next=rows[depth+1];
  row.forEach((node,lane)=>{
   node.next=(row.length===1||next.length===1?next:[next[lane]]).map(n=>n.id);
  });
 }
 const camps=campNames||['失联织点','折光织室','残网结点'];
 for(const [first,last] of [[5,8],[10,13],[15,18],[20,23],[24,27]]){
  const candidates=rows.slice(first,last+1).filter(row=>row.length>1).flat()
   .filter(node=>['rest','chest','shop'].includes(node.type));
  if(!candidates.length)continue;
  const camp=candidates[Math.floor(roll()*candidates.length)];
  Object.assign(camp,{type:'camp',name:camps[Math.floor(roll()*camps.length)],
   story:campStory||'断裂的魔网仍在此留下织构。你可以停下，将已经同化的记忆重新排列。'});
 }
 const firstLane=Math.floor(roll()*2);
 let extraEvents=Math.floor(roll()*5);
 const slots=[];
 for(const [band,[lo,hi]] of [[2,6],[8,12],[14,18],[20,25]].entries()){
  const exits=Array.from({length:hi-lo+1},(_,index)=>lo+index)
   .filter(depth=>rows[depth].length===3&&rows[depth+1].length===3);
  const announceExtra=extraEvents>0&&Math.floor(roll()*(4-band))<extraEvents;
  if(announceExtra)extraEvents--;
  const lane=(firstLane+band)%2;
  slots.push([exits.splice(Math.floor(roll()*exits.length),1)[0],lane]);
  if(announceExtra)slots.push([exits[Math.floor(roll()*exits.length)],1-lane]);
 }
 for(const [depth,lane] of slots){
    const route={id:`${prefix}trail_${depth}_${lane}`,type:'trail',name:lane===0?'山脊小径':'谷间岔道',
     story:'小径沿地势拐弯，继续前行可回到原路，也可转入相邻道路。',
     x:Math.round(105+(depth+1)*196+(roll()-.5)*38),
     y:Math.round((yFor(lane,depth+1)+yFor(lane+1,depth+1))/2+(roll()-.5)*24),
     depth:depth+1,chapter:rows[depth][lane].chapter,faction:rows[depth][lane].faction,
     next:(rows[depth+2].length===1?rows[depth+2]:rows[depth+2].slice(lane,lane+2)).map(n=>n.id)};
    nodes.push(route);
    for(const node of rows[depth].slice(lane,lane+2))node.next.push(route.id);
 }
 return nodes;
}

function connectCampaignCamps(run) {
 if(run.mode==='endless'||['won','lost'].includes(run.phase))return run;
 const chapter=run.chapter||1;
 const nodes=run.nodes.filter(node=>(node.chapter||1)===chapter);
 const boss=nodes.find(node=>node.type==='boss');
 if(!boss||boss.depth<27)return run;
 const visited=new Set(run.visited);
 const canExtend=node=>!visited.has(node.id)||(node.id===run.current&&run.phase==='map');
 const addRoute=(node,id)=>{
  node.next.push(id);
  if(node.id===run.current&&run.phase==='map'&&!run.frontier.includes(id))run.frontier.push(id);
 };
 for(const camp of nodes.filter(node=>node.type==='camp'&&node.depth<boss.depth)){
  for(const node of nodes.filter(node=>canExtend(node)&&node.next.length===1&&node.next[0]===camp.id)){
   const bypass=nodes.filter(next=>next.depth===camp.depth&&next.type!=='camp'&&next.type!=='trail'&&next.x>node.x)
    .sort((a,b)=>Math.abs(a.y-node.y)-Math.abs(b.y-node.y))[0];
   if(bypass)addRoute(node,bypass.id);
  }
  let leadsToCamp=new Set([camp.id]);
  for(let depth=camp.depth-1;depth>=camp.depth-4;depth--){
   const destinations=nodes.filter(next=>next.depth===depth+1&&leadsToCamp.has(next.id));
   const connected=new Set();
   for(const node of nodes.filter(node=>node.depth===depth)){
    if(node.next.some(id=>leadsToCamp.has(id))){
     connected.add(node.id);
     continue;
    }
    if(!canExtend(node))continue;
    const crossing=destinations.filter(next=>next.x>node.x&&Math.abs(next.y-node.y)<next.x-node.x+95)
     .sort((a,b)=>Math.abs(a.y-node.y)-Math.abs(b.y-node.y))[0];
    if(!crossing)continue;
    addRoute(node,crossing.id);
    connected.add(node.id);
   }
   leadsToCamp=connected;
  }
 }
 return run;
}

function installCampaignPreparation(C) {
 C.layoutCampaignPaths=(nodes,seed,options)=>layoutCampaignPaths(nodes,seed,C.random,options);
 C.connectCampaignCamps=connectCampaignCamps;
 C.nextCamp = (run,starts) => {
  const queue=starts.map(id=>({id,steps:1}));
  const seen=new Set(starts);
  for(let i=0;i<queue.length;i++){
   const {id,steps}=queue[i],node=C.node(id,run);
   if(!node)continue;
   if(node.type==='camp')return {node,steps};
   if(node.type==='boss')continue;
   for(const next of node.next){
    if(seen.has(next))continue;
    seen.add(next);queue.push({id:next,steps:steps+1});
   }
  }
  return null;
 };
 C.fragments=run=>Number.isSafeInteger(run.reassemblyFragments)&&run.reassemblyFragments>=0?run.reassemblyFragments:0;
 C.prepareCampaignRoutes=run=>{
  if(run.mode==='endless'||run.chapter===2||!run.nodes?.some(n=>n.depth===29)||run.crossRoutesVersion===3||
     ['won','lost'].includes(run.phase))return run;
  const nextMap=C.layoutCampaignPaths(C.generateMap(run.seed),run.seed);
  const fresh=new Map(nextMap.map(node=>[node.id,node]));
  const visited=new Set(run.visited);
  const active=run.nodes.find(node=>node.id===run.current);
  for(const old of run.nodes){
   if(!visited.has(old.id)&&old.id!==run.current&&!run.frontier.includes(old.id))continue;
   const node=fresh.get(old.id);
   const safeNext=old.next.filter(id=>fresh.has(id)||visited.has(id)||id===run.current);
   if(!node){fresh.set(old.id,{...old,next:safeNext});continue;}
   const pendingChoice=old.id===run.current&&['map','relic'].includes(run.phase);
   const forward=visited.has(old.id)&&!pendingChoice?safeNext.filter(id=>visited.has(id)||id===run.current):node.next;
   const {x,y}=node;
   Object.assign(node,old,{x,y,next:forward});
   if(!visited.has(old.id)&&old.id!==run.current&&old.bossPrep)Object.assign(node,
    {type:'camp',name:'残网结点',bossPrep:false});
  }
  if(active&&['map','relic'].includes(run.phase)){
   const current=fresh.get(active.id);
   const choices=[...current.next];
   if(choices.length&&choices.every(id=>fresh.get(id)?.type==='camp')&&active.depth>=27)
    choices.push(nextMap.find(node=>node.type==='boss').id);
   current.next=run.frontier=[...new Set(choices)];
  }
  run.nodes=[...fresh.values()];
  run.crossRoutesVersion=3;
  return run;
 };
 const create=C.create;
 C.create=(...args)=>C.connectCampaignCamps(C.prepareCampaignRoutes(create(...args)));
 const enter=C.enter;
 C.enter=(run,id)=>{
  enter(run,id);
  if(run.phase==='trail')C.complete(run);
 };
 C.skipCamp=run=>{
  if(run.mode==='endless'||run.phase!=='camp'||C.node(run.current,run)?.type!=='camp')throw Error('只有在战役编组点才能领取重组碎片。');
  C.complete(run);
  run.reassemblyFragments=C.fragments(run)+1;
 };
 C.editByFragments=(run,deck,collection)=>{
  if(run.mode==='endless'||run.phase!=='map'||C.fragments(run)<2)throw Error('只能在战役地图上消耗 2 个碎片编组。');
  const before=[...run.deck].sort();
  if(deck.length===before.length&&[...deck].sort().every((key,i)=>key===before[i]))return false;
  C.editInventory(run,deck,collection);
  run.reassemblyFragments=C.fragments(run)-2;
  return true;
 };
 C.burnRebuildCost=run=>Math.ceil(run.collection.length/2);
 // 2026-12-02 (owner): no longer once per chapter. Each use burns half the collection, so the 16-card threshold is
 // the natural cooldown. burnRebuildChapters is still written (old saves, statistics) but no longer blocks a rebuild.
 C.canBurnRebuild=run=>run.mode!=='endless'&&run.phase==='map'&&run.collection.length>=16;
 C.reserveAfterBurn=(run,cost,cards)=>{
  if(!C.canBurnRebuild(run)||cost!==C.burnRebuildCost(run)||cards.length!==cost)
   throw Error('烧牌数量或本章使用资格已变更。 / Burn cost or chapter eligibility changed.');
  const collection=[...run.collection];
  for(const card of cards){
   const index=collection.indexOf(card);
   if(index<0)throw Error('只能烧掉本局收藏中持有的牌。 / Only cards in your collection can be burned.');
   collection.splice(index,1);
  }
  return collection;
 };
 C.editByBurn=(run,deck,collection,cost,cards)=>{
  const afterBurn=C.reserveAfterBurn(run,cost,cards);
  if(JSON.stringify([...run.deck].sort())===JSON.stringify([...deck].sort()))
   throw Error('卡组尚未改动。 / The deck has not changed.');
  const draft={...run,collection:afterBurn};
  C.editInventory(draft,deck,collection);
  run.deck=draft.deck;
  run.collection=draft.collection;
  run.burnRebuildChapters=[...(run.burnRebuildChapters||[]),run.chapter||1];
 };
}
