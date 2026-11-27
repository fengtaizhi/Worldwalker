(function(root){
'use strict';
// The rules keep their validated atomic choices. Presentation selects each role separately.
function stages(code,options){
 const has=k=>options.some(o=>o[k]!==undefined);
 if(code==='breaker1')return [['targetId','选择要破坏的敌方卡牌','Choose an enemy card to destroy']];
 if(has('costId')&&has('deckId'))return [['costId','送墓的代价牌','Card to pay'],['deckId','检索的卡牌','Card to search']];
 if(has('costId')&&has('targetId'))return [['costId','除外的代价牌','Card to banish'],['targetId','效果目标','Effect target']];
 if(has('ownId')&&has('targetId'))return [['ownId','己方卡牌','Friendly card'],['targetId','敌方目标','Enemy target']];
 if(code==='relief1')return [['targetId','回到手牌的怪物','Monster to return'],['handId','从卡组部署的怪物','Monster to deploy from deck']];
 if(has('targetId')&&has('handId'))return [['targetId','回到手牌的怪物','Monster to return'],['handId','从手牌部署的怪物','Monster to deploy']];
 if(has('targetId')&&has('secondId'))return [['targetId','第一个目标','First target'],['secondId','第二个目标（可不选）','Second target (optional)']];
 return [];
}
const part=(option,key)=>option[key]===undefined?'none':String(option[key]);
function candidates(options,fields,draft,index){return options.filter(o=>fields.slice(0,index).every(([k],i)=>draft[i]===part(o,k)));}
function resolve(options,fields,draft){if(draft.length!==fields.length||draft.some(x=>x==null||x===''))return null;return options.find(o=>fields.every(([k],i)=>part(o,k)===draft[i]))||null;}
function normalize(options,fields,draft){const d=[...draft];for(let i=0;i<fields.length;i++){if(!candidates(options,fields,d,i).some(o=>part(o,fields[i][0])===d[i])){d.length=i;break;}}return d;}
function symmetric(options){return options.flatMap(o=>o.secondId!==undefined?[o,{...o,targetId:o.secondId,secondId:o.targetId}]:[o]);}
function applyStats(g,patch){
 for(const [key,values]of Object.entries(patch)){
  const old=g.c.cards[key];if(!old)continue;const next={...old,...values};
  for(const u of g.field().filter(u=>u.key===key)){
   if(u.state==='deploying'&&next.deploy!==old.deploy)u.readyAt=Math.max(g.now,u.readyAt+(next.deploy-old.deploy)*g.c.deployScale);
   if(u.kind==='unit'){
    u.atk=Math.max(0,u.atk+(next.atk-old.atk));
    const delta=next.hp-old.hp;u.maxHp=Math.max(1,u.maxHp+delta);u.hp=Math.min(u.maxHp,Math.max(1,u.hp+delta));
   }
  }
  Object.assign(old,values);
 }
}
const api={stages,candidates,resolve,normalize,symmetric,applyStats};
if(typeof module!=='undefined')module.exports=api;
if(typeof document==='undefined')return;
root.CardUX=api;
const en=document.documentElement.lang.startsWith('en'),tr=(a,b)=>en?b:a;
const drafts=new Map(),recalls=new Map();let epochGame=null,epochNow=0;
const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function unit(id){return game.locate(+id)?.u||game.exiled.find(u=>u.id===+id);}
function label(id){const u=unit(id);return id==='none'?tr('不选第二个目标','No second target'):u?game.c.cards[u.key].short+' #'+id:'#'+id;}
function preview(id){const u=unit(id);if(!u)return;previewKey=u.key;previewId=u.id;renderPreview();if($('triggerDialog').open)$('triggerPreview').textContent=game.c.cards[u.key].name+'：'+game.c.cards[u.key].text;}
function describe(select){
 if(select.id.startsWith('abilityTarget')){const n=+select.id.slice(13),u=game.sourceOnField(inspected);return u?{code:u.key+n,options:game.abilityTargets(u,n),valueKey:'id',key:'ability:'+u.id+':'+n}:null;}
 const prefix=select.id.startsWith('triggerTarget')?'triggerTarget':'choiceTarget';
 const c=game.choices.find(c=>c.id===+select.id.slice(prefix.length));return c?{code:c.code,options:symmetric(game.choiceOptions(c)),valueKey:'value',key:prefix+':'+c.id}:null;
}
function decorate(select){
 const info=describe(select);if(!info)return;
 const fields=stages(info.code,info.options);if(!fields.length)return;
 const signature=JSON.stringify([info.options,game.turn]);let host=select.nextElementSibling;
 if(!host?.classList.contains('step-picker')){host=document.createElement('fieldset');host.className='step-picker';select.after(host);}
 select.hidden=true;select.setAttribute('aria-hidden','true');
 const draft=normalize(info.options,fields,drafts.get(info.key)||[]);drafts.set(info.key,draft);
 if(host.dataset.signature===signature&&host.dataset.draft===JSON.stringify(draft))return;
 host.dataset.signature=signature;host.dataset.draft=JSON.stringify(draft);
 host.innerHTML='<legend>'+tr('分步选择 · 确认发动前不支付代价','Step-by-step · costs are paid only on confirmation')+'</legend>';
 fields.forEach(([key,zh,english],i)=>{
  const wrap=document.createElement('label');wrap.textContent=(i+1)+'. '+(en?english:zh);const picker=document.createElement('select');picker.dataset.stepIndex=i;picker.dataset.stepFor=select.id;
  picker.add(new Option(tr('请选择…','Choose…'),''));picker.disabled=i>draft.length;
  if(!picker.disabled){const unique=new Map(candidates(info.options,fields,draft,i).map(o=>[part(o,key),o]));for(const value of unique.keys())picker.add(new Option(label(value),value));}
  picker.value=draft[i]||'';wrap.append(picker);host.append(wrap);
  picker.onchange=()=>{const next=draft.slice(0,i);if(picker.value)next.push(picker.value);drafts.set(info.key,next);host.dataset.signature='';decorate(select);preview(picker.value);updateGuards();};
 });
 const picked=resolve(info.options,fields,draft);select.value=picked?String(picked[info.valueKey]):'';
 if(picked){if(select.id.startsWith('choiceTarget'))chosenSearch.set(+select.id.slice(12),picked.value);}
 else if(select.id.startsWith('choiceTarget'))chosenSearch.delete(+select.id.slice(12));
 host.dataset.draft=JSON.stringify(draft);
}
function incomplete(select){return select?.hidden&&select.nextElementSibling?.classList.contains('step-picker')&&!select.value;}
function updateTriggerUsage(){
 const request=game.triggerRequest;
 if(!request)return;
 const entries=game.choices.filter(c=>request.ids.includes(c.id)&&c.data?.oncePerName)
  .map(c=>({input:$('triggerUse'+c.id),key:game.controlUsage(c)}))
  .filter(entry=>entry.input);
 const selected=new Set(entries.filter(entry=>entry.input.checked).map(entry=>entry.key));
 for(const {input,key} of entries){
  const blocked=!input.checked&&selected.has(key);
  input.disabled=blocked;
  const label=input.closest('label');
  let note=label.querySelector('.trigger-usage-note');
  if(blocked&&!note){
   note=document.createElement('small');
   note.className='trigger-usage-note';
   note.textContent='同名效果每回合只能发动一次。取消另一张的勾选后可改选这张。';
   label.append(document.createTextNode(' '),note);
  }
  if(note)note.hidden=!blocked;
 }
}
function updateGuards(){
 updateTriggerUsage();
 for(const button of document.querySelectorAll('[data-choice],[data-ability]')){
  const select=button.dataset.choice?$('choiceTarget'+button.dataset.choice):$('abilityTarget'+button.dataset.ability);
  const blocked=(!game.running&&!planning)||game.ended||game.c.aiVsAi||!!demo||!!tutorial;
  button.disabled=blocked||incomplete(select);
 }
 const r=game.triggerRequest;
 if(r)$('triggerConfirm').disabled=r.ids.some(id=>$('triggerUse'+id)?.checked&&incomplete($('triggerTarget'+id)));
 else $('triggerConfirm').disabled=false;
 if(r)$('triggerSkip').disabled=r.ids.some(id=>game.choices.find(c=>c.id===id)?.data?.required&&incomplete($('triggerTarget'+id)));
}
function enhance(){
 if(!planning&&game!==epochGame&&game.now<=epochNow){drafts.clear();recalls.clear();}
 epochGame=game;epochNow=game.now;
 for(const select of document.querySelectorAll('select[id^="choiceTarget"],select[id^="triggerTarget"],select[id^="abilityTarget"]'))decorate(select);
 updateGuards();
}
const originalRender=render;render=function(){originalRender();enhance();};
document.addEventListener('change',e=>{if(e.target.id?.startsWith('triggerUse'))updateGuards();});
// Recall chooses actual inscription costs, not a preselected cost/target combination.
api.recallHTML=function(source,disabled){
 const options=game.recallOptions(side),marks=game.p[side].hand.filter(u=>['ember','echo'].includes(u.key));
 let d=recalls.get(source.id)||{zone:'',costs:[],target:''};
 if(!options.some(t=>t.zone===d.zone))d={zone:'',costs:[],target:''};
 d.costs=d.costs.filter(id=>marks.some(u=>String(u.id)===id));
 if(!options.some(t=>t.zone===d.zone&&String(t.id)===d.target))d.target='';recalls.set(source.id,d);
 const select=(role,title,items,value,locked)=>'<label>'+title+'<select data-recall-step="'+role+'" data-recall-source="'+source.id+'" '+(locked?'disabled':'')+'><option value="">'+tr('请选择…','Choose…')+'</option>'+items.map(([v,text])=>'<option value="'+v+'" '+(String(v)===value?'selected':'')+'>'+escape(text)+'</option>').join('')+'</select></label>';
 let html='<fieldset class="recall-steps step-picker"><legend>'+game.c.cards[source.key].short+tr(' · 分步回收',' · Recall steps')+'</legend>';
 html+=select('zone',tr('1. 从哪个区域回收','1. Recovery zone'),[...new Set(options.map(t=>t.zone))].map(z=>[z,z==='grave'?tr('墓地：支付1张铭文','Graveyard: pay 1 Inscription'):tr('除外：支付2张铭文','Banish: pay 2 Inscriptions')]),d.zone,disabled);
 const count=d.zone==='exiled'?2:1;
 for(let i=0;i<count;i++)html+=select('cost'+i,tr('2. 送墓的铭文','2. Inscription to pay')+(count===2?' '+(i+1):''),marks.filter(u=>!d.costs.slice(0,i).includes(String(u.id))).map(u=>[u.id,label(u.id)]),d.costs[i]||'',disabled||!d.zone||i>d.costs.length);
 html+=select('target',tr('3. 回收的怪物','3. Monster to recover'),options.filter(t=>t.zone===d.zone).map(t=>[t.id,label(t.id)]),d.target,disabled||d.costs.length!==count);
 const ready=d.zone&&d.costs.length===count&&d.target&&side===game.active;
 return html+'<p class="quiet">'+tr('选完后统一确认。修改或取消选择不会送墓任何牌。','Confirm once all steps are selected. Changing a selection pays no cost.')+'</p><button data-recall-confirm="'+source.id+'" '+(disabled||!ready?'disabled':'')+'>'+tr('确认支付并部署','Confirm payment and deploy')+'</button></fieldset>';
};
document.addEventListener('change',e=>{
 const el=e.target;if(!el.dataset.recallStep)return;const id=+el.dataset.recallSource,d=recalls.get(id),role=el.dataset.recallStep;if(!d)return;
 if(role==='zone'){d.zone=el.value;d.costs=[];d.target='';}
 else if(role.startsWith('cost')){const i=+role.slice(4);d.costs=d.costs.slice(0,i);if(el.value)d.costs.push(el.value);d.target='';preview(el.value);}
 else {d.target=el.value;preview(el.value);}renderHandActions();
});
document.addEventListener('click',e=>{const b=e.target.closest('[data-recall-confirm]');if(!b)return;
 e.preventDefault();e.stopPropagation();if(b.disabled)return;
 const id=+b.dataset.recallConfirm,d=recalls.get(id),t=d&&game.recallOptions(side).find(t=>t.zone===d.zone&&String(t.id)===d.target);
 if(t&&issue('play',side,id,{...t,costIds:d.costs.map(Number)})){recalls.delete(id);notice(tr('已确认回收与代价。','Recovery and payment confirmed.'));}else notice(tr('目标或代价已变化，请重新选择。','Targets or costs changed. Please choose again.'));render();
},true);
// Visible, searchable per-card debug controls; numeric edits can be applied while paused.
const details=$('cardSettings').closest('details');details.id='cardDebugSection';details.querySelector('summary').textContent=tr('卡牌数值与配比 · ','Card stats and counts · ')+Object.keys(CARDS).length;
const tools=document.createElement('div');tools.className='card-debug-tools';tools.innerHTML='<input id="cardDebugSearch" placeholder="'+tr('搜索卡名或效果','Search card name or effect')+'"><button type="button" id="applyCardStatsNow">'+tr('应用卡牌数值 · 保留当前对局','Apply card stats · keep current match')+'</button><p>'+tr('部署时间、攻击、生命对所有卡组生效；张数只对自定义配比生效。应用当前对局会按差值调整场上属性，保留已受伤害与强化，当前生命最低为1；部署时间保留已等待时长，归零后恢复计时才结算。','Stats affect every deck; counts affect only the custom preset. Live edits preserve buffs and damage taken (minimum 1 HP). Deployment edits preserve elapsed time; completed timers resolve on resume.')+'</p><p id="cardDebugStatus" role="status"></p>';
details.insertBefore(tools,$('cardSettings'));
const open=document.createElement('button');open.id='openCardDebug';open.textContent=tr('卡牌数值调试','Card stat debug');$('openSettings').after(open);
open.onclick=()=>{$('openSettings').onclick();details.open=true;details.scrollIntoView({block:'start'});$('cardDebugSearch').focus();};
$('cardDebugSearch').oninput=()=>{const q=$('cardDebugSearch').value.toLowerCase().trim();for(const el of $('cardSettings').children){const id=el.querySelector('[data-card]')?.dataset.card,d=game.c.cards[id];el.hidden=!!q&&!((d?.name||'')+' '+(d?.text||'')).toLowerCase().includes(q);}};
$('applyCardStatsNow').onclick=()=>{
 const status=$('cardDebugStatus');try{
  if(tutorial||demo)throw Error(tr('请先退出教程或演示。','Exit the tutorial or demo first.'));
  if(game.ended)throw Error(tr('对局已经结束，请使用应用并重开。','The match has ended. Apply and restart instead.'));
  if(planning?.actions.length)throw Error(tr('请先执行或清空预操作，再应用当前对局数值。','Execute or clear your tactical plan before applying live stats.'));
  const patch={};for(const el of document.querySelectorAll('[data-card][data-key]')){validateSetting(el);(patch[el.dataset.card]??={})[el.dataset.key]=Number(el.value);}
  const normalized=config({...game.c,cards:patch}),values={};for(const key of Object.keys(patch))values[key]=Object.fromEntries(Object.keys(patch[key]).map(k=>[k,normalized.cards[key][k]]));
  for(const g of new Set([game,...(planning?[planning.live,planning.preview]:[])])){g.running=false;applyStats(g,values);}
  playerStorage.setItem('worldwalker-bilingual-config',JSON.stringify(game.c));
  const localKey=en?'timepact-simple-turnbased-en-config':'timepact-turnbased-snowline-v2-config';playerStorage.setItem(localKey,JSON.stringify(game.c));
  if(game.campaignId&&parent.parent.campaignBattleRules)parent.parent.campaignBattleRules={...parent.parent.campaignBattleRules,cards:structuredClone(game.c.cards)};
  handKey='';panelKey='';status.textContent=tr('已应用并保存。当前对局保持暂停；卡组张数未改变。','Applied and saved. Match remains paused; deck counts are unchanged.');render();
 }catch(e){status.textContent=e.message;}
};
enhance();
})(typeof window!=='undefined'?window:globalThis);
