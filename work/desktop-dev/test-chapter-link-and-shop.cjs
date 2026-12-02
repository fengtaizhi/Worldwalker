const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('C:/Users/30639/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const decks=require('../ch2-enemies-recommended.json');

async function main(){
 const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:900}});
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  const open=async()=>{
   await page.goto(pathToFileURL(path.resolve(process.argv[2])).href,{waitUntil:'domcontentloaded',timeout:40000});
   await page.frameLocator('#mainFrame').frameLocator('#gameFrame').locator('#enterCampaign').click({timeout:40000});
  };
  const camp=page.frameLocator('#campaignFrame');
  const state=camp.locator('#story');
  const click=selector=>camp.locator(selector).first().evaluate(node=>node.dispatchEvent(new MouseEvent('click',{bubbles:true})));
  await open();
  async function checkOverview(chapter){
   const summary=await state.evaluate((_,chapter)=>{
    const nodes=run.nodes.filter(node=>(node.chapter||1)===chapter);
    const map=document.getElementById('map'),pane=map.parentElement;
    return {
     nodes:nodes.length,
     edges:nodes.reduce((count,node)=>count+node.next.filter(id=>nodes.some(next=>next.id===id)).length,0),
     visibleNodes:map.querySelectorAll('[data-node]').length,
     visibleEdges:map.querySelectorAll('#campaignRoutes path').length,
     ySpan:(ys=>Math.max(...ys)-Math.min(...ys))([...map.querySelectorAll('.marker-disc')].map(node=>+node.getAttribute('cy'))),
     tabStops:map.querySelectorAll('[data-node][tabindex="0"]').length,
     highlighted:[...map.querySelectorAll('.next-stop-ring')].map(ring=>ring.closest('[data-node]').dataset.node).sort(),
     available:run.frontier.slice().sort(),
     frontier:run.frontier.length,
     fits:pane.scrollWidth<=pane.clientWidth+1,
     hasEnemyPreview:!!document.querySelector('[data-action="enemyDeck"]'),
     selectedIsBattle:['battle','elite','boss'].includes(C.node(run.frontier.includes(focus)?focus:run.frontier[0],run)?.type),
     factions:map.querySelectorAll('.faction-mark').length,
     hasUnrevealedName:[...map.querySelectorAll('g.future title')].some(
      title=>title.textContent.startsWith(C.node(title.parentElement.dataset.node,run).name+' · '))
    };
   },chapter);
   assert.equal(summary.visibleNodes,summary.nodes);
   assert.equal(summary.visibleEdges,summary.edges);
   assert.equal(summary.tabStops,summary.frontier);
   assert.deepEqual(summary.highlighted,summary.available);
   assert(summary.fits&&summary.factions>0);
   assert(summary.ySpan>850);
   assert.equal(summary.hasEnemyPreview,summary.selectedIsBattle);
   assert(!summary.hasUnrevealedName);
  }
  await checkOverview(1);
  await click('[data-action="enemyDeck"]');
  const expectedDeck=await state.evaluate(()=>new Set(C.enemies.get(C.node(run.frontier[0],run)).deck).size);
  assert.equal(await camp.locator('#modal[open] .edit-row').count(),expectedDeck);
  assert(await state.evaluate(()=>run.phase==='map'));
  await click('#closeModal');
  await click('#routeZoomIn');
  assert.equal(await camp.locator('#routeZoom').getAttribute('aria-pressed'),'true');
  assert.equal(await camp.locator('#routeZoom').innerText(),'150%');
  assert.equal(await camp.locator('.waypoint.available .marker-disc').evaluate(node=>getComputedStyle(node).fill),'rgb(255, 219, 114)');
  await click('#routeZoomIn');
  assert.equal(await camp.locator('#routeZoom').innerText(),'200%');
  await click('#routeZoomOut');
  assert.equal(await camp.locator('#routeZoom').innerText(),'150%');
  const pane=camp.locator('.chapter-route-pane');
  const dragArea=await pane.boundingBox();
  const initialScroll=await pane.evaluate(element=>{element.scrollLeft=0;return element.scrollLeft;});
  const dragX=dragArea.x+dragArea.width*.7,dragY=dragArea.y+20;
  // A drag-scroll occasionally lands short under load: one retry before failing.
  for(let attempt=0;attempt<2&&!(await pane.evaluate(element=>element.scrollLeft)>initialScroll+50);attempt++){
   await page.mouse.move(dragX,dragY);
   await page.mouse.down();
   await page.mouse.move(dragX-100,dragY,{steps:8});
   await page.mouse.up();
  }
  assert(await pane.evaluate(element=>element.scrollLeft)>initialScroll+50);
  await click('#routeZoom');
  await checkOverview(1);
  await state.evaluate(()=>setCampaignLanguage('en'));
  assert.equal(await camp.locator('#routeZoom').innerText(),'Full map');
  assert.match(await camp.locator('g.waypoint.available').getAttribute('aria-label'),/Reachable/);
  await state.evaluate(()=>setCampaignLanguage('zh'));
  await state.evaluate(()=>{
   window.beforeBurnTest=JSON.stringify(run);
   run.collection=[...Array(24).fill('spark'),'tomorrow'];
  });
  await click('#archive');
  await click('[data-burn-edit]');
  await click('[data-burn-plus="spark"]');
  await click('[data-burn-cancel]');
  assert.equal(await state.evaluate(()=>run.collection.length),25);
  await click('[data-burn-edit]');
  for(let i=0;i<13;i++)await click('[data-burn-plus="spark"]');
  assert.match(await camp.locator('#modalBody').innerText(),/13 \/ 13/);
  await click('[data-burn-preview]');
  assert(await camp.locator('[data-action="saveDeck"]').isDisabled());
  await click('[data-zone="deck"][data-move="spark"]');
  await click('[data-zone="collection"][data-move="tomorrow"]');
  await click('[data-action="saveDeck"]');
  assert(await state.evaluate(()=>run.collection.length===12&&run.deck.includes('tomorrow')&&!C.canBurnRebuild(run)));
  await state.evaluate(()=>{run=JSON.parse(window.beforeBurnTest);delete window.beforeBurnTest;save();render();});
  const initial=await state.evaluate(()=>{
   const trail=run.nodes.find(n=>n.type==='routeEvent');
   trail.routeEvent='manifest';
   const fork=run.nodes.find(n=>n.next.includes(trail.id));
   run.current=fork.id;
   run.visited.push(fork.id);
   run.frontier=[...fork.next];
   const startingHp=run.hp;
   render();
   return {id:trail.id,startingHp,options:trail.next.length,startingGold:run.gold};
  });
  assert.equal(await camp.locator('g.node[data-kind="routeEvent"].available').count(),1);
  assert(await camp.locator('#campaignRoutes path.route-preview').count()>0);
  const future=await state.evaluate(()=>C.node(run.frontier[0],run).next.find(id=>!run.frontier.includes(id)));
  assert(future);
  await click(`[data-node="${future}"]`);
  assert(!(await state.evaluate((_,id)=>focus===id,future)));
  await camp.locator(`[data-node="${future}"]`).evaluate(node=>node.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true})));
  assert(!(await state.evaluate((_,id)=>focus===id,future)));
  await click(`[data-node="${initial.id}"]`);
  await click('[data-action="enter"]');
  assert.match(await state.locator('h2').textContent(),/弃置的补给册/);
  await click('[data-route-choice="1"]');
  const trailResult=await state.evaluate(()=>({current:run.current,phase:run.phase,options:run.frontier.length,hp:run.hp,gold:run.gold}));
  assert.deepEqual(trailResult,{current:initial.id,phase:'map',options:initial.options,hp:initial.startingHp,gold:initial.startingGold+10});
  assert.equal(await camp.locator('#campaignRoutes path.route-passed').count(),1);
  assert.equal(await camp.locator('#campaignRoutes path.route-next').count(),trailResult.options);
  assert.equal(await camp.locator('.next-stop-ring').count(),trailResult.options);
  assert.match(await camp.locator('#campaignRoutes path.route').first().getAttribute('d'),/C/);
  const chapterOne=await state.evaluate(()=>{
   const boss=run.nodes.find(n=>n.type==='boss');
   run.frontier=[boss.id];
   run.hp=26;
   run.gold=91;
   run.reassemblyFragments=2;
   run.battles=4;
   run.routePromises=[{kind:'sundown'},{kind:'debt'},{kind:'patrol'}];
   run.collection.push('tomorrow');
   C.enter(run,boss.id);
   render();
   return {id:boss.id,deck:[...run.deck],relics:[...run.relics]};
  });
  assert.match(await camp.locator('.route-promises summary').textContent(),/待兑现的事件|Pending route events/);
  await click('[data-action="resumeBattle"]');
  const battle=camp.frameLocator('#battleFrame').frameLocator('#gameFrame');
  const board=battle.locator('#board0');
  await board.waitFor({state:'visible',timeout:40000});
  assert(await board.evaluate(()=>planning.live.p[0].hand.some(card=>card.key==='routePromissoryNote')&&
    planning.live.turnEndsAt-planning.live.now===25));
  assert.deepEqual(await battle.locator('#planPanel button:visible').evaluateAll(buttons=>buttons.map(b=>b.id)),['planUndo','planResume']);
  assert((await battle.locator('#planPanel').boundingBox()).y<(await battle.locator('#board1').boundingBox()).y);
  await board.evaluate(()=>{
   const live=planning.live;
   live.relics=['twinDial'];
   live.active=0;
   for(const [index,key] of ['spark','shell'].entries()){
    const u=live.card(0,key);
    Object.assign(u,{state:'deploying',readyAt:live.now+10});
    live.p[0].board[index]=u;
   }
   game=planning.clear();
   render();
  });
  // The battle page re-renders every frame under tactical pause, so a mouse click can wait forever for the button to be
  // "stable": wait for each button, then fire its own click (what the player's click does).
  const press=async selector=>{const b=battle.locator(selector).first();await b.waitFor({state:'visible',timeout:12000});await b.evaluate(el=>el.click());};
  await press('#battleRelics');
  await press('[data-use-relic="twinDial"]');
  await press('[data-relic-pick="0"]');
  await press('[data-relic-pick="0"]');
  assert(await board.evaluate(()=>planning.actions.at(-1)?.method==='useRelic'&&
   game.p[0].board[0].readyAt-game.now===13&&game.p[0].board[1].readyAt-game.now===7&&
   planning.live.p[0].board[0].readyAt-planning.live.now===10));
  await state.evaluate((_,boss)=>window.CampaignBattle.finish(boss,true,19),chapterOne.id);
  await camp.locator('[data-claim]').first().waitFor();
  const pending=await state.evaluate(()=>({chapter:run.chapter??1,firstPack:[...run.packs[0].cards],gold:run.gold}));
  assert.equal(pending.chapter,1);
  await click('[data-claim]');
  assert.match(await camp.locator('#campaignChapterNumber').textContent(),/II$/);
  await checkOverview(2);
  const carried=await state.evaluate(()=>({phase:run.phase,first:run.frontier[0],hp:run.hp,gold:run.gold,deck:run.deck,collection:run.collection,
   relics:run.relics,fragments:run.reassemblyFragments,
   achievement:!!JSON.parse(localStorage.getItem('worldwalker-achievements-v1')).unlocked.chapter}));
  assert.deepEqual(carried,{phase:'map',first:'c2-N01',hp:22,gold:pending.gold,deck:[...chapterOne.deck,...pending.firstPack],
   collection:['tomorrow'],relics:chapterOne.relics,fragments:2,achievement:true});
  await open();
  assert.match(await camp.locator('#campaignChapterNumber').textContent(),/II$/);
  const deployments=await state.evaluate((_,decks)=>{
   const seen={};
   for(let seed=1;seed<=100;seed++){
    const sample=C.create(seed,{});
    WorldwalkerChapterTwo.start(C,sample,true);
    for(const node of sample.nodes.filter(n=>n.chapter===2&&['battle','elite','boss'].includes(n.type))){
     sample.phase='map';
     sample.frontier=[node.id];
     C.enter(sample,node.id);
     const spec=C.battleSpec(sample);
     seen[node.id]={hp:spec.enemyHp,type:node.type,counts:spec.enemyDeck.reduce((all,key)=>(all[key]=(all[key]||0)+1,all),{})};
    }
    const camps=sample.nodes.filter(n=>n.chapter===2&&n.type==='camp').length;
    if(!sample.chapterTwo.longMapVersion||C.node('c2-N09',sample).depth!==28||camps<4||camps>5)
     throw Error('Missing long Chapter Two map');
   }
   return decks.map(deck=>seen[deck.id==='ch2-shadow-probe'?'c2-N04':deck.id]);
  },decks);
  assert.deepEqual(deployments,decks.map(deck=>({hp:deck.hp,type:deck.tier,counts:deck.counts})));
  assert(await state.evaluate(()=>{
   const sample=C.create(42,{});
   WorldwalkerChapterTwo.start(C,sample,true);
   sample.nodes=[...sample.nodes.filter(n=>n.chapter!==2),...WorldwalkerChapterTwo.generateMap(sample.seed)];
   delete sample.chapterTwo.longMapVersion;
   delete sample.chapterTwo.routeMeshVersion;
   delete sample.chapterTwo.encountersVersion;
   const newIds=new Set(['c2-optional-ember-buyers','ch2-shadow-seal','ch2-shadow-blackbox',
    'c2-optional-gray-crate','c2-optional-failed-echo','c2-boss-prep']);
   newIds.add('c2-weaving-detour');
   sample.nodes=sample.nodes.filter(n=>!newIds.has(n.id));
   for(const node of sample.nodes)node.next=node.next.filter(id=>!newIds.has(id));
   sample.nodes.push({id:'c2-boss-prep',chapter:2,type:'camp',next:['c2-N09']});
   C.node('c2-N08',sample).next=['c2-boss-prep'];
   sample.current='c2-N02';
   sample.visited=['c2-N01','c2-N02'];
   sample.frontier=[...C.node(sample.current,sample).next];
   const restored=valid(sample);
   const saved=JSON.stringify(restored);
   valid(restored);
   return restored.frontier.includes('c2-optional-ember-buyers')&&
    C.node('c2-N08',restored).next.includes('c2-N09')&&!!C.node('c2-weaving-detour',restored)&&
    !C.node('c2-boss-prep',restored)&&saved===JSON.stringify(restored);
  }));
  assert(await state.evaluate(()=>{
   const elite='c2-N06';
   for(let seed=1;seed<=100;seed++){
    const sample=C.create(seed,{});
    WorldwalkerChapterTwo.start(C,sample,true);
    if(!C.node(elite,sample))continue;
    sample.frontier=[elite];
    C.enter(sample,elite);
    C.result(sample,true,20);
    C.claim(sample,0);
    if(sample.phase!=='story'||sample.relicOffer)return false;
    return WorldwalkerChapterTwo.finishScene(C,sample,'spare')&&sample.phase==='map';
   }
   return false;
  }));

  const shop=await state.evaluate(()=>{
   const merchant={id:'test-shop',chapter:2,type:'shop',name:'行商',story:'',faction:'beat',next:['c2-N01'],x:300,y:300};
   run.nodes.push(merchant);
   run.frontier=[merchant.id];
   run.gold=300;
   C.enter(run,merchant.id);
   run.shop=[{cards:['tomorrow','lantern'],price:35}];
   render();
   packs(true);
   return {gold:run.gold,deck:run.deck.length,stock:run.shop.map(x=>({key:x.cards[0],price:x.price,single:x.cards.length===1})),relics:C.relicStock(run)};
  });
  assert.equal(shop.stock.length,5);
  assert.equal(new Set(shop.stock.map(x=>x.key)).size,5);
  assert(shop.stock.every(x=>x.single));
  assert.equal(shop.relics.length,3);
  assert.equal(new Set(shop.relics.map(x=>x.id)).size,3);
  assert(shop.relics.every(x=>x.price===60));
  assert.equal(await camp.locator('[data-relic-buy]').count(),3);
  assert.equal(await camp.locator('.merchant-cards [data-buy]').count(),5);
  await click('[data-buy="0"]');
  assert(await camp.locator('[data-buy="0"]').isDisabled());
  const result=await state.evaluate(()=>{
   const purchase={gold:run.gold,deck:run.deck.length,last:run.deck.at(-1)};
   while(run.deck.length<C.settings(run).deckMax)run.deck.push('lantern');
   return {purchase,collection:run.collection.length};
  });
  assert.deepEqual(result.purchase,{gold:shop.gold-shop.stock[0].price,deck:shop.deck+1,last:shop.stock[0].key});
  await click('[data-buy="1"]');
  const collection=await state.evaluate(()=>[...run.collection]);
  assert.equal(collection.length,result.collection+1);
  assert.equal(collection.at(-1),shop.stock[1].key);
  await click(`[data-relic-buy="${shop.relics[0].id}"]`);
  assert(await camp.locator(`[data-relic-buy="${shop.relics[0].id}"]`).isDisabled());
  assert(await state.evaluate((_,id)=>run.relics.includes(id)&&C.relicStock(run).length===3,shop.relics[0].id));
  await click('[data-action="leaveShop"]');
  await state.evaluate(()=>{
   const cache={id:'test-chest',chapter:2,type:'chest',name:'宝箱',story:'',faction:'beat',next:['c2-N01'],x:320,y:320};
   run.nodes.push(cache);run.frontier=[cache.id];
   C.enter(run,cache.id);
   render();
  });
  const before=await state.evaluate(()=>({gold:run.gold,deck:run.deck.length,relics:run.relics.length}));
  await click('[data-action="chest"]');
  assert.equal(await camp.locator('[data-relic-claim]').count(),3);
  assert.equal(await camp.locator('[data-claim]').count(),0);
  await click('[data-relic-claim]');
  assert.deepEqual(await state.evaluate(()=>({gold:run.gold,deck:run.deck.length,relics:run.relics.length,phase:run.phase})),
   {...before,relics:before.relics+1,phase:'map'});
  assert.deepEqual(errors,[]);
  console.log('PASS browser chapter overview and zoom, blocked future nodes, language switch, active relic picker, chapter transition, shop and chest');
 }finally{await browser.close();}
}
main().catch(error=>{console.error(error);process.exitCode=1;});
