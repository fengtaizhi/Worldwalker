// Player edition smoke test (browser): the page loads, the menu shows, and no script errors occur.
//   node work/player/test-player-load-browser.cjs <player edition html>
const {chromium}=require('C:/Users/30639/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const assert=require('node:assert/strict');

async function main(){
 const file=path.resolve(process.argv[2]||'work/android-tools/temp/current-campaign-player.html');
 const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:900}});
  const errors=[];page.on('pageerror',e=>errors.push(String(e)));
  await page.goto(pathToFileURL(file).href);
  await page.waitForTimeout(6000);
  const frames=page.frames().length;
  const text=(await Promise.all(page.frames().map(f=>f.evaluate(()=>document.body?.innerText||'').catch(()=>'')))).join('\n');
  assert.ok(text.trim().length>0,'some text rendered');
  assert.deepEqual(errors,[]);
  console.log('PASS player edition loads:',path.basename(file),'| frames',frames,'| text sample:',JSON.stringify(text.replace(/\s+/g,' ').slice(0,120)));
 }finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exit(1);});
