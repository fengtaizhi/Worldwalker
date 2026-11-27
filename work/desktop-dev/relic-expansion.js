(function(root){
'use strict';

const EPS=1e-8;
const ACTIVE=['deadlinePendulum','twinDial','gapWhistle','lastBell','lockBox'];
const BATTLE_NODES=['battle','elite','boss'];
const has=(g,key)=>g.relics?.includes(key);
const turn=g=>g.relicTurn?.number===g.turn?g.relicTurn:(g.relicTurn={number:g.turn});
const runChapter=r=>r.chapter||1;
const runState=r=>r.expansionRelics??={};
const board=(g,owner=0)=>g.p[owner].board;
const pending=(g,owner=0)=>board(g,owner).filter(u=>u?.state==='deploying');
const faction=(g,u)=>g.c.cards[u.key].faction||'ember';
const heal=(g,n)=>{const hero=g.p[0];hero.hp=Math.min(hero.maxHp,hero.hp+n);};
const draws=(g,n)=>{for(let i=0;i<n;i++)g.draw(0);};
const locate=(g,id)=>g.locate(id)?.u;
const longest=(g,test)=>pending(g).filter(test).sort((a,b)=>b.readyAt-a.readyAt)[0];
const cooldown=(g,u,n)=>{if(!u.charges&&Number.isFinite(u.rechargeAt))u.rechargeAt=Math.max(g.now,u.rechargeAt-n);};
const shorten=(g,u,n,min=0)=>{
 const old=u.readyAt;
 u.readyAt=Math.max(g.now,u.readyAt-Math.min(n,Math.max(0,u.readyAt-g.now-min)));
 if(Math.abs(old-u.readyAt)>EPS)u.relicDeploymentChanged=true;
};
const can=(g,id,once=false)=>has(g,id)&&g.relicUsed?.[id]!== (once?'battle':g.turn);
const spend=(g,id,once=false)=>{(g.relicUsed??={})[id]=once?'battle':g.turn;g.relicLog(id);};

function installBattle(Game){
 const p=Game.prototype;
 const wrap=(method,fn)=>{const base=p[method];p[method]=function(...args){return fn.call(this,base,args);};};

 p.relicCardPlaced=function(u,fromHand=false){
  if(u?.owner!==0||u.state!=='deploying')return;
  const tag=this.relicTurn?.number===this.turn?this.relicTurn:null;
  const slot=board(this).indexOf(u);
  if(u.kind==='unit'&&tag?.stationSlot===slot){
   shorten(this,u,2,1);
   delete tag.stationSlot;
   this.relicLog('stationTag');
  }
  if(!fromHand)return;
  if(u.relicEscort){
   shorten(this,u,3,1);
   delete u.relicEscort;
   this.relicLog('escortClasp');
  }
  if(u.relicLockBox){
   u.readyAt+=2;u.relicDeploymentChanged=true;
   delete u.relicLockBox;
  }
  if(u.kind==='unit'&&tag?.leakingCup){
   shorten(this,u,2,1);delete tag.leakingCup;this.relicLog('leakingCup');
  }
  if(u.kind==='spell'&&this.isControl(u)&&this.relicArchiveUntil>=this.turn){
   shorten(this,u,2,1);delete this.relicArchiveUntil;this.relicLog('archiveMirror');
  }
  if(u.kind==='unit'&&has(this,'openSlotWeight')&&!turn(this).firstHandMonster){
   turn(this).firstHandMonster=true;
   if(board(this).filter((x,i)=>!x&&this.selectedSlotOpen(0,i)).length>=3){shorten(this,u,2,1);spend(this,'openSlotWeight');}
  }
 };

 wrap('play',function(base,args){
  const [owner,id]=args;
  const u=this.p[owner]?.hand.find(x=>x.id===id);
  const mark=this.relicDocket;
  const out=base.apply(this,args);
  if(!out||!u||!this.campaignId||!this.relics?.length)return out;
  if(owner===0){
   if(u.kind==='spell'&&has(this,'sketch'))u.relicDeploymentChanged=true;
   this.relicCardPlaced(u,true);
  }else if(has(this,'missingDocket')){
   if(mark?.id===id&&this.turn<=mark.until){delete this.relicDocket;draws(this,2);this.relicLog('missingDocket');}
   this.relicEnemyPlacements=(this.relicEnemyPlacements||0)+1;
   const hand=this.p[1].hand;
   if(this.relicEnemyPlacements===3&&hand.length&&can(this,'missingDocket',true)){
   const selected=hand[Math.floor(this.random()*hand.length)];
    this.relicDocket={id:selected.id,key:selected.key,until:this.turn+1};
    spend(this,'missingDocket',true);
   }
  }
  return out;
 });

 p.relicMonsterArrived=function(u){
  if(this.active!==0)return;
  const t=turn(this);
  if(!t.firstMonster){
   t.firstMonster=true;
   if(can(this,'unalteredDial')&&!u.relicDeploymentChanged){cooldown(this,u,1);spend(this,'unalteredDial');}
  }
  if(u.relicSnowReturn===this.turn&&can(this,'snowNeedle')){heal(this,3);spend(this,'snowNeedle');}
  delete u.relicSnowReturn;
 };
 wrap('resolve',function(base,[u]){
  if(!this.campaignId||!this.relics?.length||u?.durationTick||u?.state!=='deploying')return base.call(this,u);
  const loc=this.locate(u.id),slot=loc?.zone==='board';
  const out=base.call(this,u);
  if(u.state==='deploying')return out;
  if(u.owner===0){
   if(slot&&this.active===0){
    const t=turn(this),finished=t.finished??=[];
    const recent=finished.some(x=>x.key!==u.key&&this.now-x.at>EPS&&this.now-x.at<=3+EPS);
    finished.push({key:u.key,at:this.now});
    const target=recent&&longest(this,x=>x.id!==u.id);
    if(target&&can(this,'staggerGauge')){shorten(this,target,2);spend(this,'staggerGauge');}
   }
   if(slot&&u.kind==='unit'&&u.state==='ready')this.relicMonsterArrived(u);
  }else if(this.active===1&&u.kind==='spell'&&!turn(this).firstEnemySpell&&has(this,'archiveMirror')){
   turn(this).firstEnemySpell=u.id;
   if(u.state==='ready')this.relicEnemySpellFinished(u);
  }
  return out;
 });
 p.relicEnemySpellFinished=function(u){
  if(!u||this.active!==1||turn(this).firstEnemySpell!==u.id||!can(this,'archiveMirror')||
     !board(this).some(x=>this.isDeployedMonster(x)&&this.isControl(x)))return;
  this.relicArchiveUntil=this.turn+1;spend(this,'archiveMirror');
 };

 wrap('resolveEffect',function(base,[effect]){
  if(!this.campaignId||!this.relics?.length)return base.call(this,effect);
  const mine=effect.owner===0, hp=this.p[1].hp;
  const t=turn(this);
  const placements=board(this).map(u=>u?.id);
  const times=pending(this).map(u=>[u.id,u.readyAt]);
  const source=locate(this,effect.sourceId);
  const gear=source?.kind==='spell'&&faction(this,source)==='arms'?source:null;
  const equipped=gear?this.field().filter(u=>u.boundId).map(u=>u.boundId):[];
  const packet={owner:effect.owner,milled:[]};
  const previous=this.relicEffectPacket;
  this.relicEffectPacket=packet;
  let out;
  try{out=base.call(this,effect);}finally{this.relicEffectPacket=previous;}
  if(packet.inkEligible)this.relicRotateDraw();
  for(const [id,at] of times){
   const u=this.sourceOnField(id);
   if(u?.state==='deploying'&&Math.abs(u.readyAt-at)>EPS)u.relicDeploymentChanged=true;
  }
  board(this).forEach((u,i)=>{
   if(u?.state==='deploying'&&u.id!==placements[i]&&!placements.includes(u.id))this.relicCardPlaced(u);
  });
  if(mine&&this.active===0&&new Set(packet.milled).size>=2&&can(this,'nameTongs')){
   const u=longest(this,x=>x.kind==='spell'&&this.isEmberCard(x));
   if(u){shorten(this,u,2);spend(this,'nameTongs');}
  }
  if(mine&&this.active===0&&t.ownAttackDeaths?.includes(effect.sourceId)&&hp>this.p[1].hp&&can(this,'leakingCup')){
   const damage=t.attackDeathDamage??={};
   damage[effect.sourceId]=(damage[effect.sourceId]||0)+hp-this.p[1].hp;
   if(damage[effect.sourceId]>=3){t.leakingCup=true;spend(this,'leakingCup');}
  }
  if(this.active===1&&!mine&&source&&source.id===t.firstEnemySpell)this.relicEnemySpellFinished(source);
  if(mine&&gear?.boundId&&equipped.includes(gear.boundId)&&can(this,'fifthClasp',true)){
   const host=this.sourceOnField(gear.boundId);
   if(host){host.relicShortWindup=true;spend(this,'fifthClasp',true);}
  }
  return out;
 });

 wrap('bounce',function(base,[u,...args]){
  const mine=u?.owner===0&&this.campaignId&&this.relics?.length;
  const slot=mine?board(this).indexOf(u):-1;
  const ready=slot>=0&&this.isDeployedMonster(u);
  const injured=ready&&u.relicEnemyHit;
  const out=base.call(this,u,...args);
  if(out&&ready){
   if(this.active===0&&can(this,'stationTag')){
    turn(this).stationSlot=slot;spend(this,'stationTag');
   }
   if(this.active===1&&(this.relicEffectPacket?.owner??this.relicActionOwner)===0&&can(this,'escortClasp',true)){
    u.relicEscort=true;spend(this,'escortClasp',true);
   }
   if(injured&&has(this,'snowNeedle'))u.relicSnowReturn=this.turn;
  }
  return out;
 });
 wrap('detach',function(base,[u]){
  if(u?.kind!=='unit'||!board(this,u.owner).includes(u))return base.call(this,u);
  const gear=has(this,'lockBox')?board(this).filter(x=>x?.boundId===u.id):[];
  const out=base.call(this,u);
  if(u.owner===1&&this.relicTurn?.hits)delete this.relicTurn.hits[u.id];
  delete u.relicEnemyHit;delete u.relicShortWindup;delete u.relicDeploymentChanged;delete u.relicCombatDeath;
  if(this.relicRearstep===u.id)delete this.relicRearstep;
  this.relicRecordGearLoss(gear);
  return out;
 });
 wrap('redeploy',function(base,[u,seconds]){
  const mine=u?.owner===0;
  const gear=u&&has(this,'lockBox')?board(this).filter(x=>x?.boundId===u.id):[];
  const out=base.call(this,u,seconds);
  if(out&&mine){
   delete u.relicEnemyHit;delete u.relicShortWindup;delete u.relicCombatDeath;
   u.relicDeploymentChanged=true;
   if(this.relicRearstep===u.id)delete this.relicRearstep;
  }
  if(out&&!mine&&this.relicTurn?.hits)delete this.relicTurn.hits[u.id];
  if(out)this.relicRecordGearLoss(gear);
  return out;
 });
 p.relicRecordGearLoss=function(gear){
  if(!gear.length||!can(this,'lockBox',true))return;
  const ids=gear.filter(x=>this.locate(x.id)?.zone==='grave').map(x=>x.id);
  if(ids.length)this.relicLockOffer={turn:this.turn,ids};
 };
 for(const method of ['choose','useAbility','graveAbility'])wrap(method,function(base,args){
  if(!this.relics?.length)return base.apply(this,args);
  const owner=this.relicActionOwner;
  this.relicActionOwner=args[0];
  try{return base.apply(this,args);}finally{this.relicActionOwner=owner;}
 });
 wrap('banish',function(base,[u,...rest]){
  const tracked=u?.owner===0&&u.kind==='unit'&&this.active===0&&can(this,'ashTray',true)&&
   (this.relicEffectPacket?.owner??this.relicActionOwner)===0&&this.locate(u.id)?.zone==='grave';
  const out=base.call(this,u,...rest);
  if(tracked&&this.exiled.some(x=>x.id===u.id))(turn(this).graveExiles??=[]).push(u.id);
  return out;
 });
 p.relicRotateDraw=function(){
  const deck=this.p[0].deck;
  if(!deck.length||!can(this,'unwornInk'))return;
  deck.push(deck.shift());draws(this,1);spend(this,'unwornInk');
 };
 wrap('sendGrave',function(base,[u,...rest]){
  if(!u||!this.campaignId||!this.relics?.length)return base.call(this,u,...rest);
  const loc=this.locate(u.id);
  const death=u.relicCombatDeath;
  const out=base.call(this,u,...rest);
  if(loc?.zone==='grave'||this.locate(u.id)?.zone!=='grave')return out;
  if(u.kind==='spell'){
   return out;
  }
  if(u.kind!=='unit'||u.owner!==0)return out;
  const t=turn(this);
  const names=t.graveNames??=[];
  if(!names.includes(u.key))names.push(u.key);
  if(loc?.zone==='deck'){
   this.relicEffectPacket?.milled.push(u.key);
   if(this.active===0&&t.combatDeaths?.some(key=>key!==u.key)&&can(this,'unwornInk')){
    if(this.relicEffectPacket)this.relicEffectPacket.inkEligible=true;
    else this.relicRotateDraw();
   }
  }
  if(loc?.zone==='board'&&death?.turn===this.turn){
   (t.combatDeaths??=[]).push(u.key);
   if(death.attacking){
    (t.ownAttackDeaths??=[]).push(u.id);
    if(t.graveExiles?.some(id=>id!==u.id)&&can(this,'ashTray',true)){
     draws(this,1);heal(this,2);spend(this,'ashTray',true);
    }
   }
  }
  delete u.relicCombatDeath;
  return out;
 });

 wrap('attack',function(base,[owner,id,target]){
  const planned=this.sourceOnField(id);
  if(planned?.noRelicAttackUntil>this.turn)return false;
  const seq=this.seq;
  const out=base.call(this,owner,id,target);
  if(!out||!this.campaignId||!this.relics?.length)return out;
  const e=this.events.find(x=>x.id>seq&&x.owner===owner);
  const u=this.sourceOnField(e?.source.id??id);
  if(owner===0){
   (turn(this).declared??=[]).push(u?.id??id);
   if(e&&u?.relicShortWindup){
    e.at=Math.max(this.now+.25,e.at-.75);
    e.crossAt=(this.now+e.at)/2;
    delete u.relicShortWindup;
   }
  }else if(e&&target.id==='hero'&&can(this,'watchBell',true)){
   e.at+=1.5;e.crossAt=(this.now+e.at)/2;spend(this,'watchBell',true);
  }
  return out;
 });
 p.relicBlockedDirect=function(attacker){
  if(attacker.owner===0&&can(this,'invertedBell',true)){cooldown(this,attacker,2);spend(this,'invertedBell',true);}
 };
 p.relicCombatPowers=function(a,b,attack,counter){
  if(a.owner!==0||b.kind!=='unit'||!this.relics?.length)return[attack,counter];
  const t=turn(this);
  if(!t.firstHit){
   t.firstHit=true;
   if(a.atk<b.atk&&can(this,'bladeSheath')){counter=Math.max(0,counter-2);spend(this,'bladeSheath');}
  }
  const hits=(t.hits??={})[b.id]??=[];
  if(hits.some(id=>id!==a.id)&&can(this,'scarBanner')){attack+=2;spend(this,'scarBanner');}
  hits.push(a.id);
  return[attack,counter];
 };
 p.relicCombatResolved=function(a,b,attackerHp,targetHp){
  if(!this.relics?.length||b.kind!=='unit')return;
  if(a.owner===0&&a.hp<=0)a.relicCombatDeath={turn:this.turn,attacking:true};
  if(b.owner===0&&b.hp<=0)b.relicCombatDeath={turn:this.turn,attacking:false};
  if(b.owner===0&&b.hp<targetHp){
   b.relicEnemyHit=true;
   if(b.hp>0&&!turn(this).declared?.includes(b.id)&&can(this,'rearstep')){
    this.relicRearstep=b.id;spend(this,'rearstep');
   }
  }
 };

 wrap('endTurn',function(base,args){
  if(!this.relics?.length)return base.apply(this,args);
  const oldTurn=this.turn, self=this.active===0, t=turn(this);
  const silent=self&&can(this,'silentWeight')&&!pending(this).length&&new Set(t.finished?.map(x=>x.key)).size>=2;
  const candidates=can(this,'expiredLedger',true)?board(this).filter(u=>u&&this.banishesAtTurnEnd(u))
   .sort((a,b)=>this.c.cards[a.key].deploy-this.c.cards[b.key].deploy):[];
  const out=base.apply(this,args);
  if(oldTurn===this.turn)return out;
  if(silent){this.p[0].bank+=2;this.relicLog('silentWeight');}
  const recover=candidates.map(u=>this.exiled.find(x=>x.id===u.id)).find(Boolean);
  if(recover){this.exiled.splice(this.exiled.indexOf(recover),1);recover.state='deck';this.p[0].deck.push(recover);spend(this,'expiredLedger',true);}
  if(this.active===0){
   const target=this.sourceOnField(this.relicRearstep);
   if(this.isDeployedMonster(target))cooldown(this,target,2);
   delete this.relicRearstep;
   if(this.relicTimeDebt){
    this.turnEndsAt=Math.max(this.now+2,this.turnEndsAt-Math.min(this.relicTimeDebt,Math.max(0,this.c.turnSeconds-2)));
    delete this.relicTimeDebt;
   }
  }
  if(this.turn>this.relicDocket?.until)delete this.relicDocket;
  return out;
 });

 p.relicOptions=function(id){
  if(this.ended||!this.campaignId||!can(this,id,true))return [];
  if(id==='deadlinePendulum')return this.active===0&&this.turnEndsAt-this.now<=4+EPS?pending(this).map(u=>u.id):[];
  if(id==='twinDial')return this.active===0&&pending(this).length>=2?pending(this).map(u=>u.id):[];
  if(id==='gapWhistle')return this.active===1&&!board(this).some(this.isDeployedMonster)&&
   this.events.some(e=>e.owner===1&&e.target.owner===0&&e.target.id==='hero')?
   pending(this).filter(u=>u.kind==='unit'&&u.readyAt-this.now<=3+EPS).map(u=>u.id):[];
  if(id==='lastBell')return this.active===0&&(turn(this).graveNames?.length||0)>=3?
   ['damage',...(new Set(this.exiled.filter(u=>u.owner===0).map(u=>u.key)).size>1?['recycle']:[])]:[];
  if(id==='lockBox')return this.relicLockOffer?.turn===this.turn&&this.p[0].hand.length<this.c.handLimit?
   this.relicLockOffer.ids.filter(id=>this.locate(id)?.zone==='grave'):[];
  return [];
 };
 p.useRelic=function(owner,id,...picks){
  if(owner!==0||!this.running||this.triggerRequest||this.orderRequest||!this.relicOptions(id).includes(picks[0]))return false;
  const [first,second,third]=picks;
  const target=locate(this,first);
  if(id==='twinDial'&&(first===second||!this.relicOptions(id).includes(second)))return false;
  const recover=id==='lastBell'&&first==='recycle'?
   [second,third].map(key=>this.exiled.find(u=>u.owner===0&&u.id===key)):[];
  if(recover.length&&(!recover.every(Boolean)||recover[0].key===recover[1].key))return false;
  spend(this,id,true);
  if(id==='deadlinePendulum'){shorten(this,target,4);this.relicTimeDebt=4;}
  if(id==='twinDial'){target.readyAt+=3;target.relicDeploymentChanged=true;shorten(this,locate(this,second),3);}
  if(id==='gapWhistle'){target.noRelicAttackUntil=this.turn+1;target.readyAt=this.now;target.relicDeploymentChanged=true;this.resolve(target);}
  if(id==='lastBell'){
   if(first==='damage'){this.damage(this.p[1],5);this.finish(false);}
   else{for(const u of recover){this.exiled.splice(this.exiled.indexOf(u),1);u.state='deck';this.p[0].deck.push(u);}
    const deck=this.p[0].deck;for(let i=deck.length-1;i>0;i--){const j=Math.floor(this.random()*(i+1));[deck[i],deck[j]]=[deck[j],deck[i]];}
    draws(this,1);
   }
  }
  if(id==='lockBox'){
   this.detach(target);target.state='hand';target.relicLockBox=true;this.p[0].hand.push(target);this.onCardReturned(target);
  }
  return true;
 };
}

function installCampaign(C){
 const getRelic=(r,id)=>{
  if(id==='spareKey'&&!runState(r).keyGranted){
   r.reassemblyFragments=C.fragments(r)+1;runState(r).keyGranted=true;
  }
 };
 const claimRelic=C.claimRelic,buyRelic=C.buyRelic;
 C.claimRelic=(r,id)=>{const out=claimRelic(r,id);getRelic(r,id);return out;};
 C.buyRelic=(r,id)=>{const out=buyRelic(r,id);getRelic(r,id);return out;};

 const edit=C.edit;
 C.edit=(r,deck,collection)=>{
  const before=[...r.deck].sort().join(',');
  const out=edit(r,deck,collection);
  if(has(r,'spareKey')&&!runState(r).keyCamp&&[...r.deck].sort().join(',')!==before){
   r.reassemblyFragments=C.fragments(r)+1;runState(r).keyCamp=true;
  }
  return out;
 };

 const stock=C.stock,buy=C.buy;
 C.shopCardPrice=(r,item)=>has(r,'blankStamp')&&r.expansionRelics?.discountShop!==r.current?
  Math.max(1,item.price-8):item.price;
 C.buy=(r,index)=>{
  const item=stock(r)[index];
  if(!item)return buy(r,index);
  const original=item.price,price=C.shopCardPrice(r,item);
  let out;
  try{item.price=price;out=buy(r,index);}finally{item.price=original;}
  if(has(r,'blankStamp'))runState(r).discountShop=r.current;
  return out;
 };

 const claim=C.claim;
 C.claim=(r,index)=>{
  const node=C.node(r.current,r),chapter=runChapter(r);
  const out=claim(r,index);
  if(has(r,'salvageList')&&BATTLE_NODES.includes(node?.type)&&out>=6&&runState(r).salvageChapter!==chapter){
   r.reassemblyFragments=C.fragments(r)+1;runState(r).salvageChapter=chapter;
  }
  return out;
 };
 C.canRerollRelicPacks=(r,index)=>r.phase==='reward'&&has(r,'departureNote')&&
  r.expansionRelics?.rerollNode!==r.current&&C.fixedReplacement(r,index).length>0;
 C.rerollRelicPacks=(r,index)=>{
  if(!C.canRerollRelicPacks(r,index))return false;
  const eligible=C.fixedReplacement(r,index);
  const pack=eligible[Math.floor(C.random(r)*eligible.length)];
  r.packs[index]={id:pack.id,name:pack.name,cards:[...pack.cards],...(r.packs[index].enemyReward?{enemyReward:true}:{})};
  runState(r).rerollNode=r.current;
  return true;
 };
 C.canMarkRelicRoute=(r,id)=>r.phase==='map'&&has(r,'duskMarker')&&r.frontier.length>=2&&
  r.expansionRelics?.markerChapter!==runChapter(r)&&r.frontier.includes(id)&&BATTLE_NODES.includes(C.node(id,r)?.type);
 C.markRelicRoute=(r,id)=>{
  if(!C.canMarkRelicRoute(r,id))return false;
  const s=runState(r);s.markerChapter=runChapter(r);s.markedNode=id;return true;
 };
 const enter=C.enter,result=C.result;
 C.enter=(r,id)=>{
  const out=enter(r,id);
  const s=r.expansionRelics;
  if(s?.markedNode!==id&&s?.markedNode)delete s.markedNode;
  if(r.phase==='battle'&&has(r,'leyLantern')&&r.deck.length===30){
   runState(r).lanternNode=id;
  }
  return out;
 };
 C.result=(r,won,hp)=>{
  const out=result(r,won,hp);
  const s=r.expansionRelics;
  if(s?.markedNode===r.current){
   if(won)r.hp=Math.min(r.maxHp,r.hp+5);
   delete s.markedNode;
  }
  if(s?.lanternNode===r.current)delete s.lanternNode;
  return out;
 };
 const spec=C.battleSpec;
 C.battleSpec=(r,...args)=>({...spec(r,...args),relicOpeningDraw:!!r.expansionRelics?.lanternNode&&r.expansionRelics.lanternNode===r.current});
}

const api={ACTIVE,installBattle,installCampaign};
if(typeof module!=='undefined')module.exports=api;
else root.WorldwalkerRelicExpansion=api;
})(globalThis);
