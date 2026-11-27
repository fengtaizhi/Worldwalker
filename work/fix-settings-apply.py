from pathlib import Path
p=Path('work/time-pact-turnbased/dist/app.js')
s=p.read_text(encoding='utf-8')
a=s.index('function readSettings()');b=s.index('\n',a)
s=s[:a]+'''function settingsMessage(message){$('settingsStatus').textContent=message;}
function validateSetting(e){if(e.type==='checkbox')return;if(e.value.trim()===''||!e.checkValidity()){e.focus();e.reportValidity();throw Error('请检查 '+(e.parentElement?.textContent||e.dataset.setting||e.dataset.count||'卡牌数值')+'：不能为空，且须符合最小值、最大值及步长。');}}
function readSettings(){const c={cards:{},deckCounts:{}};document.querySelectorAll('[data-count]').forEach(e=>{validateSetting(e);c.deckCounts[e.dataset.count]=Number(e.value)});document.querySelectorAll('[data-setting]').forEach(e=>{validateSetting(e);c[e.dataset.setting]=e.type==='checkbox'?e.checked:Number(e.value)});document.querySelectorAll('[data-card]').forEach(e=>{validateSetting(e);(c.cards[e.dataset.card]??={})[e.dataset.key]=Number(e.value)});return config(c)}'''+s[b:]
a=s.index("$('apply').onclick=");b=s.index('\n',a)
s=s[:a]+'''$('apply').onclick=()=>{try{const c=readSettings();const nextGame=new Game(c);planning=null;game=nextGame;side=0;chosenSearch.clear();resetPlanUI();combatFX?.clear();try{localStorage.setItem('timepact-turnbased-config',JSON.stringify(c))}catch{}fillSettings(c);settingsMessage('');$('settingsDialog').close();toggleTacticalPause();notice(game.c.aiVsAi?'规则已应用，双 AI 新局已开始。':'规则已应用，新局已进入首回合战术暂停。安排好起手后点击恢复。');}catch(e){settingsMessage(e.message)}};
$('settings').onsubmit=e=>{e.preventDefault();$('apply').onclick();};'''+s[b:]
s=s.replace("catch(e){notice(e.message)}};$('importConfig')", "catch(e){settingsMessage(e.message)}};$('importConfig')")
s=s.replace("notice('配置已载入面板，请应用并重开。')", "settingsMessage('配置已载入面板，请应用并重开。')")
s=s.replace("notice('导入失败：'+err.message)", "settingsMessage('导入失败：'+err.message)")
s=s.replace("notice('预设已载入面板，点击「应用并重开」生效。')", "settingsMessage('预设已载入面板，点击「应用并重开」生效。')")
p.write_text(s,encoding='utf-8')
p=Path('work/time-pact-turnbased/dist/index.html');s=p.read_text(encoding='utf-8');s=s.replace('<div class="settingActions"><button id="apply"','<p id="settingsStatus" role="status" aria-live="polite" style="color:#ffce8a;white-space:pre-wrap"></p><div class="settingActions"><button id="apply"',1);p.write_text(s,encoding='utf-8')
p=Path('work/time-pact-turnbased/ui-smoke.cjs');s=p.read_text(encoding='utf-8').replace('showModal(){}close(){}','showModal(){this.open=true}close(){this.open=false}')
s+='''
// Exercise settings handlers with populated controls, not empty query results.
let fields=[];
doc.querySelectorAll=s=>fields.filter(e=>s==='[data-setting]'?e.dataset.setting:s==='[data-count]'?e.dataset.count:s==='[data-card]'?e.dataset.card:false);
const field=(dataset,value,valid=true)=>({dataset,value,type:'number',parentElement:{textContent:'测试参数'},checkValidity:()=>valid,focus(){this.focused=true},reportValidity(){this.reported=true}});
fields=[field({setting:'drawInterval'},'8'),field({setting:'turnSeconds'},'35'),field({count:'imp'},'4')];
elements.get('openSettings').onclick();elements.get('apply').onclick();
assert.equal(elements.get('settingsDialog').open,false);
assert(vm.runInContext('game.c.drawInterval===8&&game.c.turnSeconds===35&&game.c.deckCounts.imp===4&&!!planning&&game.now===0&&side===0',context));
const prior=vm.runInContext('game',context);
fields=[field({setting:'drawInterval'},'0',false)];
elements.get('openSettings').onclick();elements.get('apply').onclick();
assert.equal(vm.runInContext('game',context),prior);assert(elements.get('settingsDialog').open);assert(elements.get('settingsStatus').textContent.includes('请检查'));assert(fields[0].focused&&fields[0].reported);
fields=[field({count:'imp'},'',true)];elements.get('apply').onclick();assert.equal(vm.runInContext('game',context),prior);assert(elements.get('settingsDialog').open);
fields=[{dataset:{setting:'aiVsAi'},type:'checkbox',checked:true}];elements.get('apply').onclick();assert(vm.runInContext('game.c.aiVsAi&&game.running&&!planning',context));assert.equal(elements.get('settingsDialog').open,false);
console.log('PASS apply settings, modal close, opening plan, invalid/empty fields preserve game, and AI restart');
''';p.write_text(s,encoding='utf-8')
