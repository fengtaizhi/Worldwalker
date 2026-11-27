from pathlib import Path
root=Path(__file__).resolve().parent
note='''

## 十二卡扩展 2026-10-18

- 余烬刻印②：己方回合从手牌送墓，敌方角色受到1点伤害，同名②每回合一次。
- 回响刻印②：己方回合从手牌送墓，己方角色回复2点生命（不超过上限），同名②每回合一次。
- 缄火守卫：6秒，攻击1生命6。登场后可把针对己方另一只怪物的攻击预告改为攻击自身；从场上送墓回复己方角色2点。同名①②各每回合一次。拦截也有响应窗口，必须赶在攻击结算前完成，且守卫仍已登场。
- 归炉召还：4秒，同名每回合仅可部署一次。部署时从手牌送墓1张刻印，选择己方墓地怪物；或送墓2张刻印，选择己方除外怪物（此模式每方每局一次）。倒计时结束后进入效果响应队列，结算时回手，召还送墓。目标离开原区则失败，满手时目标留在原区。代价和次数额度不返还。怪物回手后必须重新完整部署，攻血重置为配置值。
- 左侧「手牌效果与回收」操作新手牌效果。归炉按钮逐个列出怪物，自动取手牌中靠前的1/2张刻印支付，按钮明确显示名称和编号；部署至首个空格。当前未提供手动挑选代价的控件。
- 默认30张：小鬼3、献祭魔3、转生魔2、缄火守卫3、魔神1、狱火3、焚炉2、护符2、双相调律2、归炉召还3、余烬3、回响3。规则实验台可逐种调整0—6张。旧配置若缺少逐卡张数，采用此新配比；其他有效参数保留。
- AI tactical-v2 增加守卫拦截、刻印备用效果、怪物回收的判断。它仍是启发式对手，不代表最优策略。
- 暂未加入核心换牌规则。十卡网页保存在 outputs/十卡版本归档。
- 本轮自动测试覆盖原有59项规则、40项扩展与双AI测试，以及两版DOM交互冒烟检查；DOM检查不等于真实浏览器视觉验证。
'''
for mode in ['realtime','turnbased']:
 p=root/f'time-pact-{mode}/README.md';s=p.read_text(encoding='utf-8');s=s.replace('每种卡默认3张','默认12种卡共30张（具体配比见文末）').replace('默认每种3张','默认12种卡共30张（具体配比见文末）');p.write_text(s+note,encoding='utf-8')
 p=root/f'time-pact-{mode}/dist/index.html';s=p.read_text(encoding='utf-8');s=s.replace('卡牌数值 · 10 张','卡牌数值与配比 · 12 种').replace('原始十卡 · 时契','十二卡扩展 · 时契').replace('卡组默认为十种牌各3张','卡组默认为12种牌共30张，可逐种调整张数').replace('（狱火③）','（狱火③、守卫①）');s=s.replace('<h3>先试这条链</h3>','<p>新增：刻印②在左侧「手牌效果与回收」从手牌送墓发动；归炉召还也在该面板选择回收目标并支付按钮列出的刻印，部署至首个空格。守卫①在效果操作台选择要拦截的攻击预告。</p><h3>先试这条链</h3>');s=s.replace('双相调律先结算检索再送墓','双相调律先结算检索、归炉召还先结算回收再送墓');p.write_text(s,encoding='utf-8')
 p=root/f'time-pact-{mode}/dist/engine.js';s=p.read_text(encoding='utf-8');s=s.replace("version:'original-cards-3'","version:'twelve-cards-4'").replace("version:'turnbased-original-cards-1'","version:'turnbased-twelve-cards-2'");p.write_text(s,encoding='utf-8')
 p=root/f'time-pact-{mode}/ui-smoke.cjs';s=p.read_text(encoding='utf-8');s+='''
vm.runInContext(`game=new Game({bot:false,handLimit:20});game.running=true;side=0;game.draw(0,'ember');render();`,context);
assert(elements.get('handActions').innerHTML.includes('造成1点伤害'));
const markId=vm.runInContext("game.p[0].hand.find(x=>x.key==='ember').id",context);
elements.get('handActions').onclick({target:{closest:()=>({dataset:{handability:String(markId)}})}});
assert(vm.runInContext("game.effects.some(e=>e.code==='ember2')",context));
vm.runInContext(`game.sendGrave(game.p[0].deck.find(x=>x.key==='guard'));game.draw(0,'recall');game.draw(0,'echo');render();`,context);
assert(elements.get('handActions').innerHTML.includes('缄火守卫'));
const rId=vm.runInContext("game.p[0].hand.find(x=>x.key==='recall').id",context);
const tId=vm.runInContext("game.p[0].grave.find(x=>x.key==='guard').id",context);
elements.get('handActions').onclick({target:{closest:()=>({dataset:{recall:String(rId),zone:'grave',target:String(tId)}})}});
assert(vm.runInContext("game.p[0].board.some(x=>x?.key==='recall')",context));
assert(elements.get('cardSettings').innerHTML.includes('data-count="guard"'));
console.log('PASS new hand ability and recovery buttons, card-count setting (DOM smoke only)');
''';p.write_text(s,encoding='utf-8')
