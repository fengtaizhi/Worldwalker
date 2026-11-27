from pathlib import Path
for folder in ['time-pact-realtime','time-pact-turnbased']:
 p=Path('work')/folder
 f=p/'dist/engine.js';s=f.read_text(encoding='utf-8').replace('bot:true,fixedOpening:true','bot:true,aiVsAi:false,fixedOpening:true').replace("['retaliation','bot','fixedOpening']","['retaliation','bot','aiVsAi','fixedOpening']").replace('c.startHand=Math.min','if(c.aiVsAi)c.bot=true;c.startHand=Math.min')
 old="if(!this.ended&&this.c.bot&&this.now>=this.p[1].nextBot){this.p[1].nextBot=this.now+this.c.botInterval;this.bot(1);}"
 new="for(const o of [this.active,1-this.active])if(!this.ended&&(o===0?this.c.aiVsAi:this.c.bot)&&this.now+1e-8>=this.p[o].nextBot){this.p[o].nextBot=this.now+this.c.botInterval;this.bot(o);}"
 assert old in s;s=s.replace(old,new);f.write_text(s,encoding='utf-8')
 f=p/'dist/index.html';s=f.read_text(encoding='utf-8').replace('<button id="help">','<button id="aiMatch">双 AI 新局</button><button id="help">');f.write_text(s,encoding='utf-8')
 f=p/'dist/app.js';s=f.read_text(encoding='utf-8').replace("['bot','启用对手电脑'],","['bot','启用对手电脑'],['aiVsAi','双 AI 观战（双方自动）'],")
 s=s.replace("function render(){", "function render(){if(game.c.aiVsAi)selected=null;")
 s=s.replace("$('switch').textContent='操控：'", "$('switch').textContent=(game.c.aiVsAi?'查看：':'操控：')")
 s=s.replace("$('pause').disabled=game.ended;", "$('pause').disabled=game.ended;$('aiMatch').textContent=game.c.aiVsAi?'重开双 AI 对战':'双 AI 新局';if(game.c.aiVsAi&&!game.ended)$('state').textContent=game.running?'● 双 AI 观战中':'Ⅱ 双 AI 已暂停';")
 s=s.replace("function select(el){", "function select(el){if(game.c.aiVsAi){const u=el.dataset.hand?game.p[side].hand.find(x=>x.id===+el.dataset.hand):game.get({owner:+el.dataset.owner,id:+el.dataset.unit});if(u){previewKey=u.key;previewId=u.id;if(u.owner===side)inspected=u.id;}notice('双 AI 观战中，可查看卡牌、暂停或导出记录。');return true;}")
 s=s.replace("function action(el){", "function action(el){if(game.c.aiVsAi)return false;")
 s=s.replace("if(e.button!==0)return;", "if(e.button!==0||game.c.aiVsAi)return;")
 s=s.replace("$('effectControls').onclick=e=>{", "$('effectControls').onclick=e=>{if(game.c.aiVsAi&&!e.target.closest('[data-inspect]'))return;")
 s=s.replace("$('choices').onclick=e=>{", "$('choices').onclick=e=>{if(game.c.aiVsAi)return;")
 s=s.replace("${!game.running||game.ended?'disabled':''}","${!game.running||game.ended||game.c.aiVsAi?'disabled':''}").replace("${!game.running?'disabled':''}","${!game.running||game.c.aiVsAi?'disabled':''}")
 s=s.replace('<button data-skip="${c.id}">','<button data-skip="${c.id}" ${game.c.aiVsAi?\'disabled\':\'\'}>')
 s=s.replace("[side,inspected,game.running,game.ended,", "[side,inspected,game.running,game.ended,game.c.aiVsAi,")
 s=s.replace("notice(game.c.bot&&side===1?", "notice(game.c.aiVsAi?'已切换观察方，双方继续由 AI 操作。':game.c.bot&&side===1?")
 if folder=='time-pact-turnbased':
  s=s.replace("$('endTurn').disabled=!game.running", "$('endTurn').disabled=game.c.aiVsAi||!game.running")
  s=s.replace("$('endTurn').onclick=()=>{", "$('endTurn').onclick=()=>{if(game.c.aiVsAi)return;")
 insert="""
$('aiMatch').onclick=()=>{drag?.ghost?.remove();drag=null;pressing=false;$('aim').style.display='none';game=new Game({...game.c,aiVsAi:true,bot:true});selected=null;inspected=null;panelKey='';handKey='';zoneKey='';game.running=true;last=performance.now();fillSettings(game.c);try{localStorage.setItem('STORE_KEY',JSON.stringify(game.c))}catch{}notice('已开始双 AI 新局。双方使用相同的简单决策规则，可暂停或导出记录。');render();};
""".replace('STORE_KEY','timepact-original-config' if folder=='time-pact-realtime' else 'timepact-turnbased-config')
 s=s.replace("fillSettings(game.c);render();function frame",insert+"\nfillSettings(game.c);render();function frame")
 f.write_text(s,encoding='utf-8')
 f=p/'README.md';s=f.read_text(encoding='utf-8')+'''
## 双 AI 观战

顶部「双 AI 新局」使用当前对局配置立即重开并开始双方自动对战；此操作会替换当前对局，需要保留记录时先导出。也可在规则设置勾选「双 AI 观战」，应用后再开始。

双 AI 模式锁定人工出牌、攻击和效果选择，切换按钮仅用于观察双方手牌/效果。可以暂停、查看日志和导出结果。AI 决策间隔沿用可调参数；同一决策时刻由当前回合玩家先行动。交替回合版由倒计时自动结束回合，非当前玩家只处理允许的触发/响应。

双方使用同一套简单随机合法动作策略，适合检查流程，不代表最优连段或平衡性结论。若要恢复人机模式，取消双 AI，保留对手电脑，再应用并重开；两项都取消则为双边手动测试。
''';f.write_text(s,encoding='utf-8')
