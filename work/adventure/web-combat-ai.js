function installWebCombatAI(Game,presets){
 const p=Game.prototype;
 const baseCounts=p.deckCountsFor;
 p.deckCountsFor=function(owner){
  const counts=presets[this.c.deckTypes[owner]];
  if(!counts)return baseCounts.call(this,owner);
  return {...Object.fromEntries(Object.keys(this.c.cards).map(k=>[k,0])),...counts};
 };
 const shield=(game,u)=>u.shieldTurn===game.turn?(u.shield||0):0;
 const isAI=(game,o)=>o===0?game.c.aiVsAi:game.c.bot;
 const fodder=new Set(['imp','cinderkeeper','sacrifice','rebirth','ashvessel']);
 const finishWindow=game=>Math.min(game.turnEndsAt,game.c.matchSeconds)-game.now;
 const timeOf=(game,key)=>game.c.cards[key].deploy*game.c.deployScale;
 const offbeatUseful=(game,u,owner,lead)=>u?.owner===owner&&u.state==='deploying'&&
  game.remaining(u)>lead+3&&!(u.kind==='spell'&&['hell','reignite','furnace','amulet'].includes(u.key));
 const canShorten=(game,u,owner,lead,budget)=>offbeatUseful(game,u,owner,lead)&&lead+3<=budget;
 const hasToolbox=(game,u)=>game.p[u.owner].deck.some(card=>card.kind==='spell'&&game.c.cards[card.key].spellType==='instant');

 function fractureScore(game,owner,target,lead){
  const time=game.now+lead;
  const assigned=game.events.filter(e=>e.target.id===target.id&&e.at<=time).reduce((total,e)=>{
   const source=game.get(e.source);
   return total+(source?game.attackDamage(source,target):0);
  },0)+4*game.effects.filter(e=>e.code==='fracture1'&&e.owner===owner&&e.data.targetId===target.id&&e.at<=time).length;
  const hp=target.hp+shield(game,target)-assigned;
  const pending=target.state==='deploying',left=game.remaining(target);
  if(hp<=0||pending&&left>finishWindow(game)&&lead<finishWindow(game))return 0;
  return 7+target.atk+(hp<=4?11:0)+(pending&&left<=lead+2?4:0);
 }

 function coverScore(game,host,key){
  const o=host.owner,own=game.p[o],enemy=game.p[1-o],active=game.active===o;
  const budget=finishWindow(game),response=game.c.responseWindow,lead=timeOf(game,key)+response*2;
  const foes=enemy.board.filter(u=>game.isDeployedMonster(u));
  const upcoming=enemy.board.filter(u=>u?.kind==='unit'&&(game.isDeployedMonster(u)||
   u.state==='deploying'&&!active&&game.remaining(u)<=lead+2));
  const spells=[...(own.coveredSpells||[]),...own.board.filter(u=>u?.kind==='spell')];
  if(key==='offbeat'&&active&&budget>lead+3&&game.canUse({owner:o,key},1,'name')&&!spells.some(u=>u.key===key)){
   const options=own.board.filter(u=>canShorten(game,u,o,lead,budget));
   return Math.max(-100,...options.map(u=>(u.key==='breaker'?15:6)+
    (game.remaining(u)>budget?15:0)+Math.min(12,game.remaining(u)-lead-3)));
  }
  if(key==='fracture'){
   const targets=enemy.board.filter(u=>u?.kind==='unit'&&u.hp>0);
   const best=Math.max(0,...targets.map(t=>fractureScore(game,o,t,lead)));
   return best-(spells.some(u=>u.key===key)?3:0);
  }
  if(key==='auroraimpact')return upcoming.length>=2?3+upcoming.length*4+foes.filter(u=>u.hp<=3).length*4-
   (lead>budget?3:0)-(spells.some(u=>u.key===key)?7:0):0;
  if(key==='relief'){
   const partners=own.deck.filter(u=>game.isGarrison(u));
   const options=own.board.filter(u=>game.isDeployedMonster(u)&&game.isGarrison(u)&&u.id!==host.id);
   const score=Math.max(-100,...options.flatMap(out=>partners.map(incoming=>game.aiReliefScore(o,out,incoming,lead))));
   return score>0?8+score:0;
  }
  if(key==='snowlinemandate'&&game.canUse({owner:o,key},1,'name')){
   const pair=game.aiSnowlineMandate(o,lead,true);
   return pair?.score>0?8+pair.score:0;
  }
  if(key==='snowdispatch'){
   const canReturn=own.board.some(u=>game.isDeployedMonster(u)&&u.id!==host.id&&game.canBounce(u)&&
    (u.hp<u.maxHp||['vanguard','medic','bulwark'].includes(u.key)));
   return canReturn&&budget>lead&&game.canUse({owner:o,key},1,'name')?active?11:8:0;
  }
  if(key==='balanceinscription')return own.board.some(u=>game.isDeployedMonster(u))?10:0;
  if(key==='pulse')return foes.some(t=>t.hp<=3)||!foes.length?12:6;
  if(key==='mend')return own.hp<=own.maxHp-3&&own.hand.length<game.c.handLimit?12:0;
  return 0;
 }
 function bestCover(game,host){
  const scores=new Map();
  return game.aiPick(game.abilityTargets(host,2),u=>{
   if(!scores.has(u.key))scores.set(u.key,coverScore(game,host,u.key));
   return scores.get(u.key);
  });
 }
 p.aiAttackScore=function(owner,unit,ref){
  const target=this.get(ref);
  if(!target)return -100;
  const remaining=this.aiView(owner).budget;
  if(remaining+1e-8<this.c.attackWindup)return -100;
  const damage=Math.max(0,this.attackDamage(unit,target)-shield(this,target));
  if(ref.id==='hero')return this.turn>=(target.guardUntilTurn||0)&&damage>0?100+damage:-100;
  const assigned=this.events.filter(e=>e.target.id===target.id).reduce((total,e)=>{
   const attacker=this.get(e.source);
   return total+(attacker?this.attackDamage(attacker,target):0);
  },0);
  const targetLife=target.hp+shield(this,target)-assigned;
  if(targetLife<=0)return -100;
  const lethal=this.attackDamage(unit,target)>=targetLife;
  const counter=Math.max(0,target.atk-shield(this,unit));
  const dies=counter>=unit.hp;
  const hero=this.p[1-owner];
  const burn=this.p[owner].board.some(spell=>spell?.key==='hell'&&spell.state==='deploying'&&
   this.canUse(spell,2,'name')&&this.remaining(spell)>this.c.attackWindup&&
   this.remaining(spell)+this.c.responseWindow<remaining&&this.turn>=(hero.guardUntilTurn||0));
  const wantDeath=burn&&fodder.has(unit.key)&&dies;
  const exposedEngine=unit.key==='breaker'&&dies&&hasToolbox(this,unit);
  return (lethal?20:0)+target.atk*1.1+Math.min(targetLife,damage)*2
   -(dies?lethal?unit.atk*1.5:20:counter*.65)+(wantDeath?23:0)
   +(target.key==='patrol'||target.key==='scribe'?3:0)-(exposedEngine?8:0);
 };
 const basePlan=p.aiPlan;
 p.aiPlan=function(owner,key){
  const plan=basePlan.call(this,owner,key);
  const {p:player,ready,budget,field}=this.aiView(owner);
  const d=this.c.cards[key],time=d.deploy*this.c.deployScale,delay=this.c.responseWindow;
  const enemy=this.p[1-owner],enemies=enemy.board.filter(this.isDeployedMonster);
  const scores=value=>({...plan,score:value});
  const inHand=k=>player.hand.some(u=>u.key===k);
  if(time>budget&&key!=='breaker'&&key!=='command')return plan;
  if(key==='hell'){
   if(time+delay>budget||!this.canUse({owner,key},2,'name')||field.some(u=>u.key===key))return scores(-100);
   if(this.turn<(enemy.guardUntilTurn||0))return scores(1);
   const sources=['imp','cinderkeeper','soulkiln'].filter(k=>inHand(k)||field.some(u=>u.key===k));
   return scores(7+sources.length*4+Math.min(3,this.graveCount[owner])*3);
  }
  if(fodder.has(key)&&time+delay<budget&&field.some(u=>u.key==='hell'&&u.state==='deploying'))
   return scores(Math.max(plan.score,15));
  if(key==='reignite'){
   const available=this.exiled.filter(u=>u.owner===owner&&this.isEmberCard(u)).length;
   return scores(available>=4?18:available>=2?11:Math.max(4,plan.score));
  }
  if(key==='command'){
   const canUseRelief=inHand('relief')||inHand('snowdispatch');
   const canReturn=ready.some(u=>this.isGarrison(u))&&canUseRelief;
   const saved=canReturn?5:0;
   return scores(time-saved+delay+5<=budget&&ready.length>=2?12:-100);
  }
  const shortBeatInHand=inHand('offbeat')&&this.canUse({owner,key:'offbeat'},1,'name')&&
   !field.some(u=>u.key==='offbeat')&&budget>this.c.cards.offbeat.deploy*this.c.deployScale+
   this.c.botInterval*2+delay+3;
  if(key==='breaker'){
   const worthwhile=enemies.some(u=>u.atk>=4)||enemy.board.some(u=>u?.state==='ready'&&u.kind==='spell');
   const coveredShorten=ready.some(u=>u.key===key&&this.canAbility(u,2))&&player.deck.some(u=>u.key==='offbeat')&&this.canUse({owner,key:'offbeat'},1,'name')&&
    budget>timeOf(this,'offbeat')+this.c.botInterval+delay*2+3;
   if(!field.some(u=>u.key===key&&u.state==='deploying')&&(coveredShorten||shortBeatInHand&&player.board.filter(u=>!u).length>=2))
    return scores(worthwhile?23:17);
   if(time<=budget){
    const tools=player.deck.some(u=>['fracture','auroraimpact','relief','offbeat'].includes(u.key));
    return scores(Math.max(worthwhile?16:tools?12:8,plan.score));
   }
  }
  if(key==='offbeat'){
   const targets=field.filter(u=>canShorten(this,u,owner,time+delay,budget));
   if(!this.canUse({owner,key},1,'name')||[...field,...(player.coveredSpells||[])].some(u=>u.key===key))return scores(-100);
   if(targets.some(u=>u.key==='breaker'||this.remaining(u)>budget))return scores(19);
   return scores(plan.score);
  }
  if(key==='pulse'){
   const target=[...enemies].sort((a,b)=>a.hp-b.hp||a.id-b.id)[0];
   return scores(target?.hp<=3?16:target?7:enemy.hp<=2?22:6);
  }
  if(key==='mend')return scores(player.hp<=player.maxHp-3&&player.hand.length<this.c.handLimit?13:plan.score);
  if(d.faction==='weave'&&d.kind==='unit'&&!ready.length&&!field.some(u=>u.kind==='unit')&&time<=budget)
   return scores(Math.max(plan.score,13+(d.hp||0)*.2-time*.25));
  return plan;
 };
 const originalUse=p.useAbility;
 p.useAbility=function(owner,id,n,target){
  const unit=this.get({owner,id});
  if(n===2&&unit?.key==='breaker'&&isAI(this,owner)){
   if(!this.canAbility(unit,n))return false;
   const best=bestCover(this,unit);
   if(!best||best.score<=0)return false;
   target=best.x.id;
  }
  return originalUse.call(this,owner,id,n,target);
 };
 const originalReliefScore=p.aiReliefScore;
 p.aiReliefScore=function(owner,out,incoming,lead){
  const score=originalReliefScore.call(this,owner,out,incoming,lead);
  if(out?.key==='snowlinecourier'&&incoming&&this.canUse(out,2,'name')&&
   this.p[owner].board.some(u=>u?.state==='deploying'&&this.c.cards[u.key].faction==='garrison'))return score+5;
  if(score<=0||!out||!incoming)return score;
  return score-(out.key==='breaker'&&hasToolbox(this,out)?10:0);
 };
 p.aiReliefPlan=function(owner){
  const player=this.p[owner];
  const horn=player.hand.find(u=>u.key==='relief');
  if(!horn||!this.canUse(horn,1,'name')||!player.board.includes(null)||
    player.board.some(u=>u?.key==='relief')||this.effects.some(e=>e.owner===owner&&e.code==='relief1'))
   return {score:-100};
  const lead=timeOf(this,'relief')+this.c.responseWindow;
  const outgoing=player.board.filter(u=>this.isGarrison(u)&&(this.isDeployedMonster(u)||u.state==='deploying'&&this.remaining(u)<=lead));
  const incoming=player.deck.filter(u=>this.isGarrison(u));
  const score=Math.max(-100,...outgoing.flatMap(out=>incoming.map(next=>this.aiReliefScore(owner,out,next,lead))));
  return {score:score>0?6+score:-100};
 };
 const originalReigniteOptions=p.reigniteOptions;
 p.reigniteOptions=function(owner,id){
  const options=originalReigniteOptions.call(this,owner,id);
  if(!isAI(this,owner))return options;
  const priority={reignite:15,hell:13,imp:11,cinderkeeper:10,ashvessel:9,ashharvester:8,sacrifice:7,rebirth:7};
  return options.sort((a,b)=>(priority[b.key]||0)-(priority[a.key]||0)||a.id-b.id);
 };
 const baseChoose=p.choose;
 p.choose=function(owner,id,value){
  const c=isAI(this,owner)&&this.choices.find(x=>x.id===id&&x.owner===owner);
  if(c&&['delaynote1','borrowed1','seal1','ceasefire1','fracture1','breaker1','ashvessel1','offbeat1'].includes(c.code)){
   const remaining=this.aiView(owner).budget;
   const score=id=>{
    const t=c.code==='ashvessel1'?this.locate(id)?.u:this.sourceOnField(id);
    if(!t)return 0;
    if(c.code==='ashvessel1')return ({hell:20,reignite:15,soulkiln:10,furnace:9})[t.key]||0;
    if(c.code==='breaker1')return (t.kind==='spell'?t.key==='command'?12:5:t.atk*2+t.hp);
    const pending=t.state==='deploying';
    const attack=this.events.some(e=>e.source.id===t.id);
    if(c.code==='fracture1')return fractureScore(this,owner,t,this.c.responseWindow);
    if(c.code==='offbeat1')return offbeatUseful(this,t,owner,this.c.responseWindow)?
     (t.key==='breaker'?20:0)+(this.remaining(t)>remaining?17:0)+this.remaining(t):
     t.owner!==owner&&pending&&this.remaining(t)<3?3-this.remaining(t):-100;
    if(pending){
     const extra=c.code==='seal1'?5:c.code==='delaynote1'?4:3;
     const left=this.remaining(t);
     return 3+t.atk+(left<=remaining&&left+extra>remaining?12:0);
    }
    return t.atk*2+(attack?12:0)+(t.charges>0?5:0);
   };
   const best=this.aiPick(this.choiceOptions(c),option=>score(option.targetId)+score(option.secondId));
   if(best)value=best.x.value;
  }
  return baseChoose.call(this,owner,id,value);
 };
}
