// Spell-focused Chronicle revision. The earlier control list remains available.
const baseSpell={};for(const name of ['play','resolve','choiceOptions','choose','resolveEffect','clean','skip','attack','sendGrave','banish','endTurn','confirmTriggers','tick','bot','aiPlan','bounce','isControl'])baseSpell[name]=Game.prototype[name];
Object.assign(Game.prototype,{
 deckCountsFor(o){const type=this.c.deckTypes[o];if(this.c.savedDecks[type])return this.c.savedDecks[type].counts;return Object.fromEntries(Object.keys(CARDS).map(k=>[k,type==='spellcontrol'?(CARDS[k].faction==='spellchronicle'?5:0):type==='control'?(CARDS[k].faction==='chronicle'?5:0):type==='beat'?(CARDS[k].faction==='garrison'?5:0):type==='time'?DECK_COUNTS[k]:this.c.deckCounts[k]]));},
 isControl(u){return baseSpell.isControl.call(this,u)||this.c.cards[u?.key]?.faction==='spellchronicle';},
 isTimeSpell(u){return this.isControl(u)&&u.kind==='spell';},
 pendingTimeSpells(o){return this.p[o].board.filter(u=>this.isTimeSpell(u)&&u.state==='deploying');},
 recorders(o){return this.p[o].board.filter(u=>u?.key==='recorder'&&u.state==='ready'&&u.hp>0);},
 changeTicks(u,n){const old=u.ticks||0;u.ticks=Math.max(0,Math.min(4,old+n));u.atk+=u.ticks-old;},
 postpone(u,n){if(!u||!this.sourceOnField(u.id)||u.kind!=='unit'||u.state!=='ready')return false;const cooling=u.charges===0&&Number.isFinite(u.rechargeAt)&&u.rechargeAt>this.now;const until=(cooling?u.rechargeAt:this.now)+n;this.events=this.events.filter(e=>e.source.id!==u.id);u.charges=0;u.rechargeAt=until;this.log(this.c.cards[u.key].short+'延后攻击 '+n+'s');return true;},
 spellControlTarget(o,id,n){const t=this.sourceOnField(id);if(!t||t.owner===o)return;if(t.state==='deploying')this.delayControl(o,t,n);else this.postpone(t,n);},
 play(o,id,target,slot){const ok=baseSpell.play.call(this,o,id,target,slot);if(ok){const u=this.sourceOnField(id);if(u.key==='borrowed')this.controlOffer(u,'borrowed1');if(u.kind==='unit')for(const s of this.p[1-o].grave.filter(x=>x.key==='delaynote'))this.controlOffer(s,'delaynote2',{targetId:id});}return ok;},
 resolve(u){if(['delaynote','ceasefire','archive','seal'].includes(u.key)){u.state='resolving';this.controlOffer(u,u.key+'1');if(!this.choices.some(c=>c.sourceId===u.id))this.sendGrave(u);return;}baseSpell.resolve.call(this,u);if(u.key==='recorder'&&u.state==='ready')this.controlOffer(u,'recorder1');},
 choiceOptions(c){if(this.c.cards[c.key]?.faction!=='spellchronicle')return baseSpell.choiceOptions.call(this,c);const u=this.controlSource(c.sourceId);if(!u||c.turn!==this.turn||c.until<this.now||this.used.has(this.controlUsage(c)))return[];const o=c.owner,p=this.p[o],label=x=>this.c.cards[x.key].short+' #'+x.id,opts=xs=>xs.map(x=>({value:x.id,targetId:x.id,label:label(x)})),enemy=this.p[1-o].board.filter(x=>x?.kind==='unit'&&x.hp>0),pairs=xs=>opts(xs).concat(xs.flatMap((a,i)=>xs.slice(i+1).map(b=>({value:a.id*1000000+b.id,targetId:a.id,secondId:b.id,label:label(a)+' ＋ '+label(b)}))));
 switch(c.code){
 case'delaynote1':return opts(enemy);
 case'delaynote2':return p.grave.includes(u)?opts(enemy.filter(x=>x.id===c.data.targetId&&x.state==='deploying')):[];
 case'ceasefire1':return pairs(enemy.filter(x=>x.state==='ready'));
 case'ceasefire2':return p.grave.includes(u)&&this.events.some(e=>e.id===c.data.eventId)?p.grave.filter(x=>this.isTimeSpell(x)&&x.id!==u.id).map(x=>({value:x.id,costId:x.id,eventId:c.data.eventId,label:'另除外 '+label(x)+'，取消攻击'})):[];
 case'borrowed1':return this.pendingTimeSpells(o).filter(x=>x.id!==u.id).flatMap(a=>enemy.map(b=>({value:a.id*1000000+b.id,ownId:a.id,targetId:b.id,label:label(a)+'部署+3s → '+label(b)})));
 case'borrowed2':return opts(this.pendingTimeSpells(o));
 case'archive1':return opts(p.grave.filter(x=>this.isTimeSpell(x)&&x.key!=='archive'));
 case'archive2':return p.grave.includes(u)?opts(this.exiled.filter(x=>x.owner===o&&this.isTimeSpell(x)&&x.key!=='archive')):[];
 case'seal1':return pairs(enemy);
 case'seal2':return opts(enemy.filter(x=>x.state==='ready'));
 case'recorder1':return opts(p.deck.filter(x=>this.isTimeSpell(x)));
 case'recorder3':return this.spellEndPending&&this.sourceOnField(u.id)&&u.state==='ready'&&(u.ticks||0)>=2&&p.hand.length<this.c.handLimit?opts(this.pendingTimeSpells(o)):[];
 }return[];},
 choose(o,id,value){const c=this.choices.find(x=>x.id===id&&x.owner===o);if(!c||this.c.cards[c.key]?.faction!=='spellchronicle')return baseSpell.choose.call(this,o,id,value);if(!this.running||this.ended)return false;const option=this.choiceOptions(c).find(x=>x.value===value),u=this.controlSource(c.sourceId);if(!option)return false;this.used.add(this.controlUsage(c));this.choices=this.choices.filter(x=>x.id!==id);
 if(c.code==='recorder3'){const t=this.sourceOnField(option.targetId);this.changeTicks(u,-2);this.detach(t);t.state='hand';this.p[o].hand.push(t);this.log('记录者保护「'+this.c.cards[t.key].short+'」回手，代替回合结束除外');}
 else {if(['delaynote2','archive2','ceasefire2'].includes(c.code))this.banish(u);if(c.code==='ceasefire2')this.banish(this.controlSource(option.costId));this.activate(u,c.code,option);}this.drain();return true;},
 resolveEffect(e){if(this.c.cards[e.key]?.faction!=='spellchronicle')return baseSpell.resolveEffect.call(this,e);const o=e.owner,u=this.sourceOnField(e.sourceId),d=e.data,t=this.sourceOnField(d.targetId);this.log('结算「'+this.c.cards[e.key].short+'」'+e.code.slice(-1));switch(e.code){
 case'delaynote1':if(t?.state==='deploying')this.delayControl(o,t,4);else this.postpone(t,3);break;
 case'delaynote2':this.delayControl(o,t,2);break;
 case'ceasefire1':this.postpone(t,3);if(d.secondId)this.postpone(this.sourceOnField(d.secondId),3);break;
 case'ceasefire2':this.events=this.events.filter(a=>a.id!==d.eventId);break;
 case'borrowed1':{const own=this.sourceOnField(d.ownId);if(own?.state==='deploying'&&this.isTimeSpell(own)){own.readyAt+=3;this.spellControlTarget(o,d.targetId,3);}break;}
 case'borrowed2':if(t?.state==='deploying'&&this.isTimeSpell(t))t.readyAt=Math.max(this.now,t.readyAt-2);break;
 case'archive1':this.recoverControl(o,d.targetId,'grave');break;
 case'archive2':if(this.recoverControl(o,d.targetId,'exiled'))this.p[o].hand.find(x=>x.id===d.targetId).noDeployTurn=this.turn;break;
 case'seal1':this.spellControlTarget(o,d.targetId,5);if(d.secondId)this.spellControlTarget(o,d.secondId,5);break;
 case'seal2':this.postpone(t,2);this.draw(o);break;
 case'recorder1':{const card=this.p[o].deck.find(x=>x.id===d.targetId);if(card)this.search(o,card.key,'终刻记录者',card.id);break;}
 case'recorder2':if(u?.state==='ready')this.changeTicks(u,1);break;
 }if(['delaynote1','ceasefire1','archive1','seal1'].includes(e.code)&&u)this.sendGrave(u);},
 clean(){baseSpell.clean.call(this);for(const u of this.field().filter(x=>['delaynote','ceasefire','archive','seal'].includes(x.key)&&x.state==='resolving'))if(!this.choices.some(c=>c.sourceId===u.id)&&!this.effects.some(e=>e.sourceId===u.id))this.sendGrave(u);},
 skip(o,id){const c=this.choices.find(c=>c.owner===o&&c.id===id);baseSpell.skip.call(this,o,id);if(c&&['delaynote1','ceasefire1','archive1','seal1'].includes(c.code)){const u=this.sourceOnField(c.sourceId);if(u)this.sendGrave(u);}},
 attack(o,id,target){const ok=baseSpell.attack.call(this,o,id,target);if(ok){const e=this.events[this.events.length-1];for(const s of this.p[1-o].grave.filter(x=>x.key==='ceasefire'))this.controlOffer(s,'ceasefire2',{eventId:e.id});}return ok;},
 sendGrave(u){const from=!!u&&!!this.sourceOnField(u.id),listeners=from&&this.isTimeSpell(u)?this.recorders(u.owner):[];if(u?.key==='recorder'&&from)this.changeTicks(u,-4);baseSpell.sendGrave.call(this,u);if(from&&u.key==='borrowed')this.controlOffer(u,'borrowed2');for(const r of listeners)this.activate(r,'recorder2');},
 banish(u,listeners){const from=!!u&&!!this.sourceOnField(u.id),closing=this.closing,rs=from&&this.isTimeSpell(u)?this.recorders(u.owner):[];if(u?.key==='recorder'&&from)this.changeTicks(u,-4);baseSpell.banish.call(this,u,listeners);if(!u)return;for(const r of rs)this.activate(r,'recorder2');if(from&&closing){if(u.key==='seal')this.controlOffer(this.controlSource(u.id),'seal2');if(this.isTimeSpell(u))for(const a of this.p[u.owner].grave.filter(x=>x.key==='archive'))this.controlOffer(a,'archive2');}},
 endTurn(){if(!this.spellEndPending){this.spellEndPending=true;for(const o of [this.active,1-this.active])for(const r of this.recorders(o))this.controlOffer(r,'recorder3');}
 for(const c of [...this.choices].filter(x=>x.code==='recorder3'&&(x.owner===0?this.c.aiVsAi:this.c.bot))){const opt=this.choiceOptions(c)[0];if(opt)this.choose(c.owner,c.id,opt.value);else this.skip(c.owner,c.id);}
 if(this.choices.some(c=>c.code==='recorder3'&&this.choiceOptions(c).length)){this.prepareTriggerChoice();return;}
 this.spellEndPending=false;baseSpell.endTurn.call(this);
 },
 confirmTriggers(o,selections){const ok=baseSpell.confirmTriggers.call(this,o,selections);if(ok&&this.spellEndPending&&!this.choices.some(c=>c.code==='recorder3')){this.endTurn();this.prepareEffectOrder();}return ok;},
 tick(dt){if(this.spellEndPending&&this.running){this.endTurn();if(this.spellEndPending||this.prepareEffectOrder())return;}return baseSpell.tick.call(this,dt);},
 bounce(u,lock=false){const ok=baseSpell.bounce.call(this,u,lock);if(ok&&u.key==='recorder')u.ticks=0;return ok;},
 aiPlan(o,key){if(this.c.cards[key]?.faction!=='spellchronicle')return baseSpell.aiPlan.call(this,o,key);const budget=this.turnEndsAt-this.now,enemy=this.p[1-o].board.filter(x=>x?.kind==='unit'),ready=enemy.filter(x=>x.state==='ready');if(key==='recorder')return{score:budget>=6*this.c.deployScale?12:-100};if(key==='borrowed')return{score:this.pendingTimeSpells(o).length&&enemy.length?8:-100};if(key==='archive')return{score:this.p[o].grave.some(x=>this.isTimeSpell(x)&&x.key!=='archive')?8:-100};if(key==='ceasefire')return{score:ready.length?7:-20};return{score:enemy.length?8:-10};},
 bot(o){if(!this.running||this.ended)return;for(const c of [...this.choices].filter(x=>x.owner===o&&this.c.cards[x.key]?.faction==='spellchronicle')){const options=this.choiceOptions(c),pick=options.find(x=>x.secondId)||options[0];if(pick)this.choose(o,c.id,pick.value);else this.skip(o,c.id);}return baseSpell.bot.call(this,o);}
});
