from pathlib import Path
import shutil,re,base64
src=Path('work/time-pact-turnbased/dist'); dst=Path('work/time-pact-current-realtime/dist');dst.mkdir(parents=True,exist_ok=True)
for f in src.iterdir():
 if f.is_file():shutil.copy2(f,dst/f.name)
f=dst/'engine.js';s=f.read_text(encoding='utf-8')
s=s.replace('o!==this.active||','').replace('u.owner!==this.active||','')
s=s.replace("if(u.owner!==this.active&&!(u.key==='hell'&&n===3)&&!(u.key==='guard'&&n===1))return false;",'')
s=s.replace('if(u.owner!==this.active)return false;','').replace('if(o!==this.active)return false;','').replace("if(typeof this.requestEndTurn==='function'&&this.active!==o)return;",'')
s=s.replace("if(o===this.active&&u.key===","if(u.key===").replace('if(o===this.active)for','for')
s=s.replace('if(this.turn===1)return [];','').replace('this.turn===1||','')
start=s.index('requestEndTurn(o){');end=s.index('\nstep(){',start);s=s[:start]+'requestEndTurn(o){return false;}'+s[end:]
start=s.index('const other=this.p[1-this.active];',s.index('\nstep(){'));end=s.index('for(const p of this.p)',start);s=s[:start]+s[end:]
s=s.replace('p.owner===this.active&&this.now','this.now').replace("u.owner===this.active&&u.state==='ready'","u.state==='ready'")
s=s.replace("version:'turnbased-pve-chain-4',mode:'alternating-turns'","version:'current-realtime-1',mode:'simultaneous-priority-rounds'")
s=s.replace('己方回合补牌间隔（秒）','双方补牌间隔（秒）').replace('己方回合攻击冷却（秒）','攻击冷却（秒）').replace('首回合玩家（0 我方 / 1 对手）','初始优先方（0 我方 / 1 对手）')
s=s.replace('交替回合 · 仅当前玩家主动行动','即时对战 · 双方同时行动，回合归属仅决定结算优先级')
f.write_text(s,encoding='utf-8')
f=dst/'app.js';s=f.read_text(encoding='utf-8')
s=s.replace('timepact-turnbased-chain-v1-config','timepact-current-realtime-chain-v1-config')
s=s.replace('timepact-turnbased-snowline-v2-config','timepact-current-realtime-snowline-v2-config')
s=s.replace('game.interactiveOrdering=true;game.interactiveTriggers=!planning&&!demo;',"game.interactiveOrdering=$('autoPauseEffects').checked;game.interactiveTriggers=$('autoPauseEffects').checked&&!planning;")
s=s.replace('side!==game.active','false').replace('game.active!==side','false').replace('side===game.active','true')
s=s.replace("(game.active===side?'● 你的行动回合':'◌ 对方行动 · 可处理触发')","'● 双方同时行动'")
s=s.replace("game.turn===1?'首回合禁止攻击':",'').replace("game.turn===1||",'')
s=s.replace("(game.turn===1?' · 首回合禁止攻击':'')","' · 双方可行动'")
s=s.replace("game.p[game.active].name+'行动'","game.p[game.active].name+'结算优先'")
s=s.replace("game.active===side?'首回合自动战术暂停：先安排起手，确认计划后开始计时。':'首回合自动战术暂停：本局对手先手，可先查看起手；恢复后由对手行动。'","'开局战术暂停：双方计时冻结；恢复后双方同时行动。'")
f.write_text(s,encoding='utf-8')
f=dst/'index.html';s=f.read_text(encoding='utf-8').replace('完整连锁 · 回合版','完整连锁 · 即时版').replace('完整连锁回合版','完整连锁即时版')
s=s.replace('<button id="openingDemo">','<button hidden id="openingDemo">')
s=s.replace('<button id="endTurn"','<button hidden id="endTurn"')
s=s.replace('</header>','</header><section class="realtime-info"><details><summary>即时版：双方同时行动 · 点击查看规则差异</summary><p>回合归属仅影响同一时点结算优先级；到时双方未部署完成的牌除外。首回合可攻击，仍需完成部署与首次攻击冷却。保留战术暂停。</p></details><label><input id="autoPauseEffects" type="checkbox" checked> 效果时点自动暂停（默认开启，含自由时点连锁响应）</label><a href="行走异度-完整连锁回合版.html" target="_blank">打开回合版对比</a></section>',1)
a=s.index('<dialog id="helpDialog">');b=s.index('</dialog>',a)+len('</dialog>')
s=s[:a]+'''<dialog id="helpDialog"><h2>即时对战对比版</h2><p>双方任何时候都能部署、攻击和发动合法主动效果。双方抽牌、部署、攻击冷却同时推进；回合归属只决定同一时点的先后，回合结束仍除外双方未完成部署的牌。不能手动提前结束回合。</p><p>双方首回合均可攻击，但需等待部署完成及首次攻击冷却。对方有怪物时不能直击角色。回合结束取消未命中的攻击，已登场怪物保留。</p><p>开局及手动战术暂停均冻结双方与 AI，可拖牌预操作。默认在效果连锁时暂停，回合玩家先选并排序，再由对方响应；关闭「效果时点自动暂停」可测试连续计时。</p><p>卡牌、卡组编辑、音效、伤害反馈沿用最新版。规则存档与回合版分开，保存的卡组库共用。种子42演示属于回合版，此版不提供该入口。</p><button id="closeHelp" class="primary">返回对局</button></dialog>'''+s[b:]
f.write_text(s,encoding='utf-8')
with (dst/'style.css').open('a',encoding='utf-8') as css:css.write('\n.realtime-info{padding:8px 24px;display:flex;gap:20px;align-items:center;flex-wrap:wrap;background:#182234}.realtime-info details p{max-width:700px}\n')
# Standalone release: preserve the older realtime prototype separately.
for tag,name,wrap in [('<link rel="stylesheet" href="style.css">','style.css','style'),('<script src="engine.js"></script>','engine.js','script'),('<script src="combat-fx.js"></script>','combat-fx.js','script'),('<script src="app.js"></script>','app.js','script')]:s=s.replace(tag,'<'+wrap+'>'+(dst/name).read_text(encoding='utf-8')+'</'+wrap+'>')
art=dst/'factions.png'
if art.exists():s=s.replace("url('factions.png')","url('data:image/png;base64,"+base64.b64encode(art.read_bytes()).decode()+"')")
Path('outputs/行走异度-完整连锁即时版.html').write_text(s,encoding='utf-8')
