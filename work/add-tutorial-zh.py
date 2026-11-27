from pathlib import Path
import json,re,base64,shutil,zipfile
d=Path('work/time-pact-simple-turnbased/dist');en=Path('work/time-pact-simple-turnbased-en/dist')
steps=[
['欢迎来到战场','通过亲手使用三张牌，了解入场、部署、登场和回合结束除外。这是独立的练习局，不会覆盖你的对局和卡组。阅读说明时，游戏时间会冻结。','开始学习'],
['放下第一只怪物','将手牌中的「献焰剑士」拖入己方场上的任意空格。也可以先点击卡牌，再点击空格。牌上的5s表示它需要5秒完成部署。',''],
['入场：开始部署','献焰剑士已经入场，但仍在部署中。入场是放到场上的那一刻；登场则要等待部署完成。它现在还不能攻击。教程已冻结倒计时，方便你观察。','再放一张牌'],
['多张牌可以同时部署','将「续脉医者」放入另一个己方空格。这两张牌都需要5秒部署，但倒计时可以同时进行。',''],
['两张牌，同时等待','两只怪物都还需5秒。并行部署意味着同时等待5秒，而不是依次等待10秒。部署时，回合剩余时间也会减少。接下来观察它们的进度条。','开始倒计时'],
['观察部署倒计时','时间开始流动，两张牌的部署倒计时正在同时减少。两只怪物登场后，教程会自动暂停。',''],
['登场：部署完成','两只怪物都已登场，留在场上。入场和登场是不同的时点，有些效果会在其中一个时点触发。整局第一回合，怪物不能攻击；之后的回合还需满足攻击冷却等条件。','试试回合截止时间'],
['部署一张慢速卡牌','将「焚身执仪者」放入己方空格。它需要40秒部署，而这个练习回合只剩7秒。此前已经登场的两只怪物会留在场上。',''],
['部署时间超过了回合剩余时间','你的执仪者需要40秒，但回合只剩7秒。为了演示，对方场上也准备了一只需要40秒的执仪者。对方的部署倒计时在你的回合不会推进，但回合结束时，双方未完成部署的牌都会被除外。','等待回合结束'],
['回合即将结束','观察回合倒计时。归零时，双方所有未完成部署的牌都会被除外。这不属于破坏，也不会让它们进入墓地。',''],
['基础教程完成','双方的执仪者都被除外了；你的剑士和医者已经完成部署，所以仍留在场上。除外区和墓地是不同的区域。正常PvE中，每回合开始会自动进入战术暂停，供你规划。可以及时部署、加速卡牌，或者延长回合来避免部署失败。','返回原对局']
]
s=(en/'tutorial.js').read_text(encoding='utf-8');start=s.index('const tutorialSteps=');end=s.index('\nfunction startTutorial')
s=s[:start]+'const tutorialSteps='+json.dumps(steps,ensure_ascii=False)+';\n'+s[end:]
translations={
'Follow the highlighted tutorial card. Other actions are disabled during this lesson.':'请按引导使用高亮卡牌。教程期间暂不开放其他操作。',
'Your original plan is restored. Select Execute & Resume when ready.':'已恢复原来的预操作计划。准备好后点击「执行计划并继续」。',
'Your original match is restored and paused. Select Start / Resume when ready.':'已恢复原对局并暂停。准备好后点击「开始 / 继续」。',
'LEARN TO PLAY · ':'新手教程 · ',
'Pause countdown':'暂停倒计时','Resume countdown':'继续倒计时','Complete the action above':'请先完成上方操作',
'FIELD: 2 arrived monsters kept · BANISHED: 1 monster per side · GRAVEYARDS: 0 cards':'场上保留：2只已登场怪物 · 除外：双方各1只怪物 · 墓地：0张',
'Time running':'计时中','Paused':'已暂停',' left in this turn':'（本回合剩余）','Time frozen for this lesson':'教学暂停：时间已冻结',
'ARRIVED · Deployment complete':'已登场 · 部署完成','Tutorial · Watching the timers':'教程 · 观察倒计时','Tutorial · Time frozen':'教程 · 时间冻结'
}
for a,b in translations.items():s=s.replace(a,b)
(d/'tutorial.js').write_text(s,encoding='utf-8')
p=d/'index.html';s=p.read_text(encoding='utf-8')
if 'id="learnToPlay"' not in s:
 s=s.replace('<button id="help">','<button id="learnToPlay">新手教程</button><button id="help">',1)
 panel=re.search(r'<section id="tutorialPanel".*?</section>',(en/'index.html').read_text(encoding='utf-8')).group()
 panel=panel.replace('Interactive tutorial','交互式新手教程').replace('Restart lesson','重新学习').replace('Exit tutorial','退出教程')
 s=s.replace('<aside class="inspector">','<aside class="inspector">'+panel,1)
 s=s.replace('<script src="app.js">','<script src="tutorial.js"></script><script src="app.js">',1)
 p.write_text(s,encoding='utf-8')
p=d/'app.js';s=p.read_text(encoding='utf-8')
if 'initTutorial();' not in s:
 s=s.replace('game.autoRoundPause=!demo&&!game.c.aiVsAi;game.interactiveOrdering=true;game.interactiveTriggers=!planning&&!demo;','game.autoRoundPause=!tutorial&&!demo&&!game.c.aiVsAi;game.interactiveOrdering=!tutorial;game.interactiveTriggers=!tutorial&&!planning&&!demo;')
 s=s.replace('renderTriggerWindow();renderDemo();','renderTriggerWindow();renderDemo();renderTutorial();')
 s=s.replace('else game.tick(Math.min((t-last)/1000,.25));','else if(tutorial)advanceTutorial(Math.min((t-last)/1000,.25));else game.tick(Math.min((t-last)/1000,.25));')
 s=s.replace('function issue(method,...args){if(demo)','function issue(method,...args){if(tutorial)return tutorialIssue(method,args);if(demo)')
 s=s.replace('if(demo||planning||game.ended','if(tutorial||demo||planning||game.ended')
 s=s.replace('function toggleTacticalPause(){if(demo)',"function toggleTacticalPause(){if(tutorial){notice('请使用教程面板继续学习。');return;}if(demo)")
 s+='\ninitTutorial();\n';p.write_text(s,encoding='utf-8')
p=d/'style.css';s=p.read_text(encoding='utf-8')
if '#tutorialPanel[hidden]' not in s:
 s+='\n'+(en/'style.css').read_text(encoding='utf-8').split('#tutorialPanel[hidden]',1)[1].join(['#tutorialPanel[hidden]',''])
 p.write_text(s,encoding='utf-8')
# Update only the Chinese simplified turn-based outputs, including its existing aliases.
html=(d/'index.html').read_text(encoding='utf-8')
for tag,file,wrapper in [('<link rel="stylesheet" href="style.css">','style.css','style')]+[(f'<script src="{f}"></script>',f,'script') for f in ['engine.js','combat-fx.js','tutorial.js','app.js']]:
 html=html.replace(tag,f'<{wrapper}>'+(d/file).read_text(encoding='utf-8')+f'</{wrapper}>')
html=html.replace("url('factions.png')","url('data:image/png;base64,"+base64.b64encode((d/'factions.png').read_bytes()).decode()+"')")
for name in ['行走异度-简化响应回合版','时契PvE战术暂停版','时契交替回合版']:
 (Path('outputs')/(name+'.html')).write_text(html,encoding='utf-8')
with zipfile.ZipFile('outputs/行走异度-简化响应回合版源码.zip','w',zipfile.ZIP_DEFLATED) as z:
 for p in d.rglob('*'):
  if p.is_file():z.write(p,p.relative_to(d.parent).as_posix())
 if (d.parent/'README.md').exists():z.write(d.parent/'README.md','README.md')
shutil.copy2('outputs/行走异度-简化响应回合版源码.zip','outputs/时契交替回合版源码.zip')
# Reuse the same interaction regression for the localized tutorial.
original=Path('work/test-english.cjs').read_text(encoding='utf-8')
harness=original[original.index('const elements=new Map();'):original.index("assert(elements.get('hand').innerHTML.includes")]
cases=original[original.index('// Complete the guided lesson'):].replace('Resume countdown','继续倒计时')
test="const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');\nconst root='work/time-pact-simple-turnbased/dist/';\n"+harness+cases
Path('work/test-tutorial-zh.cjs').write_text(test,encoding='utf-8')
print('Packaged Chinese simplified turn-based tutorial and aliases.')
