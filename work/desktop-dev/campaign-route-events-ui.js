const eventText=pair=>relicText(pair[0],pair[1]);
const routeEventRender=render;
render=function(){
 routeEventRender();
 const pending=(run.routePromises||[]).map(p=>{
  const event=C.routeEvents.events[p.source||p.kind];
  const detail=p.kind==='supply'?relicText(`还需胜利 ${p.remaining} 场`,`${p.remaining} wins remaining`):
   p.kind==='waypoint'?relicText('本章下一处织室','Next deck camp this chapter'):
   p.kind==='pledge'?relicText(`下一战 · ${CARD_DATA[p.card]?.short||p.card} 暂存`,`Next battle · ${CARD_DATA[p.card]?.short||p.card} set aside`):
   relicText('下一场战斗','Next battle');
  return event?`<li>${esc(eventText(event.name))} · ${esc(detail)}</li>`:'';
 }).join('');
 if(pending)$('resources').insertAdjacentHTML('beforeend',
  `<details class="route-promises"><summary>${relicText('待兑现的事件','Pending route events')} (${run.routePromises.length})</summary><ul>${pending}</ul></details>`);
 if(run.phase!=='routeEvent')return;
 const event=C.routeEvents.events[C.node(run.current,run).routeEvent];
 const cards=list=>[...new Set(list)].map(key=>`<option value="${esc(key)}">${esc(CARD_DATA[key].short)}</option>`).join('');
 const choices=event.choices.map((choice,index)=>{
  const available=C.routeEvents.canChoose(run,choice);
  const fromDeck=available&&(choice.swap||choice.copy||choice.remove)?`<label>${relicText('选择卡组牌','Choose a deck card')}
   <select data-route-deck>${cards(run.deck)}</select></label>`:'';
  const fromCollection=available&&(choice.swap||choice.sell)?`<label>${relicText('选择收藏牌','Choose a collection card')}
   <select data-route-collection>${cards(run.collection)}</select></label>`:'';
  const trim=available&&choice.trim?`<label>${relicText(`选择 ${C.routeEvents.trimCount(run)} 张要永久移除的牌（按住 Ctrl 可多选）`,`Select ${C.routeEvents.trimCount(run)} cards to remove permanently (hold Ctrl to select several)`)}
   <select multiple size="7" data-route-trim>${run.deck.map(key=>`<option value="${esc(key)}">${esc(CARD_DATA[key].short)}</option>`).join('')}</select></label>`:'';
  return `<div class="route-event-option">${fromDeck}${fromCollection}${trim}
   <button type="button" data-route-choice="${index}" ${available?'':'disabled'}>${esc(eventText(choice.text))}</button></div>`;
 }).join('');
 const anyChoice=C.routeEvents.anyChoice(run,event);
 $('story').innerHTML=`<span class="chapter">${relicText('路边事件','Route event')}</span>
  <h2>${esc(eventText(event.name))}</h2><p>${esc(eventText(event.story))}</p>
  <div class="chapter-actions route-event-choices">${choices}
  ${anyChoice?'':`<button type="button" data-route-choice="fallback">${relicText('无以为继，继续赶路','Nothing left to offer. Move on.')}</button>`}</div>`;
};
document.addEventListener('click',e=>{
 const button=e.target.closest('[data-route-choice]');
 if(!button)return;
 const selected=button.dataset.routeChoice;
 const option=button.closest('.route-event-option');
 const trimmed=[...option?.querySelector('[data-route-trim]')?.selectedOptions||[]].map(option=>option.value);
 if(selected==='fallback')toast(relicText('没有可支付的选项，只能空手离开。','No affordable option; you leave empty-handed.'));
 if(!C.routeEvents.choose(run,selected,option?.querySelector('[data-route-deck]')?.value,option?.querySelector('[data-route-collection]')?.value,trimmed)){
  toast(relicText('请检查所选卡牌和资源。换牌时，两张牌的名称须不同。','Check your card selections and resources. Swap cards must have different names.'));
  return;
 }
 save();
 render();
});
render();
