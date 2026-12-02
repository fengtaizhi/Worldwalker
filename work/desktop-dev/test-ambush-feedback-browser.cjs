// 2026-12-01 (browser): 伏期 (Ambush) feedback. Armed → the ambusher's hero shows "伏期待命" (both sides see it) and a
// banner names the source; triggered → banner + the entering monster is marked; turn end → "伏期兑现" when it is banished.
//   node work/desktop-dev/test-ambush-feedback-browser.cjs [build.html]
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
  const banners=()=>frame.evaluate(()=>[...document.querySelectorAll('#fxBannerLayer .fx-banner b')].map(b=>b.textContent));
  // 1. Armed: my 迟滞封条 with no enemy monster becomes an ambush.
  await frame.evaluate(()=>{
   game=new Game({bot:false,startingPlayer:0,seed:3});
   Object.assign(game,{active:0,turn:2,now:0,turnEndsAt:30,running:true,interactiveOrdering:false,interactiveTriggers:false,autoRoundPause:false});
   for(const p of game.p){p.board.fill(null);p.deck=[];p.hand=[];p.grave=[];p.nextDraw=999;}
   const note=game.card(0,'delaynote');note.state='hand';game.p[0].hand.push(note);
   game.play(0,note.id);
   while(game.now<note.readyAt+1.5)game.tick(.05);
   render();
  });
  assert.equal(await frame.evaluate(()=>game.shadowAmbush?.[0]?.length),1,'ambush queued by the engine');
  assert.match(await frame.locator('.fx-hero-badges[data-for="0"] .fx-hero-badge').textContent(),/伏期待命/,'armed marker on my hero');
  assert.ok((await frame.locator('.fx-hero-badges[data-for="0"] .fx-hero-badge').getAttribute('title')).includes('迟滞封条'),'tooltip names the source');
  assert.ok((await banners()).some(t=>/埋下伏期/.test(t)),'armed banner');
  // 2. Triggered: the enemy's next monster enters on its turn.
  const victim=await frame.evaluate(()=>{
   game.endTurn();
   // render() turns the round pause on; resume as the player would.
   game.roundPausePending=false;game.running=true;
   const u=game.card(1,'spark');u.state='hand';game.p[1].hand.push(u);
   if(!game.play(1,u.id,undefined,0))throw Error('enemy monster could not enter');
   game.tick(.05);render();
   return u.id;
  });
  // Triggered: revealed as a close-up of the card that set it (迟滞封条).
  await frame.waitForFunction(()=>/伏期触发/.test(document.querySelector('#fxCutIn .fx-cut-who')?.textContent||'')&&/迟滞封条/.test(document.querySelector('#fxCutIn .previewTitle')?.textContent||''),null,{timeout:12000});
  assert.equal(await frame.locator(`[data-unit="${victim}"] .fx-card-badge`).textContent(),'伏期','victim marked');
  assert.equal(await frame.locator('.fx-hero-badges[data-for="0"] .fx-hero-badge').count(),0,'armed marker gone once used');
  // 3. Paid off: at turn end the victim is banished.
  // render() also turns interactive ordering and trigger prompts back on; answer them the way the engine AI would.
  await frame.evaluate(()=>{for(let i=0;i<2000&&game.turn===3&&!game.ended;i++){Object.assign(game,{roundPausePending:false,running:true,interactiveOrdering:false,interactiveTriggers:false,orderRequest:null,triggerRequest:null});game.tick(.05);}render();});
  assert.ok(await frame.evaluate(id=>game.exiled.some(x=>x.id===id),victim),'victim banished by the engine');
  await frame.waitForFunction(()=>[...document.querySelectorAll('#fxBannerLayer .fx-banner b')].some(b=>/伏期兑现/.test(b.textContent)),null,{timeout:15000});
  assert.deepEqual(errors,[]);
  console.log('PASS ambush feedback: armed marker + banner, trigger banner + card marker, resolution banner');
 }finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exit(1);});
