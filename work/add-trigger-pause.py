from pathlib import Path
p=Path('work/time-pact-turnbased/dist/engine.js');s=p.read_text(encoding='utf-8')
s=s.replace('this.orderRequest=null;this.searchResults=[]','this.orderRequest=null;this.triggerRequest=null;this.interactiveTriggers=false;this.searchResults=[]',1)
s=s.replace('prepareEffectOrder(){','''prepareTriggerChoice(){
 if(!this.interactiveTriggers||this.confirmingTriggers||this.ended)return false;
 if(this.triggerRequest)return true;
 for(const owner of [this.active,1-this.active]){if(owner===0?this.c.aiVsAi:this.c.bot)continue;
 const choices=this.choices.filter(c=>c.owner===owner&&this.choiceOptions(c).length);
 if(choices.length){this.triggerRequest={owner,ids:choices.map(c=>c.id)};this.running=false;this.acc=0;return true;}}
 return false;
}
confirmTriggers(owner,selections){
 const r=this.triggerRequest;if(!r||r.owner!==owner||!Array.isArray(selections)||new Set(selections.map(s=>s.id)).size!==selections.length||selections.some(s=>!r.ids.includes(s.id)))return false;
 const trial=Object.assign(Object.create(Game.prototype),JSON.parse(JSON.stringify(this)));trial.used=new Set(this.used);trial.graveLedger[trial.turn]=trial.graveCount;trial.confirmingTriggers=true;trial.running=true;trial.triggerRequest=null;
 for(const s of selections)if(!trial.choose(owner,s.id,s.value))return false;
 for(const id of r.ids)trial.skip(owner,id);
 trial.confirmingTriggers=false;trial.acc=0;Object.assign(this,trial);this.prepareEffectOrder();return true;
}
prepareEffectOrder(){''',1)
s=s.replace('if(!this.interactiveOrdering||this.ended)return false;if(this.orderRequest)return true;', 'if(this.prepareTriggerChoice())return true;if(!this.interactiveOrdering||this.ended)return false;if(this.orderRequest)return true;',1)
s=s.replace('.filter(x=>x.length>1).sort(', ".filter(x=>x.length>1||(this.interactiveTriggers&&['imp1','ember','echo','ritual','recall','hell2','furnace2','amulet2','guard2'].includes(x[0].code))).sort(",1)
s=s.replace('drain(){while(!this.ended){','drain(){if(this.confirmingTriggers)return;while(!this.ended){',1)
s=s.replace("const n=queue[0];if(!n)break;if(n.type==='deploy')", "const n=queue[0];if(!n)break;if(n.type!=='deploy'&&this.prepareTriggerChoice())break;if(n.type==='deploy')",1)
s=s.replace('this.drain();if(this.ended)return;for(const u of this.field())','this.drain();if(this.ended||this.prepareEffectOrder())return;for(const u of this.field())',1)
s=s.replace("if(live.ended||live.c.aiVsAi||live.orderRequest)","if(live.ended||live.c.aiVsAi||live.orderRequest||live.triggerRequest)")
s=s.replace("x.running=false;return x;","x.running=false;x.interactiveTriggers=false;return x;")
s=s.replace('orderRequest:this.orderRequest,effects:', 'orderRequest:this.orderRequest,triggerRequest:this.triggerRequest,effects:')
p.write_text(s,encoding='utf-8')
p=Path('work/time-pact-turnbased/dist/app.js');s=p.read_text(encoding='utf-8')
s=s.replace('function render(){game.interactiveOrdering=true;', 'function render(){game.interactiveOrdering=true;game.interactiveTriggers=!planning;')
s=s.replace('renderPlanning();renderOrderWindow();','renderPlanning();renderOrderWindow();renderTriggerWindow();',1)
s=s.replace('if(game.ended||game.orderRequest)return;', 'if(game.ended||game.orderRequest||game.triggerRequest)return;',1)
s+='''
function renderTriggerWindow(){const dialog=$('triggerDialog'),r=game.triggerRequest;if(!r){if(dialog.open)dialog.close();dialog.dataset.batch='';return;}
 $('pause').disabled=true;$('switch').disabled=true;$('state').textContent='Ⅱ 选择触发效果 · 双方时间冻结';
 const key=r.owner+':'+r.ids.join(',');if(dialog.dataset.batch!==key){dialog.dataset.batch=key;$('triggerError').textContent='';
 $('triggerCards').innerHTML=r.ids.map(id=>{const c=game.choices.find(c=>c.id===id);return '<div class="chain-row"><label><input type="checkbox" id="triggerUse'+id+'">发动 '+esc(game.c.cards[c.key].short)+' · '+esc(effectNames[c.code]||c.code)+'</label><p>'+esc(game.c.cards[c.key].text)+'</p><select id="triggerTarget'+id+'">'+game.choiceOptions(c).map(x=>'<option value="'+x.value+'">'+esc(x.label)+'</option>').join('')+'</select></div>';}).join('');}
 if(!dialog.open)dialog.showModal();
}
$('triggerConfirm').onclick=()=>{const r=game.triggerRequest;if(!r)return;const selected=r.ids.filter(id=>$('triggerUse'+id).checked).map(id=>({id,value:+$('triggerTarget'+id).value}));if(!game.confirmTriggers(r.owner,selected)){$('triggerError').textContent='所选效果不能同时发动（例如同名一回合一次），请调整勾选或目标。';return;}last=performance.now();render();};
$('triggerSkip').onclick=()=>{const r=game.triggerRequest;if(r&&game.confirmTriggers(r.owner,[])){last=performance.now();render();}};
$('triggerDialog').addEventListener('cancel',e=>e.preventDefault());
$('triggerCards').onchange=e=>{if(!e.target.id?.startsWith('triggerTarget'))return;const id=+e.target.id.slice('triggerTarget'.length),c=game.choices.find(c=>c.id===id);const u=c&&game.p[c.owner].deck.find(u=>u.id===+e.target.value);if(u){previewKey=u.key;previewId=u.id;renderPreview();$('triggerPreview').textContent=game.c.cards[u.key].name+'：'+game.c.cards[u.key].text;}};
'''
# Functions run during initial render; all accessed elements exist and no lexical state required.
p.write_text(s,encoding='utf-8')
p=Path('work/time-pact-turnbased/dist/index.html');s=p.read_text(encoding='utf-8')
s=s.replace('<dialog id="effectOrderDialog"','''<dialog id="triggerDialog"><h2>触发时点 · 选择要发动的效果</h2><p>双方计时、攻击和 AI 已暂停。勾选要发动的可选效果并选择目标；未勾选的效果视为放弃。确认后若有多个效果，将继续选择发动顺序，最后发动的先结算。必发效果不能取消。</p><div id="triggerCards"></div><p id="triggerPreview"></p><p id="triggerError" role="status" style="color:#ffce8a"></p><div class="settingActions"><button id="triggerConfirm" class="primary">确认选择 · 下一步</button><button id="triggerSkip">全部放弃可选效果</button></div></dialog><dialog id="effectOrderDialog"''',1)
s=s.replace('这里只排列已经选择发动或必定发动的效果，不会替你发动或放弃可选效果，也不改变已选目标和代价。','这里排列已选发动与必发效果；可选效果已在前一步确认。单个必发效果也会暂停供你查看。')
s=s.replace('超时或回合结束视为放弃。','出现可选触发时自动暂停，勾选要发动的效果并确认；未选效果视为放弃。')
p.write_text(s,encoding='utf-8')
