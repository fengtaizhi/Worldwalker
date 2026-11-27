from pathlib import Path
r=Path(__file__).resolve().parent;p=r/'time-pact-turnbased'
f=p/'dist/app.js';s=f.read_text(encoding='utf-8');old=' else{game.running=true;last=performance.now();}render();}'
new=" else if(game.turn===1&&game.now===0&&!game.openingPlanShown){game.openingPlanShown=true;planning=new TacticalPlan(game,side);game=planning.preview;resetPlanUI();notice(game.active===side?'首回合自动战术暂停：先安排起手，确认计划后开始计时。':'首回合自动战术暂停：本局对手先手，可先查看起手；恢复后由对手行动。');}\n else{game.running=true;last=performance.now();}render();}"
assert old in s;s=s.replace(old,new);f.write_text(s,encoding='utf-8')
f=p/'ui-smoke.cjs';s=f.read_text(encoding='utf-8');s=s.replace("assert(!elements.get('hand').innerHTML.includes('引火'));elements.get('pause').onclick();", "assert(!elements.get('hand').innerHTML.includes('引火'));elements.get('pause').onclick();\nassert(vm.runInContext('!!planning&&!game.running&&game.now===0&&planning.live.openingPlanShown',context));elements.get('planResume').onclick();assert(vm.runInContext('!planning&&game.running&&game.now===0',context));")
s=s.replace("elements.get('pause').onclick();elements.get('pause').onclick();\nassert(vm.runInContext('!!planning&&!game.running',context));", "elements.get('pause').onclick();\nassert(vm.runInContext('!!planning&&!game.running&&game.now===0',context));")
s+='''
vm.runInContext('planning=null;game=new Game({bot:true,startingPlayer:1});side=0;render()',context);
elements.get('pause').onclick();assert(vm.runInContext('!!planning&&game.active===1&&game.now===0',context));
assert(elements.get('notice').textContent.includes('对手先手'));
elements.get('planResume').onclick();assert(vm.runInContext('!planning&&game.running',context));
vm.runInContext('game.running=false',context);elements.get('pause').onclick();assert(vm.runInContext('!planning&&game.running',context));
elements.get('aiMatch').onclick();assert(vm.runInContext('!planning&&game.running&&game.c.aiVsAi',context));
console.log('PASS opening auto-plan, new PvE game reset, enemy first, resume-once and AI spectator exclusion');
''';f.write_text(s,encoding='utf-8')
f=p/'README.md';s=f.read_text(encoding='utf-8');s+='\n\n## 首回合自动战术暂停\n\n点击「开始 / 继续」启动新局时，在游戏时间0秒自动进入战术暂停。可先预部署起手，点击「执行计划并继续」后才开始计时。每局仅自动触发一次，普通暂停后恢复不会再次触发；PvE新局和应用规则重开会重置。对手先手时仍可查看起手，但不能越过回合归属部署。双AI观战不触发此功能。\n';f.write_text(s,encoding='utf-8')
