from pathlib import Path
import json
texts={
'zh':[
['先击破怪物防线','练习跳到你的第三回合，跳过对方行动，并为双方设置练习数值。点击己方「献焰剑士」，再点击敌方高亮怪物，也可以将剑士拖向目标。敌方场上只要有怪物（包括部署中的怪物），就不能直接攻击敌方角色。试着点击敌方角色会被阻止。',''],
['攻击预告与互相伤害','攻击已宣言，等待攻击预告结束后才会命中。怪物战斗时双方都会受到对方攻击力的伤害。本次剑士与敌方怪物各造成1点伤害；敌方怪物只有1点生命，将被击败。',''],
['清空防线后直接攻击','敌方怪物已进入墓地。现在点击己方「续脉医者」，再点击敌方角色的生命值面板，或将医者拖到该面板上。剑士刚刚攻击过，需要等冷却；我们改用仍有攻击次数的医者。',''],
['直接攻击命中','等待攻击预告结束。敌方场上没有怪物时，可以直接攻击角色并扣除其生命。若命中前敌方出现怪物，直接攻击会取消。',''],
['新手教程完成','你已学会战术暂停、部署与登场、回合结束除外，以及攻击。先选可攻击的己方怪物，再选敌方目标；敌方有怪物时必须先处理怪物，不能越过防线直接攻击角色。攻击需等预告结束才命中，怪物战斗双方互相造成伤害。','返回原对局']],
'en':[
['Break through the defenders','This exercise skips the enemy turn and moves to your third turn, with practice stats set for both sides. Click your Flamebound Swordsman, then the highlighted enemy monster, or drag the swordsman onto it. Any enemy monster, including one still deploying, blocks direct attacks on the enemy hero. Clicking the hero now will be rejected.',''],
['Attack windup and retaliation','Your attack is declared. It hits only when the attack windup ends. In monster combat, both monsters deal their ATK as damage to each other. Here, each deals 1 damage. The enemy has only 1 HP and will be defeated.',''],
['Attack the undefended hero','The enemy monster is now in the graveyard. Click your Lifeline Medic, then the enemy hero’s health panel, or drag the medic onto that panel. The swordsman has spent its attack and must cool down; the medic still has an attack available.',''],
['A direct hit','Wait for the attack windup to finish. With no enemy monsters on the field, you can attack the enemy hero and reduce their HP. If an enemy monster appears before impact, the direct attack is cancelled.',''],
['Tutorial complete','You have practised tactical pause, deployment and arrival, turn-end banishment, and attacking. Select a ready friendly monster with an available attack, then an enemy target. Enemy monsters block direct attacks on the hero. Attacks hit after their windup, and monsters damage each other in combat.','Return to match']]
}
for lang,folder in [('zh','time-pact-simple-turnbased'),('en','time-pact-simple-turnbased-en')]:
 p=Path('work')/folder/'dist/tutorial.js';s=p.read_text(encoding='utf-8-sig')
 addition='\ntutorialSteps[10][0]='+json.dumps('回合结束后的结果' if lang=='zh' else 'After the turn ends',ensure_ascii=False)+';\ntutorialSteps[10][2]='+json.dumps('接下来练习攻击' if lang=='zh' else 'Practise attacking',ensure_ascii=False)+';\ntutorialSteps.push(...'+json.dumps(texts[lang],ensure_ascii=False)+');\n'
 s=s.replace('function startTutorial(){',addition+'\nfunction startTutorial(){')
 s=s.replace('function tutorialIssue(method,args){', '''function tutorialIssue(method,args){
 if([11,13].includes(tutorial.step)){
  const key=tutorial.step===11?'sacrifice':'rebirth',u=game.p[0].board.find(u=>u?.key===key);
  if(method!=='attack'||args[0]!==0||args[1]!==u?.id)return false;
  const target=args[2];if(target?.owner!==1||(tutorial.step===11?target.id!==tutorial.defender:target.id!=='hero'))return false;
  game.running=true;const ok=game.attack(...args);if(!ok){game.running=false;return false;}
  tutorial.step++;last=performance.now();return true;
 }
''')
 s=s.replace('function advanceTutorial(dt){','''function advanceTutorial(dt){
 if(tutorial&&[12,14].includes(tutorial.step)){
  if(!game.running)return;game.tick(Math.min(Math.max(0,dt),.25));
  if(!game.events.length){game.running=false;tutorial.step++;selected=null;render();}return;
 }
''')
 s=s.replace('if(tutorial.step===10){exitTutorial();return;}', '''if(tutorial.step===tutorialSteps.length-1){exitTutorial();return;}
 if(tutorial.step===10){
  game.turn=3;game.active=0;game.turnEndsAt=game.now+60;game.running=false;game.autoRoundPause=false;
  game.events=[];game.effects=[];game.choices=[];game.attackLockTurn=0;
  for(const u of game.p[0].board.filter(Boolean)){u.charges=1;u.rechargeAt=Infinity;}
  const swordsman=game.p[0].board.find(u=>u?.key==='sacrifice');swordsman.atk=1;swordsman.hp=2;swordsman.maxHp=2;
  const defender=game.card(1,'shell');Object.assign(defender,{state:'ready',hp:1,maxHp:1,atk:1,charges:0,rechargeAt:Infinity});
  game.p[1].board[0]=defender;tutorial.defender=defender.id;tutorial.step=11;selected=null;render();return;
 }''')
 s=s.replace("for(const u of game.p[0].board.filter(u=>u?.state==='ready'))", "for(const u of game.p[0].board.filter(u=>u?.state==='ready'&&tutorial.step<11))")
 # Additional guidance retains the base tutorial controls and locks.
 s=s.replace("function initTutorial(){", '''const renderTutorialBase=renderTutorial;
renderTutorial=function(){
 renderTutorialBase();if(!tutorial||tutorial.step<11)return;
 const en=document.documentElement.lang.startsWith('en'),watching=[12,14].includes(tutorial.step);
 $('state').textContent=watching?(en?'Tutorial · Attack windup':'教程 · 攻击预告'):(en?'Tutorial · Time frozen':'教程 · 时间冻结');
 $('tutorialResult').textContent=tutorial.step===15?(en?'Defender defeated · Direct attack completed':'已击败防守怪物 · 已完成直接攻击'):(watching?(en?'Watch the attack resolve.':'观察攻击命中。'):(en?'Select your monster, then its target.':'先选己方怪物，再选攻击目标。'));
 const key=tutorial.step===11?'sacrifice':tutorial.step===13?'rebirth':null;
 if(key){const u=game.p[0].board.find(u=>u?.key===key);document.querySelector('[data-unit="'+u?.id+'"]')?.classList.add('tutorial-focus');
 if(tutorial.step===11)document.querySelector('[data-unit="'+tutorial.defender+'"]')?.classList.add('tutorial-focus');else $('hero1').classList.add('tutorial-focus');}
};
function initTutorial(){''')
 p.write_text(s,encoding='utf-8')
p=Path('work/player/battle-ui.js');s=p.read_text(encoding='utf-8-sig').replace('tutorial?.step===10','tutorial?.step===tutorialSteps.length-1').replace('tutorialSteps[10][2]','tutorialSteps[tutorialSteps.length-1][2]');p.write_text(s,encoding='utf-8')
for file in ['test.cjs','test-settings.cjs']:
 p=Path('work/player')/file;s=p.read_text(encoding='utf-8-sig').replace('tutorial.step=10;exitTutorial();','tutorial.step=tutorialSteps.length-1;exitTutorial();');p.write_text(s,encoding='utf-8')
