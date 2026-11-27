from pathlib import Path
import json
for lang,folder in [('en','time-pact-simple-turnbased-en'),('zh','time-pact-simple-turnbased')]:
 d=Path('work')/folder/'dist';p=d/'tutorial.js';s=p.read_text(encoding='utf-8')
 if 'function tutorialPause()' in s:continue
 rows={
 'en':[
 ['Start with Tactical Pause','Tactical Pause freezes both clocks and the AI, giving you time to plan. Click Tactical Pause above, press Space, or use the button below. Then queue two cards before resuming. This separate lesson preserves your original match.','Enter Tactical Pause'],
 ['Plan your first deployment','Time is paused. Drag Flamebound Swordsman into an empty friendly slot, or click the card then the slot. This queues a deployment: the real card has not been played or spent yet. Its 5s badge is its deployment time.',''],
 ['A preview, not a played card','The highlighted Swordsman is a planned deployment. The real field is still empty and its 5s countdown has not started. The plan lists your action. Undo Last removes one action; Clear Plan removes them all without spending cards.','Plan a second card'],
 ['Queue another deployment','While still paused, place Lifeline Healer in another empty friendly slot. You can plan several cards before time starts.',''],
 ['Execute the plan','Two deployments are queued, but neither has actually happened. Select Execute & Resume in the plan panel, press Space, or use the button below. Both cards will enter the field at the same game instant and start their 5s countdowns together.','Execute & Resume'],
 ['Placement and deployment','Your plan has executed: both monsters are now on the field and DEPLOYING. Their timers run together: 5 seconds, not 10. You can press Space or Tactical Pause to stop and inspect, then Execute & Resume to continue. The tutorial pauses automatically when both arrive.','']],
 'zh':[
 ['先学会战术暂停','战术暂停会冻结双方计时和AI，让你有时间规划。点击顶部「战术暂停」、按空格键，或点击下方按钮。接下来先安排两张牌，再恢复时间。这是独立练习，不会覆盖原对局。','进入战术暂停'],
 ['预安排第一张牌','现在处于暂停中。将「献焰剑士」拖入己方空格，也可以先点牌再点空格。这只是把部署加入计划，真实手牌尚未打出，也没有消耗。牌上的5s表示部署需要5秒。',''],
 ['这是预览，还没有真正出牌','高亮的剑士只是预部署。真实场地仍为空，5秒倒计时尚未开始。计划列表记录了你的操作。「撤销上一步」可撤回一项；「清空计划」可全部取消，都不会消耗卡牌。','再安排一张牌'],
 ['继续安排第二张牌','保持暂停，将「续脉医者」放入另一个己方空格。你可以先规划多张牌，确认后再一起开始计时。',''],
 ['执行预操作计划','现在已安排两次部署，但都还没有真正执行。点击计划面板的「执行计划并继续」、按空格键，或点击下方按钮。两张牌会在同一游戏时刻入场，并一起开始各自的5秒部署倒计时。','执行计划并继续'],
 ['入场，然后开始部署','计划已执行，两只怪物已经入场，正在部署中。两个倒计时同时推进，只需等待5秒，而不是10秒。你可以按空格或点「战术暂停」停下观察，再执行计划继续。两只怪物登场后，教程会自动暂停。','']]
 }[lang]
 start=s.index('const tutorialSteps=')+len('const tutorialSteps=');end=s.rfind(';',start,s.index('function startTutorial'))
 # English original uses JS single-quoted rows; replace first six rows linewise.
 raw=s[start:end]
 if lang=='en':
  lines=raw.splitlines();raw='\n'.join([lines[0]]+[' '+json.dumps(r,ensure_ascii=False)+',' for r in rows]+lines[7:])
 else:
  original=json.loads(raw);original[:6]=rows;raw=json.dumps(original,ensure_ascii=False)
 s=s[:start]+raw+s[end:]
 s=s.replace("game.running=true;let ok;try{ok=game.play(...args);}finally{game.running=false;}","let ok;if(planning){ok=planning.add(method,args);game=planning.preview;handKey='';panelKey='';}else{game.running=true;try{ok=game.play(...args);}finally{game.running=false;}}")
 s=s.replace('if(!tutorial||![5,9].includes(tutorial.step)||!game.running)return;','if(!tutorial||planning||![5,9].includes(tutorial.step)||!game.running)return;')
 s=s.replace("if([5,9].includes(tutorial.step)){game.running=!game.running;last=performance.now();render();return;}","if([0,4,5,9].includes(tutorial.step)){tutorialPause();return;}")
 # Lock resume until the required two actions are queued; allow real pause controls when watching.
 marker="$('learnToPlay').disabled=true;"
 pause='Tactical Pause' if lang=='en' else '战术暂停';resume='Execute & Resume' if lang=='en' else '执行计划并继续'
 s=s.replace(marker,marker+f"\n $('pause').disabled=![0,4,5,9].includes(tutorial.step);$('pause').textContent=planning?'{resume}':'{pause}';\n $('planResume').disabled=!!planning&&![4,5,9].includes(tutorial.step);\n if(tutorial.step===0)$('pause').classList.add('tutorial-focus');if(tutorial.step===4)$('planResume').classList.add('tutorial-focus');")
 msg='Plan both highlighted cards before resuming.' if lang=='en' else '请先按引导安排好两张牌，再执行计划。'
 s+='''
function tutorialPause(){
 if(!tutorial)return;
 if(tutorial.step===0){planning=new TacticalPlan(game,side);game=planning.preview;tutorial.step=1;resetPlanUI();render();return;}
 if(![4,5,9].includes(tutorial.step)){notice(MSG);return;}
 if(planning){const result=planning.commit();if(!result.ok){notice(result.error);return;}game=result.game;planning=null;if(tutorial.step===4)tutorial.step=5;}
 else if(game.running){planning=new TacticalPlan(game,side);game=planning.preview;}
 else game.running=true;
 resetPlanUI();last=performance.now();render();
}
function syncTutorialPlan(){
 if(!tutorial||!planning||![1,2,3,4].includes(tutorial.step))return;
 tutorial.step=planning.actions.length===0?1:planning.actions.length===1?2:4;render();
}
'''.replace('MSG',json.dumps(msg,ensure_ascii=False))
 p.write_text(s,encoding='utf-8')
 p=d/'app.js';s=p.read_text(encoding='utf-8')
 old="if(tutorial){notice('Use the tutorial panel to advance the lesson.');return;}" if lang=='en' else "if(tutorial){notice('请使用教程面板继续学习。');return;}"
 s=s.replace(old,'if(tutorial){tutorialPause();return;}')
 s+='\nfor(const id of [\'planUndo\',\'planClear\']){const original=$(id).onclick;$(id).onclick=()=>{original();syncTutorialPlan();};}\n'
 p.write_text(s,encoding='utf-8')
