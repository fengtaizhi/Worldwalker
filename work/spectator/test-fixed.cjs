const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('C:/Users/30639/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const {factions,createExperiment}=require('../batch-playtest/fixed-combat.cjs');

async function main(){
 const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
 try{
  const page=await browser.newPage({viewport:{width:1600,height:1000}}),errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto(pathToFileURL(path.resolve('outputs/Worldwalker-AI观战.html')).href+'#fixed');
  await page.locator('#start').waitFor();
  const saved='outputs/Worldwalker训练数据/固定卡组训练记录/';
  await page.locator('#import').setInputFiles(saved+'beat-checkpoint.json');
  await page.waitForFunction(()=>document.querySelector('#fixedFaction').value==='beat');
  await page.locator('#import').setInputFiles(saved+'time-model.json');
  await page.waitForFunction(()=>document.querySelector('#fixedFaction').value==='time');
  await page.locator('#showDeck').click();
  assert.match(await page.locator('#deckTitle').textContent(),/烬契.*30 张/);
  assert.match(await page.locator('#deckCards').textContent(),/引火学徒/);
  await page.locator('#deckDialog button').click();
  for(const faction of factions){
   const model=JSON.parse(fs.readFileSync(saved+faction+'-checkpoint.json'));
   const env=createExperiment('outputs/Worldwalker训练数据/运行环境-v2/game.html',{faction});
   for(const variant of [0,1,2]){
    const seed=800001*18+variant*6+variant,mode=variant===1?'baseline':'trained';
    const expected=env.episode(seed,mode==='trained'?model.weights:null).result;
    await page.locator('#fixedFaction').selectOption(faction);
    await page.locator('#fixedVariant').selectOption(String(variant));
    await page.locator('#fixedPolicy').selectOption(mode);
    await page.locator('#seed').fill(String(seed));
    await page.locator('#start').click();
    await page.waitForFunction(()=>{
     const root=document.querySelector('#campaign').contentWindow;
     return Boolean(root.SpectatorCampaign.battleAPI());
    });
    const actual=await page.evaluate(()=>{
     WorldwalkerSpectator.step(301);
     const result=WorldwalkerSpectator.state();
     return {finished:result.finished,...result.battleResults[0]};
    });
    assert.deepEqual(actual,{finished:true,nodeId:'fixed-'+faction,win:expected.outcome==='won',
     hp:expected.hp,enemyHp:expected.enemyHp,seconds:expected.seconds},faction+' deck '+variant);
   }
  }
  assert.deepEqual(errors,[]);
  console.log('PASS 12 fixed-deck battles match offline evaluation; both model formats, deck preview and baseline selection work');
 }finally{await browser.close();}
}
main().catch(error=>{console.error(error);process.exitCode=1;});
