const fs=require('fs'),path=require('path');const read=p=>fs.readFileSync(p,'utf8'),json=x=>JSON.stringify(x).replaceAll('<','\\u003c');
const {execFileSync}=require('node:child_process');
const {StringDecoder}=require('node:string_decoder');
const revivePreview=process.argv.includes('--revive-preview');
const androidChapter=process.argv.includes('--chapter-one');
const longCampaign=process.argv.includes('--long-campaign');
const currentCampaign=process.argv.includes('--current-campaign');
const chapter=require('./chapter-one.cjs');
function sourcePage(lang){return read('work/desktop-dev/pages/'+lang+'.html');}
const RULES={turnSeconds:30,matchSeconds:300,drawInterval:10,cards:{breaker:{deploy:currentCampaign?25:30}}};
const storage=`const playerStorage={getItem:k=>localStorage.getItem('ww-player-v1:'+k),setItem:(k,v)=>localStorage.setItem('ww-player-v1:'+k,v),removeItem:k=>localStorage.removeItem('ww-player-v1:'+k)};`;
function pages(battle){return Object.fromEntries(['zh','en'].map(lang=>{const source=sourcePage(lang),headEnd=source.indexOf('</head>');const head=source.slice(0,headEnd);let h=source.slice(headEnd+7);const {cards,...ruleDefaults}=RULES;const api='const api={Game,TacticalPlan,OpeningDemo,CARDS,SCHEMA,DEFAULT,config};';const drawDefault=ruleDefaults.drawInterval===undefined?'':`DEFAULT.drawInterval=${ruleDefaults.drawInterval};SCHEMA.find(([key])=>key==='drawInterval')[2]=DEFAULT.drawInterval;`;h=h.replace(api,`CARDS.breaker.deploy=${cards.breaker.deploy};DEFAULT.turnSeconds=${ruleDefaults.turnSeconds};DEFAULT.matchSeconds=${ruleDefaults.matchSeconds};${drawDefault}${api}`);const lead=/<p>\$\{d\.kind==='unit'\?[^\n]*?\$\{d\.text\}<\/p><\/button>/;
const full='<p class="fullEffect">${d.text}</p>';
if(!lead.test(h)||!h.includes(full))throw Error('Card rendering hooks missing: '+lang);
h=h.replace(lead,()=>'<p class="player-card-lead">${playerCardLead(h.key,d)}</p></button>').replace(full,()=>'${playerFullEffect(d,actual)}');
h=h.replace('<br>${game.c.cards[u.key].text}</p>', '</p>');
h=h.replace(/(['"])(?:：|: )\1\+d\.text(?=\);return true;)/, '');
const hooks=read('work/player/battle-ui.js');
let bridge=battle?read('work/adventure/battle-bridge.js'):'';
if(battle)bridge=chapter.battleBridge(bridge,longCampaign||currentCampaign,currentCampaign);
if(battle)bridge=read('work/adventure/enemies.js')+'\n'+bridge;
h=h.replace('parent.WorldwalkerLocale.ready(window);',()=>bridge+'\n'+hooks+'\nparent.WorldwalkerLocale.ready(window);\n'+read('work/player/mobile-battle.js')+'\n'+read('work/player/mobile-battle-clean.js')+(battle?'\n'+chapter.battleUI(currentCampaign):''));
const playerHead=head.replace('<head>','<head><script>'+storage+'</script>')+'<style>'+read('work/player/mobile-battle.css')+
 read('work/player/card-reading.css')+'</style><script>'+read('work/player/card-reading.js')+'</script></head>';
return [lang,playerHead+h.replaceAll('localStorage','playerStorage')];}));}
function shell(battle){let s=read('work/time-pact-bilingual/shell.js').replace('else child.persistLocaleDefaults();',battle?'else child.startAdventureBattle(parent.CampaignBattle.spec);':'else child.startTutorial();');s=s.replaceAll('localStorage','playerStorage');return ('<!doctype html><html><head><script>'+storage+'</script><meta charset="utf-8"><style>html,body,iframe{margin:0;border:0;width:100%;height:100%;display:block}</style></head><body><iframe id="gameFrame" allow="autoplay"></iframe><script>const LOCALIZED_PAGES='+json(pages(battle))+';\n'+s+'</script></body></html>');}
function writeTemplate(output,template,files){
 const fd=fs.openSync(output+'.tmp','w');
 try{
  for(const [marker,path] of Object.entries(files)){
   const literal=json(marker),at=template.indexOf(literal);
   if(at<0)throw Error('Missing player template marker '+marker);
   fs.writeSync(fd,template.slice(0,at)+'"');
   template=template.slice(at+literal.length);
   const source=fs.openSync(path,'r'),decoder=new StringDecoder('utf8'),buffer=Buffer.alloc(65536);
   try{
    let length;
    while((length=fs.readSync(source,buffer,0,buffer.length,null))){
     fs.writeSync(fd,json(decoder.write(buffer.subarray(0,length))).slice(1,-1));
    }
    fs.writeSync(fd,json(decoder.end()).slice(1,-1)+'"');
   }finally{fs.closeSync(source);}
  }
  fs.writeSync(fd,template);
 }finally{fs.closeSync(fd);}
 fs.renameSync(output+'.tmp',output);
}
const shellOnly=process.argv.indexOf('--shell-only');
if(shellOnly!==-1){
 fs.writeFileSync(process.argv[shellOnly+2],shell(process.argv[shellOnly+1]==='battle'));
 process.exit(0);
}
const TUTORIAL_MARKER='__WORLDWALKER_PLAYER_TUTORIAL__',CAMPAIGN_MARKER='__WORLDWALKER_PLAYER_CAMPAIGN__';
const TUTORIAL=currentCampaign?TUTORIAL_MARKER:shell(false);
let campaign;
if(currentCampaign){
 const stage='work/android-tools/temp';
 fs.mkdirSync(stage,{recursive:true});
 for(const name of ['tutorial','battle']){
  execFileSync(process.execPath,[__filename,'--current-campaign','--shell-only',name,stage+'/current-'+name+'.html'],{stdio:'inherit'});
 }
 const BATTLE_MARKER='__WORLDWALKER_PLAYER_BATTLE__';
 const source=chapter.currentPlayerCampaign(BATTLE_MARKER)
  .replace('<head>','<head><script>'+storage+'</script>');
 writeTemplate(stage+'/current-campaign.html',source,{[BATTLE_MARKER]:stage+'/current-battle.html'});
 campaign=CAMPAIGN_MARKER;
}else{
const BATTLE=shell(true),data=chapter.cards(sourcePage('zh'));data.breaker.deploy=RULES.cards.breaker.deploy;
campaign=read('work/adventure/index.html').replace('<link rel="stylesheet" href="adventure.css">','<style>'+read('work/adventure/adventure.css')+read('work/player/mobile-campaign.css')+'#export,#import,#newRun{display:none!important}</style>');
let adv=read('work/adventure/adventure.js').replaceAll('调试面板中的卡组数量范围','卡组数量要求').replaceAll('按调试设置回复魔力','恢复魔力').replaceAll('调试面板设置的数量范围','卡组数量要求').replaceAll('；可导出存档备份','').replaceAll('需要保留时，请先关闭此窗口并导出旅程。','').replaceAll('chapter-one-map.png','data:image/png;base64,'+fs.readFileSync('work/adventure/chapter-one-map.png').toString('base64'));
const campaignTranslations=JSON.parse(read('work/player/campaign-en.json').replace(/^\uFEFF/,''));
const packs=longCampaign?chapter.fixedPacks(data):[];
campaign=campaign.replace('</head>','<style>'+chapter.css+(longCampaign?chapter.longMapCSS:'')+'</style></head>');
adv=chapter.campaignUI(longCampaign?chapter.longCampaignMap(adv):adv,longCampaign);
for(const pack of packs)campaignTranslations[pack.name]=pack.en;
const englishCards=chapter.cards(sourcePage('en'));
for(const [key,card] of Object.entries(data))for(const field of ['name','short','text','lore'])if(card[field]&&englishCards[key]?.[field])campaignTranslations[card[field]]=englishCards[key][field];
const payload='const CAMPAIGN_EN='+json(campaignTranslations)+';'+read('work/player/campaign-locale.js')+';const CARD_DATA='+json(data)+';const BATTLE_HTML='+json(BATTLE)+';';
for(const f of ['config.js','enemies.js','campaign.js','payload.js','adventure.js']){
 let script=f==='payload.js'?payload:f==='adventure.js'?adv:read('work/adventure/'+f);
 if(f==='campaign.js')script=longCampaign?chapter.longCampaignCore(script,packs):script+chapter.campaignCore();
 campaign=campaign.replace('<script src="'+f+'"></script>',()=>'<script>'+script.replaceAll('</script','<\\/script')+'</script>');
}
// Isolate only campaign-owned code; nested battle documents already carry their own adapter.
campaign=campaign.replace('<head>','<head><script>'+storage+'</script>');campaign=campaign.replaceAll('localStorage.getItem(STORE)','playerStorage.getItem(STORE)').replaceAll('localStorage.setItem(STORE','playerStorage.setItem(STORE').replaceAll("localStorage.getItem('worldwalker-campaign-config')","playerStorage.getItem('worldwalker-campaign-config')");
}
const art=fs.readFileSync('work/player/menu-parchment-v1.png').toString('base64');
const html=`<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>Worldwalker</title><style>
*{box-sizing:border-box}html,body{margin:0;width:100%;height:100%;background:#101916;color:#f1e8cf;font-family:"Microsoft YaHei",sans-serif}[hidden]{display:none!important}#menu{height:100dvh;display:flex;align-items:center;justify-content:center;flex-direction:column;background:radial-gradient(ellipse at center,#354238,#0b1413 75%)}.cover{position:relative;width:min(1100px,95vw);height:62vh;min-height:240px;background:linear-gradient(0deg,#101916 0%,transparent 45%),linear-gradient(#10201b55,#10201b55),url(data:image/png;base64,${art}) center/cover;border-radius:16px 16px 0 0;box-shadow:0 -8px 70px #0006;display:flex;align-items:center;justify-content:flex-end;flex-direction:column;padding:25px}.cover h1{font-size:clamp(40px,7vw,84px);letter-spacing:.16em;margin:0;text-shadow:0 5px 15px #000,0 1px #d2b774;color:#fff0bb}.cover small{letter-spacing:.5em;color:#e7d4a1}.cover p{color:#c4bca9}#menuButtons{display:flex;gap:22px;padding:24px;flex-wrap:wrap;justify-content:center}button{cursor:pointer;border:1px solid #b49b63;border-radius:8px;background:linear-gradient(#3b4d40,#20352d);color:#f6e7be;font:inherit;padding:10px 22px}button:hover{filter:brightness(1.2)}button:focus-visible{outline:3px solid #f2d48d;outline-offset:4px}#menuButtons button{min-width:170px;font-size:22px;font-weight:bold;letter-spacing:5px;border:2px solid #ae9765;box-shadow:0 5px 0 #090e0b, inset 0 0 0 3px #18281e;padding:17px 35px}#start{background:linear-gradient(#a1793e,#634521)}iframe{border:0;width:100%;height:calc(100dvh - 44px);display:block}#playBar{height:44px;display:flex;align-items:center;justify-content:space-between;padding:4px 18px;background:#101916}#playBar button{font-size:12px;padding:6px 15px}dialog{color:#eee4ce;background:#18251f;border:1px solid #ad9868;border-radius:12px;width:min(460px,94vw);padding:28px}dialog::backdrop{background:#000b}dialog h2{margin-top:0}dialog label{display:flex;justify-content:space-between;gap:18px;margin:22px 0;align-items:center}select{padding:7px;background:#293a30;color:white;border:1px solid #8d805f}dialog footer{display:flex;justify-content:space-between;gap:12px}#exitScreen{height:100dvh;display:grid;place-content:center;text-align:center;gap:15px}@media(max-width:600px){#menuButtons{gap:10px}#menuButtons button{min-width:100px;padding:14px;font-size:18px}.cover{height:58vh}}
</style></head><body><main id="menu"><section class="cover"><small>WORLDWALKER</small><h1>行走异度</h1><p id="tagline"></p></section><span id="artNotice">图片由 AI 生成，仅供参考</span><nav id="menuButtons"><button id="start">开始</button><button id="exit">退出</button><button id="options">设置</button></nav></main><nav id="playBar" hidden><button id="home">主菜单</button><span>行走异度</span><button id="playSettings">设置</button></nav><iframe id="playFrame" hidden allow="autoplay" title="行走异度游戏"></iframe><dialog id="settings"><h2 id="settingTitle">设置</h2><label>语言 / Language<select id="language"><option value="zh">简体中文</option><option value="en">English</option></select></label><label>音效 / Sound<input type="checkbox" id="sound"></label><label>音量 / Volume<input type="range" min="0" max="100" id="volume"></label><label>动态效果 / Motion<input type="checkbox" id="motion"></label><footer><button id="resetZones">重置区域入口位置 / Reset positions</button><button id="closeSettings">完成 / Done</button></footer></dialog><section id="exitScreen" hidden><h2>已退出游戏</h2><p>进度已保存，可以关闭这个标签页。<br>You can now close this tab.</p><button id="returnMenu">返回主菜单 / Main menu</button></section><script>const RULES=${json(RULES)},TUTORIAL=${json(TUTORIAL)},CAMPAIGN=${json(campaign)};\n${read('work/player/menu.js')}\n${read('work/player/mobile-shell.js')}</script></body></html>`;
let styled=html.replace('</head>','<style>.cover{background-image:url(data:image/png;base64,'+art+')!important}'+read('work/player/menu-parchment.css')+read('work/player/mobile-shell.css')+'</style></head>');
styled=styled.replace('</body>',()=>'<script>'+read('work/mobile-review/review-ui.js')+'</script></body>');
if(revivePreview)styled=styled.replace('</body>',()=>'<script>'+read('work/player/rewarded-ad-preview.js')+'</script></body>');
const output=currentCampaign?'work/android-tools/temp/current-campaign-player.html':longCampaign?'work/android-tools/temp/long-campaign-player.html':revivePreview?'outputs/Worldwalker-Revive-Preview.html':androidChapter?'work/worldwalker-android/native/player.html':'outputs/行走异度-玩家版.html';
if(!currentCampaign&&!revivePreview&&!androidChapter&&fs.existsSync('outputs/Worldwalker-AI观战.html'))styled=styled.replace('<nav id="menuButtons">','<nav id="menuButtons"><button id="aiSpectatorEntry" type="button" onclick="window.open(\'Worldwalker-AI观战.html\',\'_blank\')">AI 观战 / Watch AI</button>');
if(currentCampaign)writeTemplate(output,styled,{
 [TUTORIAL_MARKER]:'work/android-tools/temp/current-tutorial.html',
 [CAMPAIGN_MARKER]:'work/android-tools/temp/current-campaign.html'
});
else fs.writeFileSync(output,styled);
console.log('Built player edition',fs.statSync(output).size,'bytes');
