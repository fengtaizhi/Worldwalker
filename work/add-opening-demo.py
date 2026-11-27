from pathlib import Path
import json,re
p=Path('work/time-pact-turnbased/dist')
actions=json.loads(Path('work/opening-demo-actions.json').read_text())
engine=p/'engine.js'
s=engine.read_text(encoding='utf-8')
code='const OPENING_DEMO_ACTIONS='+json.dumps(actions,ensure_ascii=False)+';\n'+r'''
// Recorded engine commands, not scripted HP changes. All actions retain legality checks.
class OpeningDemo {
 constructor(){this.game=new Game({bot:false,aiVsAi:false,startHealth:30,seed:42});this.game.running=true;this.game.interactiveOrdering=true;this.game.interactiveTriggers=false;this.index=0;this.accumulator=0;this.done=false;this.error='';this.label='固定教学起手 · 等待第一步';this.trace=[];}
 settleOrder(){let limit=100;while(this.game.orderRequest&&limit-->0){const r=this.game.orderRequest;this.game.confirmEffectOrder(r.owner,[...r.ids].reverse());}if(limit<=0)throw Error('效果排序未能完成');}
 advance(dt){const g=this.game;if(this.done||!g.running)return;this.accumulator+=dt;
  try{while(this.accumulator>=.05-1e-9&&!this.done&&g.running){this.settleOrder();
   while(this.index<OPENING_DEMO_ACTIONS.length&&OPENING_DEMO_ACTIONS[this.index].time<=g.now+1e-7){
    const a=JSON.parse(JSON.stringify(OPENING_DEMO_ACTIONS[this.index])),args=a.args;
    if(a.method==='choose'){const c=g.choices.find(c=>c.code===a.choiceCode&&c.sourceId===a.sourceId);if(!c)throw Error('触发效果不存在：'+a.choiceCode);args[1]=c.id;}
    if(a.method==='play'){const u=g.p[0].hand.find(u=>u.id===args[1]&&u.key===a.key)||g.p[0].hand.find(u=>u.key===a.key);if(!u)throw Error('手牌不存在：'+a.key);args[1]=u.id;if(a.costKeys){const pool=[...g.p[0].hand];args[2].costIds=a.costKeys.map(k=>{const i=pool.findIndex(u=>u.key===k);if(i<0)throw Error('缺少铭文代价');return pool.splice(i,1)[0].id;});}}
    const source=g.sourceOnField(args[1])||g.p[0].hand.find(u=>u.id===args[1]);const key=a.key||source?.key||a.choiceCode?.replace(/[123]$/,'');
    if(!g[a.method](...args))throw Error('操作被引擎拒绝：'+a.method);
    this.label=g.now.toFixed(2)+'s · '+({play:'部署',choose:'选择触发',useAbility:'发动场上效果',handAbility:'发动手牌效果'}[a.method])+' · '+(g.c.cards[key]?.short||a.choiceCode);
    this.lastKey=key;this.trace.push({time:g.now,method:a.method,args,label:this.label});this.index++;this.settleOrder();
   }
   g.tick(.05);this.accumulator-=.05;this.settleOrder();
   if(g.ended||g.turn!==1){this.done=true;g.running=false;}
  }}catch(e){this.error='第 '+(this.index+1)+' 步：'+e.message;g.running=false;this.done=true;}
 }
 get damage(){return 30-this.game.p[1].hp;}
 get total(){return OPENING_DEMO_ACTIONS.length;}
 get nextTime(){return OPENING_DEMO_ACTIONS[this.index]?.time;}
}
'''
s=s.replace('const api={Game,TacticalPlan,CARDS,SCHEMA,DEFAULT,config};',code+'\nconst api={Game,TacticalPlan,OpeningDemo,CARDS,SCHEMA,DEFAULT,config};')
engine.write_text(s,encoding='utf-8')
f=p/'index.html';s=f.read_text(encoding='utf-8')
s=re.sub(r'<button id="(?:spellMatch|controlMatch|beatMatch)">.*?</button>','',s)
s=s.replace('<button id="pveMatch">','<button id="openingDemo">种子42 · 53伤害演示</button><button id="pveMatch">')
s=s.replace('</header>','''</header><section id="demoPanel" class="demo-panel" hidden><div><b>种子42 · 首回合53伤害路线</b><p>默认规则及固定教学起手，对手不行动。自动执行检索与效果顺序；53点含23点溢出伤害，不代表已证明全局最优。</p><strong id="demoStatus"></strong><p id="demoStep"></p></div><div><label>播放速度 <select id="demoSpeed"><option value="0.5">0.5×</option><option value="1" selected>1×</option><option value="2">2×</option><option value="4">4×</option></select></label><button id="demoPause">暂停演示</button><button id="demoRestart">重新演示</button><button id="demoExit">退出并返回原对局</button></div></section>''',1)
f.write_text(s,encoding='utf-8')
f=p/'app.js';s=f.read_text(encoding='utf-8')
s=s.replace('const {Game,TacticalPlan,','const {Game,TacticalPlan,OpeningDemo,')
s=s.replace('let planning=null,','let demo=null,demoReturn=null;\nlet planning=null,',1)
s=re.sub(r"^\$\('(?:beatMatch|controlMatch|spellMatch)'\)\.onclick=.*\n",'',s,flags=re.M)
s=s.replace('game.interactiveTriggers=!planning','game.interactiveTriggers=!planning&&!demo')
s=s.replace('renderTriggerWindow();}','renderTriggerWindow();renderDemo();}',1)
s=s.replace('game.tick(Math.min((t-last)/1000,.25));','if(demo){demo.advance(Math.min((t-last)/1000,.25)*(Number($(\'demoSpeed\').value)||1));if(demo.lastKey)previewKey=demo.lastKey;}else game.tick(Math.min((t-last)/1000,.25));')
s=s.replace('function issue(method,...args){','function issue(method,...args){if(demo)return false;')
s=s.replace('function toggleTacticalPause(){','function toggleTacticalPause(){if(demo){if(!demo.done)game.running=!game.running;render();return;}')
s=s.replace("$('endTurn').onclick=()=>{if(game.c.aiVsAi)","$('endTurn').onclick=()=>{if(demo||game.c.aiVsAi)")
s=s.replace('function action(el){if(game.c.aiVsAi)','function action(el){if(demo||game.c.aiVsAi)')
s=s.replace('function select(el){if(game.c.aiVsAi)','function select(el){if(demo||game.c.aiVsAi)')
s=s.replace('if(e.button!==0||game.c.aiVsAi)','if(e.button!==0||demo||game.c.aiVsAi)')
s+=r'''
const demoLocked=['pveMatch','aiMatch','matchupStart','matchupAI','editDeck0','editDeck1','openSettings','apply','endTurn','switch','matchDeck0','matchDeck1'];
function renderDemo(){
 $('demoPanel').hidden=!demo;
 // This function also runs during initial render, before the const below has initialized.
 for(const id of ['pveMatch','aiMatch','matchupStart','matchupAI','editDeck0','editDeck1','openSettings','apply','switch','matchDeck0','matchDeck1'])$(id).disabled=!!demo;
 if(!demo)return;
 $('endTurn').disabled=true;
 $('demoStatus').textContent=(demo.error?'演示失败：'+demo.error:demo.done?'演示完成':game.running?'播放中':'已暂停')+' · '+game.now.toFixed(2)+'s · 累计伤害 '+demo.damage+' / 53 · 操作 '+demo.index+' / '+demo.total;
 $('demoStep').textContent=demo.label+(demo.nextTime!==undefined?'；下一步 '+demo.nextTime.toFixed(2)+'s':'；等待剩余效果结算');
 $('demoPause').textContent=game.running?'暂停演示':'继续演示';$('demoPause').disabled=demo.done;
 $('pause').textContent=game.running?'暂停演示':'继续演示';$('pause').disabled=demo.done;
 for(const el of document.querySelectorAll('#effectControls [data-ability],#choices button,#handActions button'))el.disabled=true;
}
function startOpeningDemo(){
 if(!demoReturn)demoReturn={game,planning,side};
 planning=null;demo=new OpeningDemo();game=demo.game;side=0;chosenSearch.clear();resetPlanUI();combatFX?.clear();
 notice('演示按固定路线执行真实引擎操作，可暂停、调速，或退出返回原对局。');render();
}
$('openingDemo').onclick=startOpeningDemo;
$('demoRestart').onclick=startOpeningDemo;
$('demoPause').onclick=toggleTacticalPause;
$('demoExit').onclick=()=>{if(!demoReturn)return;({game,planning,side}=demoReturn);demo=null;demoReturn=null;game.running=false;resetPlanUI();combatFX?.clear();render();notice('已返回原对局，点击继续。');};
'''
s=s.replace("const demoLocked=['pveMatch','aiMatch','matchupStart','matchupAI','editDeck0','editDeck1','openSettings','apply','endTurn','switch','matchDeck0','matchDeck1'];\n",'')
f.write_text(s,encoding='utf-8')
with (p/'style.css').open('a',encoding='utf-8') as f:f.write('\n.demo-panel{margin:12px 24px;padding:16px;border:1px solid #c69e57;border-radius:10px;background:#182234;display:flex;gap:20px;justify-content:space-between;flex-wrap:wrap}.demo-panel[hidden]{display:none}.demo-panel p{max-width:850px;color:#b9c8dd}.demo-panel button{margin:6px}\n')
f=Path('work/time-pact-turnbased/ui-smoke.cjs');s=f.read_text(encoding='utf-8')
for id,decks in [('beatMatch',['beat','time']),('controlMatch',['control','beat']),('spellMatch',['spellcontrol','beat'])]:
 s=s.replace("elements.get('"+id+"').onclick();",f"elements.get('matchDeck0').value='{decks[0]}';elements.get('matchDeck1').value='{decks[1]}';elements.get('matchupStart').onclick();")
f.write_text(s,encoding='utf-8')
