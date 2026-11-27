from pathlib import Path
r=Path(__file__).resolve().parent;p=r/'time-pact-turnbased/dist'
f=p/'engine.js';s=f.read_text(encoding='utf-8-sig');s=s.replace('const api={Game,CARDS,SCHEMA,DEFAULT,config};',(r/'tactical-plan.txt').read_text(encoding='utf-8')+'\nconst api={Game,TacticalPlan,CARDS,SCHEMA,DEFAULT,config};');f.write_text(s,encoding='utf-8')
f=p/'app.js';s=f.read_text(encoding='utf-8');s=s.replace('const {Game,CARDS,','const {Game,TacticalPlan,CARDS,');s=s.replace('let game;try{game=new Game(saved||{})}',"let game;try{game=new Game({...saved,aiVsAi:false,bot:true})}")
s=s.replace('const chosenSearch=new Map();','let planning=null;\nconst chosenSearch=new Map();')
s=s.replace("function notice(s){$('notice').textContent=s;}","function notice(s){$('notice').textContent=planning&&/已安排|已发动/.test(s)?'已加入预操作，恢复时才会实际执行、支付代价。':s;}")
for method in ['play','attack','useAbility','handAbility','choose','skip']:
 s=s.replace('game.'+method+'(',"issue('"+method+"',")
s=s.replace("$('pause').onclick=()=>{game.running=!game.running;last=performance.now();render()}","$('pause').onclick=toggleTacticalPause")
s=s.replace("$('switch').onclick=()=>{side=1-side;", "$('switch').onclick=()=>{if(planning)return;side=1-side;")
s=s.replace('const c=readSettings();game=new Game(c);','const c=readSettings();planning=null;game=new Game(c);')
s=s.replace('game=new Game({...game.c,aiVsAi:true,bot:true});','planning=null;game=new Game({...game.c,aiVsAi:true,bot:true});')
s=s.replace("$('exportLog').onclick=()=>download('时契-实验记录.json',game.export())", "$('exportLog').onclick=()=>download('时契-实验记录.json',planning?{...planning.live.export(),pendingPlan:planning.actions}:game.export())")
s=s.replace('!game.running||game.ended||game.c.aiVsAi', '(!game.running&&!planning)||game.ended||game.c.aiVsAi')
s=s.replace('!game.running||game.c.aiVsAi', '(!game.running&&!planning)||game.c.aiVsAi')
s=s.replace('renderPreview();updateHighlights();}', 'renderPreview();updateHighlights();renderPlanning();}')
# Make queued cards visible as reservations, rather than presenting them as deployed facts.
s=s.replace("status=u.state==='resolving'?", "status=planning&&planning.actions.some(a=>a.method==='play'&&a.args[1]===u.id)?'预部署 · 恢复后开始':u.state==='resolving'?")
s=s.replace("${selected?.id===u.id?'selected':''} ${refs.some", "${selected?.id===u.id?'selected':''} ${planning&&planning.actions.some(a=>a.method==='play'&&a.args[1]===u.id)?'planned-slot':''} ${refs.some")
s += '''
function issue(method,...args){if(planning){const ok=planning.add(method,args);game=planning.preview;handKey='';panelKey='';return ok;}return game[method](...args);}
function resetPlanUI(){selected=null;inspected=null;handKey='';panelKey='';zoneKey='';last=performance.now();}
function toggleTacticalPause(){if(game.ended)return;if(planning){const result=planning.commit();if(!result.ok){notice(result.error);return;}game=result.game;planning=null;resetPlanUI();notice('已恢复：'+result.count+'项预操作在同一游戏时刻依次执行，部署计时同时开始。');}
 else if(game.c.aiVsAi){game.running=!game.running;}
 else if(game.running){planning=new TacticalPlan(game,side);game=planning.preview;resetPlanUI();notice('战术暂停：拖牌预部署，也可安排攻击或效果。双方计时与AI全部冻结。');}
 else{game.running=true;last=performance.now();}render();}
function renderPlanning(){const active=!!planning;$('planPanel').hidden=!active;$('switch').disabled=active;
 if(active){$('state').textContent='Ⅱ 战术暂停 · 正在预演';$('pause').textContent='执行计划并继续';$('planList').innerHTML=planning.actions.length?planning.actions.map((a,i)=>'<li>'+String(i+1)+'. '+esc(a.label)+(a.method==='play'&&a.args[3]!==undefined?' → 格位 '+(a.args[3]+1):'')+'</li>').join(''):'<li>尚无预操作。拖动手牌到空格；刻印可选中预部署的牌。</li>';}
 else if(!game.ended&&!game.c.aiVsAi)$('pause').textContent=game.running?'战术暂停':'开始 / 继续';
 $('planUndo').disabled=!active||!planning.actions.length;$('planClear').disabled=!active||!planning.actions.length;
}
$('planUndo').onclick=()=>{if(!planning)return;game=planning.undo();resetPlanUI();notice('已撤销最后一项预操作。');render();};
$('planClear').onclick=()=>{if(!planning)return;game=planning.clear();resetPlanUI();notice('计划已清空，仍处于战术暂停。');render();};
$('planResume').onclick=toggleTacticalPause;
$('pveMatch').onclick=()=>{planning=null;game=new Game({...game.c,bot:true,aiVsAi:false});side=0;resetPlanUI();fillSettings(game.c);notice('PvE新局：玩家对AI。开始后可随时战术暂停安排连段。');render();};
document.addEventListener('keydown',e=>{if(e.code==='Space'&&!e.repeat&&!['INPUT','SELECT','TEXTAREA','BUTTON'].includes(e.target?.tagName)&&!document.querySelector('dialog[open]')){e.preventDefault();toggleTacticalPause();}});
'''
f.write_text(s,encoding='utf-8')
f=p/'index.html';s=f.read_text(encoding='utf-8');s=s.replace('交替回合方案','PvE 战术暂停版');s=s.replace('<button id="aiMatch">','<button id="pveMatch">PvE 新局</button><button id="aiMatch">');s=s.replace('<div class="matchbar">','<section id="planPanel" class="plan-panel" hidden><h2>战术暂停</h2><p>这是预演，尚未真正出牌。双方计时和AI已冻结。按顺序安排部署、攻击与效果，恢复后执行；不会等待卡牌登场或效果结算。可无限次暂停。</p><ol id="planList"></ol><div><button id="planUndo">撤销上一步</button><button id="planClear">清空计划</button><button id="planResume" class="primary">执行计划并继续</button></div></section><div class="matchbar">');s=s.replace('<h3>先试这条链</h3>','<h3>战术暂停</h3><p>开始对局后点击战术暂停，或按空格键。拖动手牌到空位可预部署多张牌，刻印可以选中已预部署的牌。左侧效果和攻击也可预安排；不能预支尚未生成的牌或尚未冷却的攻击。恢复后所有操作按队列顺序在同一时刻执行，计时继续。撤销按最后一步退回；清空计划不会实际消耗卡牌。默认玩家对AI，双AI观战仅普通暂停。</p><h3>先试这条链</h3>');f.write_text(s,encoding='utf-8')
with (p/'style.css').open('a',encoding='utf-8') as f:f.write('\n.plan-panel{border:1px solid #d3b67a;background:#252334;padding:14px;margin-bottom:12px;border-radius:9px}.plan-panel[hidden]{display:none}.plan-panel h2{margin:0;color:#f0d39b;font-size:18px}.plan-panel p{color:#c3c9da;font-size:12px}.plan-panel ol{list-style:none;padding:0;max-height:160px;overflow:auto}.plan-panel li{padding:4px 0}.plan-panel button{margin-right:6px}.planned-slot{border:2px dashed #e4c68b!important;background:#302b35!important}.planned-slot .status{color:#ffe0a4}\n')
