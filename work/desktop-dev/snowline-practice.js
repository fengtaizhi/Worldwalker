function startSnowlinePractice(){
 const next=new Game({...config({}),bot:false,aiVsAi:false,fixedOpening:false,turnSeconds:30});
 Object.assign(next,{active:0,turn:2,now:0,turnEndsAt:30,running:true});
 for(const player of next.p){
  player.board.fill(null);
  player.hand=[];player.deck=[];player.grave=[];
 }
 const ally=next.p[0],add=(zone,key)=>{
  const card=next.card(0,key),definition=next.c.cards[key];
  const state=zone==='board'?'ready':zone;
  Object.assign(card,{state,atk:definition.atk,hp:definition.hp,maxHp:definition.hp});
  if(zone==='board')ally.board[ally.board.indexOf(null)]=card;
  else ally[zone].push(card);
 };
 add('board','breaker');
 add('board','vanguard');
 add('grave','relief');
 add('hand','snowlinecourier');
 add('hand','command');
 add('deck','snowlinemandate');
 add('deck','veteran');
 for(let i=0;i<6;i++)add('deck','fracture');
 for(const key of ['vanguard','relayrider','bulwark','medic'])add('deck',key);
 planning=null;demo=null;tutorial=null;game=next;side=0;
 chosenSearch.clear();resetPlanUI();combatFX?.clear();fillSettings(game.c);
 $('snowlinePractice').closest('details')?.removeAttribute('open');
 toggleTacticalPause();
 notice(APP_LANGUAGE==='en'
  ? 'Start by deploying Command and using Breaker to cover Relief Orders.'
  : '起手同时部署前线指挥中心，让破阵魔剑士盖放接阵密令。');
}
$('snowlinePractice').onclick=startSnowlinePractice;
