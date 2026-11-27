const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {chromium}=require('C:/Users/30639/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const {createEnvironment}=require('../batch-playtest/training-environment.cjs');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
 try{
  const page=await browser.newPage({viewport:{width:1600,height:1000}}),errors=[];
  page.on('pageerror',error=>{errors.push(error.message);console.log('BROWSER ERROR',error.message);});
  await page.goto(pathToFileURL(path.resolve('outputs/Worldwalker-AI观战.html')).href);
  await page.waitForFunction(()=>!document.querySelector('#start').disabled,{timeout:30000});
  const seed=Number(process.argv[2]||42);
  await page.locator('#seed').fill(String(seed));
  await page.locator('#start').click();
  await page.locator('#pause').click();
  await page.waitForTimeout(100);
  await page.evaluate(()=>WorldwalkerSpectator.step(3));
  await page.waitForFunction(()=>{const c=document.querySelector('#campaign').contentWindow;return c.document.querySelector('#battleFrame')?.contentWindow.document.querySelector('#gameFrame')?.contentWindow.SpectatorBattle;},{timeout:30000});
  console.log('Battle loaded',await page.evaluate(()=>WorldwalkerSpectator.state()));
  await page.evaluate(()=>WorldwalkerSpectator.step(1));
  const state=()=>page.evaluate(()=>document.querySelector('#campaign').contentWindow.document.querySelector('#battleFrame').contentWindow.document.querySelector('#gameFrame').contentWindow.SpectatorBattle.state());
  const before=await state();await page.waitForTimeout(250);assert.equal((await state()).time,before.time,'pause freezes simulation');
  await page.screenshot({path:'work/spectator/battle.png'});
  // Advance the actual browser engine with the same 50ms steps as offline evaluation.
  for(let i=0;i<450;i++){
   const result=await page.evaluate(()=>{WorldwalkerSpectator.step(5);return WorldwalkerSpectator.state();});
   if(result.finished){fs.writeFileSync('work/spectator/browser-result.json',JSON.stringify(result,null,2));break;}
   await page.waitForTimeout(3);
  }
  const final=await page.evaluate(()=>WorldwalkerSpectator.state());
  assert(final.finished,'campaign must finish');
  const model=JSON.parse(fs.readFileSync('work/spectator/model.json'));
  const expected=createEnvironment('outputs/Worldwalker训练数据/运行环境-v1/game.html').episode(seed,model.weights,{detailed:true});
  assert.equal(final.phase,expected.result.outcome);
  assert.equal(final.hp,expected.result.hp);
  assert.deepEqual(final.deck,expected.result.deck);
  assert.deepEqual(final.relics,expected.result.relics);
  assert.deepEqual(final.battleResults,expected.data.battles.map(b=>({nodeId:b.nodeId,win:b.result==='win',hp:b.hpEnd,enemyHp:b.enemyHpEnd,seconds:b.seconds})));
  assert.equal(errors.length,0,errors.join('\n'));
  await page.locator('#import').setInputFiles('work/spectator/model.json');
  await page.waitForFunction(()=>document.querySelector('#status').textContent.includes('已导入模型'));
  assert.equal(await page.evaluate(()=>WorldwalkerSpectator.playing()),false);
  await page.locator('#start').click();
  await page.locator('#speed').selectOption('8');
  await page.waitForFunction(()=>{const c=document.querySelector('#campaign').contentWindow;return c.document.querySelector('#battleFrame')?.contentWindow.document.querySelector('#gameFrame')?.contentWindow.SpectatorBattle;},{timeout:30000});
  await page.waitForTimeout(400);
  assert((await state()).time>=1,'8x playback advances the browser engine');
  await page.locator('#pause').click();
  const paused=(await state()).time;await page.waitForTimeout(150);assert.equal((await state()).time,paused);
  console.log(JSON.stringify({outcome:final.phase,hp:final.hp,wins:final.battles,battles:final.battleResults.map(({nodeId,seconds,hp})=>({nodeId,seconds,hp}))}));
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
