// 2026-11-29 regression (browser): saved settings used to carry every card's atk/hp/deploy and override the card data,
// so balance changes never reached a browser that had saved settings once. A saved copy from other card data must now
// be ignored, while an edit made with the current card data (debug settings) is kept.
//   node work/desktop-dev/test-stale-config-browser.cjs [build.html]
const {chromium}=require('C:/Users/30639/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const assert=require('node:assert/strict');

async function main(){
 const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:900}});
  const url=pathToFileURL(path.resolve(process.argv[2]||'outputs/行走异度-电脑开发版-长战役.html')).href;
  const game=async()=>{const f=await page.frameLocator('#mainFrame').frameLocator('#gameFrame').locator('#triggerDialog').elementHandle().then(n=>n.ownerFrame());return f;};
  await page.goto(url);
  let f=await game();
  const current=await f.evaluate(()=>({atk:CARDS.sacrifice.atk,hp:CARDS.sacrifice.hp,stamp:game.c.cardStamp}));
  assert.ok(current.stamp,'config carries a card stamp');
  // 1. A stale saved config (old stats, no stamp) is ignored.
  await f.evaluate(()=>{const c=JSON.parse(JSON.stringify(game.c));delete c.cardStamp;c.cards.sacrifice.atk=1;c.cards.sacrifice.hp=2;localStorage.setItem('worldwalker-bilingual-config',JSON.stringify(c));});
  await page.reload();f=await game();
  const after=await f.evaluate(()=>({atk:game.c.cards.sacrifice.atk,hp:game.c.cards.sacrifice.hp}));
  assert.deepEqual(after,{atk:current.atk,hp:current.hp},'stale stats ignored');
  // 2. An edit saved with the current stamp is kept.
  await f.evaluate(()=>{const c=JSON.parse(JSON.stringify(game.c));c.cards.sacrifice.atk=9;localStorage.setItem('worldwalker-bilingual-config',JSON.stringify(c));});
  await page.reload();f=await game();
  assert.equal(await f.evaluate(()=>game.c.cards.sacrifice.atk),9,'current-stamp edit kept');
  await f.evaluate(()=>localStorage.removeItem('worldwalker-bilingual-config'));
  console.log('PASS stale card stats in saved settings are ignored; edits with the current card data are kept ('+current.atk+'/'+current.hp+')');
 }finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exit(1);});
