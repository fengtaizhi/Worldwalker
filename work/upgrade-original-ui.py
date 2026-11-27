from pathlib import Path
p=Path('work/time-pact-realtime/dist')
f=p/'app.js';s=f.read_text(encoding='utf-8')
s=s.replace('timepact-rt-config','timepact-original-config')
s=s.replace("['bot','启用对手电脑']", "['bot','启用对手电脑'],['fixedOpening','固定教学起手（从卡组取出）']")
s=s.replace("function effects(t){return (t.shield>0?' ◇'+t.shield+' '+seconds(t.shieldUntil-game.now):'')+(t.markUntil>game.now?' 🔥'+seconds(t.markUntil-game.now):'')}","function effects(t){return ''}")
s=s.replace("$('stats').textContent=`连段 ${game.metrics.combos.join(' : ')} / 打断 ${game.metrics.interrupts.join(' : ')}`;", "$('stats').textContent=`本回合己方怪物入墓 ${game.graveCount.join(' : ')} / 效果发动 ${game.metrics.effects.join(' : ')}`;renderEffects();")
s=s.replace("${d.name}</h3>", "${d.short}</h3>")
s=s.replace("'⚔ '+d.atk+'　♥ '+u.hp", "'⚔ '+u.atk+'　♥ '+u.hp")
s=s.replace("status=pending?", "status=u.state==='resolving'?'效果结算中':pending?")
s=s.replace("${p.hand.length}/${game.c.handLimit} · 下次补牌", "${p.hand.length}/${game.c.handLimit} · 卡组 ${p.deck.length} · 墓地 ${p.grave.length} · 下回合 +${p.bank}s · 补牌")
s=s.replace("${d.kind==='unit'?'⚔ '+d.atk+'　♥ '+d.hp:d.text}","${d.kind==='unit'?'⚔ '+d.atk+'　♥ '+d.hp+'<br>':''}${d.text}")
s=s.replace("if(d.kind==='unit'&&el.dataset.slot!==undefined&&o===side)", "if(!d.target&&el.dataset.slot!==undefined&&o===side)")
s=s.replace("else if(d.kind==='spell')ok=game.play", "else if(d.target)ok=game.play")
s=s.replace("d.kind==='unit'?'选择己方空格部署「'", "!d.target?'选择己方空格部署「'")
s=s.replace("if(u?.state==='ready'&&u.kind==='unit'){", "if(u){inspected=u.id;if(u.state!=='ready'||u.kind!=='unit'){selected=null;notice('在效果操作台查看并发动这张牌的效果。');return true;}")
s=s.replace("let side=0,selected=null", "let inspected=null,panelKey='',side=0,selected=null")
s=s.replace("game=new Game(c);selected=null;", "game=new Game(c);selected=null;inspected=null;panelKey='';")
s=s.replace("side=1-side;selected=null;", "side=1-side;selected=null;inspected=null;panelKey='';")
# Do not rebuild clickable battlefield buttons between pointerdown and click.
s=s.replace("const el=e.target.closest('[data-hand],[data-unit]');", "const el=e.target.closest('[data-hand],[data-unit]');")
insert='''
const effectNames={imp1:'① 入场获得余烬',imp2:'② 登场送怪入墓',imp3:'③ 除外获得回响',hell1:'① 卡组送怪入墓',hell2:'② 墓地伤害',hell3:'③ 响应：自身+5s',ember:'① 部署−3s',echo:'① 部署+3s',furnace1:'① 支付2s并破坏',furnace2:'② 入墓伤害',amulet1:'① 破坏并续时',amulet2:'② 延长己方回合',ritual:'① 检索双刻印',sacrifice1:'① 献祭加攻',sacrifice2:'② 除外检索魔法',rebirth1:'① 献祭加血',rebirth2:'② 除外检索怪物',demon1:'① 献祭造成伤害',demon2:'② 除外调整回合'};
function renderEffects(){
 $('effectQueue').innerHTML=game.effects.length?game.effects.map(e=>`<div class="telegraph">${game.p[e.owner].name} · ${game.c.cards[e.key].short} / ${effectNames[e.code]} <b>${seconds(e.at-game.now)}</b></div>`).join(''):'<span class="quiet">暂无待结算效果 · 失落狱火③可响应对方的效果发动</span>';
 const field=game.p[side].board.filter(Boolean),choices=game.choices.filter(c=>c.owner===side);if(!field.some(u=>u.id===inspected))inspected=field[0]?.id??null;
 const u=field.find(u=>u.id===inspected),abilities=u?[1,3].filter(n=>game.canAbility(u,n)):[];
 const key=JSON.stringify([side,inspected,game.running,game.ended,field.map(x=>[x.id,x.state]),abilities.map(n=>[n,game.abilityTargets(u,n).map(t=>t.id)]),choices.map(c=>[c.id,game.choiceOptions(c)])]);
 for(const c of choices){const timer=document.querySelector('[data-choice-timer="'+c.id+'"]');if(timer)timer.textContent=seconds(c.until-game.now);}
 if(key!==panelKey){panelKey=key;$('effectControls').innerHTML=`<div class="unitTabs">${field.map(x=>`<button data-inspect="${x.id}" class="${x.id===inspected?'chosen':''}">${game.c.cards[x.key].short}</button>`).join('')}</div>`+(u?`<p class="cardText"><b>${game.c.cards[u.key].name}</b><br>${game.c.cards[u.key].text}</p>`+abilities.map(n=>{const ts=game.abilityTargets(u,n);return `<div class="effectRow">${ts.length?`<select id="abilityTarget${n}" aria-label="效果目标">${ts.map(t=>`<option value="${t.id}">${game.c.cards[t.key].short} #${t.id}</option>`).join('')}</select>`:''}<button data-ability="${n}" data-source="${u.id}" ${!game.running||game.ended?'disabled':''}>${effectNames[u.key+n]}</button></div>`}).join('')+(abilities.length?'':'<span class="quiet">当前没有满足条件的主动效果。</span>'):'<p class="quiet">部署卡牌后，在这里查看效果；点击上方卡名切换。</p>');
 $('choices').innerHTML=choices.length?choices.map(c=>`<div class="choiceRow"><b>${game.c.cards[c.key].short} · ${effectNames[c.code]}</b><span data-choice-timer="${c.id}">${seconds(c.until-game.now)}</span><select id="choiceTarget${c.id}" aria-label="触发效果选择">${game.choiceOptions(c).map(x=>`<option value="${x.value}">${x.label} ${x.value>10?'#'+x.value:''}</option>`).join('')}</select><button data-choice="${c.id}" ${!game.running?'disabled':''}>发动</button><button data-skip="${c.id}">放弃</button></div>`).join(''):'<span class="quiet">没有待选择的登场 / 墓地触发。</span>';}
 $('zones').innerHTML=game.p.map(p=>`<details><summary>${p.name} · 卡组 ${p.deck.length} / 墓地 ${p.grave.length} / 下次回合储存 +${p.bank}s</summary><b>墓地</b><p>${p.grave.map(u=>game.c.cards[u.key].short+' #'+u.id).join('、')||'空'}</p><b>卡组剩余（测试模式公开）</b><p>${Object.keys(CARDS).map(k=>game.c.cards[k].short+' ×'+p.deck.filter(u=>u.key===k).length).join(' / ')}</p></details>`).join('');
}
$('effectControls').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.inspect){inspected=+b.dataset.inspect;panelKey='';render();return;}if(b.dataset.ability){const n=+b.dataset.ability,target=$('abilityTarget'+n);notice(game.useAbility(side,+b.dataset.source,n,target?+target.value:undefined)?'效果已发动；代价立即支付，效果进入响应队列。':'条件已变化，发动失败。');panelKey='';render();}};
$('choices').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.choice){const id=+b.dataset.choice;notice(game.choose(side,id,+$('choiceTarget'+id).value)?'触发效果已发动。':'选择已过期或目标失效。');}if(b.dataset.skip)game.skip(side,+b.dataset.skip);panelKey='';render();};
'''
s=s.replace('fillSettings(game.c);render();function frame',insert+'\nfillSettings(game.c);render();function frame')
s=s.replace('const {Game,SCHEMA,DEFAULT,config}', 'const {Game,CARDS,SCHEMA,DEFAULT,config}')
f.write_text(s,encoding='utf-8')
f=p/'index.html';s=f.read_text(encoding='utf-8').replace('PROTOTYPE 03 / TURN PRIORITY','PROTOTYPE 04 / ORIGINAL DECK')
s=s.replace('<div id="notice"', '<section class="effectDesk"><h2>效果操作台</h2><div id="effectControls"></div><h3>可选触发</h3><div id="choices"></div><h3>效果响应队列</h3><div id="effectQueue"></div></section><section id="zones"></section>\n<div id="notice"')
s=s.replace('补牌：固定牌池等概率、有放回抽取。相同种子便于复测，但操作会改变随机序列。满手牌时跳过本次补牌。所有卡牌共用场地格，部署倒计时相互独立。','卡组默认为十种牌各3张，无放回抽取。卡组抽空不再补牌。固定教学起手也会从卡组扣除；小鬼生成的刻印不从卡组扣除。满手跳过自动补牌，效果获得的溢出牌送墓。')
a=s.index('<dialog id="helpDialog">');b=s.index('<script src="engine.js">',a)
s=s[:a]+'''<dialog id="helpDialog"><h2>原始十卡 · 时契</h2><p>双方实时行动，同时间触发由当前回合玩家优先处理。每回合结束，双方所有尚未部署成功的牌除外，不经过墓地。</p><ol><li>单位和无入场选目标的魔法，拖到己方空格。余烬、回响刻印拖到己方部署中的牌。</li><li>入场＝开始部署；登场＝怪物倒计时结束。魔法倒计时结束后送墓；双相调律先结算检索再送墓。</li><li>在「效果操作台」选卡、选目标、发动主动效果。小鬼登场和怪物送墓时，可选触发显示在下方，超时或回合结束视为放弃。</li><li>效果发动后有可调的响应窗口，期间全场时钟继续。失落狱火③可在敌方效果待结算时发动。普通攻击不属于效果发动。</li><li>同名每回合一次由同方同名牌共享；单卡每回合一次分别计算；各编号效果独立计次。</li><li>失落狱火只统计己方本回合入墓怪物；焚炉引擎只监听己方怪物入墓；延时护符只监听己方怪物除外。</li><li>延时护符在对方回合触发会储存到己方下回合；魔神②改变当前回合，无论归谁。</li></ol><h3>先试这条链</h3><p>部署焚炉引擎 → 部署小鬼获得余烬 → 用焚炉①破坏尚未登场的小鬼 → 小鬼送墓触发焚炉伤害 → 选择小鬼③除外并获得回响 → 用回响延长核心的部署时间。若有延时护符在场，小鬼除外还会延长己方回合。</p><p>响应窗口默认1秒、可选触发选择时间6秒，都是原型操作参数。效果代价立即支付。已发动效果通常不因来源离场而取消；改变来源自身部署时间的效果需要来源仍在部署。更详细的边界规则见随附说明。</p><button id="closeHelp" class="primary">返回对局</button></dialog>
''' +s[b:]
f.write_text(s,encoding='utf-8')
f=p/'style.css';s=f.read_text(encoding='utf-8')+'''
.card{flex-basis:156px;width:156px;min-height:225px}.card p{font-size:11px}.slot h3{white-space:normal}.effectDesk{margin:12px 0;padding:16px;background:#1b2b32;border:1px solid #526653;border-radius:10px}.effectDesk h2{font-size:16px}.effectDesk h3{font-size:12px;color:var(--mint);margin:14px 0 8px}.unitTabs,.effectRow,.choiceRow{display:flex;gap:6px;flex-wrap:wrap;align-items:center}.unitTabs button{font-size:11px;padding:6px}.unitTabs .chosen{border-color:var(--gold);color:var(--gold)}.effectRow{margin:8px 0}.cardText{font-size:12px;color:var(--muted);line-height:1.8}.choiceRow{border:1px solid var(--line);padding:8px;margin:8px 0}.choiceRow b{font-size:12px}.choiceRow span{color:var(--gold)}select{background:#10232d;color:var(--text);border:1px solid #56717b;border-radius:5px;padding:8px;max-width:100%;font:inherit}button:disabled{opacity:.45;cursor:not-allowed}#effectQueue{display:flex;gap:7px;overflow:auto;padding-bottom:6px}#zones{font-size:11px;color:var(--muted);margin:10px 0}#zones p{line-height:1.8}
''';f.write_text(s,encoding='utf-8')
