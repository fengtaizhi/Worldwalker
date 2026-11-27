{
 const renderBase=render;
 render=function(){
  renderBase();
  if(run.phase!=='map')return;
  const marker=run.expansionRelics?.markedNode;
  const id=run.frontier.includes(focus)?focus:run.frontier[0];
  if(marker){
   const node=C.node(marker,run);
   if(node)$('story').insertAdjacentHTML('beforeend',`<p>${relicText('薄暮路标','Dusk Waymarker')} · ${esc(relicText(node.name,node.en||node.name))}</p>`);
  }
  if(C.canMarkRelicRoute(run,id))$('story').insertAdjacentHTML('beforeend',
   `<button data-relic-route="${esc(id)}">${relicText('用薄暮路标标记此战','Mark this battle with Dusk Waymarker')}</button>`);
 };
 const packsBase=packs;
 packs=function(shop=false){
  packsBase(shop);
  if(!shop)for(const claim of $('modalBody').querySelectorAll('[data-claim]')){
   const index=Number(claim.dataset.claim);
   if(C.canRerollRelicPacks(run,index))claim.insertAdjacentHTML('afterend',
    `<button data-relic-reroll="${index}">${relicText('动身前的便签 · 刷新此包','Departure Note · Refresh this pack')}</button>`);
  }
 };
 document.addEventListener('click',event=>{
  const button=event.target.closest('button');
  if(button?.dataset.relicRoute&&C.markRelicRoute(run,button.dataset.relicRoute)){save();render();}
  if(button?.hasAttribute('data-relic-reroll')&&C.rerollRelicPacks(run,Number(button.dataset.relicReroll))){save();packs();}
 });
 render();
}
