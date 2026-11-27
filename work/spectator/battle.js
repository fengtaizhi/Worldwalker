window.__spectatorManual = false;
const spectatorTick = Game.prototype.tick;
Game.prototype.tick = function(dt) {
 if (window.__spectatorManual) return spectatorTick.call(this, dt);
};
const spectatorModels = WorldwalkerLearned.installLearnedPolicy(Game);
const fixedModels = WorldwalkerFixedPolicy(Game);
startAdventureBattle = function(spec) {
 planning=null;demo=null;tutorial=null;
 game=WorldwalkerRelics.attach(CampaignEnemies.setup(Game,spec,true),spec.relics);
 const policy=parent.parent.SpectatorCampaign.model();
 if(spec.fixedSpectator){
  if(policy)fixedModels.set(game,policy.weights);
 }else spectatorModels.set(game,policy.weights);
 game.interactiveOrdering=true;game.interactiveTriggers=true;
 game.campaignReported=true;game.running=true;
 side=0;chosenSearch.clear();resetPlanUI();combatFX?.clear();fillSettings(game.c);
 notice('AI 观战中，可使用上方的暂停和倍速控制。');render();
 window.SpectatorBattle={
  token:spec.watchBattleToken,
  step(count){window.__spectatorManual=true;try{for(let i=0;i<count&&!game.ended;i++)game.tick(.05);}finally{window.__spectatorManual=false;}render();return this.state();},
  state(){return {ended:game.ended,time:game.now,turn:game.turn,hp:game.p[0].hp,enemyHp:game.p[1].hp,
   history:game.history.slice(-8),deck:game.p[0].deck.length,hand:game.p[0].hand.length};},
  debug(){return game;}
 };
};
document.addEventListener('click',event=>{
 const b=event.target.closest('button');
 if(b&&['endTurn','planPause','planResume','switch','demoPause'].includes(b.id)){event.preventDefault();event.stopImmediatePropagation();}
},true);
const spectatorStyle=document.createElement('style');
spectatorStyle.textContent='#endTurn,#planPause,#planResume,#relicBattleButton{display:none!important}';
document.head.append(spectatorStyle);
