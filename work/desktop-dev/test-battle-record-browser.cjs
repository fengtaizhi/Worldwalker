// 2026-11-29 (browser): battle record export in the developer build.
// The journal gets an export button that downloads the log plus a full snapshot per turn; records are also kept in
// localStorage; the campaign map gets an "export recent battles" button.
//   node work/desktop-dev/test-battle-record-browser.cjs [build.html]
const {chromium}=require('C:/Users/30639/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const fs=require('node:fs');
const assert=require('node:assert/strict');

async function main(){
 const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:900},acceptDownloads:true});
  const errors=[];page.on('pageerror',e=>errors.push(String(e)));
  await page.goto(pathToFileURL(path.resolve(process.argv[2]||'outputs/行走异度-电脑开发版-长战役.html')).href);
  const view=page.frameLocator('#mainFrame').frameLocator('#gameFrame');
  const frame=await view.locator('#triggerDialog').elementHandle().then(node=>node.ownerFrame());
  // Play a short battle between the two engine AIs across two turn changes.
  const turn=await frame.evaluate(()=>{
   game=new Game({bot:true,aiVsAi:true,startingPlayer:0,seed:5});
   Object.assign(game,{running:true,interactiveOrdering:false,interactiveTriggers:false,autoRoundPause:false});
   for(let i=0;i<6;i++){game.draw(0);game.draw(1);}
   // The page pauses at round changes (roundPausePending); resume like the player would.
   for(let i=0;i<2600&&!game.ended&&game.turn<3;i++){if(!game.running||game.roundPausePending){game.roundPausePending=false;game.running=true;}game.tick(.05);}
   return game.turn;
  });
  assert.ok(turn>=3,'two turn changes played: turn '+turn);
  const stored=await frame.evaluate(()=>JSON.parse(localStorage.getItem('worldwalker-battle-records')||'[]'));
  assert.ok(stored.length>=1,'record kept in localStorage');
  assert.ok(stored[0].snapshots.length>=3,'start + two turn snapshots: '+stored[0].snapshots.length);
  // Journal export button downloads the current battle.
  await frame.evaluate(()=>{game.running=false;});
  await view.locator('#openJournal').click();
  const button=view.locator('#exportBattleRecord');
  assert.equal(await button.isVisible(),true,'export button in the journal');
  const [download]=await Promise.all([page.waitForEvent('download'),button.click()]);
  const file=await download.path();
  const data=JSON.parse(fs.readFileSync(file,'utf8'));
  assert.equal(data.format,'worldwalker-battle-record/1');
  assert.ok(data.history.length>10,'engine log included');
  const s=data.snapshots[1];
  assert.equal(s.players.length,2);
  assert.ok(Array.isArray(s.players[0].deck)&&Array.isArray(s.players[1].hand),'decks and hands in snapshots');
  assert.ok(data.current&&data.current.turn>=3,'current snapshot at export');
  // 2026-12-01: structured action log (plays, attacks, damage, turn ends).
  assert.equal(data.actionsFormat,'worldwalker-actions/1');
  const ops=new Set(data.actions.map(a=>a[2]));
  assert.ok(ops.has('P')&&ops.has('E'),'plays and turn ends in the action log: '+[...ops].join(''));
  // Campaign map: the button exports the stored records (shared localStorage).
  await page.evaluate(()=>openCampaign({},'campaign'));
  await page.waitForFunction(()=>document.getElementById('campaignFrame').contentDocument?.getElementById('exportBattles'));
  const campaign=page.frame({name:'campaignFrame'});
  const [all]=await Promise.all([page.waitForEvent('download'),campaign.locator('#exportBattles').click()]);
  const bundle=JSON.parse(fs.readFileSync(await all.path(),'utf8'));
  assert.equal(bundle.format,'worldwalker-battle-records/1');
  assert.ok(bundle.records.length>=1&&bundle.records[0].snapshots.length>=3,'campaign export carries the stored battle');
  assert.deepEqual(errors,[]);
  console.log('PASS battle record: journal export',(fs.statSync(file).size/1024).toFixed(0)+'KB,',data.snapshots.length,'snapshots,',data.history.length,'log lines; campaign export',bundle.records.length,'record(s)');
 }finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exit(1);});
