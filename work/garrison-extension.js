// Garrison expansion: rotating units, battle replacement and shared trigger choices.
const baseGarrison={};for(const name of ['play','resolve','choiceOptions','choose','canAbility','abilityTargets','useAbility','resolveEffect','clean','sendGrave','endTurn','bot','aiPlan','skip','confirmTriggers'])baseGarrison[name]=Game.prototype[name];
Object.assign(Game.prototype,{
 isGarrison(u){return u&&this.c.cards[u.key]?.faction==='garrison'&&u.kind==='unit';},
 readyGarrison(o){return this.p[o].board.filter(u=>this.isGarrison(u)&&u.state==='ready'&&u.hp>0);},
 pendingGarrison(o){return this.p[o].board.filter(u=>this.isGarrison(u)&&u.state==='deploying');},
 canBounce(u){return u&&this.sourceOnField(u.id)&&this.p[u.owner].hand.length<this.c.handLimit;},
 beatOffer(u,code,data={}){const n=+code.slice(-1);if(!this.canUse(u,n,'name'))return;const c={id:this.id(),owner:u.owner,sourceId:u.id,key:u.key,code,data,until:this.now+this.c.choiceWindow,turn:this.turn};if(this.choiceOptions(c).length)this.choices.push(c);return c;},
 warChange(u,n){const old=u.war||0;u.war=Math.max(0,Math.min(3,old+n));u.atk+=u.war-old;},
 warEvent(o,except){for(const v of this.readyGarrison(o).filter(v=>v.key==='vet'+'eran'&&v.id!==except))this.activate(v,'veteran1');},
 bounce(u,lock=false){if(!this.canBounce(u))return false;const o=u.owner,key=u.key;this.detach(u);const d=this.c.cards[key];Object.assign(u,{state:'hand',atk:d.atk,hp:d.hp,maxHp:d.hp,war:0,charges:0,shield:0,debuff:0,battleDeath:false,rescueOffered:false,noDeployTurn:lock?this.turn:undefined});this.p[o].hand.push(u);this.log(this.p[o].name+'「'+d.short+'」返回手牌');this.warEvent(o,u.id);if(key==='vanguard')this.beatOffer(u,'vanguard3');if(key==='bulwark')this.beatOffer(u,'bulwark3');for(const m of this.readyGarrison(o).filter(x=>x.key==='medic'))this.beatOffer(m,'medic3');return true;},
 play(o,id,target,slot){const u=this.p[o].hand.find(u=>u.id===id);if(u?.noDeployTurn===this.turn)return false;const ok=baseGarrison.play.call(this,o,id,target,slot);if(ok){if(u.key==='vanguard')this.beatOffer(u,'vanguard1');if(u.key==='breaker')this.beatOffer(u,'breaker1');}return ok;},
 deployBeat(o,id,slot,reduction=0){const u=this.p[o].hand.find(u=>u.id===id);if(!this.isGarrison(u)||u.noDeployTurn===this.turn||!this.p[o].board.includes(null))return false;const active=this.active,running=this.running;this.active=o;this.running=true;let ok;try{ok=this.play(o,id,undefined,slot);}finally{this.active=active;this.running=running;}if(ok)u.readyAt=this.now+Math.max(1,this.c.cards[u.key].deploy*this.c.deployScale-reduction);return ok;},
 resolve(u){if(u.key==='relief'){u.state='resolving';this.beatOffer(u,'relief1');if(!this.choices.some(c=>c.sourceId===u.id&&c.code==='relief1'))this.sendGrave(u);return;}baseGarrison.resolve.call(this,u);if(this.isGarrison(u)&&u.state==='ready'){this.warEvent(u.owner,u.id);if(['vanguard','medic','breaker'].includes(u.key))this.beatOffer(u,u.key+(u.key==='medic'?'1':'2'));}},
 choiceOptions(c){if(this.c.cards[c.key]?.faction!=='garrison')return baseGarrison.choiceOptions.call(this,c);const u=this.locate(c.sourceId)?.u;if(!u||c.turn!==this.turn||c.until<this.now||!this.canUse(u,+c.code.slice(-1),'name'))return[];const o=c.owner,p=this.p[o],ready=this.readyGarrison(o),pending=this.pendingGarrison(o),label=x=>this.c.cards[x.key].short+' #'+x.id,opts=xs=>xs.map(x=>({value:x.id,label:label(x),targetId:x.id}));
 switch(c.code){
 case'vanguard1':return opts(p.deck.filter(x=>x.key==='relief'));
 case'vanguard2':case'vanguard3':case'medic3':return opts(pending.filter(x=>x.id!==u.id));
 case'bulwark2':return p.board.includes(null)?opts(p.hand.filter(x=>this.isGarrison(x)&&this.c.cards[x.key].deploy<=5&&x.noDeployTurn!==this.turn)):[];
 case'bulwark3':return opts(ready);
 case'medic1':return opts(p.grave.filter(x=>this.isGarrison(x)&&this.c.cards[x.key].deploy<=5));
 case'breaker1':return u.state==='deploying'?opts(ready.filter(x=>x.id!==u.id&&this.canBounce(x))):[];
 case'breaker2':return opts(this.p[1-o].board.filter(x=>x?.kind==='unit'&&x.hp>0));
 case'breaker3':{if(u.state!=='ready'||u.hp<=0)return[];const a=opts(ready.filter(x=>x.id!==u.id&&!x.charges&&!this.events.some(e=>e.source.id===x.id))).map(x=>({...x,label:'冷却−2s：'+x.label}));if(this.canBounce(u))for(const x of p.deck.filter(x=>this.isGarrison(x)&&this.c.cards[x.key].deploy<=5))a.push({value:-x.id,targetId:x.id,label:'自身回手，检索 '+label(x)});return a;}
 case'relief1':{if(u.state!=='resolving')return[];return ready.filter(x=>this.canBounce(x)).flatMap(x=>p.hand.filter(h=>this.isGarrison(h)&&h.noDeployTurn!==this.turn).map(h=>({value:x.id*1000000+h.id,targetId:x.id,handId:h.id,label:label(x)+'回手 → 部署'+label(h)})));}
 case'veteran3':return u.hp<=0&&u.battleDeath&&(u.war||0)>=2?[{value:u.id,targetId:u.id,label:'移除全部战意，保留1点生命'}]:[];
 case'relief2':{const t=this.sourceOnField(c.data.victim);return u.state==='grave'&&t?.hp<=0&&t.battleDeath&&t.state==='ready'&&this.canBounce(t)?[{value:t.id,targetId:t.id,label:'除外接防，'+label(t)+'回手'}]:[];}
 }return[];},
 choose(o,id,value){const c=this.choices.find(c=>c.id===id&&c.owner===o);if(!c||this.c.cards[c.key]?.faction!=='garrison')return baseGarrison.choose.call(this,o,id,value);if(!this.running||this.ended)return false;const option=this.choiceOptions(c).find(x=>x.value===value);if(!option)return false;const u=this.locate(c.sourceId)?.u;this.spend(u,+c.code.slice(-1),'name');this.choices=this.choices.filter(x=>x.id!==id);
 if(c.code==='veteran3'){this.warChange(u,-3);u.hp=1;u.battleDeath=false;u.rescueOffered=false;this.log('老兵移除战意，代替攻击破坏');}
 else if(c.code==='relief2'){this.banish(u);this.bounce(this.sourceOnField(option.targetId),true);this.log('紧急接防代替攻击破坏');}
 else {if(c.code==='vanguard3')u.noDeployTurn=this.turn;this.activate(u,c.code,{...option});}
 this.drain();return true;},
 canAbility(u,n){if(u&&this.c.cards[u.key]?.faction==='garrison'){if(!this.sourceOnField(u.id)||u.state!=='ready'||u.hp<=0||!this.canUse(u,n,'name'))return false;if(u.key==='bulwark'&&n===1)return this.abilityTargets(u,n).length>0;if(u.owner!==this.active)return false;if(u.key==='medic'&&n===2)return this.abilityTargets(u,n).length>0;if(u.key==='veteran'&&n===2)return (u.war||0)>=2&&!u.charges&&!this.events.some(e=>e.source.id===u.id);return false;}return baseGarrison.canAbility.call(this,u,n);},
 abilityTargets(u,n){if(u?.key==='bulwark'&&n===1)return this.events.filter(e=>e.owner!==u.owner&&e.target.owner===u.owner&&e.target.id!==u.id&&this.get(e.target)?.kind==='unit'&&!e.bulwarkRedirect).map(e=>({id:e.id,key:this.get(e.target).key}));if(u?.key==='medic'&&n===2)return this.readyGarrison(u.owner).filter(x=>x.id!==u.id&&this.canBounce(x)).flatMap(x=>this.p[u.owner].board.filter(t=>t?.kind==='unit'&&t.state==='ready'&&t.hp>0&&t.id!==x.id).map(t=>({id:x.id*1000000+t.id,key:t.key,returnId:x.id,targetId:t.id,label:this.c.cards[x.key].short+'回手 → 治疗'+this.c.cards[t.key].short})));return baseGarrison.abilityTargets.call(this,u,n);},
 useAbility(o,id,n,targetId){const u=this.sourceOnField(id);if(!u||this.c.cards[u.key]?.faction!=='garrison')return baseGarrison.useAbility.call(this,o,id,n,targetId);if(!this.running||this.ended||u.owner!==o||!this.canAbility(u,n))return false;const targets=this.abilityTargets(u,n),t=targets.find(x=>x.id===targetId);if(targets.length&&!t)return false;this.spend(u,n,'name');if(u.key==='medic'){this.bounce(this.sourceOnField(t.returnId));this.activate(u,'medic2',{targetId:t.targetId});}if(u.key==='veteran'){this.warChange(u,-2);this.activate(u,'veteran2');}if(u.key==='bulwark')this.activate(u,'bulwark1',{eventId:targetId});this.drain();return true;},
 resolveEffect(e){if(this.c.cards[e.key]?.faction!=='garrison')return baseGarrison.resolveEffect.call(this,e);const o=e.owner,u=this.sourceOnField(e.sourceId),d=e.data,t=this.locate(d.targetId)?.u;this.log('结算「'+this.c.cards[e.key].short+'」'+e.code.slice(-1));
 switch(e.code){
 case'vanguard1':if(t?.key==='relief'&&this.p[o].deck.includes(t))this.search(o,'relief','先遣兵',t.id);break;
 case'vanguard2':case'vanguard3':case'medic3':if(t?.state==='deploying'&&this.sourceOnField(t.id))t.readyAt=Math.max(this.now,t.readyAt-2);break;
 case'bulwark1':{const a=this.events.find(x=>x.id===d.eventId);if(u?.state==='ready'&&a&&!a.bulwarkRedirect){a.target=this.ref(o,u);a.bulwarkRedirect=true;}break;}
 case'bulwark2':if(t&&this.p[o].hand.includes(t))this.deployBeat(o,t.id);break;
 case'bulwark3':if(t?.state==='ready'&&this.sourceOnField(t.id)){t.shield=2;t.shieldTurn=this.turn;}break;
 case'medic1':if(t&&this.p[o].grave.includes(t)&&this.p[o].hand.length<this.c.handLimit){this.detach(t);t.state='hand';this.p[o].hand.push(t);}break;
 case'medic2':if(t?.state==='ready'&&this.sourceOnField(t.id))t.hp=Math.min(t.maxHp,t.hp+3);break;
 case'veteran1':if(u?.state==='ready')this.warChange(u,1);break;
 case'veteran2':if(u?.state==='ready'&&!this.events.some(x=>x.source.id===u.id)){u.rechargeAt=this.now;u.charges=this.c.attacksPerRecharge;}break;
 case'breaker1':if(u?.state==='deploying'&&t?.state==='ready'&&this.bounce(t))u.readyAt=Math.max(this.now,u.readyAt-3);break;
 case'breaker2':if(t&&this.sourceOnField(t.id)){const n=Math.min(2,t.atk);t.atk-=n;t.debuff=(t.debuff||0)+n;t.debuffTurn=this.turn;}break;
 case'breaker3':if(d.value<0){if(u?.state==='ready'&&this.bounce(u)&&t&&this.p[o].deck.includes(t))this.search(o,t.key,'破阵手',t.id);}else if(t?.state==='ready'&&this.sourceOnField(t.id)&&!this.events.some(x=>x.source.id===t.id)){t.rechargeAt=Math.max(this.now,t.rechargeAt-2);if(t.rechargeAt<=this.now)t.charges=this.c.attacksPerRecharge;}break;
 case'relief1':{const h=this.p[o].hand.find(x=>x.id===d.handId),slot=this.p[o].board.findIndex(x=>x?.id===d.targetId);if(slot>=0&&t?.state==='ready'&&h&&this.bounce(t))this.deployBeat(o,h.id,slot,2);if(u)this.sendGrave(u);break;}
 }},
 battleDamage(t,n,attacker){if(!t)return;const reduction=t.shieldTurn===this.turn?(t.shield||0):0;if(reduction)t.shield=0;const damage=Math.max(0,n-reduction);this.damage(t,damage);if(t.kind==='unit'&&damage>0){if(t.hp<=0){t.battleDeath=true;t.battleKiller=attacker?.id;}else if(t.key==='bulwark')this.beatOffer(t,'bulwark2');}},
 clean(){for(const t of this.field().filter(u=>u.hp<=0&&u.battleDeath&&!u.rescueOffered)){t.rescueOffered=true;if(t.key==='veteran')this.beatOffer(t,'veteran3');if(this.isGarrison(t)&&t.state==='ready')for(const r of this.p[t.owner].grave.filter(x=>x.key==='relief'))this.beatOffer(r,'relief2',{victim:t.id});}
 this.choices=this.choices.filter(c=>this.choiceOptions(c).length);
 const held=this.field().filter(u=>u.hp<=0&&this.choices.some(c=>(c.code==='veteran3'&&c.sourceId===u.id)||(c.code==='relief2'&&c.data.victim===u.id))).map(u=>[u,u.hp]);for(const [u]of held)u.hp=1;
 // Keep replacement choices valid while the ordinary death cleanup runs.
 const choices=this.choices;this.choices=[];baseGarrison.clean.call(this);this.choices=[...choices,...this.choices];for(const [u,hp]of held)u.hp=hp;
 this.choices=this.choices.filter(c=>this.choiceOptions(c).length);},
 sendGrave(u){const killer=u?.battleDeath&&u.hp<=0?this.sourceOnField(u.battleKiller):null;const result=baseGarrison.sendGrave.call(this,u);if(killer?.key==='breaker'&&killer.hp>0)this.beatOffer(killer,'breaker3');return result;},
 skip(o,id){const c=this.choices.find(c=>c.id===id&&c.owner===o);baseGarrison.skip.call(this,o,id);if(c?.code==='relief1'){const u=this.sourceOnField(c.sourceId);if(u)this.sendGrave(u);}},
 confirmTriggers(o,selections){const ok=baseGarrison.confirmTriggers.call(this,o,selections);if(ok){this.clean();if(!this.orderRequest)this.prepareEffectOrder();}return ok;},
 endTurn(){for(const u of this.field()){if(u.debuffTurn===this.turn){u.atk+=u.debuff||0;u.debuff=0;}u.shield=0;}return baseGarrison.endTurn.call(this);},
 aiPlan(o,key){if(key==='relief'){const ready=this.readyGarrison(o);return{score:ready.some(u=>u.hp<u.maxHp)&&this.p[o].hand.some(u=>this.isGarrison(u))&&this.p[o].board.includes(null)?6:-100};}if(this.c.cards[key]?.faction==='garrison'){const v=this.aiView(o);if(this.c.cards[key].deploy*this.c.deployScale>v.budget)return{score:-100};return{score:({vanguard:9,bulwark:8,medic:6,veteran:10,breaker:8}[key]||0)+(v.ready.length===0?4:0)-(key==='medic'&&!v.field.length?4:0)};}return baseGarrison.aiPlan.call(this,o,key);},
 bot(o){if(!this.running||this.ended)return;
 for(const c of [...this.choices].filter(c=>c.owner===o&&this.c.cards[c.key]?.faction==='garrison')){const options=this.choiceOptions(c);let pick=options[0];if(c.code==='breaker3')pick=options.find(x=>x.value>0)||pick;if(pick)this.choose(o,c.id,pick.value);else this.skip(o,c.id);}
 this.clean();for(const u of this.readyGarrison(o)){if(u.key==='bulwark'&&this.canAbility(u,1)){const t=this.abilityTargets(u,1)[0];this.useAbility(o,u.id,1,t.id);}if(o===this.active&&u.key==='veteran'&&this.canAbility(u,2))this.useAbility(o,u.id,2);if(o===this.active&&u.key==='medic'&&this.canAbility(u,2)){const t=this.abilityTargets(u,2).find(t=>{const heal=this.sourceOnField(t.targetId),back=this.sourceOnField(t.returnId);return heal.maxHp-heal.hp>=2&&back.key!=='veteran';});if(t)this.useAbility(o,u.id,2,t.id);}}
 return baseGarrison.bot.call(this,o);
}
});
