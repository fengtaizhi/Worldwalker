from pathlib import Path
r=Path(__file__).resolve().parent;p=r/'time-pact-turnbased'
f=p/'dist/app.js';s=f.read_text(encoding='utf-8')
s=s.replace('let planning=null;',"let planning=null,planningError='';")
s=s.replace("function notice(s){$('notice').textContent=", "function notice(s){if(planningError){s=planningError;planningError='';}$('notice').textContent=")
s=s.replace("!game.running?'请先开始 / 继续对局。'", "!game.running&&!planning?'请先开始 / 继续对局。'")
s=s.replace('combatFX?.before(game);game.tick','combatFX?.before(planning?planning.live:game);game.tick').replace('combatFX?.frame(game,t);','combatFX?.frame(planning?planning.live:game,t);')
s=s.replace("const ok=planning.add(method,args);game=planning.preview;", "const ok=planning.add(method,args);if(!ok)planningError=method==='play'?'无法预部署：检查回合归属、格位是否占用、唯一核心限制，以及目标或刻印代价。':'无法预安排：目标、次数或时机不满足条件；暂停不会推进部署和冷却。';game=planning.preview;")
s=s.replace('function resetPlanUI(){selected=null;',"function resetPlanUI(){planningError='';drag?.ghost?.remove();drag=null;pressing=false;$('aim').style.display='none';selected=null;")
f.write_text(s,encoding='utf-8')
f=p/'ui-smoke.cjs';s=f.read_text(encoding='utf-8');s+='''
elements.get('pveMatch').onclick();assert(vm.runInContext('game.c.bot&&!game.c.aiVsAi&&side===0',context));
elements.get('pause').onclick();elements.get('pause').onclick();
assert(vm.runInContext('!!planning&&!game.running',context));
vm.runInContext(`const a=game.p[0].hand.find(x=>x.key==='furnace');selected={type:'card',id:a.id,key:a.key};action({dataset:{owner:'0',slot:'2'}});const b=game.p[0].hand.find(x=>x.key==='sacrifice');selected={type:'card',id:b.id,key:b.key};action({dataset:{owner:'0',slot:'4'}});`,context);
assert(vm.runInContext('planning.actions.length===2&&planning.live.p[0].board.every(x=>!x)',context));
assert(elements.get('board0').innerHTML.includes('预部署'));assert(elements.get('planList').innerHTML.includes('格位 3'));
elements.get('planUndo').onclick();assert(vm.runInContext('planning.actions.length===1',context));
elements.get('planResume').onclick();assert(vm.runInContext('!planning&&game.running&&game.p[0].board[2].key==="furnace"&&game.p[0].board[4]===null',context));
elements.get('pause').onclick();elements.get('planClear').onclick();elements.get('planResume').onclick();assert(vm.runInContext('game.running&&!planning',context));
console.log('PASS PvE start, tactical pause, two slot reservations, undo and commit (DOM smoke only)');
''';f.write_text(s,encoding='utf-8')
f=p/'README.md';s=f.read_text(encoding='utf-8');s+='''

## PvE 战术暂停 2026-10-19

进入网页默认玩家对AI，顶部「PvE 新局」可从观战或手动测试切回。双AI仍保留为测试工具。

1. 开始对局后点击「战术暂停」或按空格键。对局总时长、回合、部署、补牌、响应窗口、冷却和AI全部冻结；暂停不设次数与思考时间限制。
2. 按通常方式拖牌到空格。虚线框与「预部署」表示预留位置，可以连续安排多张牌。刻印可以指定已经预部署的卡牌。左侧效果与攻击也可预安排。
3. 「撤销上一步」逐步回退；「清空计划」取消全部预操作，均不消耗真实卡牌或代价。
4. 点击「执行计划并继续」，操作按队列顺序在同一个游戏时刻执行，之后恢复计时。不同牌仍有各自的部署时长，入场效果仍经过响应窗口，不是立即结算。

预演使用独立状态，不能预支未来生成的牌、未完成部署的怪物效果或尚未冷却的攻击。所有操作仍受回合归属、首回合禁攻、场地格数、唯一核心、同名次数和目标规则约束。对方回合可以暂停思考、安排合法响应，不能借暂停部署我方卡牌。双AI模式只有普通暂停。

恢复前会重新检查整组操作，任一失效则保持暂停，不执行半套计划。导出记录保留真实战局；若仍在计划中，另附 pendingPlan，避免把预演当成已发生事件。修改配置重开、PvE新局或双AI新局会清空旧计划。

旧的无战术暂停网页保存在 outputs/暂停预操作前归档。实时版不受此次修改影响。此轮重点是测试暂停能否降低操作压力；尚未加入关卡、敌人阶段或成长系统。
''';f.write_text(s,encoding='utf-8')
