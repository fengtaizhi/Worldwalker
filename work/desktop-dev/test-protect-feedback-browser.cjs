// 2026-12-01 (browser): feedback for 灰盾守誓者② (hero protection) and 换防号角② (replaces a battle destruction).
//   node work/desktop-dev/test-protect-feedback-browser.cjs [build.html]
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
  const cut=()=>frame.evaluate(()=>({who:document.querySelector('#fxCutIn .fx-cut-who')?.textContent||'',card:document.querySelector('#fxCutIn .previewTitle')?.textContent||'',effect:document.querySelector('#fxCutIn .fx-cut-effect')?.textContent||''}));
  // Advance the engine as a player would (round pause and interactive prompts answered).
  const run=(sec)=>frame.evaluate(sec=>{for(let i=0;i<sec*20;i++){Object.assign(game,{roundPausePending:false,running:true,interactiveOrdering:false,interactiveTriggers:false,orderRequest:null,triggerRequest:null});game.tick(.05);}render();},sec);

  // 1. 灰盾守誓者 sent from the field on the opponent's turn.
  await frame.evaluate(()=>{
   game=new Game({bot:false,startingPlayer:1,seed:6});
   Object.assign(game,{active:1,turn:3,now:0,turnEndsAt:30,running:true,interactiveOrdering:false,interactiveTriggers:false,autoRoundPause:false});
   for(const p of game.p){p.board.fill(null);p.deck=[];p.hand=[];p.grave=[];p.nextDraw=999;}
   const g=game.card(0,'guard');Object.assign(g,{state:'ready',atk:2,hp:6,maxHp:6,charges:1,rechargeAt:0});game.p[0].board[0]=g;
   game.sendGrave(g);render();
  });
  await frame.waitForFunction(()=>/我方发动/.test(document.querySelector('#fxCutIn .fx-cut-who')?.textContent||'')&&/灰盾守誓者/.test(document.querySelector('#fxCutIn .previewTitle')?.textContent||''),null,{timeout:8000});
  assert.match((await cut()).effect,/伤害为 0/);
  await run(1.5);
  assert.ok(await frame.evaluate(()=>game.turn<(game.p[0].guardUntilTurn||0)),'engine protection on');
  assert.match(await frame.locator('.fx-hero-badges[data-for="0"] .fx-hero-badge.fx-ward').textContent(),/护誓/);
  const hp=await frame.evaluate(()=>{const before=game.p[0].hp;game.damage(game.p[0],5);render();return [before,game.p[0].hp];});
  assert.equal(hp[1],hp[0],'damage blocked');
  await frame.waitForFunction(()=>[...document.querySelectorAll('.fx-float')].some(e=>/护誓/.test(e.textContent)),null,{timeout:4000});
  // My next turn starts: protection ends.
  await run(32);
  assert.equal(await frame.evaluate(()=>game.active),0);
  await frame.waitForFunction(()=>[...document.querySelectorAll('#fxBannerLayer .fx-banner b')].some(b=>/护誓结束/.test(b.textContent)),null,{timeout:12000});
  assert.equal(await frame.locator('.fx-hero-badge.fx-ward').count(),0,'marker gone');

  // 2. 换防号角 saves my scout from a lethal attack.
  await page.waitForTimeout(3000);
  const saved=await frame.evaluate(()=>{
   game=new Game({bot:false,startingPlayer:1,seed:7});
   Object.assign(game,{active:1,turn:3,now:0,turnEndsAt:30,running:true,interactiveOrdering:false,interactiveTriggers:false,autoRoundPause:false});
   for(const p of game.p){p.board.fill(null);p.deck=[];p.hand=[];p.grave=[];p.nextDraw=999;}
   const v=game.card(0,'vanguard');Object.assign(v,{state:'ready',atk:3,hp:3,maxHp:3,charges:1,rechargeAt:0});game.p[0].board[0]=v;
   const r=game.card(0,'relief');r.state='grave';game.p[0].grave.push(r);
   const k=game.card(1,'knot');Object.assign(k,{state:'ready',atk:6,hp:5,maxHp:5,charges:1,rechargeAt:0});game.p[1].board[0]=k;
   if(!game.attack(1,k.id,{owner:0,id:v.id}))throw Error('attack refused');
   for(let i=0;i<60&&!game.choices.some(c=>c.code==='relief2');i++){game.running=true;game.tick(.05);}
   const c=game.choices.find(c=>c.code==='relief2');if(!c)throw Error('no relief2 offer');
   const opt=game.choiceOptions(c)[0];
   game.choose(0,c.id,opt.value);
   render();
   return {inHand:game.p[0].hand.some(u=>u.id===v.id)};
  });
  assert.equal(saved.inHand,true,'scout returned to hand by the engine');
  await frame.waitForFunction(()=>/我方发动/.test(document.querySelector('#fxCutIn .fx-cut-who')?.textContent||'')&&/换防号角/.test(document.querySelector('#fxCutIn .previewTitle')?.textContent||''),null,{timeout:12000});
  assert.match((await cut()).effect,/踏雪斥候.*回到手牌/);
  assert.deepEqual(errors,[]);
  console.log('PASS protection feedback (close-up, marker, floating 0, end banner) and Relief Horn close-up naming the saved monster');
 }finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exit(1);});
