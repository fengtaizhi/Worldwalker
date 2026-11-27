const APP_LANGUAGE="zh";const LOCALE_TEXT={"you": "我方", "opponent": "对手", "switched": "已切换为中文，对局与预操作保持不变。", "failed": "语言切换失败：", "actions": {"play": "部署", "attack": "攻击", "useAbility": "场上效果", "handAbility": "手牌效果", "graveAbility": "墓地效果", "choose": "触发选择", "skip": "放弃触发"}};
// Transfer a single live match between localized views without replaying actions.
function captureLocaleState(){
 const state={game,planning,side,previewKey,previewId,selected,inspected,deckLibrary,deckDraft,deckEditId,deckAssignSide,demo,demoReturn,tutorial,tutorialReturn,orderKey,orderDraft,chosenSearch,recycleDraft};
 const games=[],plans=[],demos=[],seen=new Set();
 function visit(x){if(!x||typeof x!=='object'||seen.has(x))return;seen.add(x);if(x instanceof Game)games.push(x);if(x instanceof TacticalPlan)plans.push(x);if(x instanceof OpeningDemo)demos.push(x);for(const v of Object.values(x))visit(v);}
 visit(state);
 const fields=[...document.querySelectorAll('input,select,textarea')].filter(e=>e.id!=='languageSelect').map(e=>({id:e.id,dataset:{...e.dataset},value:e.value,checked:e.checked}));
 const dialogs=[...document.querySelectorAll('dialog[open]')].map(e=>e.id);
 return structuredClone({state,games,plans,demos,fields,dialogs});
}
function restoreLocaleState(bundle){
 for(const g of bundle.games){Object.setPrototypeOf(g,Game.prototype);for(const [key,card]of Object.entries(g.c.cards)){const local=CARDS[key];for(const field of ['name','short','text','lore','legacyName']){if(local[field]!==undefined)card[field]=local[field];else delete card[field];}}for(const p of g.p)p.name=p.owner?LOCALE_TEXT.opponent:LOCALE_TEXT.you;}
 for(const p of bundle.plans){Object.setPrototypeOf(p,TacticalPlan.prototype);for(const a of p.actions){const u=p.preview.locate(a.args[1])?.u||p.live.locate(a.args[1])?.u;a.label=(u?p.live.c.cards[u.key].short+' · ':'')+(LOCALE_TEXT.actions[a.method]||a.method);}}
 for(const d of bundle.demos)Object.setPrototypeOf(d,OpeningDemo.prototype);
 const s=bundle.state;
 ({game,planning,side,previewKey,previewId,selected,inspected,deckLibrary,deckDraft,deckEditId,deckAssignSide,demo,demoReturn,tutorial,tutorialReturn,orderKey,orderDraft}=s);
 chosenSearch.clear();for(const [k,v]of s.chosenSearch)chosenSearch.set(k,v);recycleDraft.clear();for(const [k,v]of s.recycleDraft)recycleDraft.set(k,v);
 panelKey='';handKey='';zoneKey='';orderRenderKey='';$('triggerDialog').dataset.batch='';last=performance.now();combatFX?.clear();fillSettings(game.c);render();
 // Rebuild an open deck editor before restoring its inputs, then apply its filters.
 if(deckDraft)renderDeckEditor();
 const all=[...document.querySelectorAll('input,select,textarea')];
 for(const f of bundle.fields){const e=f.id?document.getElementById(f.id):all.find(x=>Object.keys(f.dataset).length&&Object.keys(f.dataset).every(k=>x.dataset[k]===f.dataset[k]));if(!e||e.id==='languageSelect'||e.type==='file')continue;e.value=f.value;e.checked=f.checked;}
 if(deckDraft&&bundle.dialogs.includes('deckEditor'))renderDeckEditor();
 for(const id of bundle.dialogs){const e=document.getElementById(id);if(e&&!e.open)e.showModal();}
 $('languageSelect').value=APP_LANGUAGE;
 notice(LOCALE_TEXT.switched);
}
$('languageSelect').value=APP_LANGUAGE;
function persistLocaleDefaults(){try{if(!playerStorage.getItem('worldwalker-bilingual-config'))playerStorage.setItem('worldwalker-bilingual-config',JSON.stringify(game.c));if(!playerStorage.getItem('worldwalker-bilingual-decks'))playerStorage.setItem('worldwalker-bilingual-decks',JSON.stringify(deckLibrary));}catch{}}
$('languageSelect').onchange=()=>{const next=$('languageSelect').value;if(next===APP_LANGUAGE)return;try{parent.WorldwalkerLocale.change(next,captureLocaleState());}catch(e){$('languageSelect').value=APP_LANGUAGE;notice(LOCALE_TEXT.failed+e.message);}};
(function(root){
// Every list is an explicit 30-card construction; adding a card to the catalogue never changes it.
const profiles={
 time:[
 ['灰烬搜寻者','拾灰送墓','以拾灰祭徒与小鬼送墓，余魂窑补伤害。',{cinderkeeper:5,imp:4,soulkiln:3,hell:2,sacrifice:3,rebirth:2,guard:3,ashvessel:3,ember:2,mend:3}],
 ['余火集会','除外回收','藏烬容器与献祭怪物进入除外区，再由收割者与余火再燃回收。',{ashvessel:5,ashharvester:3,sacrifice:4,rebirth:3,reignite:3,cinderkeeper:3,guard:3,recall:2,ember:2,echo:2}],
 ['失控仪轨','残炉烧血','围绕焚炉引擎与失控余火形成送墓伤害。',{furnace:3,hell:3,imp:4,cinderkeeper:3,soulkiln:3,sacrifice:3,rebirth:2,guard:3,ember:3,broker:3}],
 ['焚身守仪者','焚身连锁','以双重送墓监听与检索衔接烧血，需尽早处理场上的引擎。',{furnace:3,soulkiln:3,hell:4,imp:4,sacrifice:3,rebirth:2,cinderkeeper:3,ashvessel:2,guard:3,ember:3}],
 ['残炉执仪官','余魂循环','兼顾除外回收与场面战斗，收割者会随送墓逐渐变强。',{ashharvester:4,ashvessel:3,cinderkeeper:4,reignite:2,sacrifice:3,rebirth:2,hell:4,soulkiln:3,ember:3,furnace:2}],
 ['余烬主祭','终焉仪式','送墓、除外与回收构成完整循环，终焉怪物提供爆发威胁。',{hell:3,imp:2,echo:2,ember:3,furnace:2,amulet:2,sacrifice:2,rebirth:2,demon:1,guard:2,recall:1,reignite:1,cinderkeeper:2,ashvessel:2,ashharvester:1,soulkiln:2}]
 ],
 beat:[
 ['雪线巡逻队','轻装轮换','接力骑手与斥候反复回手，用低部署怪物保持压力。',{relayrider:4,vanguard:3,breaker:2,relief:3,snowdispatch:3,quartermaster:3,medic:4,bulwark:3,rearguard:2,lantern:3}],
 ['驻防哨卡','盾墙驻防','断后卫兵与盾卫形成防线，通过回手恢复生命。',{rearguard:5,bulwark:4,medic:4,relief:3,quartermaster:3,veteran:3,snowdispatch:3,breaker:3,command:2}],
 ['流动补给队','整备补给','整备官减时、指挥中心检索，以回手换取持续资源。',{quartermaster:5,relayrider:4,command:2,relief:4,vanguard:3,medic:3,rearguard:3,snowdispatch:3,lantern:3}],
 ['灰垒指挥官','连队指挥','指挥中心与换防号角维持轮换，老兵积累战意终结战斗。',{command:3,relief:4,veteran:4,vanguard:3,quartermaster:3,relayrider:3,breaker:4,medic:3,snowdispatch:3}],
 ['雪线重装队','重装反击','高生命前排保护老兵，通过撤回伤员和护盾延长场面优势。',{rearguard:5,bulwark:4,veteran:4,breaker:4,medic:4,quartermaster:3,relief:3,snowdispatch:3}],
 ['封锁区统领','魔剑封锁','小队守住前线，短拍加速魔剑士登场，再用断章冲击和极光冲击压制场面。',{vanguard:3,bulwark:2,medic:2,veteran:3,breaker:4,relief:3,command:1,quartermaster:2,relayrider:3,snowdispatch:2,offbeat:2,fracture:2,auroraimpact:1}]
 ],
 spellcontrol:[
 ['树影勘察组','先遣勘察','巡查与记录员干扰部署，裁定者负责推进伤害。',{patrol:3,recorder:4,scribe:2,delaynote:3,fracture:4,arbiter:3,siegewalker:4,lantern:3,archive:2,seal:2}],
 ['残式追踪者','时间追猎','回溯师配合封条拖慢部署，再由裁定者攻击。',{rewinder:3,patrol:3,arbiter:4,edict:3,delaynote:3,fracture:4,recorder:3,siegewalker:5,archive:2}],
 ['林间情报站','记忆回拨','记录员与回拨术反复回收资源，以怪物提供持续威胁。',{recorder:5,archive:3,scribe:2,arbiter:3,fracture:4,delaynote:3,siegewalker:4,seal:3,lantern:3}],
 ['封缄执行官','终刻执行','强延迟与封缄配合，迫使未完成部署的怪物在回合末除外。',{seal:3,delaynote:3,edict:2,recorder:4,fracture:5,arbiter:4,siegewalker:6,archive:3}],
 ['树影监察组','回溯监察','重置部署并回收除外资源，裁定者形成后期攻击压力。',{rewinder:3,reprieve:2,scribe:2,arbiter:4,recorder:4,delaynote:3,archive:3,fracture:4,siegewalker:5}],
 ['终刻观测者','终刻观测','延迟、回溯与封缄组成控制链，同时保留足够的攻击怪物。',{recorder:5,arbiter:3,fracture:6,siegewalker:6,seal:3,delaynote:3,archive:2,ceasefire:2}]
 ]
};
const opening={
 time:['外缘拾灰','学徒与祭徒负责送墓，偶尔以余火反击。',{imp:5,cinderkeeper:4,sacrifice:3,rebirth:3,guard:2,soulkiln:2,hell:1,ember:3,echo:2,lantern:3,wayfarer:2}],
 beat:['外围侦巡','接力骑手和医师轮换，靠小队逐步抢占场面。',{relayrider:4,vanguard:3,medic:4,quartermaster:3,rearguard:2,bulwark:2,relief:2,snowdispatch:3,lantern:4,wayfarer:3}],
 spellcontrol:['先遣勘察','巡痕使和书记干扰部署，全组只有一台负钟破城者。',{patrol:3,recorder:4,scribe:2,delaynote:3,fracture:3,arbiter:3,siegewalker:1,lantern:4,archive:2,seal:1,wayfarer:4}]
};
const flatten=counts=>Object.entries(counts).flatMap(([key,count])=>Array(count).fill(key));
function get(n){
 if((n.depth===0||n.id==='ash')&&n.type==='battle'&&opening[n.faction]){
  const [name,description,counts]=opening[n.faction];
  return {name,description,deck:flatten(counts)};
 }
 const list=profiles[n.faction]||profiles.time;
 let p=list.find(p=>p[0]===n.name);
 if(!p){
  const h=[...n.id].reduce((a,c)=>(a*31+c.charCodeAt(0))>>>0,0);
  p=list[n.type==='boss'?5:n.type==='elite'?3+h%2:h%3];
 }
 const counts={...p[3]};
 if(counts.siegewalker>2){
  const cap=n.type==='battle'?2:3;
  if(counts.siegewalker>cap){
   const replacements=counts.siegewalker-cap;
   counts.siegewalker=cap;
   const support=n.type==='battle'?'lantern':n.type==='elite'?'scribe':'borrowed';
   counts[support]=(counts[support]||0)+replacements;
  }
 }
 return {name:p[1],description:p[2],deck:flatten(counts)};
}
function setup(Game,spec,ai=false){const g=new Game({...spec.rules,bot:true,aiVsAi:ai,fixedOpening:false,seed:spec.seed,deckTypes:['custom','custom']});g.campaignId=spec.id;g.p[0].hp=spec.hp;g.p[0].maxHp=spec.maxHp;g.p[1].hp=g.p[1].maxHp=spec.enemyHp;for(const [o,deck]of [[0,spec.deck],[1,spec.enemyDeck]]){if(!deck)throw Error('Missing campaign deck');const p=g.p[o];p.hand=[];p.deck=deck.map(k=>{if(!g.c.cards[k])throw Error('Unknown campaign card: '+k);return g.card(o,k);});for(let i=p.deck.length-1;i>0;i--){const j=Math.floor(g.random()*(i+1));[p.deck[i],p.deck[j]]=[p.deck[j],p.deck[i]];}for(let i=0;i<g.c.startHand;i++)g.draw(o);}g.applyRouteBattleEffects?.(spec.routeBattleEffects);return g;}
const api={profiles,get,setup};if(typeof module!=='undefined')module.exports=api;else root.CampaignEnemies=api;
})(globalThis);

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

WorldwalkerRelics.install(Game);

Object.assign(WorldwalkerRelics.DATA,{
  "staggerGauge": {
    "name": "错齿量规",
    "en": "Stagger Gauge",
    "icon": "⌁",
    "text": "每个己方回合一次，两张不同名己方场格牌先后完成部署且间隔大于 0 并不超过 3 秒时，使另一张正在部署的己方场格牌剩余部署时间减少 2 秒。自动选择剩余时间最长的一张，同值取左侧。",
    "english": "Once on your turn, when two differently named cards in your slots complete deployment up to 3s apart, shorten another friendly slot deployment by 2s. Select the longest remaining countdown, breaking ties to the left."
  },
  "deadlinePendulum": {
    "name": "压线摆锤",
    "en": "Deadline Pendulum",
    "icon": "⌁",
    "text": "每战一次，己方回合剩余不超过 4 秒时，若己方有正部署的场格牌，可选择其中一张，使其剩余部署减少 4 秒。下个己方回合的基础时长减少 4 秒，最低 2 秒。",
    "english": "Once per battle, during the last 4s of your turn, shorten a friendly slot deployment by 4s. Your next turn has 4s less base time (minimum 2s)."
  },
  "unalteredDial": {
    "name": "断针刻盘",
    "en": "Unaltered Dial",
    "icon": "⌁",
    "text": "每个己方回合，己方场格第一张怪物仅靠倒计时归零登场时，若其从入场至登场未受过部署时间变更，使该怪物首次攻击等待减少 1 秒，最低 0 秒。",
    "english": "If the first friendly monster to arrive on your turn has never had its deployment time changed since it was placed, shorten its first attack wait by 1s (minimum 0s)."
  },
  "openSlotWeight": {
    "name": "空格配重",
    "en": "Open-Slot Weight",
    "icon": "⌁",
    "text": "每个己方回合一次，己方首张从手牌入场的怪物，在放置后若己方仍有至少三格空位，其剩余部署减少 2 秒，最低 1 秒。",
    "english": "Each turn, the first monster you place from hand takes 2s less to deploy (minimum 1s) if at least three friendly slots remain empty."
  },
  "twinDial": {
    "name": "双刻盘",
    "en": "Twin Dial",
    "icon": "⌁",
    "text": "每战一次，己方回合内选择己方两张不同的、正在部署的普通场格牌。第一张剩余部署增加 3 秒，第二张减少 3 秒，最低为 0。",
    "english": "Once per battle on your turn, add 3s to one friendly slot deployment and subtract 3s from another (minimum 0s)."
  },
  "silentWeight": {
    "name": "无响秤坠",
    "en": "Silent Weight",
    "icon": "⌁",
    "text": "每个己方回合结束前，若己方普通场格没有仍在部署的牌，且该回合至少有两张不同名己方场格牌完成部署，使己方下个行动回合延长 2 秒。",
    "english": "At the end of your turn, if two differently named friendly slot cards completed deployment and no friendly slot cards are still deploying, extend your next turn by 2s."
  },
  "watchBell": {
    "name": "哨楼沙铃",
    "en": "Watchtower Sand Bell",
    "icon": "⛨",
    "text": "每战一次，敌方首次宣告直攻时，将这次攻击的预告延长 1.5 秒。若此前已宣告但因其他原因取消，仍消耗此次数。",
    "english": "Once per battle, add 1.5s to the first enemy direct attack’s windup when it is declared."
  },
  "bladeSheath": {
    "name": "垫刃皮套",
    "en": "Blade Lining",
    "icon": "⛨",
    "text": "每个己方回合，己方首次对一只已登场敌怪发起攻击并命中时，若自身攻击低于目标攻击，攻击者本次受到的反击伤害减少 2 点，最低为 0。",
    "english": "On your turn’s first attack that hits an enemy monster, if your attacker has lower ATK, reduce the retaliation by 2 (minimum 0)."
  },
  "invertedBell": {
    "name": "倒挂警钟",
    "en": "Inverted Alarm Bell",
    "icon": "⛨",
    "text": "每战一次，己方的直攻因敌人在命中前登场而取消时，令该攻击者剩余攻击冷却减少 2 秒，最低为 0。",
    "english": "Once per battle, if a friendly direct attack is cancelled because an enemy monster arrived, shorten the attacker’s remaining cooldown by 2s."
  },
  "rearstep": {
    "name": "背线踏板",
    "en": "Rearline Treadle",
    "icon": "⛨",
    "text": "每个敌方回合一次，有己方怪物在自身未宣告攻击的情况下因敌方攻击受到伤害且存活时，下一次己方行动回合开始，将它的剩余攻击冷却减少 2 秒，最低为 0。",
    "english": "Once per enemy turn, mark a friendly monster that survives damage from an enemy attack without having attacked that turn. At the start of your next turn, shorten its remaining attack cooldown by 2s if it has stayed deployed."
  },
  "scarBanner": {
    "name": "刻伤军旗",
    "en": "Scar Banner",
    "icon": "⛨",
    "text": "每个己方回合一次，己方第二只不同实体的怪物命中本回合已被己方怪物主动攻击过且仍合法的同一敌怪时，本次多造成 2 点攻击伤害。",
    "english": "Once on your turn, when a different friendly attacker hits a monster previously hit by one of your attacks that turn, deal 2 extra attack damage."
  },
  "gapWhistle": {
    "name": "守隙铜哨",
    "en": "Gapkeeper’s Whistle",
    "icon": "⛨",
    "text": "每战一次，敌方回合有直攻预告时，若己方场上没有已登场怪物，可选一只剩余部署不超过 3 秒的己方场格怪物，使其剩余部署立即归零并处理登场。它从下个己方回合起才可宣告攻击。",
    "english": "Once per battle, during an enemy direct attack windup, if you have no deployed monsters, finish the deployment of a friendly slot monster with up to 3s remaining. It cannot declare attacks before your next turn."
  },
  "unwornInk": {
    "name": "未褪的邀请墨",
    "en": "Unworn Invitation Ink",
    "icon": "♨",
    "text": "每个己方回合一次，若己方一张怪物从牌组送墓，且此前本回合有另一张不同名己方怪物因战斗从场上送墓，将当前牌组顶一张置底，然后抽一张。",
    "english": "Once on your turn, after a friendly monster dies in combat, sending a differently named monster from deck to graveyard puts your top card on the bottom, then draws a card."
  },
  "ashTray": {
    "name": "门槛收灰盘",
    "en": "Threshold Ash Tray",
    "icon": "♨",
    "text": "每战一次，同一己方回合内，第一张己方怪物被己方效果从墓地除外后，若另一张已登场己方怪物因主动攻击从场上送墓，抽一张，并回复己方角色 2 点生命。",
    "english": "Once per battle, after a friendly monster is banished from the graveyard by your effect, if another friendly monster dies on your attack in the same turn, draw one and heal 2 hero HP."
  },
  "nameTongs": {
    "name": "忘名者的火钳",
    "en": "Nameless Flame Tongs",
    "icon": "♨",
    "text": "每个己方回合一次，当至少两张不同名己方怪物因同一个效果同时从牌组送墓时，使己方一张正在部署的烬契魔法剩余部署减少 2 秒。自动选剩余最长者，同值取左侧。",
    "english": "Once on your turn, when the same effect sends two differently named monsters from deck to graveyard, shorten your longest deploying Ember Covenant slot spell by 2s, breaking ties to the left."
  },
  "expiredLedger": {
    "name": "过期祭簿",
    "en": "Expired Rite Register",
    "icon": "♨",
    "text": "每战一次，己方有牌因回合结束被除外时，在同批除外处理结束后，将其中一张基础部署最短的牌置于牌组底。若同值，取原场格最靠左者。牌须仍在除外区。",
    "english": "Once per battle, after turn-end banishment, put the shortest-base-deployment friendly card still banished in that batch on the bottom of your deck. Ties use the leftmost former slot."
  },
  "leakingCup": {
    "name": "烧漏的双耳杯",
    "en": "Leaking Two-Handled Cup",
    "icon": "♨",
    "text": "每个己方回合一次，己方怪物因自己的攻击死亡后，若其送墓或后续除外产生的己方效果在同回合实际使敌方角色失去至少 3 点生命，使己方下一张从手牌部署的怪物部署减少 2 秒，最低 1 秒。",
    "english": "Once on your turn, when a monster that died on your attack causes at least 3 actual hero damage through its graveyard or banishment effects that turn, your next monster from hand deploys 2s faster (minimum 1s)."
  },
  "lastBell": {
    "name": "失仪的末拍钟",
    "en": "Failed Rite’s Last Bell",
    "icon": "♨",
    "text": "每战一次，己方回合内，若本回合至少三种不同名己方怪物进入墓地，可选择对敌方角色造成 5 点伤害，或把两张不同名己方除外牌洗回牌组并抽一张。选后者须有两个合法目标。",
    "english": "Once per battle on your turn, after three differently named friendly monsters have gone to the graveyard this turn, deal 5 enemy hero damage or shuffle two differently named banished cards into your deck and draw one."
  },
  "stationTag": {
    "name": "归岗门牌",
    "en": "Post Return Tag",
    "icon": "◈",
    "text": "每个己方回合一次，己方一只已登场怪物从场上回手时，登记其原格。该回合下一张进入该格的己方怪物剩余部署减少 2 秒，最低 1 秒，随后删除登记。",
    "english": "Once on your turn, record the slot of a deployed friendly monster returned to hand. The next friendly monster to enter that slot this turn deploys 2s faster (minimum 1s)."
  },
  "escortClasp": {
    "name": "护送队袖扣",
    "en": "Convoy Cufflink",
    "icon": "◈",
    "text": "每战一次，己方第一次在敌方行动回合成功让己方已登场怪物从场上回手后，将它下一次从手牌部署的时间减少 3 秒，最低 1 秒。尚未部署时一直保留到本战结束。",
    "english": "Once per battle, when your effect returns a deployed friendly monster on the enemy turn, its next deployment from hand takes 3s less (minimum 1s)."
  },
  "snowNeedle": {
    "name": "旧雪缝针",
    "en": "Old Snow Needle",
    "icon": "◈",
    "text": "每个己方回合一次，本回合第一只从场上回手过的己方怪物重新登场时，若回手前曾因敌方攻击失去生命，己方角色回复 3 点生命。",
    "english": "Once on your turn, a friendly monster that returned to hand this turn after taking enemy attack damage heals your hero for 3 when it arrives again."
  },
  "missingDocket": {
    "name": "缺页号笺",
    "en": "Missing-Page Docket",
    "icon": "◉",
    "text": "每战一次，敌方以手牌开始部署第 3 张牌后，将其手牌中一张随机牌仅对己方公开，并记录该实体。若对手在下个己方行动回合结束前从手牌部署这张牌，己方抽两张。",
    "english": "Once per battle, after the enemy places its third card from hand, privately reveal one random remaining card in its hand. Draw two if it places that exact card from hand before your next turn ends."
  },
  "archiveMirror": {
    "name": "归档镜",
    "en": "Archive Mirror",
    "icon": "◉",
    "text": "每个敌方回合一次，敌方第一张魔法部署结束并成功结算后，若己方场上有已登场树影怪物，己方下一张从手牌部署的树影魔法部署减少 2 秒，最低 1 秒，保留至下个己方回合结束。",
    "english": "If the enemy’s first completed spell on its turn resolves while you control a deployed Tree Shadow monster, your next Tree Shadow spell from hand deploys 2s faster (minimum 1s). Expires at the end of your next turn."
  },
  "fifthClasp": {
    "name": "第五道扣环",
    "en": "Fifth Clasp",
    "icon": "◉",
    "text": "每战一次，己方首次让一张武装附着到已经附有至少一件武装的怪物时，该怪物下次主动攻击的预告缩短 0.75 秒，最低 0.25 秒。直攻也消耗，宣告后取消不返还。",
    "english": "Once per battle, when you attach equipment to a monster already carrying equipment, shorten its next attack windup by 0.75s (minimum 0.25s). Consumed on declaration.",
    "stageTwo": true
  },
  "lockBox": {
    "name": "断锁备件匣",
    "en": "Spare Lockbox",
    "icon": "◉",
    "text": "每战一次，己方有一件已附着武装因为载体离场或重新部署而送墓时，可将其中一件依然在己方墓地的该批武装加入手牌。下一次部署这张牌所需时间增加 2 秒。",
    "english": "Once per battle, return a piece of equipment from a batch sent to your graveyard because its host left or redeployed. Its next deployment takes 2s longer.",
    "stageTwo": true
  },
  "blankStamp": {
    "name": "空白行商印",
    "en": "Blank Merchant Stamp",
    "icon": "◇",
    "text": "每进入一处商店，第一次购买的单卡便宜 8 结晶，最低 1。确定购买后消耗该店折扣。",
    "english": "Your first individual card purchase at each shop costs 8 fewer crystals (minimum 1).",
    "campaignOnly": true
  },
  "spareKey": {
    "name": "织室备用钥",
    "en": "Spare Loom Key",
    "icon": "◇",
    "text": "取得时立即获得 1 枚重组碎片。旅程中下一次通过编组点保存实际变更后，再获得 1 枚。远程编组和跳过编组点不触发第二枚。",
    "english": "Gain one reassembly fragment on acquisition. Gain one more the next time you save a changed deck at a deck camp.",
    "campaignOnly": true
  },
  "salvageList": {
    "name": "回收清单",
    "en": "Salvage List",
    "icon": "◇",
    "text": "每章一次，选完战斗卡包后，若本包有至少六张进入收藏，获得 1 枚重组碎片。",
    "english": "Once per chapter, claiming a battle pack that puts at least six cards into your collection grants one reassembly fragment.",
    "campaignOnly": true
  },
  "leyLantern": {
    "name": "地脉借灯",
    "en": "Leyline Lantern",
    "icon": "◇",
    "text": "进入战斗时，若牌组正好 30 张，起手完成后额外抽一张。",
    "english": "When entering a battle with exactly 30 cards, draw one after opening hands."
  },
  "departureNote": {
    "name": "动身前的便签",
    "en": "Departure Note",
    "icon": "◇",
    "text": "每次战斗奖励阶段，可选一个候选卡包刷新一次。其余卡包保留，刷新敌方阵营奖励包时仍保留阵营保底。",
    "english": "Once per battle reward, refresh one chosen pack. Other packs stay. Refreshing the enemy-faction pack preserves its faction guarantee.",
    "campaignOnly": true
  },
  "duskMarker": {
    "name": "薄暮路标",
    "en": "Dusk Waymarker",
    "icon": "◇",
    "text": "每章一次，在地图可达节点至少有两个时，选定其中一个未访问的战斗节点。下一次进入的地点正是该节点且赢得战斗时，回复 5 点生命。选点后立即消耗本章机会。",
    "english": "Once per chapter, when at least two nodes are reachable, mark one reachable battle node. Heal 5 if it is the next location you enter and you win there. A detour or defeat clears the mark.",
    "campaignOnly": true
  }
}
);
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

WorldwalkerRelicExpansion.installBattle(Game);
(function(root){
'use strict';

function attach(game, valid) {
 game.achievementValid=valid;
 game.achievementStats={
  flags:[], damage:0, heroHit:false, played:0, secondEnemyTurn:false,
  grave:{}, graveExile:{}, returned:{}, arrived:{}, delayed:{},
  turn:{}
 };
 return game;
}

function turnState(g) {
 const s=g.achievementStats;
 if(s.turn.number!==g.turn){
  s.turn={number:g.turn,own:g.active===0,deploying:[],arrived:[],hits:[],effects:[],relics:[],enemyBanish:0,cleared:false};
 }
 return s.turn;
}
function flag(g,id){
 const flags=g.achievementStats.flags;
 if(!flags.includes(id))flags.push(id);
}
function unique(list,value){if(!list.includes(value))list.push(value);}

function install(Game,TacticalPlan){
 const p=Game.prototype;
 function wrap(name,after){
  const base=p[name];
  p[name]=function(...args){
   if(!this.achievementStats)return base.apply(this,args);
   return after.call(this,base,args);
  };
 }
 wrap('damage',function(base,args){
  const [target]=args,hp=target?.hp;
  const out=base.apply(this,args);
  if(target===this.p[0]&&target.hp<hp)this.achievementStats.damage+=hp-target.hp;
  if(this.p[0].hp<=5&&this.p[1].hp>=20)flag(this,'comeback');
  return out;
 });
 wrap('play',function(base,args){
  const [owner,id]=args,out=base.apply(this,args);
  if(out&&owner===0){
   this.achievementStats.played++;
   const t=turnState(this),u=this.sourceOnField(id);
   if(u?.kind==='unit'&&this.p[0].board.some(x=>x&&x!==u&&x.kind==='unit'&&x.state==='deploying')){
    for(const x of this.p[0].board)if(x?.kind==='unit'&&x.state==='deploying')unique(t.deploying,x.id);
   }
  }
  return out;
 });
 wrap('resolve',function(base,[u]){
  const pending=u?.state==='deploying',out=base.call(this,u);
  if(pending&&u.owner===0&&u.kind==='unit'&&u.state==='ready'){
   const s=this.achievementStats,t=turnState(this);
   s.arrived[u.id]=true;
   unique(t.arrived,u.id);
   if(this.turnEndsAt-this.now<1&&this.turnEndsAt>=this.now)flag(this,'lastsecond');
  }
  return out;
 });
 wrap('sendGrave',function(base,[u,...rest]){
  const was=this.locate(u?.id)?.zone,out=base.call(this,u,...rest);
  if(u?.owner===0&&u.kind==='unit'&&was!=='grave'&&this.locate(u.id)?.zone==='grave'){
   this.achievementStats.grave[u.id]=this.turn;
  }
  return out;
 });
 wrap('banish',function(base,[u,...rest]){
  const zone=this.locate(u?.id)?.zone,deploying=u?.state==='deploying',out=base.call(this,u,...rest);
  const s=this.achievementStats;
  if(u&&this.exiled.some(x=>x.id===u.id)){
   if(this.closing&&zone==='board'&&deploying){
    if(u.owner===0)flag(this,'missedDeadline');
    if(u.owner===1&&s.delayed[u.id]){
     flag(this,'delay');
     if(++turnState(this).enemyBanish>=2)flag(this,'delay2');
    }
   }
   if(zone==='grave'&&s.grave[u.id]===this.turn)s.graveExile[u.id]=this.turn;
  }
  return out;
 });
 wrap('bounce',function(base,[u,...rest]){
  const out=base.call(this,u,...rest);
  if(out&&u.owner===0&&this.p[0].hand.includes(u)){
   this.achievementStats.returned[u.id]=true;
   delete this.achievementStats.arrived[u.id];
  }
  return out;
 });
 wrap('choose',function(base,args){
  const [owner,id,value]=args,choice=this.choices.find(c=>c.id===id);
  const target=owner===0&&choice?.code==='relief2'?this.choiceOptions(choice).find(x=>x.value===value)?.targetId:null;
  const out=base.apply(this,args);
  if(out&&target&&this.p[0].hand.some(u=>u.id===target))flag(this,'horn');
  return out;
 });
 wrap('resolveEffect',function(base,[e]){
  const s=this.achievementStats,t=turnState(this),enemy=this.p[1],hp=enemy.hp;
  const field=e.owner===0?this.field():[];
  const pending=field.filter(u=>u.owner===1&&u.state==='deploying').map(u=>[u,u.readyAt]);
  const returned=field.filter(u=>u.owner===0).map(u=>u.id);
  const exiled=e.code==='reignite2'&&e.owner===0?e.data.ids.filter(id=>this.exiled.some(u=>u.id===id&&u.owner===0)):[];
  const out=base.call(this,e);
  if(e.owner!==0)return out;
  if(e.code==='hell2'&&hp-enemy.hp>=9)flag(this,'hell9');
  if(exiled.length===5&&exiled.every(id=>!this.exiled.some(u=>u.id===id)))flag(this,'reignite');
  if(s.graveExile[e.sourceId]===this.turn)flag(this,'graveCycle');
  if(returned.filter(id=>this.p[0].hand.some(u=>u.id===id)).length>=3)flag(this,'evacuation');
  for(const [u,at] of pending)if(u.state==='deploying'&&u.readyAt>at)s.delayed[u.id]=true;
  unique(t.effects,e.sourceId);
  if(t.effects.length>=6)flag(this,'combo6');
  return out;
 });
 wrap('battleDamage',function(base,[target,amount,attacker]){
  const hp=target?.hp,out=base.call(this,target,amount,attacker);
  const hit=this.combatHits.at(-1),s=this.achievementStats;
  if(!target||target.hp>=hp||attacker?.owner!==0||hit?.source.id!==attacker.id||hit.target.owner!==1)return out;
  const t=turnState(this);
  if(target===this.p[1]){
   s.heroHit=true;
   if(t.own&&t.cleared)flag(this,'breach');
  }else if(target.hp<=0){
   if(t.own&&!this.p[1].board.some(u=>u?.kind==='unit'&&u.id!==target.id))t.cleared=true;
   if(s.returned[attacker.id]&&s.arrived[attacker.id])flag(this,'rally');
  }
  if(t.own&&t.arrived.includes(attacker.id)&&t.deploying.includes(attacker.id)){
   unique(t.hits,attacker.id);
   if(t.hits.length>=2)flag(this,'parallel');
  }
  return out;
 });
 wrap('endTurn',function(base,args){
  const was=this.turn,owner=this.active,out=base.apply(this,args);
  if(was!==this.turn&&owner===1)this.achievementStats.enemyTurnEnded=true;
  if(was!==this.turn&&this.active===1&&this.achievementStats.enemyTurnEnded)this.achievementStats.secondEnemyTurn=true;
  return out;
 });
 wrap('relicLog',function(base,[key]){
  const out=base.call(this,key),t=turnState(this);
  unique(t.relics,key);
  if(t.relics.length>=3)flag(this,'relicCombo');
  return out;
 });
 const commit=TacticalPlan.prototype.commit;
 TacticalPlan.prototype.commit=function(){
  const count=this.actions.filter(action=>action.method==='play').length;
  const out=commit.call(this);
  if(out.ok&&this.live.achievementStats&&count>=2)flag(this.live,'plan');
  return out;
 };
}

function report(game){
 const s=game.achievementStats;
 return {valid:game.achievementValid,seconds:game.now,damage:s.damage,flags:s.flags,
  heroHit:s.heroHit,played:s.played,secondEnemyTurn:s.secondEnemyTurn};
}
const api={attach,install,report};
if(typeof module!=='undefined')module.exports=api;else root.WorldwalkerBattleAchievements=api;
})(globalThis);

WorldwalkerBattleAchievements.install(Game,TacticalPlan);
function startAdventureBattle(spec){
 planning=null;demo=null;tutorial=null;game=CampaignEnemies.setup(Game,spec);
 game.setSelectedOpening(spec.deckMax,[spec.deck.length,spec.enemyDeck.length]);
 const standard=config({});
 const valid=!game.c.aiVsAi&&SCHEMA.every(([key])=>key==='seed'||game.c[key]===standard[key])&&Object.keys(CARDS).every(key=>['deploy','atk','hp'].every(field=>game.c.cards[key][field]===standard.cards[key][field]));
 WorldwalkerBattleAchievements.attach(game,valid);
 WorldwalkerRelics.attach(game,spec.relics);
 if(spec.relicOpeningDraw){game.draw(0);game.relicLog('leyLantern');}
 side=0;chosenSearch.clear();resetPlanUI();combatFX?.clear();fillSettings(game.c);toggleTacticalPause();
}
const adventureRender=render;render=function(){adventureRender();if(!game.campaignId)return;
 for(const id of ['pveMatch','aiMatch','matchupStart','matchupAI','editDeck0','editDeck1','apply','switch','matchDeck0','matchDeck1','swapDecks'])$(id).disabled=true;
 for(const id of ['openingDemo','learnToPlay'])$(id).disabled=true;
 if(game.ended&&!game.campaignReported){game.campaignReported=true;const a=game.p[0].hp,b=game.p[1].hp;parent.parent.CampaignBattle.finish(game.campaignId,a>0&&(b<=0||a>b),a,WorldwalkerBattleAchievements.report(game));}
};

function pauseForHub(){campaignViewSuspended=true;last=performance.now();}
function resumeFromHub(){campaignViewSuspended=false;last=performance.now();render();}

(function(){
 const host=top.PlayerHost,en=document.documentElement.lang.startsWith('en');
 window.PlayerView={pause(){const was=game.running;game.running=false;return was;},resume(was){if(!game.ended&&!game.triggerRequest&&!game.orderRequest&&!planning)game.running=was;last=performance.now();},settings(p){if(combatFX){combatFX.sound=p.sound;combatFX.volume=p.volume;combatFX.motion=p.motion;if(combatFX.master)combatFX.master.gain.value=p.sound?p.volume:0;combatFX.save();}},language(lang){parent.WorldwalkerLocale.change(lang,captureLocaleState());},resetZones(){document.querySelectorAll('[data-zone-view]').forEach(b=>{playerStorage.removeItem('zone-'+b.dataset.zoneView);b.style.left='';b.style.top='';});layoutZones();}};
 const exitBase=exitTutorial;exitTutorial=function(){const finished=tutorial?.step===tutorialSteps.length-1;exitBase();if(finished)host.finishTutorial();else host.home();};
 $('tutorialExit').onclick=exitTutorial;tutorialSteps[tutorialSteps.length-1][2]=en?'Enter the campaign':'进入战役';
 const css=document.createElement('style');css.textContent='#openMatch,#learnToPlay,#help,#openSettings,#openCardDebug,#exportLog,#openingDemo,#switch,#matchupStatus,#languageSelect,.audio-menu,#settingsDialog,#helpDialog,#matchDialog,#deckEditor,#demoPanel{display:none!important}.zone-browser{display:contents}.zone-browser [data-zone-view]{position:fixed;z-index:1100;touch-action:none;cursor:grab;box-shadow:0 3px 12px #0009;min-width:64px}.zone-browser [data-zone-view]:active{cursor:grabbing}';document.head.append(css);
 const buttons=[...document.querySelectorAll('[data-zone-view]')];let dragging=null,blocked=null;
 function layoutZones(){buttons.forEach((b,i)=>{let p;try{p=JSON.parse(playerStorage.getItem('zone-'+b.dataset.zoneView));}catch{}const mobile=matchMedia('(pointer:coarse) and (max-width:1100px)').matches;const x=p?p.x*innerWidth:mobile?150+i*65:innerWidth-235+i*76,y=p?p.y*innerHeight:mobile?0:innerHeight-205;b.style.left=Math.max(4,Math.min(innerWidth-b.offsetWidth-4,x))+'px';b.style.top=Math.max(4,Math.min(innerHeight-b.offsetHeight-4,y))+'px';});}
 buttons.forEach(b=>{b.title=en?'Drag to reposition · click to browse':'拖动调整位置 · 点击浏览';b.onpointerdown=e=>{if(e.button!==0)return;dragging={b,x:e.clientX,y:e.clientY,left:b.offsetLeft,top:b.offsetTop,moved:false};b.setPointerCapture(e.pointerId);e.stopPropagation();};b.onpointermove=e=>{if(!dragging||dragging.b!==b)return;const dx=e.clientX-dragging.x,dy=e.clientY-dragging.y;if(Math.hypot(dx,dy)>5)dragging.moved=true;if(!dragging.moved)return;b.style.left=Math.max(4,Math.min(innerWidth-b.offsetWidth-4,dragging.left+dx))+'px';b.style.top=Math.max(4,Math.min(innerHeight-b.offsetHeight-4,dragging.top+dy))+'px';};b.onpointerup=e=>{if(!dragging)return;if(dragging.moved){blocked=b;playerStorage.setItem('zone-'+b.dataset.zoneView,JSON.stringify({x:b.offsetLeft/innerWidth,y:b.offsetTop/innerHeight}));}dragging=null;if(b.hasPointerCapture(e.pointerId))b.releasePointerCapture(e.pointerId);};b.onpointercancel=()=>{dragging=null;};});
 document.addEventListener('click',e=>{if(blocked){const b=blocked;blocked=null;if(b.contains(e.target)){e.preventDefault();e.stopImmediatePropagation();}}},true);
 addEventListener('resize',layoutZones);requestAnimationFrame(layoutZones);
 host.register(window);
})();

parent.WorldwalkerLocale.ready(window);
(function(){
 const mobile=()=>matchMedia('(pointer:coarse) and (max-width:1100px)').matches;
 const button=document.createElement('button');button.id='mobileInspect';button.type='button';
 const planPanel=$('planPanel'),anchor=document.createComment('plan panel position');planPanel.before(anchor);function layoutPlan(){if(mobile())document.querySelector('.inspector').append(planPanel);else anchor.after(planPanel);}layoutPlan();addEventListener('resize',layoutPlan);
 const en=document.documentElement.lang.startsWith('en');button.textContent=en?'Guide / Card':'教程 / 卡牌';button.setAttribute('aria-expanded','false');
 button.onclick=()=>{const open=document.body.classList.toggle('mobile-inspecting');button.setAttribute('aria-expanded',String(open));};document.querySelector('.toolbar').prepend(button);
 // Horizontal swipes browse the hand. Vertical drags play cards. Tapping remains available.
 let touchStart=null;
 function clearTouch(){touchStart?.ghost?.remove();touchStart=null;pressing=false;}
 document.querySelector('.arena').addEventListener('pointerdown',e=>{
  if(!mobile()||e.pointerType!=='touch'||demo||game.c.aiVsAi)return;
  const card=e.target.closest('[data-hand],[data-unit]');if(!card||(!card.dataset.hand&&+card.dataset.owner!==side))return;
  e.stopImmediatePropagation();pressing=true;drag=null;touchStart={id:e.pointerId,card,x:e.clientX,y:e.clientY,left:$('hand').scrollLeft,axis:null};
 },true);
 window.addEventListener('pointermove',e=>{
  const t=touchStart;if(!t||e.pointerId!==t.id)return;
  const dx=e.clientX-t.x,dy=e.clientY-t.y;
  if(!t.axis&&Math.hypot(dx,dy)>8){t.axis=t.card.dataset.hand&&Math.abs(dx)>Math.abs(dy)*1.25?'scroll':'play';if(t.axis==='play'){select(t.card);t.ghost=document.createElement('div');t.ghost.className='mobile-drag-label';t.ghost.textContent=game.c.cards[t.card.dataset.key||game.get({owner:side,id:+t.card.dataset.unit})?.key]?.short||'';document.body.append(t.ghost);}}
  if(t.axis){e.preventDefault();e.stopImmediatePropagation();if(t.axis==='scroll')$('hand').scrollLeft=t.left-dx;else{t.ghost.style.left=e.clientX+'px';t.ghost.style.top=e.clientY+'px';}}
 },{capture:true,passive:false});
 window.addEventListener('pointerup',e=>{
  const t=touchStart;if(!t||e.pointerId!==t.id)return;
  if(t.axis){e.preventDefault();e.stopImmediatePropagation();suppressClick=Date.now()+400;if(t.axis==='play'){const target=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-owner]');if(target)action(target);}clearTouch();handKey='';render();}else clearTouch();
 },true);
 window.addEventListener('pointercancel',()=>{if(touchStart){clearTouch();render();}},true);
 const hint=document.createElement('span');hint.className='mobile-hand-hint';hint.textContent=en?'Swipe to browse · Drag up to play · Tap again for details':'滑动浏览 · 上拖出牌 · 再点查看效果';document.querySelector('.handhead').append(hint);
 if(mobile()&&tutorial){document.body.classList.add('mobile-inspecting');button.setAttribute('aria-expanded','true');}
 // Opening details uses the same inspector as desktop, without hover-only interactions.
 document.querySelector('.arena').addEventListener('click',e=>{if(!mobile())return;if(e.target.closest('[data-hand],[data-unit]'))button.textContent=en?'Card details / Guide':'卡牌详情 / 教程';});
})();


(function(){
 const mobile=()=>matchMedia('(pointer:coarse) and (max-width:1100px)').matches,en=document.documentElement.lang.startsWith('en');
 const pause=$('pause'),pauseAnchor=document.createComment('pause home');pause.before(pauseAnchor);
 const tutorialPanel=$('tutorialPanel'),tutorialAnchor=document.createComment('tutorial home');tutorialPanel.before(tutorialAnchor);
 const inspector=document.querySelector('.inspector'),close=document.createElement('button');close.id='mobileCardClose';close.textContent='×';close.setAttribute('aria-label',en?'Close card details':'关闭卡牌详情');close.onclick=()=>document.body.classList.remove('mobile-inspecting');inspector.prepend(close);
 const shortZh=['点击「战术暂停」，准备安排两张牌。','点选或向上拖动「献焰剑士」到己方空格。','这只是预览，尚未消耗时间或卡牌。','再将「续脉医者」放进另一个己方空格。','点击结束回合旁的「执行计划并继续」。','两张牌同时部署，等待倒计时完成。','部署完成才叫登场。整局第一回合不能攻击。','把40秒的「焚身执仪者」放进己方空格。','回合只剩7秒。点击按钮观察截止时间。','回合结束，双方未完成部署的牌都会除外。','已登场怪物保留，未完成部署的牌除外。','选己方剑士，再选敌方怪物；有怪物时不能直攻角色。','等待攻击预告；怪物战斗时双方互相伤害。','敌方怪物已清空，选医者再点敌方角色。','等待直接攻击命中。','已学会部署、暂停、除外与攻击。'];
 const shortEn=['Tap Tactical Pause to plan two cards.','Tap or drag Flamebound Swordsman up to a friendly slot.','This is a preview: no time or cards spent yet.','Place Lifeline Healer in another friendly slot.','Tap Execute & Resume beside End Turn.','Both cards deploy together. Wait for their timers.','Deployment completed: arrival. No attacks on the opening turn.','Place the 40s Immolation Ritualist in a friendly slot.','Only 7s remain. Continue to watch the deadline.','Turn end banishes both sides’ unfinished cards.','Ready monsters remain; unfinished cards are banished.','Select your swordsman, then the enemy monster. Monsters block hero attacks.','Wait for impact. Both monsters damage each other.','No enemy monsters remain. Select the healer, then the enemy hero.','Wait for the direct attack to hit.','You have learned deployment, pause, banishment and attacks.'];
 let shownStep=-1;const base=renderTutorial;renderTutorial=function(){base();if(!mobile()||!tutorial)return;if(shownStep!==tutorial.step){shownStep=tutorial.step;tutorialPanel.classList.remove('expanded');document.body.classList.remove('mobile-inspecting');}if(!tutorialPanel.classList.contains('expanded'))$('tutorialBody').textContent=(en?shortEn:shortZh)[tutorial.step];};
 $('tutorialTitle').onclick=()=>{if(mobile()){tutorialPanel.classList.toggle('expanded');renderTutorial();}};
 function layout(){if(mobile()){document.body.classList.remove('mobile-inspecting');$('endTurn').before(pause);document.querySelector('.turnbar').after(tutorialPanel);}else{pauseAnchor.after(pause);tutorialAnchor.after(tutorialPanel);}sizeSlots();}
 function sizeSlots(){if(!mobile())return;const mat=document.querySelector('.duelmat'),board=$('board0');const size=Math.max(30,Math.min(100,(mat.clientHeight-24)/2,(board.clientWidth-(game.c.boardSlots-1)*5)/game.c.boardSlots));document.documentElement.style.setProperty('--mobile-slot',Math.floor(size)+'px');}
 new ResizeObserver(sizeSlots).observe(document.querySelector('.duelmat'));addEventListener('resize',layout);layout();render();
 // A second tap opens the selected card's details; the first tap still selects a play/attack.
 let previous=null;document.querySelector('.arena').addEventListener('click',e=>{if(!mobile()||tutorial||document.body.classList.contains('vp-selecting'))return;const card=e.target.closest('[data-hand],[data-unit]');if(!card){document.body.classList.remove('mobile-inspecting');previous=null;return;}const id=card.dataset.hand||card.dataset.unit;if(previous===id){document.body.classList.add('mobile-inspecting');inspector.scrollTop=0;}else document.body.classList.remove('mobile-inspecting');previous=id;});
})();

(function(){
const b=document.createElement('button');b.id='battleRelics';b.textContent=APP_LANGUAGE==='en'?'Run relics':'旅程遗物';$('endTurn').before(b);
const d=document.createElement('dialog');d.id='battleRelicDialog';d.innerHTML='<div class="relic-content"></div><button class="relic-close">'+(APP_LANGUAGE==='en'?'Close':'关闭')+'</button>';document.body.append(d);let resume=false;
b.onclick=()=>{resume=game.running;game.running=false;const en=APP_LANGUAGE==='en';d.querySelector('.relic-content').innerHTML=(game.relics||[]).map(k=>{const r=WorldwalkerRelics.DATA[k];return '<section><h3>'+r.icon+' '+(en?r.en:r.name)+'</h3><p>'+(en?r.english:r.text)+'</p></section>';}).join('')||'<p>'+(en?'No campaign relics in this battle.':'当前对局没有战役遗物。')+'</p>';d.showModal();};
d.querySelector('button').onclick=()=>d.close();d.addEventListener('close',()=>{if(resume&&!game.ended&&!planning&&!game.triggerRequest&&!game.orderRequest)game.running=true;last=performance.now();});
})();

(function(){
 const {ACTIVE}=WorldwalkerRelicExpansion;
 const button=document.getElementById('battleRelics'),dialog=document.getElementById('battleRelicDialog');
 const content=dialog.querySelector('.relic-content');
 const en=APP_LANGUAGE==='en',tr=(zh,english)=>en?english:zh;
 const open=button.onclick;
 const name=key=>WorldwalkerRelics.DATA[key][en?'en':'name'];
 const label=id=>{
  if(id==='damage')return tr('造成 5 点伤害','Deal 5 damage');
  if(id==='recycle')return tr('洗回两张并抽牌','Shuffle two cards and draw');
  const u=game.locate(id)?.u||game.exiled.find(x=>x.id===id);
  if(!u)return String(id);
  const slot=game.p[0].board.indexOf(u);
  return game.c.cards[u.key].short+(slot>=0?` · ${tr('格位','Slot')} ${slot+1}`:'');
 };
 const available=()=>side===0&&!game.triggerRequest&&!game.orderRequest?ACTIVE.filter(id=>game.relicOptions(id).length):[];
 const renderOptions=(id,picks=[])=>{
  let options=game.relicOptions(id);
  if(id==='twinDial'&&picks.length)options=options.filter(x=>x!==picks[0]);
  if(id==='lastBell'&&picks[0]==='recycle'){
   const used=game.exiled.find(x=>x.id===picks[1]);
   options=game.exiled.filter(x=>x.owner===0&&x.key!==used?.key).map(x=>x.id);
  }
  const hint=id==='twinDial'?(picks.length?tr('选要加快的牌','Choose the card to speed up'):tr('选要延后的牌','Choose the card to delay')):tr('选择目标或效果','Choose a target or effect');
  content.innerHTML=`<section><h3>${esc(name(id))}</h3><p>${esc(hint)}</p><div class="relic-picks">${options.map((option,i)=>`<button data-relic-pick="${i}">${esc(label(option))}</button>`).join('')}</div><button data-relic-back>${tr('返回','Back')}</button></section>`;
  content.onclick=event=>{
   const b=event.target.closest('button');
   if(b?.hasAttribute('data-relic-back')){list();return;}
   if(b?.dataset.relicPick===undefined)return;
   const next=[...picks,options[Number(b.dataset.relicPick)]];
   if(id==='twinDial'&&next.length===1||id==='lastBell'&&next[0]==='recycle'&&next.length<3){renderOptions(id,next);return;}
   const current=game;
   if(!planning)current.running=true;
   const result=issue('useRelic',0,id,...next);
   if(!planning)current.running=false;
   if(result){dialog.close();render();}
   else{list();notice(tr('当前目标或时机已改变。','That target or timing is no longer valid.'));}
  };
 };
 function list(){
  const ids=available();
  const mark=side===0&&game.relicDocket;
  content.onclick=event=>{
   const id=event.target.closest('[data-use-relic]')?.dataset.useRelic;
   if(id)renderOptions(id);
  };
  content.innerHTML=(ids.length?`<section><h3>${tr('现在可用','Available now')}</h3><div class="relic-picks">${ids.map(id=>`<button data-use-relic="${id}">${esc(name(id))}</button>`).join('')}</div></section>`:'')+
   (mark?`<section><p>${tr('已秘密标记','Privately marked')}`+' · '+esc(game.c.cards[mark.key].short)+'</p></section>':'')+
   (game.relics||[]).map(id=>{
    const data=WorldwalkerRelics.DATA[id];
    return `<section><h3>${data.icon} ${esc(name(id))}</h3><p>${esc(en?data.english:data.text)}</p></section>`;
   }).join('');
 }
 button.onclick=()=>{open();list();};
 const base=render;
 render=function(){
  base();
  const ids=available();
  const mark=side===0&&game.relicDocket;
  button.textContent=tr('旅程遗物','Run relics')+(ids.length?` · ${ids.length}`:mark?' ◉':'');
  if(planning||dialog.open||!game.running)return;
  const reaction=ids.find(id=>id==='gapWhistle'||id==='lockBox');
  if(!reaction)return;
  const signature=reaction==='gapWhistle'?
   game.events.find(e=>e.owner===1&&e.target.owner===0&&e.target.id==='hero')?.id:game.relicLockOffer.ids.join(',');
  if(game.relicReactionShown?.[reaction]===signature)return;
  (game.relicReactionShown??={})[reaction]=signature;
  button.onclick();
  renderOptions(reaction);
 };
})();

