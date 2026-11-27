'use strict';
let tutorial=null,tutorialReturn=null;
const tutorialLocks=['openMatch','openSettings','openJournal','openingDemo','switch','endTurn','pause','apply','matchupStart','matchupAI','pveMatch','aiMatch','editDeck0','editDeck1','swapDecks','exportLog'];
const tutorialSteps=[
 ["Start with Tactical Pause", "Tactical Pause freezes both clocks and the AI, giving you time to plan. Click Tactical Pause above, press Space, or use the button below. Then queue two cards before resuming. This separate lesson preserves your original match.", "Enter Tactical Pause"],
 ["Plan your first deployment", "Time is paused. Drag Flamebound Swordsman into an empty friendly slot, or click the card then the slot. This queues a deployment: the real card has not been played or spent yet. Its 5s badge is its deployment time.", ""],
 ["A preview, not a played card", "The highlighted Swordsman is a planned deployment. The real field is still empty and its 5s countdown has not started. The plan lists your action. Undo Last removes one action; Clear Plan removes them all without spending cards.", "Plan a second card"],
 ["Queue another deployment", "While still paused, place Lifeline Healer in another empty friendly slot. You can plan several cards before time starts.", ""],
 ["Execute the plan", "Two deployments are queued, but neither has actually happened. Select Execute & Resume in the plan panel, press Space, or use the button below. Both cards will enter the field at the same game instant and start their 5s countdowns together.", "Execute & Resume"],
 ["Placement and deployment", "Your plan has executed: both monsters are now on the field and DEPLOYING. Their timers run together: 5 seconds, not 10. You can press Space or Tactical Pause to stop and inspect, then Execute & Resume to continue. The tutorial pauses automatically when both arrive.", ""],
 ['Arrival: deployment complete','Both monsters have arrived and stay on the field. Arrival is a different timing event from placement; some cards trigger effects at one or the other. Monsters cannot attack during the first turn of the match. Later turns also use attack cooldowns.','Test the turn deadline'],
 ['Try a slow deployment','Place Immolating Ritualist in an empty friendly slot. It needs 40 seconds, but this practice turn has only 7 seconds left. The two monsters that already arrived will stay on the field.',''],
 ['Compare deployment with the deadline','Your Ritualist needs 40s, with only 7s left in the turn. The opponent now has a 40s Ritualist too, prepared for this example. Its deployment clock waits during your turn. BOTH unfinished cards will be banished when this turn ends.','Run to turn end'],
 ['The turn is ending','Watch the turn timer. When it reaches zero, unfinished deployments on BOTH sides are banished. This is not destruction and does not send those cards to the graveyard.',''],
 ['Lesson complete','Both Ritualists were banished. Your Swordsman and Healer remain because they finished deploying. Banished cards are separate from the graveyard. In normal PvE, every turn starts with Tactical Pause so you can plan. Try to finish a card in time, speed it up, or extend the turn.','Return to my match']
];

tutorialSteps[10][0]="After the turn ends";
tutorialSteps[10][2]="Practise attacking";
tutorialSteps.push(...[["Break through the defenders", "This exercise skips the enemy turn and moves to your third turn, with practice stats set for both sides. Click your Flamebound Swordsman, then the highlighted enemy monster, or drag the swordsman onto it. Any enemy monster, including one still deploying, blocks direct attacks on the enemy hero. Clicking the hero now will be rejected.", ""], ["Attack windup and retaliation", "Your attack is declared. It hits only when the attack windup ends. In monster combat, both monsters deal their ATK as damage to each other. Here, each deals 1 damage. The enemy has only 1 HP and will be defeated.", ""], ["Attack the undefended hero", "The enemy monster is now in the graveyard. Click your Lifeline Healer, then the enemy hero’s health panel, or drag the medic onto that panel. The swordsman has spent its attack and must cool down; the medic still has an attack available.", ""], ["A direct hit", "Wait for the attack windup to finish. With no enemy monsters on the field, you can attack the enemy hero and reduce their HP. If an enemy monster appears before impact, the direct attack is cancelled.", ""], ["Tutorial complete", "You have practised tactical pause, deployment and arrival, turn-end banishment, and attacking. Select a ready friendly monster with an available attack, then an enemy target. Enemy monsters block direct attacks on the hero. Attacks hit after their windup, and monsters damage each other in combat.", "Return to match"]]);

function startTutorial(){
 if(demo)return;
 if(!tutorialReturn)tutorialReturn={game,planning,side,previewKey,previewId,locks:Object.fromEntries(tutorialLocks.map(id=>[id,$(id).disabled]))};
 planning=null;side=0;selected=null;
 const counts=Object.fromEntries(Object.keys(CARDS).map(k=>[k,['sacrifice','rebirth','demon'].includes(k)?1:0]));
 game=new Game({bot:false,aiVsAi:false,fixedOpening:false,startHand:3,handLimit:10,turnSeconds:12,drawInterval:30,deckCounts:counts,deckTypes:['custom','custom']});
 game.autoRoundPause=false;game.running=false;game.interactiveTriggers=false;game.interactiveOrdering=false;
 tutorial={step:0};previewKey='sacrifice';previewId=null;resetPlanUI();combatFX?.clear();fillSettings(game.c);last=performance.now();render();document.querySelector('.inspector')?.scrollTo?.(0,0);
}
function tutorialIssue(method,args){
 if([11,13].includes(tutorial.step)){
  const key=tutorial.step===11?'sacrifice':'rebirth',u=game.p[0].board.find(u=>u?.key===key);
  if(method!=='attack'||args[0]!==0||args[1]!==u?.id)return false;
  const target=args[2];if(target?.owner!==1||(tutorial.step===11?target.id!==tutorial.defender:target.id!=='hero'))return false;
  game.running=true;const ok=game.attack(...args);if(!ok){game.running=false;return false;}
  tutorial.step++;last=performance.now();return true;
 }

 const expected={1:'sacrifice',3:'rebirth',7:'demon'}[tutorial.step];
 const card=game.p[0].hand.find(u=>u.id===args[1]);
 if(method!=='play'||args[0]!==0||!expected||card?.key!==expected){notice('Follow the highlighted tutorial card. Other actions are disabled during this lesson.');return false;}
 let ok;if(planning){ok=planning.add(method,args);game=planning.preview;handKey='';panelKey='';}else{game.running=true;try{ok=game.play(...args);}finally{game.running=false;}}
 if(ok){tutorial.step++;previewKey=card.key;previewId=card.id;
  if(tutorial.step===8){const enemy=game.p[1].hand.find(u=>u.key==='demon');game.active=1;game.running=true;try{game.play(1,enemy.id,undefined,0);}finally{game.active=0;game.running=false;}}
 }
 return ok;
}
function advanceTutorial(dt){
 if(tutorial&&[12,14].includes(tutorial.step)){
  if(!game.running)return;game.tick(Math.min(Math.max(0,dt),.25));
  if(!game.events.length){game.running=false;tutorial.step++;selected=null;render();}return;
 }

 if(!tutorial||planning||![5,9].includes(tutorial.step)||!game.running)return;
 const goal=tutorial.step===5?5:12;
 game.tick(Math.min(Math.max(0,dt),.25,Math.max(0,goal-game.now)));
 if((tutorial.step===5&&game.p[0].board.filter(u=>u?.state==='ready').length===2)||(tutorial.step===9&&game.turn===2)){
  game.running=false;tutorial.step++;selected=null;render();
 }
}
function tutorialNext(){
 if(!tutorial)return;
 if([0,4,5,9].includes(tutorial.step)){tutorialPause();return;}
 if(tutorial.step===tutorialSteps.length-1){exitTutorial();return;}
 if(tutorial.step===10){
  game.turn=3;game.active=0;game.turnEndsAt=game.now+60;game.running=false;game.autoRoundPause=false;
  game.events=[];game.effects=[];game.choices=[];game.attackLockTurn=0;
  for(const u of game.p[0].board.filter(Boolean)){u.charges=1;u.rechargeAt=Infinity;}
  const swordsman=game.p[0].board.find(u=>u?.key==='sacrifice');swordsman.atk=1;swordsman.hp=2;swordsman.maxHp=2;
  const defender=game.card(1,'shell');Object.assign(defender,{state:'ready',hp:1,maxHp:1,atk:1,charges:0,rechargeAt:Infinity});
  game.p[1].board[0]=defender;tutorial.defender=defender.id;tutorial.step=11;selected=null;render();return;
 }
 if(![0,2,4,6,8].includes(tutorial.step))return;
 tutorial.step++;selected=null;handKey='';
 if([5,9].includes(tutorial.step)){game.running=true;last=performance.now();}
 render();
}
function exitTutorial(){
 if(!tutorialReturn)return;
 const previous=tutorialReturn;tutorial=null;tutorialReturn=null;
 ({game,planning,side,previewKey,previewId}=previous);game.running=false;
 for(const [id,disabled] of Object.entries(previous.locks))$(id).disabled=disabled;
 resetPlanUI();combatFX?.clear();fillSettings(game.c);render();
 notice(planning?'Your original plan is restored. Select Execute & Resume when ready.':'Your original match is restored and paused. Select Start / Resume when ready.');
}
function renderTutorial(){
 const panel=$('tutorialPanel');panel.hidden=!tutorial;document.body.classList.toggle('in-tutorial',!!tutorial);
 document.querySelectorAll('.tutorial-focus').forEach(e=>e.classList.remove('tutorial-focus'));
 if(!tutorial){$('learnToPlay').disabled=!!demo;return;}
 const [title,body,button]=tutorialSteps[tutorial.step];
 $('tutorialProgress').textContent='LEARN TO PLAY · '+(tutorial.step+1)+' / '+tutorialSteps.length;
 $('tutorialTitle').textContent=title;$('tutorialBody').textContent=body;
 const watching=[5,9].includes(tutorial.step);
 $('tutorialNext').textContent=watching?(game.running?'Pause countdown':'Resume countdown'):(button||'Complete the action above');$('tutorialNext').disabled=!button&&!watching;
 $('tutorialResult').textContent=tutorial.step===10?'FIELD: 2 arrived monsters kept · BANISHED: 1 monster per side · GRAVEYARDS: 0 cards':(watching?(game.running?'Time running':'Paused')+' · '+seconds(game.turnEndsAt-game.now)+' left in this turn':'Time frozen for this lesson');
 for(const id of tutorialLocks)$(id).disabled=true;
 $('learnToPlay').disabled=true;
 $('pause').disabled=![0,4,5,9].includes(tutorial.step);$('pause').textContent=planning?'Execute & Resume':'Tactical Pause';
 $('planResume').disabled=!!planning&&![4,5,9].includes(tutorial.step);
 if(tutorial.step===0)$('pause').classList.add('tutorial-focus');if(tutorial.step===4)$('planResume').classList.add('tutorial-focus');
 const expected={1:'sacrifice',3:'rebirth',7:'demon'}[tutorial.step];
 if(expected){document.querySelectorAll('[data-hand][data-key="'+expected+'"]').forEach(e=>e.classList.add('tutorial-focus'));$('board0').classList.add('tutorial-focus');}
 for(const u of game.p[0].board.filter(u=>u?.state==='ready'&&tutorial.step<11)){const status=document.querySelector('[data-unit="'+u.id+'"] .status');if(status)status.textContent='ARRIVED · Deployment complete';}
 if([4,5,8,9].includes(tutorial.step))$('turnInfo').classList.add('tutorial-focus');
 $('state').textContent=watching&&game.running?'Tutorial · Watching the timers':'Tutorial · Time frozen';
}
const renderTutorialBase=renderTutorial;
renderTutorial=function(){
 renderTutorialBase();if(!tutorial||tutorial.step<11)return;
 const en=document.documentElement.lang.startsWith('en'),watching=[12,14].includes(tutorial.step);
 $('state').textContent=watching?(en?'Tutorial · Attack windup':'教程 · 攻击预告'):(en?'Tutorial · Time frozen':'教程 · 时间冻结');
 $('tutorialResult').textContent=tutorial.step===15?(en?'Defender defeated · Direct attack completed':'已击败防守怪物 · 已完成直接攻击'):(watching?(en?'Watch the attack resolve.':'观察攻击命中。'):(en?'Select your monster, then its target.':'先选己方怪物，再选攻击目标。'));
 const key=tutorial.step===11?'sacrifice':tutorial.step===13?'rebirth':null;
 if(key){const u=game.p[0].board.find(u=>u?.key===key);document.querySelector('[data-unit="'+u?.id+'"]')?.classList.add('tutorial-focus');
 if(tutorial.step===11)document.querySelector('[data-unit="'+tutorial.defender+'"]')?.classList.add('tutorial-focus');else $('hero1').classList.add('tutorial-focus');}
};
function initTutorial(){
 $('learnToPlay').onclick=startTutorial;$('tutorialNext').onclick=tutorialNext;
 $('tutorialExit').onclick=exitTutorial;$('tutorialRestart').onclick=startTutorial;
}

function tutorialPause(){
 if(!tutorial)return;
 if(tutorial.step===0){planning=new TacticalPlan(game,side);game=planning.preview;tutorial.step=1;resetPlanUI();render();return;}
 if(![4,5,9].includes(tutorial.step)){notice("Plan both highlighted cards before resuming.");return;}
 if(planning){const result=planning.commit();if(!result.ok){notice(result.error);return;}game=result.game;planning=null;if(tutorial.step===4)tutorial.step=5;}
 else if(game.running){planning=new TacticalPlan(game,side);game=planning.preview;}
 else game.running=true;
 resetPlanUI();last=performance.now();render();
}
function syncTutorialPlan(){
 if(!tutorial||!planning||![1,2,3,4].includes(tutorial.step))return;
 tutorial.step=planning.actions.length===0?1:planning.actions.length===1?2:4;render();
}

