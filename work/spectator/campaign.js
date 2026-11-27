const watchPolicy=WorldwalkerLearned;
let watchModel=null,watchPending=null,watchFinished=false,watchChoices=[],watchBattles=[];
let watchFixed=null,watchBattleToken=0;
save=function(){};
const watchBest=(list,score)=>list.reduce((best,item,i)=>score(item)>score(list[best])?i:best,0);
function watchEvent(text){parent.SpectatorHost.message(text);}
function watchClose(){if($('modal').open)$('modal').close();}
function watchReset(seed,model){
 watchModel=model;watchFixed=null;watchPending=null;watchFinished=false;watchChoices=[];watchBattles=[];window.SpectatorCampaign.acc=0;
 run=C.create(seed);draft=null;mapLanding=true;focus=run.frontier[0];
 $('battleFrame').srcdoc='';watchClose();render();watchEvent('从魔网初始牌组开始，种子 '+seed+'。');
 watchPrepare();
}
function watchFixedBattle(seed,selection){
 watchModel=selection.model;watchPending=null;watchFinished=false;watchChoices=[];watchBattles=[];
 window.SpectatorCampaign.acc=0;
 const slot=seed%18,round=Math.floor(seed/18),startingPlayer=slot%2;
 const opponent=['time','beat','spellcontrol'][Math.floor(slot/2)%3];
 const enemyIndex=(round+selection.variant*2+startingPlayer)%6;
 const profile=C.enemies.profiles[opponent][enemyIndex];
 const node={id:'fixed-'+opponent+'-'+enemyIndex,name:profile[0],faction:opponent,type:enemyIndex>=3?'elite':'battle',depth:3};
 const deck=Object.entries(selection.counts).flatMap(([key,count])=>Array(count).fill(key));
 const hp=[36,24,16][(round+Math.floor(slot/2))%3],enemyHp=enemyIndex>=3?34:28;
 watchFixed={id:'fixed-'+selection.faction,seed,deck,enemyDeck:C.enemies.get(node).deck,hp,maxHp:36,enemyHp,
  rules:{...parent.SpectatorHost.rules,startingPlayer},relics:[],fixedSpectator:true};
 run=C.create(seed);run.deck=deck;run.hp=hp;run.phase='battle';mapLanding=false;draft=null;
 window.CampaignBattle.spec={...watchFixed,watchBattleToken:++watchBattleToken};
 const title=selection.name+' · 配比 '+(selection.variant+1)+' 对 '+node.name;
 $('battleName').textContent=title;
 watchClose();$('battleFrame').srcdoc=BATTLE_HTML;render();
 watchEvent(title+'。己方使用'+(selection.model?'训练后 AI':'原 AI')+'，'
  +(startingPlayer===0?'己方先手':'敌方先手')+'，起始生命 '+hp+' / '+enemyHp+'。');
}
function watchPrepare(){
 if(watchPending||watchFinished)return;
 const settings=C.settings(run),m=watchModel.weights;
 const pick=(list,score)=>list[watchBest(list,score)];
 const name=key=>CARD_DATA[key]?.short||key;
 let text,commit;
 if(['won','lost'].includes(run.phase)){
  watchFinished=true;render();parent.SpectatorHost.finished({outcome:run.phase,hp:run.hp,wins:run.battles,choices:watchChoices,battles:watchBattles});return;
 }
 switch(run.phase){
 case 'map':{
  const offered=run.frontier.map(id=>C.node(id,run));
  const selected=pick(offered,n=>watchPolicy.routeValue(n,run,settings,m));
  focus=selected.id;mapLanding=true;render();
  text='选择路线：'+selected.name+'（'+TYPE[selected.type]+'）';
  commit=()=>{C.enter(run,selected.id);};break;
 }
 case 'battle':{
  mapLanding=false;
  const node=C.node(run.current,run),spec=C.battleSpec(run,parent.SpectatorHost.rules);
  window.CampaignBattle.spec={...spec,watchBattleToken:++watchBattleToken};
  $('battleName').textContent=node.name+' · AI 观战';
  $('battleFrame').srcdoc=BATTLE_HTML;
  render();watchEvent('进入战斗：'+node.name+'，己方生命 '+run.hp+'，敌方生命 '+spec.enemyHp+'。');return;
 }
 case 'reward':{
  const packsOffered=run.packs;
  const index=watchBest(packsOffered,p=>watchPolicy.packValue(CARD_DATA,p.cards,run,settings.deckMax,m));
  packs();
  const button=document.querySelector('[data-claim="'+index+'"]');if(button)button.style.outline='4px solid #e9b24a';
  text='选择奖励：'+packsOffered[index].cards.map(name).join('、');
  commit=()=>{C.claim(run,index);watchClose();};break;
 }
 case 'relic':{
  const selected=run.relicOffer.length?pick(run.relicOffer,id=>watchPolicy.relicValue(id,m)):null;
  relicChoices();
  text='选择遗物：'+(selected?WorldwalkerRelics.DATA[selected].name:'放弃');
  commit=()=>{C.claimRelic(run,selected);watchClose();};break;
 }
 case 'camp':{
  const [deck,collection]=watchPolicy.editDeck(CARD_DATA,run,settings,m);
  show('AI 正在调整卡组', '<p>从 '+run.deck.length+' 张调整为 '+deck.length+' 张，收藏 '+collection.length+' 张。</p><div class="edit-list">'+counts(deck).map(([key,count])=>'<div class="edit-row"><b>'+esc(name(key))+' ×'+count+'</b></div>').join('')+'</div>');
  text='调整卡组：保留 '+deck.length+' 张，收藏 '+collection.length+' 张。';
  commit=()=>{C.edit(run,deck,collection);watchClose();};break;
 }
 case 'shop':{
  packs(true);text='评估商店卡包与遗物。';
  commit=()=>{
   const bought=[];
   for(let i=0;i<5;i++){
    const offers=[...C.stock(run).map((item,index)=>({...item,index,kind:'pack',value:watchPolicy.packValue(CARD_DATA,item.cards,run,settings.deckMax,m)/item.price-.9})),
     ...C.relicStock(run).map(item=>({...item,kind:'relic',value:watchPolicy.relicValue(item.id,m)/10-1}))]
     .filter(item=>!item.sold&&item.price<=run.gold);
    if(!offers.length)break;
    const item=pick(offers,item=>item.value);
    if(item.value+(m['shop.value']||0)*.1<=0)break;
    if(item.kind==='relic'){C.buyRelic(run,item.id);bought.push(WorldwalkerRelics.DATA[item.id].name);}
    else{C.buy(run,item.index);bought.push(item.cards.map(name).join('、'));}
   }
   watchEvent(bought.length?'购入：'+bought.join('；'):'本次保留结晶，离开商店。');C.complete(run);watchClose();
  };break;
 }
 case 'rest':text='在回复地点恢复生命。';commit=()=>C.rest(run);break;
 case 'chest':text='开启宝箱，查看卡牌与遗物奖励。';commit=()=>C.chest(run);break;
 default:throw Error('不支持的战役阶段 '+run.phase);
 }
 watchEvent(text);watchChoices.push({phase:run.phase,nodeId:run.current,text});
 watchPending={remaining:2.5,commit};render();
}
window.SpectatorCampaign={
 start:watchReset,
 startFixed:watchFixedBattle,
 cardName:key=>CARD_DATA[key]?.short||key,
 model:()=>watchModel,
 battleAPI(){
  const frame=$('battleFrame').contentWindow.document.querySelector('#gameFrame');
  const api=frame?.contentWindow?.SpectatorBattle;
  return api?.token===watchBattleToken?api:null;
 },
 step(seconds){
  if(watchFinished)return;
  if(run.phase==='battle'){
   const api=this.battleAPI();
   if(!api)return;
   this.acc=(this.acc||0)+seconds;
   const ticks=Math.floor((this.acc+1e-9)/.05);this.acc-=ticks*.05;
   const state=api.step(ticks);parent.SpectatorHost.battle(state);
   if(state.ended){
    const hp=Math.max(0,state.hp),enemyHp=Math.max(0,state.enemyHp),win=hp>0&&(enemyHp===0||hp>enemyHp);
    if(watchFixed){
     watchFinished=true;
     watchBattles.push({nodeId:watchFixed.id,win,hp,enemyHp,seconds:state.time});
     parent.SpectatorHost.finished({fixed:true,hp,enemyHp,win,seconds:state.time});
     return;
    }
    watchBattles.push({nodeId:run.current,win,hp,enemyHp,seconds:state.time});
    watchEvent((win?'战斗胜利':'战斗结束')+'：剩余生命 '+hp+'，耗时 '+state.time.toFixed(1)+' 秒。');
    C.result(run,win,hp);mapLanding=true;$('battleFrame').srcdoc='';this.acc=0;render();watchPrepare();
   }
   return;
  }
  if(watchPending){
   watchPending.remaining-=seconds;
   if(watchPending.remaining<=0){const action=watchPending.commit;watchPending=null;action();render();watchPrepare();}
  }else watchPrepare();
 },
 next(){if(watchPending){watchPending.remaining=0;this.step(0);}else this.step(.05);},
 state(){return {phase:run.phase,seed:run.seed,hp:run.hp,battles:run.battles,deck:[...run.deck],relics:watchFixed?[]:[...run.relics],choices:watchChoices,battleResults:watchBattles,finished:watchFinished};}
};
window.campaignBattleRules=parent.SpectatorHost.rules;
document.addEventListener('click',event=>{if(event.target.closest('button,[data-node]')){event.preventDefault();event.stopImmediatePropagation();}},true);
parent.SpectatorHost.ready(window.SpectatorCampaign);
