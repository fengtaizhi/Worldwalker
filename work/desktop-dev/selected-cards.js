function installSelectedCards(Game, cards, english, deckCounts) {
 const p=Game.prototype, tr=(zh,en)=>english?en:zh;
 const specs={
  gale:['狂风','Gale','neutral',5,'①倒计时结束时，对所有已登场的敌方怪物造成1点伤害。','① On completion, deal 1 damage to all deployed enemy monsters.'],
  winter:['寒冬','Harsh Winter','garrison',10,'①倒计时结束后，直到己方下个行动回合开始，双方怪物共享攻击计数。本次效果内第1次攻击的预告时间增加5秒，此后每次再多增加5秒。','① On completion, monsters on both sides share an attack count until the start of your next turn. The first attack gets +5s windup, and each later attack gets an additional +5s.'],
  warhunt:['战后追捕','Post-Battle Pursuit','neutral',5,'①倒计时结束时，可将一只自上次登场以来完成过攻击的敌方已登场怪物置于其拥有者牌组底。','① On completion, you may put a deployed enemy monster that has completed an attack since it last arrived on the bottom of its owner’s deck.'],
  sinkline:['共沉线','Shared Ruin','neutral',7,'①倒计时结束时，同时破坏双方所有当前生命低于各自最大生命的已登场怪物。','① On completion, simultaneously destroy all deployed monsters on both sides whose current HP is below their maximum HP.'],
  nailedroad:['钉路','Spiked Road','neutral',4,'①倒计时结束后，直到敌方下个行动回合结束，敌方每有怪物在攻击中越过中轴线，对该怪物造成1点伤害。若攻击者失去合法性，按正常流程取消攻击。','① Until the end of the enemy’s next action turn, deal 1 damage to each enemy monster each time it crosses the center line during an attack. If its attack is no longer legal, cancel it as usual.'],
  fullsupport:['满编后勤','Full-Strength Logistics','neutral',8,'①登场时，若本场开局牌组达到上限，查看牌组顶4张，选1张加入手牌，其余按原相对顺序置于牌组底。②持续期间可再手动发动①一次。','① On arrival, if your opening deck was at its cap, look at its top 4 cards. Add one to your hand and put the rest on the bottom in their original order. ② While in play, you may manually use ① once more.',15],
  leafcourier:['留页的信差','Pagekeeper Courier','weave',7,'①登场时，看牌组顶2张，选择一张置顶，另一张置底。','① On arrival, look at your top 2 cards. Put one on the top and the other on the bottom.',[1,2]],
  fullsortie:['满编紧急出库','Full-Strength Emergency Sortie','neutral',5,'①倒计时结束时，若本战开局牌组达到上限，查看牌组顶6张。在其中选择至多两张名称不同且基础部署不超过8秒的怪物，分别在己方空格以3秒开始部署。','① On completion, if your opening deck was at its cap, look at its top 6 cards. Choose up to two monsters with different names and base deployment of 8s or less and deploy each in an empty friendly slot with 3s remaining.'],
  leaveposition:['立刻放弃阵地','Abandon the Position Now','neutral',5,'①倒计时结束时，可将己方一只已登场怪物回手，再将敌方场上与这只怪物原格正对的已登场怪物回手。','① On completion, you may return a deployed friendly monster to hand, then return the deployed enemy monster directly opposite its former slot to hand.'],
  namescribe:['抄名侍祭','Name-Copying Acolyte','',4,'①登场时，可从牌组将一张烬契魔法加入手牌。①同名每回合一次。','① On arrival, you may add an Emberpact spell from your deck to hand. Once per turn per name.',[1,3]],
  emptyinvitation:['发至空席的请柬','Invitation to Empty Seats','',3,'①倒计时结束时，可从牌组将至多两只不同名、基础部署不超过7秒的烬契怪兽同时送墓。①同名每回合一次。','① On completion, you may simultaneously send up to two differently named Emberpact monsters with base deployment of 7s or less from deck to graveyard. Once per turn per name.'],
  unansweredseat:['无应的席位','The Unanswered Seat','',5,'①当此牌从牌组送墓时，可除外此牌，从牌组将一张「逆序归席」加入手牌。①同名每回合一次。','① If sent from deck to graveyard, you may banish this card to add Reverse Seating from deck to hand. Once per turn per name.',[2,2]],
  misnamedwitness:['误记的见证人','Misnamed Witness','',7,'①当此牌从牌组送墓时，可除外此牌，从牌组将一张「无人应答的终句」加入手牌。①同名每回合一次。','① If sent from deck to graveyard, you may banish this card to add Unanswered Final Verse from deck to hand. Once per turn per name.',[2,4]],
  reverseseating:['逆序归席','Reverse Seating','',3,'①倒计时结束时，可选择己方除外区至多两只不同名、基础部署不超过7秒的烬契怪兽，分别在己方空格按基础时间部署。①同名每回合一次。','① On completion, deploy up to two differently named banished Emberpact monsters with base deployment of 7s or less in separate empty friendly slots at base time. Once per turn per name.'],
  finalverse:['无人应答的终句','Unanswered Final Verse','',5,'①倒计时结束时，可将至多两只己方已登场烬契怪兽同时送墓。至少成功送墓一只后，本回合每种进入己方墓地的烬契怪兽卡名对敌方角色造成3点伤害，最多12点。计入此次送墓。①同名每场战斗一次。','① On completion, you may simultaneously send up to two deployed friendly Emberpact monsters to the graveyard. If at least one was sent, deal 3 damage to the enemy hero per distinct Emberpact monster name sent to your graveyard this turn, including these monsters, up to 12. Once per battle per name.'],
  lingeringchant:['仍在同诵的人','Those Still Chanting','',4,'①留场期间，本回合前三种首次进入己方墓地的烬契怪兽各使敌方角色受到4点伤害。所有同名卡共享每回合前三种的限制。②自然到期时，若①至少造成过一次伤害，可将己方一张除外的烬契魔法置于牌组顶。','① While in play, deal 4 damage to the enemy hero for each of the first three distinct Emberpact monster names sent to your graveyard this turn. Copies share this limit. ② On natural expiry, if this copy dealt damage with ①, you may put a banished friendly Emberpact spell on top of your deck.',22],
  thresholdkeeper:['横在门槛的人','The One at the Threshold','',6,'①登场后，己方回合可除外一张己方墓地烬契魔法，再指定另一只己方已登场烬契怪兽。双方保持登场期间，该怪兽受到的伤害由此牌代为承受。每张此牌同时只保护一只怪兽。','① On your turn while deployed, you may banish a friendly Emberpact spell from your graveyard and designate another deployed friendly Emberpact monster. While both remain deployed, this card takes its damage instead. Each copy protects one monster at a time.',[1,6]],
  lastchair:['撤去最后一把椅子','Remove the Last Chair','',3,'①倒计时结束时，选择己方一个空格，封存至回合结束。若己方除外区至少有三种不同名烬契牌，可使一只已登场敌怪回手。①同名每回合一次。','① On completion, seal an empty friendly slot until turn end. If you have at least three differently named banished Emberpact cards, you may return a deployed enemy monster to hand. Once per turn per name.'],
  keepbreath:['留一口活气','Spare a Breath','',5,'①倒计时结束时，可将己方一只已登场烬契怪兽回手，再将己方除外区至多五张不同名烬契牌洗回牌组，之后抽两张。结算后直到本回合结束，己方烬契效果不能对敌方角色造成伤害。①同名每回合一次。','① On completion, you may return a deployed friendly Emberpact monster to hand, then shuffle up to five differently named banished friendly Emberpact cards into the deck and draw two. Your Emberpact effects cannot damage the enemy hero for the rest of the turn. Once per turn per name.'],
  avalanche:['雪崩','Avalanche','garrison',12,'①倒计时结束时，同时使双方所有已登场怪兽回到各自拥有者手牌。此次强制回手可暂时超过手牌上限。','① On completion, simultaneously return all deployed monsters on both sides to their owners’ hands. This forced return can exceed the hand limit.'],
  slopesurveyor:['识坡侦骑','Slope Survey Rider','garrison',5,'①登场时，可从牌组将「雪崩」加入手牌。②从场上回手时，可使一张己方部署中的「雪崩」剩余时间减少5秒。①②同名各每回合一次。','① On arrival, you may add Avalanche from deck to hand. ② When returned from the field to hand, you may shorten a friendly deploying Avalanche by 5s. Once per turn per name for each effect.',[2,2]],
  rallyhorn:['雪线集结号','Snowline Rally Horn','garrison',6,'①倒计时结束时，若至少有三个己方空格，可从牌组同时部署至多三只不同名雪线怪兽，部署各减少4秒，最低1秒。①同名每场战斗一次。','① On completion, if you have at least three empty slots, deploy up to three differently named Snowline monsters from the deck with 4s less deployment each, minimum 1s. Once per battle per name.'],
  casualtyroll:['前沿伤员册','Frontline Casualty Roll','garrison',5,'①留场期间，每回合第一次有当前生命不满的己方雪线怪兽从场上回手时，可标记该实体。若它在己方下个行动回合结束前再次登场，抽一张并回复己方角色2点生命。①同名每回合一次。','① While in play, you may mark the first injured friendly Snowline monster returned from the field to hand each turn. If that card arrives again by the end of your next action turn, draw one card and heal your hero for 2. Once per turn per name.',15],
  fate:['命运','Fate','neutral',6,'①登场时，若开局满编，可公开选择牌组内一张牌。己方下次定时抽牌改为抽这张，然后额外抽牌组顶一张。若指定牌已不在牌组，照常抽一张。此牌离场则失效。①同名每场战斗一次。','① On arrival, if your opening deck was at its cap, publicly choose a card in your deck. Your next scheduled draw takes that card and draws the top card as well. If the chosen card is gone, draw normally. Ends when Fate leaves play. Once per battle per name.',20],
  deckindex:['索引','Index','neutral',5,'①登场时，选择一张手牌洗入牌组，然后从牌组顶连续翻开，直到翻到该实体。将它加入手牌，其余翻开的牌送墓。','① On arrival, choose a hand card and shuffle it into your deck. Reveal cards from the top until that exact card is revealed. Add it to hand and send the other revealed cards to the graveyard.',15],
  lastsupply:['最后一辆补给车','The Last Supply Wagon','garrison',9,'①登场时，可查看牌组顶5张，选择一张与任何己方已登场怪兽不同名的牌加入手牌，其余原序置底。①同名每回合一次。','① On arrival, you may look at the top 5 cards and add one whose name differs from every deployed friendly monster to hand. Put the rest on the bottom in their original order. Once per turn per name.',[2,5]],
  borrowedshape:['借得的形体','Borrowed Form','weave',6,'①登场时，可将一只己方正在部署的怪兽剩余时间置为1秒。此牌离场时若该怪兽已登场且仍是此次部署的实体，将它回手。它照常等待首次攻击。','① On arrival, you may set a friendly deploying monster’s remaining deployment to 1s. When this spell leaves, return that monster to hand if it has arrived from that deployment and is still in play. It waits for its first attack as usual.',14],
 };
 for(const [key,[zh,en,faction,deploy,cn,eng,shape]] of Object.entries(specs)){
  const name=tr(zh,en), unit=Array.isArray(shape);
  cards[key]={name,short:name,faction,deploy,text:tr(cn,eng),kind:unit?'unit':'spell',
   ...(unit?{atk:shape[0],hp:shape[1]}:{spellType:shape?'persistent':'instant',...(shape?{duration:shape}:{})})};
  deckCounts[key]=0;
 }
 const wrap=(name,run)=>{const base=p[name];p[name]=function(...args){return run.call(this,base,args);};};
 const done=-1, board=(g,o)=>g.p[o].board;
 const ready=(g,o)=>board(g,o).filter(g.isDeployedMonster);
 const ember=(g,u)=>g.isEmberCard(u);
 const garrison=(g,u)=>g.isGarrison(u);
 const small=(g,u,max)=>u.kind==='unit'&&g.c.cards[u.key].deploy<=max;
 const ownedExiles=(g,o)=>g.exiled.filter(x=>x.owner===o);
 const locate=(g,id)=>g.locate(id)?.u||g.exiled.find(x=>x.id===id);
 function leaveZone(g,u){
  const pos=g.exiled.indexOf(u);
  if(pos>=0)g.exiled.splice(pos,1);else g.detach(u);
 }
 const cap=(g,o)=>g.selectedOpeningCounts?.[o]===g.selectedDeckLimit;
 const lastsThroughNext=(g,o)=>g.turn+(g.active===o?2:1);
 const endOpponent=(g,o)=>g.turn+(g.active===o?1:2);
 const stamp=(key,n)=>key+n;
 const battleOnce=new Set(['finalverse1','rallyhorn1','fate1']);
 const eachTurn=new Set(['namescribe1','emptyinvitation1','unansweredseat1','misnamedwitness1','reverseseating1','lastchair1','keepbreath1','slopesurveyor1','slopesurveyor2','casualtyroll1','lastsupply1']);
 const instantAutomatic=new Set(['sinkline','nailedroad','avalanche','gale','winter']);
 const arrival=new Set(['fullsupport','leafcourier','namescribe','slopesurveyor','fate','deckindex','lastsupply','borrowedshape']);
 const isOurChoice=c=>!!c?.data?.selectedDraft;
 const legal=(g,u,n)=>battleOnce.has(stamp(u.key,n))?!g.selectedBattleUse?.[u.owner]?.includes(stamp(u.key,n)):
  !eachTurn.has(stamp(u.key,n))||g.canUse(u,n,'name');
 const spend=(g,u,n)=>{
  const key=stamp(u.key,n);
  if(battleOnce.has(key)){g.selectedBattleUse??=[[],[]];g.selectedBattleUse[u.owner].push(key);}
  if(eachTurn.has(key))g.spend(u,n,'name');
 };
 p.setSelectedOpening=function(limit=60,counts=this.p.map(x=>x.deck.length+x.hand.length)){
  this.selectedDeckLimit=limit;
  this.selectedOpeningCounts=[...counts];
 };
 p.selectedSlotOpen=function(o,i){return i>=0&&i<board(this,o).length&&!board(this,o)[i]&&this.selectedSeals?.[o]?.[i]!==this.turn;};
 p.selectedFirstSlot=function(o){return board(this,o).findIndex((_,i)=>this.selectedSlotOpen(o,i));};
 const slots=(g,o)=>board(g,o).flatMap((_,i)=>g.selectedSlotOpen(o,i)?[i]:[]);
 const deploy=(g,u,time,slot=g.selectedFirstSlot(u.owner))=>{
  if(!g.selectedSlotOpen(u.owner,slot))return false;
  const d=g.c.cards[u.key];
  leaveZone(g,u);
  Object.assign(u,{state:'deploying',readyAt:g.now+time,atk:d.atk,hp:d.hp,maxHp:d.hp,
   charges:0,shield:0,war:0,debuff:0,battleDeath:false,rescueOffered:false});
  delete u.selectedAttacked;
  board(g,u.owner)[slot]=u;
  g.metrics.played[u.owner]++;
  g.log(g.p[u.owner].name+' · '+d.short+tr('开始部署',' starts deploying'));
  g.feedback('place',{owner:u.owner,cardId:u.id});
  if(u.key==='vanguard')g.beatOffer(u,'vanguard1');
  for(const watcher of g.controlReady(1-u.owner).filter(x=>x.key==='patrol'))g.controlOffer(watcher,'patrol2',{targetId:u.id});
  for(const note of g.p[1-u.owner].grave.filter(x=>x.key==='delaynote'))g.controlOffer(note,'delaynote2',{targetId:u.id});
  return true;
 };
 const moveDeck=(g,u,top)=>{
  leaveZone(g,u);
  u.state='deck';
  if(top)g.p[u.owner].deck.unshift(u);else g.p[u.owner].deck.push(u);
 };
 const shuffle=g=>list=>{for(let i=list.length-1;i>0;i--){const j=Math.floor(g.random()*(i+1));[list[i],list[j]]=[list[j],list[i]];}};
 const options=(g,list)=>list.map(x=>({value:x.id,label:g.c.cards[x.key].short+' #'+x.id}));
 const slotOptions=values=>values.map(i=>({value:-100-i,label:tr('封存第 '+(i+1)+' 格','Seal slot '+(i+1))}));
 const finishOption={value:done,label:tr('完成选择','Finish selection')};
 const slotRoom=(g,u)=>slots(g,u.owner).length;
 const enemyBounce=(g,o)=>ready(g,1-o).filter(x=>g.canBounce(x));
 const look=(g,u,n)=>({top:g.p[u.owner].deck.slice(0,n).map(x=>x.id)});
 const viewed=(g,c)=>c.data.top.map(id=>g.p[c.owner].deck.find(x=>x.id===id)).filter(Boolean);
 const offer=(g,u,n,data={})=>{
  if(!legal(g,u,n))return null;
  const c=g.offer(u,stamp(u.key,n));
  c.data={selectedDraft:true,n,...data};
  if(g.choiceOptions(c).length)return c;
  g.choices=g.choices.filter(x=>x.id!==c.id);
  return null;
 };
 function begin(g,u,n=1){
  const topCount={fullsupport:4,leafcourier:2,fullsortie:6,lastsupply:5}[u.key];
  const data=topCount?look(g,u,topCount):{};
  if(n===1&&['fullsupport','leafcourier','lastchair','deckindex'].includes(u.key))data.required=true;
  return offer(g,u,n,data);
 }
 function choices(g,c,u){
  const o=c.owner, player=g.p[o], data=c.data, kept=data.picks||[];
  const ids=new Set(kept), kinds=new Set(kept.map(id=>locate(g,id)?.key));
  const distinct=list=>list.filter(x=>!ids.has(x.id)&&!kinds.has(x.key));
  const optional=(list,max,afterFirst=false)=>[...options(g,kept.length<max?distinct(list):[]),
   ...(afterFirst||kept.length?[finishOption]:[])];
  switch(c.code){
   case 'warhunt1':return options(g,ready(g,1-o).filter(x=>x.selectedAttacked));
   case 'fullsupport1':case 'fullsupport2':return cap(g,o)&&player.hand.length<g.c.handLimit?options(g,viewed(g,c)):[];
   case 'leafcourier1':return options(g,viewed(g,c));
   case 'fullsortie1':return cap(g,o)&&slotRoom(g,u)>0?optional(viewed(g,c).filter(x=>small(g,x,8)),Math.min(2,slotRoom(g,u))):[];
   case 'leaveposition1':return options(g,ready(g,o).filter(x=>g.canBounce(x)));
   case 'namescribe1':return options(g,player.deck.filter(x=>x.kind==='spell'&&ember(g,x)));
   case 'emptyinvitation1':return optional(player.deck.filter(x=>small(g,x,7)&&ember(g,x)),2);
   case 'unansweredseat1':case 'misnamedwitness1':return options(g,player.deck.filter(x=>x.key===(u.key==='unansweredseat'?'reverseseating':'finalverse')));
   case 'reverseseating1':return slotRoom(g,u)>0?optional(ownedExiles(g,o).filter(x=>small(g,x,7)&&ember(g,x)),Math.min(2,slotRoom(g,u))):[];
   case 'finalverse1':return optional(ready(g,o).filter(x=>ember(g,x)),2);
   case 'lingeringchant2':return options(g,ownedExiles(g,o).filter(x=>x.kind==='spell'&&ember(g,x)));
   case 'thresholdkeeper1':return data.costId?
    options(g,ready(g,o).filter(x=>x.id!==u.id&&ember(g,x))):
    options(g,player.grave.filter(x=>x.kind==='spell'&&ember(g,x)));
   case 'lastchair1':return data.slot===undefined?slotOptions(slots(g,o)):[...options(g,enemyBounce(g,o)),finishOption];
   case 'keepbreath1':return data.hostId?
    optional(ownedExiles(g,o).filter(x=>ember(g,x)),5,true):
    options(g,ready(g,o).filter(x=>ember(g,x)&&g.canBounce(x)));
   case 'slopesurveyor1':return options(g,player.deck.filter(x=>x.key==='avalanche'));
   case 'slopesurveyor2':return options(g,board(g,o).filter(x=>x?.key==='avalanche'&&x.state==='deploying'));
   case 'rallyhorn1':return slotRoom(g,u)>=3?optional(player.deck.filter(x=>x.kind==='unit'&&garrison(g,x)),3):[];
   case 'casualtyroll1':return player.hand.some(x=>x.id===data.victim)?options(g,player.hand.filter(x=>x.id===data.victim)):[];
   case 'fate1':return cap(g,o)?options(g,player.deck):[];
   case 'deckindex1':return options(g,player.hand);
   case 'lastsupply1':return player.hand.length<g.c.handLimit?options(g,viewed(g,c).filter(x=>!ready(g,o).some(y=>y.key===x.key))):[];
   case 'borrowedshape1':return options(g,board(g,o).filter(x=>x?.kind==='unit'&&x.state==='deploying'));
   default:return [];
  }
 }
 wrap('choiceOptions',function(base,[c]){
  if(!isOurChoice(c))return base.call(this,c);
  const u=this.locate(c.sourceId)?.u;
  return u&&c.turn===this.turn&&c.until>=this.now&&legal(this,u,c.data.n)?choices(this,c,u):[];
 });
 const multi=new Set(['fullsortie1','emptyinvitation1','reverseseating1','finalverse1','keepbreath1','rallyhorn1']);
 function nextChoice(g,c,u,value){
  const d={...c.data};
  if(c.code==='thresholdkeeper1'&&!d.costId)return {...d,costId:value,required:true};
  if(c.code==='lastchair1'&&d.slot===undefined){
   d.slot=-100-value;
   const keyCount=new Set(ownedExiles(g,c.owner).filter(x=>ember(g,x)).map(x=>x.key)).size;
   return keyCount>=3&&enemyBounce(g,c.owner).length?{...d,required:true}:null;
  }
  if(c.code==='keepbreath1'&&!d.hostId)return {...d,hostId:value,required:true};
  if(!multi.has(c.code)||value===done)return null;
  d.picks=[...(d.picks||[]),value];
  const next={...c,data:d};
  return choices(g,next,u).some(x=>x.value!==done)?{...d,required:true}:null;
 }
 function finalData(c,value){
  const d={...c.data};
  if(c.code==='lastchair1'&&d.slot===undefined)d.slot=-100-value;
  else if(c.code==='keepbreath1'&&!d.hostId)d.hostId=value;
  else if(multi.has(c.code)&&value!==done)d.picks=[...(d.picks||[]),value];
  return {...d,value};
 }
 wrap('choose',function(base,[o,id,value]){
  const c=this.choices.find(x=>x.id===id&&x.owner===o);
  if(!isOurChoice(c))return base.call(this,o,id,value);
  if(!this.running||this.ended||!this.choiceOptions(c).some(x=>x.value===value))return false;
  const u=this.locate(c.sourceId).u;
  const next=nextChoice(this,c,u,value);
  this.choices=this.choices.filter(x=>x.id!==id);
  if(next&&offer(this,u,c.data.n,next))return true;
  const data=finalData(c,value);
  if(c.code==='unansweredseat1'||c.code==='misnamedwitness1')this.banish(u);
  spend(this,u,c.data.n);
  if(c.code==='fullsupport2')u.selectedSupportUsed=true;
  this.activate(u,c.code,data);
  this.drain();
  return true;
 });
 wrap('skip',function(base,[o,id]){
  const c=this.choices.find(x=>x.id===id&&x.owner===o);
  const u=isOurChoice(c)?this.locate(c.sourceId)?.u:null;
  const res=base.call(this,o,id);
  if(u?.state==='resolving'&&!this.effects.some(e=>e.sourceId===u.id)&&!this.choices.some(e=>e.sourceId===u.id))this.sendGrave(u);
  return res;
 });
 wrap('resolve',function(base,[u]){
  if(u.durationTick){
   const live=this.get({owner:u.owner,id:u.id});
   if(live?.key==='lingeringchant'&&live.selectedChantDealt&&live.durationEndsAt<=this.now+1e-8){
    base.call(this,u);offer(this,live,2);return;
   }
   return base.call(this,u);
  }
  if(specs[u.key]&&cards[u.key].spellType==='instant'){
   if(this.locate(u.id)?.zone==='coveredSpells'){
    this.detach(u);
    (this.p[u.owner].resolvingSpells??=[]).push(u);
   }
   u.state='resolving';
   if(instantAutomatic.has(u.key))this.activate(u,stamp(u.key,1));
   else if(!begin(this,u))this.sendGrave(u);
   return;
  }
  const out=base.call(this,u);
  if(u.kind==='unit'&&u.state==='ready'){
   const mark=u.selectedRescue;
   delete u.selectedRescue;
   if(mark>=this.turn){
    this.draw(u.owner);
    const player=this.p[u.owner];
    player.hp=Math.min(player.maxHp,player.hp+2);
   }
  }
  if(arrival.has(u.key)&&u.state==='ready')begin(this,u);
  return out;
 });
 wrap('clean',function(base,args){
  const out=base.apply(this,args);
  for(const u of this.field().filter(x=>specs[x.key]&&x.state==='resolving')){
   if(!this.choices.some(c=>c.sourceId===u.id)&&!this.effects.some(e=>e.sourceId===u.id))this.sendGrave(u);
  }
  return out;
 });
 const selectByIds=(pool,ids)=>ids.map(id=>pool.find(x=>x.id===id)).filter(Boolean);
 function takeTop(g,o,e,u){
  const top=viewed(g,e),target=top.find(x=>x.id===e.data.value);
  if(!target||g.p[o].hand.length>=g.c.handLimit)return;
  g.search(o,target.key,g.c.cards[u.key].short,target.id);
  for(const x of top)if(x!==target)moveDeck(g,x,false);
 }
 function stickyDamage(g,u,target,n){
  const hp=target.hp;
  g.damage(target,n);
  if(target.hp<hp&&u)u.selectedChantDealt=true;
 }
 function effect(g,e,u){
  const {owner:o,code,data}=e, player=g.p[o], enemy=g.p[1-o],target=locate(g,data.value);
  const picks=data.picks||[];
  const sourceName=g.c.cards[e.key].short;
  function search(card){if(card&&player.deck.includes(card))g.search(o,card.key,sourceName,card.id);}
  switch(code){
   case 'gale1':for(const enemy of ready(g,1-o))g.damage(enemy,1);break;
   case 'winter1':{
    const end=lastsThroughNext(g,o);
    if(g.selectedWinter?.end>g.turn)g.selectedWinter.end=Math.max(end,g.selectedWinter.end);
    else g.selectedWinter={end,count:0};
    break;
   }
   case 'warhunt1':if(target?.owner===1-o&&ready(g,1-o).includes(target)&&target.selectedAttacked)moveDeck(g,target,false);break;
   case 'sinkline1':for(const x of [...ready(g,o),...ready(g,1-o)].filter(x=>x.hp<x.maxHp))g.sendGrave(x);break;
   case 'nailedroad1':(g.selectedRoads??=[]).push({owner:o,end:endOpponent(g,o)});break;
   case 'fullsupport1':case 'fullsupport2':case 'lastsupply1':takeTop(g,o,e,u);break;
   case 'leafcourier1':{
    const top=viewed(g,e);
    if(top.some(x=>x.id===data.value))for(const x of top)if(x.id!==data.value)moveDeck(g,x,false);
    break;
   }
   case 'fullsortie1':
    for(const x of selectByIds(viewed(g,e),picks))deploy(g,x,3);
    break;
   case 'leaveposition1':{
    const i=board(g,o).indexOf(target);
    if(i>=0&&g.isDeployedMonster(target)&&g.bounce(target)){
     const foe=board(g,1-o)[i];
     if(g.isDeployedMonster(foe))g.bounce(foe);
    }
    break;
   }
   case 'namescribe1':case 'slopesurveyor1':case 'unansweredseat1':case 'misnamedwitness1':search(target);break;
   case 'emptyinvitation1':for(const x of selectByIds(player.deck,picks))g.sendGrave(x);break;
   case 'reverseseating1':
    for(const x of selectByIds(ownedExiles(g,o),picks))deploy(g,x,g.c.cards[x.key].deploy*g.c.deployScale);
    break;
   case 'finalverse1':{
    const targets=selectByIds(ready(g,o),picks);
    for(const x of targets)g.sendGrave(x);
    if(targets.length)g.damage(enemy,Math.min(12,3*(g.selectedGraves?.[o]?.length||0)));
    break;
   }
   case 'lingeringchant1':stickyDamage(g,u,enemy,4);break;
   case 'lingeringchant2':if(ownedExiles(g,o).includes(target))moveDeck(g,target,true);break;
   case 'thresholdkeeper1':{
    const cost=player.grave.find(x=>x.id===data.costId&&x.kind==='spell'&&ember(g,x));
    if(cost&&ready(g,o).includes(u)&&ready(g,o).includes(target)&&target!==u&&ember(g,target)){
     g.banish(cost);
     for(const keeper of ready(g,o).filter(x=>x.selectedWard===target.id))delete keeper.selectedWard;
     u.selectedWard=target.id;
    }
    break;
   }
   case 'lastchair1':
    if(g.selectedSlotOpen(o,data.slot)){
     g.selectedSeals??=[{},{}];g.selectedSeals[o][data.slot]=g.turn;
     if(enemyBounce(g,o).includes(target))g.bounce(target);
    }
    break;
   case 'keepbreath1':{
    const host=ready(g,o).find(x=>x.id===data.hostId);
    if(!host||!g.bounce(host))break;
    g.selectedNoBurn??=[0,0];g.selectedNoBurn[o]=g.turn;
    for(const x of selectByIds(ownedExiles(g,o),picks))moveDeck(g,x,false);
    if(picks.length)shuffle(g)(player.deck);
    g.draw(o);g.draw(o);
    break;
   }
   case 'avalanche1':
    for(const x of [...ready(g,o),...ready(g,1-o)])g.bounce(x,false,true);
    break;
   case 'slopesurveyor2':
    if(target?.owner===o&&target.key==='avalanche'&&target.state==='deploying'&&board(g,o).includes(target))target.readyAt=Math.max(g.now,target.readyAt-5);
    break;
   case 'rallyhorn1':
    if(slotRoom(g,u)>=3)for(const x of selectByIds(player.deck,picks))deploy(g,x,Math.max(1,g.c.cards[x.key].deploy*g.c.deployScale-4));
    break;
   case 'casualtyroll1':if(player.hand.includes(target))target.selectedRescue=lastsThroughNext(g,o);break;
   case 'fate1':
    if(readySpell(g,u)&&player.deck.includes(target)){
     u.selectedFate=target.id;
     g.log(sourceName+' · '+g.c.cards[target.key].short+tr('（公开）',' (revealed)'));
    }
    break;
   case 'deckindex1':{
    if(player.hand.includes(target)){
     g.detach(target);target.state='deck';player.deck.push(target);
     shuffle(g)(player.deck);
     const preceding=player.deck.slice(0,player.deck.indexOf(target));
     g.detach(target);target.state='hand';player.hand.push(target);
     for(const x of preceding)g.sendGrave(x);
    }
    break;
   }
   case 'borrowedshape1':
    if(board(g,o).includes(target)&&target?.kind==='unit'&&target.state==='deploying'&&readySpell(g,u)){
     for(const form of g.field().filter(x=>x.selectedForm===target.id))delete form.selectedForm;
     target.readyAt=g.now+1;
     u.selectedForm=target.id;
    }
    break;
  }
 }
 const readySpell=(g,u)=>u?.kind==='spell'&&u.state==='ready'&&board(g,u.owner).includes(u);
 wrap('resolveEffect',function(base,[e]){
  const previous=this.selectedEffectSource;
  this.selectedEffectSource={owner:e.owner,key:e.key};
  try{
   if(!specs[e.key])return base.call(this,e);
   const u=locate(this,e.sourceId);
   if(u)effect(this,e,u);
   if(u?.state==='resolving')this.sendGrave(u);
  }finally{this.selectedEffectSource=previous;}
 });
 const ward=(g,target,n)=>n>0&&g.isDeployedMonster(target)&&ready(g,target.owner).find(u=>u.selectedWard===target.id);
 wrap('damage',function(base,[target,n]){
  const source=this.selectedEffectSource;
  if(source&&target===this.p[1-source.owner]&&this.selectedNoBurn?.[source.owner]===this.turn&&ember(this,source))return;
  return base.call(this,(this.selectedRedirecting?null:ward(this,target,n))||target,n);
 });
 wrap('battleDamage',function(base,[target,n,attacker]){
  const keeper=ward(this,target,n);
  if(!keeper)return base.call(this,target,n,attacker);
  this.selectedRedirecting=true;
  try{return base.call(this,keeper,n,attacker);}
  finally{delete this.selectedRedirecting;}
 });
 function clearWard(g,u){
  delete u.selectedWard;
  for(const keeper of board(g,u.owner))if(keeper?.selectedWard===u.id)delete keeper.selectedWard;
 }
 wrap('sendGrave',function(base,[u]){
  if(!u)return base.call(this,u);
  const from=this.locate(u.id)?.zone;
  const already=this.p[u.owner].grave.includes(u);
  const res=base.call(this,u);
  if(already||!this.p[u.owner].grave.includes(u)||u.kind!=='unit'||!ember(this,u))return res;
  this.selectedGraves??=[[],[]];
  const names=this.selectedGraves[u.owner];
  if(!names.includes(u.key)){
   names.push(u.key);
   if(names.length<=3){
    const chant=board(this,u.owner).find(x=>x?.key==='lingeringchant'&&readySpell(this,x));
    if(chant)this.activate(chant,'lingeringchant1');
   }
  }
  if(from==='deck'&&['unansweredseat','misnamedwitness'].includes(u.key))offer(this,u,1);
  return res;
 });
 wrap('bounce',function(base,[u,...args]){
  const injured=this.isDeployedMonster(u)&&u.hp<u.maxHp;
  const res=base.call(this,u,...args);
  if(!res)return res;
  delete u.selectedAttacked;
  if(u.key==='slopesurveyor')offer(this,u,2);
  if(injured&&garrison(this,u)){
   const roll=board(this,u.owner).find(x=>x?.key==='casualtyroll'&&readySpell(this,x));
   this.selectedFirstCasualty??=[0,0];
   if(roll&&this.selectedFirstCasualty[u.owner]!==this.turn){
    this.selectedFirstCasualty[u.owner]=this.turn;
    offer(this,roll,1,{victim:u.id});
   }
  }
  return res;
 });
 wrap('detach',function(base,[u]){
  if(!u)return base.call(this,u);
  const targetId=u.selectedForm, onBoard=board(this,u.owner).includes(u);
  const res=base.call(this,u);
  if(onBoard){
   for(const form of this.field().filter(x=>x.selectedForm===u.id))delete form.selectedForm;
   delete u.selectedAttacked;delete u.selectedFate;clearWard(this,u);
   delete u.selectedSupportUsed;delete u.selectedChantDealt;delete u.selectedForm;
   const target=this.sourceOnField(targetId);
   if(targetId&&this.isDeployedMonster(target))this.bounce(target,false,true);
  }
  return res;
 });
 wrap('redeploy',function(base,[u,...args]){
  const res=base.call(this,u,...args);
  if(res){delete u.selectedAttacked;clearWard(this,u);for(const shape of this.field().filter(x=>x.selectedForm===u.id))delete shape.selectedForm;}
  return res;
 });
 wrap('afterPrimaryAttack',function(base,[attacker,...args]){
  const res=base.call(this,attacker,...args);
  attacker.selectedAttacked=true;
  return res;
 });
 wrap('attack',function(base,[o,id,target]){
  const winter=this.selectedWinter?.end>this.turn?this.selectedWinter:null;
  const extra=winter?5*(winter.count+1):0;
  this.c.attackWindup+=extra;
  let ok;
  try{ok=base.call(this,o,id,target);}
  finally{this.c.attackWindup-=extra;}
  if(ok){
   if(winter)winter.count++;
   const ev=this.events.find(e=>e.source.id===id);
   if(ev){ev.crossAt=(ev.at+this.now)/2;ev.selectedCrossed=false;}
  }
  return ok;
 });
 p.selectedCrossings=function(){
  return this.events.filter(e=>!e.selectedCrossed&&e.crossAt<=this.now+1e-8)
   .map(e=>({...e,type:'selectedCross',at:e.crossAt,e}));
 };
 p.resolveSelectedCrossing=function(e){
  e.selectedCrossed=true;
  const attacker=this.get(e.source),target=this.get(e.target);
  if(!this.isDeployedMonster(attacker)||!(e.target.id==='hero'?target&&!ready(this,e.target.owner).length:this.isDeployedMonster(target)))return;
  const amount=(this.selectedRoads||[]).filter(r=>r.owner!==attacker.owner&&r.end>=this.turn).length;
  if(amount)this.damage(attacker,amount);
 };
 wrap('endTurn',function(base,args){
  const before=this.turn,res=base.apply(this,args);
  if(this.turn!==before){
   if(this.selectedWinter?.end<=this.turn)delete this.selectedWinter;
   this.selectedGraves=[[],[]];
   this.selectedSeals=[{},{}];
   if(this.selectedRoads)this.selectedRoads=this.selectedRoads.filter(r=>r.end>=this.turn);
  }
  return res;
 });
 wrap('canAbility',function(base,[u,n]){
  if(u?.key==='fullsupport'&&n===2)return u.owner===this.active&&readySpell(this,u)&&cap(this,u.owner)&&!u.selectedSupportUsed&&
   this.p[u.owner].deck.length>0&&this.p[u.owner].hand.length<this.c.handLimit&&!this.choices.some(c=>c.sourceId===u.id&&c.code==='fullsupport2');
  if(u?.key==='thresholdkeeper'&&n===1)return u.owner===this.active&&this.isDeployedMonster(u)&&board(this,u.owner).includes(u)&&legal(this,u,n)&&
   this.p[u.owner].grave.some(x=>x.kind==='spell'&&ember(this,x))&&ready(this,u.owner).some(x=>x.id!==u.id&&ember(this,x))&&
   !this.choices.some(c=>c.sourceId===u.id&&c.code==='thresholdkeeper1');
  return base.call(this,u,n);
 });
 wrap('useAbility',function(base,[o,id,n,...args]){
  const u=this.sourceOnField(id);
  if(!(u?.key==='fullsupport'&&n===2)&&!(u?.key==='thresholdkeeper'&&n===1))return base.call(this,o,id,n,...args);
  return Boolean(u.owner===o&&this.running&&!this.ended&&this.canAbility(u,n)&&begin(this,u,n));
 });
 p.drawSelectedScheduled=function(o){
  const player=this.p[o];
  const spells=board(this,o).filter(x=>readySpell(this,x)&&x.key==='fate'&&x.selectedFate);
  const target=player.deck.find(x=>x.id===spells[0]?.selectedFate);
  spells.forEach(u=>delete u.selectedFate);
  if(!target||player.hand.length>=this.c.handLimit)return this.draw(o);
  this.search(o,target.key,cards.fate.short,target.id);
  this.draw(o);return true;
 };
 wrap('aiPlan',function(base,[o,key]){
  if(!specs[key])return base.call(this,o,key);
  const d=this.c.cards[key], me=this.p[o], foe=ready(this,1-o), own=ready(this,o);
  const gap=this.turnEndsAt-this.now-d.deploy*this.c.deployScale;
  if(gap<0||!slots(this,o).length)return {score:-100};
  if(d.kind==='unit')return {score:7+d.atk*.6+d.hp*.3};
  const good=x=>({score:x?9:-100});
  switch(key){
   case 'gale':return good(foe.length>=2||foe.some(x=>x.hp===1));
   case 'winter':return good(foe.length>own.length);
   case 'warhunt':return good(foe.some(x=>x.selectedAttacked));
   case 'sinkline':return good(foe.filter(x=>x.hp<x.maxHp).length>own.filter(x=>x.hp<x.maxHp).length);
   case 'nailedroad':return good(foe.length>0);
   case 'avalanche':return good(foe.length>own.length+1||foe.some(x=>x.hp+x.atk>=11)&&own.length<=1);
   case 'fullsupport':case 'fate':return good(cap(this,o)&&me.deck.length>0);
   case 'fullsortie':return good(cap(this,o)&&me.deck.length>0&&slots(this,o).length>=2&&gap>=3);
   case 'leaveposition':return good(own.some(x=>this.canBounce(x)&&foe.some(y=>board(this,o).indexOf(x)===board(this,1-o).indexOf(y)&&y.atk+y.hp>x.atk+x.hp)));
   case 'emptyinvitation':return good(me.deck.some(x=>small(this,x,7)&&ember(this,x)));
   case 'reverseseating':return good(slots(this,o).length>=2&&ownedExiles(this,o).some(x=>small(this,x,7)&&ember(this,x)));
   case 'finalverse':return good(!this.selectedBattleUse?.[o]?.includes('finalverse1')&&own.some(x=>ember(this,x))&&(this.selectedGraves?.[o]?.length||0)>=1);
   case 'lingeringchant':return good(me.hand.some(x=>x.key==='emptyinvitation')||own.some(x=>ember(this,x)));
   case 'lastchair':return good(slots(this,o).length>=2&&enemyBounce(this,o).length>0&&new Set(ownedExiles(this,o).filter(x=>ember(this,x)).map(x=>x.key)).size>=3);
   case 'keepbreath':return good(own.some(x=>ember(this,x)&&this.canBounce(x))&&ownedExiles(this,o).filter(x=>ember(this,x)).length>=3);
   case 'rallyhorn':return good(!this.selectedBattleUse?.[o]?.includes('rallyhorn1')&&slots(this,o).length>=4&&gap>=3&&me.deck.some(x=>x.kind==='unit'&&garrison(this,x)));
   case 'casualtyroll':return good(own.some(x=>garrison(this,x)));
   case 'deckindex':return good(me.deck.length>=10&&me.hand.length>=2&&!board(this,o).some(x=>x?.key==='deckindex'));
   case 'borrowedshape':return good(board(this,o).some(x=>x?.kind==='unit'&&x.state==='deploying'&&this.remaining(x)>d.deploy+2));
   default:return {score:5};
  }
 });
 wrap('bot',function(base,[o]){
  if(this.running&&!this.ended){
   for(const u of board(this,o)){
    if(u?.key==='fullsupport'&&this.canAbility(u,2))this.useAbility(o,u.id,2);
    if(u?.key==='thresholdkeeper'&&!u.selectedWard&&this.canAbility(u,1))this.useAbility(o,u.id,1);
   }
   for(let i=0;i<30;i++){
    const c=this.choices.find(x=>x.owner===o&&isOurChoice(x));
    if(!c)break;
    const opts=this.choiceOptions(c);
    if(!opts.length){this.skip(o,c.id);continue;}
    const pick=this.aiPick(opts,x=>{
     if(x.value===done)return c.code==='finalverse1'&&c.data.picks?.length?20:0;
     const u=locate(this,x.value),d=this.c.cards[u?.key];
     if(!d)return 1;
     if(c.code==='finalverse1'||c.code==='keepbreath1'&&!c.data.hostId)return 15-u.atk-u.hp+(u.hp===1?4:0);
     if(c.code==='emptyinvitation1')return ['unansweredseat','misnamedwitness'].includes(u.key)?12:2;
     return d.kind==='unit'?d.atk+d.hp-d.deploy*.25:3;
    });
    if(!pick||!this.choose(o,c.id,pick.x.value)){this.skip(o,c.id);break;}
   }
  }
  return base.call(this,o);
 });
}

