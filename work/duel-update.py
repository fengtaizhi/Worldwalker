from pathlib import Path
p=Path('work/time-pact-realtime/dist')
f=p/'engine.js';s=f.read_text(encoding='utf-8')
s=s.replace("['blockers','retaliation','bot','fixedOpening']", "['retaliation','bot','fixedOpening']")
s=s.replace("u=>u?.kind==='unit'&&u.state==='ready'", "u=>u?.kind==='unit'")
s=s.replace("!this.c.blockers||!units.length", "!units.length")
s=s.replace("if(a&&b){this.damage(b,a.atk);if(this.c.retaliation&&b.kind==='unit')", "if(a&&b){if(n.target.id==='hero'&&this.p[n.target.owner].board.some(u=>u?.kind==='unit')){this.log('直接攻击取消：对方场上出现怪物，已消耗次数不返还');continue;}this.damage(b,a.atk);if(this.c.retaliation&&b.kind==='unit'&&b.state==='ready')")
f.write_text(s,encoding='utf-8')
f=p/'index.html';s=f.read_text(encoding='utf-8')
aside=s[s.index('<aside>'):s.index('</aside>')+8].replace('<aside>','<div class="settingsContent">').replace('</aside>','</div>')
help=s[s.index('<dialog id="helpDialog">'):s.index('<script src="engine.js">')]
help=help.replace('<ol>', '<p><strong>攻击阻挡：</strong>对方场上只要有怪物（包括部署中），就必须先攻击怪物。预告期间出现怪物，直接攻击会取消；卡牌效果伤害不受阻挡。</p><ol>')
s='''<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>时契 · 决斗实验场</title><link rel="stylesheet" href="style.css"></head><body>
<header><div class="brand"><span class="brandmark">◈</span><div><span class="eyebrow">TIME PACT / DUEL LAB</span><h1>时契 <small>实时卡牌决斗</small></h1></div></div><div class="toolbar"><button id="help">玩法</button><button id="openSettings">规则设置</button><button id="exportLog">导出记录</button><button id="pause" class="primary">开始对局</button></div></header>
<main>
<aside class="inspector"><div class="eyebrow">CARD INSPECTOR</div><div id="cardPreview"></div><section class="effectDesk"><h2>效果操作台</h2><div id="effectControls"></div></section><section class="reactionPanel"><h2>可选触发 <span class="liveDot"></span></h2><div id="choices"></div></section></aside>
<section class="arena">
<div class="matchbar"><span id="state">准备就绪</span><div><b id="clock">03:00</b><span class="sub">对局剩余</span></div><button id="switch">操控：我方 ⇄</button></div>
<div class="turnbar"><strong id="turnInfo"></strong><span id="turnWarning"></span></div>
<div class="duelmat"><div class="side opponent"><div class="sidehead"><button class="hero" data-owner="1" data-id="hero" id="hero1"></button><span id="draw1"></span></div><div class="fieldLabel"><span>OPPONENT FIELD / 对方场地</span><span>怪物与魔法共用部署格</span></div><div class="board" id="board1"></div></div>
<div class="timeline"><div class="lane-title"><span>◈ 攻击预告</span><span>选择怪物 → 选择目标</span></div><div id="telegraphs"></div><div class="lane-title"><span>✦ 效果响应</span><span>倒计时继续</span></div><div id="effectQueue"></div></div>
<div class="side friendly"><div class="fieldLabel"><span>YOUR FIELD / 我方场地</span><span>入场 → 部署 → 登场</span></div><div class="board" id="board0"></div><div class="sidehead"><button class="hero" data-owner="0" data-id="hero" id="hero0"></button><span id="draw0"></span></div></div></div>
<div class="commandbar"><div id="notice" role="status">点击开始对局，选择手牌并放入场地。</div><button id="cancelSelection">取消选择 · Esc</button></div>
<div class="handhead"><b id="handTitle">我方手牌</b><span>悬停看详情 · 点击选择 / 拖动部署 · 右键取消</span></div><div class="hand" id="hand"></div>
<div class="records"><section id="zones"></section><details class="exile"><summary id="exileSummary">除外区</summary><div id="exileList"></div></details><details class="log"><summary>战斗日志 <span id="stats"></span></summary><div id="log"></div></details></div>
</section></main>
<dialog id="settingsDialog"><div class="dialogHeader"><h2>规则实验台</h2><button id="closeSettings">返回决斗</button></div>'''+aside+'''</dialog>'''+help+'''
<script src="engine.js"></script><script src="app.js"></script></body></html>'''
f.write_text(s,encoding='utf-8')
f=p/'app.js';s=f.read_text(encoding='utf-8')
s=s.replace("[['blockers','敌方单位阻挡英雄攻击'],", "[")
s=s.replace("let pressing=false,", "let previewKey='imp',previewId=null,pressing=false,")
s=s.replace("${p.name}英雄 <strong>♥ ${Math.max(0,p.hp)} / ${p.maxHp}</strong><small>${effects(p)}</small>", "<span>${p.name}角色 · LP</span><strong>${Math.max(0,p.hp)}</strong><small>${p.board.some(u=>u?.kind==='unit')?'🛡 怪物阻挡中':'可直接攻击'} / ${p.maxHp}</small>")
s=s.replace("class=\"slot\" data-owner", "class=\"slot ${selected?.type==='card'&&!game.c.cards[selected.key].target&&o===side?'valid':''}\" data-owner")
s=s.replace("＋ 空位 ${i+1}", "<span class=\"slotMark\">◇</span><span>ZONE ${i+1}</span>")
s=s.replace("slot filled ${o?'enemy':''}", "slot filled ${u.kind==='unit'?'monster':'magic'} ${o?'enemy':''}")
s=s.replace("<h3>${d.short}</h3><div class=\"status\">", "<h3>${d.short}</h3><div class=\"fieldSigil\">${d.kind==='unit'?'♜':'✦'}</div><div class=\"status\">")
s=s.replace("<h3>${d.short}</h3><span class=\"time\">", "<h3>${d.short}</h3><div class=\"cardArt art-${h.key}\"><span>${d.kind==='unit'?'♜':'✦'}</span></div><span class=\"time\">")
s=s.replace("renderEffects();}", "renderEffects();renderPreview();}")
s=s.replace("if(el.dataset.hand){selected=", "if(el.dataset.hand){previewKey=el.dataset.key;previewId=+el.dataset.hand;selected=")
s=s.replace("if(u){inspected=u.id;", "if(u){previewKey=u.key;previewId=u.id;inspected=u.id;")
s=s.replace("if(u.state!=='ready'||u.kind!=='unit')", "if(u.state!=='ready'||u.kind!=='unit'||u.charges<1||game.events.some(e=>e.source.id===u.id))")
s=s.replace("if(select(el))render();", "if(select(el))render();else if(el.dataset.unit){const u=game.get({owner:+el.dataset.owner,id:+el.dataset.unit});if(u){previewKey=u.key;previewId=u.id;renderPreview();}}")
s=s.replace("else notice(!game.running?", "else notice(selected.type==='attack'&&target.id==='hero'&&game.p[o]?.board.some(u=>u?.kind==='unit')?'对方场上有怪物，必须先处理怪物（含部署中怪物）。':!game.running?")
s=s.replace("inspected=+b.dataset.inspect;panelKey=''", "inspected=+b.dataset.inspect;const u=game.sourceOnField(inspected);if(u){previewKey=u.key;previewId=u.id;}panelKey=''")
add='''
function renderPreview(){const d=game.c.cards[previewKey]||game.c.cards.imp,u=game.locate(previewId)?.u;const actual=u?.key===previewKey?u:null;$('cardPreview').innerHTML=`<div class="previewFrame ${d.kind==='unit'?'monster':'magic'}"><div class="previewTitle">${d.short}<span>${d.kind==='unit'?'怪':'魔'}</span></div><div class="previewArt art-${previewKey}"><span>${d.kind==='unit'?'♜':'✦'}</span><b>TIME PACT</b></div><div class="previewStats">${d.kind==='unit'?'ATK '+(actual?.atk??d.atk)+' / HP '+(actual?.hp??d.hp):'魔法 / 部署期间可发动'}<span>${seconds(d.deploy*game.c.deployScale)}</span></div></div><h2 class="fullName">${d.name}</h2><p class="fullEffect">${d.text}</p>`;}
function cancelSelection(){selected=null;notice('已取消选择。选择手牌部署，或选择场上怪物攻击。');render();}
$('cancelSelection').onclick=cancelSelection;
document.querySelector('.arena').addEventListener('contextmenu',e=>{e.preventDefault();cancelSelection()});
function inspectPointer(e){const el=e.target.closest('[data-hand],[data-unit]');if(!el||drag?.started)return;const u=el.dataset.hand?game.p[side].hand.find(u=>u.id===+el.dataset.hand):game.get({owner:+el.dataset.owner,id:+el.dataset.unit});if(u){previewKey=u.key;previewId=u.id;renderPreview();}}
document.querySelector('.arena').addEventListener('pointerover',inspectPointer);document.querySelector('.arena').addEventListener('focusin',inspectPointer);
$('openSettings').onclick=()=>{game.running=false;$('settingsDialog').showModal();render()};$('closeSettings').onclick=()=>$('settingsDialog').close();
'''
s=s.replace("document.addEventListener('pointerdown',()=>{pressing=true})",add+"\ndocument.addEventListener('pointerdown',()=>{pressing=true})")
f.write_text(s,encoding='utf-8')
