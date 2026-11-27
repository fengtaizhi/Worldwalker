const {chromium}=require('C:/Users/30639/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const assert=require('node:assert/strict'),fs=require('node:fs');

(async()=>{
 const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 try{
  const page=await browser.newPage({viewport:{width:740,height:360},isMobile:true,hasTouch:true});
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  const source=fs.readFileSync(process.argv[2]);
  const url='https://worldwalker.local/index.html';
  await page.route(url,route=>route.fulfill({contentType:'text/html',body:source}));
  await page.goto(url);
  await page.evaluate(()=>localStorage.setItem('ww-player-v1:tutorial-complete','1'));
  const open=()=>page.locator('#start').tap();
  await open();
  const map=page.frameLocator('#playFrame');
  const long=process.argv.includes('--long-campaign');
  if(long){
   const layout=await map.locator('#map').evaluate(svg=>{
    const pane=svg.parentElement;
    return {view:svg.getAttribute('viewBox'),width:pane.clientWidth,scrollWidth:pane.scrollWidth,
     stages:Math.max(...run.nodes.map(node=>node.depth))+1};
   });
   assert.equal(layout.stages,30);
   assert.equal(layout.view,'0 0 4650 1950');
   assert(layout.scrollWidth>layout.width);
  }
  const catalogue=map.locator('#achievementOpen');
  assert.match(await catalogue.innerText(),/Achievements.*\/58/);
  await catalogue.tap();
  assert.equal(await map.locator('.ach-entry').count(),58);
  await map.locator('#closeModal').tap();
  await map.locator('[data-relic-catalog]').tap();
  assert.equal(await map.locator('.relic-card').count(),9);
  await map.locator('#closeModal').tap();
  await map.locator('[data-action="enter"]').tap();
  const battle=map.frameLocator('#battleFrame').frameLocator('#gameFrame');
  await battle.locator('#board0').waitFor({state:'visible'});
  const battleState=await battle.locator('#board0').evaluate(()=>({
   valid:game.achievementValid,relics:game.relics,
   rules:[game.c.turnSeconds,game.c.matchSeconds,game.c.cards.breaker.deploy,game.c.drawInterval]
  }));
  assert.deepEqual(battleState,{valid:true,relics:['core'],rules:[30,300,30,10]});
  const draws=await battle.locator('#board0').evaluate(()=>{
   const probe=new Game({...game.c,bot:false});
   const start=probe.p.map(player=>player.deck.length);
   const advance=steps=>{for(let i=0;i<steps;i++)probe.step();};
   const drawn=()=>probe.p.map((player,index)=>start[index]-player.deck.length);
   advance(199);const beforeFirst=drawn();
   advance(1);const first=drawn();
   advance(200);const second=drawn();
   probe.endTurn();
   advance(199);const beforeEnemy=drawn();
   advance(1);const enemy=drawn();
   return {beforeFirst,first,second,beforeEnemy,enemy};
  });
  assert.deepEqual(draws,{beforeFirst:[0,0],first:[1,0],second:[2,0],beforeEnemy:[2,0],enemy:[2,1]});
  await battle.locator('#board0').evaluate(()=>{game.p[0].hp=20;game.p[1].hp=0;game.ended=true;render();});
  if(long){
   await map.locator('[data-claim="0"]').waitFor();
   const offers=await map.locator('#modalBody').evaluate(()=>({
    titles:[...document.querySelectorAll('.pack h3')].map(h=>h.textContent),
    packs:run.packs.map(({id,cards})=>({id,size:cards.length}))
   }));
   assert.equal(offers.packs.length,3);
   assert(offers.packs.every(p=>p.id&&p.size===6));
   assert(offers.titles.every(title=>/^[A-Za-z]/.test(title)));
  }
  await map.locator('[data-claim="0"]').tap();
  const relic=map.locator('[data-relic-claim]').first();
  const relicId=await relic.getAttribute('data-relic-claim');
  await relic.tap();
  const saved=await page.evaluate(()=>({
   run:JSON.parse(localStorage.getItem('ww-player-v1:worldwalker-adventure-v1')),
   achievements:JSON.parse(localStorage.getItem('ww-player-v1:worldwalker-achievements-v1'))
  }));
  assert.equal(saved.run.hp,23);
  assert.deepEqual(saved.run.relics,['core',relicId]);
  for(const id of ['first','reward','relic','punctual'])assert(saved.achievements.unlocked[id],id);
  await map.locator('#story').evaluate(()=>{
   const boss=run.nodes.find(node=>node.type==='boss');
   run.current=boss.id;run.phase='battle';C.result(run,true,run.hp);C.claim(run,0);
   save();render();
  });
  assert.match(await map.locator('#story').innerText(),/CHAPTER COMPLETE/);
  assert.equal(await map.locator('[data-chapter-start]').count(),0);
  await page.reload();await open();
  assert.match(await map.locator('#story').innerText(),/CHAPTER COMPLETE/);
  assert.equal(await map.locator(`[data-relic-detail="${relicId}"]`).count(),1);
  assert.deepEqual(errors,[]);
  console.log('PASS mobile Chapter One: catalogues, default rules, battle telemetry, achievement unlocks, relic healing/reward, ending and save reload');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
