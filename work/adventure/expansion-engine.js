const expBase={};for(const k of ['resolve','resolveEffect','choiceOptions','choose','sendGrave','banish','bounce','onCardReturned','endTurn','bot','aiPlan','aiMillScore','clean'])expBase[k]=Game.prototype[k];
const EXP_IDS=new Set(['siegewalker','fracture','meshling','weaveanchor','weaveloom','weaveseed','lantern','broker','wayfarer','sundial','cinderkeeper','ashvessel','soulkiln','ashharvester','relayrider','quartermaster','rearguard','snowdispatch']);
Object.assign(Game.prototype,{
 clean(){expBase.clean.call(this);for(const u of this.field().filter(x=>EXP_IDS.has(x.key)&&x.kind==='spell'&&x.state==='resolving'))if(!this.choices.some(c=>c.sourceId===u.id)&&!this.effects.some(e=>e.sourceId===u.id))this.sendGrave(u);},
 aiMillScore(o,u){if(u.key==='ashvessel')return this.canUse(u,1,'name')&&this.p[o].grave.some(x=>x.kind==='spell'&&this.isEmberCard(x))&&this.p[o].hand.length<this.c.handLimit?11:1;if(u.key==='cinderkeeper')return this.canUse(u,2,'name')&&this.p[o].hp<this.p[o].maxHp?4:0;if(u.key==='ashharvester')return -3;return expBase.aiMillScore.call(this,o,u);},
 expAuto(u,n,data={}){if(n===1&&['weaveanchor','rearguard','lantern','siegewalker'].includes(u.key)||u.key==='lantern'&&n===2){this.activate(u,u.key+n,data);return;}if(!this.canUse(u,n,'name'))return;this.spend(u,n,'name');this.activate(u,u.key+n,data);},
 expOffer(u,n){return this.controlOffer(u,u.key+n);},
 expLongest(o,amount,except){const t=this.p[o].board.filter(x=>x?.state==='deploying'&&x.id!==except).sort((a,b)=>b.readyAt-a.readyAt||a.id-b.id)[0];if(t)t.readyAt=Math.max(this.now,t.readyAt-amount);},
 resolve(u){const observers=this.p[u.owner].board.filter(x=>x?.key==='meshling'&&x.id!==u.id&&x.state==='ready');if(!EXP_IDS.has(u.key))expBase.resolve.call(this,u);else if(u.kind==='unit'){expBase.resolve.call(this,u);if(['meshling','weaveseed','wayfarer','cinderkeeper','ashharvester','relayrider','quartermaster'].includes(u.key))this.expOffer(u,1);else this.expAuto(u,1);}else{u.state='resolving';if(['broker','snowdispatch','fracture'].includes(u.key))this.expOffer(u,1);else if(u.key==='soulkiln')this.expOffer(u,2);else this.expAuto(u,1);if(!this.choices.some(c=>c.sourceId===u.id)&&!this.effects.some(e=>e.sourceId===u.id))this.sendGrave(u);}for(const m of observers)if(this.sourceOnField(m.id))this.expAuto(m,2);},
 choiceOptions(c){if(!EXP_IDS.has(c.key))return expBase.choiceOptions.call(this,c);const u=this.controlSource(c.sourceId),p=this.p[c.owner];if(!u||c.turn!==this.turn||c.until<this.now||this.used.has(this.controlUsage(c)))return[];const opts=a=>a.map(t=>({value:t.id,targetId:t.id,label:this.c.cards[t.key].short+' #'+t.id}));switch(c.code){
 case'fracture1':return opts(this.p[1-c.owner].board.filter(x=>x?.kind==='unit'));
 case'meshling1':return opts(p.board.filter(x=>x?.state==='deploying'&&x.id!==u.id));
 case'weaveseed1':return p.hand.length<this.c.handLimit?opts(p.grave.filter(x=>x.kind==='unit'&&this.c.cards[x.key].faction==='weave'&&this.c.cards[x.key].deploy<=7)):[];
 case'broker1':return opts(p.hand);
 case'wayfarer1':return opts(p.grave.filter(x=>x.kind==='unit'&&this.c.cards[x.key].atk<=2));
 case'cinderkeeper1':case'soulkiln2':return opts(p.deck.filter(x=>x.kind==='unit'&&this.isEmberCard(x)));
 case'ashvessel1':return p.grave.includes(u)&&p.hand.length<this.c.handLimit?opts(p.grave.filter(x=>x.kind==='spell'&&this.isEmberCard(x))):[];
 case'ashharvester1':return opts(this.exiled.filter(x=>x.owner===c.owner&&this.isEmberCard(x)));
 case'relayrider1':case'snowdispatch1':return opts(p.board.filter(x=>x?.kind==='unit'&&x.state==='ready'&&x.id!==u.id&&this.canBounce(x)));
 case'quartermaster1':return opts(p.hand.filter(x=>x.kind==='unit'&&this.c.cards[x.key].faction==='garrison'));
 case'snowdispatch2':return p.grave.includes(u)&&p.hand.length<this.c.handLimit?opts(p.grave.filter(x=>x.kind==='unit'&&this.c.cards[x.key].faction==='garrison')):[];
 }return[];},
 choose(o,id,value){const c=this.choices.find(x=>x.id===id&&x.owner===o);if(!c||!EXP_IDS.has(c.key))return expBase.choose.call(this,o,id,value);if(!this.running||this.ended)return false;const option=this.choiceOptions(c).find(x=>x.value===value),u=this.controlSource(c.sourceId);if(!option||!u)return false;this.used.add(this.controlUsage(c));this.choices=this.choices.filter(x=>x.id!==id);if(c.code==='broker1')this.sendGrave(this.p[o].hand.find(x=>x.id===value));if(['ashvessel1','snowdispatch2'].includes(c.code))this.banish(u);this.activate(u,c.code,option);this.drain();return true;},
 resolveEffect(e){if(!EXP_IDS.has(e.key))return expBase.resolveEffect.call(this,e);const o=e.owner,p=this.p[o],u=this.sourceOnField(e.sourceId),t=this.controlSource(e.data.targetId);this.log(this.c.cards[e.key].short+' '+e.code.slice(-1));switch(e.code){
 case'siegewalker1':if(u&&this.graveCount[o]>0)u.shield=(u.shield||0)+2;break;
 case'siegewalker2':this.damage(this.p[1-o],2);break;
 case'fracture1':if(t?.owner===1-o&&this.sourceOnField(t.id)&&t.kind==='unit'){this.damage(t,4);if(t.hp>0&&t.state==='deploying')t.readyAt+=2;}break;
 case'meshling1':if(t?.owner===o&&this.sourceOnField(t.id)&&t.state==='deploying')t.readyAt=Math.max(this.now,t.readyAt-2);break;
 case'meshling2':if(u){u.hp++;u.maxHp++;}break;
 case'weaveanchor1':case'rearguard1':if(u)u.shield=(u.shield||0)+2;break;
 case'weaveanchor2':case'weaveloom2':p.hp=Math.min(p.maxHp,p.hp+2);break;
 case'weaveloom1':this.draw(o);this.expLongest(o,2,e.sourceId);break;
 case'weaveseed1':case'ashvessel1':case'snowdispatch2':this.recoverControl(o,e.data.targetId,'grave');break;
 case'weaveseed2':case'lantern1':case'wayfarer2':case'sundial2':case'relayrider2':this.draw(o);break;
 case'lantern2':if(u?.state==='ready')u.shield=(u.shield||0)+1;break;
 case'broker1':this.draw(o);this.draw(o);break;
 case'wayfarer1':if(t?.owner===o&&this.locate(t.id)?.zone==='grave'){this.detach(t);p.deck.push({id:t.id,owner:o,key:t.key,kind:t.kind,state:'deck'});p.hp=Math.min(p.maxHp,p.hp+2);}break;
 case'sundial1':for(const x of p.board.filter(x=>x?.state==='deploying'&&x.id!==e.sourceId))x.readyAt=Math.max(this.now,x.readyAt-1);this.draw(o);break;
 case'cinderkeeper1':case'soulkiln2':this.moveDeckGrave(o,e.data.targetId);break;
 case'cinderkeeper2':p.hp=Math.min(p.maxHp,p.hp+1);break;
 case'ashvessel2':this.expLongest(o,2);break;
 case'soulkiln1':this.damage(this.p[1-o],1);break;
 case'ashharvester1':if(t?.owner===o&&this.exiled.some(x=>x.id===t.id)){this.exiled=this.exiled.filter(x=>x.id!==t.id);p.deck.push({id:t.id,owner:o,key:t.key,kind:t.kind,state:'deck'});if(u){u.atk++;u.hp++;u.maxHp++;}p.hp=Math.min(p.maxHp,p.hp+2);}break;
 case'ashharvester2':if(u)u.atk++;break;
 case'relayrider1':if(t?.owner===o&&t.state==='ready'&&this.sourceOnField(t.id))this.bounce(t);break;
 case'quartermaster1':if(t&&p.hand.includes(t))t.nextDeployDiscount=(t.nextDeployDiscount||0)+2;break;
 case'quartermaster2':for(const x of p.board.filter(x=>x?.kind==='unit'))x.shield=(x.shield||0)+1;break;
 case'rearguard2':p.hp=Math.min(p.maxHp,p.hp+3);break;
 case'snowdispatch1':if(t?.owner===o&&t.state==='ready'&&this.sourceOnField(t.id)&&this.bounce(t))this.expLongest(o,3);break;
 }if(u?.kind==='spell'&&u.state==='resolving'&&!this.choices.some(c=>c.sourceId===u.id))this.sendGrave(u);},
 sendGrave(u){if(!u)return;const already=this.locate(u.id)?.zone==='grave',from=!!this.sourceOnField(u.id),watch=this.p[u.owner].board.filter(x=>x&&x.id!==u.id&&((x.key==='soulkiln'&&x.state==='deploying')||(x.key==='ashharvester'&&x.state==='ready')));const result=expBase.sendGrave.call(this,u);if(already||this.locate(u.id)?.zone!=='grave')return result;if(u.key==='cinderkeeper')this.expAuto(u,2);if(u.key==='ashvessel')this.expOffer(u,1);if(u.key==='wayfarer'&&from)this.expAuto(u,2);if(u.kind==='unit')for(const x of watch)if(this.sourceOnField(x.id))this.expAuto(x,x.key==='soulkiln'?1:2);return result;},
 banish(u,listeners){if(!u)return;const closing=this.closing,watch=this.p[u.owner].board.filter(x=>x?.key==='weaveanchor'&&x.id!==u.id&&x.state==='ready');const result=expBase.banish.call(this,u,listeners);if(u.key==='ashvessel'||u.key==='weaveseed'||closing&&['weaveloom','sundial','siegewalker'].includes(u.key))this.expAuto(u,2);if(u.kind==='unit')for(const x of watch)if(this.sourceOnField(x.id))this.expAuto(x,2);return result;},
 bounce(u,...args){const prev=this.expReturning;this.expReturning=u?.id;try{return expBase.bounce.call(this,u,...args);}finally{this.expReturning=prev;}},
 onCardReturned(u){expBase.onCardReturned.call(this,u);if(this.expReturning!==u.id)return;if(['relayrider','rearguard'].includes(u.key))this.expAuto(u,2);for(const x of this.p[u.owner].board.filter(x=>x?.key==='quartermaster'&&x.id!==u.id))this.expAuto(x,2);if(u.kind==='unit')for(const x of this.p[u.owner].grave.filter(x=>x.key==='snowdispatch'))this.expOffer(x,2);},
 endTurn(){const before=this.turn,result=expBase.endTurn.call(this);if(this.turn!==before)for(const x of this.p[this.active].board.filter(x=>x?.key==='lantern'&&x.state==='ready'))this.expAuto(x,2);return result;},
 bot(o){if(!this.running||this.ended)return;for(const c of [...this.choices].filter(c=>c.owner===o&&EXP_IDS.has(c.key))){let opts=this.choiceOptions(c);if(['relayrider1','snowdispatch1'].includes(c.code))opts=opts.filter(x=>{const t=this.sourceOnField(x.targetId);return t&&(t.hp<t.maxHp||['vanguard','medic','bulwark'].includes(t.key)||t.key==='rearguard'&&this.p[o].hp<=this.p[o].maxHp-3||t.key==='relayrider'&&this.p[o].hand.length<this.c.handLimit-1&&this.p[o].deck.length>0);});if(opts.length){opts.sort((a,b)=>{const val=x=>{const t=this.controlSource(x.targetId);if(['ashvessel1','snowdispatch2','weaveseed1'].includes(c.code))return this.aiPlan(o,t.key).score; if(c.code==='meshling1'){const left=this.remaining(t),budget=this.turnEndsAt-this.now;return(left>budget&&left-2<=budget?20:0)+left;}if(c.code==='fracture1')return (t.hp<=4?20:0)+t.atk; if(['cinderkeeper1','soulkiln2'].includes(c.code))return this.aiMillScore(o,t);if(c.code==='broker1')return ['ashvessel','cinderkeeper','sacrifice','rebirth'].includes(t.key)?20:-this.c.cards[t.key].deploy;return this.c.cards[t.key].atk||this.c.cards[t.key].deploy;};return val(b)-val(a);});this.choose(o,c.id,opts[0].value);}else this.skip(o,c.id);}return expBase.bot.call(this,o);},
 aiPlan(o,key){if(!EXP_IDS.has(key))return expBase.aiPlan.call(this,o,key);const d=this.c.cards[key],p=this.p[o],budget=this.turnEndsAt-this.now,fit=d.deploy*this.c.deployScale<=budget;if(!fit&&!['weaveseed','weaveloom','sundial','siegewalker'].includes(key))return{score:-100};return{score:d.kind==='unit'?(fit?7+d.atk*.7:1):key==='fracture'?(this.p[1-o].board.some(x=>x?.kind==='unit')?12:-100):key==='broker'?(p.hand.length>2?5:-100):key==='snowdispatch'?(p.board.some(x=>x?.state==='ready'&&x.kind==='unit')?6:-100):6};}
});
