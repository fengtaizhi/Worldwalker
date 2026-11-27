from pathlib import Path
import re,shutil
p=Path('work/time-pact-turnbased/dist')
archive=Path('work/ui-before-redesign');archive.mkdir(exist_ok=True)
for name in ['index.html','style.css','app.js','engine.js']:
 if not (archive/name).exists():shutil.copy2(p/name,archive/name)
f=p/'engine.js';s=f.read_text(encoding='utf-8')
s=s.replace('bounce(u,lock=false){if(!this.canBounce(u))return false;', 'bounce(u,lock=false,forced=false){if(!u||!this.sourceOnField(u.id)||(!forced&&!this.canBounce(u)))return false;')
s=s.replace('bounce(u,lock=false){const ok=baseControl.bounce.call(this,u,lock);','bounce(u,lock=false,forced=false){const ok=baseControl.bounce.call(this,u,lock,forced);').replace('bounce(u,lock=false){const ok=baseSpell.bounce.call(this,u,lock);','bounce(u,lock=false,forced=false){const ok=baseSpell.bounce.call(this,u,lock,forced);')
s=s.replace("for(const x of targets){if(!this.bounce(x))this.log(this.c.cards[x.key].short+'回手失败：持有者手牌已满');}","let count=0;for(const x of targets)if(this.bounce(x,false,true))count++;this.log('破阵魔剑士①结算：'+count+'张牌回手（强制回手可暂时超过手牌上限）');")
s=s.replace("'imp1','ember','echo','ritual'","'breaker1','imp1','ember','echo','ritual'")
# Remove obsolete acceleration listeners that wrongly treat this new entry effect as haste.
s=s.replace("if(['vanguard2','vanguard3','medic3'].includes(code))id=data.targetId;if(code==='breaker1')id=u.id;",'')
f.write_text(s,encoding='utf-8')
f=p/'index.html';s=f.read_text(encoding='utf-8')
start=s.index('<header>');end=s.index('</header>',start)+9
s=s[:start]+'''<header><div class="brand"><span class="brandmark">◈</span><div><span class="eyebrow">WORLDWALKER</span><h1>行走异度 <small>PvE 战术暂停版</small></h1></div></div><div class="header-caption">以时间，刻写你的下一步。</div><div class="toolbar"><button id="openMatch">对局 / 卡组</button><button id="openJournal">战斗记录</button><button id="help">规则</button><button id="openSettings">调试设置</button><details class="audio-menu"><summary>声音与显示</summary><div><button id="fxSound" aria-pressed="true">音效 开</button><label class="fx-volume">音量<input id="fxVolume" aria-label="音效音量" type="range" min="0" max="100" value="35"></label><button id="fxMotion" aria-pressed="true">动效 标准</button><button id="exportLog">导出记录</button><button id="openingDemo">种子42 · 53伤害演示</button></div></details><button id="pause" class="primary">开始对局</button></div></header>'''+s[end:]
start=s.index('<section class="matchup-panel"');end=s.index('</section>',start)+10
match=s[start:end];s=s[:start]+s[end:]
match=match.replace('<section class="matchup-panel"','<section class="matchup-panel"')
match=match.replace('<p id="matchupStatus"','<div class="match-presets"><button id="pveMatch">准备 PvE 新局</button><button id="aiMatch">双 AI 新局</button></div><p id="matchupStatus"')
s=s.replace('<main>','<dialog id="matchDialog"><div class="dialogHeader"><div><span class="eyebrow">PREPARE YOUR DUEL</span><h2>选择你的战局</h2></div><button id="closeMatch">返回战场</button></div>'+match+'</dialog><main>',1)
start=s.index('<div class="records">');end=s.index('</section></main>',start)
records=s[start:end];s=s[:start]+s[end:]
s=s.replace('</main>','</main><dialog id="journalDialog"><div class="dialogHeader"><h2>战斗记录与卡牌区域</h2><button id="closeJournal">返回战场</button></div>'+records+'</dialog>',1)
s=s.replace('<div class="eyebrow">CARD INSPECTOR</div>','<div class="eyebrow">CARD ARCHIVE / 卡牌详情</div>')
s=s.replace('<div class="matchbar">','<div class="matchbar"><span class="round-emblem">◷</span>')
s=s.replace('<div class="turnbar">','<div class="turnbar"><div class="round-progress"><i id="roundProgress"></i></div>')
s=s.replace('<section class="arena">','<section class="arena"><div class="arena-watermark">异度行录</div>')
s=s.replace('回手仍遵守手牌上限，手满时对应卡留场并记录原因。','魔剑士①强制回手不受手牌上限阻挡，超额手牌暂时保留；普通抽牌仍受上限限制。')
f.write_text(s,encoding='utf-8')
f=p/'app.js';s=f.read_text(encoding='utf-8')
s=s.replace("<div class=\"fieldSigil\">${d.kind==='unit'?'♜':'✦'}</div>","<div class=\"fieldSigil art-${u.key}\"><span>${d.kind==='unit'?'♜':'✦'}</span></div>")
s=s.replace("<span class=\"time\">${seconds(d.deploy*game.c.deployScale)}</span>","<span class=\"time\">${seconds(d.deploy*game.c.deployScale)}</span><span class=\"hand-stats\">${d.kind==='unit'?'⚔ '+d.atk+'　♥ '+d.hp:'✦ 术式'}</span>")
s=s.replace("renderTriggerWindow();renderDemo();}","renderTriggerWindow();renderDemo();$('roundProgress').style.width=Math.max(0,Math.min(100,(game.turnEndsAt-game.now)/game.c.turnSeconds*100))+'%';document.body.classList.toggle('is-planning',!!planning);}")
s=s.replace("fillSettings(game.c);toggleTacticalPause();", "fillSettings(game.c);toggleTacticalPause();")
s=s.replace("if(opening)toggleTacticalPause();else render();", "$('matchDialog').close();if(opening)toggleTacticalPause();else render();")
s+='''
$('openMatch').onclick=()=>{if(!planning)game.running=false;$('matchDialog').showModal();render();};
$('closeMatch').onclick=()=>$('matchDialog').close();
$('openJournal').onclick=()=>{if(!planning)game.running=false;$('journalDialog').showModal();render();};
$('closeJournal').onclick=()=>$('journalDialog').close();
'''
f.write_text(s,encoding='utf-8')
