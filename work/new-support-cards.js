// Reignite and Command Center: field spell effects are active during deployment.
const supportBase={};for(const name of ['play','banish','endTurn','canAbility','abilityTargets','useAbility','resolveEffect','bot','aiPlan','detach'])supportBase[name]=Game.prototype[name];
Object.assign(Game.prototype,{
 isEmberCard(u){return !!u&&!this.c.cards[u.key].faction;},
 onCardReturned(card){for(const center of this.field().filter(u=>u.key==='command'&&u.owner===card.owner&&u.state==='deploying'))this.activate(center,'command1');},
 play(o,id,target,slot){const ok=supportBase.play.call(this,o,id,target,slot);if(ok){const u=this.sourceOnField(id);if(u?.key==='command')u.commandPoints=0;}return ok;},
 detach(u){if(u?.key==='command')u.commandPoints=0;return supportBase.detach.call(this,u);},
 banish(u,listeners){const sources=this.roundReigniteSources??this.field().filter(x=>x.key==='reignite');const eligible=sources.filter(x=>x.owner===u?.owner&&x.id!==u?.id&&this.isEmberCard(u));const result=supportBase.banish.call(this,u,listeners);for(const r of eligible)if(this.canUse(r,1,'name')){this.spend(r,1,'name');this.activate(r,'reignite1');}return result;},
 endTurn(){this.roundReigniteSources=this.field().filter(x=>x.key==='reignite');try{return supportBase.endTurn.call(this);}finally{this.roundReigniteSources=null;}},
 reigniteOptions(o,id){const u=this.p[o].grave.find(x=>x.id===id&&x.key==='reignite');if(!u||!this.canUse(u,2,'name'))return[];return [...this.exiled.filter(x=>x.owner===o&&this.isEmberCard(x)),u];},
 graveAbility(o,id,n,ids){const u=this.p[o].grave.find(x=>x.id===id&&x.key==='reignite'),options=this.reigniteOptions(o,id);if(!this.running||this.ended||!u||n!==2||!Array.isArray(ids)||ids.length!==5||new Set(ids).size!==5||!ids.every(id=>options.some(x=>x.id===id)))return false;this.spend(u,2,'name');this.banish(u);this.activate(u,'reignite2',{ids:[...ids]});return true;},
 canAbility(u,n){if(u?.key!=='command')return supportBase.canAbility.call(this,u,n);return n===2&&u.state==='deploying'&&!!this.sourceOnField(u.id)&&this.remaining(u)>0&&(u.commandPoints||0)>=2&&this.abilityTargets(u,2).length>0;},
 abilityTargets(u,n){if(u?.key!=='command')return supportBase.abilityTargets.call(this,u,n);if(n!==2)return[];return ['deck','grave'].flatMap(zone=>this.p[u.owner][zone].filter(x=>x.key==='relief').map(x=>({id:x.id,key:x.key,zone,label:(zone==='deck'?'卡组':'墓地')+' · 换防号角 #'+x.id})));},
 useAbility(o,id,n,targetId){const u=this.sourceOnField(id);if(u?.key!=='command')return supportBase.useAbility.call(this,o,id,n,targetId);if(!this.running||this.ended||u.owner!==o||!this.canAbility(u,n))return false;const t=this.abilityTargets(u,n).find(x=>x.id===targetId);if(!t)return false;u.commandPoints-=2;this.activate(u,'command2',{targetId:t.id,zone:t.zone});return true;},
 resolveEffect(e){const o=e.owner,d=e.data,u=this.sourceOnField(e.sourceId);if(!['reignite1','reignite2','command1','command2'].includes(e.code))return supportBase.resolveEffect.call(this,e);this.log('结算「'+this.c.cards[e.key].short+'」'+e.code.slice(-1));
  if(e.code==='reignite1'){this.draw(o);return;}
  if(e.code==='command1'){if(u?.state==='deploying')u.commandPoints=(u.commandPoints||0)+1;return;}
  if(e.code==='command2'){const t=this.p[o][d.zone]?.find(x=>x.id===d.targetId&&x.key==='relief');if(!t){this.log('指挥中心：目标已离开原区域，效果落空');return;}if(d.zone==='deck')this.search(o,'relief','前线指挥中心',t.id);else this.recoverControl(o,t.id,'grave');return;}
  const targets=d.ids.map(id=>this.exiled.find(x=>x.id===id&&x.owner===o&&this.isEmberCard(x)));
  if(targets.some(x=>!x)){this.log('余火再燃：目标不足五张，回收与抽牌落空');return;}
  for(const t of targets){this.exiled=this.exiled.filter(x=>x.id!==t.id);const card={id:t.id,owner:o,key:t.key,kind:t.kind,state:'deck'};this.p[o].deck.push(card);}
  const deck=this.p[o].deck;for(let i=deck.length-1;i>0;i--){const j=Math.floor(this.random()*(i+1));[deck[i],deck[j]]=[deck[j],deck[i]];}
  this.log('余火再燃：五张烬契卡洗回卡组');this.draw(o);this.draw(o);
 },
 aiPlan(o,key){if(key==='command')return{score:this.p[o].board.some(x=>x?.key==='command')?-100:7};if(key==='reignite')return{score:this.field().some(x=>x.owner===o&&x.key==='reignite')?1:7};return supportBase.aiPlan.call(this,o,key);},
 bot(o){if(!this.running||this.ended)return;for(const u of this.p[o].board.filter(x=>x?.key==='command'))if(this.canAbility(u,2)&&this.p[o].hand.length<this.c.handLimit){const t=this.abilityTargets(u,2).sort((a,b)=>Number(b.zone==='grave')-Number(a.zone==='grave'))[0];if(t)this.useAbility(o,u.id,2,t.id);}
  for(const u of [...this.p[o].grave].filter(x=>x.key==='reignite')){const cards=this.reigniteOptions(o,u.id);if(cards.length>=5&&this.p[o].hand.length<=this.c.handLimit-2){this.graveAbility(o,u.id,2,cards.slice(0,5).map(x=>x.id));break;}}
  return supportBase.bot.call(this,o);
 }
});
