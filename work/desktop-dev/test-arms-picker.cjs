const {chromium}=require('C:/Users/30639/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const assert=require('node:assert/strict');

async function main(){
 const browser=await chromium.launch({
  executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless:true
 });
 try{
  const page=await browser.newPage({viewport:{width:1440,height:900}});
  await page.goto(pathToFileURL(path.resolve('outputs/行走异度-电脑开发版.html')).href);
  const view=page.frameLocator('#mainFrame').frameLocator('#gameFrame');
  const frame=await view.locator('#triggerDialog').elementHandle().then(node=>node.ownerFrame());
  const ids=await frame.evaluate(()=>{
   game=new Game({bot:false});
   Object.assign(game,{active:0,turn:2,running:true,interactiveTriggers:true});
   side=0;
   for(const player of game.p)player.board.fill(null);
   const ready=Object.assign(game.card(0,'brokencragguard'),{state:'ready',atk:5,hp:5,maxHp:5});
   const pending=Object.assign(game.card(1,'brokencragguard'),{state:'deploying',atk:7,hp:5,maxHp:5,readyAt:30});
   const spell=Object.assign(game.card(0,'temperedsteelblade'),{state:'deploying',readyAt:0});
   game.p[0].board[0]=ready;
   game.p[0].board[1]=spell;
   game.p[1].board[0]=pending;
   game.drain();
   game.prepareTriggerChoice();
   render();
   return {choice:game.triggerRequest.ids[0],ready:ready.id,pending:pending.id,spell:spell.id};
  });
  await view.locator('#triggerUse'+ids.choice).check();
  await view.locator('#triggerConfirm').click();
  await view.locator('#visualPicker').waitFor({state:'visible'});
  assert.equal(await view.locator('.slot.vp-eligible[data-id="'+ids.pending+'"]').count(),0);
  await frame.evaluate(id=>{
   const button=document.querySelector('.slot.vp-eligible[data-id="'+id+'"]');
   assertTarget(button);
   function assertTarget(el){
    if(!el)throw Error('Deployed monster was not highlighted');
    el.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerId:1}));
    el.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerId:1}));
   }
  },ids.ready);
  await view.locator('#visualPicker').waitFor({state:'hidden'});
  assert.equal(await frame.evaluate(ids=>{
   if(game.orderRequest)game.confirmEffectOrder(0,game.orderRequest.ids);
   while(game.effects.length){game.now=Math.max(...game.effects.map(e=>e.at));game.drain();}
   return game.sourceOnField(ids.spell).boundId;
  },ids),ids.ready);
  const rescue=await frame.evaluate(()=>{
   game=new Game({bot:false});
   Object.assign(game,{active:0,turn:2,running:true,interactiveTriggers:true});
   side=0;
   for(const player of game.p)player.board.fill(null);
   const champion=Object.assign(game.card(0,'armschampion'),{state:'ready',atk:5,hp:6,maxHp:6});
   const cost=Object.assign(game.card(0,'challengebanner'),{state:'ready',boundId:champion.id});
   game.p[0].board[0]=champion;
   game.p[0].board[1]=cost;
   game.damage(champion,7);
   game.clean();
   game.prepareTriggerChoice();
   render();
   return {id:game.triggerRequest.ids[0],unit:champion.id,cost:cost.id};
  });
  await view.locator('#triggerUse'+rescue.id).check();
  await view.locator('#triggerConfirm').click();
  await view.locator('#visualPicker').waitFor({state:'visible'});
  await frame.evaluate(id=>{
   const cost=document.querySelector('.slot.vp-eligible[data-id="'+id+'"]');
   if(!cost)throw Error('Arms sacrifice cost was not highlighted');
   cost.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerId:1}));
   cost.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerId:1}));
  },rescue.cost);
  await view.locator('#visualPicker').waitFor({state:'hidden'});
  assert.deepEqual(await frame.evaluate(({unit,cost})=>[game.sourceOnField(unit).hp,game.locate(cost).zone],rescue),[1,'grave']);
  console.log('PASS browser: select an Arms trigger on the battlefield, exclude the deploying monster, bind the ready target');
  console.log('PASS browser: pay an Arms sacrifice in the trigger picker and keep the champion at 1 HP');
 }finally{await browser.close();}
}
main().catch(error=>{console.error(error);process.exitCode=1;});
