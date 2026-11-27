function campPreviewIds(){
 if(run.mode==='endless')return [];
 const starts=run.phase==='map'||run.phase==='relic' ? run.frontier : C.node(run.current,run)?.next||[];
 const nearest=starts.map(id=>C.nextCamp(run,[id])?.node.id).filter(Boolean);
 return [...new Set(nearest)];
}
const prepText=(zh,en)=>document.documentElement.lang.startsWith('en')?en:zh;
function campHint(starts){
 const next=C.nextCamp(run,starts);
 if(!next)return prepText('这条路上没有后续编组点。','No further deck camp on this route.');
 const {node,steps}=next;
 return prepText(`最快再走 ${steps} 个地点可编组`,`Deck camp in ${steps} stop${steps===1?'':'s'} on the shortest route`)
  + ` <button type="button" data-locate-camp="${esc(node.id)}">${prepText('地图定位','Locate on map')}</button>`;
}
const preparedRender=render;
render=function(){
 preparedRender();
 if(run.mode!=='endless')$('resources').insertAdjacentHTML('beforeend',
  `<br><b>${prepText('重组碎片','Reassembly fragments')} ${C.fragments(run)}</b>`);
 if(run.mode==='endless'||run.phase!=='map'||!run.frontier.length)return;
 const routes=run.frontier.map(id=>`<li>${esc(campaignWaypointLabel(C.node(id,run)))} · ${campHint([id])}</li>`).join('');
 $('story').insertAdjacentHTML('beforeend',`<section class="camp-hints"><strong>${prepText('各支路的编组机会','Deck camps by route')}</strong><ul>${routes}</ul></section>`);
};
const preparedPacks=packs;
packs=function(shop=false){
 preparedPacks(shop);
 if(shop||run.phase!=='reward'||run.mode==='endless')return;
 const hint=campHint(C.node(run.current,run)?.next||[]);
 $('modalBody').insertAdjacentHTML('afterbegin',`<p class="pack-preparation">${hint}</p>`);
};
const fragmentEditor=editor;
editor=function(readonly=false){
 fragmentEditor(readonly);
 if(run.mode==='endless')return;
 const body=$('modalBody'),count=C.fragments(run);
 if(!readonly&&run.phase==='camp'){
  body.querySelector('.editor-actions')?.insertAdjacentHTML('beforeend',
   `<button type="button" data-skip-camp>${prepText('跳过编组 · 拿 1 个碎片','Skip camp · gain 1 fragment')}</button>`);
 }else if(readonly&&run.phase==='map'){
  body.querySelector('p').textContent=prepText('可在编组点调牌，也可在地图上消耗碎片或收藏牌重组。','Edit at a deck camp, or rebuild on the map using fragments or cards.');
  body.insertAdjacentHTML('afterbegin',`<p>${prepText('重组碎片','Reassembly fragments')} ${count} ·
   <button type="button" data-fragment-edit ${count<2?'disabled':''}>${prepText('使用 2 个碎片远程编组','Rebuild for 2 fragments')}</button>
   <button type="button" data-burn-edit ${C.canBurnRebuild(run)?'':'disabled'}>${prepText('烧牌重组','Burn cards to rebuild')}</button>
   <small>${(run.burnRebuildChapters||[]).includes(run.chapter||1)?prepText('本章已使用','Used this chapter'):
    run.collection.length<16?prepText('需要至少 16 张收藏牌','Requires 16 cards in your collection'):
    prepText(`本章一次 · 烧 ${C.burnRebuildCost(run)} 张收藏牌`,`Once this chapter · Burn ${C.burnRebuildCost(run)} collection cards`)}</small></p>`);
 }else if(draft?.burn){
  $('modalTitle').textContent=prepText('烧牌重组','Burn cards to rebuild');
  const burn=draft.burn;
  body.querySelector('p').textContent=prepText(`已预留 ${burn.cost} 张收藏牌。保存实际改动时永久移除。`,`${burn.cost} collection cards reserved. They are permanently removed when you save a changed deck.`);
  const saveButton=body.querySelector('[data-action="saveDeck"]');
  if(saveButton){
   saveButton.textContent=prepText('确认烧牌并保存','Confirm burn and save');
   if(JSON.stringify([...draft.deck].sort())===JSON.stringify([...run.deck].sort()))saveButton.disabled=true;
  }
 }else if(draft?.remote){
  $('modalTitle').textContent=prepText('远程编组','Remote deck rebuild');
  body.querySelector('p').textContent=prepText('保存实际变更时扣除 2 个碎片。','Saving a changed deck spends 2 fragments.');
  const saveButton=body.querySelector('[data-action="saveDeck"]');
  if(saveButton)saveButton.textContent=prepText('保存并消耗 2 个碎片','Save and spend 2 fragments');
 }
};
function commitCampaignDeck(){
 if(draft.burn){
  C.editByBurn(run,draft.deck,draft.collection,draft.burn.cost,draft.burn.cards);
  toast(prepText('已烧牌并完成重组。','Cards burned and deck rebuilt.'));
 }else if(draft.remote){
  const changed=C.editByFragments(run,draft.deck,draft.collection);
  if(changed)toast(prepText('已用 2 个碎片完成编组。','Deck rebuilt for 2 fragments.'));
 }else C.edit(run,draft.deck,draft.collection);
}
function showBurnPicker(burn){
 const owned=counts(run.collection),selected=new Map(counts(burn.cards));
 const total=burn.cards.length;
 const rows=owned.map(([key,count])=>{
  const marked=selected.get(key)||0;
  return `<div class="edit-row"><div><b>${esc(CARD_DATA[key].short||CARD_DATA[key].name)}</b>
   <p>${prepText('烧牌','Burn')} ${marked} / ${count} · ${prepText('保留','Keep')} ${count-marked}</p></div>
   <span><button type="button" data-burn-minus="${esc(key)}" aria-label="${prepText('减少','Select one fewer')} ${esc(CARD_DATA[key].short)}" ${marked?'':'disabled'}>−</button>
   <button type="button" data-burn-plus="${esc(key)}" aria-label="${prepText('增加','Select one more')} ${esc(CARD_DATA[key].short)}" ${marked<count&&total<burn.cost?'':'disabled'}>＋</button></span></div>`;
 }).join('');
 const scroll=$('burnPickerList')?.scrollTop||0;
 show(prepText('选择要烧掉的收藏牌','Choose collection cards to burn'),
  `<p>${prepText(`已选 ${total} / ${burn.cost} · 烧完剩 ${run.collection.length-total} 张`,`Selected ${total} / ${burn.cost} · ${run.collection.length-total} cards remain`)}</p>
  <div class="edit-list" id="burnPickerList">${rows}</div>
  <div class="editor-actions"><button type="button" class="primary" data-burn-preview ${total===burn.cost?'':'disabled'}>${prepText('继续编组','Continue to deck editor')}</button>
  <button type="button" data-burn-cancel>${prepText('取消','Cancel')}</button></div>`);
 $('burnPickerList').scrollTop=scroll;
}
let burnSelection=null;
document.addEventListener('click',event=>{
 const button=event.target.closest('button');
 if(button?.hasAttribute('data-burn-edit')&&C.canBurnRebuild(run)){
  burnSelection={cost:C.burnRebuildCost(run),cards:[]};showBurnPicker(burnSelection);
 }
 if(burnSelection&&button?.dataset.burnPlus){
  const key=button.dataset.burnPlus;
  if(burnSelection.cards.length<burnSelection.cost&&burnSelection.cards.filter(card=>card===key).length<run.collection.filter(card=>card===key).length)
   burnSelection.cards.push(key);
  showBurnPicker(burnSelection);
  [...$('burnPickerList').querySelectorAll('[data-burn-plus]')].find(b=>b.dataset.burnPlus===key)?.focus({preventScroll:true});
 }
 if(burnSelection&&button?.dataset.burnMinus){
  const key=button.dataset.burnMinus,index=burnSelection.cards.indexOf(key);
  if(index>=0)burnSelection.cards.splice(index,1);
  showBurnPicker(burnSelection);
  [...$('burnPickerList').querySelectorAll('[data-burn-minus]')].find(b=>b.dataset.burnMinus===key)?.focus({preventScroll:true});
 }
 if(burnSelection&&button?.hasAttribute('data-burn-preview')){
  const burn=burnSelection;
  try{
   const collection=C.reserveAfterBurn(run,burn.cost,burn.cards);
   draft={deck:[...run.deck],collection,burn};
   burnSelection=null;editor();
  }catch(error){toast(error.message);}
 }
 if(button?.hasAttribute('data-burn-cancel')){
  burnSelection=null;draft=null;editor(true);
 }
 if(button?.hasAttribute('data-fragment-edit')&&run.mode!=='endless'&&run.phase==='map'&&C.fragments(run)>=2) {
  draft={deck:[...run.deck],collection:[...run.collection],remote:true};editor();
 }
 if(button?.hasAttribute('data-skip-camp')){
  try{C.skipCamp(run);draft=null;$('modal').close();save();render();toast(prepText('获得 1 个重组碎片。','Gained 1 reassembly fragment.'));}
  catch(error){toast(error.message);}
 }
 if(button?.dataset.locateCamp){
  $('modal').close();
  const svg=$('map'),marker=[...svg.querySelectorAll('[data-node]')].find(el=>el.dataset.node===button.dataset.locateCamp);
  marker?.scrollIntoView({block:'nearest',inline:'center'});
 }
});
$('modal').addEventListener('close',()=>{
 burnSelection=null;
 if(draft?.burn)draft=null;
});
render();
