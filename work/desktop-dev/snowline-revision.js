function installSnowlineRevision(Game, cards, english, inscriptions, deckCounts) {
 const p=Game.prototype;
 const tr=(zh,en)=>english?en:zh;
 const wrap=(name,fn)=>{const original=p[name];p[name]=function(...args){return fn.call(this,original,args);};};
 const zone=(player,name)=>player[name]??=([]);
 const hidden=(game,owner)=>zone(game.p[owner],'coveredSpells');
 const instant=(game,u)=>u?.kind==='spell'&&game.c.cards[u.key].spellType!=='persistent';
 const label=(game,u)=>game.c.cards[u.key].short+' #'+u.id;
 const options=(game,units)=>units.map(u=>({value:u.id,targetId:u.id,label:label(game,u)}));
 const coverOptions=(game,u)=>u&&!hidden(game,u.owner).some(x=>x.coverHost===u.id)?
  game.p[u.owner].deck.filter(x=>instant(game,x)):[];
 const offer=(game,u,code,data={})=>{
  const choice=game.offer(u,code,data);
  choice.data=data;
  if(!game.choiceOptions(choice).length)game.choices=game.choices.filter(x=>x!==choice);
 };
 const texts={
  relief:tr('即时魔法。①倒计时结束，可令一只己方已登场雪线怪物回手，从卡组选择另一只雪线怪物在原位部署，部署−2秒，最低1秒。②己方已登场雪线怪物将被攻击破坏时，可从墓地除外此牌，使其回手。①②同名各回合一次。','Instant spell. ① When deployment ends, you may return a deployed friendly Snowline monster to hand, then deploy a different Snowline monster from your deck in its slot with 2s less deployment time (minimum 1s). ② Banish this from your graveyard to return a deployed friendly Snowline monster to hand instead of letting an attack destroy it. Each effect is once per turn per name.'),
  breaker:tr('①登场时，选择敌方场上一张牌，将其破坏。②此牌已登场且下方没有魔法时，可从卡组盖放一张即时魔法。对方回合也可发动，每回合不限次数。','① On arrival, choose and destroy one enemy field card. ② While deployed, if this card has no covered spell, you may cover an instant spell from your deck. You can use this effect on either turn, with no per-turn limit.'),
  patrol:tr('同名①②③各回合一次。①登场时，可从卡组检索迟滞裁定。②登场后，敌方怪物入场时，可使其剩余部署时间增加5秒。③离开场上时，可使一只正在部署的敌方怪物剩余部署时间增加5秒。','Each effect is once per turn per name. ① On arrival, you may search your deck for Delaying Edict. ② While deployed, when an enemy monster is placed, you may add 5s to its remaining deployment time. ③ When this leaves the field, you may add 5s to a deploying enemy monster’s remaining deployment time.'),
  scribe:tr('同名①②③各回合一次。①登场时，可选择一只已登场的敌方怪物，使其按自身基础部署时间重新部署。②登场后，己方效果增加敌方怪物部署时间时，可回复己方角色2点生命。③登场后，敌方怪物因回合结束被除外时，可回收己方墓地一张树影魔法。','Each effect is once per turn per name. ① On arrival, you may redeploy an enemy deployed monster using its base deployment time. ② While deployed, when a friendly effect increases an enemy monster’s deployment time, you may restore 2 HP to your hero. ③ While deployed, when an enemy monster is banished at turn end, you may recover a Tree Shadow spell from your graveyard.'),
  rewinder:tr('同名①②各回合一次。①登场后，可除外另一张己方场上的树影卡，使一只已登场的敌方怪物以15秒重新部署。同一目标本回合只能受此效果一次。②登场时，若敌方有剩余部署至少6秒的怪物，可回收己方除外区一张树影魔法。','Each effect is once per turn per name. ① While deployed, you may banish another friendly Tree Shadow field card to redeploy a deployed enemy monster for 15s. A monster can be affected by this effect only once per turn. ② On arrival, if an enemy monster has at least 6s of deployment remaining, you may recover a banished Tree Shadow spell.'),
  command:tr('持续魔法，持续15秒。己方场上同名限一张。①己方卡牌每次回手，此卡剩余部署时间减少5秒。②登场后每过5秒，可从卡组选择一只雪线怪物加入手牌。持续时间结束后送墓。','Persistent spell, lasts 15s. One copy on your field. ① Each time a friendly card returns to hand, shorten this card’s remaining deployment by 5s. ② Every 5s after arrival, you may add a Snowline monster from your deck to hand. Goes to the graveyard when its duration ends.')
 };
 for(const [key,text] of Object.entries(texts))cards[key].text=text;
 Object.assign(cards.relief,{deploy:2});
 Object.assign(cards.breaker,{deploy:25,atk:3,hp:6});
 Object.assign(cards.command,{deploy:30,duration:15,unique:true});
 for(const [id,spec] of Object.entries(inscriptions)){
  const index=english?1:0;
  cards[id]={name:spec.names[index],short:spec.names[index],kind:'spell',faction:'neutral',deploy:5,text:spec.texts[index]};
  deckCounts[id]=0;
 }
 const aurora='auroraimpact';
 const auroraName=tr('极光冲击','Aurora Impact');
 cards[aurora]={
  name:auroraName,short:auroraName,kind:'spell',faction:'neutral',deploy:15,
  text:tr('①倒计时结束时发动，对所有敌方怪物造成3点伤害。','① When deployment ends, deal 3 damage to all enemy monsters.')
 };
 deckCounts[aurora]=0;
 for(const card of Object.values(cards))if(card.kind==='spell')card.spellType=card.duration?'persistent':'instant';
 const isInscription=key=>Object.hasOwn(inscriptions,key);
 const readyMonster=u=>u?.kind==='unit'&&u.state==='ready'&&u.hp>0;
 const courier='snowlinecourier',mandate='snowlinemandate';
 const comboChoices=new Set([courier+'1',courier+'2',mandate+'1']);
 const addSnowline=(key,name,deploy,text,stats)=> {
  cards[key]={name,short:name,deploy,faction:'garrison',text,...stats};
  deckCounts[key]=0;
 };
 addSnowline(courier,tr('折返传令兵','Relay Courier'),4,tr(
  '①登场时，可将己方墓地一张基础部署时间不超过3秒的雪线即时魔法洗回卡组。②从己方场上回手时，可使一张己方部署中的雪线卡剩余部署时间减少2秒。①②同名各回合一次。',
  '① On arrival, you may shuffle a Snowline instant spell with a base deployment of 3s or less from your graveyard into your deck. ② When returned from your field to hand, you may shorten a deploying friendly Snowline card by 2s. Each effect is once per turn per name.'
 ),{kind:'unit',atk:1,hp:3});
 addSnowline(mandate,tr('接阵密令','Relief Orders'),3,tr(
  '即时魔法。①倒计时结束时，可将一只己方已登场的雪线怪物回手，再从手牌选择一只不同名的雪线怪物，在原格开始部署。若此牌是从魔剑士下方结算的，新怪物部署时间减少2秒，最低1秒。①同名每回合一次。',
  'Instant spell. ① When deployment ends, you may return a deployed friendly Snowline monster to hand and deploy a different-name Snowline monster from hand in the same slot. If this spell resolves from under a Spellblade Breaker, reduce the new deployment by 2s, to a minimum of 1s. Once per turn per name.'
 ),{kind:'spell',spellType:'instant'});
 const snowlineCard=(game,u)=>u&&game.c.cards[u.key].faction==='garrison';
 const recyclable=(game,u)=>snowlineCard(game,u)&&instant(game,u)&&game.c.cards[u.key].deploy<=3;
 const swaps=(game,owner)=>{
  const player=game.p[owner];
  const incoming=player.hand.filter(u=>game.isGarrison(u)&&u.noDeployTurn!==game.turn);
  return game.readyGarrison(owner).filter(u=>readyMonster(u)&&game.canBounce(u))
   .flatMap(out=>incoming.filter(next=>next.key!==out.key).map(next=>({
    value:out.id*1000000+next.id,targetId:out.id,handId:next.id,
    label:label(game,out)+tr('回手 → 部署 ',' to hand → deploy ')+label(game,next)
   })));
 };
 p.aiSnowlineMandate=function(owner,lead,covered){
  const player=this.p[owner],budget=Math.min(this.turnEndsAt,this.c.matchSeconds)-this.now;
  return this.aiPick(swaps(this,owner),pair=>{
   const outgoing=this.sourceOnField(pair.targetId),incoming=player.hand.find(u=>u.id===pair.handId);
   const delay=Math.max(1,this.c.cards[incoming.key].deploy*this.c.deployScale-(covered?2:0));
   if(delay+lead>budget||outgoing.key==='breaker')return -100;
   const recover=incoming.key===courier&&this.canUse(incoming,1,'name')&&player.grave.some(u=>recyclable(this,u));
   const haste=outgoing.key===courier&&this.canUse(outgoing,2,'name')&&this.pendingGarrison(owner).length>0;
   return this.aiReliefScore(owner,outgoing,incoming,lead)+(recover?12:0)+(haste?5:0);
  });
 };
 p.attackInterval=function(u){return Math.max(.25,this.c.attackCooldown-(u.attackIntervalReduction||0));};
 wrap('detach',function(base,[u]){
  const onBoard=u&&this.locate(u.id)?.zone==='board';
  const out=base.call(this,u);
  if(onBoard)delete u.attackIntervalReduction;
  return out;
 });
 for(const method of ['sendGrave','banish','bounce']){
  wrap(method,function(base,args){
   const [u]=args;
   const wasOnBoard=(u?.key==='patrol'||u?.key===courier)&&this.locate(u.id)?.zone==='board';
   const patrolLeaving=u?.key==='patrol'&&wasOnBoard;
   const out=base.apply(this,args);
   if(patrolLeaving&&this.locate(u.id)?.zone!=='board')this.controlOffer(this.controlSource(u.id),'patrol3');
   if(method==='bounce'&&u?.key===courier&&wasOnBoard&&this.locate(u.id)?.zone==='hand')offer(this,u,courier+'2');
   return out;
  });
 }

 wrap('locate',function(base,[id]){
  const normal=base.call(this,id);
  if(normal)return normal;
  for(const player of this.p)for(const name of ['coveredSpells','resolvingSpells']){
   const u=player[name]?.find(x=>x.id===id);
   if(u)return{u,zone:name,p:player};
  }
  return null;
 });
 wrap('sourceOnField',function(base,[id]){
  return base.call(this,id)||this.p.flatMap(player=>player.resolvingSpells||[]).find(u=>u.id===id);
 });
 p.snowlineTimedCards=function(){
  return this.p.flatMap(player=>[
   ...(player.coveredSpells||[]),
   ...player.board.filter(u=>u?.state==='ready'&&u.durationEndsAt!==undefined)
    .map(u=>({...u,readyAt:Math.min(u.nextPulse??Infinity,u.durationEndsAt),state:'deploying',durationTick:true}))
  ]);
 };
 p.coveredBy=function(u){return this.p[u.owner].coveredSpells?.find(x=>x.coverHost===u.id);};

 const enemyCards=(game,owner)=>game.p[1-owner].board.filter(u=>u&&(u.kind!=='unit'||readyMonster(u)));
 wrap('resolve',function(base,[u]){
  if(u.durationTick){
   const live=this.get({owner:u.owner,id:u.id});
   if(!live)return;
   if(live.nextPulse!==undefined&&live.nextPulse<=this.now+1e-8){
    live.nextPulse+=5;
    offer(this,live,'command2',{pulse:true});
   }
   if(live.durationEndsAt<=this.now+1e-8)this.sendGrave(live);
   return;
  }
  if(this.locate(u.id)?.zone==='coveredSpells'){
   this.detach(u);
   zone(this.p[u.owner],'resolvingSpells').push(u);
   if(this.c.cards[u.key].target||u.key==='recall'){
    u.state='resolving';
    offer(this,u,'coveredTarget');
    if(!this.choices.some(c=>c.sourceId===u.id))this.sendGrave(u);
    return;
   }
  }
  if(u.key===mandate){
   u.state='resolving';
   offer(this,u,mandate+'1',{covered:this.locate(u.id)?.zone==='resolvingSpells'});
   if(!this.choices.some(c=>c.sourceId===u.id))this.sendGrave(u);
   return;
  }
  if(isInscription(u.key)){
   u.state='resolving';
   offer(this,u,'inscription1');
   if(!this.choices.some(c=>c.sourceId===u.id))this.sendGrave(u);
   return;
  }
  if(u.key===aurora){
   u.state='resolving';
   this.activate(u,'auroraimpact1');
   return;
  }
  if(u.kind==='spell'&&this.c.cards[u.key].duration){
   u.state='ready';
   u.durationEndsAt=this.now+this.c.cards[u.key].duration;
   if(u.key==='command')u.nextPulse=this.now+5;
   return;
  }
  const out=base.call(this,u);
  if(u.key==='breaker'&&u.state==='ready')offer(this,u,'breaker1',{required:true});
  if(u.key===courier&&readyMonster(u))offer(this,u,courier+'1');
  return out;
 });
 wrap('choiceOptions',function(base,[c]){
  if(comboChoices.has(c.code)){
   const loc=this.locate(c.sourceId),source=loc?.u,player=this.p[c.owner];
   if(!source||c.turn!==this.turn||c.until<this.now||!this.canUse(source,+c.code.slice(-1),'name'))return[];
   if(c.code===courier+'1')return loc.zone==='board'&&readyMonster(source)?options(this,player.grave.filter(u=>recyclable(this,u))):[];
   if(c.code===courier+'2')return loc.zone==='hand'?options(this,player.board.filter(u=>snowlineCard(this,u)&&u.state==='deploying')):[];
   return source.state==='resolving'?swaps(this,c.owner):[];
  }
  if(!['breaker1','breaker3','relief1','command2','coveredTarget','inscription1'].includes(c.code))return base.call(this,c);
  const player=this.p[c.owner],loc=this.locate(c.sourceId),u=loc?.u;
  if(!u||c.turn!==this.turn||c.until<this.now)return[];
  if(c.code==='inscription1')return u.state==='resolving'?options(this,this.field().filter(readyMonster)):[];
  if(c.code==='breaker1')return loc.zone==='board'&&u.state==='ready'?options(this,enemyCards(this,c.owner)):[];
  if(c.code==='breaker3')return[];
  if(c.code==='command2')return c.data?.pulse?options(this,player.deck.filter(x=>this.isGarrison(x))):[];
  if(c.code==='coveredTarget'){
   if(loc.zone!=='resolvingSpells')return[];
   if(u.key==='recall')return this.recallOptions(c.owner).filter(x=>this.validRecall(u,x))
    .map(x=>({...x,value:x.id,targetId:x.id,label:label(this,x)+' · '+tr('支付铭文','Pay inscription')}));
   return this.targets(c.owner,u.key).map(ref=>({value:ref.id,targetId:ref.id,ref,label:label(this,this.get(ref))}));
  }
  if(u.state!=='resolving'||!this.canUse(u,1,'name'))return[];
  return this.readyGarrison(c.owner).filter(x=>this.canBounce(x)).flatMap(x=>player.deck.filter(h=>this.isGarrison(h)).map(h=>({
   value:x.id*1000000+h.id,targetId:x.id,handId:h.id,label:label(this,x)+tr('回手 → 卡组部署 ',' to hand → deploy from deck ')+label(this,h)
  })));
 });
 wrap('choose',function(base,[owner,id,value]){
  const c=this.choices.find(c=>c.id===id&&c.owner===owner);
  if(c&&comboChoices.has(c.code)){
   if(!this.running||this.ended)return false;
   const pick=this.choiceOptions(c).find(x=>x.value===value);
   if(!pick)return false;
   const source=this.locate(c.sourceId).u;
   this.choices=this.choices.filter(choice=>choice!==c);
   this.spend(source,+c.code.slice(-1),'name');
   this.activate(source,c.code,{...c.data,targetId:pick.targetId,handId:pick.handId});
   this.drain();
   return true;
  }
  if(!c||!['breaker1','command2','coveredTarget','inscription1'].includes(c.code))return base.call(this,owner,id,value);
  if(!this.running||this.ended)return false;
  const option=this.choiceOptions(c).find(x=>x.value===value),u=this.locate(c.sourceId)?.u;
  if(!u||!option)return false;
  this.choices=this.choices.filter(x=>x!==c);
  if(c.code!=='coveredTarget')this.activate(u,c.code,{targetId:value});
  else if(u.key==='recall'){
   this.spend(u,1,'name');
   if(option.zone==='exiled')this.recallExileUsed[owner]=true;
   for(const cost of option.costIds)this.sendGrave(this.locate(cost)?.u);
   this.activate(u,'recall',{target:{zone:option.zone,id:option.id}});
  }else this.activate(u,u.key,{target:option.ref});
  this.drain();
  return true;
 });
 wrap('canAbility',function(base,[u,n]){
  if(u?.kind==='unit'&&!readyMonster(u))return false;
  if(u?.key==='command')return false;
  if(u?.key!=='breaker')return base.call(this,u,n);
  return n===2&&this.locate(u.id)?.zone==='board'&&
   !this.effects.some(e=>e.sourceId===u.id&&e.code==='breaker2')&&coverOptions(this,u).length>0;
 });
 wrap('abilityTargets',function(base,[u,n]){
  return u?.key==='breaker'?(n===2&&readyMonster(u)?coverOptions(this,u):[]):u?.key==='command'?[]:base.call(this,u,n);
 });
 wrap('useAbility',function(base,[owner,id,n,target]){
  const u=this.get({owner,id});
  if(u?.key!=='breaker')return base.call(this,owner,id,n,target);
  if(!this.running||this.ended||!this.canAbility(u,n)||!coverOptions(this,u).some(x=>x.id===target))return false;
  this.activate(u,'breaker2',{targetId:target});
  this.drain();
  return true;
 });
 wrap('resolveEffect',function(base,[e]){
  const player=this.p[e.owner],source=this.locate(e.sourceId)?.u;
  switch(e.code){
   case courier+'1': {
    const spell=player.grave.find(u=>u.id===e.data.targetId);
    if(!recyclable(this,spell))return;
    this.detach(spell);
    spell.state='deck';
    player.deck.push(spell);
    for(let i=player.deck.length-1;i>0;i--){
     const j=Math.floor(this.random()*(i+1));
     [player.deck[i],player.deck[j]]=[player.deck[j],player.deck[i]];
    }
    this.log(cards[spell.key].short+tr('洗回卡组。',' shuffled into the deck.'));
    return;
   }
   case courier+'2': {
    const target=player.board.find(u=>u?.id===e.data.targetId);
    if(snowlineCard(this,target)&&target.state==='deploying')target.readyAt=Math.max(this.now,target.readyAt-2);
    return;
   }
   case mandate+'1': {
    const slot=player.board.findIndex(u=>u?.id===e.data.targetId),out=player.board[slot];
    const next=player.hand.find(u=>u.id===e.data.handId);
    if(readyMonster(out)&&this.isGarrison(out)&&this.isGarrison(next)&&next.key!==out.key&&
       next.noDeployTurn!==this.turn&&this.bounce(out)){
     this.deployBeat(e.owner,next.id,slot,e.data.covered?2:0);
    }
    if(source?.state==='resolving')this.sendGrave(source);
    return;
   }
   case 'auroraimpact1':
    for(const target of enemyCards(this,e.owner))if(target.kind==='unit')this.damage(target,3);
    if(source?.state==='resolving')this.sendGrave(source);
    return;
   case 'inscription1': {
    const target=this.field().find(u=>u.id===e.data.targetId);
    const spec=inscriptions[e.key];
    if(spec&&readyMonster(target)){
     target.atk+=spec.atk||0;
     target.hp+=spec.hp||0;
     target.maxHp+=spec.hp||0;
     if(spec.haste){
      const before=this.attackInterval(target);
      target.attackIntervalReduction=Math.min(this.c.attackCooldown-.25,(target.attackIntervalReduction||0)+spec.haste);
      const saved=before-this.attackInterval(target);
      if(Number.isFinite(target.rechargeAt)&&target.rechargeAt>this.now)target.rechargeAt=Math.max(this.now,target.rechargeAt-saved);
     }
    }
    if(source?.state==='resolving')this.sendGrave(source);
    return;
   }
   case 'breaker1': {
    const target=enemyCards(this,e.owner).find(u=>u.id===e.data.targetId);
    if(target)this.sendGrave(target);
    return;
   }
   case 'breaker2': {
    const spell=source&&this.locate(source.id)?.zone==='board'&&coverOptions(this,source).find(x=>x.id===e.data.targetId);
    if(spell){
     this.detach(spell);
     Object.assign(spell,{state:'deploying',coverHost:source.id,readyAt:this.now+this.c.cards[spell.key].deploy*this.c.deployScale});
     hidden(this,e.owner).push(spell);
     this.log(tr('盖放即时魔法。','An instant spell was covered.'));
    }
    return;
   }
   case 'command2': {
    const monster=player.deck.find(u=>u.id===e.data.targetId&&this.isGarrison(u));
    if(monster)this.search(e.owner,monster.key,cards.command.short,monster.id);
    return;
   }
   case 'relief1': {
    const slot=player.board.findIndex(x=>x?.id===e.data.targetId);
    const target=player.board[slot],next=player.deck.find(u=>u.id===e.data.handId&&this.isGarrison(u));
    if(target?.state==='ready'&&this.isGarrison(target)&&next&&this.bounce(target)){
     this.detach(next);
     player.hand.push(next);
     if(!this.deployBeat(e.owner,next.id,slot,2)){
      this.detach(next);
      player.deck.push(next);
     }
    }
    if(source?.state==='resolving')this.sendGrave(source);
    return;
   }
   default:return base.call(this,e);
  }
 });
 wrap('onCardReturned',function(base,[u]){
  for(const center of this.p[u.owner].board)if(center?.key==='command'&&center.state==='deploying'){
   center.readyAt=Math.max(this.now,center.readyAt-5);
  }
  return base.call(this,u);
 });
 wrap('clean',function(base,args){
  const out=base.apply(this,args);
  for(const u of this.p.flatMap(player=>[...(player.resolvingSpells||[]),
   ...player.board.filter(unit=>unit?.key===mandate&&unit.state==='resolving')])){
   if(!this.choices.some(c=>c.sourceId===u.id)&&!this.effects.some(e=>e.sourceId===u.id))this.sendGrave(u);
  }
  return out;
 });
 wrap('aiReliefChoice',function(_base,[c]){
  const player=this.p[c.owner];
  return this.aiPick(this.choiceOptions(c),x=>this.aiReliefScore(c.owner,this.sourceOnField(x.targetId),
   player.deck.find(u=>u.id===x.handId),this.c.responseWindow))?.x||null;
 });
 wrap('aiPlan',function(base,[owner,key]){
  const remaining=this.turnEndsAt-this.now,deploy=this.c.cards[key]?.deploy*this.c.deployScale;
  if(key===courier)return{score:remaining>=deploy?(this.p[owner].grave.some(u=>recyclable(this,u))?12:7):-100};
  if(key===mandate){
   const pick=this.aiSnowlineMandate(owner,deploy+this.c.responseWindow,false);
   return{score:pick?.score>0&&this.canUse({owner,key},1,'name')?pick.score+5:-100};
  }
  if(isInscription(key))return{score:remaining>=deploy+this.c.responseWindow&&this.p[owner].board.some(readyMonster)?9:-100};
  if(key===aurora){
   const targets=enemyCards(this,owner).filter(u=>u.kind==='unit'&&u.state==='ready');
   return{score:remaining>=deploy&&targets.length?6+targets.length*3+targets.filter(u=>u.hp<=3).length*3:-100};
  }
  if(key==='breaker'){
   const enemy=enemyCards(this,owner).length;
   const canFinish=remaining>=deploy;
   if(canFinish)return{score:enemy?15:9};
   return{score:-100};
  }
  if(key==='command'&&remaining<deploy&&this.readyGarrison(owner).length<2)return{score:-100};
  return base.call(this,owner,key);
 });
 wrap('bot',function(base,[owner]){
  if(owner===1?this.c.bot:this.c.aiVsAi){
   for(const c of [...this.choices])if(c.owner===owner&&comboChoices.has(c.code)){
    const pick=c.code===mandate+'1'?this.aiSnowlineMandate(owner,this.c.responseWindow,c.data.covered)
     :this.aiPick(this.choiceOptions(c),option=>{
      const target=this.locate(option.targetId)?.u;
      return c.code===courier+'1'?(target?.key==='relief'?10:5)
       :(target?.key==='command'?12:5)+(target?this.remaining(target):0);
     });
    if(pick?.score>0)this.choose(owner,c.id,pick.x.value);else this.skip(owner,c.id);
   }
   for(const c of [...this.choices])if(c.owner===owner&&c.code==='breaker1'){
    const best=this.aiPick(this.choiceOptions(c),x=>{
     const u=this.sourceOnField(x.targetId);
     return u.kind==='unit'?u.atk+u.hp+(u.state==='ready'?5:0):2;
    });
    if(best)this.choose(owner,c.id,best.x.value);
   }
   for(const c of [...this.choices])if(c.owner===owner&&c.code==='inscription1'){
    const best=this.aiPick(this.choiceOptions(c).filter(x=>this.get({owner,id:x.targetId})),x=>{
     const u=this.get({owner,id:x.targetId});
     return u.atk+u.hp+(u.charges>0?2:0);
    });
    if(best)this.choose(owner,c.id,best.x.value);else this.skip(owner,c.id);
   }
   for(const c of [...this.choices])if(c.owner===owner&&c.code==='coveredTarget'){
    const option=this.choiceOptions(c)[0];
    if(option)this.choose(owner,c.id,option.value);
   }
  }
  return base.call(this,owner);
 });
}
