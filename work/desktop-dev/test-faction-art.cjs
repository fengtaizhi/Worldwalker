const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('C:/Users/30639/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');

async function main(){
 const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
 try{
  for(const mobile of [false,true]){
   const page=await browser.newPage({viewport:mobile?{width:844,height:390}:{width:1440,height:900},hasTouch:mobile});
   const file=mobile?'行走异度-玩家版.html':'行走异度-电脑开发版.html';
   await page.goto(pathToFileURL(path.resolve('outputs',file)).href);
   if(mobile)await page.locator('#start').click();
   const surface=page.frameLocator(mobile?'#playFrame':'#mainFrame').frameLocator('#gameFrame');
   const frame=await surface.locator('#cardPreview').elementHandle().then(node=>node.ownerFrame());
   const result=await frame.evaluate(async()=>{
    game=new Game({bot:false});
    side=0;tutorial=null;planning=null;pressing=false;
    const player=game.p[0];
    player.board.fill(null);
    player.hand=['temperedsteelblade','bloodkindlevanguard'].map(key=>game.card(0,key));
    const placed=['armschampion','brokencragguard'].map(key=>game.card(0,key));
    for(let i=0;i<placed.length;i++){
     const u=placed[i],card=game.c.cards[u.key];
     Object.assign(u,{state:'ready',atk:card.atk,hp:card.hp,maxHp:card.hp,charges:1});
     player.board[i]=u;
    }
    handKey='';panelKey='';
    previewKey='armschampion';previewId=placed[0].id;
    render();
    const picture=selector=>getComputedStyle(document.querySelector(selector)).backgroundImage;
    const readFaction=faction=>({
     hand:picture('.hand .cardArt[data-art-faction="'+faction+'"]'),
     field:picture('.fieldSigil[data-art-faction="'+faction+'"]'),
     detail:picture('#cardPreview .previewArt[data-art-faction="'+faction+'"]')
    });
    const arms=readFaction('arms');
    previewKey='brokencragguard';previewId=placed[1].id;
    renderPreview();
    const warband=readFaction('warband');
    const loaded=[];
    for(const url of [arms.hand,warband.hand]){
     const img=new Image();
     img.src=url.slice(5,-2);
     await img.decode();
     loaded.push([img.naturalWidth,img.naturalHeight]);
    }
    return {
     consistent:[arms,warband].every(art=>art.hand===art.field&&art.field===art.detail&&art.hand.includes('data:image/webp')),
     distinct:arms.hand!==warband.hand,loaded
    };
   });
   assert.deepEqual(result,{consistent:true,distinct:true,loaded:[[768,768],[768,768]]},file);
   await page.close();
  }
  console.log('PASS desktop developer and mobile player HTML: both embedded faction images decode and match across hand, field and details');
 }finally{await browser.close();}
}
main().catch(error=>{console.error(error);process.exitCode=1;});
