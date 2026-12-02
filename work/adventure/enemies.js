(function(root){
// Every list is an explicit 30-card construction; adding a card to the catalogue never changes it.
// 2026-11-29: decks tuned to expected-HP-loss targets against a grown player deck (work/competition/claude-lab/magic/,
// deck-scan.cjs + ember-scan.cjs + apply-enemy-decks.cjs; targets and results in the 2026-11-29 work log).
const profiles={
 time:[
 ['灰烬搜寻者','拾灰送墓','以拾灰祭徒与小鬼送墓，余魂窑补伤害。',{ashvessel:3,cinderkeeper:4,ember:2,guard:3,imp:3,mend:3,rebirth:2,sacrifice:3,soulkiln:3,ashharvester:2,lantern:1,wayfarer:1}],
 ['余火集会','除外回收','藏烬容器与献祭怪物进入除外区，再由收割者与余火再燃回收。',{ashharvester:1,ashvessel:5,cinderkeeper:1,echo:2,ember:2,guard:1,rebirth:3,recall:2,reignite:3,sacrifice:2,lantern:4,wayfarer:4}],
 ['失控仪轨','残炉烧血','围绕焚炉引擎与失控余火形成送墓伤害。',{broker:3,cinderkeeper:3,ember:3,furnace:3,guard:2,imp:3,rebirth:2,sacrifice:3,soulkiln:3,ashharvester:3,lantern:1,wayfarer:1}],
 ['焚身守仪者','焚身连锁','以双重送墓监听与检索衔接烧血，需尽早处理场上的引擎。',{ashvessel:2,cinderkeeper:3,ember:3,furnace:3,guard:3,imp:4,rebirth:2,sacrifice:3,soulkiln:3,ashharvester:4}],
 ['残炉执仪官','余魂循环','兼顾除外回收与场面战斗，收割者会随送墓逐渐变强。',{ashharvester:4,ashvessel:3,cinderkeeper:4,reignite:2,sacrifice:3,rebirth:2,hell:4,soulkiln:3,ember:3,furnace:2}],
 ['余烬主祭','终焉仪式','送墓、除外与回收构成完整循环，终焉怪物提供爆发威胁。',{amulet:2,ashharvester:3,ashvessel:2,cinderkeeper:2,demon:1,echo:2,ember:3,furnace:2,guard:2,hell:1,imp:2,rebirth:2,recall:1,reignite:1,sacrifice:2,soulkiln:2}]
 ],
 beat:[
 // 2026-11-29: original decks kept. The 11-28 buff made them walls (rotation reuses bodies, so per-card buffs compounded);
 // the Snowline unit buff was rolled back to 25% instead (work/desktop-dev/full-buff-20261128.json).
 ['雪线巡逻队','轻装轮换','接力骑手与斥候反复回手，用低部署怪物保持压力。',{breaker:2,bulwark:3,lantern:5,medic:3,quartermaster:2,rearguard:2,relayrider:3,relief:3,snowdispatch:3,vanguard:2,wayfarer:2}],
 ['驻防哨卡','盾墙驻防','断后卫兵与盾卫形成防线，通过回手恢复生命。',{rearguard:5,bulwark:4,medic:4,relief:3,quartermaster:3,veteran:3,snowdispatch:3,breaker:3,command:2}],
 ['流动补给队','整备补给','整备官减时、指挥中心检索，以回手换取持续资源。',{command:2,lantern:4,medic:3,quartermaster:3,rearguard:3,relayrider:4,relief:4,snowdispatch:3,vanguard:3,wayfarer:1}],
 ['灰垒指挥官','连队指挥','指挥中心与换防号角维持轮换，老兵积累战意终结战斗。',{command:3,relief:4,veteran:4,vanguard:3,quartermaster:3,relayrider:3,breaker:4,medic:3,snowdispatch:3}],
 ['雪线重装队','重装反击','高生命前排保护老兵，通过撤回伤员和护盾延长场面优势。',{breaker:3,bulwark:3,medic:3,quartermaster:3,rearguard:4,relief:3,snowdispatch:3,veteran:4,lantern:2,wayfarer:2}],
 ['封锁区统领','魔剑封锁','小队守住前线，短拍加速魔剑士登场，再用断章冲击和极光冲击压制场面。',{vanguard:3,bulwark:2,medic:2,veteran:3,breaker:4,relief:3,command:1,quartermaster:2,relayrider:3,snowdispatch:2,offbeat:2,fracture:2,auroraimpact:1}]
 ],
 spellcontrol:[
 ['树影勘察组','先遣勘察','巡查与记录员干扰部署，裁定者负责推进伤害。',{arbiter:1,archive:2,delaynote:3,fracture:1,lantern:10,patrol:2,recorder:1,scribe:2,seal:2,siegewalker:1,wayfarer:5}],
 // 2026-11-29: 伏期 sources 10 → 5 (终刻裁定官 4→2, 迟滞裁定 3→1, 迟滞封条 3→2); this deck also meets early players.
 ['残式追踪者','时间追猎','回溯师配合封条拖慢部署，再由裁定者攻击。',{arbiter:1,archive:2,delaynote:2,edict:1,fracture:2,lantern:8,patrol:2,recorder:2,rewinder:2,scribe:2,siegewalker:1,wayfarer:5}],
 ['林间情报站','记忆回拨','记录员与回拨术反复回收资源，以怪物提供持续威胁。',{arbiter:2,archive:3,delaynote:3,fracture:3,lantern:7,recorder:3,scribe:2,seal:3,siegewalker:2,wayfarer:2}],
 ['封缄执行官','终刻执行','强延迟与封缄配合，迫使未完成部署的怪物在回合末除外。',{arbiter:3,archive:3,delaynote:3,edict:2,fracture:3,recorder:4,scribe:3,seal:3,siegewalker:3,lantern:2,wayfarer:1}],
 ['树影监察组','回溯监察','重置部署并回收除外资源，裁定者形成后期攻击压力。',{arbiter:2,archive:3,delaynote:3,fracture:2,recorder:2,reprieve:2,rewinder:3,scribe:4,siegewalker:2,lantern:4,wayfarer:3}],
 ['终刻观测者','终刻观测','延迟、回溯与封缄组成控制链，同时保留足够的攻击怪物。',{arbiter:7,borrowed:3,delaynote:3,recorder:8,seal:3,siegewalker:3,patrol:3}]
 ]
};
const opening={
 // 2026-11-29: original opening decks. The opening battle meets the unbuffed starter deck; after the 11-28 buff it won only
 // ~0–45% (83–96% before). Instead of diluting these decks, the depth-0 battle carries the 侦察队 (scout) rule: enemy
 // monsters arrive weakened (SCOUT below, applied in setup when spec.scout is set by campaign.js), plus enemy HP 20.
 // The Ember opening drops its single 失控余火 (it alone cost ~19 HP in the first fight); 失控余火 is an elite/boss threat now.
 time:['外缘拾灰','学徒与祭徒负责送墓，偶尔以余火反击。',{imp:5,cinderkeeper:5,sacrifice:3,rebirth:3,guard:2,soulkiln:2,ember:3,echo:2,lantern:3,wayfarer:2}],
 beat:['外围侦巡','接力骑手和医师轮换，靠小队逐步抢占场面。',{relayrider:4,vanguard:3,medic:4,quartermaster:3,rearguard:2,bulwark:2,relief:2,snowdispatch:3,lantern:4,wayfarer:3}],
 spellcontrol:['先遣勘察','巡痕使和书记干扰部署，全组只有一台负钟破城者。',{patrol:3,recorder:4,scribe:2,delaynote:3,fracture:3,arbiter:3,siegewalker:1,lantern:4,archive:2,seal:1,wayfarer:4}]
};
// 侦察队: enemy monsters lose this much ATK / HP when they arrive with their base stats (minimum 1).
// 2026-11-29: extended from depth 0 to chapter-one normal battles at depth 0–3 (campaign.js battleSpec). The 11-28 unit
// buff also strengthened enemy monsters, and the player meets these with the starter deck plus about one pack; Ember
// battles there had become walls (work log part 12).
const SCOUT={atk:1,hp:1};
function scoutRule(g,rule){
 const atk=rule.atk??SCOUT.atk,hp=rule.hp??SCOUT.hp,resolve=g.resolve;
 g.scoutRule={atk,hp};
 g.resolve=function(u){
  const arriving=u&&u.owner===1&&u.kind==='unit'&&u.state==='deploying';
  const out=resolve.call(this,u);
  if(arriving&&u.state==='ready'){const d=this.c.cards[u.key];
   if(u.atk===d.atk&&u.maxHp===d.hp){u.atk=Math.max(1,u.atk-atk);u.maxHp=Math.max(1,u.maxHp-hp);u.hp=Math.min(u.hp,u.maxHp);}}
  return out;};
 g.log('侦察队：敌方怪物登场时攻击−'+atk+'、生命−'+hp+'（最低1）');
}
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
function setup(Game,spec,ai=false){const g=new Game({...spec.rules,bot:true,aiVsAi:ai,fixedOpening:false,seed:spec.seed,deckTypes:['custom','custom']});g.campaignId=spec.id;g.p[0].hp=spec.hp;g.p[0].maxHp=spec.maxHp;g.p[1].hp=g.p[1].maxHp=spec.enemyHp;for(const [o,deck]of [[0,spec.deck],[1,spec.enemyDeck]]){if(!deck)throw Error('Missing campaign deck');const p=g.p[o];p.hand=[];p.deck=deck.map(k=>{if(!g.c.cards[k])throw Error('Unknown campaign card: '+k);return g.card(o,k);});for(let i=p.deck.length-1;i>0;i--){const j=Math.floor(g.random()*(i+1));[p.deck[i],p.deck[j]]=[p.deck[j],p.deck[i]];}for(let i=0;i<g.c.startHand;i++)g.draw(o);}g.applyRouteBattleEffects?.(spec.routeBattleEffects);if(spec.scout)scoutRule(g,spec.scout);return g;}
const api={profiles,get,setup};if(typeof module!=='undefined')module.exports=api;else root.CampaignEnemies=api;
})(globalThis);
