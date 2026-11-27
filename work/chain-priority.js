// An interactive chain is selected and ordered by the turn player, then the opponent.
const chainBase={};for(const k of ['prepareTriggerChoice','prepareEffectOrder','confirmTriggers','confirmEffectOrder','choiceOptions','choose'])chainBase[k]=Game.prototype[k];
Object.assign(Game.prototype,{
 chainRevision(){return Math.max(0,...this.effects.map(e=>e.id));},
 chainFreeOffers(owner){
  const add=(u,n,method)=>{if(this.choices.some(c=>c.owner===owner&&c.sourceId===u.id&&c.code===u.key+n))return;const c={id:this.id(),owner,sourceId:u.id,key:u.key,code:u.key+n,turn:this.turn,until:this.now+this.c.choiceWindow,freeResponse:{method,n},multiSelect:method==='graveAbility'?5:0};if(this.choiceOptions(c).length)this.choices.push(c);};
  for(const u of this.p[owner].hand){if(u.key==='bulwark'&&owner!==this.active&&this.canUse(u,1,'name'))add(u,1,'handAbility');if(['ember','echo'].includes(u.key)&&owner===this.active&&this.canUse(u,2,'name'))add(u,2,'handAbility');}
  for(const u of this.p[owner].board.filter(Boolean))for(const n of [1,2,3])if(this.canAbility(u,n))add(u,n,'useAbility');
  const r=this.p[owner].grave.find(u=>u.key==='reignite'&&this.reigniteOptions(owner,u.id).length>=5);if(r)add(r,2,'graveAbility');
 },
 choiceOptions(c){if(!c.freeResponse)return chainBase.choiceOptions.call(this,c);if(c.turn!==this.turn||c.until<this.now)return[];const u=this.locate(c.sourceId)?.u,o=c.owner,n=c.freeResponse.n;if(!u||u.owner!==o)return[];
  if(c.freeResponse.method==='graveAbility')return this.reigniteOptions(o,u.id).map(t=>({value:t.id,label:this.c.cards[t.key].short+' #'+t.id+(t.id===u.id?'（发动时除外）':'')}));
  if(c.freeResponse.method==='handAbility')return this.p[o].hand.includes(u)&&this.canUse(u,n,'name')&&(u.key==='bulwark'?o!==this.active:o===this.active)?[{value:u.id,label:'送入墓地，发动'+this.c.cards[u.key].short+n}]:[];
  if(!this.canAbility(u,n))return[];const ts=this.abilityTargets(u,n);return ts.length?ts.map(t=>({value:t.id,label:t.label||this.c.cards[t.key]?.short+' #'+t.id})):[{value:0,label:'发动此效果'}];
 },
 choose(o,id,value){const c=this.choices.find(c=>c.id===id&&c.owner===o);if(!c?.freeResponse)return chainBase.choose.call(this,o,id,value);if(!this.running||this.ended)return false;const opts=this.choiceOptions(c);if(c.multiSelect){if(!Array.isArray(value)||value.length!==c.multiSelect||new Set(value).size!==value.length||!value.every(id=>opts.some(x=>x.value===id)))return false;}else if(!opts.some(x=>x.value===value))return false;
  const f=c.freeResponse,ok=f.method==='handAbility'?this.handAbility(o,c.sourceId):f.method==='graveAbility'?this.graveAbility(o,c.sourceId,f.n,value):this.useAbility(o,c.sourceId,f.n,value||undefined);if(ok)this.choices=this.choices.filter(x=>x.id!==id);return ok;
 },
 prepareTriggerChoice(){if(this.confirmingTriggers||this.ended)return false;if(this.interactiveTriggers||this.chainWindow)return this.advanceChain();return chainBase.prepareTriggerChoice.call(this);},
 prepareEffectOrder(){if(this.confirmingTriggers||this.ended)return false;if(this.interactiveTriggers||this.chainWindow)return this.advanceChain();return chainBase.prepareEffectOrder.call(this);},
 advanceChain(){
  if(this.confirmingTriggers||this.ended)return false;if(this.triggerRequest||this.orderRequest)return true;
  if(!this.chainWindow){if(!this.effects.some(e=>!e.responseSealed)&&!this.choices.some(c=>!c.freeResponse&&this.choiceOptions(c).length))return false;this.chainWindow={id:this.id(),owners:[this.active,1-this.active],index:0,stage:'offer',order:[],seen:{},offered:false};}
  const w=this.chainWindow;
  for(let guard=0;guard<100;guard++){
   const owner=w.owners[w.index],ai=owner===0?this.c.aiVsAi:this.c.bot;
   if(w.stage==='offer'){
    if(!w.offered){if(this.effects.some(e=>!e.responseSealed)&&(w.seen[owner]??-1)<this.chainRevision())this.chainFreeOffers(owner);w.offered=true;}
    const choices=this.choices.filter(c=>c.owner===owner&&this.choiceOptions(c).length);
    if(choices.length){
     if(!ai){this.triggerRequest={owner,ids:choices.map(c=>c.id),chain:true};this.running=false;this.acc=0;return true;}
     this.confirmingTriggers=true;this.running=true;
     try{for(const c of choices){const opts=this.choiceOptions(c);let pick=opts[0];if(c.code==='breaker3')pick=opts.find(x=>this.effects.find(e=>e.id===x.value)?.owner!==owner);if(c.freeResponse&&c.code!=='bulwark1')pick=null;if(c.code==='bulwark1'&&!this.p[1-owner].board.some(u=>u?.kind==='unit'&&u.state==='ready'))pick=null;if(pick)this.choose(owner,c.id,c.multiSelect?opts.slice(0,c.multiSelect).map(x=>x.value):pick.value);this.skip(owner,c.id);}}finally{this.confirmingTriggers=false;}
     continue;
    }
    w.stage='order';
   }
   const effects=this.effects.filter(e=>!e.responseSealed&&e.owner===owner&&!w.order.includes(e.id));
   if(effects.length){const ids=effects.map(e=>e.id);if(!ai){this.orderRequest={owner,ids,chain:true,createdAt:this.now};this.running=false;this.acc=0;return true;}w.order.push(...ids);}
   w.seen[owner]=this.chainRevision();w.index++;w.stage='offer';w.offered=false;
   if(w.index<2)continue;
   const unseen=w.owners.some(o=>(w.seen[o]??-1)<this.chainRevision()||this.choices.some(c=>c.owner===o&&this.choiceOptions(c).length));
   if(unseen){w.index=0;continue;}
   const ordered=w.order.map(id=>this.effects.find(e=>e.id===id)).filter(Boolean),at=Math.max(this.now+this.c.responseWindow,...ordered.map(e=>e.at));
   ordered.forEach((e,i)=>Object.assign(e,{at,orderConfirmed:true,responseSealed:true,chainId:w.id,chainRank:ordered.length-1-i,chainLink:i+1}));
   this.choices=this.choices.filter(c=>!c.freeResponse);this.chainWindow=null;this.running=!this.roundPausePending;this.acc=0;
   if(ordered.length)this.log('完整连锁（后发动先结算）：'+[...ordered].reverse().map(e=>this.p[e.owner].name+' '+this.c.cards[e.key].short+' '+e.code).join(' → '));
   return false;
  }
  throw Error('连锁选择未能收敛');
 },
 confirmTriggers(owner,selections){if(!this.triggerRequest?.chain)return chainBase.confirmTriggers.call(this,owner,selections);const r=this.triggerRequest;
  if(owner!==r.owner||!Array.isArray(selections)||new Set(selections.map(s=>s.id)).size!==selections.length||selections.some(s=>!r.ids.includes(s.id)))return false;
  const trial=Object.assign(Object.create(Game.prototype),JSON.parse(JSON.stringify(this)));trial.used=new Set(this.used);trial.graveLedger[trial.turn]=trial.graveCount;trial.confirmingTriggers=true;trial.running=true;trial.triggerRequest=null;
  for(const s of selections)if(!trial.choose(owner,s.id,s.value))return false;for(const id of r.ids)trial.skip(owner,id);
  trial.confirmingTriggers=false;trial.acc=0;Object.assign(this,trial);this.clean();this.advanceChain();return true;
 },
 confirmEffectOrder(owner,ids){if(!this.orderRequest?.chain)return chainBase.confirmEffectOrder.call(this,owner,ids);const r=this.orderRequest;
  if(owner!==r.owner||!Array.isArray(ids)||ids.length!==r.ids.length||new Set(ids).size!==ids.length||ids.some(id=>!r.ids.includes(id)||!this.effects.some(e=>e.id===id)))return false;
  this.chainWindow.order.push(...ids);this.orderRequest=null;this.acc=0;this.advanceChain();return true;
 }
});
