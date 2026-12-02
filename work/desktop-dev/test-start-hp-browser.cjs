// 2026-11-30 (browser): a new campaign run starts at 50 HP, even when the browser holds campaign settings saved under
// the old defaults (startHp 36, no stamp).
//   node work/desktop-dev/test-start-hp-browser.cjs [build.html]
const {chromium}=require('C:/Users/30639/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const assert=require('node:assert/strict');

async function main(){
 const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:900}});
  const errors=[];page.on('pageerror',e=>errors.push(String(e)));
  await page.goto(pathToFileURL(path.resolve(process.argv[2]||'outputs/行走异度-电脑开发版-长战役.html')).href,{waitUntil:'domcontentloaded'});
  // Old settings without a stamp, and no saved run (a new run is created on entry).
  await page.evaluate(()=>{localStorage.setItem('worldwalker-campaign-config',JSON.stringify({deckMin:30,deckMax:60,startHp:36,startGold:30,packSize:6,packChoices:3,restHeal:14,battleGold:25,eliteGold:50,bossGold:70,shopBase:35,shopStep:10,nodes:{}}));for(const k of Object.keys(localStorage))if(/adventure|campaign-run|worldwalker-run/.test(k))localStorage.removeItem(k);});
  await page.reload({waitUntil:'domcontentloaded'});
  await page.evaluate(()=>openCampaign({},'campaign'));
  await page.waitForFunction(()=>document.getElementById('campaignFrame').contentDocument?.getElementById('story'));
  const campaign=page.frame({name:'campaignFrame'});
  const hp=await campaign.evaluate(()=>({hp:run.hp,maxHp:run.maxHp}));
  assert.deepEqual(hp,{hp:50,maxHp:50},'new run HP');
  assert.deepEqual(errors,[]);
  console.log('PASS new campaign run starts at 50/50 despite old saved settings');
 }finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exit(1);});
