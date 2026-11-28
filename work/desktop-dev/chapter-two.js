(function(root){
'use strict';

const nodes=[
 ['N01','story','封锁线外','Beyond the Cordon','beat',['N02'],95,320],
 ['N02','battle','拦截命令','Orders to Intercept','beat',['N03','N04','N05'],260,320],
 ['N03','story','保留样本','Preserve the Sample','beat',['N05'],445,153],
 ['N04','battle','树影试探','Tree Shadow’s Probe','spellcontrol',['N05'],445,476],
 ['N05','story','两份命令','Two Orders','beat',['N06','N07','N08','rest'],630,320],
 ['N06','battle','封锁中的士兵','Soldiers in the Cordon','beat',['N08'],830,150],
 ['N07','story','读数边界','Limits of the Readings','spellcontrol',['N08'],830,320],
 ['rest','rest','山侧避风处','Shelter on the Ridge','beat',['N08'],830,478],
 ['N08','story','封印之下','Beneath the Seal','spellcontrol',['N09'],1040,320],
 ['N09','boss','扣留线','The Detention Line','beat',['N10'],1240,320],
 ['N10','story','证据归处','Custody of the Evidence','beat',[],1445,320]
].map(([id,type,name,en,faction,next,x,y])=>({
 id:'c2-'+id,type,name,en,faction,next:next.map(k=>'c2-'+k),x,y,chapter:2
}));
const descriptions={
 N01:['波动越过山坡，消失在封锁线后。警示牌要求所有人止步，里面却还有观察者的灯火。你刚刚维持住的轮廓微微颤动。','The fluctuation slips over the hill and vanishes beyond a cordon. Signs warn everyone away, yet observation lamps still burn inside. Your newly stable form trembles.'],
 N02:['雪线队长拦在路中：“异常对象必须留在封锁区内。”士兵低声提醒：“调查组要求保留观察对象。”队长答道：“那就先扣留。”','The Snowline captain bars the road. “Anomalies stay inside the cordon.” A soldier whispers, “The investigators want the subject preserved.” The captain replies, “Then detain it first.”'],
 N03:['研究员想保留连续记录。他只请求观察你外部的术式表现，你可以保持距离。','The researcher wants an unbroken record. He asks only to observe how your spells appear from outside. You can keep your distance.'],
 N04:['来者自称树影调查员。他发现你能重构不同的术式，要求你在调查结束前停下。','The stranger introduces himself as a Tree Shadow investigator. He has noticed you reconstructing different spells and asks you to stop until the inquiry is finished.'],
 N05:['一份文书要求扣留异常，另一份要求保留观察对象。两份命令来自不同的人。','One document orders detention. The other asks that the subject be preserved. They came from different people.'],
 N06:['你绕进山侧哨线。一名负伤士兵仍按安全命令守着通道。','You take the ridge route. A wounded soldier still guards the passage under the standing security order.'],
 N07:['现场笔记并列记下影尺读数与枢光观察。批注只有一句：“不足定性。”','Field notes set Shadow Ruler readings beside Pivotlight observations. The margin reads, “Insufficient to conclude.”'],
 rest:['风在岩壁外掠过。这里可以暂时停下，让散逸的轮廓回稳。','Wind sweeps past the rock face. Here you can stop long enough for your fraying form to steady.'],
 N08:['研究员与树影调查员在观测处对照原始记录。','At the observation post, the researcher and the Tree Shadow investigator compare the original records.'],
 N09:['驻防指挥官挡在扣留线上：“记录也不足以证明放它离开是安全的。先隔离，再核验。”','The garrison commander holds the detention line. “The records do not prove it is safe to let you leave. Isolate first. Verify after.”'],
 N10:['扣留线已破。指挥官下令回收伤员，封锁仍未撤销。巡逻接替前，山侧道路还有短暂的通行窗口。','The detention line has broken. The commander calls back his troops to recover the wounded. The cordon remains in force. The ridge road is briefly open before the relief patrol arrives.']
};
for(const node of nodes)node.story=descriptions[node.id.slice(3)][0];

const supplies=[
 {type:'camp',name:'山道织点',en:'Ridge Weaving Site',story:'山缝间留着微弱的魔力。这里可以重新整理旅途中同化的术式。',enStory:'A trace of magic lingers in the cleft. Here you can rearrange the spells you have assimilated.'},
 {type:'chest',name:'遗落补给箱',en:'Abandoned Supply Cache',story:'撤下哨线的人留了一箱补给。锁扣已经松开。',enStory:'The retreating patrol left a supply crate behind. Its latch is already loose.'},
 {type:'shop',name:'山道行商',en:'Ridge Trader',story:'一名行商等在封锁线的缝隙处，愿用残响换取结晶。',enStory:'A trader waits in a gap in the cordon, offering echoes for crystals.'}
];

const extraEncounters=[
 ['c2-optional-ember-buyers','山口交易点','Pass Trading Post','买家把失败仪式的残页夹在货单里。你靠近时，他们开始收拾行装。','The merchants have slipped pages from the failed rite into their invoices. They start packing as you approach.'],
 ['ch2-shadow-seal','封缄复核点','Seal Review Post','复核队守住一处尚未查清的异常。','A review team guards an anomaly it has yet to explain.'],
 ['ch2-shadow-blackbox','黑箱转运道','Black Box Transit','一行人押送一只密封的记录箱，拒绝透露它的来历。','A team escorts a sealed box of records and refuses to discuss its origin.'],
 ['c2-optional-gray-crate','灰箱押运道','Grey Crate Transit','重装护卫把货箱拦在山道中央。','Heavy guards block the ridge road with their cargo.'],
 ['c2-optional-failed-echo','废仪记录点','Abandoned Rite Records','烧焦的名册旁，仍有仪式余火在低声应答。','Beside a charred register, the embers of the failed rite still answer.']
];
// Star Orbit encounters only appear on the long chapter map, at fixed side slots.
const orbitEncounters=[
 ['c2-orbit-survey','星轨测轨点','Orbit Survey Post','几座测轨架立在山脊上，指针在双方的脚步声里照常走动。','Survey frames stand on the ridge. Their needles keep moving whoever is walking past.'],
 ['c2-orbit-conjunction','合轨观测站','Conjunction Observatory','观测站的环架同时转到一处，守夜人等的正是这一刻。','Every ring of the observatory turns to the same mark. The night watch has been waiting for this moment.']
];
// Tide Level encounters only appear on the long chapter map, at fixed side slots.
const tideEncounters=[
 ['c2-tide-ebbwatch','落潮观测点','Ebb Watch Post','退潮后的浅滩上，测潮人正把下一班的潮位刻在木桩上。','On the shallows after the ebb, tide-watchers carve the next shift’s level into the posts.'],
 ['c2-tide-verdict','满潮裁决庭','Full Tide Verdict Court','潮水漫过石阶，裁决者等的不是涨潮，是你把牌打完的那一刻。','The tide climbs the steps. The verdict-keeper waits not for the flood, but for the moment your hand is empty.']
];
const weavingDetour={...supplies[0],id:'c2-weaving-detour',chapter:2,faction:'beat'};
let configured=false;

function connectChapterTwo(graph,canChange=()=>true){
 const link=(from,to,minX)=>{
  const a=graph.get(from),b=graph.get(to);
  if(!a||!b||!canChange(from)||!canChange(to))return;
  b.x=Math.max(b.x,minX);
  if(!a.next.includes(to))a.next.push(to);
 };
 link('c2-N04','c2-optional-ember-buyers',540);
 const supply=[...graph.values()].find(n=>n.id.startsWith('c2-supply-')&&n.next.includes('c2-N05'));
 if(supply){
  const neighbour=supply.y<320?'c2-N03':'c2-N04';
  link(neighbour,supply.id,530);
 }
 link('c2-N06','c2-N07',910);
 const elite=extraEncounters.slice(1).map(([id])=>graph.get(id)).find(Boolean);
 if(elite)link(elite.id,'c2-rest',920);
}

function generateMap(seed){
 // Use a separate seeded stream so map choices never alter the reward RNG.
 let state=Math.imul(seed^0x68e31da4,0x85ebca6b)>>>0;
 const random=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
 const pick=xs=>xs[Math.floor(random()*xs.length)];
 const jitter=n=>Math.round((random()*2-1)*n);
 const graph=new Map(nodes.map(n=>[n.id,{...n,next:[...n.next]}]));
 const opening=['c2-N03','c2-N04'];
 const middle=['c2-N06','c2-N07','c2-rest'];
 if(random()<.6)graph.delete(pick(opening));
 const unused=pick(middle);
 graph.delete(unused);

 const supply=pick(supplies),afterPatrol=random()<.5;
 const junction=graph.get(afterPatrol?'c2-N02':'c2-N05');
 const anchor=afterPatrol?{x:445,y:320}:nodes.find(n=>n.id===unused);
 const id='c2-supply-'+supply.type;
 graph.set(id,{...supply,id,chapter:2,faction:'beat',x:anchor.x,y:anchor.y,
  next:[afterPatrol?'c2-N05':'c2-N08']});
 junction.next.push(id);
 if(configured){
  for(const n of graph.values())if(encounters[n.id])n.type=encounters[n.id].tier;
  const [early,...elites]=extraEncounters;
  const addEncounter=([id,name,en,story],from,to,x,y,depth)=>{
   const {tier,faction}=encounters[id];
   graph.set(id,{id,name,en,story,type:tier,faction,chapter:2,depth,x,y,next:[to]});
   graph.get(from).next.push(id);
  };
  addEncounter(early,'c2-N02','c2-N05',480,530,3);
  addEncounter(pick(elites),'c2-N05','c2-N08',880,530,6);
  const from=pick(['c2-N05','c2-N08']),late=from==='c2-N08';
  const side=pick([-1,1]),x=late?1145:940,y=320+side*(late?94:102);
  const to=late?'c2-N09':'c2-N08';
  graph.set(weavingDetour.id,{...weavingDetour,x,y,next:[to]});
  graph.get(from).next.push(weavingDetour.id);
  if(!late){
   for(const branch of graph.values()){
    if(branch.id!==weavingDetour.id&&branch.next.includes(to)&&branch.x>=780&&branch.x<=875&&
       Math.abs(branch.y-y)<=130)branch.next.push(weavingDetour.id);
   }
  }
 }
 for(const [id,n] of graph)graph.set(id,{...n,x:n.x+jitter(16),y:n.y+jitter(22),next:n.next.filter(k=>graph.has(k))});
 if(configured)connectChapterTwo(graph);
 return [...graph.values()];
}

function generateLongMap(C,seed){
 const geography={rng:(seed^0xc20df11a)>>>0};
 const pick=items=>items[Math.floor(C.random(geography)*items.length)];
 const base=C.generateMap(geography.rng);
 const stories=new Map(nodes.map(node=>[node.id,node]));
 const extras=new Map([...extraEncounters,...orbitEncounters,...tideEncounters].map(([id,name,en,story])=>[id,{id,name,story}]));
 const checkpoints=new Map([[0,'c2-N01'],[1,'c2-N02'],[10,'c2-N05'],[23,'c2-N08'],[28,'c2-N09'],[29,'c2-N10']]);
 const side=new Map();
 const placeSide=(ids,slots)=>{
  for(const id of ids){
   const depth=pick(slots);
   slots.splice(slots.indexOf(depth),1);
   side.set(depth,{id,lane:pick([0,1,2])});
  }
 };
 placeSide(['c2-N03','c2-N04','c2-optional-ember-buyers'],[4,5,9]);
 placeSide(['c2-N06','c2-N07'],[13,15,19]);
 placeSide(extraEncounters.slice(1).map(([id])=>id),[20,21,22,24,25]);
 placeSide(orbitEncounters.filter(([id])=>encounters[id]).slice(0,1).map(([id])=>id),[6,7,8]);
 placeSide(orbitEncounters.filter(([id])=>encounters[id]).slice(1).map(([id])=>id),[16,17,18]);
 placeSide(tideEncounters.filter(([id])=>encounters[id]).slice(0,1).map(([id])=>id),[2,3,11]);
 placeSide(tideEncounters.filter(([id])=>encounters[id]).slice(1).map(([id])=>id),[12,14,26]);
 const battles=Object.keys(encounters).filter(id=>encounters[id].tier==='battle');
 const elites=Object.keys(encounters).filter(id=>encounters[id].tier==='elite');
 const rest=stories.get('c2-rest');
 const suppliesByType={rest,chest:supplies[1],shop:supplies[2]};
 const placed=[];
 for(const node of base){
  const {depth}=node,lane=Number(node.id.at(-1));
  const fixed=checkpoints.get(depth);
  if(fixed&&lane>0)continue;
  const id=fixed||(side.get(depth)?.lane===lane?side.get(depth).id:null);
  const entry=encounters[id];
  if(id){
   const event=stories.get(id)||extras.get(id);
   placed.push({...node,...event,chapter:2,depth,type:entry?.tier||event.type,faction:entry?.faction||event.faction});
  }else if(node.type==='battle'||node.type==='elite'){
   const encounterId=pick(node.type==='elite'?elites:battles);
   const enemy=encounters[encounterId];
   const event=stories.get(encounterId)||extras.get(encounterId);
   placed.push({...node,id:'c2-'+node.id,chapter:2,encounterId,name:enemy.name,faction:enemy.faction,story:event.story});
  }else{
   const place=suppliesByType[node.type]||supplies[0];
   placed.push({...node,id:'c2-'+node.id,chapter:2,name:place.name,story:place.story});
  }
 }
 return C.layoutCampaignPaths(placed,geography.rng,{prefix:'c2-',campNames:[supplies[0].name],campStory:supplies[0].story});
}

const encounters={
 'c2-N02':{name:'雪线巡逻队',en:'Snowline Patrol',description:'先用盾卫守线，再派小队轮换。',enDescription:'Shieldbearers hold the line while patrol units rotate.',hp:27,
  cards:{vanguard:5,bulwark:4,medic:3,veteran:3,relief:3,relayrider:4,rearguard:4,snowdispatch:2,command:2}},
 'c2-N04':{name:'树影调查员',en:'Tree Shadow Investigator',description:'以封条和记忆回拨拖延部署。',enDescription:'Seals and recalled spells disrupt your deployment.',hp:29,
  cards:{recorder:5,delaynote:5,archive:4,ceasefire:3,seal:3,patrol:3,arbiter:3,lantern:4}},
 'c2-N06':{name:'山侧驻防小队',en:'Ridge Detachment',description:'断后卫兵与整备官护住哨线。',enDescription:'Rear guards and quartermasters protect the checkpoint.',hp:30,
  cards:{bulwark:4,medic:4,veteran:3,quartermaster:4,rearguard:5,relayrider:3,relief:3,snowdispatch:4}},
 'c2-N09':{name:'驻防指挥官',en:'Garrison Commander',description:'持盾卫士守住阵线，短拍加快魔剑士登场，换防号角和断章冲击让其持续接管场面。',enDescription:'Shieldbearers hold the line while Short Beat speeds up the Breakers, who cycle Relief Horn and Fracture to control the field.',
  hp:42,cards:{vanguard:2,bulwark:4,medic:2,veteran:2,breaker:4,command:2,relief:3,quartermaster:2,rearguard:2,snowdispatch:2,offbeat:3,fracture:2}}
};
const translations={};
for(const node of nodes){
 translations[node.name]=node.en;
 translations[node.story]=descriptions[node.id.slice(3)][1];
}
for(const n of supplies){
 translations[n.name]=n.en;
 translations[n.story]=n.enStory;
}
for(const entry of Object.values(encounters)){
 translations[entry.name]=entry.en;
 translations[entry.description]=entry.enDescription;
}

function configureEncounters(recommendations){
 const localized={
  'c2-N02':['Snowline Detention Patrol','Rotates scouts and shieldbearers to control the road.'],
  'ch2-shadow-probe':['Tree Shadow Advance Investigators','Disrupts deployments while its advance team builds pressure.'],
  'c2-optional-ember-buyers':['Exiled Ember Buyers','Turns discarded cards and relics of the failed rite into direct damage.'],
  'c2-N06':['Ridge Casualty Relief Team','Rotates wounded soldiers and brings fresh units to the front.'],
  'ch2-shadow-seal':['Seal Review Team','Applies delays and denial to break tightly timed deployments.'],
  'ch2-shadow-blackbox':['Black Box Transfer Team','Disrupts the field while recycling its control spells.'],
  'c2-optional-gray-crate':['Grey Crate Escort','Brings heavy equipment and powerful carriers to the ridge.'],
  'c2-optional-failed-echo':['Echo of the Failed Rite Register','Uses the graveyard and banished cards to fuel bursts of damage.'],
  'c2-N09':['Detention Line Commander','Uses Snowline rotations and weapons to protect its finishers.'],
  'c2-orbit-survey':['Star Orbit Survey Team','Keeps pulsing on both turns to wear down your deployed monsters.'],
  'c2-orbit-conjunction':['Conjunction Observatory Watch','Aligns its orbits, shortens your turns and cashes in its pulses with Falling Star.'],
  'c2-tide-ebbwatch':['Ebb Watch Post','Reads the tide level and turns the second half of each turn into chip damage and attrition.'],
  'c2-tide-verdict':['Full Tide Verdict Court','Builds a wide Tide board, then cashes in its ebb resolutions with an uncapped Full Tide Verdict.']
 };
 for(const deck of recommendations){
  const id=deck.id==='ch2-shadow-probe'?'c2-N04':deck.id;
  const [en,enDescription]=localized[deck.id];
  encounters[id]={name:deck.name,en,description:deck.plan,enDescription,hp:deck.hp,cards:deck.counts,tier:deck.tier,faction:deck.faction};
  translations[deck.name]=en;
  translations[deck.plan]=enDescription;
 }
 for(const [,name,en,story,enStory] of [...extraEncounters,...orbitEncounters]){
  translations[name]=en;
  translations[story]=enStory;
 }
 configured=true;
}

function refreshMap(C,r){
 if(!configured||r.chapter!==2||['won','lost'].includes(r.phase))return r;
 if(r.chapterTwo.longMapVersion===1)return r;
 const mesh=()=>{
  if(r.chapterTwo.routeMeshVersion===1)return r;
  const graph=new Map(r.nodes.filter(n=>n.chapter===2).map(n=>[n.id,n]));
  const atFork=['map','relic'].includes(r.phase)&&r.visited.includes(r.current);
  connectChapterTwo(graph,id=>!r.visited.includes(id)||(atFork&&id===r.current));
  if(atFork)r.frontier=[...new Set([...r.frontier,...(graph.get(r.current)?.next||[])])];
  r.chapterTwo.routeMeshVersion=1;
  return r;
 };
 if(r.chapterTwo.encountersVersion===2)return mesh();
 const updated=new Map(generateMap(r.seed).map(node=>[node.id,node]));
 const canExtend=id=>!r.visited.includes(id)||(r.phase==='map'&&r.current===id);
 for(const [junction,options] of [['c2-N02',extraEncounters.slice(0,1)],['c2-N05',extraEncounters.slice(1)]]){
  const from=C.node(junction,r);
  if(!from||!canExtend(junction))continue;
  const branch=options.map(([id])=>updated.get(id)).find(Boolean);
  if(!branch||C.node(branch.id,r))continue;
  r.nodes.push(branch);
  from.next.push(branch.id);
  if(r.phase==='map'&&r.current===junction)r.frontier.push(branch.id);
 }
 const elite=C.node('c2-N06',r);
 if(elite&&r.current!==elite.id&&!r.visited.includes(elite.id))elite.type=encounters[elite.id].tier;
 const forced='c2-boss-prep',checkpoint=C.node('c2-N08',r);
 if(C.node(forced,r)&&canExtend(checkpoint.id)&&r.current!==forced&&!r.visited.includes(forced)){
  r.nodes=r.nodes.filter(node=>node.id!==forced);
  checkpoint.next=checkpoint.next.map(id=>id===forced?'c2-N09':id);
  r.frontier=r.frontier.map(id=>id===forced?'c2-N09':id);
 }
 const detour=updated.get(weavingDetour.id);
 const sources=[...updated.values()].filter(node=>node.next.includes(detour.id)&&canExtend(node.id))
  .map(node=>C.node(node.id,r)).filter(Boolean);
 if(sources.length&&!C.node(detour.id,r)&&!r.visited.includes(detour.next[0])&&r.current!==detour.next[0]){
  r.nodes.push(detour);
  for(const from of sources){
   from.next.push(detour.id);
   if(r.phase==='map'&&r.current===from.id)r.frontier.push(detour.id);
  }
 }
 r.chapterTwo.encountersVersion=2;
 return mesh();
}

function start(C,r,preview=false){
 if(r.chapter===2||(!preview&&r.phase!=='won')||(preview&&(r.phase!=='map'||r.visited.length||r.battles)))return false;
 r.chapter=2;
 if(Array.isArray(r.reservedChapterCards)){
  r.collection.push(...r.reservedChapterCards);
  delete r.reservedChapterCards;
 }
 r.chapterTwo={preview,observation:null,restraint:null,assimilation:false,claimedBattles:[],resolution:null,complete:false};
 const longMap=configured&&C.layoutCampaignPaths;
 if(configured)Object.assign(r.chapterTwo,{encountersVersion:2,routeMeshVersion:1});
 if(longMap)r.chapterTwo.longMapVersion=1;
 r.nodes=[...(r.nodes||C.NODES),...(longMap?generateLongMap(C,r.seed):generateMap(r.seed))];
 r.current=null;
 r.frontier=['c2-N01'];
 r.phase='map';
 C.connectCampaignCamps?.(r);
 C.routeEvents?.prepare(r);
 r.packs=null;
 r.shop=null;
 return true;
}
function decisionOptions(id){
 return ({'c2-N03':['allow','decline'],'c2-N06':['spare','move'],'c2-N10':['sealed','shared']})[id]||['continue'];
}
function finishScene(C,r,choice){
 if(r.chapter!==2||r.phase!=='story'||!decisionOptions(r.current).includes(choice))return false;
 const n=C.node(r.current,r),state=r.chapterTwo;
 if(n?.id==='c2-N06'&&state.pendingAfter==='c2-N06'){
  state.restraint=choice;
  delete state.pendingAfter;
  r.phase='map';
  return true;
 }
 if(!n||r.visited.includes(n.id))return false;
 if(n.id==='c2-N10'&&(state.resolution||!r.visited.includes('c2-N09')))return false;
 if(n.id==='c2-N03')state.observation=choice;
 if(n.id==='c2-N10'){
  state.resolution=choice;
  state.complete=true;
 }
 C.complete(r);
 return true;
}
function skipAssimilation(C,r){
 if(r.chapter!==2||r.phase!=='reward'||!['battle','boss'].includes(C.node(r.current,r)?.type))return false;
 C.complete(r);
 afterReward(r);
 return true;
}
function afterReward(r){
 if(r.current==='c2-N06'){
  r.chapterTwo.pendingAfter=r.current;
  if(r.phase==='relic')r.relicNextPhase='story';
  else r.phase='story';
 }
}
function install(C){
 const get=C.enemies.get;
 C.enemies.get=function(n){
  const entry=encounters[n.encounterId||n.id];
  return entry?{name:entry.name,description:entry.description,
   deck:Object.entries(entry.cards).flatMap(([key,count])=>Array(count).fill(key))}:get(n);
 };
 const spec=C.battleSpec;
 C.battleSpec=function(r,rules){
  const battle=spec(r,rules),node=C.node(battle.id,r),entry=encounters[node.encounterId||node.id];
  if(entry)battle.enemyHp=C.settings(r).nodes[battle.id]?.hp??entry.hp;
  return battle;
 };
 const claim=C.claim;
 C.claim=function(r,index){
  const kind=C.node(r.current,r)?.type;
  const out=claim(r,index);
  if(r.chapter===2){
   r.chapterTwo.assimilation=true;
   if(['battle','elite','boss'].includes(kind))(r.chapterTwo.claimedBattles??=[]).push(r.current);
   afterReward(r);
  }
  return out;
 };
}
const api={nodes,encounters,translations,configureEncounters,generateMap,refreshMap,start,decisionOptions,finishScene,skipAssimilation,install};
if(typeof module!=='undefined')module.exports=api;else root.WorldwalkerChapterTwo=api;
})(globalThis);
