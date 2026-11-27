function installCampaignRouteEvents(C){
 const events={
  manifest:{
   name:['弃置的补给册','The Abandoned Manifest'],
   story:['一名行商在哨桥下整理雪线撤运时留下的补给。他认得你手里的结晶，也认得箱底那块还能用的织片。','A trader sorts through Snowline supplies beneath the bridge. They recognize your crystals and know the weaving shard in the crate still works.'],
   choices:[
    {text:['支付 18 结晶，获得 1 个重组碎片','Pay 18 crystals for 1 reassembly fragment'],gold:18,fragment:1},
    {text:['让出补给箱，获得 10 结晶','Leave the supply crate for 10 crystals'],gold:-10}
   ]
  },
  ember:{
   name:['窄桥下的余火','Embers Beneath the Bridge'],
   story:['烬契仪式留下的火仍附在桥基。抽走火心能留下结晶，余温也能用来补全你正在散逸的轮廓。','A flame from the failed rite clings to the bridge supports. Its core can crystallize, and its warmth can mend your fraying form.'],
   choices:[
    {text:['失去 3 魔力，获得 22 结晶','Lose 3 mana to gain 22 crystals'],hp:3,gold:-22},
    {text:['汲取余温，回复 3 魔力','Draw in the warmth and restore 3 mana'],hp:-3}
   ]
  },
  dispatch:{
   name:['拆封的信筒','The Opened Dispatch Tube'],
   story:['树影将两段术式藏进同一支信筒，只留下一行批注。每一份抄本，只能从一段原文起笔。','Tree Shadow hid two spell patterns in a single dispatch tube. One note remains. Each copy must begin from just one of the originals.'],
   choices:[
    {text:['支付 12 结晶，将「借来的明天」加入收藏','Pay 12 crystals to add Borrowed Tomorrow to your collection'],gold:12,card:'tomorrow'},
    {text:['支付 12 结晶，将「短拍」加入收藏','Pay 12 crystals to add Short Beat to your collection'],gold:12,card:'offbeat'}
   ]
  },
  loom:{
   name:['夹缝织台','The Loom in the Fissure'],
   story:['岩缝里的织台还能合拢一次，正好够你拆下并接入一段已经同化的记忆。','The loom wedged into the rock can close once more, just long enough to exchange one assimilated memory for another.'],
   choices:[{text:['支付 16 结晶，用收藏替换卡组中的一张牌','Pay 16 crystals to swap one deck card with your collection'],gold:16,swap:true}]
  },
  ferryman:{
   name:['废渡口的估价','An Appraisal at the Ferry'],
   story:['渡船搁浅以后，渡夫一直在收织片。他用这些碎片补船，也愿意替过路的残响修补裂口。','The ferryman has collected weaving shards since the boat ran aground. They can patch the boat, or help mend the cracks in a passing echo.'],
   choices:[
    {text:['交出 1 个重组碎片，获得 28 结晶','Trade 1 reassembly fragment for 28 crystals'],fragment:-1,gold:-28},
    {text:['交出 1 个重组碎片，回复 8 魔力','Trade 1 reassembly fragment to restore 8 mana'],fragment:-1,hp:-8}
   ]
  },
  rubbing:{
   name:['回音拓版','The Echo Plate'],
   story:['石板上没有术式，只有一道用来给术式拓印的槽。你可以把熟悉的记忆刻进去，带走它的另一份抄本。','The slab bears no spell, only a groove for making impressions. Press a familiar memory into it and carry away a second copy.'],
   choices:[{text:['支付 24 结晶，将卡组中一张牌的复制加入收藏','Pay 24 crystals to copy a deck card into your collection'],gold:24,copy:true}]
  },
  inventory:{
   name:['封存前的清点','Inventory Before Sealing'],
   story:['树影正在撤走路边的封存箱。抄录员允许你留下不再需要的记忆，也愿意用结晶收下暂存的抄本。','Tree Shadow is removing its roadside lockboxes. The clerk will seal away a memory you no longer need or pay crystals for a spare copy.'],
   choices:[
    {text:['从本局永久移除一张卡组牌','Permanently remove one card from this run’s deck'],remove:true},
    {text:['从本局永久移除一张收藏牌，获得 12 结晶','Permanently remove one collection card to gain 12 crystals'],sell:true,gold:-12}
   ]
  },
  husk:{
   name:['未合拢的载体','The Unfinished Vessel'],
   story:['山石间夹着一具空壳，壳内还有一点活火。你来得及时，只够把其中一种残响接进自己的轮廓。','A hollow vessel lies wedged between the rocks with a spark still alive inside. There is time to assimilate one of the two echoes.'],
   choices:[
    {text:['将一张「游离火花」直接加入卡组','Add a Stray Spark directly to your deck'],deckCard:'spark'},
    {text:['将一张「空壳载体」直接加入卡组','Add a Hollow Vessel directly to your deck'],deckCard:'shell'}
   ]
  },
  supply:{
   name:['尚未签收的补给','Supplies Awaiting Receipt'],
   story:['行商让你先付一笔订金。两场胜利的战报送来后，这批补给才能交到你手里。','The trader asks for a deposit. The shipment will be yours once reports of two victories arrive.'],
   choices:[{text:['支付 16 结晶，在接下来两场战斗胜利后获得 40 结晶','Pay 16 crystals. Gain 40 crystals after winning the next two battles.'],gold:16,promise:'supply'}]
  },
  pledge:{
   name:['留在织台上的名字','A Name Left at the Loom'],
   story:['织台可以抄下这段记忆，但在你下一次交战前完不了工。你得把原本也留在这里。','The loom can copy the memory, but it will not finish before your next battle. You will have to leave the original behind.'],
   choices:[{text:['从卡组暂存一张牌。下场战胜后归还，满编则原牌进收藏。另将一张复制加入收藏。','Set aside a deck card for the next battle. Win to recover it, or place it in your collection if the deck is full. Add a copy to your collection either way.'],promise:'pledge',remove:true}]
  },
  medicine:{
   name:['无人认领的药箱','The Unclaimed Medicine Chest'],
   story:['药箱的封印还能维持一场战斗。现在拆开能止住裂口，等你最虚弱的时候再拆，才用得完剩下的药力。','The seal can hold through one more fight. Break it now to mend a few cracks, or wait until you are weak enough to draw on its full power.'],
   choices:[
    {text:['现在回复 4 点魔力','Restore 4 mana now'],hp:-4},
    {text:['封存。下场胜利时若战斗结束魔力不超过一半，回复 10 点魔力。','Seal it. After the next victory, restore 10 mana if you finished the battle at half mana or below.'],promise:'medicine'}
   ]
  },
  waypoint:{
   name:['迟到的织片','The Late Shards'],
   story:['残存的供货线还通着。付清运费，织片就会送到你这章踏入的下一处织室。','The old supply line is still open. Pay the freight and the shards will arrive at the next deck camp you visit this chapter.'],
   choices:[{text:['支付 12 结晶，本章进入下个织室时获得 2 个重组碎片。','Pay 12 crystals. Gain 2 reassembly fragments at the next deck camp this chapter.'],gold:12,promise:'waypoint'}]
  },
  sundown:{
   name:['赊来的明天','Tomorrow on Credit'],
   story:['断网边缘的旧契约仍然有效，它允许你用下一场战斗的一点时间换一把结晶。','An old contract still holds at the edge of the severed weave. It offers crystals in exchange for time in your next battle.'],
   choices:[{text:['立即获得 28 结晶。下一场己方首回合缩短 5 秒。','Gain 28 crystals now. Your first turn in the next battle is 5 seconds shorter.'],gold:-28,promise:'sundown'}]
  },
  patrol:{
   name:['替巡逻队背书','Vouch for the Patrol'],
   story:['雪线仓管用一笔补贴换你在补给单上署名。消息会比你先抵达下一处战场。','A Snowline quartermaster pays for your name on the supply sheet. Word will reach the next battlefield ahead of you.'],
   choices:[{text:['获得 1 个重组碎片和 12 结晶。下场敌方首回合额外抽 1 张。','Gain 1 fragment and 12 crystals. The enemy draws an extra card on its first turn next battle.'],gold:-12,fragment:1,promise:'patrol'}]
  },
  debt:{
   name:['烧不干净的借据','The Unburnt Promissory Note'],
   story:['余火可以修补你的轮廓，但烧完以后，灰里仍会留下一张薄薄的借据。','The embers can mend your form, but a thin promissory note will remain in the ashes.'],
   choices:[{text:['立即回复 8 点魔力。下场一张不能部署的借据占据一个起手位，己方首回合结束时消失。','Restore 8 mana now. A note occupies an opening hand slot next battle and disappears after your first turn.'],hp:-8,promise:'debt'}]
  },
  toll:{
   name:['裂隙过路费','Toll at the Fissure'],
   story:['横跨裂隙的窄桥需要一点结晶或魔力才能保持稳固。桥的另一端通向相邻的路。','The bridge needs crystals or mana to stay stable. Across the fissure, it leads to the adjacent route.'],
   forced:true,
   choices:[
    {text:['支付 12 结晶，过桥','Pay 12 crystals to cross'],gold:12},
    {text:['消耗至多 3 点魔力，至少保留 1 点，过桥','Spend up to 3 mana, keeping at least 1, to cross'],tollHp:3}
   ]
  },
  scale:{
   name:['桥下的秤','The Scale Beneath the Bridge'],
   story:['收废品的人在称你的记忆，按张论价。','A scrap dealer weighs your memories and prices them by the card.'],
   choices:[
    {text:['永久移除至多 6 张卡组牌，获得 1 枚重组碎片。','Permanently remove up to 6 deck cards for one reassembly fragment.'],trim:true,fragment:1},
    {text:['永久移除一张收藏牌，获得 16 结晶。','Permanently remove a collection card for 16 crystals.'],sell:true,gold:-16}
   ]
  },
  wagon:{
   name:['烧焦的补给车','The Burnt Supply Wagon'],
   story:['车辙里还有没烧完的结晶，药箱也还能用。','Crystals still gleam in the ruts, and the medicine chest is usable.'],
   choices:[
    {text:['获得 18 结晶，失去 3 点生命。','Gain 18 crystals and lose 3 HP.'],gold:-18,hp:3},
    {text:['支付 10 结晶，回复 6 点生命。','Pay 10 crystals to restore 6 HP.'],gold:10,hp:-6}
   ]
  },
  troops:{
   name:['借来的兵','Borrowed Troops'],
   story:['一名没赶上队伍的破城者愿意先跟你走，工钱以后再算。','A siege breaker left behind by the company offers to join you and settle the wages later.'],
   choices:[
    {text:['将「负钟破城者」加入卡组。下场战斗有一张借据占据起手位。','Add the siege breaker to your deck. A promissory note occupies an opening hand slot in the next battle.'],deckCard:'siegewalker',promise:'debt'},
    {text:['支付 20 结晶，将「负钟破城者」加入收藏。','Pay 20 crystals to add the siege breaker to your collection.'],gold:20,card:'siegewalker'}
   ]
  },
  hourPrice:{
   name:['时价','The Price of an Hour'],
   story:['有人愿意买你下一场战斗的一点时间。','Someone offers to buy a little time from your next battle.'],
   forced:true,
   choices:[
    {text:['获得 22 结晶。下一场己方首回合缩短 5 秒。','Gain 22 crystals. Your first turn in the next battle is 5 seconds shorter.'],gold:-22,promise:'sundown'},
    {text:['支付 100 结晶，获得 1 枚重组碎片并回复 4 点生命。','Pay 100 crystals for one reassembly fragment and restore 4 HP.'],gold:100,fragment:1,hp:-4}
   ]
  }
 };
 function prepare(run){
  if(run.mode==='endless')return run;
  const chapter=run.chapter||1;
  const nodes=run.nodes.filter(node=>(node.chapter||1)===chapter);
  const crossings=nodes.filter(node=>node.type==='trail'||node.type==='routeEvent').sort((a,b)=>a.depth-b.depth);
  if(crossings.length<4||crossings.length>8)return run;
  const assigned=new Set(crossings.map(node=>node.routeEvent));
  const ids=Object.keys(events).filter(key=>!assigned.has(key));
  const rng={rng:(run.seed^Math.imul(chapter,0x3f64a2d5))>>>0};
  for(let i=ids.length-1;i>0;i--){
   const j=Math.floor(C.random(rng)*(i+1));
   [ids[i],ids[j]]=[ids[j],ids[i]];
  }
  crossings.forEach(node=>{
   if(node.type==='routeEvent')return;
   if(run.visited.includes(node.id)||node.id===run.current&&node.type==='trail')return;
   node.type='routeEvent';
   node.routeEvent=ids.pop();
  });
  return run;
 }
 const trimCount=run=>Math.max(0,Math.min(6,run.deck.length-Math.max(30,C.settings(run).deckMin)));
 function canChoose(run,choice){
  return run.gold>=(choice.gold||0)&&run.hp>(choice.hp||0)&&C.fragments(run)>=-(choice.fragment||0)&&
   (!choice.trim||trimCount(run)>0)&&
   (!choice.remove||run.deck.length>C.settings(run).deckMin)&&
   (!choice.deckCard||run.deck.length<C.settings(run).deckMax)&&
   (!choice.sell||run.collection.length>0)&&
   (!choice.swap||run.deck.some(key=>run.collection.some(other=>other!==key)));
 }
 const anyChoice=(run,event)=>!!event&&event.choices.some(choice=>canChoose(run,choice));
 function choose(run,index,out,incoming,trimmed){
  const source=C.node(run.current,run)?.routeEvent;
  const event=events[source];
  if(run.phase!=='routeEvent'||!event||run.visited.includes(run.current))return false;
  if(index==='skip')return false;
  if(index==='fallback'){
   if(anyChoice(run,event))return false;
   C.complete(run);return true;
  }
  const choice=event.choices[index];
  if(!choice||!canChoose(run,choice))return false;
  const deckIndex=run.deck.indexOf(out),collectionIndex=run.collection.indexOf(incoming);
  if(choice.swap&&(out===incoming||deckIndex<0||collectionIndex<0))return false;
  if((choice.remove||choice.copy)&&deckIndex<0||choice.sell&&collectionIndex<0)return false;
  if(choice.trim){
   if(!Array.isArray(trimmed)||trimmed.length!==trimCount(run))return false;
   const remaining=[...run.deck];
   for(const key of trimmed){
    const i=remaining.indexOf(key);
    if(i<0)return false;
    remaining.splice(i,1);
   }
   run.deck=remaining;
  }
  run.gold-=choice.gold||0;
  run.hp=Math.min(run.maxHp,run.hp-(choice.hp||0));
  if(choice.tollHp)run.hp=Math.max(1,run.hp-choice.tollHp);
  if(choice.fragment)run.reassemblyFragments=C.fragments(run)+choice.fragment;
  if(choice.card)run.collection.push(choice.card);
  if(choice.deckCard)run.deck.push(choice.deckCard);
  if(choice.copy)run.collection.push(out);
  if(choice.remove)run.deck.splice(deckIndex,1);
  if(choice.sell)run.collection.splice(collectionIndex,1);
  if(choice.swap){
   run.deck[deckIndex]=incoming;
   run.collection[collectionIndex]=out;
  }
  if(choice.promise){
   (run.routePromises??=[]).push({kind:choice.promise,source,
    ...(choice.promise==='supply'?{remaining:2}:{}),
    ...(choice.promise==='pledge'?{card:out}:{}),
    ...(choice.promise==='waypoint'?{chapter:run.chapter||1}:{})});
  }
  C.complete(run);
  return true;
 }
 const enter=C.enter;
 C.enter=(run,id)=>{
  const out=enter(run,id);
  if(run.phase==='camp'&&Array.isArray(run.routePromises)){
   run.routePromises=run.routePromises.filter(p=>{
    if(p.kind!=='waypoint'||p.chapter!==(run.chapter||1))return true;
    run.reassemblyFragments=C.fragments(run)+2;
    return false;
   });
  }
  return out;
 };
 const spec=C.battleSpec;
 C.battleSpec=(run,...args)=>({...spec(run,...args),
  routeBattleEffects:(run.routePromises||[]).map(p=>p.kind).filter(kind=>['sundown','patrol','debt'].includes(kind))});
 const result=C.result;
 C.result=(run,win,hp)=>{
  const out=result(run,win,hp);
  if(!win||!Array.isArray(run.routePromises))return out;
  const pending=run.routePromises;
  run.routePromises=pending.filter(p=>{
   if(p.kind==='supply'){
    if(--p.remaining>0)return true;
    run.gold+=40;
   }else if(p.kind==='pledge'){
    C.add(run,[p.card]);
    run.collection.push(p.card);
   }else if(p.kind==='medicine'){
    if(hp<=run.maxHp/2)run.hp=Math.min(run.maxHp,run.hp+10);
   }else if(p.kind==='waypoint'){
    return C.node(run.current,run)?.type!=='boss';
   }
   return false;
  });
  return out;
 };
 C.routeEvents={events,prepare,choose,canChoose,trimCount,anyChoice};
 const create=C.create;
 C.create=(...args)=>prepare(create(...args));
}
