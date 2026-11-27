// Factionless cards share the existing trigger/order UI and timing engine.
const neutralBase={};for(const name of ['play','resolve','choiceOptions','choose','skip','clean','detach','banish','attack','endTurn','bot','aiPlan','resolveEffect','confirmTriggers'])neutralBase[name]=Game.prototype[name];
Object.assign(Game.prototype,{
 isNeutral(u){return !!u&&this.c.cards[u.key]?.faction==='neutral';},
 neutralOffer(u,code,data={}){const c=this.controlOffer(u,code,data);if(c&&data.required)c.until=Number.MAX_SAFE_INTEGER;return c;},
 play(o,id,target,slot){const card=this.p[o].hand.find(u=>u.id===id),discount=card?.nextDeployDiscount||0;const ok=neutralBase.play.call(this,o,id,target,slot);if(!ok)return false;const u=this.sourceOnField(id);if(discount&&u){u.readyAt=this.now+Math.max(1,this.c.cards[u.key].deploy*this.c.deployScale-discount);delete u.nextDeployDiscount;}if(['traveler','courier','evacuate'].includes(u?.key))this.neutralOffer(u,u.key+'1');return true;},
 choiceOptions(c){if(!this.isNeutral({key:c.key}))return neutralBase.choiceOptions.call(this,c);const u=this.controlSource(c.sourceId),o=c.owner,p=this.p[o];if(!u||c.turn!==this.turn||c.until<this.now||(!c.data.required&&this.used.has(this.controlUsage(c))))return[];const opts=xs=>xs.map(x=>({value:x.id,targetId:x.id,label:this.c.cards[x.key].short+' #'+x.id})),pending=this.field().filter(x=>x.state==='deploying');
 switch(c.code){
 case'traveler1':return this.sourceOnField(u.id)&&u.state==='deploying'?opts(pending.filter(x=>x.owner===o&&x.id!==u.id)):[];
 case'traveler2':return this.exiled.some(x=>x.id===u.id)&&p.hand.length<this.c.handLimit?[{value:u.id,label:this.c.cards[u.key].short}]:[];
 case'understudy1':return this.sourceOnField(u.id)&&u.state==='deploying'&&this.events.some(e=>e.id===c.data.eventId)?[{value:c.data.eventId,label:NEUTRAL_TEXT.intercept}]:[];
 case'courier1':return this.sourceOnField(u.id)&&!u.courierCargo?.length?opts(p.hand):[];
 case'tomorrow1':return [{value:1,label:NEUTRAL_TEXT.borrow}];
 case'contract2':return [{value:1,label:NEUTRAL_TEXT.cycle}];
 case'contract3':return opts(p.hand);
 case'evacuate1':return this.sourceOnField(u.id)?opts(pending.filter(x=>x.owner===o&&this.canBounce(x))):[];
 case'offbeat1':return opts(pending);
 case'monument1':return this.sourceOnField(u.id)&&u.state==='deploying'?[{value:1,label:NEUTRAL_TEXT.accelerate}]:[];
 case'monument2':return opts(this.exiled.filter(x=>x.owner===o&&x.kind==='unit'));
 }return[];},
 choose(o,id,value){const c=this.choices.find(x=>x.id===id&&x.owner===o);if(!c||!this.isNeutral({key:c.key}))return neutralBase.choose.call(this,o,id,value);if(!this.running||this.ended)return false;const option=this.choiceOptions(c).find(x=>x.value===value),u=this.controlSource(c.sourceId);if(!option||!u)return false;this.choices=this.choices.filter(x=>x.id!==id);if(c.data.required){const t=this.p[o].hand.find(x=>x.id===value);if(t){this.detach(t);t.state='deck';this.p[o].deck.push(t);}if(this.sourceOnField(u.id)&&u.state==='resolving')this.sendGrave(u);return true;}this.used.add(this.controlUsage(c));this.activate(u,c.code,{...c.data,...option});this.drain();return true;},
 confirmTriggers(o,selections){const r=this.triggerRequest;if(r&&r.owner===o&&this.choices.some(c=>r.ids.includes(c.id)&&c.data?.required&&!selections.some(s=>s.id===c.id)))return false;return neutralBase.confirmTriggers.call(this,o,selections);},
 skip(o,id){const c=this.choices.find(x=>x.id===id&&x.owner===o);if(c?.data?.required){const opt=this.choiceOptions(c)[0];if(opt){this.choose(o,id,opt.value);return;}}return neutralBase.skip.call(this,o,id);},
 resolve(u){if(!this.isNeutral(u))return neutralBase.resolve.call(this,u);if(u.kind==='unit'){neutralBase.resolve.call(this,u);if(u.key==='courier'&&this.canUse(u,2,'name')){this.spend(u,2,'name');this.activate(u,'courier2');}if(u.key==='understudy'&&u.hp<u.maxHp/2)this.activate(u,'understudy2');return;}
 u.state='resolving';const code={tomorrow:'tomorrow1',contract:'contract1',evacuate:'evacuate2',offbeat:'offbeat1',monument:'monument2'}[u.key];if(!this.canUse(u,+code.slice(-1),'name')){this.sendGrave(u);return;}
 if(['contract','evacuate'].includes(u.key)){this.spend(u,+code.slice(-1),'name');this.activate(u,code);}else this.neutralOffer(u,code);
 if(!this.choices.some(c=>c.sourceId===u.id)&&!this.effects.some(e=>e.sourceId===u.id))this.sendGrave(u);
 },
 resolveEffect(e){if(!this.isNeutral({key:e.key}))return neutralBase.resolveEffect.call(this,e);const o=e.owner,p=this.p[o],u=this.sourceOnField(e.sourceId),d=e.data,t=this.controlSource(d.targetId);this.log(this.c.cards[e.key].short+' '+e.code.slice(-1));
 switch(e.code){
 case'traveler1':if(u?.state==='deploying'&&t?.state==='deploying'&&this.sourceOnField(t.id)&&t.owner===o){t.readyAt=Math.max(this.now,t.readyAt-3);u.readyAt+=3;}break;
 case'traveler2':if(this.recoverControl(o,e.sourceId,'exiled'))this.p[o].hand.find(x=>x.id===e.sourceId).noDeployTurn=this.turn;break;
 case'understudy1':{const event=this.events.find(x=>x.id===d.eventId);if(u?.state==='deploying'&&event){event.target=this.ref(o,u);u.readyAt=Math.max(this.now,u.readyAt-2);}break;}
 case'understudy2':if(u?.state==='ready')u.atk+=3;break;
 case'courier1':{const card=p.hand.find(x=>x.id===d.targetId);if(u&&card&&!u.courierCargo?.length){this.detach(card);card.state='tucked';u.courierCargo=[card];}break;}
 case'courier2':{const cargo=u?.courierCargo||[];if(u)u.courierCargo=[];for(const card of cargo){if(p.hand.length<this.c.handLimit){card.state='hand';p.hand.push(card);this.onCardReturned(card);}else this.sendGrave(card);}this.draw(o);break;}
 case'tomorrow1':this.turnEndsAt+=5;this.p[this.active].futureTurnDebt=(this.p[this.active].futureTurnDebt||0)+5;break;
 case'contract1':case'contract2':{this.draw(o);if(e.code==='contract1')this.draw(o);const source=this.controlSource(e.sourceId);if(source&&p.hand.length)this.neutralOffer(source,'contract3',{required:true});break;}
 case'evacuate1':if(t?.state==='deploying'&&this.sourceOnField(t.id)&&t.owner===o&&this.bounce(t,true)){if(u)u.evacuateTargetId=t.id;}break;
 case'evacuate2':{const card=p.hand.find(x=>x.id===u?.evacuateTargetId);if(card)card.nextDeployDiscount=(card.nextDeployDiscount||0)+2;break;}
 case'offbeat1':if(t?.state==='deploying'&&this.sourceOnField(t.id))t.readyAt=this.now+3;break;
 case'monument1':if(u?.state==='deploying')u.readyAt=Math.max(this.now,u.readyAt-3);break;
 case'monument2':{const card=this.exiled.find(x=>x.id===d.targetId&&x.owner===o&&x.kind==='unit');if(card){this.exiled=this.exiled.filter(x=>x.id!==card.id);p.deck.push({id:card.id,owner:o,key:card.key,kind:card.kind,state:'deck'});p.hp=Math.min(p.maxHp,p.hp+Math.min(5,this.c.cards[card.key].hp));}break;}
 }
 if(u?.kind==='spell'&&u.state==='resolving'&&!this.choices.some(c=>c.sourceId===u.id&&c.data?.required))this.sendGrave(u);
 },
 detach(u){const cargo=this.sourceOnField(u?.id)?.courierCargo||[];if(cargo.length)u.courierCargo=[];const result=neutralBase.detach.call(this,u);for(const card of cargo)this.sendGrave(card);return result;},
 banish(u,listeners){const from=!!this.sourceOnField(u?.id),closing=this.closing,monuments=this.field().filter(x=>x.key==='monument'&&x.owner===u?.owner&&x.state==='deploying');const result=neutralBase.banish.call(this,u,listeners);if(from&&closing&&['traveler','contract'].includes(u.key))this.neutralOffer(this.controlSource(u.id),u.key+'2');if(u?.kind==='unit'&&!closing)for(const m of monuments)if(this.sourceOnField(m.id))this.neutralOffer(m,'monument1');return result;},
 attack(o,id,target){const ok=neutralBase.attack.call(this,o,id,target);if(ok){const event=this.events.at(-1);for(const u of this.p[1-o].board.filter(x=>x?.key==='understudy'&&x.state==='deploying'))this.neutralOffer(u,'understudy1',{eventId:event.id});}return ok;},
 endTurn(){for(const c of [...this.choices].filter(c=>c.data?.required)){if(this.interactiveTriggers&&!(c.owner===0?this.c.aiVsAi:this.c.bot)){this.prepareTriggerChoice();return;}const option=this.choiceOptions(c)[0];if(option)this.choose(c.owner,c.id,option.value);}const turn=this.turn;const result=neutralBase.endTurn.call(this);if(this.turn!==turn){const p=this.p[this.active],debt=p.futureTurnDebt||0;this.turnEndsAt-=Math.min(debt,Math.max(0,this.c.turnSeconds-2));p.futureTurnDebt=0;}return result;},
 clean(){neutralBase.clean.call(this);for(const u of this.field().filter(x=>this.isNeutral(x)&&x.kind==='spell'&&x.state==='resolving'))if(!this.choices.some(c=>c.sourceId===u.id)&&!this.effects.some(e=>e.sourceId===u.id))this.sendGrave(u);},
 bot(o){if(!this.running||this.ended)return;for(const c of [...this.choices].filter(x=>x.owner===o&&this.isNeutral({key:x.key}))){let opts=this.choiceOptions(c);if(c.code==='offbeat1')opts=opts.filter(x=>{const t=this.sourceOnField(x.targetId);return t.owner===o?this.remaining(t)>3:this.remaining(t)<3;});if(c.code==='traveler1')opts=opts.filter(x=>this.remaining(this.sourceOnField(x.targetId))>3);if(c.code==='evacuate1')opts=opts.filter(x=>{const t=this.sourceOnField(x.targetId);return t.id!==c.sourceId&&this.remaining(t)>this.turnEndsAt-this.now;});if(opts.length)this.choose(o,c.id,opts[0].value);else this.skip(o,c.id);}return neutralBase.bot.call(this,o);},
 aiPlan(o,key){if(this.c.cards[key]?.faction!=='neutral')return neutralBase.aiPlan.call(this,o,key);const time=this.turnEndsAt-this.now;return {score:key==='offbeat'?(this.field().some(x=>x.state==='deploying'&&(x.owner===o?this.remaining(x)>4:this.remaining(x)<3))?7:-100):key==='evacuate'?(this.p[o].board.some(x=>x?.state==='deploying'&&this.remaining(x)>time)?7:-100):key==='monument'?(this.exiled.some(x=>x.owner===o&&x.kind==='unit')?6:-2):key==='contract'?5:this.c.cards[key].deploy<=time?6:1};}
});
