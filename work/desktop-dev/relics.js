(function(root){
'use strict';
const DATA={
 core:{name:'未熄的结点',en:'Undying Node',icon:'◈',text:'每场战斗胜利后回复3点生命。',english:'After each victory, heal 3 HP.',starter:true},
 ember:{name:'拾灰骨匣',en:'Ash Reliquary',icon:'♨',text:'每回合首次有己方怪物送墓时，对敌方角色造成1点伤害。',english:'The first friendly monster sent to the graveyard each turn deals 1 damage to the enemy hero.'},
 return:{name:'雪线归队扣',en:'Rally Clasp',icon:'↩',text:'每回合首次有己方卡牌从场上回到手牌时，抽1张牌。手牌已满则不抽。',english:'The first friendly card returned from the field to hand each turn draws 1 card, if your hand has space.'},
 dream:{name:'梦御制残印',en:'Dreamward Seal',icon:'◉',text:'每回合首次将对己方角色造成正数伤害时，该次伤害减少2，最低0。完全免疫的伤害不消耗次数。',english:'Reduce the first positive hit to your hero each turn by 2, to a minimum of 0. Fully prevented hits do not consume this.'},
 banner:{name:'断桥军旗',en:'Broken Bridge Banner',icon:'⚑',text:'每个己方回合，首只登场的己方怪物生命及生命上限增加2。离场后重置。',english:'The first friendly monster to arrive on each of your turns gains 2 current and maximum HP. Resets on leaving the field.'},
 exile:{name:'散逸收集瓶',en:'Dissipation Flask',icon:'◇',text:'每回合首次有己方怪物除外时，己方角色回复2点生命。',english:'The first friendly monster banished each turn heals your hero by 2.'},
 sketch:{name:'预绘符片',en:'Prepared Glyph',icon:'⌁',text:'每个己方回合首次从手牌部署魔法时，其剩余部署时间减少1秒，最低0.1秒。',english:'The first spell deployed from hand on each of your turns has its remaining deployment reduced by 1s, to a minimum of 0.1s.'},
 clock:{name:'断流沙漏',en:'Severed Hourglass',icon:'⌛',text:'每个己方回合开始时，当前回合延长2秒。不会延长整场对局时限。',english:'At the start of each of your turns, extend that turn by 2s. Does not extend the match timer.'},
 coin:{name:'行商旧契',en:'Merchant Covenant',icon:'¤',text:'每场战斗胜利后额外获得8结晶。',english:'Gain 8 additional crystals after each victory.'}
};
const normalize=ids=>[...new Set((Array.isArray(ids)?ids:[]).filter(k=>Object.hasOwn(DATA,k)))];
function install(Game){if(Game.prototype.relicOnce)return;
 const p=Game.prototype;
 p.relicOnce=function(k){if(!this.campaignId||!this.relics?.includes(k))return false;this.relicUsed??={};if(this.relicUsed[k]===this.turn)return false;this.relicUsed[k]=this.turn;return true;};
 p.relicLog=function(k){const en=this.p[0].name==='You';this.log((en?'Relic · ':'遗物 · ')+(en?DATA[k].en:DATA[k].name));};
 const wrap=(key,fn)=>{const base=p[key];p[key]=function(...args){return fn.call(this,base,args);};};
 wrap('sendGrave',function(base,args){const u=args[0],before=u&&this.locate(u.id)?.zone;const out=base.apply(this,args);if(u?.owner===0&&u.kind==='unit'&&before!=='grave'&&this.locate(u.id)?.zone==='grave'&&this.relicOnce('ember')){this.relicLog('ember');this.damage(this.p[1],1);}return out;});
 wrap('bounce',function(base,args){const u=args[0],from=u&&this.locate(u.id)?.zone;const out=base.apply(this,args);if(out&&from==='board'&&u.owner===0&&this.relicOnce('return')){this.draw(0);this.relicLog('return');}return out;});
 wrap('banish',function(base,args){const u=args[0],wasExiled=u&&this.exiled.some(x=>x.id===u.id);const out=base.apply(this,args);if(u?.owner===0&&u.kind==='unit'&&!wasExiled&&this.exiled.some(x=>x.id===u.id)&&this.relicOnce('exile')){this.p[0].hp=Math.min(this.p[0].maxHp,this.p[0].hp+2);this.relicLog('exile');}return out;});
 wrap('damage',function(base,[target,n,...rest]){if(target===this.p[0]&&n>0&&this.turn>=(target.guardUntilTurn||0)&&this.relicOnce('dream')){n=Math.max(0,n-2);this.relicLog('dream');}return base.call(this,target,n,...rest);});
 wrap('resolve',function(base,[u]){const pending=u?.state==='deploying';const out=base.call(this,u);if(pending&&u.owner===0&&u.kind==='unit'&&u.state==='ready'&&this.active===0&&this.relicOnce('banner')){u.hp+=2;u.maxHp+=2;this.relicLog('banner');}return out;});
 wrap('play',function(base,args){const u=this.p[args[0]]?.hand.find(x=>x.id===args[1]);const out=base.apply(this,args);if(out&&u?.owner===0&&u.kind==='spell'&&u.state==='deploying'&&this.relicOnce('sketch')){u.readyAt=Math.max(this.now+.1,u.readyAt-1);this.relicLog('sketch');}return out;});
 wrap('endTurn',function(base,args){const turn=this.turn;const out=base.apply(this,args);if(this.turn!==turn&&this.active===0&&this.relicOnce('clock')){this.turnEndsAt+=2;this.relicLog('clock');}return out;});
}
function attach(g,ids){g.relics=normalize(ids);g.relicUsed={};if(g.active===0&&g.relicOnce('clock')){g.turnEndsAt+=2;g.relicLog('clock');}return g;}
function migrate(r){r.relics=normalize(r.relics===undefined?['core']:r.relics);if(r.relicOffer)r.relicOffer=normalize(r.relicOffer).filter(k=>!r.relics.includes(k));return r;}
function installCampaign(C,{chestRelicsOnly=false}={}){
 const rng=r=>{r.rng=(Math.imul(r.rng,1664525)+1013904223)>>>0;return r.rng/4294967296;};
 function sample(r,n,exclude=[]){
  const endless=r.mode==='endless';
  const pool=Object.keys(DATA).filter(k=>{
   const item=DATA[k];
   return !item.starter&&(!item.campaignOnly||!endless)&&(!item.stageTwo||endless||r.chapter>=2)&&
    !r.relics.includes(k)&&!exclude.includes(k);
  });
  const out=[];
  while(pool.length&&out.length<n)out.push(pool.splice(Math.floor(rng(r)*pool.length),1)[0]);
  return out;
 }
 const create=C.create;C.create=(...a)=>migrate(create(...a));
 const result=C.result;C.result=(r,win,hp)=>{migrate(r);result(r,win,hp);if(win){if(r.relics.includes('core'))r.hp=Math.min(r.maxHp,r.hp+3);if(r.relics.includes('coin'))r.gold+=8;}};
 const offer=r=>{
  const options=sample(r,3);
  if(options.length){r.relicNextPhase=r.phase;r.phase='relic';r.relicOffer=options;}
 };
 C.chestRelicsOnly=chestRelicsOnly;
 if(chestRelicsOnly){
  C.chest=r=>{
   if(r.phase!=='chest')throw Error('宝箱不可领取');
   migrate(r);
   C.complete(r);
   offer(r);
  };
  C.refreshRelicRewards=r=>{
   migrate(r);
   if(r.phase==='reward'&&C.node(r.current,r)?.type==='chest'){
    r.phase='chest';
    C.chest(r);
   }
   return r;
  };
 }else{
  const claim=C.claim;
  C.claim=(r,i)=>{
   migrate(r);
   const n=C.node(r.current,r);
   const earn=n.type==='chest'||n.type==='elite'||(n.type!=='boss'&&r.battles===1);
   const overflow=claim(r,i);
   if(earn)offer(r);
   return overflow;
  };
 }
 C.claimRelic=(r,id)=>{if(r.phase!=='relic'||(id!==null&&!r.relicOffer?.includes(id)))throw Error('Invalid relic choice');if(id!==null)r.relics=normalize([...r.relics,id]);r.phase=r.relicNextPhase||'map';delete r.relicOffer;delete r.relicNextPhase;};
 C.relicStock=r=>{
  migrate(r);
  if(r.phase!=='shop')throw Error('Not in a shop');
  if(r.relicShopNode!==r.current){
   r.relicShopNode=r.current;
   r.relicShop=[];
  }
  const stock=r.relicShop??=[];
  const limit=chestRelicsOnly?3:1;
  if(stock.length<limit)stock.push(...sample(r,limit-stock.length,stock.map(item=>item.id)).map(id=>({id,price:60,sold:false})));
  return stock;
 };
 C.buyRelic=(r,id)=>{const item=C.relicStock(r).find(x=>x.id===id);if(!item||item.sold||r.relics.includes(id)||r.gold<item.price)throw Error('Not enough crystals / already acquired');r.gold-=item.price;item.sold=true;r.relics.push(id);};
 const spec=C.battleSpec;C.battleSpec=(r,...a)=>({...spec(r,...a),relics:migrate(r).relics});
}
const api={DATA,normalize,install,attach,migrate,installCampaign};if(typeof module!=='undefined')module.exports=api;else root.WorldwalkerRelics=api;
})(globalThis);
