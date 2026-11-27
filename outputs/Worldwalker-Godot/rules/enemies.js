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
 ['封锁区统领','机动封锁','回手检索、整备减时与战意加攻相互配合。',{vanguard:3,bulwark:3,medic:3,veteran:4,breaker:4,relief:3,command:2,quartermaster:3,relayrider:3,snowdispatch:2}]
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
function get(n){const list=profiles[n.faction]||profiles.time;let p=list.find(p=>p[0]===n.name);if(!p){const h=[...n.id].reduce((a,c)=>(a*31+c.charCodeAt(0))>>>0,0);p=list[n.type==='boss'?5:n.type==='elite'?3+h%2:h%3];}return{name:p[1],description:p[2],deck:Object.entries(p[3]).flatMap(([k,count])=>Array(count).fill(k))};}
function setup(Game,spec,ai=false){const g=new Game({...spec.rules,bot:true,aiVsAi:ai,fixedOpening:false,seed:spec.seed,deckTypes:['custom','custom']});g.campaignId=spec.id;g.p[0].hp=spec.hp;g.p[0].maxHp=spec.maxHp;g.p[1].hp=g.p[1].maxHp=spec.enemyHp;for(const [o,deck]of [[0,spec.deck],[1,spec.enemyDeck]]){if(!deck)throw Error('Missing campaign deck');const p=g.p[o];p.hand=[];p.deck=deck.map(k=>{if(!g.c.cards[k])throw Error('Unknown campaign card: '+k);return g.card(o,k);});for(let i=p.deck.length-1;i>0;i--){const j=Math.floor(g.random()*(i+1));[p.deck[i],p.deck[j]]=[p.deck[j],p.deck[i]];}for(let i=0;i<g.c.startHand;i++)g.draw(o);}return g;}
const api={profiles,get,setup};if(typeof module!=='undefined')module.exports=api;else root.CampaignEnemies=api;
})(globalThis);
