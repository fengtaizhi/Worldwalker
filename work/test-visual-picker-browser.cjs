const {chromium}=require('C:/Users/30639/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const path=require('path'),assert=require('node:assert/strict');
(async()=>{const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
try{for(const lang of ['','-en']){const page=await browser.newPage({viewport:{width:1500,height:1000}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
await page.goto('file:///'+path.resolve('work/time-pact-simple-turnbased'+lang+'/dist/index.html').replaceAll('\\','/'));
const ids=await page.evaluate(()=>{
game=new Game({bot:false,aiVsAi:false});side=0;planning=null;game.running=true;game.p[0].board.fill(null);game.p[1].board.fill(null);game.p[0].hand=[];game.choices=[];
const put=(key,state='ready')=>{const u=game.card(0,key),d=game.c.cards[key];Object.assign(u,{state,atk:d.atk,hp:d.hp,maxHp:d.hp,readyAt:100});game.p[0].board[game.p[0].board.indexOf(null)]=u;return u;};
const s=put('relief','resolving'),v=put('vanguard');put('bulwark');const m=game.card(0,'medic');game.p[0].hand.push(m,game.card(0,'veteran'));
game.choices.push({id:999,sourceId:s.id,owner:0,key:'relief',code:'relief1',turn:game.turn,until:100,data:{}});panelKey='';handKey='';render();return {v:v.id,m:m.id};});
await page.evaluate(()=>{game.triggerRequest={owner:0,ids:[999]};render();});await page.locator('#triggerUse999').check();await page.locator('#triggerConfirm').click();assert(await page.locator('#visualPicker').isVisible());assert.equal(await page.evaluate(()=>game.running),false);
await page.locator('.slot[data-id="'+ids.v+'"]').click({delay:450});assert(await page.locator('#visualPicker [data-vp-card="'+ids.m+'"]').isVisible());
assert.equal(await page.evaluate(()=>game.p[0].hand.length),2);
await page.locator('[data-vp-back]').click();assert(await page.locator('.slot[data-id="'+ids.v+'"].vp-eligible').count());
await page.locator('.slot[data-id="'+ids.v+'"]').click();
if(!lang)await page.screenshot({path:'work/visual-picker-preview.png'});
await page.locator('#visualPicker [data-vp-card="'+ids.m+'"]').click();assert(await page.locator('#visualPicker').isHidden());assert(!await page.evaluate(()=>game.choices.some(c=>c.id===999)));
await page.locator('[data-zone-view="deck"]').click();assert(await page.locator('#visualPicker .vp-card').count()>0);const before=await page.locator('.vp-cards').evaluate(e=>e.scrollLeft);await page.locator('.vp-cards').hover();await page.mouse.wheel(0,400);assert(await page.locator('.vp-cards').evaluate(e=>e.scrollLeft)>before);
await page.locator('[data-vp-cancel]').click();assert(await page.locator('#visualPicker').isHidden());
const recall=await page.evaluate(()=>{game=new Game({bot:false});side=0;planning=null;game.running=true;game.roundPausePending=false;game.p[0].board.fill(null);game.p[0].hand=[];game.p[0].grave=[];const r=game.card(0,'recall'),a=game.card(0,'ember'),b=game.card(0,'echo'),v=game.card(0,'guard');v.state='grave';game.p[0].grave.push(v);game.p[0].hand.push(r,a,b);panelKey='';handKey='';render();return{r:r.id,a:a.id,b:b.id,v:v.id};});
await page.locator('[data-vp-recall="'+recall.r+'"]').click();await page.locator('#visualPicker [data-vp-card="'+recall.v+'"]').click();await page.locator('[data-vp-cancel]').click();assert.equal(await page.evaluate(()=>game.p[0].hand.length),3);
await page.locator('[data-vp-recall="'+recall.r+'"]').click();await page.locator('#visualPicker [data-vp-card="'+recall.v+'"]').click();await page.locator('#visualPicker [data-vp-card="'+recall.b+'"]').click();assert(await page.evaluate(id=>game.p[0].grave.some(u=>u.id===id),recall.b));assert(await page.evaluate(id=>game.p[0].hand.some(u=>u.id===id),recall.a));
assert.deepEqual(errors,[]);await page.close();console.log('PASS '+(lang||'zh')+' field → hand, back, atomic commit, deck browser, wheel, recall costs and cancellation');}
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exit(1)});
