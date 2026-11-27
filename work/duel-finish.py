from pathlib import Path
p=Path('work/time-pact-realtime')
f=p/'test.cjs';s=f.read_text(encoding='utf-8')
s=s.replace("g.attack(0,a.id,g.ref(1));g.attack(1,b.id,g.ref(0));g.tick(1.5);assert.equal(g.result,o?'对手获胜':'我方获胜')", "g.attack(0,a.id,g.ref(1,b));g.attack(1,b.id,g.ref(0,a));g.tick(1.5);assert.equal(g.field().filter(u=>u.key==='imp').length,1);assert.equal(g.field().find(u=>u.key==='imp').owner,o)")
s=s.replace("console.log(n+' original-card tests passed');",'''test('pending and ready monsters block direct attack, legacy option cannot disable',()=>{const g=game({blockers:false});const a=play(g,0,'sacrifice'),b=play(g,1,'demon');g.tick(6);assert(g.c.blockers);assert(!g.attackTargets(0).some(r=>r.id==='hero'));assert(!g.attack(0,a.id,g.ref(1)));assert(g.attack(0,a.id,g.ref(1,b)));g.tick(1.5);assert.equal(b.hp,4)});
test('last monster removed unlocks direct attack; magic does not block',()=>{const g=game();const a=play(g,0,'sacrifice'),b=play(g,1,'demon');play(g,1,'hell');g.tick(6);g.sendGrave(b);assert(g.attackTargets(0).some(r=>r.id==='hero'));assert(g.attack(0,a.id,g.ref(1)));g.tick(1.5);assert.equal(g.p[1].hp,29)});
test('new monster during telegraph cancels direct attack without refund',()=>{const g=game();const a=play(g,0,'sacrifice');g.tick(6);assert(g.attack(0,a.id,g.ref(1)));play(g,1,'demon');g.tick(1.5);assert.equal(g.p[1].hp,30);assert.equal(a.charges,0);assert.equal(g.metrics.hits[0],0);assert(g.history.some(x=>x.text.includes('直接攻击取消')))});
test('effect damage bypasses monster blocking',()=>{const g=game();play(g,1,'demon');const h=play(g,0,'hell');g.sendGrave(deck(g,0,'rebirth'));g.sendGrave(h);g.tick(.25);assert.equal(g.p[1].hp,27)});
test('pending monsters do not retaliate before arrival',()=>{const g=game({retaliation:true});const a=play(g,0,'sacrifice'),b=play(g,1,'demon');g.tick(6);assert(g.attack(0,a.id,g.ref(1,b)));g.tick(1.5);assert.equal(a.hp,2);assert.equal(b.hp,4)});
console.log(n+' original-card tests passed');''')
f.write_text(s,encoding='utf-8')
f=p/'dist/index.html';s=f.read_text(encoding='utf-8').replace('<script src="engine.js">','<svg id="aim" aria-hidden="true"><defs><marker id="arrowHead" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0,0 L0,6 L6,3 z" fill="#e6c186"/></marker></defs><path id="aimPath" fill="none" stroke="#e6c186" stroke-width="3" marker-end="url(#arrowHead)"/></svg><script src="engine.js">');f.write_text(s,encoding='utf-8')
f=p/'dist/style.css';s=f.read_text(encoding='utf-8')+'\n#aim{position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:1900;display:none;filter:drop-shadow(0 0 5px #edc17e66)}\n';f.write_text(s,encoding='utf-8')
f=p/'dist/app.js';s=f.read_text(encoding='utf-8')
s=s.replace("renderEffects();renderPreview();", "renderEffects();renderPreview();updateHighlights();")
s=s.replace("if(drag.started){e.preventDefault();", "if(drag.started){e.preventDefault();$('aim').style.display='block';$('aimPath').setAttribute('d',`M ${drag.x} ${drag.y} Q ${(drag.x+e.clientX)/2} ${Math.min(drag.y,e.clientY)-35} ${e.clientX} ${e.clientY}`);")
s=s.replace("const d=drag;drag=null;", "const d=drag;drag=null;$('aim').style.display='none';")
s=s.replace("drag?.ghost?.remove();drag=null;", "drag?.ghost?.remove();drag=null;$('aim').style.display='none';")
s=s.replace("function cancelSelection(){selected=null;", "function cancelSelection(){drag?.ghost?.remove();drag=null;$('aim').style.display='none';selected=null;")
s=s.replace("if(e.key==='Escape'){selected=null;render()}","if(e.key==='Escape')cancelSelection()")
s=s.replace("function renderPreview(){", "function updateHighlights(){const refs=targetRefs();document.querySelectorAll('.arena [data-owner]').forEach(el=>{const o=+el.dataset.owner,id=el.dataset.id==='hero'?'hero':+el.dataset.id;const slot=el.dataset.slot!==undefined;const valid=slot?selected?.type==='card'&&!game.c.cards[selected.key].target&&o===side:refs.some(r=>r.owner===o&&r.id===id);el.classList.toggle('valid',Boolean(valid));});}\nfunction renderPreview(){")
f.write_text(s,encoding='utf-8')
f=p/'README.md';s=f.read_text(encoding='utf-8').replace('30组规则测试','35组规则测试').replace('原有冷却次数、预告和可选阻挡/反击规则','原有冷却次数、预告和可选反击规则')
s+='''
## 决斗界面与攻击阻挡更新

- 对方场上有任何怪物（含部署中怪物），不能直接攻击角色，必须先清除怪物。此规则固定生效，旧配置里的关闭阻挡选项会被忽略。
- 部署中的怪物可以作为攻击目标，按当前生命受伤；未登场时不会自动反击。魔法不阻挡攻击。
- 直接攻击预告结束时再次检查阻挡；若对方出现怪物则取消攻击，不退次数、不自动改换目标。卡牌效果伤害不受阻挡。
- 界面采用决斗桌布局：左侧卡牌放大与效果操作，中间双方共享部署格，底部手牌。怪物使用金棕色框，魔法使用青绿色框；插图为原创符号占位。
- 悬停或键盘聚焦查看完整卡牌效果。点击选择或拖拽部署/攻击，合法目标高亮，拖动显示指向线；Esc、右键或取消按钮取消选择。规则设置以弹窗打开并暂停对局。
- 参考卡牌决斗界面的信息组织，没有添加额外怪物区/魔法区容量，也没有改成逆序连锁；保留此前确定的共享场地与实时结算规则。
'''
f.write_text(s,encoding='utf-8')
