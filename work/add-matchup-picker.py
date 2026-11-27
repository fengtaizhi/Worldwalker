from pathlib import Path
p=Path('work/time-pact-turnbased/dist/index.html');s=p.read_text(encoding='utf-8')
options='<option value="time">时契 · 烧血</option><option value="beat">驻阵 · Beat</option><option value="control">刻律 · 控制</option><option value="custom">自定义配比</option>'
panel='<section class="matchup-panel" aria-label="选择双方卡组"><label>我方卡组<select id="matchDeck0">'+options+'</select></label><span>VS</span><label>对方卡组<select id="matchDeck1">'+options+'</select></label><button id="swapDecks">交换双方</button><button id="matchupStart" class="primary">按所选卡组开始 PvE</button><button id="matchupAI">按所选卡组双 AI 对战</button><p id="matchupStatus" role="status"></p><small>选择在新局生效；自定义使用已应用的卡牌配比，可在规则设置中修改。</small></section>'
s=s.replace('<main>',panel+'\n<main>',1);p.write_text(s,encoding='utf-8')
p=Path('work/time-pact-turnbased/dist/app.js');s=p.read_text(encoding='utf-8');s=s.replace("function fillSettings(c){", "function fillSettings(c){for(let o=0;o<2;o++)$('matchDeck'+o).value=c.deckTypes?.[o]||'custom';",1)
a=s.index("$('aiMatch').onclick=");b=s.index('\n',a);s=s[:a]+"$('aiMatch').onclick=()=>startChosenMatch(true);"+s[b:]
a=s.index("$('pveMatch').onclick=");b=s.index('\n',a);s=s[:a]+"$('pveMatch').onclick=()=>startChosenMatch(false,false);"+s[b:]
s+='''
function describeMatch(types){const names={time:'时契',beat:'驻阵',control:'刻律',custom:'自定义'};return (names[types[0]]||'自定义')+' 对 '+(names[types[1]]||'自定义');}
function selectedDecks(){return [0,1].map(o=>$('matchDeck'+o).value||'custom');}
function updateMatchDraft(){const types=selectedDecks();for(let o=0;o<2;o++)$('deckType'+o).value=types[o];$('matchupStatus').textContent='新局选择：'+describeMatch(types)+'；当前对局：'+describeMatch(game.c.deckTypes)+ '。点击开始按钮应用。';}
function startChosenMatch(ai,opening=true){const next=new Game({...game.c,deckTypes:selectedDecks(),bot:true,aiVsAi:ai});planning=null;game=next;side=0;chosenSearch.clear();resetPlanUI();combatFX?.clear();fillSettings(game.c);try{localStorage.setItem('timepact-turnbased-config',JSON.stringify(game.c))}catch{}if(opening)toggleTacticalPause();else render();$('matchupStatus').textContent='当前对局：'+describeMatch(game.c.deckTypes)+(ai?' · 双 AI 观战':' · 玩家对 AI');notice(describeMatch(game.c.deckTypes)+(ai?'：双 AI 对战已开始。':opening?'：已进入首回合战术暂停，安排好后恢复。':'：新局已准备好，点击开始对局。'));}
$('matchDeck0').onchange=updateMatchDraft;$('matchDeck1').onchange=updateMatchDraft;
$('swapDecks').onclick=()=>{const a=$('matchDeck0').value;$('matchDeck0').value=$('matchDeck1').value;$('matchDeck1').value=a;updateMatchDraft();};
$('matchupStart').onclick=()=>startChosenMatch(false);$('matchupAI').onclick=()=>startChosenMatch(true);
for(let o=0;o<2;o++)$('deckType'+o).onchange=()=>{$('matchDeck'+o).value=$('deckType'+o).value;updateMatchDraft();};
'''
s=s.replace("function render(){game.interactiveOrdering=true;", "function render(){if(selectedDecks().join(',')===(game.c.deckTypes||[]).join(','))$('matchupStatus').textContent='当前对局：'+describeMatch(game.c.deckTypes)+(game.c.aiVsAi?' · 双 AI 观战':'');game.interactiveOrdering=true;",1)
p.write_text(s,encoding='utf-8')
p=Path('work/time-pact-turnbased/dist/style.css');s=p.read_text(encoding='utf-8')+'\n.matchup-panel{margin:12px 24px;padding:14px 18px;border:1px solid #597490;border-radius:10px;background:#16283d;display:flex;align-items:center;gap:12px;flex-wrap:wrap}.matchup-panel label{display:flex;align-items:center;gap:8px;font-weight:600}.matchup-panel select{min-width:150px;padding:8px;background:#0e1b2b;color:#e7ecf5;border:1px solid #597490;border-radius:5px}.matchup-panel p,.matchup-panel small{flex-basis:100%;margin:0;color:#b9cbdf}.matchup-panel>span{color:#e7c68c;font-weight:bold}@media(max-width:600px){.matchup-panel{margin:10px}.matchup-panel label{width:100%}.matchup-panel select{flex:1}}\n';p.write_text(s,encoding='utf-8')
