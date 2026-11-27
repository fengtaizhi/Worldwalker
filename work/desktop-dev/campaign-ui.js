const relicText=(zh,en)=>document.documentElement.lang.startsWith('en')?en:zh;
function relicCard(id,button=''){const d=WorldwalkerRelics.DATA[id],en=document.documentElement.lang.startsWith('en');return `<section class="relic-card"><div class="relic-symbol">${d.icon}</div><h3>${en?d.en:d.name}</h3>${d.stageTwo?`<small>${relicText('第二章及无尽模式','Chapter Two and Endless')}</small>`:''}<p>${en?d.english:d.text}</p>${button}</section>`;}
function relicChoices(){show(relicText('选择一件遗物','Choose one relic'),`<p>${relicText('本局持续生效，不占卡组，不会重复获得。','Lasts for this run. Does not occupy your deck. No duplicates.')}</p><div class="relic-grid">${(run.relicOffer||[]).map(k=>relicCard(k,`<button data-relic-claim="${k}">${relicText('同化这件遗物','Take relic')}</button>`)).join('')}</div><button data-relic-skip>${relicText('放弃遗物并继续','Skip and continue')}</button>`);}
WorldwalkerRelics.migrate(run);
const relicRenderBase=render;render=function(){relicRenderBase();
 let rack=$('relicRack');if(!rack){rack=document.createElement('section');rack.id='relicRack';document.querySelector('header').after(rack);}
 rack.hidden=run.phase==='battle'&&!mapLanding;
 rack.innerHTML=`<span>${relicText('旅程遗物','Run relics')}</span>`+run.relics.map(k=>`<button data-relic-detail="${k}">${WorldwalkerRelics.DATA[k].icon} ${relicText(WorldwalkerRelics.DATA[k].name,WorldwalkerRelics.DATA[k].en)}</button>`).join('')+`<button data-relic-catalog>${relicText('遗物图鉴','Relic catalogue')}</button>`;
 if(run.phase==='relic')$('story').innerHTML=`<h2>${relicText('尚未选择遗物','Choose your relic')}</h2><p>${relicText('先完成此次奖励，再继续探索。','Resolve this reward before moving on.')}</p><button data-relic-open>${relicText('选择遗物','Choose relic')}</button>`;
};
const relicPacksBase=packs;packs=function(shop=false){relicPacksBase(shop);if(shop){const list=C.relicStock(run);$('modalBody').insertAdjacentHTML('beforeend',`<h3>${relicText('行商遗物','Merchant relic')}</h3><div class="relic-grid">${list.map(x=>relicCard(x.id,`<button data-relic-buy="${x.id}" ${x.sold||run.relics.includes(x.id)||run.gold<x.price?'disabled':''}>${x.sold?relicText('已售出','Sold'):x.price+relicText(' 结晶',' crystals')}</button>`)).join('')||relicText('已收集全部可售遗物。','All available relics collected.')}</div>`);save();}};
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
 if(b.hasAttribute('data-relic-open'))relicChoices();
 if(b.dataset.relicDetail)show(relicText('旅程遗物','Run relic'),relicCard(b.dataset.relicDetail));
 if(b.hasAttribute('data-relic-catalog')){
  const sources=C.chestRelicsOnly
   ?relicText('宝箱最多给出三件遗物，可取一件。商店最多出售三件，每件60结晶。','Chests offer up to three relics and let you take one. Shops stock up to three relics at 60 crystals each.')
   :relicText('首场胜利、精英胜利及宝箱领取卡牌后，可从最多三件遗物中选一件。商店另售一件60结晶的遗物。','After card rewards from your first victory, elites and chests, choose from up to three relics. Shops also sell one relic for 60 crystals.');
  show(relicText('遗物图鉴','Relic catalogue'),`<p>${relicText('初始携带未熄的结点。','Start with Undying Node. ')}${sources} ${relicText('效果自动触发，每回合计次包含双方回合。','Effects trigger automatically; per-turn limits reset on either player’s turn.')}</p><div class="relic-grid">${Object.keys(WorldwalkerRelics.DATA).map(k=>relicCard(k)).join('')}</div>`);
 }
 if(b.hasAttribute('data-relic-claim')||b.hasAttribute('data-relic-skip')){C.claimRelic(run,b.dataset.relicClaim||null);$('modal').close();save();render();}
 if(b.dataset.relicBuy){try{C.buyRelic(run,b.dataset.relicBuy);save();render();packs(true);}catch(err){toast(err.message);}}
 if(b.dataset.claim!==undefined&&run.phase==='relic')relicChoices();
});
// Developer controls affect the run only; never alter duel/card configuration.
window.setRunRelics=function(ids){if(run.phase==='battle')throw Error('请先结束当前战斗 / Finish the battle first');run.relics=WorldwalkerRelics.normalize(ids);save();render();};
window.getRunRelics=()=>[...run.relics];
render();save();
