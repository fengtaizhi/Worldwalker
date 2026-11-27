const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('C:/Users/30639/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');

async function main(){
 const input=path.resolve(process.argv[2]);
 const browser=await chromium.launch({
  executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,
  args:['--allow-file-access-from-files','--disable-gpu','--disable-software-rasterizer']
 });
 try{
  const page=await browser.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true});
  page.setDefaultTimeout(12000);
  const errors=[];
  page.on('pageerror',error=>{errors.push(error.message);console.error(error.stack);});
  await page.goto(pathToFileURL(input).href,{waitUntil:'commit',timeout:40000});
  await page.waitForFunction(()=>!!window.PlayerHost,undefined,{polling:100,timeout:25000});
  console.log('Loaded player menu');
  assert.equal(await page.locator('#start').innerText(),'START');
  await page.locator('#start').evaluate(button=>button.click());
  await page.frameLocator('#playFrame').frameLocator('#gameFrame').locator('#tutorialPanel').waitFor({state:'visible'});
  console.log('Opened first-run tutorial');
  await page.evaluate(()=>{
   PlayerHost.home();
   localStorage.setItem('ww-player-v1:tutorial-complete','1');
   document.getElementById('start').click();
  });
  const map=page.frameLocator('#playFrame');
  const story=map.locator('#story');
  await story.waitFor();
  console.log('Opened campaign');
  assert(await map.locator('#export').isHidden());
  assert.equal(await map.locator('[data-chapter-start]').count(),0);
  assert.equal(await story.evaluate(()=>Math.max(...run.nodes.map(node=>node.depth))+1),30);
 console.log('Checked map layout');
  await map.locator('[data-relic-catalog]').evaluate(button=>button.click());
  assert.equal(await map.locator('.relic-card').count(),45);
  await map.locator('#closeModal').evaluate(button=>button.click());
 console.log('Checked relic catalogue');
  await story.evaluate(()=>action('enter'));
 console.log('Entered battle');
  const battle=map.frameLocator('#battleFrame').frameLocator('#gameFrame');
  const frame=await battle.locator('#board0').elementHandle().then(node=>node.ownerFrame());
  assert(await battle.locator('#openSettings').isHidden());
 console.log('Loaded battle');
 const status=await frame.locator('#board0').evaluate(()=>{
   const id=game.campaignId, profile=CampaignEnemies.profiles.time.find(([name])=>name==='失控仪轨');
   const enemyDeck=Object.entries(profile[3]).flatMap(([key,count])=>Array(count).fill(key));
   planning=null;game=CampaignEnemies.setup(Game,{
    id,seed:1,deck:parent.parent.Campaign.create(1).deck,enemyDeck,hp:36,maxHp:36,enemyHp:20
   });
   WorldwalkerRelics.attach(game,['core']);
   WorldwalkerBattleAchievements.attach(game,true);
   game.running=true;game.requestEndTurn(0);
   for(let step=0;step<200;step++)game.tick(.05);
   last=performance.now();render();
   return {time:game.now,plays:game.metrics.played[1],rules:[game.c.turnSeconds,game.c.drawInterval,game.c.cards.breaker.deploy],
    finiteDeadline:Number.isFinite(game.matchDeadline())};
  });
  console.log('Advanced Ember encounter',status);
  assert(status.time>=10&&status.plays>0);
  assert.deepEqual(status.rules,[30,10,25]);
  assert.equal(status.finiteDeadline,false);
  await frame.waitForFunction(t=>game.now>t+.1,status.time);
  console.log('Checked live clock');
  await frame.evaluate(()=>{game.p[1].hp=0;game.ended=true;render();});
  await map.locator('[data-claim="0"]').waitFor();
  assert(await story.evaluate(()=>run.packs.length===3&&run.packs.every(pack=>pack.id&&pack.cards.length===6)));
  await map.locator('[data-claim="0"]').evaluate(button=>button.click());
  assert.equal(await story.evaluate(()=>run.phase),'map');

  await story.evaluate(()=>{
   const chest=run.nodes.find(node=>node.type==='chest');
   run.frontier=[chest.id];focus=chest.id;action('enter');action('chest');
  });
  assert.equal(await map.locator('[data-relic-claim]').count(),3);
  const relic=await map.locator('[data-relic-claim]').first().getAttribute('data-relic-claim');
  await map.locator('[data-relic-claim]').first().evaluate(button=>button.click());
  await story.evaluate(()=>{
   const boss=run.nodes.find(node=>node.type==='boss');
   run.current=boss.id;run.phase='battle';C.result(run,true,run.hp);C.claim(run,0);
   save();render();
  });
  assert.match(await map.locator('#campaignChapterNumber').innerText(),/II$/);
  await page.reload();
  await page.locator('#start').evaluate(button=>button.click());
  assert.match(await map.locator('#campaignChapterNumber').innerText(),/II$/);
  assert.equal(await map.locator(`[data-relic-detail="${relic}"]`).count(),1);
  assert.deepEqual(errors,[]);
  console.log('PASS mobile player: default English/tutorial, hidden debug UI, 45 relics, campaign clock fix, rewards, second chapter and saved progress.');
 }finally{await browser.close();}
}
main().catch(error=>{console.error(error);process.exitCode=1;});
