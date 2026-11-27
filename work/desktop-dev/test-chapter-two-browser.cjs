const {chromium}=require('C:/Users/30639/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const {pathToFileURL}=require('node:url'),path=require('node:path'),assert=require('node:assert/strict');
(async()=>{
 const watchdog=setTimeout(()=>{console.error('Browser test watchdog expired');process.exit(1);},180000);
 console.log('Launching headless Chrome');
 const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,timeout:12000});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:900}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const input=process.argv.slice(2).find(argument=>!argument.startsWith('--'))||'outputs/行走异度-电脑开发版-长战役.html';
  await page.goto(pathToFileURL(path.resolve(input)).href,{waitUntil:'domcontentloaded',timeout:40000});
  console.log('Developer page loaded');
  page.setDefaultTimeout(10000);
  await page.frameLocator('#mainFrame').frameLocator('#gameFrame').locator('#enterCampaign').click({timeout:20000});
  const camp=page.frameLocator('#campaignFrame');
  const map=camp.locator('#campaignTerrain');
  const verifyMap=async chapter=>{
   assert.equal(await map.getAttribute('data-chapter'),chapter);
   assert.equal(await map.evaluate(el=>el.localName),'rect');
   assert.equal(await map.evaluate(el=>getComputedStyle(el).fill),'rgb(238, 226, 196)');
   assert.equal(await map.evaluate(el=>getComputedStyle(el).filter),'none');
  };
  await verifyMap('1');
  const seed=42;
  await camp.locator('#story').evaluate((_,value)=>{run.seed=value;},seed);
  await camp.locator('[data-chapter-start="preview"]').click({timeout:15000});
  const graph=()=>camp.locator('#story').evaluate(()=>run.nodes.filter(n=>n.chapter===2));
  const expected=await graph();
  assert.equal(new Set(expected.map(n=>n.depth)).size,30);
  assert.equal(await camp.locator('#map').getAttribute('viewBox'),'0 0 5900 1500');
  await verifyMap('2');
  console.log('Chapter preview started');
  if(process.argv.includes('--map-only')){
   await camp.locator('[data-node="c2-N01"]').waitFor();
   assert.deepEqual(errors,[]);
   console.log('PASS blank parchment and both chapter overlays');
   return;
  }
  assert.match(await camp.locator('#campaignChapterNumber').textContent(),/CHAPTER II$/);
  const click=selector=>camp.locator(selector).evaluate(element=>{
   element.dispatchEvent(new MouseEvent('click',{bubbles:true}));
  });
  async function enter(id){
   console.log('Entering',id);
   await camp.locator('#story').evaluate((_,target)=>{
    // Skip ordinary intermediary locations to exercise the targeted narrative UI.
    const queue=run.frontier.map(id=>[id]),seen=new Set();
    let route;
    for(const path of queue){
     const id=path.at(-1);
     if(seen.has(id))continue;
     if(id===target){route=path;break;}
     seen.add(id);
     for(const next of C.node(id,run).next)queue.push([...path,next]);
    }
    if(!route)throw Error('Missing route to '+target);
    for(const id of route.slice(0,-1)){
     C.enter(run,id);
     if(run.phase==='map')continue;
     if(run.phase==='story')WorldwalkerChapterTwo.finishScene(C,run,WorldwalkerChapterTwo.decisionOptions(id)[0]);
     else C.complete(run);
    }
    render();
   },'c2-'+id);
   await click('[data-node="c2-'+id+'"]');
   await click('[data-action="enter"]');
  }
  async function battle(id){
   await enter(id);
   console.log('Waiting for battle',id);
   const battleView=camp.frameLocator('#battleFrame').frameLocator('#gameFrame');
   await battleView.locator('#board0').waitFor({state:'visible',timeout:15000});
   console.log('Battle ready',id);
   // This drives the normal result callback with a synthetic victory for UI routing.
   await camp.locator('#story').evaluate((_,battleId)=>window.CampaignBattle.finish('c2-'+battleId,true,25),id);
   const skip=camp.locator('#modal[open] [data-chapter-skip]');
   await skip.waitFor({state:'visible'});
   await skip.evaluate(button=>button.click());
  }
  await enter('N01');await click('[data-chapter-choice="continue"]');
  await battle('N02');
  await enter('N03');await click('[data-chapter-choice="decline"]');
  await enter('N05');await click('[data-chapter-choice="continue"]');
  await enter('N07');await click('[data-chapter-choice="continue"]');
  await enter('N08');
  assert.match(await camp.locator('#story').textContent(),/上一次你保持了距离|You kept your distance/);
  await click('[data-chapter-choice="continue"]');
  await battle('N09');
  await enter('N10');
  await click('[data-chapter-choice="shared"]');
  assert.match(await camp.locator('#story').textContent(),/证据已有归处|Evidence Has a Custodian/);
  await page.reload({waitUntil:'domcontentloaded',timeout:15000});
  await page.frameLocator('#mainFrame').frameLocator('#gameFrame').locator('#enterCampaign').click({timeout:20000});
  await camp.locator('#story h2').waitFor();
  assert.match(await camp.locator('#story').textContent(),/证据已有归处|Evidence Has a Custodian/);
  assert.deepEqual(errors,[]);
  assert.deepEqual(await graph(),expected);
  console.log('PASS browser chapter preview, map navigation, real battle view, reward skip, branching dialogue and ending reload');
 }catch(error){
  console.error('Test failed before closing browser:',error.message);
  throw error;
 }finally{await browser.close();clearTimeout(watchdog);}
})().catch(e=>{console.error(e.message);process.exitCode=1;});
