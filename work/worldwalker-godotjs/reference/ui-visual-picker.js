(function(){
'use strict';
// Visual selection is presentation only; the engine validates the final atomic action.
const en=document.documentElement.lang.startsWith('en'),t=(a,b)=>en?b:a;
const h=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const lookup=id=>game.locate(+id)||(()=>{const u=game.exiled.find(u=>u.id===+id);return u?{u,zone:'exiled'}:null;})();
const names={board:t('场上','Field'),hand:t('手牌','Hand'),deck:t('牌组','Deck'),grave:t('墓地','Graveyard'),exiled:t('除外区','Banished')};
let session=null,passing=false;
const box=document.createElement('section');box.id='visualPicker';box.hidden=true;box.setAttribute('aria-label',t('卡牌选择','Card selection'));document.body.append(box);
const nav=document.createElement('div');nav.className='zone-browser';nav.innerHTML=['deck','grave','exiled'].map(z=>'<button data-zone-view="'+z+'">'+names[z]+'</button>').join('');$('handTitle').parentElement.append(nav);
const noCard=new Set(['bloodkindlevanguard2','imp3','demon2','scribe2','arbiter2','veteran3','understudy1','tomorrow1','contract2','monument1']);
function spec(select){
 const ability=select.id.startsWith('abilityTarget'),prefix=select.id.startsWith('triggerTarget')?'triggerTarget':'choiceTarget';
 const c=ability?null:game.choices.find(c=>c.id===+select.id.slice(prefix.length)),n=ability?+select.id.slice(13):null,u=ability?game.sourceOnField(inspected):null;
 if(!c&&!u)return null;
 const options=CardUX.symmetric(c?game.choiceOptions(c):game.abilityTargets(u,n)),code=c?.code||u.key+n,valueKey=c?'value':'id';
 let fields=CardUX.stages(code,options);
 if(c?.data?.selectedDraft){
  const d=c.data,n=(d.picks?.length||0)+1;
  const prompt={
   emptyinvitation1:['选送墓怪物（最多两只）','Choose up to two monsters to mill'],
   finalverse1:['选献祭怪物（最多两只）','Choose up to two monsters to sacrifice'],
   reverseseating1:['选从除外区部署的怪物','Choose a banished monster to deploy'],
   fullsortie1:['选加急部署的怪物','Choose a monster to deploy in 3s'],
   rallyhorn1:['选从牌组部署的雪线怪物','Choose a Snowline monster from the deck'],
   keepbreath1:d.hostId?['选洗回的除外卡（最多五张）','Choose up to five banished cards to shuffle back']:['选回手的烬契怪物','Choose an Emberpact monster to return'],
   thresholdkeeper1:d.costId?['选择要保护的烬契怪兽','Choose the Emberpact monster to protect']:['选除外的烬契魔法','Choose an Emberpact spell to banish'],
   lastchair1:d.slot===undefined?['选择要封存的空格','Choose an empty slot to seal']:['选要回手的敌怪','Choose an enemy monster to return'],
   deckindex1:['选择要洗进牌组的手牌','Choose a hand card to shuffle into the deck'],
   fate1:['公开指定下一次补牌','Reveal the card for your next scheduled draw']
  }[code]||['选择卡牌','Choose a card'];
  fields=[['value',prompt[0]+(d.picks?.length?' · '+n:''),prompt[1]+(d.picks?.length?' · '+n:'')]];
 }
 if(!fields.length)fields=[[valueKey,t('选择目标或效果','Choose a target or effect'),t('选择目标或效果','Choose a target or effect')]];
 return {id:select.id,c,n,u,options,code,valueKey,fields,title:game.c.cards[c?.key||u.key].short};
}
function clearMarks(){document.querySelectorAll('.vp-eligible,.vp-picked').forEach(e=>e.classList.remove('vp-eligible','vp-picked'));document.body.classList.remove('vp-selecting');}
function end(){const s=session;session=null;box.hidden=true;clearMarks();if(s&&game===s.game){game.running=s.running;last=performance.now();}return s;}
function cancel(){end();render();}
function begin(tasks,done){if(session)end();session={game,running:game.running,tasks,index:0,draft:[],done,history:[]};game.running=false;for(const d of document.querySelectorAll('dialog[open]'))d.close();selected=null;draw();}
function titleFor(task){return task.title+' · '+(en?task.fields[session.draft.length][2]:task.fields[session.draft.length][1]);}
function available(task,draft,step){return task.multi?task.options.filter(o=>!draft.includes(String(o.id))):CardUX.candidates(task.options,task.fields,draft,step);}
function draw(){
 if(!session)return;clearMarks();const s=session,task=s.tasks[s.index];box.hidden=false;
 const step=s.draft.length,field=task.fields[step][0],opts=available(task,s.draft,step);
 const values=[...new Set(opts.map(o=>CardUX.part?CardUX.part(o,field):o[field]===undefined?'none':String(o[field])))];
 const cards=values.map(v=>{const o=opts.find(o=>(o[field]===undefined?'none':String(o[field]))===v),loc=!noCard.has(task.code)&&v!=='none'?lookup(v):null;return {v,o,loc};});
 const fieldCards=cards.filter(x=>x.loc?.zone==='board');
 box.innerHTML='<header><div><small>'+t('效果选择 · 时间冻结','EFFECT SELECTION · PAUSED')+'　'+(step+1)+' / '+task.fields.length+'</small><h3>'+h(titleFor(task))+'</h3></div><button data-vp-cancel aria-label="'+t('取消','Cancel')+'">×</button></header><p class="vp-hint">'+(fieldCards.length?t('点击战场上发光的卡牌。','Click a highlighted card on the battlefield.'):t('点击一张卡牌继续；滚轮或拖动可浏览。','Click a card to continue; scroll or drag to browse.'))+'</p><div class="vp-tabs"></div><div class="vp-cards"></div><p class="vp-detail" aria-live="polite"></p><footer><button data-vp-back '+(!step&&!s.index?'disabled':'')+'>'+t('上一步','Back')+'</button><span>'+t('选齐后统一提交；取消不扣代价','All choices submit together; cancel pays no cost')+'</span></footer>';
 document.body.classList.add('vp-selecting');
 for(const x of fieldCards){const el=document.querySelector('.slot[data-id="'+x.v+'"]');if(el)el.classList.add('vp-eligible');}
 for(const id of s.draft){document.querySelector('.slot[data-id="'+id+'"]')?.classList.add('vp-picked');}
 const off=cards.filter(x=>x.loc?.zone!=='board'),zones=[...new Set(off.map(x=>x.loc?.zone||'effect'))];
 const tabs=box.querySelector('.vp-tabs'),tray=box.querySelector('.vp-cards');
 const show=z=>{tabs.querySelectorAll('button').forEach(b=>b.classList.toggle('active',b.dataset.tab===z));tray.innerHTML=off.filter(x=>(x.loc?.zone||'effect')===z).map(x=>x.loc?card(x.loc.u,x.v,x.loc.zone):'<button class="vp-option" data-vp-value="'+h(x.v)+'">'+h(x.v==='none'?t('不选第二个目标','No second target'):x.o.label||x.v)+'</button>').join('');};
 tabs.innerHTML=zones.map(z=>'<button data-tab="'+z+'">'+(names[z]||t('效果选项','Options'))+'</button>').join('');tabs.onclick=e=>{const b=e.target.closest('[data-tab]');if(b)show(b.dataset.tab);};if(zones.length)show(zones[0]);tray.hidden=!off.length;
 box.classList.toggle('field-only',!off.length);attachScroll(tray);
}
function card(u,value,zone){const d=game.c.cards[u.key];return '<button class="vp-card '+(d.kind==='unit'?'monster':'magic')+'" data-vp-value="'+h(value)+'" data-vp-card="'+u.id+'"><strong>'+h(d.short)+'</strong><div class="vp-art cardArt art-'+u.key+'" data-art-faction="'+h(d.faction||'')+'"></div><div class="vp-stats">'+d.deploy+'s　'+(d.kind==='unit'?'⚔ '+d.atk+'　♥ '+d.hp:'✦')+'</div><small>'+h(names[zone])+'</small></button>';}
function choose(value){
 const s=session;if(!s||s.browse)return;const task=s.tasks[s.index],step=s.draft.length,key=task.fields[step][0];
 if(!available(task,s.draft,step).some(o=>(o[key]===undefined?'none':String(o[key]))===value))return;
 s.draft.push(value);const loc=lookup(value);if(loc){previewKey=loc.u.key;previewId=loc.u.id;renderPreview();}
 if(s.draft.length<task.fields.length){const nextKey=task.fields[s.draft.length][0],nextOptions=available(task,s.draft,s.draft.length);if(nextOptions.length&&nextOptions.every(o=>o[nextKey]===undefined)){choose('none');return;}draw();return;}
 const result=task.multi?{ids:s.draft.map(Number)}:CardUX.resolve(task.options,task.fields,s.draft);if(!result){cancel();return;}
 s.history[s.index]={draft:[...s.draft],result};s.index++;s.draft=[];
 if(s.index<s.tasks.length){draw();return;}
 const results=s.history.map(x=>x.result);end();s.done(results);render();
}
function attachScroll(el){
 el.onwheel=e=>{if(el.scrollWidth<=el.clientWidth)return;e.preventDefault();el.scrollLeft+=e.deltaY+e.deltaX;};
 let drag=null,suppress=false;
 el.onpointerdown=e=>{if(e.button!==0)return;drag={x:e.clientX,left:el.scrollLeft,moved:false};};
 el.onpointermove=e=>{if(!drag)return;const dx=e.clientX-drag.x;if(Math.abs(dx)>6){drag.moved=true;el.scrollLeft=drag.left-dx;}};
 el.onpointerup=()=>{suppress=!!drag?.moved;drag=null;};el.onpointerleave=()=>{drag=null;};
 el.addEventListener('click',e=>{if(suppress){e.preventDefault();e.stopPropagation();suppress=false;}},true);
}
box.onclick=e=>{if(e.target.closest('[data-vp-cancel]'))return cancel();if(e.target.closest('[data-vp-back]')){if(session.draft.length)session.draft.pop();else if(session.index){session.index--;session.draft=session.history[session.index].draft.slice(0,-1);session.history.length=session.index;}draw();return;}const b=e.target.closest('[data-vp-value]');if(b){if(session?.browse){showDetail(b.dataset.vpCard);return;}choose(b.dataset.vpValue);}};
function showDetail(id){const loc=lookup(id);if(!loc)return;previewKey=loc.u.key;previewId=loc.u.id;renderPreview();box.querySelector('.vp-detail').textContent=game.c.cards[loc.u.key].text;}
box.onpointerover=e=>{const b=e.target.closest('[data-vp-card]');if(b)showDetail(b.dataset.vpCard);};
box.onfocusin=box.onpointerover;
function launch(select,done){const task=spec(select);if(task?.options.length)begin([task],r=>done(r[0][task.valueKey]));}
CardUX.recallHTML=function(source,disabled){return '<button data-vp-recall="'+source.id+'" '+(disabled||side!==game.active?'disabled':'')+'>'+h(game.c.cards[source.key].short)+' · '+t('选择回收与代价','Choose recovery and cost')+'</button>';};
const oldReignite=renderReigniteActions;
renderReigniteActions=function(disabled){const holder=document.createElement('div');holder.innerHTML=oldReignite(disabled);for(const group of holder.querySelectorAll('.recyclePicker')){const b=group.querySelector('[data-recycle-activate]');if(b){const id=+b.dataset.recycleActivate;group.innerHTML='<button data-vp-recycle="'+id+'" '+(disabled||game.reigniteOptions(side,id).length<5?'disabled':'')+'>'+t('余火再燃② · 选择五张除外卡','Rekindle ② · Select five banished cards')+'</button>';}}return holder.innerHTML;};
function recall(id){
 const targets=game.recallOptions(side),marks=game.p[side].hand.filter(u=>['ember','echo'].includes(u.key));
 const options=targets.flatMap(target=>marks.flatMap(a=>target.zone==='grave'?[{targetId:target.id,cost1:a.id,zone:target.zone,cost2:undefined}]:marks.filter(b=>b.id!==a.id).map(b=>({targetId:target.id,cost1:a.id,cost2:b.id,zone:target.zone}))));
 if(!options.length)return;
 const fields=[['targetId','选择回收的怪物','Choose a monster to recover'],['cost1','选择送墓的铭文','Choose an Inscription to pay'],['cost2','除外回收：选择第二张铭文（墓地回收无需支付）','Banished recovery: second Inscription (none for graveyard)']];
 begin([{options,fields,code:'recall',title:game.c.cards.recall.short}],r=>{const o=r[0],costIds=[o.cost1,...(o.cost2===undefined?[]:[o.cost2])];notice(issue('play',side,id,{id:o.targetId,zone:o.zone,costIds})?t('已支付代价并部署。','Cost paid and card deployed.'):t('条件已变化。','Conditions have changed.'));});
}
let fieldPress=null,fieldClick=null;
// Freeze board DOM between press and release; the normal drag listener is bypassed.
document.addEventListener('pointerdown',e=>{if(session&&!box.contains(e.target)){e.stopImmediatePropagation();if(e.button!==0)return;const b=e.target.closest('.slot.vp-eligible[data-id]');pressing=true;fieldPress=b?{id:b.dataset.id,x:e.clientX,y:e.clientY,pointer:e.pointerId}:null;}},true);
document.addEventListener('pointerup',e=>{if(!session||box.contains(e.target)&&!fieldPress)return;const p=fieldPress;fieldPress=null;pressing=false;e.stopImmediatePropagation();if(p&&p.pointer===e.pointerId&&Math.hypot(e.clientX-p.x,e.clientY-p.y)<10&&e.target.closest('.slot[data-id]')?.dataset.id===p.id){fieldClick={id:p.id,until:performance.now()+400};choose(p.id);}else render();},true);
document.addEventListener('pointercancel',()=>{fieldPress=null;pressing=false;},true);
document.addEventListener('click',e=>{
 if(passing)return;
 if(fieldClick&&performance.now()<fieldClick.until&&e.target.closest('.slot[data-id]')?.dataset.id===fieldClick.id){fieldClick=null;e.preventDefault();e.stopImmediatePropagation();return;}
 if(session&&!box.contains(e.target)){e.preventDefault();e.stopImmediatePropagation();const b=e.target.closest('.slot[data-id]');if(b&&!session.browse)choose(b.dataset.id);return;}
 const b=e.target.closest('button');if(!b||b.disabled)return;
 if(b.dataset.vpRecycle){e.preventDefault();e.stopImmediatePropagation();const id=+b.dataset.vpRecycle;begin([{title:game.c.cards.reignite.short,code:'recycle',options:game.reigniteOptions(side,id),multi:true,fields:Array.from({length:5},()=>['id','选择回到牌组的卡牌','Choose a card to return to the deck'])}],r=>notice(issue('graveAbility',side,id,2,r[0].ids)?t('效果已发动。','Effect activated.'):t('条件已变化。','Conditions have changed.')));return;}
 if(b.dataset.vpRecall){e.preventDefault();e.stopImmediatePropagation();recall(+b.dataset.vpRecall);return;}
 const ability=b.dataset.ability,choice=b.dataset.choice;
 const select=ability?$('abilityTarget'+ability):choice?$('choiceTarget'+choice):null;
 if(select){e.preventDefault();e.stopImmediatePropagation();const source=+b.dataset.source;launch(select,value=>{const ok=ability?issue('useAbility',side,source,+ability,+value):issue('choose',side,+choice,+value);notice(ok?t('效果已发动。','Effect activated.'):t('目标已失效，请重试。','Target is no longer valid.'));panelKey='';});return;}
 if(b.id==='triggerConfirm'||b.id==='triggerSkip'){
  const r=game.triggerRequest;if(!r)return;const ids=r.ids.filter(id=>b.id==='triggerSkip'?game.choices.find(c=>c.id===id)?.data?.required:$('triggerUse'+id)?.checked),tasks=ids.map(id=>spec($('triggerTarget'+id))).filter(Boolean);
  if(!tasks.length)return;e.preventDefault();e.stopImmediatePropagation();begin(tasks,results=>{if(!game.confirmTriggers(r.owner,results.map((o,i)=>({id:tasks[i].c.id,value:o.value}))))notice(t('选择不满足发动条件，请重选。','These effects cannot activate together. Please choose again.'));});return;
 }
 const v=b.dataset.visualSelect;if(v){e.preventDefault();e.stopImmediatePropagation();const s=$(v);launch(s,value=>{s.value=value;if(v.startsWith('choiceTarget'))chosenSearch.set(+v.slice(12),+value);});}
},true);
document.addEventListener('keydown',e=>{if(session){if(e.key==='Escape'){e.preventDefault();cancel();}e.stopImmediatePropagation();}},true);
// Keep existing engine pause semantics, and prevent response dialogs covering field targets.
const triggerRender=renderTriggerWindow;renderTriggerWindow=function(){if(!session)triggerRender();};
const oldRender=render;render=function(){oldRender();if(session){if(session.game!==game||game.ended){end();return;}game.running=false;for(const d of document.querySelectorAll('dialog[open]'))d.close();if(!session.browse){const task=session.tasks[session.index],i=session.draft.length,key=task.fields[i][0];for(const o of CardUX.candidates(task.options,task.fields,session.draft,i))document.querySelector('.slot[data-id="'+o[key]+'"]')?.classList.add('vp-eligible');}}refresh();};
function refresh(){
 for(const s of document.querySelectorAll('select[id^="choiceTarget"],select[id^="triggerTarget"],select[id^="abilityTarget"]')){s.hidden=true;const legacy=s.nextElementSibling;if(legacy?.classList.contains('step-picker'))legacy.hidden=true;}
 for(const b of document.querySelectorAll('[data-choice],[data-ability]'))b.disabled=(!game.running&&!planning&&!session)||game.ended||game.c.aiVsAi||!!demo||!!tutorial;
 $('triggerConfirm').disabled=false;$('triggerSkip').disabled=false;
}
nav.onclick=e=>{const z=e.target.closest('[data-zone-view]')?.dataset.zoneView;if(!z)return;if(session)end();session={browse:true,game,running:game.running};game.running=false;box.hidden=false;box.classList.remove('field-only');const units=z==='exiled'?game.exiled.filter(u=>u.owner===side):game.p[side][z];box.innerHTML='<header><h3>'+t('己方','Your')+' · '+names[z]+'　'+units.length+'</h3><button data-vp-cancel>×</button></header><p class="vp-hint">'+t('点击或悬停查看详情 · 滚轮 / 拖动浏览（牌组不显示抽牌顺序）','Click or hover for details · Scroll / drag (deck draw order is hidden)')+'</p><div class="vp-cards">'+[...units].sort((a,b)=>z==='deck'?a.key.localeCompare(b.key):0).map(u=>card(u,u.id,z)).join('')+'</div><p class="vp-detail"></p>';if(!units.length)box.querySelector('.vp-cards').textContent=t('这个区域没有卡牌。','No cards in this zone.');attachScroll(box.querySelector('.vp-cards'));};
refresh();
})();
