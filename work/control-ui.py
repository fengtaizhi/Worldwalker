from pathlib import Path
p=Path('work/time-pact-turnbased/dist/app.js');s=p.read_text(encoding='utf-8')
s=s.replace('const effectNames={',"const effectNames={patrol1:'① 检索延误通知',patrol2:'② 延迟敌方入场怪物',patrol3:'③ 除外后延迟',scribe1:'① 部署延迟3s',scribe2:'② 延迟后回复生命',scribe3:'③ 部署失败后回收魔法',rewinder1:'① 除外己方刻律卡，使敌方重新部署',rewinder2:'② 回收除外魔法',edict1:'① 延误通知',edict2:'② 响应加速，延迟2s',reprieve1:'① 重新部署己方并控制敌方',reprieve2:'② 除外后回收怪物',arbiter1:'① 延迟最多两只怪物',arbiter2:'② 裁定加攻',arbiter3:'③ 消耗加攻回收怪物',",1)
s=s.replace("(t.shield?'护盾 '+t.shield:'');", "(t.shield?'护盾 '+t.shield:'')+(t.key==='arbiter'?' 裁定加攻 '+(t.controlBonus||0)+'/3':'');",1)
s+='''
$('controlMatch').onclick=()=>{planning=null;game=new Game({...game.c,deckTypes:['control','beat'],bot:true,aiVsAi:false});side=0;chosenSearch.clear();resetPlanUI();combatFX?.clear();fillSettings(game.c);toggleTacticalPause();notice('刻律对驻阵：六种刻律卡各5张，共30张。先部署巡时官，再干扰对手展开。');};
'''
p.write_text(s,encoding='utf-8')
p=Path('work/time-pact-turnbased/dist/index.html');s=p.read_text(encoding='utf-8').replace('<button id="beatMatch">','<button id="controlMatch">刻律对驻阵</button><button id="beatMatch">',1)
s=s.replace('<option value="beat">驻阵 · 30张</option>','<option value="beat">驻阵 · 30张</option><option value="control">刻律 · 30张</option>')
s=s.replace('卡牌数值与配比 · 18 种','卡牌数值与配比 · 24 种').replace('驻阵预设每种5张；','驻阵、刻律预设每种5张；')
s=s.replace('<h3>驻阵卡组</h3>','<h3>刻律控制卡组</h3><p>点击「刻律对驻阵」开局，或在规则设置里分别选择双方卡组。重新部署保留怪物的当前属性和强化，取消其攻击预告、清空攻击次数；再次登场会触发登场效果，并重新计算首次攻击等待。重新部署不算入场或离场。回合结束仍除外双方未部署完成的牌。回合结束引发的可选效果在切换后立即暂停确认，使用次数归刚结束的回合。延误通知②在敌方加速效果发动时询问，并不无效原效果。逆行执事①在效果台选择「除外代价 → 敌方目标」。</p><h3>驻阵卡组</h3>',1)
p.write_text(s,encoding='utf-8')
