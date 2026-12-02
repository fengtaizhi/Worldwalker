// 2026-11-29 regression (browser): two once-per-name triggers offered together.
// Checking one greys out the other with a note; unchecking restores it; a refused pair never enters target selection
// (it used to come back to the trigger window after every target was picked). Covers an oncePerName choice
// (拾灰祭徒, handled by the old page code) and a selected-card limit the old code missed (抄名侍祭).
//   node work/desktop-dev/test-trigger-usage-browser.cjs [build.html]
const {chromium}=require('C:/Users/30639/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const assert=require('node:assert/strict');

async function scenario(page,key,deck){
 const view=page.frameLocator('#mainFrame').frameLocator('#gameFrame');
 const frame=await view.locator('#triggerDialog').elementHandle().then(node=>node.ownerFrame());
 const ids=await frame.evaluate(({key,deck})=>{
  game=new Game({bot:false});
  Object.assign(game,{active:0,turn:2,now:5,turnEndsAt:30,running:true,interactiveTriggers:true});
  side=0;
  for(const player of game.p){player.board.fill(null);player.hand=[];}
  game.p[0].deck=deck.map(k=>Object.assign(game.card(0,k),{state:'deck'}));
  const units=[0,1].map(slot=>{const u=Object.assign(game.card(0,key),{state:'deploying',readyAt:5,atk:3,hp:5,maxHp:5,charges:0});game.p[0].board[slot]=u;return u;});
  for(const u of units)game.resolve(u);
  game.drain();
  game.prepareTriggerChoice();
  render();
  return game.triggerRequest?game.triggerRequest.ids:[];
 },{key,deck});
 assert.equal(ids.length,2,key+': two trigger rows');
 const [a,b]=ids;
 await view.locator('#triggerUse'+a).check();
 assert.equal(await view.locator('#triggerUse'+b).isDisabled(),true,key+': second row greyed after checking the first');
 assert.equal(await view.locator('#triggerUse'+b).locator('xpath=..').locator('.trigger-usage-note').isVisible(),true,key+': note shown');
 await view.locator('#triggerUse'+a).uncheck();
 assert.equal(await view.locator('#triggerUse'+b).isDisabled(),false,key+': restored after unchecking');
 // Force both checked (as an older page state could) and confirm: no target selection, the window stays with an error.
 await frame.evaluate(([a,b])=>{for(const id of [a,b]){const el=document.getElementById('triggerUse'+id);el.disabled=false;el.checked=true;}},[a,b]);
 await view.locator('#triggerConfirm').click();
 assert.equal(await view.locator('#visualPicker').isVisible(),false,key+': refused pair does not open target selection');
 assert.ok(await frame.evaluate(()=>!!game.triggerRequest),key+': trigger window kept');
 // One checked: target selection opens and the choice resolves.
 await frame.evaluate(b=>{const el=document.getElementById('triggerUse'+b);el.checked=false;el.dispatchEvent(new Event('change',{bubbles:true}));},b);
 await view.locator('#triggerConfirm').click();
 await view.locator('#visualPicker').waitFor({state:'visible'});
 const card=view.locator('#visualPicker [data-vp-value]').first();
 if(await card.count())await card.click();
 await frame.waitForFunction(ids=>!game.triggerRequest||!game.triggerRequest.ids.some(id=>ids.includes(id)),ids);
 return key;
}

async function main(){
 const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:900}});
  await page.goto(pathToFileURL(path.resolve(process.argv[2]||'outputs/行走异度-电脑开发版-长战役.html')).href);
  const done=[];
  done.push(await scenario(page,'cinderkeeper',['imp','sacrifice','rebirth','imp']));
  done.push(await scenario(page,'namescribe',['emptyinvitation','finalverse','reverseseating','lingeringchant']));
  console.log('PASS trigger usage in the browser:',done.join(', '));
 }finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exit(1);});
