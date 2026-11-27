from pathlib import Path
p=Path('work/time-pact-turnbased/dist/app.js');s=p.read_text(encoding='utf-8')
s=s.replace("function fillSettings(c){let group='';", "function fillSettings(c){$('deckType0').value=c.deckTypes?.[0]||'custom';$('deckType1').value=c.deckTypes?.[1]||'custom';let group='';")
s=s.replace('const c={cards:{},deckCounts:{}};',"const c={cards:{},deckCounts:{},deckTypes:[$('deckType0').value,$('deckType1').value]};",1)
s=s.replace("function effects(t){return ''}","function effects(t){return (t.key==='veteran'?'战意 '+(t.war||0)+'/3 ':'')+(t.shield?'护盾 '+t.shield:'');}")
s=s.replace('abilities=u?[1,3]', 'abilities=u?[1,2,3]')
s=s.replace('${game.c.cards[t.key].short} #${t.id}</option>', '${t.label||game.c.cards[t.key].short+\' #\'+t.id}</option>')
s=s.replace("const effectNames={", "const effectNames={vanguard1:'① 检索紧急接防',vanguard2:'② 加速部署',vanguard3:'③ 回手加速（本回合不能再部署）',bulwark1:'① 接替攻击',bulwark2:'② 受击部署后备',bulwark3:'③ 回手保护',medic1:'① 墓地回收',medic2:'② 轮换治疗',medic3:'③ 轮换加速',veteran1:'① 获得战意',veteran2:'② 战意换攻击',veteran3:'③ 战意代替破坏',breaker1:'① 换人加速',breaker2:'② 压制攻击',breaker3:'③ 追击或回手检索',relief1:'① 紧急接防',relief2:'② 墓地救援',",1)
s+='''
$('beatMatch').onclick=()=>{planning=null;game=new Game({...game.c,deckTypes:['beat','time'],bot:true,aiVsAi:false});side=0;chosenSearch.clear();resetPlanUI();combatFX?.clear();fillSettings(game.c);toggleTacticalPause();notice('驻阵对时契：六种驻阵卡各5张，共30张。首回合战术暂停，可先安排铺场。');};
'''
s=s.replace("const u=c&&game.p[c.owner].deck.find(u=>u.id===+e.target.value);if(u){previewKey=u.key;previewId=u.id;renderPreview();$('triggerPreview').textContent=game.c.cards[u.key].name+'：'+game.c.cards[u.key].text;}","const option=c&&game.choiceOptions(c).find(x=>x.value===+e.target.value),u=option&&game.locate(option.handId||option.targetId||option.value)?.u;if(u){previewKey=u.key;previewId=u.id;renderPreview();$('triggerPreview').textContent=game.c.cards[u.key].name+'：'+game.c.cards[u.key].text;}")
p.write_text(s,encoding='utf-8')
p=Path('work/time-pact-turnbased/dist/index.html');s=p.read_text(encoding='utf-8').replace('<button id="pveMatch">','<button id="beatMatch">驻阵对时契</button><button id="pveMatch">',1)
s=s.replace('<form id="settings"></form>','<div class="presets"><label>我方卡组 <select id="deckType0"><option value="custom">自定义配比</option><option value="time">时契 · 30张</option><option value="beat">驻阵 · 30张</option></select></label><label>对方卡组 <select id="deckType1"><option value="custom">自定义配比</option><option value="time">时契 · 30张</option><option value="beat">驻阵 · 30张</option></select></label></div><p>驻阵预设每种5张；时契预设使用原配比。下方逐张配比只对选择「自定义配比」的一方生效。</p><form id="settings"></form>',1)
s=s.replace('卡牌数值与配比 · 12 种','卡牌数值与配比 · 18 种')
s=s.replace('<h3>战术暂停</h3>','<h3>驻阵卡组</h3><p>点击「驻阵对时契」开始对战，或在规则设置中分别选择双方卡组。驻阵依靠轮换、战意和攻击持续压场；回手重置属性，离场取消自身攻击预告。医师②在效果台选择「回手单位 → 治疗单位」。致命攻击时可选择老兵③或墓地接防②代替破坏；这两项作为破坏替代立即处理，不额外等待响应。盾卫①仍需在攻击命中前完成响应。所有新效果沿用触发选择与发动顺序窗口。</p><h3>战术暂停</h3>',1)
p.write_text(s,encoding='utf-8')
p=Path('work/time-pact-turnbased/dist/engine.js');s=p.read_text(encoding='utf-8')
s=s.replace("for(const c of [...this.choices].filter(c=>c.owner===o)){const opts=", "for(const c of [...this.choices].filter(c=>c.owner===o&&this.c.cards[c.key]?.faction!=='garrison')){const opts=",1)
s=s.replace('this.aiPick(this.p[o].hand,h=>this.aiPlan(o,h.key).score)', 'this.aiPick(this.p[o].hand.filter(h=>h.noDeployTurn!==this.turn),h=>this.aiPlan(o,h.key).score)')
p.write_text(s,encoding='utf-8')
