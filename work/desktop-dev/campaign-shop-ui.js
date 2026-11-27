const rewardPacks=packs;
packs=function(shop=false){
 if(!shop)return rewardPacks();
 const cap=C.settings(run).deckMax;
 show(relicText('行商 · 单卡与遗物','Merchant · Cards and Relics'),`
  <p>${relicText('购买单张卡牌。卡组未满时直接加入，已满时进入本局收藏。','Buy individual cards. They join your deck if there is room, or your collection if it is full.')}</p>
  <p>${relicText('当前卡组','Current deck')} ${run.deck.length}/${cap} ·
   ${relicText('购买后加入','Purchases go to')} ${run.deck.length<cap?relicText('卡组','deck'):relicText('本局收藏','collection')}</p>
  <div class="packs merchant-cards">${C.stock(run).map((item,index)=>{
   const price=C.shopCardPrice?.(run,item)??item.price;
   return `
   <section class="pack">${item.cards.map(card).join('')}
   <button class="primary" data-buy="${index}" ${item.sold||run.gold<price?'disabled':''}>
    ${item.sold?relicText('已售出','Sold'):relicText(`购买 · ${price} 结晶`,`Buy · ${price} crystals`)}
   </button></section>`;
  }).join('')}</div>
  ${run.mode==='endless'?'':`<p class="pack-preparation">${campHint(C.node(run.current,run)?.next||[])}</p>`}
  <div class="actions"><button data-action="leaveShop">${relicText('离开行商 · 继续探索','Leave the merchant')}</button></div>`);
 save();
};
