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
