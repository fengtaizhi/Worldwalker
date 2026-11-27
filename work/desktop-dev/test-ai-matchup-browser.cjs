const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const {chromium}=require('C:/Users/30639/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');

async function main(){
 const browser=await chromium.launch({
  headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'
 });
 try{
  const page=await browser.newPage({viewport:{width:1440,height:900}});
  await page.goto(pathToFileURL(path.resolve('outputs/行走异度-电脑开发版.html')).href);
  const view=page.frameLocator('#mainFrame').frameLocator('#gameFrame');
  const button=view.locator('#openMatch');
  const frame=await button.elementHandle().then(node=>node.ownerFrame());
  await button.click();
  await view.locator('#matchDeck0').selectOption('warband');
  await view.locator('#matchDeck1').selectOption('beat');
  await view.locator('#matchupAI').click();
  const actual=await frame.evaluate(()=>({
   decks:game.c.deckTypes,
   sizes:game.p.map(p=>p.hand.length+p.deck.length),
   running:game.running,
   ai:game.c.aiVsAi,
   fixed:game.c.fixedOpening
  }));
  assert.deepEqual(actual,{decks:['warband','beat'],sizes:[30,30],running:true,ai:true,fixed:false});
  assert.equal(await frame.evaluate(()=>game.p[1].deck.concat(game.p[1].hand).filter(
   card=>['snowlinecourier','snowlinemandate'].includes(card.key)).length),2);
  console.log('PASS browser: selected Redvein Arms and Snowline in the real AI-vs-AI match dialog');
  await frame.evaluate(()=>{const menu=$('snowlinePractice').closest('details');if(menu)menu.open=true;});
  await view.locator('#snowlinePractice').click();
  const ids=await frame.evaluate(()=>{
   if(planning)toggleTacticalPause();
   game.tick=()=>{};
   const {board,deck,hand}=game.p[0],scout=board.find(u=>u?.key==='vanguard');
   const courier=hand.find(u=>u.key==='snowlinecourier'),mandate=deck.find(u=>u.key==='snowlinemandate');
   const breaker=board.find(u=>u?.key==='breaker');
   game.useAbility(0,breaker.id,2,mandate.id);
   game.now=1;game.drain();game.now=4;game.drain();render();
   return {scout:scout.id,courier:courier.id,slot:board.indexOf(scout),
    choice:game.choices.find(c=>c.code==='snowlinemandate1').id};
  });
  await view.locator('[data-choice="'+ids.choice+'"]').click();
  const target=view.locator('.slot.vp-eligible[data-id="'+ids.scout+'"]');
  await target.waitFor();
  const box=await target.boundingBox();
  assert(box);
  await page.mouse.click(box.x+box.width/2,box.y+box.height/2);
  await view.locator('[data-vp-card="'+ids.courier+'"]').click();
  const swapped=await frame.evaluate(ids=>{
   game.now=5;game.drain();
   return {card:game.p[0].board[ids.slot].id,readyAt:game.p[0].board[ids.slot].readyAt};
  },ids);
  assert.deepEqual(swapped,{card:ids.courier,readyAt:7});
  console.log('PASS browser: Snowline practice, battlefield selection, then hand selection and same-slot deployment');
 }finally{await browser.close();}
}
main().catch(error=>{console.error(error);process.exitCode=1;});
