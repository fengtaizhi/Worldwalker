const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const {chromium}=require('C:/Users/30639/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');

async function main(){
 const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:900}});
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto(pathToFileURL(path.resolve('outputs/行走异度-电脑开发版.html')).href);
  const view=page.frameLocator('#mainFrame').frameLocator('#gameFrame');
  await view.locator('#openMatch').click();
  await view.locator('#editDeck0').click();
  await view.locator('#deckFilter').selectOption('drafts');
  // The "new cards" filter lists build.py selected_names (35 named + orbit + tide keys).
  assert.equal(await view.locator('#deckCatalogue .deck-row').count(),80);
  await view.locator('[data-deck-plus="avalanche"]').click();
  assert.equal(await view.locator('[data-editor-count="avalanche"]').inputValue(),'1');
  await view.locator('#closeDeckEditor').click();

  const frame=await (await view.locator('#triggerDialog').elementHandle()).ownerFrame();
  const ids=await frame.evaluate(()=>{
   for(const dialog of document.querySelectorAll('dialog[open]'))dialog.close();
   game=new Game({bot:false,startingPlayer:0});
   Object.assign(game,{active:0,turn:2,running:true,interactiveTriggers:true,interactiveOrdering:false,tick:()=>{}});
   side=0;
   for(const p of game.p){p.board.fill(null);p.hand=[];p.grave=[];p.deck=[];}
   const spell=Object.assign(game.card(0,'emptyinvitation'),{state:'deploying',readyAt:0});
   game.p[0].board[0]=spell;
   const a=game.card(0,'unansweredseat'),b=game.card(0,'misnamedwitness');
   game.p[0].deck.push(a,b);
   game.drain();
   game.prepareTriggerChoice();
   render();
   return {a:a.id,b:b.id};
  });
  const first=await frame.evaluate(()=>game.triggerRequest.ids[0]);
  await view.locator('#triggerUse'+first).check();
  await view.locator('#triggerConfirm').click();
  await view.locator('#visualPicker [data-vp-card="'+ids.a+'"]').click();
  const second=await frame.evaluate(()=>game.triggerRequest.ids[0]);
  assert.notEqual(second,first);
  assert.equal(await view.locator('#triggerUse'+second).isChecked(),true);
  await view.locator('#triggerConfirm').click();
  await view.locator('#visualPicker [data-vp-card="'+ids.b+'"]').click();
  await frame.evaluate(()=>{game.now=game.effects[0].at;game.drain();render();});
  assert.deepEqual(await frame.evaluate(()=>game.p[0].grave.filter(u=>u.kind==='unit').map(u=>u.key)),['unansweredseat','misnamedwitness']);
  assert.deepEqual(errors,[]);
  console.log('PASS browser: 25 new cards in deck editor; two-stage Invitation selection; both monsters reach the graveyard.');
 }finally{await browser.close();}
}
main().catch(error=>{console.error(error);process.exitCode=1;});

