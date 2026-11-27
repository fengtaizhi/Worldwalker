'use strict';
let tutorial=null,tutorialReturn=null;
const tutorialLocks=['openMatch','openSettings','openJournal','openingDemo','switch','endTurn','pause','apply','matchupStart','matchupAI','pveMatch','aiMatch','editDeck0','editDeck1','swapDecks','exportLog'];
const tutorialSteps=[["先学会战术暂停", "战术暂停会冻结双方计时和AI，让你有时间规划。点击顶部「战术暂停」、按空格键，或点击下方按钮。接下来先安排两张牌，再恢复时间。这是独立练习，不会覆盖原对局。", "进入战术暂停"], ["预安排第一张牌", "现在处于暂停中。将「献焰剑士」拖入己方空格，也可以先点牌再点空格。这只是把部署加入计划，真实手牌尚未打出，也没有消耗。牌上的5s表示部署需要5秒。", ""], ["这是预览，还没有真正出牌", "高亮的剑士只是预部署。真实场地仍为空，5秒倒计时尚未开始。计划列表记录了你的操作。「撤销上一步」可撤回一项；「清空计划」可全部取消，都不会消耗卡牌。", "再安排一张牌"], ["继续安排第二张牌", "保持暂停，将「续脉医者」放入另一个己方空格。你可以先规划多张牌，确认后再一起开始计时。", ""], ["执行预操作计划", "现在已安排两次部署，但都还没有真正执行。点击计划面板的「执行计划并继续」、按空格键，或点击下方按钮。两张牌会在同一游戏时刻入场，并一起开始各自的5秒部署倒计时。", "执行计划并继续"], ["入场，然后开始部署", "计划已执行，两只怪物已经入场，正在部署中。两个倒计时同时推进，只需等待5秒，而不是10秒。你可以按空格或点「战术暂停」停下观察，再执行计划继续。两只怪物登场后，教程会自动暂停。", ""], ["登场：部署完成", "两只怪物都已登场，留在场上。入场和登场是不同的时点，有些效果会在其中一个时点触发。整局第一回合，怪物不能攻击；之后的回合还需满足攻击冷却等条件。", "试试回合截止时间"], ["部署一张慢速卡牌", "将「焚身执仪者」放入己方空格。它需要40秒部署，而这个练习回合只剩7秒。此前已经登场的两只怪物会留在场上。", ""], ["部署时间超过了回合剩余时间", "你的执仪者需要40秒，但回合只剩7秒。为了演示，对方场上也准备了一只需要40秒的执仪者。对方的部署倒计时在你的回合不会推进，但回合结束时，双方未完成部署的牌都会被除外。", "等待回合结束"], ["回合即将结束", "观察回合倒计时。归零时，双方所有未完成部署的牌都会被除外。这不属于破坏，也不会让它们进入墓地。", ""], ["基础教程完成", "双方的执仪者都被除外了；你的剑士和医者已经完成部署，所以仍留在场上。除外区和墓地是不同的区域。正常PvE中，每回合开始会自动进入战术暂停，供你规划。可以及时部署、加速卡牌，或者延长回合来避免部署失败。", "返回原对局"]];


tutorialSteps[10][0]="回合结束后的结果";
tutorialSteps[10][2]="接下来练习攻击";
tutorialSteps.push(...[["先击破怪物防线", "练习跳到你的第三回合，跳过对方行动，并为双方设置练习数值。点击己方「献焰剑士」，再点击敌方高亮怪物，也可以将剑士拖向目标。敌方场上只要有怪物（包括部署中的怪物），就不能直接攻击敌方角色。试着点击敌方角色会被阻止。", ""], ["攻击预告与互相伤害", "攻击已宣言，等待攻击预告结束后才会命中。怪物战斗时双方都会受到对方攻击力的伤害。本次剑士与敌方怪物各造成1点伤害；敌方怪物只有1点生命，将被击败。", ""], ["清空防线后直接攻击", "敌方怪物已进入墓地。现在点击己方「续脉医者」，再点击敌方角色的生命值面板，或将医者拖到该面板上。剑士刚刚攻击过，需要等冷却；我们改用仍有攻击次数的医者。", ""], ["直接攻击命中", "等待攻击预告结束。敌方场上没有怪物时，可以直接攻击角色并扣除其生命。若命中前敌方出现怪物，直接攻击会取消。", ""], ["新手教程完成", "你已学会战术暂停、部署与登场、回合结束除外，以及攻击。先选可攻击的己方怪物，再选敌方目标；敌方有怪物时必须先处理怪物，不能越过防线直接攻击角色。攻击需等预告结束才命中，怪物战斗双方互相造成伤害。", "返回原对局"]]);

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
 if(method!=='play'||args[0]!==0||!expected||card?.key!==expected){notice('请按引导使用高亮卡牌。教程期间暂不开放其他操作。');return false;}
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
 notice(planning?'已恢复原来的预操作计划。准备好后点击「执行计划并继续」。':'已恢复原对局并暂停。准备好后点击「开始 / 继续」。');
}
function renderTutorial(){
 const panel=$('tutorialPanel');panel.hidden=!tutorial;document.body.classList.toggle('in-tutorial',!!tutorial);
 document.querySelectorAll('.tutorial-focus').forEach(e=>e.classList.remove('tutorial-focus'));
 if(!tutorial){$('learnToPlay').disabled=!!demo;return;}
 const [title,body,button]=tutorialSteps[tutorial.step];
 $('tutorialProgress').textContent='新手教程 · '+(tutorial.step+1)+' / '+tutorialSteps.length;
 $('tutorialTitle').textContent=title;$('tutorialBody').textContent=body;
 const watching=[5,9].includes(tutorial.step);
 $('tutorialNext').textContent=watching?(game.running?'暂停倒计时':'继续倒计时'):(button||'请先完成上方操作');$('tutorialNext').disabled=!button&&!watching;
 $('tutorialResult').textContent=tutorial.step===10?'场上保留：2只已登场怪物 · 除外：双方各1只怪物 · 墓地：0张':(watching?(game.running?'计时中':'已暂停')+' · '+seconds(game.turnEndsAt-game.now)+'（本回合剩余）':'教学暂停：时间已冻结');
 for(const id of tutorialLocks)$(id).disabled=true;
 $('learnToPlay').disabled=true;
 $('pause').disabled=![0,4,5,9].includes(tutorial.step);$('pause').textContent=planning?'执行计划并继续':'战术暂停';
 $('planResume').disabled=!!planning&&![4,5,9].includes(tutorial.step);
 if(tutorial.step===0)$('pause').classList.add('tutorial-focus');if(tutorial.step===4)$('planResume').classList.add('tutorial-focus');
 const expected={1:'sacrifice',3:'rebirth',7:'demon'}[tutorial.step];
 if(expected){document.querySelectorAll('[data-hand][data-key="'+expected+'"]').forEach(e=>e.classList.add('tutorial-focus'));$('board0').classList.add('tutorial-focus');}
 for(const u of game.p[0].board.filter(u=>u?.state==='ready'&&tutorial.step<11)){const status=document.querySelector('[data-unit="'+u.id+'"] .status');if(status)status.textContent='已登场 · 部署完成';}
 if([4,5,8,9].includes(tutorial.step))$('turnInfo').classList.add('tutorial-focus');
 $('state').textContent=watching&&game.running?'教程 · 观察倒计时':'教程 · 时间冻结';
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
 if(![4,5,9].includes(tutorial.step)){notice("请先按引导安排好两张牌，再执行计划。");return;}
 if(planning){const result=planning.commit();if(!result.ok){notice(result.error);return;}game=result.game;planning=null;if(tutorial.step===4)tutorial.step=5;}
 else if(game.running){planning=new TacticalPlan(game,side);game=planning.preview;}
 else game.running=true;
 resetPlanUI();last=performance.now();render();
}
function syncTutorialPlan(){
 if(!tutorial||!planning||![1,2,3,4].includes(tutorial.step))return;
 tutorial.step=planning.actions.length===0?1:planning.actions.length===1?2:4;render();
}
