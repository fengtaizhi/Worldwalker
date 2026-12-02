const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('C:/Users/30639/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');

async function main(){
 const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:1000}});
  await page.goto(pathToFileURL(path.resolve(process.argv[2])).href,{waitUntil:'domcontentloaded',timeout:40000});
  const view=page.frameLocator('#mainFrame').frameLocator('#gameFrame');
  const frame=await view.locator('#board0').elementHandle({timeout:40000}).then(node=>node.ownerFrame());
  async function setup(owner,blocker,paused=false){
   return frame.evaluate(({owner,blocker,paused})=>{
    resetPlanUI();
    demo=null;
    tutorial=null;
    planning=null;
    game=new Game({bot:false,aiVsAi:false});
    game.tick=()=>{};
    game.turn=2;
    game.active=side=owner;
    game.running=true;
    for(const player of game.p)player.board.fill(null);
    const put=(player,state)=>Object.assign(game.card(player,'shell'),{state,charges:1,readyAt:5,atk:2,hp:7,maxHp:7});
    const attacker=put(owner,'ready');
    game.p[owner].board[0]=attacker;
    const defender=blocker?put(1-owner,blocker):null;
    game.p[1-owner].board[0]=defender;
    if(paused)toggleTacticalPause();
    render();
    return {attacker:attacker.id,defender:defender?.id};
   },{owner,blocker,paused});
  }
  // The board is re-rendered every frame, so the element found by the locator can be replaced before its box is read
  // (boundingBox() then returns null). Retry a few frames before failing.
  const center=async selector=>{
   let box=null;
   for(let i=0;i<10&&!box;i++){box=await view.locator(selector).boundingBox().catch(()=>null);if(!box)await page.waitForTimeout(50);}
   assert(box,selector);
   return [box.x+box.width/2,box.y+box.height/2];
  };
  const drag=async(id,destination)=>{
   const from=await center(`[data-unit="${id}"]`);
   const to=await center(destination);
   await page.mouse.move(...from);
   await page.mouse.down();
   await page.mouse.move(...to,{steps:12});
   await page.mouse.up();
  };
  const targets=()=>frame.evaluate(()=>game.events.map(event=>event.target));
  let ids=await setup(0,null);
  await drag(ids.attacker,'#board0 [data-slot="2"]');
  assert.deepEqual(await targets(),[]);
  await drag(ids.attacker,'#board1 [data-slot="2"]');
  assert.deepEqual(await targets(),[{owner:1,id:'hero'}]);
  ids=await setup(0,'deploying');
  await drag(ids.attacker,'#draw1');
  assert.deepEqual(await targets(),[{owner:1,id:'hero'}]);
  ids=await setup(0,'deploying');
  await drag(ids.attacker,`[data-unit="${ids.defender}"]`);
  assert.deepEqual(await targets(),[{owner:1,id:'hero'}]);
  ids=await setup(0,'ready');
  await drag(ids.attacker,'#board1 [data-slot="2"]');
  assert.deepEqual(await targets(),[]);
  await drag(ids.attacker,`[data-unit="${ids.defender}"]`);
  assert.deepEqual(await targets(),[{owner:1,id:ids.defender}]);
  ids=await setup(1,null);
  await drag(ids.attacker,'#board0 [data-slot="2"]');
  assert.deepEqual(await targets(),[{owner:0,id:'hero'}]);
  ids=await setup(0,null,true);
  const pausePanel=view.locator('#planPanel');
  const visibleButtons=await pausePanel.locator('button:visible').evaluateAll(buttons=>buttons.map(button=>button.id));
  assert.deepEqual(visibleButtons,['planUndo','planResume']);
  assert(!(await view.locator('#pause').isVisible()));
  const panelBox=await pausePanel.boundingBox();
  const boardBox=await view.locator('#board1').boundingBox();
  assert(panelBox.y+panelBox.height<boardBox.y);
  assert.match(await pausePanel.evaluate(panel=>getComputedStyle(panel).backgroundColor),/0\.48\)/);
  await drag(ids.attacker,'#board1 [data-slot="2"]');
  assert.deepEqual(await frame.evaluate(()=>planning.actions.map(action=>[action.method,action.args[2]])),[['attack',{owner:1,id:'hero'}]]);
  await view.locator('#planUndo').click();
  assert.equal(await frame.evaluate(()=>planning.actions.length),0);
  await drag(ids.attacker,'#board1 [data-slot="2"]');
  await view.locator('#planResume').click();
  assert.equal(await frame.evaluate(()=>planning),null);
  assert(await view.locator('#pause').isVisible());
  assert.deepEqual(await targets(),[{owner:1,id:'hero'}]);
  console.log('PASS browser drag: empty slot, half-field background, deployment, monster blocking, both sides and tactical pause');
 }finally{await browser.close();}
}
main().catch(error=>{console.error(error);process.exitCode=1;});
