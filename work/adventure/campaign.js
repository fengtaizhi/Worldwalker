(function(root){
const CFG=typeof module!=='undefined'?require('./config.js'):root.CampaignConfig;
const ENEMIES=typeof module!=='undefined'?require('./enemies.js'):root.CampaignEnemies;
const settings=r=>CFG.normalize(r.settings||{});
const NODES=[
 ['ash','battle','灰烬初醒',180,160,'time',['well','cache'],'破碎仪式留下最后一口余温。你没有名字，只认得召唤自己的频率。'],
 ['well','rest','断流井',355,430,'time',['embers','zealot'],'井底仍有未散的游离魔力。它们可以修补你正在消失的轮廓。'],
 ['cache','chest','弃置的祭箱',270,565,'time',['embers','zealot'],'仪式材料无人看管。封存其中的残响，也可以成为你的一部分。'],
 ['embers','battle','余烬祭所',145,350,'time',['loom'],'执仪者误以为仪式成功了。你吞下他们的术式，却没有回答祈祷。'],
 ['zealot','elite','焚身守仪者',205,65,'time',['loom'],'他以身体维持最后的火焰。更强的残响，也意味着更深的灼伤。'],
 ['loom','camp','失联织点',435,230,'time',['patrol','trader'],'这里曾是魔网的接续点。你可以暂时停留，将吸收的残响重新编织。'],
 ['patrol','battle','雪线哨站',605,170,'beat',['spring','armory'],'联邦驻军封锁了仪式遗址。他们看见了异常，却还不知道异常正在学会思考。'],
 ['trader','shop','无名行商',860,510,'beat',['patrol2'],'行商不问你的来历。他收取残响结晶，交付被封存的战斗记忆。'],
 ['patrol2','battle','废桥守军',660,335,'beat',['spring','armory'],'盾墙封住桥面。你开始理解，这些生命为何要站在彼此前面。'],
 ['spring','rest','融雪魔泉',990,85,'beat',['captain'],'融雪汇入断裂的地脉。短暂的休息，让你找回正在散逸的部分。'],
 ['armory','chest','雪线补给所',985,560,'beat',['captain'],'驻军撤离时没有来得及搬走全部物资。记忆还留在器械上。'],
 ['captain','elite','灰垒指挥官',865,100,'beat',['weave'],'这支驻军的指挥中枢仍在运转。击败它，才有机会离开封锁区。'],
 ['weave','camp','折光织室',1320,515,'spellcontrol',['inquiry','bazaar'],'同化得越多，你就越不像最初的那丝魔力。你开始主动选择自己将成为什么。'],
 ['inquiry','battle','树影调查组',1280,330,'spellcontrol',['sanctum'],'调查者循着失效的魔网而来。他们在记录你，也在试图规定你的形状。'],
 ['bazaar','shop','林缘回声集',1390,350,'spellcontrol',['inquiry2'],'有人已经开始交易关于你的传闻。你可以买回其中尚有用处的残响。'],
 ['inquiry2','battle','封缄前哨',1475,415,'spellcontrol',['sanctum'],'封条没有阻止你前进，只让每一步抵达得更晚。'],
 ['sanctum','rest','寂静根脉',1425,550,'spellcontrol',['core'],'最后的静默。前方有人正在将整片遗址的异常写进同一道封缄。'],
 ['core','boss','终刻观测者',1440,100,'spellcontrol',[],'你曾是一场失败仪式招来的回声。现在，你必须决定是否继续作为回声存在。']
].map(([id,type,name,x,y,faction,next,story])=>({id,type,name,x,y,faction,next,story}));
const WEAVE={
 spark:{name:'游离火花',kind:'unit',deploy:3,atk:2,hp:2,text:'①此牌登场时，给予敌方角色1点伤害。'},
 filament:{name:'牵丝微灵',kind:'unit',deploy:5,atk:2,hp:4,text:'①此牌登场时，使自己场上另一张剩余部署时间最长的牌剩余部署时间减少2s。'},
 shell:{name:'空壳载体',kind:'unit',deploy:7,atk:2,hp:7,text:'①此牌登场时，使己方角色回复2点生命。'},
 pulse:{name:'断网脉冲',kind:'spell',deploy:3,text:'①此牌倒计时结束时，对敌方当前生命最低的怪物造成3点伤害；若敌方没有怪物，给予敌方角色2点伤害。'},
 mend:{name:'回流缝合',kind:'spell',deploy:4,text:'①此牌倒计时结束时，使己方角色回复3点生命，然后抽一张牌。'},
 knot:{name:'初生结点',kind:'unit',deploy:9,atk:4,hp:5,text:'①此牌登场时，抽一张牌。'}
};
const EN={spark:['Loose Spark','① On arrival: deal 1 damage to the enemy hero.'],filament:['Thread Wisp','① On arrival: reduce the longest remaining deployment of another friendly card by 2s.'],shell:['Hollow Vessel','① On arrival: heal your hero by 2.'],pulse:['Severed Pulse','① At countdown end: deal 3 damage to the enemy monster with the lowest current HP; if none exists, deal 2 damage to the enemy hero.'],mend:['Returning Current','① At countdown end: heal your hero by 3, then draw a card.'],knot:['Nascent Node','① On arrival: draw a card.']};
function random(r){r.rng=(Math.imul(r.rng,1664525)+1013904223)>>>0;return r.rng/4294967296;}
function createLegacy(seed=Date.now(),raw={}){const c=CFG.normalize(raw),keys=Object.keys(WEAVE),size=Math.max(c.deckMin,Math.min(30,c.deckMax));return{settings:c,version:1,seed:seed>>>0,rng:seed>>>0,hp:c.startHp,maxHp:c.startHp,gold:c.startGold,deck:Array.from({length:size},(_,i)=>keys[i%keys.length]),collection:[],visited:[],frontier:['ash'],current:null,phase:'map',packs:null,shop:null,battles:0};}
// Seeded geography is stored in the run; reward RNG is independent.
function generateMap(seed,layers=10,finalPrep=false){
 const rng={rng:(seed^0x9e3779b9)>>>0},pick=xs=>xs[Math.floor(random(rng)*xs.length)],shuffle=xs=>{const a=[...xs];for(let i=a.length-1;i>0;i--){const j=Math.floor(random(rng)*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
 const factions=['time','beat','spellcontrol'],campLayers=[pick([3,4])],restLayers=[pick([7,8])],rows=[],nodes=[];
 for(let offset=10;offset<layers;offset+=10){campLayers.push(offset+pick([3,4]));restLayers.push(offset+pick([7,8]));}
 if(finalPrep&&restLayers.at(-1)===layers-2)restLayers[restLayers.length-1]=layers-3;
 const scale=layers/10;
 const names={time:{battle:['灰烬搜寻者','余火集会','失控仪轨'],elite:['焚身守仪者','残炉执仪官'],boss:['余烬主祭']},beat:{battle:['雪线巡逻队','驻防哨卡','流动补给队'],elite:['灰垒指挥官','雪线重装队'],boss:['封锁区统领']},spellcontrol:{battle:['树影勘察组','残式追踪者','林间情报站'],elite:['封缄执行官','树影监察组'],boss:['终刻观测者']}};
 const prose={time:'烬契的失败仪式散落在整片遗址。循着残存火焰而来的执仪者，正在回收尚未熄灭的术式。',beat:'雪线部队的驻守范围远超主堡。巡逻、运输与封锁线交错延伸，这里的驻军同样察觉了魔网的异常。',spellcontrol:'树影的调查者与情报人员已深入各处。他们追踪仪式残留和驻军动向，试图记录正在成形的你。'};
 const places={rest:['断流泉眼','地脉回流处','静息魔泉'],camp:['失联织点','折光织室','残网结点'],shop:['流动行商','回声交易所','林缘货摊'],chest:['遗落物资','封存祭箱','无主记忆匣']};
 const factionCycle=shuffle(factions);let encounters=0;
 for(let depth=0;depth<layers;depth++){
  const width=depth===0||depth===layers-1?1:pick([2,3]),row=[];
  for(let i=0;i<width;i++){
   const bossPrep=finalPrep&&depth===layers-2;
   const type=depth===layers-1?'boss':bossPrep?'camp':depth%10===0?'battle':depth%10===9?'elite':campLayers.includes(depth)?'camp':restLayers.includes(depth)?'rest':pick(depth<2?['battle','battle','rest','chest','shop']:['battle','battle','elite','rest','chest','shop','camp']);
   const combat=['battle','elite','boss'].includes(type),faction=combat?factionCycle[encounters++%3]:pick(factions),x=Math.round(85+depth*151+(random(rng)-.5)*30),y=Math.round(scale*(width===1?240+random(rng)*180:130+i*(370/(width-1))+(random(rng)-.5)*45));
   const name=bossPrep?'首领战备':pick(combat?names[faction][type]:places[type]);
   const n={id:`route_${depth}_${i}`,type,name,x,y,faction,depth,next:[],story:combat?prose[faction]:type==='camp'?'断裂的魔网仍在此留下织构。你可以停下，将已经同化的记忆重新排列。':type==='rest'?'地脉中尚有游离的魔力。吸收它们，可以修补你正在散逸的轮廓。':type==='shop'?'行商沿各方势力留下的道路流动，以残响结晶交换被封存的记忆。':'撤离的人留下了未能带走的记忆。它们不再属于任何一方。'};row.push(n);nodes.push(n);
   if(bossPrep)n.bossPrep=true;
  }rows.push(row);
 }
 // Monotone adjacent-layer links: branches and merges, no crossings or dead ends.
 for(let d=0;d<rows.length-1;d++){
  const a=rows[d],b=rows[d+1],link=(i,j)=>{if(!a[i].next.includes(b[j].id))a[i].next.push(b[j].id);};
  if(a.length===1)b.forEach((_,j)=>link(0,j));else if(b.length===1)a.forEach((_,i)=>link(i,0));else{
   let i=0,j=0;link(i,j);while(i<a.length-1||j<b.length-1){if(i===a.length-1)j++;else if(j===b.length-1)i++;else if(random(rng)<.5)i++;else j++;link(i,j);}
  }
 }
 return nodes;
}

function create(seed=Date.now(),raw={}){const r=createLegacy(seed,raw);r.deck=Array.from({length:r.deck.length},(_,i)=>['spark','spark','spark','filament','filament','filament','shell','shell','shell','shell','pulse','pulse','pulse','mend','mend','mend','knot','knot','knot','meshling','meshling','meshling','weaveanchor','weaveanchor','weaveanchor','weaveloom','weaveloom','weaveloom','weaveseed','weaveseed'][i%30]);r.nodes=generateMap(r.seed);r.frontier=[r.nodes[0].id];return r;}
function node(id,r){return (r?.nodes||NODES).find(n=>n.id===id);}
function enter(r,id){if(r.phase!=='map'||!r.frontier.includes(id))throw Error('此地点尚不可到达');r.current=id;r.phase=['battle','elite','boss'].includes(node(id,r).type)?'battle':node(id,r).type;}
function complete(r){const n=node(r.current,r);if(!n||r.visited.includes(n.id))throw Error('地点已结算');r.visited.push(n.id);r.frontier=[...n.next];r.phase=n.next.length?'map':'won';r.packs=null;r.shop=null;}
const POOLS={time:['imp','sacrifice','rebirth','guard','hell','ritual','ember','echo','reignite','furnace','amulet','recall'],beat:['vanguard','bulwark','medic','veteran','breaker','relief','command'],spellcontrol:['recorder','delaynote','ceasefire','borrowed','archive','seal'],neutral:['traveler','understudy','courier','tomorrow','contract','evacuate','offbeat','monument']};
POOLS.time.push('cinderkeeper','ashvessel','soulkiln','ashharvester');POOLS.beat.push('relayrider','quartermaster','rearguard','snowdispatch');POOLS.neutral.push('siegewalker','fracture','lantern','broker','wayfarer','sundial');POOLS.weave=[...Object.keys(WEAVE),'meshling','weaveanchor','weaveloom','weaveseed','lineweaver'];
const laterCards=new Set(['temperedsteelblade','temperedsteelshield','bloodkindlevanguard','brokencragguard','siphonblade','challengebanner','tacticalinsignia','armschampion','warbandsupport','eliteorccommander','armstothefront','siegeveteran','lineaxeman','ranklancer','riftchampion','unquenchedblade','bloodtax','orbitapprentice','orbitwatch','offsetbeacon','conjunctionofficer','longcyclecolossus','orbitscribe','companionstar','perihelionsentry','ephemeriskeeper','armillary','eccentricring','stalledastrolabe','derail','retrogradecomet','observatory','aphelion','dephase','orbitaltide','fixedchart','fallingstar','tidepicker','backtiderule','ebbwarden','flowcall','tidecut','doubletide','ebbhaul','tidemark','sunkentider','tidetable','tidewatch','flowrule','ebbcache','tidegate','ebbguard','fulltidecall','tidecutline','dualtidemark','undertowdiver','tidecolossus','fulltideverdict']);
function restrictChapterOne(r){
 if((r.chapter??1)!==1)return r;
 const reserved=Array.isArray(r.reservedChapterCards)?r.reservedChapterCards.filter(k=>laterCards.has(k)):[];
 const fallback=[...Object.keys(WEAVE)],replace=(key,i)=>laterCards.has(key)?fallback[i%fallback.length]:key;
 r.deck=r.deck.map((key,i)=>{
  if(laterCards.has(key))reserved.push(key);
  return replace(key,i);
 });
 r.collection=r.collection.filter(key=>{
  if(!laterCards.has(key))return true;
  reserved.push(key);
  return false;
 });
 if(reserved.length)r.reservedChapterCards=reserved;
 if(Array.isArray(r.packs))for(const pack of r.packs)if(Array.isArray(pack.cards))pack.cards=pack.cards.map(replace);
 if(Array.isArray(r.shop))for(const item of r.shop)if(Array.isArray(item.cards))item.cards=item.cards.map(replace);
 return r;
}
function pack(r,pool,count=6){return Array.from({length:count},()=>pool[Math.floor(random(r)*pool.length)]);}
function rewards(r){const n=node(r.current,r),c=settings(r),size=c.nodes[n.id]?.cards??c.packSize,pool=POOLS[n.faction],rare=n.type==='elite'||n.type==='boss';const mixed=r.chapter===2?[...POOLS.neutral,'tacticalinsignia']:POOLS.neutral;return Array.from({length:c.packChoices},(_,i)=>{const type=i%3;let cards;if(type===0){const bonus=n.faction==='beat'?['breaker','command']:n.faction==='time'?['demon','reignite']:['seal','recorder'];cards=rare?[...pack(r,pool,Math.max(0,size-2)),...bonus.slice(0,size)]:pack(r,pool,size);}else if(type===1)cards=[...pack(r,pool,Math.ceil(size/2)),...pack(r,mixed,Math.floor(size/2))];else cards=[...pack(r,POOLS.weave,Math.ceil(size*2/3)),...pack(r,POOLS.neutral,Math.floor(size/3))];return{name:['同化 · 当地记忆','交织 · 异质回声','自我 · 魔网复苏'][type],cards};});}
function add(r,cards){let overflow=0;for(const k of cards)if(r.deck.length<settings(r).deckMax)r.deck.push(k);else{r.collection.push(k);overflow++;}return overflow;}
function result(r,win,hp){if(r.phase!=='battle')throw Error('当前不在战斗');r.hp=Math.max(0,Math.min(r.maxHp,hp));if(!win){r.phase='lost';return;}r.battles++;const c=settings(r),n=node(r.current,r);r.gold+=c.nodes[n.id]?.gold??(n.type==='boss'?c.bossGold:n.type==='elite'?c.eliteGold:c.battleGold);r.phase='reward';r.packs=rewards(r);}
function claim(r,index){if(r.phase!=='reward'||!r.packs?.[index])throw Error('奖励不可领取');restrictChapterOne(r);const overflow=add(r,r.packs[index].cards);complete(r);return overflow;}
function editInventory(r,deck,collection){if(deck.length<settings(r).deckMin||deck.length>settings(r).deckMax)throw Error('卡组数量不符合当前调试规则');const count=xs=>JSON.stringify(Object.entries(xs.reduce((a,k)=>(a[k]=(a[k]||0)+1,a),{})).sort());if(count([...r.deck,...r.collection])!==count([...deck,...collection]))throw Error('只能调整本局拥有的牌');r.deck=[...deck];r.collection=[...collection];}
function edit(r,deck,collection){if(r.phase!=='camp')throw Error('此地点不能编组');editInventory(r,deck,collection);complete(r);}
function rest(r){if(r.phase!=='rest')throw Error('当前不在回复地点');r.hp=Math.min(r.maxHp,r.hp+settings(r).restHeal);complete(r);}
function chest(r){if(r.phase!=='chest')throw Error('宝箱不可领取');r.gold+=settings(r).chestGold;r.packs=rewards(r);r.phase='reward';}
function stock(r){if(r.phase!=='shop')throw Error('当前不在商店');restrictChapterOne(r);return r.shop??=Array.from({length:3},(_,i)=>({price:settings(r).shopBase+i*settings(r).shopStep,cards:pack(r,i===0?POOLS.weave:i===1?POOLS[node(r.current,r).faction]:POOLS.neutral,settings(r).packSize),sold:false}));}
function buy(r,index){const item=stock(r)[index];if(!item||item.sold||r.gold<item.price)throw Error('结晶不足或已售出');r.gold-=item.price;item.sold=true;return add(r,item.cards);}
function battleSpec(r,rules={}){restrictChapterOne(r);const n=node(r.current,r);return{id:n.id,deck:[...r.deck],hp:r.hp,maxHp:r.maxHp,seed:(r.seed+r.battles*991)>>>0,faction:n.faction,rules,enemyDeck:ENEMIES.get(n).deck,enemyHp:settings(r).nodes[n.id]?.hp??(n.type==='boss'?44:n.type==='elite'?34:n.faction==='time'||n.depth===0?20:28),...((n.depth<=3||n.id==='ash')&&n.type==='battle'&&(n.chapter||1)===1&&!String(n.id).startsWith('endless')?{scout:{}}:{})};}
const api={battleSpec,restrictChapterOne,enemies:ENEMIES,generateMap,createLegacy,settings,NODES,WEAVE,EN,POOLS,create,node,enter,complete,rewards,add,result,claim,edit,editInventory,rest,chest,stock,buy};if(typeof module!=='undefined')module.exports=api;else root.Campaign=api;
})(globalThis);
