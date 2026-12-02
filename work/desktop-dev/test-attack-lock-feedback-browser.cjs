// 2026-12-01 (browser): 持盾卫士① feedback. Discarding it on the opponent's turn shows a close-up of the card
// (activating side + effect) while time is frozen, then a "禁止攻击宣言" banner, and both heroes carry a "禁攻" marker
// for the rest of the turn; the freeze is released afterwards.
//   node work/desktop-dev/test-attack-lock-feedback-browser.cjs [build.html]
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
  // The opponent's turn; it has a ready monster that could attack; I hold 持盾卫士.
  const used=await frame.evaluate(()=>{
   game=new Game({bot:false,startingPlayer:1,seed:4});
   Object.assign(game,{active:1,turn:3,now:0,turnEndsAt:30,running:true,interactiveOrdering:false,interactiveTriggers:false,autoRoundPause:false});
   for(const p of game.p){p.board.fill(null);p.deck=[];p.hand=[];p.grave=[];p.nextDraw=999;}
   const foe=game.card(1,'knot');Object.assign(foe,{state:'ready',atk:4,hp:5,maxHp:5,charges:1,rechargeAt:0});game.p[1].board[0]=foe;
   const shield=game.card(0,'bulwark');shield.state='hand';game.p[0].hand.push(shield);
   const ok=game.handAbility(0,shield.id);
   render();
   return ok;
  });
  assert.equal(used,true,'持盾卫士 discarded from hand on the opponent turn');
  // Close-up: my side, 持盾卫士, the effect; time frozen.
  await frame.waitForFunction(()=>/我方发动/.test(document.querySelector('#fxCutIn .fx-cut-who')?.textContent||'')&&/持盾卫士/.test(document.querySelector('#fxCutIn .previewTitle')?.textContent||''),null,{timeout:8000});
  assert.match(await frame.locator('#fxCutIn .fx-cut-effect').textContent(),/攻击宣言/);
  assert.equal(await frame.evaluate(()=>campaignViewSuspended),true,'time frozen during the close-up');
  // Resolution after the 1 s windup: banner and markers on both heroes.
  await frame.evaluate(()=>{for(let i=0;i<40;i++){Object.assign(game,{running:true,roundPausePending:false});game.tick(.05);}render();});
  assert.equal(await frame.evaluate(()=>game.attackLockTurn===game.turn),true,'engine locked attacks');
  await frame.waitForFunction(()=>[...document.querySelectorAll('#fxBannerLayer .fx-banner b')].some(b=>/禁止攻击宣言/.test(b.textContent)),null,{timeout:8000});
  for(const o of [0,1]){
   const badge=frame.locator(`.fx-hero-badges[data-for="${o}"] .fx-hero-badge.fx-lock`);
   assert.match(await badge.textContent(),/禁攻/);
   assert.match(await badge.getAttribute('title'),/我方从手牌丢弃了持盾卫士/);
  }
  // The freeze is released once the queue is empty.
  await frame.waitForFunction(()=>!campaignViewSuspended,null,{timeout:8000});
  // Next turn: the lock and its markers are gone.
  await frame.evaluate(()=>{game.endTurn();render();});
  assert.equal(await frame.locator('.fx-hero-badge.fx-lock').count(),0,'markers gone next turn');
  assert.deepEqual(errors,[]);
  console.log('PASS attack lock feedback: close-up with time frozen, lock banner, hero markers with source, released next turn');
 }finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exit(1);});
