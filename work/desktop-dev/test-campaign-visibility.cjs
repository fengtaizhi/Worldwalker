const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('C:/Users/30639/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');

async function main(){
 const browser=await chromium.launch({
  executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true
 });
 try{
  const page=await browser.newPage({viewport:{width:1440,height:900}});
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto(pathToFileURL(path.resolve(process.argv[2])).href,{waitUntil:'domcontentloaded'});
  await page.evaluate(()=>openCampaign({},'campaign'));
  await page.waitForFunction(()=>document.getElementById('campaignFrame').contentDocument?.getElementById('story'));
  const campaign=page.frame({name:'campaignFrame'});
  const story=campaign.locator('#story');
  await story.evaluate(()=>{
   const battle=run.nodes.find(node=>node.type==='battle');
   run.frontier=[battle.id];focus=battle.id;action('enter');
  });
  const view=campaign.frameLocator('#battleFrame').frameLocator('#gameFrame');
  const frame=await view.locator('#board0').elementHandle().then(node=>node.ownerFrame());
  await frame.evaluate(()=>{
   game=planning.live;planning=null;
   Object.assign(game,{running:true,turn:2,active:1,now:37,turnEndsAt:60,roundPausePending:null});
   for(const p of game.p){p.board.fill(null);p.hand=[];}
   game.p[1].hand.push(game.card(1,'spark'));
   game.p[1].nextBot=38;
   let hidden=false;
   Object.defineProperty(document,'hidden',{configurable:true,get:()=>hidden});
   window.setTestVisibility=value=>{hidden=value;document.dispatchEvent(new Event('visibilitychange'));};
   resetPlanUI();render();
  });
  const read=()=>frame.evaluate(()=>({time:game.now,running:game.running,aiPlays:game.metrics.played[1],planned:!!planning}));
  await frame.evaluate(()=>setTestVisibility(true));
  const before=await read();
  await page.waitForTimeout(550);
  assert.deepEqual(await read(),before,'background should freeze time and AI');
  await frame.evaluate(()=>setTestVisibility(false));
  await frame.waitForFunction(time=>game.now>time+.12,before.time,{timeout:2500});
  await frame.waitForFunction(()=>game.metrics.played[1]>0,undefined,{timeout:3800});

  await frame.evaluate(()=>toggleTacticalPause());
  const tactical=await read();
  assert(tactical.planned&&!tactical.running);
  await frame.evaluate(()=>{setTestVisibility(true);setTestVisibility(false);});
  await page.waitForTimeout(300);
  assert.deepEqual(await read(),tactical,'returning must preserve a tactical pause');

  await frame.evaluate(()=>toggleTacticalPause());
  await story.evaluate(()=>window.showCampaignMap());
  const onMap=await read();
  await page.waitForTimeout(300);
  assert.deepEqual(await read(),onMap,'hiding the campaign battle should freeze time and AI');
  await story.evaluate(()=>begin());
  await frame.waitForFunction(time=>game.now>time+.12,onMap.time,{timeout:2500});

  const afterEmberEffects=await frame.evaluate(()=>{
   const enemy=CampaignEnemies.profiles.time.find(([name])=>name==='失控仪轨');
   const enemyDeck=Object.entries(enemy[3]).flatMap(([key,count])=>Array(count).fill(key));
   const campaign=parent.parent.Campaign;
   game=CampaignEnemies.setup(Game,{
    id:game.campaignId,seed:1,deck:campaign.create(1).deck,enemyDeck,hp:36,maxHp:36,enemyHp:20
   });
   WorldwalkerRelics.attach(game,['core']);
   WorldwalkerBattleAchievements.attach(game,true);
   game.running=true;
   game.requestEndTurn(0);
   for(let step=0;step<200&&!game.ended;step++)game.tick(.05);
   last=performance.now();render();
   return {time:game.now,played:game.metrics.played[1]};
  });
  assert(afterEmberEffects.time>=10&&afterEmberEffects.played>0);
  await frame.waitForFunction(time=>game.now>time+.12,afterEmberEffects.time,{timeout:2500});
  assert.deepEqual(errors,[]);
  console.log('PASS browser: campaign focus and map resume, tactical pause preservation, and live clock beyond the Ember encounter effect cluster');
 }finally{await browser.close();}
}
main().catch(error=>{console.error(error);process.exitCode=1;});
