// Chronicle control deck. Timing choices share the existing paused trigger UI.
const baseControl={};for(const name of ['play','resolve','choiceOptions','choose','canAbility','abilityTargets','useAbility','resolveEffect','activate','banish','endTurn','bot','aiPlan','bounce','sendGrave'])baseControl[name]=Game.prototype[name];
Object.assign(Game.prototype,{
 isControl(u){return u&&this.c.cards[u.key]?.faction==='chronicle';},
 controlSource(id){return this.locate(id)?.u||this.exiled.find(x=>x.id===id);},
 controlReady(o){return this.p[o].board.filter(u=>this.isControl(u)&&u.kind==='unit'&&u.state==='ready'&&u.hp>0);},
 enemyPending(o){return this.p[1-o].board.filter(u=>u?.kind==='unit'&&u.state==='deploying'&&u.hp>0);},
 controlUsage(c){return (c.usageTurn??this.turn)+':'+c.owner+':'+c.key+':'+c.code.slice(-1);},
 controlOffer(u,code,data={},usageTurn=this.turn){if(this.closing){(this.controlEndOffers??=[]).push({id:u.id,code,data,usageTurn});return;}
 const c={id:this.id(),owner:u.owner,sourceId:u.id,key:u.key,code,data,usageTurn,until:this.now+this.c.choiceWindow,turn:this.turn};if(this.choiceOptions(c).length)this.choices.push(c);return c;},
 redeploy(u,seconds){if(!u||u.kind!=='unit'||u.state!=='ready'||u.hp<=0||!this.sourceOnField(u.id))return false;u.state='deploying';u.readyAt=this.now+seconds;u.charges=0;u.rechargeAt=Infinity;this.events=this.events.filter(e=>e.source.id!==u.id);this.log(this.c.cards[u.key].short+'重新部署 '+seconds+'s（保留属性）');return true;},
 delayControl(o,u,seconds){if(!u||!this.sourceOnField(u.id)||u.kind!=='unit'||u.state!=='deploying')return false;u.readyAt+=seconds;u.controlDelayed??={};u.controlDelayed[o]=this.turn;this.log(this.c.cards[u.key].short+'剩余部署 +'+seconds+'s');for(const s of this.controlReady(o).filter(x=>x.key==='scribe'))this.controlOffer(s,'scribe2');return true;},
 recoverControl(o,id,zone){const list=zone==='exiled'?this.exiled:this.p[o].grave,i=list.findIndex(u=>u.id===id&&u.owner===o);if(i<0||this.p[o].hand.length>=this.c.handLimit)return false;const u=list.splice(i,1)[0];u.state='hand';this.p[o].hand.push(u);this.log(this.c.cards[u.key].short+'回到手牌');return true;},
 play(o,id,target,slot){const ok=baseControl.play.call(this,o,id,target,slot);if(!ok)return false;const u=this.sourceOnField(id);if(['edict','reprieve'].includes(u.key))this.controlOffer(u,u.key+'1');if(u.kind==='unit')for(const p of this.controlReady(1-o).filter(x=>x.key==='patrol'))this.controlOffer(p,'patrol2',{targetId:u.id});return true;},
 resolve(u){baseControl.resolve.call(this,u);if(this.isControl(u)&&u.kind==='unit'&&u.state==='ready'){if(['patrol','scribe','arbiter'].includes(u.key))this.controlOffer(u,u.key+'1');if(u.key==='rewinder'&&this.enemyPending(u.owner).some(x=>this.remaining(x)>=6))this.controlOffer(u,'rewinder2');}},
 choiceOptions(c){if(!this.isControl({key:c.key}))return baseControl.choiceOptions.call(this,c);const u=this.controlSource(c.sourceId);if(!u||c.turn!==this.turn||c.until<this.now||this.used.has(this.controlUsage(c)))return[];const o=c.owner,p=this.p[o],label=x=>this.c.cards[x.key].short+' #'+x.id,opts=xs=>xs.map(x=>({value:x.id,targetId:x.id,label:label(x)})),pending=this.enemyPending(o),ready=this.controlReady(o);
 switch(c.code){
 case'patrol1':return opts(p.deck.filter(x=>x.key==='edict'));
 case'patrol2':return opts(pending.filter(x=>x.id===c.data.targetId));
 case'patrol3':case'scribe1':case'edict1':return opts(pending);
 case'scribe2':return [{value:1,label:'己方角色回复2点生命'}];
 case'scribe3':return opts(p.grave.filter(x=>this.isControl(x)&&x.kind==='spell'));
 case'rewinder2':return opts(this.exiled.filter(x=>x.owner===o&&this.isControl(x)&&x.kind==='spell'));
 case'edict2':{const t=this.sourceOnField(c.data.targetId);return p.grave.includes(u)&&t?.kind==='unit'&&t.state==='deploying'&&this.effects.some(e=>e.id===c.data.effectId)?[{value:t.id,targetId:t.id,label:label(t)+'部署+2s'}]:[];}
 case'reprieve1':return ready.flatMap(a=>this.p[1-o].board.filter(b=>b?.kind==='unit'&&b.hp>0).map(b=>({value:a.id*1000000+b.id,ownId:a.id,targetId:b.id,label:label(a)+'重新部署 → 控制 '+label(b)})));
 case'reprieve2':return opts(this.exiled.filter(x=>x.owner===o&&this.isControl(x)&&x.kind==='unit'));
 case'arbiter1':return opts(pending).concat(pending.flatMap((a,i)=>pending.slice(i+1).map(b=>({value:a.id*1000000+b.id,targetId:a.id,secondId:b.id,label:label(a)+' ＋ '+label(b)}))));
 case'arbiter2':return u.state==='ready'&&this.sourceOnField(u.id)&&(u.controlBonus||0)<3?[{value:1,label:'自身攻击+1'}]:[];
 }return[];},
 choose(o,id,value){const c=this.choices.find(x=>x.id===id&&x.owner===o);if(!c||!this.isControl({key:c.key}))return baseControl.choose.call(this,o,id,value);if(!this.running||this.ended)return false;const option=this.choiceOptions(c).find(x=>x.value===value),u=this.controlSource(c.sourceId);if(!option)return false;this.used.add(this.controlUsage(c));this.choices=this.choices.filter(x=>x.id!==id);if(c.code==='edict2')this.banish(u);this.activate(u,c.code,{...option});this.drain();return true;},
 canAbility(u,n){if(!this.isControl(u))return baseControl.canAbility.call(this,u,n);if(!this.sourceOnField(u.id)||u.state!=='ready'||u.hp<=0||u.owner!==this.active||!this.canUse(u,n,'name'))return false;if(u.key==='rewinder'&&n===1)return this.abilityTargets(u,n).length>0;if(u.key==='arbiter'&&n===3)return (u.controlBonus||0)>=2&&this.abilityTargets(u,n).length>0;return false;},
 abilityTargets(u,n){if(u?.key==='rewinder'&&n===1){const own=this.p[u.owner].board.filter(x=>x&&x.id!==u.id&&this.isControl(x));return own.flatMap(a=>this.p[1-u.owner].board.filter(b=>b?.kind==='unit'&&b.state==='ready'&&b.hp>0&&b.rewoundTurn!==this.turn).map(b=>({id:a.id*1000000+b.id,key:b.key,costId:a.id,targetId:b.id,label:'除外 '+this.c.cards[a.key].short+' → '+this.c.cards[b.key].short+'重新部署'})));}if(u?.key==='arbiter'&&n===3)return this.exiled.filter(x=>x.owner===u.owner&&this.isControl(x)&&x.kind==='unit'&&this.c.cards[x.key].deploy<=5).map(x=>({id:x.id,key:x.key}));return baseControl.abilityTargets.call(this,u,n);},
 useAbility(o,id,n,targetId){const u=this.sourceOnField(id);if(!this.isControl(u))return baseControl.useAbility.call(this,o,id,n,targetId);if(!this.running||this.ended||u.owner!==o||!this.canAbility(u,n))return false;const t=this.abilityTargets(u,n).find(x=>x.id===targetId);if(!t)return false;this.spend(u,n,'name');if(u.key==='rewinder'){this.banish(this.sourceOnField(t.costId));this.sourceOnField(t.targetId).rewoundTurn=this.turn;this.activate(u,'rewinder1',{targetId:t.targetId});}else{u.controlBonus-=2;u.atk-=2;this.activate(u,'arbiter3',{targetId:t.id});}this.drain();return true;},
 activate(u,code,data={}){const e=baseControl.activate.call(this,u,code,data);let id;if(code==='ember')id=data.target?.id;if(['vanguard2','vanguard3','medic3'].includes(code))id=data.targetId;if(code==='breaker1')id=u.id;const t=this.sourceOnField(id);if(t?.kind==='unit'&&t.state==='deploying')for(const r of this.p[1-u.owner].grave.filter(x=>x.key==='edict'))this.controlOffer(r,'edict2',{effectId:e.id,targetId:id});return e;},
 resolveEffect(e){if(!this.isControl({key:e.key}))return baseControl.resolveEffect.call(this,e);const o=e.owner,u=this.sourceOnField(e.sourceId),d=e.data,t=this.controlSource(d.targetId);this.log('结算「'+this.c.cards[e.key].short+'」'+e.code.slice(-1));switch(e.code){
 case'patrol1':if(t&&this.p[o].deck.includes(t))this.search(o,t.key,'巡时官',t.id);break;
 case'patrol2':case'patrol3':case'edict2':this.delayControl(o,t,2);break;
 case'scribe1':this.delayControl(o,t,3);break;
 case'scribe2':this.p[o].hp=Math.min(this.p[o].maxHp,this.p[o].hp+2);break;
 case'scribe3':this.recoverControl(o,d.targetId,'grave');break;
 case'rewinder1':this.redeploy(t,4);break;
 case'rewinder2':case'reprieve2':case'arbiter3':this.recoverControl(o,d.targetId,'exiled');break;
 case'edict1':this.delayControl(o,t,t?.controlDelayed?.[o]===this.turn?5:3);break;
 case'reprieve1':{const own=this.sourceOnField(d.ownId);if(this.redeploy(own,3)&&t&&this.sourceOnField(t.id)){if(t.state==='deploying')this.delayControl(o,t,4);else if(t.state==='ready'){this.events=this.events.filter(a=>a.source.id!==t.id);t.charges=0;t.rechargeAt=this.now+this.c.attackCooldown;}}break;}
 case'arbiter1':this.delayControl(o,t,2);if(d.secondId)this.delayControl(o,this.sourceOnField(d.secondId),2);break;
 case'arbiter2':if(u?.state==='ready'&&(u.controlBonus||0)<3){u.controlBonus=(u.controlBonus||0)+1;u.atk++;}break;
 }},
 banish(u,listeners){if(!u)return;const fromField=!!this.sourceOnField(u.id),closing=this.closing,ready=this.controlReady(1-u.owner);if(u.key==='arbiter'&&fromField){u.atk-=u.controlBonus||0;u.controlBonus=0;}baseControl.banish.call(this,u,listeners);const ex=this.exiled.find(x=>x.id===u.id);if(fromField&&u.key==='patrol')this.controlOffer(ex,'patrol3');if(closing&&fromField){if(u.key==='reprieve')this.controlOffer(ex,'reprieve2');if(u.kind==='unit')for(const x of ready){if(x.key==='scribe')this.controlOffer(x,'scribe3');if(x.key==='arbiter')this.controlOffer(x,'arbiter2');}}},
 endTurn(){const used=[...this.used];this.controlEndOffers=[];baseControl.endTurn.call(this);for(const key of used)this.used.add(key);const offers=this.controlEndOffers;this.controlEndOffers=[];for(const x of offers){const u=this.controlSource(x.id);if(u)this.controlOffer(u,x.code,x.data,x.usageTurn);}},
 bounce(u,lock=false){const ok=baseControl.bounce.call(this,u,lock);if(ok){u.controlBonus=0;u.controlDelayed={};}return ok;},
 sendGrave(u){if(u?.key==='arbiter'&&this.sourceOnField(u.id)){u.atk-=u.controlBonus||0;u.controlBonus=0;}return baseControl.sendGrave.call(this,u);},
 aiPlan(o,key){if(!this.isControl({key}))return baseControl.aiPlan.call(this,o,key);const d=this.c.cards[key],budget=this.turnEndsAt-this.now;if(d.kind==='unit')return{score:d.deploy*this.c.deployScale<=budget?({patrol:10,scribe:8,rewinder:7,arbiter:6}[key]||0):-100};if(key==='edict')return{score:this.enemyPending(o).length?10:-100};return{score:this.controlReady(o).length&&this.p[1-o].board.some(u=>u?.kind==='unit')&&budget>4?7:-100};},
 bot(o){if(!this.running||this.ended)return;for(const c of [...this.choices].filter(c=>c.owner===o&&this.isControl({key:c.key}))){const options=this.choiceOptions(c);let pick=options[0];if(c.code==='arbiter1')pick=options.find(x=>x.secondId)||pick;if(c.code==='reprieve1')pick=options.find(x=>this.sourceOnField(x.ownId)?.key==='patrol')||pick;if(pick)this.choose(o,c.id,pick.value);else this.skip(o,c.id);}
 if(o===this.active)for(const u of this.controlReady(o)){if(u.key==='rewinder'&&this.canAbility(u,1)){const options=this.abilityTargets(u,1),pick=options.find(x=>this.sourceOnField(x.costId)?.kind==='spell')||options.find(x=>this.sourceOnField(x.costId)?.key==='patrol')||options[0];if(pick)this.useAbility(o,u.id,1,pick.id);}if(u.key==='arbiter'&&this.canAbility(u,3)&&this.p[o].hand.length<3)this.useAbility(o,u.id,3,this.abilityTargets(u,3)[0].id);}
 return baseControl.bot.call(this,o);
}
});
