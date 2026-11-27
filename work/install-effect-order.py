from pathlib import Path
r=Path(__file__).resolve().parent;p=r/'time-pact-turnbased/dist'
f=p/'engine.js';s=f.read_text(encoding='utf-8-sig');s=s.replace('this.effects=[];', 'this.effects=[];this.interactiveOrdering=false;this.orderRequest=null;',1)
s=s.replace('data,at:this.now+this.c.responseWindow,turn:this.turn','data,createdAt:this.now,at:this.now+this.c.responseWindow,turn:this.turn')
s=s.replace('drain(){while(!this.ended)',(r/'effect-order-methods.txt').read_text(encoding='utf-8')+'\ndrain(){while(!this.ended)')
s=s.replace("Number(b.owner===this.active)-Number(a.owner===this.active)||a.id-b.id);const n=queue[0]", "Number(b.owner===this.active)-Number(a.owner===this.active)||(a.sortId??a.id)-(b.sortId??b.id));const n=queue[0]")
s=s.replace('tick(dt){if(!this.running||this.ended)return;', 'tick(dt){if(!this.running||this.ended)return;if(this.prepareEffectOrder())return;')
s=s.replace('while(this.acc+1e-9>=.05&&this.running){this.acc-=.05;this.step();}', 'while(this.acc+1e-9>=.05&&this.running){if(this.prepareEffectOrder())break;this.acc-=.05;this.step();}if(this.running)this.prepareEffectOrder();')
s=s.replace('if(live.ended||live.c.aiVsAi)', 'if(live.ended||live.c.aiVsAi||live.orderRequest)')
s=s.replace("version:'turnbased-pve-planning-3'", "version:'turnbased-pve-chain-4'")
s=s.replace("aiPolicy:'tactical-v2',config:", "aiPolicy:'tactical-v2',interactiveOrdering:this.interactiveOrdering,orderRequest:this.orderRequest,effects:this.effects,config:")
f.write_text(s,encoding='utf-8')
f=p/'app.js';s=f.read_text(encoding='utf-8');s=s.replace("let planning=null,planningError='';", "let planning=null,planningError='',orderKey='',orderDraft=[];")
s=s.replace('function render(){if(game.c.aiVsAi)', 'function render(){game.interactiveOrdering=true;if(game.c.aiVsAi)')
s=s.replace('updateHighlights();renderPlanning();}', 'updateHighlights();renderPlanning();renderOrderWindow();}')
s=s.replace('function toggleTacticalPause(){if(game.ended)return;', 'function toggleTacticalPause(){if(game.ended||game.orderRequest)return;')
s += r'''
function orderLabel(e){const t=e.data.target;let target='';if(t){const u=game.get(t);target=' → '+(u?.key?game.c.cards[u.key].short:t.id==='hero'?game.p[t.owner].name+'角色':'原目标已离场');}return game.c.cards[e.key].short+' '+(effectNames[e.code]||e.code)+target;}
function renderOrderWindow(){const r=game.orderRequest,dialog=$('effectOrderDialog');if(!r){if(dialog.open)dialog.close();orderKey='';return;}
 $('pause').disabled=true;$('switch').disabled=true;$('state').textContent='Ⅱ 选择效果发动顺序 · 时间冻结';
 const key=r.owner+':'+r.ids.join(',');if(key!==orderKey){orderKey=key;orderDraft=[...r.ids];}
 $('orderOwner').textContent=game.p[r.owner].name+' · '+r.ids.length+'个同时点效果';
 $('orderCards').innerHTML=orderDraft.map((id,i)=>{const e=game.effects.find(x=>x.id===id);return '<div class="chain-row"><b>连锁 '+(i+1)+'</b><span>'+esc(orderLabel(e))+'<small>来源 #'+e.sourceId+' · '+game.c.cards[e.key].text+'</small></span><button data-order-up="'+i+'" '+(i===0?'disabled':'')+' aria-label="提前发动">↑</button><button data-order-down="'+i+'" '+(i===orderDraft.length-1?'disabled':'')+' aria-label="延后发动">↓</button></div>';}).join('');
 $('orderResolution').textContent=[...orderDraft].reverse().map(id=>orderLabel(game.effects.find(x=>x.id===id))).join(' → ');
 if(!dialog.open)dialog.showModal();
}
$('orderCards').onclick=e=>{const b=e.target.closest('button');if(!b)return;const up=b.dataset.orderUp!==undefined,raw=up?b.dataset.orderUp:b.dataset.orderDown;if(raw===undefined)return;const i=+raw,j=i+(up?-1:1);if(j<0||j>=orderDraft.length)return;[orderDraft[i],orderDraft[j]]=[orderDraft[j],orderDraft[i]];renderOrderWindow();};
$('orderConfirm').onclick=()=>{const r=game.orderRequest;if(!r)return;if(game.confirmEffectOrder(r.owner,orderDraft)){last=performance.now();orderKey='';notice('发动顺序已确认，按后发动先结算处理。');render();}else notice('效果队列已变化，请重新确认。');};
$('orderDefault').onclick=()=>{if(!game.orderRequest)return;orderDraft=[...game.orderRequest.ids];renderOrderWindow();};
$('effectOrderDialog').addEventListener('cancel',e=>e.preventDefault());
''';f.write_text(s,encoding='utf-8')
f=p/'index.html';s=f.read_text(encoding='utf-8');s=s.replace('<svg id="aim"', '<dialog id="effectOrderDialog" aria-labelledby="orderTitle"><h2 id="orderTitle">选择发动顺序</h2><p id="orderOwner"></p><p>使用箭头排列发动顺序：上方先发动，下方后发动。<strong>结算顺序相反，最后发动的效果先结算。</strong>选择期间双方时间与AI冻结。</p><div id="orderCards"></div><h3>实际结算顺序</h3><p id="orderResolution"></p><p class="footnote">这里只排列已经选择发动或必定发动的效果，不会替你发动或放弃可选效果，也不改变已选目标和代价。双方仍按当前回合玩家优先处理。</p><div class="settingActions"><button id="orderDefault">恢复默认排列</button><button id="orderConfirm" class="primary">确认发动顺序并继续</button></div></dialog><svg id="aim"');f.write_text(s,encoding='utf-8')
with (p/'style.css').open('a',encoding='utf-8') as f:f.write('\n#effectOrderDialog{width:min(780px,94vw)}.chain-row{display:flex;align-items:center;gap:10px;margin:9px 0;padding:12px;background:#16283d;border:1px solid #597490;border-radius:7px}.chain-row>b{white-space:nowrap;color:#e7c68c}.chain-row>span{flex:1}.chain-row small{display:block;color:#9bb0c6;font-size:11px;margin-top:6px}#orderResolution{padding:12px;background:#23342d;border:1px solid #739080;border-radius:6px}\n')
