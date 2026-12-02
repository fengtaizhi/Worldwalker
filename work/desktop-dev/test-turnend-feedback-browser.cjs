// 2026-12-01 (browser): turn-end banishment feedback. In the last 8 seconds of a turn a card that will not finish
// deploying pulses red with a "将除外" badge (a card that will finish does not); at turn end a banner names what each
// side lost.
//   node work/desktop-dev/test-turnend-feedback-browser.cjs [build.html]
const {chromium}=require('C:/Users/30639/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const assert=require('node:assert/strict');

async function main(){
 const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:900}});
  const errors=[];page.on('pageerror',e=>errors.push(String(e)));
  await page.goto(pathToFileURL(path.resolve(process.argv[2]||'outputs/行走异度-电脑开发版-长战役.html')).href);
  const frame=await page.frameLocator('#mainFrame').frameLocator('#gameFrame').locator('#triggerDialog').elementHandle().then(n=>n.ownerFrame());
  const ids=await frame.evaluate(()=>{
   game=new Game({bot:false,startingPlayer:0,seed:8});
   Object.assign(game,{active:0,turn:3,now:23,turnEndsAt:30,running:true,interactiveOrdering:false,interactiveTriggers:false,autoRoundPause:false});
   for(const p of game.p){p.board.fill(null);p.deck=[];p.hand=[];p.grave=[];p.nextDraw=999;}
   const late=game.card(0,'breaker');Object.assign(late,{state:'deploying',readyAt:41});game.p[0].board[0]=late;
   const soon=game.card(0,'shell');Object.assign(soon,{state:'deploying',readyAt:27});game.p[0].board[1]=soon;
   render();
   return {late:late.id,soon:soon.id};
  });
  assert.equal(await frame.evaluate(id=>game.risksTurnEndBanishment(game.locate(id).u),ids.late),true,'engine: breaker at risk');
  assert.equal(await frame.locator(`[data-unit="${ids.late}"] .fx-card-badge`).textContent(),'将除外');
  assert.match(await frame.locator(`[data-unit="${ids.late}"] .fx-card-badge`).getAttribute('title'),/回合结束时将被除外/);
  assert.equal(await frame.locator(`[data-unit="${ids.soon}"].fx-doomed`).count(),0,'a card that will finish is not marked');
  // Turn end.
  await frame.evaluate(()=>{for(let i=0;i<200&&game.turn===3;i++){Object.assign(game,{roundPausePending:false,running:true,interactiveOrdering:false,interactiveTriggers:false,orderRequest:null,triggerRequest:null});game.tick(.05);}render();});
  assert.ok(await frame.evaluate(id=>game.exiled.some(x=>x.id===id),ids.late),'engine banished the breaker');
  await frame.waitForFunction(()=>[...document.querySelectorAll('#fxBannerLayer .fx-banner')].some(b=>/未完成部署被除外/.test(b.textContent)&&/破阵魔剑士/.test(b.textContent)&&!/空壳载体/.test(b.textContent)),null,{timeout:8000});
  assert.deepEqual(errors,[]);
  console.log('PASS turn-end banishment feedback: red warning in the last 8 s for cards that will not finish, banner naming the banished card');
 }finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exit(1);});
