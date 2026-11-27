from pathlib import Path
r=Path(__file__).resolve().parent;p=r/'time-pact-turnbased'
f=p/'dist/app.js';s=f.read_text(encoding='utf-8');s=s.replace("orderKey='',orderDraft=[];", "orderKey='',orderRenderKey='',orderDraft=[];")
s=s.replace("if(dialog.open)dialog.close();orderKey='';return;", "if(dialog.open)dialog.close();orderKey='';orderRenderKey='';return;")
s=s.replace("if(key!==orderKey){orderKey=key;orderDraft=[...r.ids];}","if(key!==orderKey){orderKey=key;orderDraft=[...r.ids];}const displayKey=key+':'+orderDraft.join(',');if(dialog.open&&displayKey===orderRenderKey)return;orderRenderKey=displayKey;")
f.write_text(s,encoding='utf-8')
f=p/'ui-smoke.cjs';s=f.read_text(encoding='utf-8');s+='''
vm.runInContext(`planning=null;game=new Game({bot:false,handLimit:20});game.running=true;game.interactiveOrdering=true;side=0;const source=game.p[0].hand.find(x=>x.key==='sacrifice');game.play(0,source.id);for(const k of ['echo','ember']){game.draw(0,k);game.play(0,game.p[0].hand.find(x=>x.key===k).id,game.ref(0,source));}game.tick(.05);render();`,context);
assert(elements.get('orderCards').innerHTML.includes('连锁 1'));assert(elements.get('orderResolution').textContent.includes('余烬'));assert(elements.get('pause').disabled);
const first=vm.runInContext('orderDraft[0]',context);
elements.get('orderCards').onclick({target:{closest:()=>({dataset:{orderDown:'0'}})}});assert(vm.runInContext('orderDraft[1]',context)===first);
elements.get('orderConfirm').onclick();assert(vm.runInContext('game.running&&!game.orderRequest',context));
console.log('PASS simultaneous-effect dialog, reordering, resolution preview and confirmation (DOM smoke only)');
''';f.write_text(s,encoding='utf-8')
f=p/'README.md';s=f.read_text(encoding='utf-8');s+='''

## 同时点效果排序 2026-10-19

PvE网页开启互动效果排序。规则引擎的独立无界面测试默认不开启该交互；设置 interactiveOrdering=true 可启用。

当同一方在同一游戏时间戳产生两个或更多待处理效果时，下一次计时推进前弹出「选择发动顺序」，冻结双方计时与AI。窗口显示卡名、效果、来源编号和已选择目标；用上下箭头排列连锁1、2、3，并查看下方的实际结算顺序。确认后恢复计时，响应窗口仍正常保留。

本版采用「先发动的后结算」，例如先排余烬、后排回响，则回响先结算、余烬后结算。若加速使目标立即完成部署，后续只能作用于部署中目标的效果会失效。同一时间双方都有批次时，仍保留当前回合玩家优先，不把双方批次合成一条连锁。AI批次自动使用默认排列并逆序结算。

这里排序的是已经选择发动的效果及必发效果：目标与代价在原操作中选定和支付，排序不会重付代价，也不能撤销必发效果。可选触发仍先在原效果面板选择发动或放弃；可以在战术暂停中依次安排多个可选触发，让它们在恢复时以同一时间戳进入排序窗口。不同时点产生的效果不会合并，单个效果无需弹窗。

战术暂停预演期间不弹排序窗口；恢复计划后再处理。排序必须确认后才能继续对局，Esc不会跳过。导出记录包含待排序批次、待处理效果及已确认的发动顺序日志。
''';f.write_text(s,encoding='utf-8')
