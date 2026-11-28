function installFixedPackRewards(C, packs) {
 const tiers = {早期:0,中期:1,后期:2};
 const home = {time:'ember',beat:'snowline',spellcontrol:'shadow'};
 const enemyFamilies = {...home,warband:'arms',arms:'arms',orbit:'orbit',tide:'tide',weave:'weave-neutral',neutral:'weave-neutral'};
 // Families that open from chapter two (and in endless runs); chapter one never offers them.
 const laterFamilies = new Set(['arms','orbit','tide']);
 const rankFor = (run,node) => {
  if (node.type === 'boss') return 2;
  if (run.mode === 'endless') return node.wave >= 5 ? 2 : node.wave >= 3 ? 1 : 0;
  const depth = node.depth ?? (run.chapter === 2 ? Number(node.id.match(/N(\d+)$/)?.[1] || 0) : 0);
  return depth >= 6 ? 2 : depth >= 3 || node.type === 'elite' ? 1 : 0;
 };
 function eligiblePacks(run,node,rank){
  return packs.filter(pack=>tiers[pack.tier]<=rank&&
   (run.chapter===2||run.mode==='endless'||!laterFamilies.has(pack.family))&&
   (run.deck.length+6>=C.settings(run).deckMax||!pack.requiresFullDeck));
 }
 C.fixedReplacement=(run,index)=>{
  const current=run.packs?.[index],node=C.node(run.current,run);
  if(!current?.id||!node)return [];
  const excluded=new Set(run.packs.map(pack=>pack.id));
  return eligiblePacks(run,node,rankFor(run,node)).filter(pack=>!excluded.has(pack.id)&&
   (!current.enemyReward||pack.family===enemyFamilies[node.faction]));
 };
 C.fixedRewards = (run, random,{reserved=[],exclude=[]}={}) => {
  const node = C.node(run.current,run);
  const settings = C.settings(run);
  const rank = rankFor(run,node);
  const battle = ['battle','elite','boss'].includes(node.type);
  const eligible=eligiblePacks(run,node,rank);
  const available=eligible.filter(pack=>!exclude.includes(pack.id)&&!reserved.some(r=>r.id===pack.id));
  const picks = [...reserved];
  const take = (predicate, enemyReward=false) => {
   const matching = available.filter(predicate);
   if (!matching.length) return;
   const pack = matching[Math.floor(random(run)*matching.length)];
   available.splice(available.indexOf(pack),1);
   picks.push({id:pack.id,name:pack.name,cards:[...pack.cards],...(enemyReward?{enemyReward:true}:{})});
  };
  const family=(battle?enemyFamilies:home)[node.faction];
  if(family&&!reserved.length)take(pack=>pack.family===family,battle);
  if (picks.length<settings.packChoices) take(pack=>pack.family==='weave-neutral');
  if (picks.length<settings.packChoices) take(pack=>tiers[pack.tier]===rank);
  while (picks.length<settings.packChoices && available.length) take(()=>true);
  if(picks.length<settings.packChoices&&exclude.length){
   available.push(...eligible.filter(pack=>exclude.includes(pack.id)&&!picks.some(p=>p.id===pack.id)));
   while(picks.length<settings.packChoices&&available.length)take(()=>true);
  }
  return picks;
 };
}

function refreshLegacyPackReward(C,run,random) {
 const oldNames = ['同化 · 当地记忆','交织 · 异质回声','自我 · 魔网复苏'];
 if (run.phase==='reward' && C.node(run.current,run) && run.packs?.length &&
     run.packs.every(pack=>!pack.id && oldNames.includes(pack.name))) {
  run.packs=C.fixedRewards(run,random);
 }
 return run;
}
