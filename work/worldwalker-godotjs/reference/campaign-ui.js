
function installCampaignShop(C, cards, random) {
 const universal=['traveler','evacuate','tomorrow','sundial','lantern','pulse'];
 const counters=['warhunt','sinkline','nailedroad','leaveposition','gale'];
 const setups={
  meshling:({units})=>units.length>=6,
  borrowedshape:({units})=>units.filter(key=>cards[key].deploy>=7).length>=3,
  namescribe:({deck,has})=>deck.some(key=>cards[key].kind==='spell'&&has('time',key)),
  emptyinvitation:({units,has})=>new Set(units.filter(key=>has('time',key)&&cards[key].deploy<=7)).size>=2,
  keepbreath:({units,deck,has})=>units.filter(key=>has('time',key)).length>=4&&
   deck.some(key=>['sacrifice','rebirth','ashvessel','ashharvester','reignite','unansweredseat','misnamedwitness','lastchair'].includes(key)),
  relief:({units,has})=>new Set(units.filter(key=>has('beat',key))).size>=2,
  winter:({deck,has})=>deck.filter(key=>has('beat',key)).length>=3,
  snowlinecourier:({deck,has})=>deck.some(key=>has('beat',key)&&cards[key].kind==='spell'&&cards[key].deploy<=6),
  casualtyroll:({units,deck,has})=>units.filter(key=>has('beat',key)).length>=3&&
   deck.some(key=>['vanguard','relief','snowdispatch','snowlinemandate','relayrider','avalanche','leaveposition'].includes(key)),
  avalanche:({run,units,deck,has})=>(run.chapter===2||run.battles>=3)&&
   units.filter(key=>has('beat',key)).length>=4&&
   deck.some(key=>['vanguard','relief','snowdispatch','snowlinemandate','relayrider','slopesurveyor'].includes(key)),
  borrowed:({deck,has})=>deck.some(key=>key!=='borrowed'&&has('spellcontrol',key)&&cards[key].kind==='spell'),
  ceasefire:({deck,has})=>deck.some(key=>key!=='ceasefire'&&has('spellcontrol',key)&&cards[key].kind==='spell'),
  archive:({deck,has})=>deck.some(key=>key!=='archive'&&has('spellcontrol',key)&&cards[key].kind==='spell'),
  brokencragguard:({run})=>run.chapter===2||run.mode==='endless',
  temperedsteelblade:({run,units})=>(run.chapter===2||run.mode==='endless')&&units.some(key=>cards[key].atk>=5),
  temperedsteelshield:({run,units})=>(run.chapter===2||run.mode==='endless')&&units.some(key=>cards[key].atk>=5),
  ashdraw:({deck})=>deck.filter(key=>!cards[key].faction).length>=4,
  lineweaver:({deck})=>deck.filter(key=>cards[key].faction==='weave').length>=4,
  frozenline:({deck})=>new Set(deck.filter(key=>cards[key].faction==='garrison')).size>=3,
  rollcall:({deck})=>['relayrider','relief','snowdispatch','snowlinemandate','avalanche','leaveposition'].filter(key=>deck.includes(key)).length>=3,
  unquenchedblade:({run,deck})=>(run.chapter===2||run.mode==='endless')&&deck.some(key=>cards[key].faction==='arms'),
  bloodtax:({run,units})=>(run.chapter===2||run.mode==='endless')&&units.some(key=>cards[key].faction==='warband'),
  emptyboard:({deck})=>deck.some(key=>['avalanche','sinkline'].includes(key)),
  // Star Orbit singles open from chapter two, like the Arms cards.
  eccentricring:({run,deck})=>later(run)&&orbitCards(deck,true)>=2,
  offsetbeacon:({run,deck})=>later(run)&&orbitCards(deck,true)>=2,
  orbitscribe:({run,deck})=>later(run)&&deck.some(key=>cards[key].faction==='orbit'&&cards[key].kind==='spell'),
  fixedchart:({run,deck})=>later(run)&&deck.filter(key=>cards[key].orbit&&cards[key].kind==='unit').length>=3,
  fallingstar:({run,deck})=>later(run)&&orbitCards(deck,true)>=4
 };
 function later(run){return run.chapter===2||run.mode==='endless';}
 function orbitCards(deck,withPeriod){return deck.filter(key=>cards[key].faction==='orbit'&&(!withPeriod||cards[key].orbit)).length;}
 for(const key of [...universal,...counters,...Object.keys(setups)]){
  if(!cards[key])throw Error(`Unknown merchant card: ${key}`);
 }
 C.stock=run=>{
  if(run.phase!=='shop')throw Error('当前不在商店');
  C.restrictChapterOne(run);
  if(run.shop?.length&&run.shop.every(item=>item.single))return run.shop;
  const deck=run.deck,units=deck.filter(key=>cards[key].kind==='unit');
  const has=(faction,key)=>cards[key].faction===faction||C.POOLS[faction]?.includes(key);
  const suited=Object.keys(setups).filter(key=>setups[key]({run,deck,units,has}));
  const copies=new Map();
  for(const key of deck)copies.set(key,(copies.get(key)||0)+1);
  const {shopBase,shopStep}=C.settings(run);
  const base=Math.round(shopBase/2);
  const items=[];
  const take=(pool,extra)=>{
   const candidates=pool.filter(key=>!items.some(item=>item.cards[0]===key));
   if(!candidates.length)return false;
   const weights=candidates.map(key=>1/(1+(copies.get(key)||0)));
   let roll=random(run)*weights.reduce((total,weight)=>total+weight,0);
   const card=candidates.find((key,index)=>(roll-=weights[index])<0)||candidates.at(-1);
   items.push({single:true,cards:[card],price:base+extra,sold:false});
   return true;
  };
  take(universal,0);
  take(universal,0);
  take(counters,Math.round(shopStep/2));
  for(let i=0;i<2;i++)if(!take(suited,shopStep))take(universal,0);
  return run.shop=items;
 };
 C.buy=(run,index)=>{
  const item=C.stock(run)[index];
  if(!item||item.sold||run.gold<item.price)throw Error('结晶不足或已售出');
  const overflow=C.add(run,item.cards);
  run.gold-=item.price;
  item.sold=true;
  return overflow;
 };
}

installCampaignShop(Campaign,CARD_DATA,Campaign.random);
WorldwalkerRelicExpansion.installCampaign(Campaign);
const CAMPAIGN_MAPS={"1": "DATA", "2": "DATA"};
const achHadSave=!endlessMode&&!!(playerStorage.getItem('worldwalker-adventure-long-v1')||playerStorage.getItem('worldwalker-adventure-v1'));
'use strict';
const C=Campaign,$=id=>document.getElementById(id),STORE=endlessMode?WorldwalkerEndless.STORE:'worldwalker-adventure-long-v1';let run,focus='ash',draft=null,toastTimer,mapLanding=true;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function valid(r){if(!r||r.version!==1||(r.chapter===2&&(!r.chapterTwo||!Array.isArray(r.nodes)||!r.nodes.some(n=>n.id==='c2-N10')||(r.phase==='won'&&!['sealed','shared'].includes(r.chapterTwo.resolution))))||(endlessMode?!WorldwalkerEndless.validStage(r):r.mode===WorldwalkerEndless.MODE)||!['map','battle','reward','rest','chest','camp','shop','won','lost','relic','story','routeEvent'].includes(r.phase)||!Array.isArray(r.deck)||r.deck.length<C.settings(r).deckMin||r.deck.length>C.settings(r).deckMax||!Array.isArray(r.collection)||r.collection.length>10000||![...r.deck,...r.collection].every(k=>CARD_DATA[k])||!Array.isArray(r.visited)||!Array.isArray(r.frontier)||![...r.visited,...r.frontier].every(id=>C.node(id,r))||!Number.isFinite(r.hp)||r.hp<0||r.hp>r.maxHp||!Number.isFinite(r.gold)||r.gold<0||!Number.isFinite(r.rng))throw Error('旅程存档无效');if(r.phase==='routeEvent'&&!C.routeEvents.events[C.node(r.current,r)?.routeEvent])throw Error('旅程存档无效');return C.routeEvents.prepare(C.connectCampaignCamps(WorldwalkerChapterTwo.refreshMap(C,C.prepareCampaignRoutes(C.refreshPendingRewards(C.refreshRelicRewards(C.restrictChapterOne(r)))))));}
try{run=valid(loadLongPlayerRun());}catch{run=C.create(Date.now(),loadCampaignSettings());}
function loadLongPlayerRun(){
 const current=playerStorage.getItem(STORE);
 if(current!==null)return JSON.parse(current);
 const legacy=JSON.parse(playerStorage.getItem('worldwalker-adventure-v1'));
 const chapter=legacy?.chapter===2?2:1;
 if(legacy?.nodes?.some(node=>(node.chapter||1)===chapter&&node.depth===29))return legacy;
 return null;
}
function loadCampaignSettings(){try{return CampaignConfig.normalize(JSON.parse(playerStorage.getItem('worldwalker-campaign-config')||'{}'));}catch{return CampaignConfig.defaults();}}
function save(){try{playerStorage.setItem(STORE,JSON.stringify(run));}catch{toast('无法自动保存。');}}
function toast(t){$('toast').textContent=t;$('toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('show'),3500);}
const ICON={trail:'·',story:'✦',routeEvent:'?',battle:'⚔',elite:'♜',boss:'✺',rest:'♨',chest:'◇',camp:'⌘',shop:'¤'},TYPE={trail:'迂回小径',story:'剧情事件',routeEvent:'路边事件',battle:'遭遇战',elite:'精英战',boss:'章末首领',rest:'回复地点',chest:'宝箱',camp:'卡组调整',shop:'商店'};
function map(){if(!endlessMode)return drawCampaignOverview();const visited=run.visited.filter(id=>(C.node(id,run).chapter||1)===(run.chapter||1));const visible=new Set([...visited,...run.frontier]);for(const id of visited)C.node(id,run).next.forEach(x=>visible.add(x));if(!$("campaignRoutes")){const terrain='<image id="campaignTerrain" x="0" y="0" width="1550" height="650" preserveAspectRatio="none"/>';$('map').innerHTML=terrain+'<g id="campaignRoutes"></g>';}
const terrain=$('campaignTerrain'),chapter=String(run.chapter===2?2:1);
if(terrain.dataset.chapter!==chapter){
 terrain.setAttribute('href',CAMPAIGN_MAPS[chapter]);
 terrain.dataset.chapter=chapter;
}
const knownCamps=new Set(campPreviewIds());for(const id of knownCamps)visible.add(id);
const nextPaths=run.mode!=='endless'&&run.phase==='map'?run.frontier.flatMap(id=>
 C.node(id,run).next.filter(next=>!run.visited.includes(next)).map(next=>[id,next])):[];
for(const [,next] of nextPaths)visible.add(next);
const routeLine=(id,next,css)=>{const a=C.node(id,run),b=C.node(next,run);return `<path class="${css}" d="M${a.x} ${a.y} C${a.x+(b.x-a.x)*.38} ${a.y} ${b.x-(b.x-a.x)*.38} ${b.y} ${b.x} ${b.y}"/>`;};
const previewPaths=nextPaths.map(([id,next])=>routeLine(id,next,'route route-preview')).join('');
const paths=visited.flatMap(id=>C.node(id,run).next.map(next=>routeLine(id,next,'route'))).join('');
$('campaignRoutes').innerHTML=previewPaths+paths.replaceAll('class="route"','class="route-halo"')+paths+[...visible].map(id=>{const n=C.node(id,run),available=run.frontier.includes(id)&&run.phase==='map';return`<g class="node ${n.type==='trail'?'trail ':''}${knownCamps.has(id)&&!available&&!run.visited.includes(id)?'camp-preview ':''}${available?'available':run.visited.includes(id)?'visited':'inactive'}" data-node="${id}" tabindex="0" role="button" aria-label="${n.name}，${TYPE[n.type]}${available?'，可到达':''}"><circle cx="${n.x}" cy="${n.y}" r="26"/><text class="symbol" x="${n.x}" y="${n.y+8}">${run.visited.includes(id)?'✓':ICON[n.type]}</text><text class="label" x="${n.x}" y="${n.y+49}">${n.name}</text></g>`;}).join('');}
function render(){const inBattle=run.phase==='battle'&&!mapLanding;document.body.classList.toggle('in-battle',inBattle);$('battle').hidden=!inBattle;$('expedition').hidden=inBattle;$('resources').innerHTML=`魔力 <b>${Math.ceil(run.hp)} / ${run.maxHp}</b>　结晶 <b>${run.gold}</b><br>卡组 ${run.deck.length}/${C.settings(run).deckMax}　收藏 ${run.collection.length}　已同化战局 ${run.battles}`;map();if(inBattle)return;
if(run.phase==='won'||run.phase==='lost'){$('story').innerHTML=`<span class="chapter">${run.phase==='won'?'CHAPTER COMPLETE':'THE THREAD BREAKS'}</span><h2>${run.phase==='won'?'你已不再只是余响':'残响归于寂静'}</h2><p>${run.phase==='won'?'火焰、盾墙与封缄在你之中交织。你同化了三方留下的记忆，第一次拥有了属于自己的轮廓。第一章结束。':'魔力失去了维系自身的结构。这一局的同化旅程已经结束；下一次苏醒，将从新的微光开始。'}</p><p>完成 ${run.battles} 场战斗 · 收集 ${run.deck.length+run.collection.length} 张牌</p><button data-action="restart" class="primary">开始新旅程</button>`;return;}
if(run.phase==='relic')return;if(run.phase==='battle'){const n=C.node(run.current,run);$('story').innerHTML=`<span class="chapter">当前地点</span><h2>${n.name}</h2><p>${n.story}</p>${['battle','elite','boss'].includes(n.type)?'<p><b>'+C.enemies.get(n).name+'</b> · '+C.enemies.get(n).description+'</p><button data-action="enemyDeck">查看敌方构筑</button>':''}<button class="primary" data-action="resumeBattle">继续此处战斗</button>`;return;}
const n=C.node(run.phase==='map'?(run.frontier.includes(focus)?focus:run.frontier[0]):run.current,run);if(!n)return;
const preview=run.phase==='map'&&!endlessMode;
$('story').innerHTML=`<span class="chapter">${run.chapter===2?"第二章 · 封印之下":"第一章 · 断网余响"}</span><h2>${esc(preview?campaignWaypointLabel(n):n.name)}</h2>${preview&&['battle','elite','boss'].includes(n.type)?'<button type="button" data-action="enemyDeck">查看敌方构筑</button>':''}${preview?'':`<span class="tag">${TYPE[n.type]}</span><p>${n.story}</p>`}${!preview&&['battle','elite','boss'].includes(n.type)?'<p><b>'+C.enemies.get(n).name+'</b> · '+C.enemies.get(n).description+'</p><button data-action="enemyDeck">查看敌方构筑</button>':''}${run.chapter!==2&&run.visited.length===0?'<p class="quote">你是失效魔网节点残留的一丝魔力，被烬契失败的仪式吸引而来。同化他人的术式与记忆，是你维持存在的方式。</p>':''}<p class="hint">${run.phase==='map'?(endlessMode?'选择一条路线后，本次分支的其他地点将无法返回。':'虚线显示后续路线。到达地点后揭晓具体内容。'):n.type==='camp'?'只有在织点才能调整卡组。离开时须符合卡组数量要求，同名牌不限。':n.type==='rest'?'恢复魔力，不超过上限。':n.type==='chest'?'从最多三件尚未持有的遗物中选择一件。':n.type==='shop'?'以结晶购买单卡和遗物，已售商品不会补货。':'同化所得先进入卡组；超过卡组上限的部分进入本局收藏。'}</p><button class="primary" data-action="${run.phase==='map'?'enter':run.phase==='reward'?'reward':run.phase}">${{map:'前往此地',reward:'选择同化记忆',rest:'汲取魔力 · 回复'+C.settings(run).restHeal,camp:'重编卡组',shop:'查看行商货物',chest:'开启祭箱'}[run.phase]}</button><p class="hint">自动保存地点进度。战斗中刷新会回到本场开战前。</p>`;
}
function show(title,body){$('modalTitle').textContent=title;$('modalBody').innerHTML=body;if(!$('modal').open)$('modal').showModal();}
function cardData(k){return {...CARD_DATA[k],...(window.campaignBattleRules?.cards?.[k]||{})};}
function cardStats(k){const d=cardData(k),en=document.documentElement.lang.startsWith('en');return `${d.deploy}s · ${d.kind==='unit'?(en?`ATK ${d.atk} / HP ${d.hp}`:`攻${d.atk} / 血${d.hp}`):(d.duration?(en?'Persistent spell ':'持续魔法 ')+d.duration+'s':(en?'Instant spell':'即时魔法'))}`;}
function card(k){const d=cardData(k);return`<span class="mini"><b>${esc(d.short||d.name)}</b><small>${cardStats(k)}</small><p>${esc(d.text)}</p></span>`;}
function packs(shop=false){const list=shop?C.stock(run):run.packs;show(shop?'无名交易 · 残响换取记忆':'同化成功 · 选择一组卡牌',`<p>整组全部获得；当前卡组 ${run.deck.length}/${C.settings(run).deckMax}，超出部分进入本局收藏。</p><div class="packs">${list.map((p,i)=>`<section class="pack"><h3>${shop?['魔网残片','当地记忆','无主残响'][i]:esc(p.name)}</h3>${!shop&&p.enemyReward?'<small>敌方阵营奖励</small>':''}${p.cards.map(card).join('')}<button class="primary" data-${shop?'buy':'claim'}="${i}" ${shop&&(p.sold||run.gold<p.price)?'disabled':''}>${shop?(p.sold?'已售出':p.price+' 结晶'):'同化这组牌'}</button></section>`).join('')}</div>${shop?'<div class="actions"><button data-action="leaveShop">离开行商 · 继续探索</button></div>':''}`);save();}
function counts(list){return Object.entries(list.reduce((a,k)=>(a[k]=(a[k]||0)+1,a),{}));}
function editor(readonly=false){if(!draft)draft={deck:[...run.deck],collection:[...run.collection]};show(readonly?'本局卡组与收藏':'失联织点 · 重编自身',`<p>${readonly?'可查看全部记忆，前往卡组调整地点才能换牌。':'保存离开时必须满足调试面板设置的数量范围。每种卡的数量不做限制。'}</p><div class="editor">${['deck','collection'].map((zone,i)=>`<section><h3>${i?'本局收藏':'当前卡组'} · ${draft[zone].length}${i?'':' / '+C.settings(run).deckMax}</h3><div class="edit-list">${counts(draft[zone]).map(([k,n])=>`<div class="edit-row"><div><b>${esc(CARD_DATA[k].short||CARD_DATA[k].name)} ×${n}</b><p><span class="card-stats">${cardStats(k)}</span><br>${esc(CARD_DATA[k].text)}</p></div>${readonly?'':`<button data-move="${k}" data-zone="${zone}" ${i&&draft.deck.length>=C.settings(run).deckMax?'disabled':''}>${i?'← 加入':'移出 →'}</button>`}</div>`).join('')||'<p>尚无收藏</p>'}</div></section>`).join('')}</div>${readonly?'':`<div class="editor-actions"><button class="primary" data-action="saveDeck" ${draft.deck.length<C.settings(run).deckMin||draft.deck.length>C.settings(run).deckMax?'disabled':''}>保存并离开织点</button><span>${draft.deck.length<C.settings(run).deckMin?'还需加入 '+(C.settings(run).deckMin-draft.deck.length)+' 张牌':'卡组数量符合要求'}</span></div>`}`);}
function begin(){mapLanding=false;if($('battleFrame').srcdoc&&window.CampaignBattle.spec?.id===run.current){render();$('battleFrame').contentWindow.document.getElementById('gameFrame')?.contentWindow?.resumeFromHub?.();return;}const n=C.node(run.current,run);window.CampaignBattle.spec=C.battleSpec(run,window.campaignBattleRules||{});$('battleName').textContent=n.name+' · '+TYPE[n.type];$('battleFrame').srcdoc=BATTLE_HTML;save();render();}
window.CampaignBattle={spec:null,finish(id,win,hp){if(run.phase!=='battle'||run.current!==id)return;C.result(run,win,hp);save();render();setTimeout(()=>{if(window.CampaignBattle.spec?.id!==id||run.phase==='battle')return;$('battleFrame').srcdoc='';if(run.phase==='reward')packs();},50);}};
function restart(){run=C.create(Date.now(),loadCampaignSettings());focus='ash';draft=null;$('modal').close();$('battleFrame').srcdoc='';save();render();}
function action(a){if(a==='enemyDeck'){const n=C.node(run.phase==='map'?(run.frontier.includes(focus)?focus:run.frontier[0]):run.current,run);if(!n||!['battle','elite','boss'].includes(n.type))return;const enemy=C.enemies.get(n);show(n.name+' · '+enemy.name,'<p>'+esc(enemy.description)+'</p><p>卡组 '+enemy.deck.length+' 张</p><div class="edit-list">'+counts(enemy.deck).map(([k,n])=>'<div class="edit-row"><div><b>'+esc(CARD_DATA[k].short)+' ×'+n+'</b><p><span class="card-stats">'+cardStats(k)+'</span><br>'+esc(CARD_DATA[k].text)+'</p></div></div>').join('')+'</div>');return;}if(a==='resumeBattle'){begin();return;}if(a==='enter'){C.enter(run,focus=run.frontier.includes(focus)?focus:run.frontier[0]);save();if(run.phase==='battle')begin();else{render();if(run.phase==='camp'){draft=null;editor();}if(run.phase==='shop')packs(true);}return;}if(a==='reward')packs();if(a==='rest'){C.rest(run);toast('魔力回流，已按当前规则回复。');}if(a==='chest'){C.chest(run);if(run.phase==='relic')relicChoices();else toast(relicText('已收集全部可获得的遗物。','All available relics collected.'));}if(a==='camp'){draft=null;editor();}if(a==='shop')packs(true);if(a==='leaveShop'){C.complete(run);$('modal').close();}if(a==='saveDeck'){commitCampaignDeck();draft=null;$('modal').close();}if(a==='restart')restart();save();render();}
document.addEventListener('click',e=>{const el=e.target.closest('button,[data-node]');if(!el)return;try{if(el.dataset.node){if(run.phase==='map'&&run.frontier.includes(el.dataset.node)){focus=el.dataset.node;render();}return;}if(el.dataset.action)action(el.dataset.action);if(el.dataset.claim!==undefined){const n=C.claim(run,+el.dataset.claim);$('modal').close();save();render();toast(n?`已同化整组卡牌，其中${n}张进入收藏。`:'整组记忆已加入卡组。');}if(el.dataset.buy!==undefined){const n=C.buy(run,+el.dataset.buy);save();render();packs(true);toast(n?'已购入单卡，放入本局收藏。':'已购入单卡，加入当前卡组。');}if(el.dataset.move){const from=el.dataset.zone,to=from==='deck'?'collection':'deck',i=draft[from].indexOf(el.dataset.move);if(i>=0&&(to!=='deck'||draft.deck.length<C.settings(run).deckMax)){draft[to].push(draft[from].splice(i,1)[0]);editor();}}}catch(err){toast(err.message);}});
$('map').addEventListener('keydown',e=>{if(['Enter',' '].includes(e.key)&&run.phase==='map'&&run.frontier.includes(e.target.dataset.node)){e.preventDefault();focus=e.target.dataset.node;render();}});
$('closeModal').onclick=()=>$('modal').close();$('archive').onclick=()=>{draft=null;editor(run.phase!=='camp');};
$('newRun').onclick=()=>show('开始新的苏醒？','<p>当前旅程将被替换。需要保留时，请先关闭此窗口并导出旅程。</p><button data-action="restart" class="primary">开始新旅程</button>');
$('retreat').onclick=()=>{if(run.phase!=='battle')return;run.phase='lost';$('battleFrame').srcdoc='';save();render();};
$('export').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(run,null,2)],{type:'application/json'}));a.download='断网余响-旅程.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);};
$('import').onclick=()=>$('importFile').click();$('importFile').onchange=async e=>{try{const file=e.target.files[0];if(!file)return;run=valid(JSON.parse(await file.text()));draft=null;save();$('battleFrame').srcdoc='';window.showCampaignMap();toast('旅程已载入。');}catch(err){toast(err.message);}e.target.value='';};


window.applyCampaignSettings=function(raw,hp=null){const c=CampaignConfig.normalize(raw);if(hp!==null&&(!Number.isFinite(hp)||hp<1||hp>c.startHp))throw Error('当前生命须在1至新上限之间');if(run.deck.length+run.collection.length<c.deckMin)throw Error('本局拥有的卡牌不足下限，请开始新旅程。');run.settings=c;while(run.deck.length>c.deckMax)run.collection.push(run.deck.pop());while(run.deck.length<c.deckMin)run.deck.push(run.collection.shift());run.maxHp=c.startHp;run.hp=hp??Math.min(run.hp,run.maxHp);draft=null;save();render();};
window.pauseCampaign=function(){try{$('battleFrame').contentWindow.document.getElementById('gameFrame').contentWindow.pauseForHub();}catch{}};


window.showCampaignMap=function(){window.pauseCampaign();mapLanding=true;$('modal').close();try{window.applyCampaignSettings(loadCampaignSettings());}catch(e){toast(e.message);}render();};
if(parent.hubCampaignReady)parent.hubCampaignReady(window);window.showCampaignMap();

window.getCampaignNodes=()=>run.nodes||C.NODES;

function campaignFaction(node){
 if(!['battle','elite','boss'].includes(node.type))return null;
 return {time:['烬契','烬','E'],beat:['雪线','雪','S'],spellcontrol:['树影','影','T'],
  arms:['武装','武','A'],warband:['兽脉','兽','B'],orbit:['星轨','轨','O']}[node.faction]||null;
}

function campaignWaypointLabel(node){
 if(C.routeEvents.events[node.routeEvent]?.forced)return '险路';
 const faction=campaignFaction(node);
 return faction?TYPE[node.type]+' · '+faction[0]:TYPE[node.type];
}

function spreadCampaignWaypoints(nodes,seed){
 if(!nodes.some(node=>node.depth===29)||nodes.some(node=>!Number.isInteger(node.depth)||node.depth<0||node.depth>29))return nodes;
 // Layout uses its own random stream so moving a marker never changes campaign rewards.
 let state=Math.imul(seed^(seed>>>16),0x9e3779b1)>>>0;
 const draw=()=>{
  state=(Math.imul(state,1664525)+1013904223)>>>0;
  return state/0x100000000;
 };
 const phase=draw()*2*Math.PI;
 const gaps=Array.from({length:29},()=>95+draw()*195);
 const scale=5660/gaps.reduce((total,gap)=>total+gap,0);
 const centers=[115];
 for(const gap of gaps)centers.push(centers.at(-1)+gap*scale);
 const points=nodes.map(node=>{
  const d=node.depth;
  const jitter=Math.min(gaps[d-1]??gaps[0],gaps[d]??gaps.at(-1))*scale*.29;
  const drift=275*Math.sin(d*.37+phase)+146*Math.sin(d*.87+phase*1.7);
  const spread=2.3+.4*Math.sin(d*.58-phase);
  return {...node,
   x:Math.round(centers[d]+jitter*(draw()*2-1)),
   y:(node.y-750)*spread+drift+(draw()-.5)*210
  };
 });
 const low=Math.min(...points.map(node=>node.y)),high=Math.max(...points.map(node=>node.y));
 const top=82,bottom=1400,placed=[];
 for(const node of points){
  const preferred=Math.round(top+(node.y-low)/(high-low)*(bottom-top));
  const exclusions=[];
  for(const other of placed){
   const gap=(node.type==='trail'?22:54)+(other.type==='trail'?22:54);
   const dx=node.x-other.x;
   if(Math.abs(dx)>=gap)continue;
   const dy=Math.ceil(Math.sqrt(gap*gap-dx*dx));
   exclusions.push([other.y-dy,other.y+dy]);
  }
  const choices=[preferred,top,bottom,...exclusions.flat()]
   .filter(y=>y>=top&&y<=bottom&&exclusions.every(([lo,hi])=>y<=lo||y>=hi));
  node.y=choices.sort((a,b)=>Math.abs(a-preferred)-Math.abs(b-preferred))[0]??preferred;
  placed.push(node);
 }
 return points;
}

function drawCampaignOverview(){
 const svg=$('map'),chapter=run.chapter===2?2:1;
 const chapterNodes=run.nodes.filter(node=>(node.chapter||1)===chapter);
 const wide=chapter===2?run.chapterTwo?.longMapVersion===1:run.crossRoutesVersion>=2;
 const nodes=wide?spreadCampaignWaypoints(chapterNodes,run.seed^(chapter===2?0x30ad6b09:0)):chapterNodes;
 const graph=new Map(nodes.map(node=>[node.id,node]));
 const visited=run.visited.filter(id=>graph.has(id));
 const reached=new Set([...visited,run.current]);
 const available=new Set(run.phase==='map'?run.frontier:[]);
 const route=[...visited];
 if(graph.has(run.current)&&!route.includes(run.current))route.push(run.current);
 const walked=new Map(route.slice(0,-1).map((id,index)=>[id,route[index+1]]));
 const possible=new Set(),queue=[...(run.phase==='map'||run.phase==='relic'?run.frontier:graph.get(run.current)?.next||[])];
 if(!['won','lost'].includes(run.phase)){
  for(const id of queue){
   if(possible.has(id)||!graph.has(id))continue;
   possible.add(id);
   queue.push(...graph.get(id).next);
  }
 }
 if(!$('campaignRoutes')){
  svg.innerHTML='<rect id="campaignTerrain" class="blank-parchment" width="1550" height="650"/>'+
   '<g id="campaignRoutes" aria-hidden="true"></g><g id="campaignMarkers"></g>';
 }
 const terrain=$('campaignTerrain');
 terrain.dataset.chapter=chapter;
 svg.setAttribute('aria-label','整章战役地图');
 svg.setAttribute('role','group');
 const current=run.phase==='map'?(available.has(focus)?focus:run.frontier[0]):run.current;
 const edges={passed:[],next:[],future:[],closed:[]};
 for(const from of nodes)for(const id of from.next){
  const to=graph.get(id);
  if(!to)continue;
  const style=walked.get(from.id)===id?'passed':available.has(id)&&from.id===run.current?'next':
   possible.has(from.id)&&possible.has(id)?'future':'closed';
  const dx=(to.x-from.x)*.38;
  edges[style].push(`<path class="route route-${style}${style==='future'?' route-preview':''}" d="M${from.x} ${from.y} C${from.x+dx} ${from.y} ${to.x-dx} ${to.y} ${to.x} ${to.y}"/>`);
 }
 $('campaignRoutes').innerHTML=['closed','future','passed','next'].map(key=>edges[key].join('')).join('');
 const en=document.documentElement.lang.startsWith('en');
 $('campaignMarkers').innerHTML=[...nodes.filter(node=>!available.has(node.id)),...nodes.filter(node=>available.has(node.id))].map(node=>{
  const {id,x,y,type}=node;
  const isAvailable=available.has(id),isVisited=visited.includes(id);
  const state=isAvailable?'available':isVisited?'visited':reached.has(id)?'current':possible.has(id)?'future':'closed';
  const eventName=C.routeEvents.events[node.routeEvent]?.name;
  const label=reached.has(id)?(eventName?.[en?1:0]||node.name):campaignWaypointLabel(node);
  const faction=campaignFaction(node);
  const forced=C.routeEvents.events[node.routeEvent]?.forced;
  const color=(faction?` faction-${node.faction}`:'')+(forced?' toll':'');
  const caption=(isAvailable?'可到达':isVisited?'已完成':state==='current'?'所在地点':state==='future'?'后续地点':'本次路线不可到达');
  const symbol=isVisited?'✓':forced?'!':ICON[type];
  return `<g class="node waypoint ${state}${id===current?' selected':''}${type==='trail'?' trail':''}${color}" data-node="${esc(id)}" data-kind="${esc(type)}" `+
   `${isAvailable?'tabindex="0" role="button"':'role="img"'} aria-label="${esc(label+' · '+caption)}">`+
   `<title>${esc(label+' · '+caption)}</title>`+
   (isAvailable?`<circle class="next-stop-ring" aria-hidden="true" cx="${x}" cy="${y}" r="65"/>`:'')+
   `<circle class="marker-disc" cx="${x}" cy="${y}" r="${type==='trail'?14:26}"/>`+
   `<text class="symbol" x="${x}" y="${y}">${symbol}</text>`+
   (faction&&!isVisited?`<text class="faction-mark" x="${x+18}" y="${y-17}">${en?faction[2]:faction[1]}</text>`:'')+
   `<text class="label" x="${x}" y="${y+49}">${esc(label)}</text></g>`;
 }).join('');
}

function initCampaignOverview({fixedScale=0}={}){
 const svg=$('map'),pane=svg.parentElement;
 if(fixedScale)svg.dataset.mapScale=fixedScale;
 pane.insertAdjacentHTML('beforebegin',`<div class="route-tools">
  <div class="route-zoom-controls">
   <button id="routeZoomOut" type="button" aria-label="缩小地图" disabled>−</button>
   <button id="routeZoom" type="button" aria-pressed="false">全图</button>
   <button id="routeZoomIn" type="button" aria-label="放大地图">+</button>
  </div>
  <span class="route-key"><b class="can-enter"></b>下一站 <b class="future-route"></b>后续路线 <b class="visited-route"></b>走过的路</span>
  <span class="route-key">${ICON.camp} 编组 · ${ICON.rest} 回复 · ${ICON.chest} 宝箱 · ${ICON.shop} 商店 · ${ICON.routeEvent} 路边事件 · ! 险路 · ${ICON.story} 剧情 · ${ICON.elite} 精英 · ${ICON.boss} 首领</span>
 </div>`);
 const button=$('routeZoom'),plus=$('routeZoomIn'),minus=$('routeZoomOut');
 const levels=fixedScale?[0,75,100,125,150]:[100,150,200,275,350,450];
 const closeUpLevel=fixedScale?levels.indexOf(100):levels.indexOf(275);
 let level=0;
 const zoom=next=>{
  if(next===level)return;
  const wasOverview=level===0;
  const x=(pane.scrollLeft+pane.clientWidth/2)/svg.clientWidth;
  const y=(pane.scrollTop+pane.clientHeight/2)/svg.clientHeight;
  level=next;
  pane.classList.toggle('route-overview',!level);
  button.setAttribute('aria-pressed',String(!!level));
  button.textContent=level?levels[level]+'%':'全图';
  plus.disabled=level===levels.length-1;
  minus.disabled=level===0;
  const width=fixedScale&&level
   ? `calc(var(--campaign-map-base-width) * ${levels[level]/100})`
   : levels[level]+'%';
  svg.style.setProperty('--chapter-map-width',width);
  if(wasOverview){
   delete svg.dataset.mapFocus;
   map();
  }else{
   pane.scrollLeft=x*svg.clientWidth-pane.clientWidth/2;
   pane.scrollTop=y*svg.clientHeight-pane.clientHeight/2;
  }
 };
 pane.classList.add('route-overview','chapter-route-pane');
 plus.onclick=()=>zoom(level+1);
 minus.onclick=()=>zoom(level-1);
 button.onclick=()=>zoom(level?0:closeUpLevel);
 let drag=null;
 pane.addEventListener('pointerdown',event=>{
  if(!level||event.pointerType!=='mouse'||event.button!==0||event.target.closest('[data-node]'))return;
  drag={id:event.pointerId,x:event.clientX,y:event.clientY,left:pane.scrollLeft,top:pane.scrollTop};
  pane.setPointerCapture(event.pointerId);
  pane.classList.add('panning');
 });
 pane.addEventListener('pointermove',event=>{
  if(drag?.id!==event.pointerId)return;
  pane.scrollLeft=drag.left+drag.x-event.clientX;
  pane.scrollTop=drag.top+drag.y-event.clientY;
 });
 pane.addEventListener('lostpointercapture',()=>{drag=null;pane.classList.remove('panning');});
 const setLanguage=window.setCampaignLanguage;
 window.setCampaignLanguage=lang=>{setLanguage(lang);map();};
 document.addEventListener('click',event=>{
  const id=event.target.closest('[data-locate-camp]')?.dataset.locateCamp;
  if(!id)return;
  if(!level)zoom(closeUpLevel);
  const marker=[...$('map').querySelectorAll('[data-node]')].find(element=>element.dataset.node===id);
  marker?.scrollIntoView({block:'nearest',inline:'center'});
  marker?.classList.add('located');
 });
 if(fixedScale)zoom(closeUpLevel);
}

const baseMap = map;
map = function () {
 baseMap();
 const svg = $('map');
 const second = run.chapter === 2;
 const longMap = second ? run.chapterTwo?.longMapVersion===1 : run.nodes?.some(node=>node.depth===29);
 const wide = longMap&&(second||run.crossRoutesVersion>=2);
 const extent = longMap ? (wide?[5900,1500]:[4650,1950]) : [1550,650];
 svg.classList.toggle('extended-map',!!longMap);
 svg.style.aspectRatio=extent.join(' / ');
 svg.setAttribute('viewBox','0 0 '+extent.join(' '));
 if(svg.dataset.mapScale)svg.style.setProperty('--campaign-map-base-width',extent[0]*Number(svg.dataset.mapScale)+'px');
 const terrain = $('campaignTerrain');
 terrain.setAttribute('width',extent[0]);
 terrain.setAttribute('height',extent[1]);
 terrain.setAttribute('preserveAspectRatio',wide?'xMidYMid slice':'none');
 if (!longMap||svg.parentElement.classList.contains('route-overview')) {
  delete svg.dataset.mapFocus;
  return;
 }
 const id = run.phase==='map' || run.phase==='relic'
  ? (run.frontier.includes(focus)?focus:run.frontier[0])
  : run.current;
 const marker=[...svg.querySelectorAll('[data-node]')].find(element=>element.dataset.node===id);
 const pane=svg.parentElement;
 const key=run.seed+':'+id;
 if(!marker||pane.clientWidth===0||svg.dataset.mapFocus===key) return;
 svg.dataset.mapFocus=key;
 const area=pane.getBoundingClientRect(), point=marker.getBoundingClientRect();
 pane.scrollLeft+=point.left+point.width/2-area.left-pane.clientWidth/2;
 pane.scrollTop+=point.top+point.height/2-area.top-pane.clientHeight/2;
};

const rewardPacks=packs;
packs=function(shop=false){
 if(!shop)return rewardPacks();
 const cap=C.settings(run).deckMax;
 show(relicText('行商 · 单卡与遗物','Merchant · Cards and Relics'),`
  <p>${relicText('购买单张卡牌。卡组未满时直接加入，已满时进入本局收藏。','Buy individual cards. They join your deck if there is room, or your collection if it is full.')}</p>
  <p>${relicText('当前卡组','Current deck')} ${run.deck.length}/${cap} ·
   ${relicText('购买后加入','Purchases go to')} ${run.deck.length<cap?relicText('卡组','deck'):relicText('本局收藏','collection')}</p>
  <div class="packs merchant-cards">${C.stock(run).map((item,index)=>{
   const price=C.shopCardPrice?.(run,item)??item.price;
   return `
   <section class="pack">${item.cards.map(card).join('')}
   <button class="primary" data-buy="${index}" ${item.sold||run.gold<price?'disabled':''}>
    ${item.sold?relicText('已售出','Sold'):relicText(`购买 · ${price} 结晶`,`Buy · ${price} crystals`)}
   </button></section>`;
  }).join('')}</div>
  ${run.mode==='endless'?'':`<p class="pack-preparation">${campHint(C.node(run.current,run)?.next||[])}</p>`}
  <div class="actions"><button data-action="leaveShop">${relicText('离开行商 · 继续探索','Leave the merchant')}</button></div>`);
 save();
};

const relicText=(zh,en)=>document.documentElement.lang.startsWith('en')?en:zh;
function relicCard(id,button=''){const d=WorldwalkerRelics.DATA[id],en=document.documentElement.lang.startsWith('en');return `<section class="relic-card"><div class="relic-symbol">${d.icon}</div><h3>${en?d.en:d.name}</h3>${d.stageTwo?`<small>${relicText('第二章及无尽模式','Chapter Two and Endless')}</small>`:''}<p>${en?d.english:d.text}</p>${button}</section>`;}
function relicChoices(){show(relicText('选择一件遗物','Choose one relic'),`<p>${relicText('本局持续生效，不占卡组，不会重复获得。','Lasts for this run. Does not occupy your deck. No duplicates.')}</p><div class="relic-grid">${(run.relicOffer||[]).map(k=>relicCard(k,`<button data-relic-claim="${k}">${relicText('同化这件遗物','Take relic')}</button>`)).join('')}</div><button data-relic-skip>${relicText('放弃遗物并继续','Skip and continue')}</button>`);}
WorldwalkerRelics.migrate(run);
const relicRenderBase=render;render=function(){relicRenderBase();
 let rack=$('relicRack');if(!rack){rack=document.createElement('section');rack.id='relicRack';document.querySelector('header').after(rack);}
 rack.hidden=run.phase==='battle'&&!mapLanding;
 rack.innerHTML=`<span>${relicText('旅程遗物','Run relics')}</span>`+run.relics.map(k=>`<button data-relic-detail="${k}">${WorldwalkerRelics.DATA[k].icon} ${relicText(WorldwalkerRelics.DATA[k].name,WorldwalkerRelics.DATA[k].en)}</button>`).join('')+`<button data-relic-catalog>${relicText('遗物图鉴','Relic catalogue')}</button>`;
 if(run.phase==='relic')$('story').innerHTML=`<h2>${relicText('尚未选择遗物','Choose your relic')}</h2><p>${relicText('先完成此次奖励，再继续探索。','Resolve this reward before moving on.')}</p><button data-relic-open>${relicText('选择遗物','Choose relic')}</button>`;
};
const relicPacksBase=packs;packs=function(shop=false){relicPacksBase(shop);if(shop){const list=C.relicStock(run);$('modalBody').insertAdjacentHTML('beforeend',`<h3>${relicText('行商遗物','Merchant relic')}</h3><div class="relic-grid">${list.map(x=>relicCard(x.id,`<button data-relic-buy="${x.id}" ${x.sold||run.relics.includes(x.id)||run.gold<x.price?'disabled':''}>${x.sold?relicText('已售出','Sold'):x.price+relicText(' 结晶',' crystals')}</button>`)).join('')||relicText('已收集全部可售遗物。','All available relics collected.')}</div>`);save();}};
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
 if(b.hasAttribute('data-relic-open'))relicChoices();
 if(b.dataset.relicDetail)show(relicText('旅程遗物','Run relic'),relicCard(b.dataset.relicDetail));
 if(b.hasAttribute('data-relic-catalog')){
  const sources=C.chestRelicsOnly
   ?relicText('宝箱最多给出三件遗物，可取一件。商店最多出售三件，每件60结晶。','Chests offer up to three relics and let you take one. Shops stock up to three relics at 60 crystals each.')
   :relicText('首场胜利、精英胜利及宝箱领取卡牌后，可从最多三件遗物中选一件。商店另售一件60结晶的遗物。','After card rewards from your first victory, elites and chests, choose from up to three relics. Shops also sell one relic for 60 crystals.');
  show(relicText('遗物图鉴','Relic catalogue'),`<p>${relicText('初始携带未熄的结点。','Start with Undying Node. ')}${sources} ${relicText('效果自动触发，每回合计次包含双方回合。','Effects trigger automatically; per-turn limits reset on either player’s turn.')}</p><div class="relic-grid">${Object.keys(WorldwalkerRelics.DATA).map(k=>relicCard(k)).join('')}</div>`);
 }
 if(b.hasAttribute('data-relic-claim')||b.hasAttribute('data-relic-skip')){C.claimRelic(run,b.dataset.relicClaim||null);$('modal').close();save();render();}
 if(b.dataset.relicBuy){try{C.buyRelic(run,b.dataset.relicBuy);save();render();packs(true);}catch(err){toast(err.message);}}
 if(b.dataset.claim!==undefined&&run.phase==='relic')relicChoices();
});
// Developer controls affect the run only; never alter duel/card configuration.
window.setRunRelics=function(ids){if(run.phase==='battle')throw Error('请先结束当前战斗 / Finish the battle first');run.relics=WorldwalkerRelics.normalize(ids);save();render();};
window.getRunRelics=()=>[...run.relics];
render();save();

if(!endlessMode){
(function(root){
'use strict';
const HIDDEN=['spare','watch','ashes','note','lamp','identity'];
const DATA={
 spare:['没有取走的东西','What You Left Behind','让「尚存的余响」自行消散。','Let the lingering echo fade on its own.'],
 watch:['最后一道命令','The Last Order','接下废弃哨所的守望，击败指定的雪线队伍。','Take up the abandoned post’s watch and defeat its designated Snowline patrol.'],
 ashes:['灰烬中的名字','Names in the Ash','保存记有仪式参与者姓名的残页。','Keep the page bearing the ritual participants’ names.'],
 note:['调查对象：未知','Subject Unknown','在树影的调查笔记上留下回应。','Leave a reply in the Tree Shadow field notes.'],
 lamp:['留一盏灯','Leave a Light','通关后在失效节点留下微光。','Leave a light at the silent node after clearing the chapter.'],
 identity:['我们，还是我','We, or I','在「回声争执」中作出任一种身份选择。','Make either choice in A Dispute of Echoes.'],
 first:['余响初醒','First Echo','赢得一场战役战斗。','Win a campaign battle.'],
 time:['不是召唤物','No Summoned Servant','击败一名烬契敌人。','Defeat an Ember Covenant enemy.'],
 beat:['边界之外','Beyond the Border','击败一名雪线敌人。','Defeat a Snowline enemy.'],
 spellcontrol:['被树影看见','Seen by the Shadows','击败一名树影敌人。','Defeat a Tree Shadow enemy.'],
 chapter:['离开仪式的人','Beyond the Ritual','通关第一章。','Complete Chapter One.'],
 three:['众声归一','Voices United','同一次战役击败三个阵营并通关。','Defeat all three factions and complete the chapter in one run.'],
 speed:['疾行余响','Swift Echo','累计战斗时间不超过900秒通关。','Complete the chapter within 900 seconds of total battle time.'],
 elite:['战机稍纵','Seize the Moment','在60秒战斗时间内击败精英。','Defeat an elite within 60 seconds of battle time.'],
 flawless:['毫发无伤','Untouched','角色未受实际伤害，击败精英。','Defeat an elite without your hero taking damage.'],
 one:['一线生机','One Last Spark','以1点生命赢得战斗（战后治疗前）。','Win a battle with 1 HP before post-battle healing.'],
 reward:['第一道刻痕','First Impression','领取一组战后卡牌奖励。','Claim a battle card reward.'],
 cards20:['异度拾遗','Gathered Forms','跨战役正式获得20种不同卡牌。','Acquire 20 different card types across runs.'],
 cards50:['百相初成','Many Forms','跨战役正式获得50种不同卡牌。','Acquire 50 different card types across runs.'],
 overflow:['行囊之外','Beyond the Satchel','奖励卡因卡组已满进入收藏。','Receive reward cards into your collection because your deck is full.'],
 relic:['旧物初鸣','Relic Awakened','获得一件非初始遗物。','Acquire a non-starting relic.'],
 relic5:['随身博物馆','Travelling Museum','一次战役持有5种遗物。','Hold 5 different relics in one run.'],
 relic8:['遗物拾藏者','Relic Collector','跨战役获得全部8种非初始遗物。','Acquire all 8 non-starting relics across runs.'],
 plan:['先想一步','Think Ahead','一次战术暂停安排并成功部署至少两张牌。','Deploy two or more cards from one committed tactical plan.'],
 punctual:['准时赴约','Right on Time','获胜，且己方没有牌因回合结束而被除外。','Win without losing a card to the deployment deadline.'],
 breach:['先破其阵','Breach the Line','同一己方回合用攻击清掉最后一只敌怪，再直接攻击敌方角色并造成伤害。','Clear the last enemy monster by attacking, then damage the enemy hero with an attack in the same turn.'],
 graveCycle:['灰烬有价','Worth the Ash','同一回合，己方一只怪物入墓、从墓地除外，随后结算它的效果。','Send a friendly monster to the graveyard, banish it from there and resolve its effect in the same turn.'],
 hell9:['火候正好','Perfect Heat','失落狱火一次效果造成至少9点角色伤害。','Deal at least 9 hero damage with one Runaway Embers effect.'],
 reignite:['余火未尽','Embers Remain','用余火再燃把五张己方除外烬契牌洗回卡组，并获胜。','Return five banished Ember Covenant cards to your deck with Rekindle, then win.'],
 burn:['薪尽火传','Carry the Flame','获胜，且整场未用怪物攻击伤害敌方角色。','Win without dealing monster attack damage to the enemy hero.'],
 evacuation:['有序撤离','Orderly Retreat','一次效果结算让至少三张己方场上牌回手。','Return three friendly field cards to hand in one effect.'],
 rally:['重整旗鼓','Rally Again','一只己方怪物回手并再次登场后，在同一场战斗中攻击消灭敌怪。','Return a friendly monster to hand, redeploy it and defeat an enemy monster with its attack.'],
 horn:['号角未歇','The Horn Sounds On','成功结算换防号角的墓地救援并获胜。','Resolve Relief Horn’s graveyard rescue and win.'],
 delay:['迟到的代价','Late Fee','用效果延迟一张敌牌，使其因回合结束未部署而被除外。','Delay an enemy card that is then banished at the deployment deadline.'],
 delay2:['空候一场','Left Waiting','同一次回合结束，至少两张被你延迟的敌牌因部署未完成而被除外。','Have two enemy cards you delayed banished at the same deployment deadline.'],
 relicCombo:['旧物新用','Old Relics, New Tricks','同一回合触发三种遗物的战斗效果，并获胜。','Trigger three different relic effects in one turn and win.'],
 rebuild:['重新编织','Reweave','在调整地点交换不同种类的牌，随后赢得下一场战斗。','Swap different card types at a deck site and win the next battle.'],
 awaken:['无人回应','No Answer','首次开始战役，在失效节点苏醒。','Start a campaign and awaken at the silent node.'],
 shape:['借来的轮廓','Borrowed Form','在调整地点确认将一张曾同化的牌从收藏加入卡组。','Move an assimilated card from your collection into your deck at a deck site.'],
 echoes:['三种回声','Three Echoes','同一次战役领取三个阵营的战后奖励。','Claim battle rewards from all three factions in one run.'],
 retry:['余响重来','Echo Again','首次战役失败后开始一段新旅程。','Start a new journey after a failed run.'],
 speed600:['穿境无声','Silent Crossing','累计战斗时间不超过600秒通关。','Complete the chapter within 600 seconds of total battle time.'],
 fastElite:['破阵如风','Swift Breach','在敌方第二个回合开始前击败精英。','Defeat an elite before its second turn begins.'],
 comeback:['逆势翻盘','Against the Odds','己方生命曾不高于5且敌方不低于20，并最终获胜。','Win after having 5 HP or less while the enemy has at least 20 HP.'],
 combo6:['环环相扣','Link by Link','同一回合结算六张不同实体卡的效果并获胜。','Resolve effects from six distinct cards in one turn and win.'],
 parallel:['双线作战','Parallel Fronts','并行部署两只怪物，让它们同回合登场并分别攻击造成伤害。','Deploy two monsters in parallel, then have both arrive and deal attack damage that turn.'],
 lastsecond:['分秒不差','Just in Time','回合剩余不到1秒时完成一次怪物部署，并获胜。','Finish deploying a monster with less than one second left, then win.'],
 efficient:['以少胜多','Less Is More','从手牌打出不超过八张牌，击败精英。','Defeat an elite after playing at most eight cards from hand.'],
 lean:['轻装远行','Travel Light','所有战斗开战时卡组均为30张，并通关第一章。','Complete Chapter One with exactly 30 cards at the start of every battle.'],
 noRest:['不留退路','No Rest for Echoes','不使用休息地点的回复服务并通关。','Complete the chapter without healing at a rest site.'],
 threeElites:['迎难而上','Seek the Hard Road','击败至少三名精英并通关。','Defeat at least three elites and complete the chapter.'],
 collectTime:['灰烬的谱系','Ash Lineage','收集齐第一章烬契卡牌清单。','Complete the Chapter One Ember Covenant card checklist.'],
 collectBeat:['雪线名册','Snowline Roster','收集齐第一章雪线卡牌清单。','Complete the Chapter One Snowline card checklist.'],
 collectShadow:['树影留痕','Shadow Traces','收集齐第一章树影卡牌清单。','Complete the Chapter One Tree Shadow card checklist.'],
 neutral10:['无名亦有形','Forms Without Banners','获得十种不同无字段卡牌。','Acquire ten different neutral cards.'],
 mixed:['众流汇聚','Confluence','一局中拥有魔网、烬契、雪线、树影、无字段牌各至少一种。','Own Weave, Ember Covenant, Snowline, Tree Shadow and neutral cards in one run.'],
 reserve:['未选之路','The Road Unchosen','本局收藏同时存有十二种当前卡组未编入的牌。','Hold twelve different card types in reserve that are absent from your deck.'],
 catalogue:['此地的全貌','The Shape of This Place','收齐第一章卡牌清单及八种非初始遗物。','Complete the Chapter One card checklist and collect all eight non-starting relics.']
};
const CHECKLIST={
 time:'imp sacrifice rebirth guard hell ritual ember echo reignite furnace amulet recall cinderkeeper ashvessel soulkiln ashharvester demon',
 beat:'vanguard bulwark medic veteran breaker relief command relayrider quartermaster rearguard snowdispatch',
 spellcontrol:'recorder delaynote ceasefire borrowed archive seal',
 neutral:'traveler understudy courier tomorrow contract evacuate offbeat monument siegewalker fracture lantern broker wayfarer sundial',
 weave:'spark filament shell pulse mend knot meshling weaveanchor weaveloom weaveseed'
};
for(const key of Object.keys(CHECKLIST))CHECKLIST[key]=CHECKLIST[key].split(' ');
function fresh(){return {version:1,unlocked:{},cards:[],relics:[],failed:false};}
function load(raw){const p=fresh();if(raw?.version===1){p.failed=raw.failed===true;for(const id of Object.keys(DATA))if(Number.isFinite(raw.unlocked?.[id]))p.unlocked[id]=raw.unlocked[id];p.cards=[...new Set((raw.cards||[]).filter(x=>typeof x==='string'))];p.relics=[...new Set((raw.relics||[]).filter(x=>typeof x==='string'))];}return p;}
function install(C,profile,notify,defaults){
 const eligible=r=>!!r.ach?.eligible&&JSON.stringify(C.settings(r))===JSON.stringify(defaults());
 const unlock=id=>{
  if(!Object.hasOwn(DATA,id)||profile.unlocked[id])return;
  profile.unlocked[id]=Date.now();
  notify(id);
 };
 const gather=r=>{
  if(r.chapterTwo?.preview)return;
  profile.cards=[...new Set([...profile.cards,...r.deck,...r.collection])];
  profile.relics=[...new Set([...profile.relics,...(r.relics||[]).filter(x=>x!=='core')])];
  if(profile.cards.length>=20)unlock('cards20');
  if(profile.cards.length>=50)unlock('cards50');
  if(profile.relics.length)unlock('relic');
  if(r.relics?.length>=5)unlock('relic5');
  const owns=key=>profile.cards.includes(key);
  for(const [key,id] of [['time','collectTime'],['beat','collectBeat'],['spellcontrol','collectShadow']]){
   if(CHECKLIST[key].every(owns))unlock(id);
  }
  if(CHECKLIST.neutral.filter(owns).length>=10)unlock('neutral10');
  if(Object.values(CHECKLIST).every(keys=>keys.some(k=>r.deck.includes(k)||r.collection.includes(k))))unlock('mixed');
  if(new Set(r.collection.filter(k=>!r.deck.includes(k))).size>=12)unlock('reserve');
  if(['ember','return','dream','banner','exile','sketch','clock','coin'].every(x=>profile.relics.includes(x)))unlock('relic8');
  if(profile.unlocked.relic8&&Object.values(CHECKLIST).flat().every(owns))unlock('catalogue');
 };
 const battleTypes=['battle','elite','boss'];
 function syncProgress(r){
  if(r.chapterTwo?.preview)return;
  const completed=r.visited.map(id=>C.node(id,r)).filter(n=>n&&battleTypes.includes(n.type));
  const pending=r.phase==='reward'?C.node(r.current,r):null;
  const wins=pending&&battleTypes.includes(pending.type)?[...completed,pending]:completed;
  unlock('awaken');
  if(r.battles>0||wins.length)unlock('first');
  for(const n of wins)unlock(n.faction);
  const firstChapter=completed.filter(n=>n.chapter!==2);
  if(firstChapter.length||r.chapterTwo?.claimedBattles?.length)unlock('reward');
  const factions=new Set(firstChapter.map(n=>n.faction));
  const allFactions=['time','beat','spellcontrol'].every(key=>factions.has(key));
  if(allFactions)unlock('echoes');
  if(r.phase==='lost')profile.failed=true;
  const echoes=r.storyEchoes||{};
  for(const id of ['spare','ashes','note','lamp'])if(echoes[id]?.choice===0)unlock(id);
  if(echoes.identity?.choice===0||echoes.identity?.choice===1)unlock('identity');
  if(echoes.watch?.choice===0&&completed.some(n=>n.id===echoes.watch.target))unlock('watch');
  const chapterComplete=r.chapter===2||r.phase==='won'||(r.phase==='relic'&&r.relicNextPhase==='won');
  if(chapterComplete&&firstChapter.some(n=>n.type==='boss'&&!n.next.length)){
   unlock('chapter');
   if(allFactions)unlock('three');
   if(firstChapter.filter(n=>n.type==='elite').length>=3)unlock('threeElites');
   if(!r.visited.some(id=>{const n=C.node(id,r);return n?.type==='rest'&&n.chapter!==2;}))unlock('noRest');
   if(r.chapter!==2&&eligible(r)&&r.ach?.deckChecks===r.battles&&r.ach.allThirty)unlock('lean');
  }
  gather(r);
 }
 const wrap=(key,fn)=>{const base=C[key];C[key]=function(...a){return fn(base,a);};};
 wrap('create',(base,a)=>{
  const r=base(...a);
  r.ach={eligible:JSON.stringify(C.settings(r))===JSON.stringify(defaults()),seconds:0,deckChecks:0,allThirty:true};
  if(profile.failed)unlock('retry');
  return r;
 });
 wrap('result',(base,[r,win,hp])=>{
  const report=r.achievementReport;
  const n=C.node(r.current,r);
  const out=base(r,win,hp);
  delete r.achievementReport;
  const valid=report?.valid&&Number.isFinite(report.seconds)&&report.seconds>=0&&Number.isFinite(report.damage)&&report.damage>=0;
  if(!valid&&r.ach)r.ach.eligible=false;
  if(r.ach&&Number.isInteger(r.ach.deckChecks)){
   r.ach.deckChecks++;
   r.ach.allThirty&&=r.deck.length===30;
  }
  if(eligible(r)){
   r.ach.seconds+=report.seconds;
   const flags=Array.isArray(report.flags)?report.flags:[];
   const immediate=['plan','breach','graveCycle','hell9','evacuation','rally','delay','delay2','parallel'];
   const onWin=['reignite','horn','relicCombo','comeback','combo6','lastsecond'];
   for(const id of immediate)if(flags.includes(id))unlock(id);
   if(win){
    for(const id of onWin)if(flags.includes(id))unlock(id);
    if(Array.isArray(report.flags)&&!flags.includes('missedDeadline'))unlock('punctual');
    if(report.heroHit===false)unlock('burn');
    if(r.ach.rebuilt)unlock('rebuild');
   }
   if(win&&hp===1)unlock('one');
   if(win&&n.type==='elite'){
    if(report.seconds<=60)unlock('elite');
    if(report.secondEnemyTurn===false)unlock('fastElite');
    if(Number.isInteger(report.played)&&report.played<=8)unlock('efficient');
    if(report.damage===0)unlock('flawless');
   }
  }
  syncProgress(r);
  return out;
 });
 wrap('claim',(base,[r,i])=>{
  const n=C.node(r.current,r), cards=r.packs?.[i]?.cards, out=base(r,i);
  if(battleTypes.includes(n.type)&&cards&&r.ach)r.ach.assimilated=[...new Set([...(r.ach.assimilated||[]),...cards])];
  if(out>0&&!r.chapterTwo?.preview)unlock('overflow');
  syncProgress(r);
  if(n.type==='boss'&&!n.next.length&&eligible(r)&&Number.isFinite(r.ach.seconds)){
   if(r.ach.seconds<=900)unlock('speed');
   if(r.ach.seconds<=600)unlock('speed600');
  }
  return out;
 });
 wrap('edit',(base,[r,deck,collection])=>{
  const old=r.deck, count=(cards,key)=>cards.filter(k=>k===key).length;
  const added=[...new Set(deck)].filter(k=>count(deck,k)>count(old,k));
  const removed=old.some(k=>count(old,k)>count(deck,k));
  const out=base(r,deck,collection);
  if(added.some(k=>r.ach?.assimilated?.includes(k)))unlock('shape');
  if(added.length&&removed&&r.ach)r.ach.rebuilt=true;
  return out;
 });
 for(const key of ['buy','claimRelic','buyRelic'])wrap(key,(base,a)=>{const out=base(...a);gather(a[0]);return out;});
 return {eligible,gather,syncProgress};

}
const api={DATA,HIDDEN,CHECKLIST,fresh,load,install};if(typeof module!=='undefined')module.exports=api;else root.WorldwalkerAchievements=api;
})(globalThis);

const ACH_KEY='worldwalker-achievements-v1';let achProfile;
try{achProfile=WorldwalkerAchievements.load(JSON.parse(playerStorage.getItem(ACH_KEY)));}catch{achProfile=WorldwalkerAchievements.fresh();}
function achSave(){try{playerStorage.setItem(ACH_KEY,JSON.stringify(achProfile));}catch{toast('成就无法保存 / Achievements could not be saved');}}
const achQueue=[];let achBusy=false;
function achNotify(id){achSave();achQueue.push({id,preview:false});setTimeout(achNext,0);}
function achNext(){if(achBusy||!achQueue.length)return;achBusy=true;const {id,preview}=achQueue.shift(),d=WorldwalkerAchievements.DATA[id];let el=$('achievementToast');if(!el){el=document.createElement('aside');el.id='achievementToast';el.setAttribute('popover','manual');el.setAttribute('role','status');el.setAttribute('aria-live','polite');document.body.append(el);}el.innerHTML='<span class="ach-medal">✦</span><div><small>'+(preview?relicText('提示预览 · 不解锁','PREVIEW · NO UNLOCK'):relicText('成就达成','ACHIEVEMENT UNLOCKED'))+'</small><strong>'+relicText(d[0],d[1])+'</strong><p>'+relicText(d[2],d[3])+'</p></div>';if(el.showPopover&&!el.matches(':popover-open'))el.showPopover();el.classList.add('visible');setTimeout(()=>{el.classList.remove('visible');setTimeout(()=>{if(el.hidePopover&&el.matches(':popover-open'))el.hidePopover();achBusy=false;achNext();},350);},4200);}
if(!achHadSave)run.ach={eligible:JSON.stringify(C.settings(run))===JSON.stringify(CampaignConfig.defaults()),seconds:0,deckChecks:0,allThirty:true};
const achSystem=WorldwalkerAchievements.install(C,achProfile,achNotify,CampaignConfig.defaults);
// Challenge records require valid telemetry. Milestones can be recovered from campaign progress.
const achCreate=C.create;C.create=(...a)=>{const r=achCreate(...a);achSystem.gather(r);achSave();return r;};
const achSaveRun=save;save=function(){achSaveRun();achSave();};
const achFinish=CampaignBattle.finish;CampaignBattle.finish=function(id,win,hp,report){if(run.phase==='battle'&&run.current===id)run.achievementReport=report;return achFinish(id,win,hp);};
// Returning to the map synchronizes unchanged settings. Only real edits invalidate a run.
const achApplySettings = window.applyCampaignSettings;
window.applyCampaignSettings = function(raw, hp = null) {
 const previous = JSON.stringify(C.settings(run));
 const previousHp = run.hp;
 const out = achApplySettings(raw, hp);
 const changed = previous !== JSON.stringify(C.settings(run)) ||
   (hp !== null && run.hp !== previousHp);
 if (changed && run.ach) run.ach.eligible = false;
 save();
 return out;
};
const achSetRelics = window.setRunRelics;
window.setRunRelics = function(ids) {
 const previous = [...(run.relics || [])].sort().join(',');
 const out = achSetRelics(ids);
 if (previous !== [...(run.relics || [])].sort().join(',') && run.ach) {
  run.ach.eligible = false;
 }
 save();
 return out;
};
const achRender=render;render=function(){const previous=JSON.stringify(achProfile);achSystem.syncProgress(run);if(previous!==JSON.stringify(achProfile))achSave();achRender();if(!$('achievementOpen')){const b=document.createElement('button');b.id='achievementOpen';b.onclick=achCatalogue;$('relicRack').append(b);}$('achievementOpen').textContent=relicText('成就','Achievements')+' '+Object.keys(achProfile.unlocked).length+'/'+Object.keys(WorldwalkerAchievements.DATA).length;};
function achievementLabel(id,text){
 return WorldwalkerAchievements.HIDDEN.includes(id)&&!achProfile.unlocked[id]?
  relicText('隐藏成就','Hidden achievement'):text;
}
function achCatalogue(){show(relicText('同化记录 · 成就','Assimilation Record · Achievements'),'<p>'+relicText('剧情与收集成就会按存档进度补发。战斗技巧与竞速成就需要默认规则及相应的战斗记录。计时不含暂停、地图与选择界面。','Story and collection achievements are recovered from saved progress. Battle challenges and speed achievements require default rules and recorded battle data. Timers exclude pauses, the map and choice screens.')+'</p><p>'+relicText('本局挑战成就：','Challenge achievements: ')+(achSystem.eligible(run)?relicText('可解锁','Eligible'):relicText('本局无有效挑战记录','No valid challenge record for this run'))+' · '+relicText('已收集卡牌种类：','Card types collected: ')+achProfile.cards.length+'</p><div class="ach-list">'+Object.entries(WorldwalkerAchievements.DATA).map(([id,d])=>'<section class="ach-entry '+(achProfile.unlocked[id]?'earned':'')+'"><span class="ach-medal">'+(achProfile.unlocked[id]?'✦':'◇')+'</span><div><b>'+achievementLabel(id,relicText(d[0],d[1]))+'</b><p>'+achievementLabel(id,relicText(d[2],d[3]))+'</p><small>'+(achProfile.unlocked[id]?relicText('已完成','Unlocked')+' · '+new Date(achProfile.unlocked[id]).toLocaleDateString():relicText('未完成','Locked'))+'</small></div></section>').join('')+'</div>');}
const achStyle=document.createElement('style');achStyle.textContent=`#achievementToast{margin:0;right:auto;bottom:auto;position:fixed;left:20px;top:20px;z-index:2147483647;pointer-events:none;display:flex;gap:15px;width:min(360px,85vw);box-sizing:border-box;padding:18px 20px;color:#f6e6bb;background:linear-gradient(110deg,#243731,#13211e);border:2px solid #ac8d48;border-radius:8px;box-shadow:0 5px 24px #0009;transform:translateX(-120%);opacity:0;transition:transform .3s,opacity .3s}#achievementToast.visible{transform:translateX(0);opacity:1}#achievementToast small{color:#d4b56c;letter-spacing:1px}#achievementToast strong{display:block;font-size:21px;margin-top:4px}#achievementToast p{color:#f1e1bc;font-size:13px;margin:7px 0 0;line-height:1.5}.ach-medal{font-size:36px;color:#bf9944;align-self:center}.ach-list{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.ach-entry{display:flex;gap:15px;padding:15px;border:1px solid #b5a98e;background:#eee5d3;color:#625d52}.ach-entry.earned{border-color:#aa8137;background:#f7e8bc;color:#362c1a}.ach-entry p{line-height:1.5;margin:5px 0}.ach-entry small{opacity:.8}@media(prefers-reduced-motion:reduce){#achievementToast{transition:none}}`;document.head.append(achStyle);render();

$('modal').addEventListener('toggle',()=>{const el=$('achievementToast');if(achBusy&&el?.showPopover){if(el.matches(':popover-open'))el.hidePopover();el.showPopover();}});

document.addEventListener('click',e=>{if(e.target.id==='achPreview'){achQueue.push({id:'first',preview:true});achNext();}});

(function(root){
'use strict';
const EVENTS={
 spare:{
  name:['尚存的余响','A Lingering Echo'],
  text:['遗物旁只剩一缕快要消散的意识。它没有抵抗，只在你靠近时轻轻颤动。','A faint consciousness lingers beside the relic. It shivers as you approach.'],
  choices:[['让余响自行消散','Let the echo fade'],['同化这段余响','Assimilate the echo']]
 },
 watch:{
  name:['废弃哨所','The Abandoned Post'],
  text:['哨所里的术式还在重复最后一道命令。你可以接下它，击败前方这支巡逻队。','The ward repeats its last order. Take up its watch and defeat the patrol ahead.'],
  choices:[['接下守望','Take up the watch'],['继续赶路','Move on']]
 },
 ashes:{
  name:['仪式残页','The Ritual Remnant'],
  text:['褪色的残页上写着参加仪式的人名。你可以留下它，也可以把它当作寻常的交换物。','A faded page records the names of the ritual’s participants. Keep it, or leave it for trade.'],
  choices:[['保存这张残页','Keep the page'],['把它留给行商','Leave it for a trader']]
 },
 note:{
  name:['遗落的调查笔记','The Lost Field Notes'],
  text:['一份树影笔记记录了你的行踪，唯独没有写下你的名字。末页还留着一行空白。','The Tree Shadow notes trace your movements but leave your name blank. There is one line left.'],
  choices:[['写下一句回应','Leave a reply'],['合上笔记','Close the notes']]
 },
 lamp:{
  name:['失效节点','The Silent Node'],
  text:['最后一道封缄已经落下。你还能在失效的节点上留下一点魔力，照亮后来者的路。','The final seal has fallen. You can leave a little magic at the silent node to light the path for those who follow.'],
  choices:[['留下微光','Leave a light'],['带走余下的魔力','Carry the magic onward']]
 },
 identity:{
  name:['回声争执','A Dispute of Echoes'],
  text:['烬契、雪线和树影的术式在你身上交织。回望旅途时，你会怎样称呼自己？','Ember, Snowline and Tree Shadow patterns intertwine within you. What will you call yourself?'],
  choices:[['我是我','I am myself'],['我们一同走来','We came together']]
 }
};
function options(C,r){
 if(r.chapter===2)return [];
 const visited=r.visited.map(id=>C.node(id,r)).filter(Boolean);
 const defeated=faction=>visited.some(n=>['battle','elite','boss'].includes(n.type)&&n.faction===faction);
 const watch=r.phase==='map'?r.frontier.map(id=>C.node(id,r)).find(n=>n?.faction==='beat'&&['battle','elite'].includes(n.type)):null;
 const ready={spare:visited.some(n=>n.type==='chest'),watch:!!watch,ashes:defeated('time'),
  note:defeated('spellcontrol'),lamp:r.phase==='won',identity:['time','beat','spellcontrol'].every(defeated)};
 return Object.keys(EVENTS).filter(id=>ready[id]&&!Object.hasOwn(r.storyEchoes||{},id))
  .map(id=>({id,target:id==='watch'?watch.id:null}));
}
function choose(C,r,id,choice){
 if(choice!==0&&choice!==1)return false;
 const event=options(C,r).find(x=>x.id===id);
 if(!event)return false;
 (r.storyEchoes??={})[id]={choice,target:event.target};
 return true;
}
const api={EVENTS,options,choose};
if(typeof module!=='undefined')module.exports=api;else root.WorldwalkerStoryEchoes=api;
})(globalThis);

const STORY_ECHOES=WorldwalkerStoryEchoes;
const echoText=pair=>relicText(pair[0],pair[1]);
function echoMenu(){
 const options=STORY_ECHOES.options(C,run);
 show(relicText('旅途余响','Journey Echoes'),options.map(({id})=>{
  const e=STORY_ECHOES.EVENTS[id];
  return '<p><button data-echo-open="'+id+'">'+esc(echoText(e.name))+'</button></p>';
 }).join(''));
}
function echoScene(id){
 const option=STORY_ECHOES.options(C,run).find(x=>x.id===id);
 if(!option)return;
 const event=STORY_ECHOES.EVENTS[id],node=C.node(option.target,run);
 show(echoText(event.name),'<p>'+esc(echoText(event.text))+'</p>'+
  (node?'<p>'+esc(node.name)+'</p>':'')+
  event.choices.map((choice,i)=>'<p><button data-echo-choice="'+id+'" data-echo-index="'+i+'">'+esc(echoText(choice))+'</button></p>').join(''));
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button');
 if(!b)return;
 if(b.id==='storyEchoesOpen')echoMenu();
 if(b.dataset.echoOpen)echoScene(b.dataset.echoOpen);
 if(b.dataset.echoChoice&&STORY_ECHOES.choose(C,run,b.dataset.echoChoice,Number(b.dataset.echoIndex))){
  $('modal').close();
  save();
  render();
 }
});
const echoRender=render;
render=function(){
 echoRender();
 const available=!(run.phase==='battle'&&!mapLanding)&&STORY_ECHOES.options(C,run).length;
 if(available){
  const b=document.createElement('button');
  b.id='storyEchoesOpen';
  b.textContent=relicText('旅途余响','Journey Echoes')+' · '+available;
  $('relicRack').append(b);
 }
};
render();

const CHAPTER_TWO=WorldwalkerChapterTwo;
const chapterText=(zh,en)=>relicText(zh,en);
const chapterButton=(id,zh,en,primary=false)=>'<button '+(primary?'class="primary" ':'')+'data-chapter-choice="'+id+'">'+chapterText(zh,en)+'</button>';
const paragraph=(zh,en)=>'<p>'+esc(chapterText(zh,en))+'</p>';
const chapterOneTitle=()=>chapterText('断网余响','Echoes of the Severed Weave');
const chapterTwoTitle=()=>chapterText('封印之下','Beneath the Seal');

function chapterOneRecap(){
 const clues=run.chapterOneClues||{};
 return '<span class="chapter">CHAPTER COMPLETE</span><h2>'+chapterText('你已不再只是余响','More Than an Echo')+'</h2>'+
 paragraph('最后的阻碍沉寂下来，你终于维持住了自己的轮廓。散落的术式在体内重组，却没有告诉你，你究竟是什么。','The last obstacle falls silent, and your form finally holds. Fragments of spells reform within you, but they do not tell you what you are.')+
 (clues.ashes?paragraph('残页的记录早于失败仪式。那场仪式也许扰动了你，却未必是一切的起点。','The ritual page predates the failed rite. The rite may have disturbed you, but it may not have started everything.'):'')+
 (clues.snowline?paragraph('运输记录里列着观测器材。有人在封锁之外，还想弄清这里发生了什么。','The convoy records list observation equipment. Someone wanted to understand what happened here, even as others enforced the cordon.'):'')+
 (clues.note?paragraph('笔记里的异常位置和你走过的路线相近。记录者留下了问号。','The anomalous readings follow roughly where you travelled. The investigator left a question mark.'):'')+
 paragraph('远处传来一阵与你苏醒时相似的波动。你朝那个方向移动。','A fluctuation in the distance feels familiar from your awakening. You move towards it.');
}

function chapterScene(){
 const n=C.node(run.current,run),state=run.chapterTwo;
 const seen=id=>run.visited.includes('c2-'+id);
 let body=n.id==='c2-N06'?'':paragraph(n.story,CHAPTER_TWO.translations[n.story]);
 let buttons=chapterButton('continue','继续','Continue',true);
 switch(n.id){
 case 'c2-N01':
  if(!state.preview)body=chapterOneRecap()+body;
  break;
 case 'c2-N03':
  body+=paragraph('研究员：“他们担心你越过封锁线，我担心所有人只想尽快结束这件事。你可以拒绝靠近，但请别毁掉那些记录。”','The researcher says, “They worry that you will cross the cordon. I worry that everyone just wants this to end. You can refuse to come closer. Just leave the records intact.”');
  buttons=chapterButton('allow','允许外部观察','Allow external observation')+chapterButton('decline','保持距离','Keep your distance');
  break;
 case 'c2-N05':
  body+=seen('N03')?paragraph('研究员把两份文书并排放下。','The researcher lays the two documents side by side.'):paragraph('研究员：“我是这次调查的记录人员。先看记录。”','“I keep the records for this investigation,” says the researcher. “Start with these.”');
  body+=paragraph('“这份扣留令来自驻防指挥官，另一份保留请求来自我们。你到达之前，这里的异常就已出现。树影也在追查这里。”','“The commander ordered detention. We asked them to preserve the subject. The anomaly was recorded before you arrived. Tree Shadow is investigating too.”');
  break;
 case 'c2-N06':
  body+=paragraph('交手结束后，负伤的士兵退到路旁。你看见担架需要经过刚刚打通的山道。','When the fighting ends, the wounded soldier withdraws to the roadside. Stretcher bearers need the path you just opened.');
  buttons=chapterButton('spare','留出撤退空间','Leave room to withdraw')+chapterButton('move','继续赶路','Move on');
  break;
 case 'c2-N08':
  body+=seen('N04')?paragraph('先前拦住你的调查员回到观测处。','The investigator who stopped you earlier returns to the post.'):paragraph('来者：“我是树影的调查员。我们维护封印，也调查可能危及它的异常。”','“I am a Tree Shadow investigator. We protect the seal and look into anomalies that might threaten it.”');
  body+=paragraph('研究员：“异常在你来之前就已存在。” 调查员：“但你经过时，读数又变了。这里可能涉及封印，关联还不足以判断来源。”','The researcher points to the older records. “The anomaly was here before you.” The investigator replies, “But the readings changed as you passed. The seal may be at risk. That does not tell us the source.”');
  body+=state.assimilation?paragraph('调查员注视新取得的术式在你体内重新组合。','The investigator watches the newly acquired spells take shape within you.'):paragraph('调查员辨认出你已经能维持的术式痕迹。','The investigator recognises the traces of spells you can already sustain.');
  if(state.observation==='decline')body+=paragraph('研究员补了一句：“上一次你保持了距离。接下来的安排仍由你决定。”','The researcher adds, “You kept your distance last time. You can still decide what happens next.”');
  body+=paragraph('树影愿封存材料并护送你，研究员则提议共享副本、接受有限观察。驻防指挥官还没有同意放行。','Tree Shadow offers to seal the records and escort you out. The researcher proposes shared copies and limited observation. The commander has not agreed to let you leave.');
  break;
 case 'c2-N10':
  body+=paragraph('树影接管完整材料，换取暂缓强制处置与护送。你将暂时无法自由调阅完整材料。','Tree Shadow offers an escort and a temporary hold on forcible action. It would keep the full records, and you would have to request access.');
  body+=paragraph('你也可以让调查参与者各留一份完整副本。你仍能核对记录，同时接受外部观察，能力和行踪会被更多人记下。','You can also give each participant a complete copy. You keep access to the records and agree to external observation, so more people will know what you can do and where you go.');
  buttons=chapterButton('sealed','交由树影封存','Seal the records with Tree Shadow')+chapterButton('shared','共享副本，接受有限核验','Share copies and accept limited observation');
  break;
 }
 return '<span class="chapter">'+chapterTwoTitle()+'</span><h2>'+esc(chapterText(n.name,n.en))+'</h2>'+body+'<div class="chapter-actions">'+buttons+'</div>';
}

function chapterTwoEnding(){
 const sealed=run.chapterTwo.resolution==='sealed';
 return '<span class="chapter">CHAPTER COMPLETE</span><h2>'+chapterText('证据已有归处','The Evidence Has a Custodian')+'</h2>'+
 (sealed?paragraph('树影调查员收起完整材料，沿山侧通路带你离开。“我会封存它们，但不会替你写下无害的结论。”','The investigator takes the complete records and escorts you down the ridge road. “I will seal these records. I cannot declare you harmless.”'):
 paragraph('你把副本分别交给研究员和树影调查员，自己也留了一份。研究员依约只观察外部表现，树影见证并继续追查。','You give complete copies to the researcher and the investigator, keeping one for yourself. The researcher agrees to observe only from outside. Tree Shadow witnesses the agreement and continues its inquiry.'))+
 paragraph('封锁区渐渐退到身后，那阵波动仍偶尔传来。你知道了他们为什么追查你，却还不知道自己与这里有什么关系。','The cordon recedes behind you, but the fluctuation still returns from time to time. You know why they were pursuing you. What connects you to this place is still unclear.')+
 '<button data-action="restart">'+chapterText('开始新旅程','Start a new journey')+'</button>';
}

const chapterBaseRender=render;
render=function(){
 if(run.chapter!==2&&run.phase==='won'&&C.node(run.current,run)?.type==='boss'){
  achSystem.syncProgress(run);
  achSave();
  if(CHAPTER_TWO.start(C,run)){
   focus=run.frontier[0];
   draft=null;
   $('battleFrame').srcdoc='';
   save();
   toast(chapterText('第一章完成，已进入第二章。','Chapter One complete. Chapter Two unlocked.'));
  }
 }
 const second=run.chapter===2;
 document.body.dataset.chapter=second?'2':'1';
 $('campaignChapterTitle').textContent=second?chapterTwoTitle():chapterOneTitle();
 $('campaignChapterNumber').textContent='WORLDWALKER · CHAPTER '+(second?'II':'I');
 chapterBaseRender();
 if(run.phase==='won')$('story').innerHTML=second?chapterTwoEnding():chapterOneRecap();
 else if(second&&run.phase==='story')$('story').innerHTML=chapterScene();
 
};
const chapterBasePacks=packs;
packs=function(shop=false){
 chapterBasePacks(shop);
 if(shop)return;
 const n=C.node(run.current,run);
 if(run.chapter===2&&['battle','boss'].includes(n?.type))
  $('modalBody').insertAdjacentHTML('beforeend','<p><button data-chapter-skip>'+chapterText('跳过同化奖励','Skip assimilation reward')+'</button></p>');
 else if(run.chapter!==2&&n?.faction==='beat'&&['battle','elite','boss'].includes(n.type)&&!run.chapterOneClues?.snowline)
  $('modalBody').insertAdjacentHTML('afterbegin','<p><button data-chapter-convoy>'+chapterText('查看运输记录','Read the convoy records')+'</button></p>');
};
const chapterBaseEcho=echoScene;
echoScene=function(id){
 chapterBaseEcho(id);
 if(run.chapter!==2&&['ashes','note'].includes(id)&&$('modal').open){
  const clues=run.chapterOneClues??={};
  clues[id]=true;
  $('modalBody').insertAdjacentHTML('beforeend',id==='ashes'?
   paragraph('残页边角的波动记号，早于仪式启动。','The fluctuation marked at the edge of the page predates the rite.'):
   paragraph('记录者在你走过的位置旁画了一个问号。','The investigator drew a question mark next to the path you took.'));
  save();
 }
};
document.addEventListener('click',e=>{
 const b=e.target.closest('button');
 if(!b)return;
 if(b.dataset.chapterStart){
  if(!CHAPTER_TWO.start(C,run,true))return;
  if(run.chapterTwo.preview&&run.ach)run.ach.eligible=false;
  focus=run.frontier[0];
  draft=null;
  $('battleFrame').srcdoc='';
 }else if(b.dataset.chapterChoice){
  if(!CHAPTER_TWO.finishScene(C,run,b.dataset.chapterChoice))return;
 }else if(b.hasAttribute('data-chapter-skip')){
  if(!CHAPTER_TWO.skipAssimilation(C,run))return;
  $('modal').close();
 }else if(b.hasAttribute('data-chapter-convoy')){
  (run.chapterOneClues??={}).snowline=true;
  save();
  b.parentElement.replaceWith(document.createRange().createContextualFragment(
   paragraph('运输记录里列着观测器材。负责封锁的巡逻队只收到了驻防命令。','The convoy manifest lists observation equipment. The patrol enforcing the cordon received only its garrison orders.')
  ));
  return;
 }else return;
 save();
 render();
});
const chapterLocale=window.setCampaignLanguage;
window.setCampaignLanguage=function(lang){
 chapterLocale(lang);
 render();
};
render();

}
if(endlessMode){
const t = relicText;
const isBattle = n => ['battle', 'elite', 'boss'].includes(n?.type);
const stageName = n => {
 if (!isBattle(n)) return t('休整与编组', 'Camp & deck editing');
 const enemy = C.enemies.get(n);
 return t('第 ', 'Stage ') + n.wave + ' · ' + enemy.name;
};
const label = n => ({
 battle: t('普通战', 'Encounter'),
 elite: t('精英战', 'Elite'),
 boss: t('首领战', 'Boss')
}[n.type]);
let best = 0;
try { best = Math.max(0, Number(playerStorage.getItem(WorldwalkerEndless.BEST)) || 0); } catch {}
const saveRun = save;
save = function () {
 saveRun();
 if (run.battles > best) {
  best = run.battles;
  try { playerStorage.setItem(WorldwalkerEndless.BEST, String(best)); } catch {}
 }
};

document.body.classList.add('endless-mode');
document.querySelector('.map-panel').hidden = true;
map = function () {};
$('export').hidden = true;
$('import').hidden = true;
window.getCampaignNodes = () => run.nodes;
const renderRun = render;
render = function () {
 renderRun();
 $('campaignChapterNumber').textContent = 'WORLDWALKER';
 $('campaignChapterTitle').textContent = t('无尽模式', 'Endless Mode');
 document.title = t('行走异度 · 无尽模式', 'Worldwalker · Endless Mode');
 const n = C.node(run.frontier[0], run);
 $('resources').textContent = t(
  `生命 ${Math.ceil(run.hp)}/${run.maxHp} · 已通关 ${run.battles} · 最佳 ${best} · 卡组 ${run.deck.length} 张`,
  `HP ${Math.ceil(run.hp)}/${run.maxHp} · Cleared ${run.battles} · Best ${best} · Deck ${run.deck.length}`
 );
 if (run.phase === 'battle' && !mapLanding) {
  $('battleName').textContent = stageName(n);
  return;
 }
 const stage = '<span class="chapter">'+esc(stageName(n))+'</span>';
 const button = (act, text) => `<button class="primary" data-action="${act}">${text}</button>`;
 if (run.phase === 'lost') {
  $('story').innerHTML = `<h2>${t('本次挑战结束', 'Run over')}</h2><p>${t('已通关', 'Stages cleared')} <b>${run.battles}</b></p>`
   + `<button class="primary" data-endless-restart>${t('再挑战一次', 'Start a new run')}</button>`;
 } else if (run.phase === 'reward') {
  $('story').innerHTML = stage + `<h2>${t('挑战成功', 'Victory')}</h2>`
   + button('reward', t('领取战后奖励', 'Review rewards'));
 } else if (run.phase === 'camp' || (run.phase === 'map' && n.type === 'camp')) {
  $('story').innerHTML = stage + `<h2>${t('检查点', 'Checkpoint')}</h2>`
   + `<p>${t('你已击败首领。调整卡组后进入下一关，也可以原样保存。','You defeated a boss. Edit your deck or save it as is to proceed.')}</p>`
   + button(run.phase === 'camp' ? 'camp' : 'enter', t('打开编组', 'Open deck editor'));
 } else if (run.phase === 'map' || run.phase === 'battle') {
  const hp = C.settings(run).nodes[n.id]?.hp ?? n.enemyHp;
  $('story').innerHTML = stage + `<h2>${esc(label(n))}</h2><p>${t('敌方生命', 'Enemy HP')} <b>${hp}</b></p>`
   + button(run.phase === 'battle' ? 'resumeBattle' : 'enter', t('进入战斗', 'Enter battle'))
   + ` <button data-action="enemyDeck">${t('查看敌方构筑', 'Inspect enemy deck')}</button>`
   + `<p>${t('战斗会消耗本局生命。每胜一场回复少量生命，每五关击败首领后可休整和编组。','HP carries across battles. Victories restore some HP, and every fifth stage ends at a checkpoint.')}</p>`;
 }
};

const openPacks = packs;
packs = function (shop = false) {
 openPacks(shop);
 if (!shop) $('modalBody').insertAdjacentHTML('beforeend',
  `<button data-endless-skip>${t('跳过卡牌奖励', 'Skip card rewards')}</button>`);
};

$('newRun').onclick = () => show(t('重开无尽挑战？', 'Restart Endless Mode?'),
 `<p>${t('本次无尽进度将被替换，最高通关记录保留。','This run will be replaced. Your best result is kept.')}</p>`
 + `<button class="primary" data-endless-restart>${t('开始新挑战', 'Start a new run')}</button>`);
document.addEventListener('click', event => {
 const node = event.target.closest('button');
 if (node?.hasAttribute('data-endless-restart')) restart();
 if (node?.hasAttribute('data-endless-skip') && run.phase === 'reward') {
  C.claim(run, null);
  $('modal').close();
  save();
  render();
  if (run.phase === 'relic') relicChoices();
 }
});

const setLocale = window.setCampaignLanguage;
window.setCampaignLanguage = function (lang) {
 setLocale(lang);
 render();
};
save();
render();

}
function campPreviewIds(){
 if(run.mode==='endless')return [];
 const starts=run.phase==='map'||run.phase==='relic' ? run.frontier : C.node(run.current,run)?.next||[];
 const nearest=starts.map(id=>C.nextCamp(run,[id])?.node.id).filter(Boolean);
 return [...new Set(nearest)];
}
const prepText=(zh,en)=>document.documentElement.lang.startsWith('en')?en:zh;
function campHint(starts){
 const next=C.nextCamp(run,starts);
 if(!next)return prepText('这条路上没有后续编组点。','No further deck camp on this route.');
 const {node,steps}=next;
 return prepText(`最快再走 ${steps} 个地点可编组`,`Deck camp in ${steps} stop${steps===1?'':'s'} on the shortest route`)
  + ` <button type="button" data-locate-camp="${esc(node.id)}">${prepText('地图定位','Locate on map')}</button>`;
}
const preparedRender=render;
render=function(){
 preparedRender();
 if(run.mode!=='endless')$('resources').insertAdjacentHTML('beforeend',
  `<br><b>${prepText('重组碎片','Reassembly fragments')} ${C.fragments(run)}</b>`);
 if(run.mode==='endless'||run.phase!=='map'||!run.frontier.length)return;
 const routes=run.frontier.map(id=>`<li>${esc(campaignWaypointLabel(C.node(id,run)))} · ${campHint([id])}</li>`).join('');
 $('story').insertAdjacentHTML('beforeend',`<section class="camp-hints"><strong>${prepText('各支路的编组机会','Deck camps by route')}</strong><ul>${routes}</ul></section>`);
};
const preparedPacks=packs;
packs=function(shop=false){
 preparedPacks(shop);
 if(shop||run.phase!=='reward'||run.mode==='endless')return;
 const hint=campHint(C.node(run.current,run)?.next||[]);
 $('modalBody').insertAdjacentHTML('afterbegin',`<p class="pack-preparation">${hint}</p>`);
};
const fragmentEditor=editor;
editor=function(readonly=false){
 fragmentEditor(readonly);
 if(run.mode==='endless')return;
 const body=$('modalBody'),count=C.fragments(run);
 if(!readonly&&run.phase==='camp'){
  body.querySelector('.editor-actions')?.insertAdjacentHTML('beforeend',
   `<button type="button" data-skip-camp>${prepText('跳过编组 · 拿 1 个碎片','Skip camp · gain 1 fragment')}</button>`);
 }else if(readonly&&run.phase==='map'){
  body.querySelector('p').textContent=prepText('可在编组点调牌，也可在地图上消耗碎片或收藏牌重组。','Edit at a deck camp, or rebuild on the map using fragments or cards.');
  body.insertAdjacentHTML('afterbegin',`<p>${prepText('重组碎片','Reassembly fragments')} ${count} ·
   <button type="button" data-fragment-edit ${count<2?'disabled':''}>${prepText('使用 2 个碎片远程编组','Rebuild for 2 fragments')}</button>
   <button type="button" data-burn-edit ${C.canBurnRebuild(run)?'':'disabled'}>${prepText('烧牌重组','Burn cards to rebuild')}</button>
   <small>${(run.burnRebuildChapters||[]).includes(run.chapter||1)?prepText('本章已使用','Used this chapter'):
    run.collection.length<16?prepText('需要至少 16 张收藏牌','Requires 16 cards in your collection'):
    prepText(`本章一次 · 烧 ${C.burnRebuildCost(run)} 张收藏牌`,`Once this chapter · Burn ${C.burnRebuildCost(run)} collection cards`)}</small></p>`);
 }else if(draft?.burn){
  $('modalTitle').textContent=prepText('烧牌重组','Burn cards to rebuild');
  const burn=draft.burn;
  body.querySelector('p').textContent=prepText(`已预留 ${burn.cost} 张收藏牌。保存实际改动时永久移除。`,`${burn.cost} collection cards reserved. They are permanently removed when you save a changed deck.`);
  const saveButton=body.querySelector('[data-action="saveDeck"]');
  if(saveButton){
   saveButton.textContent=prepText('确认烧牌并保存','Confirm burn and save');
   if(JSON.stringify([...draft.deck].sort())===JSON.stringify([...run.deck].sort()))saveButton.disabled=true;
  }
 }else if(draft?.remote){
  $('modalTitle').textContent=prepText('远程编组','Remote deck rebuild');
  body.querySelector('p').textContent=prepText('保存实际变更时扣除 2 个碎片。','Saving a changed deck spends 2 fragments.');
  const saveButton=body.querySelector('[data-action="saveDeck"]');
  if(saveButton)saveButton.textContent=prepText('保存并消耗 2 个碎片','Save and spend 2 fragments');
 }
};
function commitCampaignDeck(){
 if(draft.burn){
  C.editByBurn(run,draft.deck,draft.collection,draft.burn.cost,draft.burn.cards);
  toast(prepText('已烧牌并完成重组。','Cards burned and deck rebuilt.'));
 }else if(draft.remote){
  const changed=C.editByFragments(run,draft.deck,draft.collection);
  if(changed)toast(prepText('已用 2 个碎片完成编组。','Deck rebuilt for 2 fragments.'));
 }else C.edit(run,draft.deck,draft.collection);
}
function showBurnPicker(burn){
 const owned=counts(run.collection),selected=new Map(counts(burn.cards));
 const total=burn.cards.length;
 const rows=owned.map(([key,count])=>{
  const marked=selected.get(key)||0;
  return `<div class="edit-row"><div><b>${esc(CARD_DATA[key].short||CARD_DATA[key].name)}</b>
   <p>${prepText('烧牌','Burn')} ${marked} / ${count} · ${prepText('保留','Keep')} ${count-marked}</p></div>
   <span><button type="button" data-burn-minus="${esc(key)}" aria-label="${prepText('减少','Select one fewer')} ${esc(CARD_DATA[key].short)}" ${marked?'':'disabled'}>−</button>
   <button type="button" data-burn-plus="${esc(key)}" aria-label="${prepText('增加','Select one more')} ${esc(CARD_DATA[key].short)}" ${marked<count&&total<burn.cost?'':'disabled'}>＋</button></span></div>`;
 }).join('');
 const scroll=$('burnPickerList')?.scrollTop||0;
 show(prepText('选择要烧掉的收藏牌','Choose collection cards to burn'),
  `<p>${prepText(`已选 ${total} / ${burn.cost} · 烧完剩 ${run.collection.length-total} 张`,`Selected ${total} / ${burn.cost} · ${run.collection.length-total} cards remain`)}</p>
  <div class="edit-list" id="burnPickerList">${rows}</div>
  <div class="editor-actions"><button type="button" class="primary" data-burn-preview ${total===burn.cost?'':'disabled'}>${prepText('继续编组','Continue to deck editor')}</button>
  <button type="button" data-burn-cancel>${prepText('取消','Cancel')}</button></div>`);
 $('burnPickerList').scrollTop=scroll;
}
let burnSelection=null;
document.addEventListener('click',event=>{
 const button=event.target.closest('button');
 if(button?.hasAttribute('data-burn-edit')&&C.canBurnRebuild(run)){
  burnSelection={cost:C.burnRebuildCost(run),cards:[]};showBurnPicker(burnSelection);
 }
 if(burnSelection&&button?.dataset.burnPlus){
  const key=button.dataset.burnPlus;
  if(burnSelection.cards.length<burnSelection.cost&&burnSelection.cards.filter(card=>card===key).length<run.collection.filter(card=>card===key).length)
   burnSelection.cards.push(key);
  showBurnPicker(burnSelection);
  [...$('burnPickerList').querySelectorAll('[data-burn-plus]')].find(b=>b.dataset.burnPlus===key)?.focus({preventScroll:true});
 }
 if(burnSelection&&button?.dataset.burnMinus){
  const key=button.dataset.burnMinus,index=burnSelection.cards.indexOf(key);
  if(index>=0)burnSelection.cards.splice(index,1);
  showBurnPicker(burnSelection);
  [...$('burnPickerList').querySelectorAll('[data-burn-minus]')].find(b=>b.dataset.burnMinus===key)?.focus({preventScroll:true});
 }
 if(burnSelection&&button?.hasAttribute('data-burn-preview')){
  const burn=burnSelection;
  try{
   const collection=C.reserveAfterBurn(run,burn.cost,burn.cards);
   draft={deck:[...run.deck],collection,burn};
   burnSelection=null;editor();
  }catch(error){toast(error.message);}
 }
 if(button?.hasAttribute('data-burn-cancel')){
  burnSelection=null;draft=null;editor(true);
 }
 if(button?.hasAttribute('data-fragment-edit')&&run.mode!=='endless'&&run.phase==='map'&&C.fragments(run)>=2) {
  draft={deck:[...run.deck],collection:[...run.collection],remote:true};editor();
 }
 if(button?.hasAttribute('data-skip-camp')){
  try{C.skipCamp(run);draft=null;$('modal').close();save();render();toast(prepText('获得 1 个重组碎片。','Gained 1 reassembly fragment.'));}
  catch(error){toast(error.message);}
 }
 if(button?.dataset.locateCamp){
  $('modal').close();
  const svg=$('map'),marker=[...svg.querySelectorAll('[data-node]')].find(el=>el.dataset.node===button.dataset.locateCamp);
  marker?.scrollIntoView({block:'nearest',inline:'center'});
 }
});
$('modal').addEventListener('close',()=>{
 burnSelection=null;
 if(draft?.burn)draft=null;
});
render();

{
 const renderBase=render;
 render=function(){
  renderBase();
  if(run.phase!=='map')return;
  const marker=run.expansionRelics?.markedNode;
  const id=run.frontier.includes(focus)?focus:run.frontier[0];
  if(marker){
   const node=C.node(marker,run);
   if(node)$('story').insertAdjacentHTML('beforeend',`<p>${relicText('薄暮路标','Dusk Waymarker')} · ${esc(relicText(node.name,node.en||node.name))}</p>`);
  }
  if(C.canMarkRelicRoute(run,id))$('story').insertAdjacentHTML('beforeend',
   `<button data-relic-route="${esc(id)}">${relicText('用薄暮路标标记此战','Mark this battle with Dusk Waymarker')}</button>`);
 };
 const packsBase=packs;
 packs=function(shop=false){
  packsBase(shop);
  if(!shop)for(const claim of $('modalBody').querySelectorAll('[data-claim]')){
   const index=Number(claim.dataset.claim);
   if(C.canRerollRelicPacks(run,index))claim.insertAdjacentHTML('afterend',
    `<button data-relic-reroll="${index}">${relicText('动身前的便签 · 刷新此包','Departure Note · Refresh this pack')}</button>`);
  }
 };
 document.addEventListener('click',event=>{
  const button=event.target.closest('button');
  if(button?.dataset.relicRoute&&C.markRelicRoute(run,button.dataset.relicRoute)){save();render();}
  if(button?.hasAttribute('data-relic-reroll')&&C.rerollRelicPacks(run,Number(button.dataset.relicReroll))){save();packs();}
 });
 render();
}

if(!endlessMode){
const eventText=pair=>relicText(pair[0],pair[1]);
const routeEventRender=render;
render=function(){
 routeEventRender();
 const pending=(run.routePromises||[]).map(p=>{
  const event=C.routeEvents.events[p.source||p.kind];
  const detail=p.kind==='supply'?relicText(`还需胜利 ${p.remaining} 场`,`${p.remaining} wins remaining`):
   p.kind==='waypoint'?relicText('本章下一处织室','Next deck camp this chapter'):
   p.kind==='pledge'?relicText(`下一战 · ${CARD_DATA[p.card]?.short||p.card} 暂存`,`Next battle · ${CARD_DATA[p.card]?.short||p.card} set aside`):
   relicText('下一场战斗','Next battle');
  return event?`<li>${esc(eventText(event.name))} · ${esc(detail)}</li>`:'';
 }).join('');
 if(pending)$('resources').insertAdjacentHTML('beforeend',
  `<details class="route-promises"><summary>${relicText('待兑现的事件','Pending route events')} (${run.routePromises.length})</summary><ul>${pending}</ul></details>`);
 if(run.phase!=='routeEvent')return;
 const event=C.routeEvents.events[C.node(run.current,run).routeEvent];
 const cards=list=>[...new Set(list)].map(key=>`<option value="${esc(key)}">${esc(CARD_DATA[key].short)}</option>`).join('');
 const choices=event.choices.map((choice,index)=>{
  const available=C.routeEvents.canChoose(run,choice);
  const fromDeck=available&&(choice.swap||choice.copy||choice.remove)?`<label>${relicText('选择卡组牌','Choose a deck card')}
   <select data-route-deck>${cards(run.deck)}</select></label>`:'';
  const fromCollection=available&&(choice.swap||choice.sell)?`<label>${relicText('选择收藏牌','Choose a collection card')}
   <select data-route-collection>${cards(run.collection)}</select></label>`:'';
  const trim=available&&choice.trim?`<label>${relicText(`选择 ${C.routeEvents.trimCount(run)} 张要永久移除的牌（按住 Ctrl 可多选）`,`Select ${C.routeEvents.trimCount(run)} cards to remove permanently (hold Ctrl to select several)`)}
   <select multiple size="7" data-route-trim>${run.deck.map(key=>`<option value="${esc(key)}">${esc(CARD_DATA[key].short)}</option>`).join('')}</select></label>`:'';
  return `<div class="route-event-option">${fromDeck}${fromCollection}${trim}
   <button type="button" data-route-choice="${index}" ${available?'':'disabled'}>${esc(eventText(choice.text))}</button></div>`;
 }).join('');
 const anyChoice=C.routeEvents.anyChoice(run,event);
 $('story').innerHTML=`<span class="chapter">${relicText('路边事件','Route event')}</span>
  <h2>${esc(eventText(event.name))}</h2><p>${esc(eventText(event.story))}</p>
  <div class="chapter-actions route-event-choices">${choices}
  ${anyChoice?'':`<button type="button" data-route-choice="fallback">${relicText('无以为继，继续赶路','Nothing left to offer. Move on.')}</button>`}</div>`;
};
document.addEventListener('click',e=>{
 const button=e.target.closest('[data-route-choice]');
 if(!button)return;
 const selected=button.dataset.routeChoice;
 const option=button.closest('.route-event-option');
 const trimmed=[...option?.querySelector('[data-route-trim]')?.selectedOptions||[]].map(option=>option.value);
 if(selected==='fallback')toast(relicText('没有可支付的选项，只能空手离开。','No affordable option; you leave empty-handed.'));
 if(!C.routeEvents.choose(run,selected,option?.querySelector('[data-route-deck]')?.value,option?.querySelector('[data-route-collection]')?.value,trimmed)){
  toast(relicText('请检查所选卡牌和资源。换牌时，两张牌的名称须不同。','Check your card selections and resources. Swap cards must have different names.'));
  return;
 }
 save();
 render();
});
render();

}
if(!endlessMode)initCampaignOverview(matchMedia('(pointer:coarse) and (max-width:1100px)').matches
  ? {fixedScale:0.7} : undefined);