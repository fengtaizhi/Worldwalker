function installCampaignShop(C, cards, random) {
 const universal=['traveler','evacuate','tomorrow','sundial','lantern','pulse'];
 const counters=['warhunt','sinkline','nailedroad','leaveposition','gale'];
 const setups={
  meshling:({units})=>units.length>=6,
  borrowedshape:({units})=>units.filter(key=>cards[key].deploy>=7).length>=3,
  namescribe:({deck,has})=>deck.some(key=>cards[key].kind==='spell'&&has('time',key)),
  emptyinvitation:({units,has})=>new Set(units.filter(key=>has('time',key)&&cards[key].deploy<=7)).size>=2,
  keepbreath:({units,deck,has})=>units.filter(key=>has('time',key)).length>=4&&
   deck.some(key=>['sacrifice','rebirth','ashvessel','ashharvester','reignite','unansweredseat','misnamedwitness','lastchair'].includes(key)),
  relief:({units,has})=>new Set(units.filter(key=>has('beat',key))).size>=2,
  winter:({deck,has})=>deck.filter(key=>has('beat',key)).length>=3,
  snowlinecourier:({deck,has})=>deck.some(key=>has('beat',key)&&cards[key].kind==='spell'&&cards[key].deploy<=6),
  casualtyroll:({units,deck,has})=>units.filter(key=>has('beat',key)).length>=3&&
   deck.some(key=>['vanguard','relief','snowdispatch','snowlinemandate','relayrider','avalanche','leaveposition'].includes(key)),
  avalanche:({run,units,deck,has})=>(run.chapter===2||run.battles>=3)&&
   units.filter(key=>has('beat',key)).length>=4&&
   deck.some(key=>['vanguard','relief','snowdispatch','snowlinemandate','relayrider','slopesurveyor'].includes(key)),
  borrowed:({deck,has})=>deck.some(key=>key!=='borrowed'&&has('spellcontrol',key)&&cards[key].kind==='spell'),
  ceasefire:({deck,has})=>deck.some(key=>key!=='ceasefire'&&has('spellcontrol',key)&&cards[key].kind==='spell'),
  archive:({deck,has})=>deck.some(key=>key!=='archive'&&has('spellcontrol',key)&&cards[key].kind==='spell'),
  brokencragguard:({run})=>run.chapter===2||run.mode==='endless',
  temperedsteelblade:({run,units})=>(run.chapter===2||run.mode==='endless')&&units.some(key=>cards[key].atk>=5),
  temperedsteelshield:({run,units})=>(run.chapter===2||run.mode==='endless')&&units.some(key=>cards[key].atk>=5),
  ashdraw:({deck})=>deck.filter(key=>!cards[key].faction).length>=4,
  lineweaver:({deck})=>deck.filter(key=>cards[key].faction==='weave').length>=4,
  frozenline:({deck})=>new Set(deck.filter(key=>cards[key].faction==='garrison')).size>=3,
  rollcall:({deck})=>['relayrider','relief','snowdispatch','snowlinemandate','avalanche','leaveposition'].filter(key=>deck.includes(key)).length>=3,
  unquenchedblade:({run,deck})=>(run.chapter===2||run.mode==='endless')&&deck.some(key=>cards[key].faction==='arms'),
  bloodtax:({run,units})=>(run.chapter===2||run.mode==='endless')&&units.some(key=>cards[key].faction==='warband'),
  emptyboard:({deck})=>deck.some(key=>['avalanche','sinkline'].includes(key)),
  // Star Orbit singles open from chapter two, like the Arms cards.
  eccentricring:({run,deck})=>later(run)&&orbitCards(deck,true)>=2,
  offsetbeacon:({run,deck})=>later(run)&&orbitCards(deck,true)>=2,
  orbitscribe:({run,deck})=>later(run)&&deck.some(key=>cards[key].faction==='orbit'&&cards[key].kind==='spell'),
  fixedchart:({run,deck})=>later(run)&&deck.filter(key=>cards[key].orbit&&cards[key].kind==='unit').length>=3,
  fallingstar:({run,deck})=>later(run)&&orbitCards(deck,true)>=4,
  // Tide Level singles open from chapter two, like Star Orbit.
  tidewatch:({run,deck})=>later(run)&&tideCards(deck)>=2,
  ebbwarden:({run,deck})=>later(run)&&tideCards(deck)>=3,
  fulltidecall:({run,deck})=>later(run)&&tideCards(deck)>=4,
  tidecut:({run,deck})=>later(run)&&tideCards(deck)>=2,
  fulltideverdict:({run,deck})=>later(run)&&tideCards(deck)>=5
 };
 function later(run){return run.chapter===2||run.mode==='endless';}
 function orbitCards(deck,withPeriod){return deck.filter(key=>cards[key].faction==='orbit'&&(!withPeriod||cards[key].orbit)).length;}
 function tideCards(deck){return deck.filter(key=>cards[key].faction==='tide').length;}
 for(const key of [...universal,...counters,...Object.keys(setups)]){
  if(!cards[key])throw Error(`Unknown merchant card: ${key}`);
 }
 C.stock=run=>{
  if(run.phase!=='shop')throw Error('当前不在商店');
  C.restrictChapterOne(run);
  if(run.shop?.length&&run.shop.every(item=>item.single))return run.shop;
  const deck=run.deck,units=deck.filter(key=>cards[key].kind==='unit');
  const has=(faction,key)=>cards[key].faction===faction||C.POOLS[faction]?.includes(key);
  const suited=Object.keys(setups).filter(key=>setups[key]({run,deck,units,has}));
  const copies=new Map();
  for(const key of deck)copies.set(key,(copies.get(key)||0)+1);
  const {shopBase,shopStep}=C.settings(run);
  const base=Math.round(shopBase/2);
  const items=[];
  const take=(pool,extra)=>{
   const candidates=pool.filter(key=>!items.some(item=>item.cards[0]===key));
   if(!candidates.length)return false;
   const weights=candidates.map(key=>1/(1+(copies.get(key)||0)));
   let roll=random(run)*weights.reduce((total,weight)=>total+weight,0);
   const card=candidates.find((key,index)=>(roll-=weights[index])<0)||candidates.at(-1);
   items.push({single:true,cards:[card],price:base+extra,sold:false});
   return true;
  };
  take(universal,0);
  take(universal,0);
  take(counters,Math.round(shopStep/2));
  for(let i=0;i<2;i++)if(!take(suited,shopStep))take(universal,0);
  return run.shop=items;
 };
 C.buy=(run,index)=>{
  const item=C.stock(run)[index];
  if(!item||item.sold||run.gold<item.price)throw Error('结晶不足或已售出');
  const overflow=C.add(run,item.cards);
  run.gold-=item.price;
  item.sold=true;
  return overflow;
 };
}
