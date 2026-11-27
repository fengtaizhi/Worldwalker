const fs=require('fs'),path=require('path'),{NODES,WEAVE,EN}=require('./campaign.js');
const base=path.resolve('work/adventure');const root=path.resolve('work');
const data={...require('../time-pact-simple-turnbased/dist/engine.js').CARDS};
const pages={};for(const lang of ['zh','en']){
 const folder=path.join(root,lang==='zh'?'time-pact-simple-turnbased/dist':'time-pact-simple-turnbased-en/dist');
 let engine=fs.readFileSync(path.join(folder,'engine.js'),'utf8');
 fs.writeFileSync(path.join(base,`engine-${lang}.js`),engine);
 let html=fs.readFileSync(path.join(root,'time-pact-bilingual',lang+'.html'),'utf8');
 const original=fs.readFileSync(path.join(folder,'engine.js'),'utf8');html=html.replace(original,engine);

 // Install the battle integration before the locale bridge announces readiness.
 html=html.replace('parent.WorldwalkerLocale.ready(window);',fs.readFileSync(path.join(base,'enemies.js'),'utf8')+'\n'+fs.readFileSync(path.join(base,'battle-bridge.js'),'utf8')+'\nparent.WorldwalkerLocale.ready(window);');
 html=html.replace('</head>','<style>#openingDemo,#learnToPlay,#demoStart,#tutorialStart,#openMatch,#openDeckEditor{display:none!important}</style></head>');
 pages[lang]=html;
}
let shell=fs.readFileSync(path.join(root,'time-pact-bilingual/shell.js'),'utf8').replace('else child.persistLocaleDefaults();','else child.startAdventureBattle(parent.CampaignBattle.spec);');
const battle='<!doctype html><html><head><meta charset="utf-8"><style>html,body,iframe{width:100%;height:100%;margin:0;border:0;display:block}</style></head><body><iframe id="gameFrame" allow="autoplay"></iframe><script>const LOCALIZED_PAGES='+JSON.stringify(pages).replaceAll('<','\\u003c')+';\n'+shell+'</script></body></html>';
fs.writeFileSync(path.join(base,'payload.js'),'const CARD_DATA='+JSON.stringify(data)+';\nconst BATTLE_HTML='+JSON.stringify(battle).replaceAll('<','\\u003c')+';');
let html=fs.readFileSync(path.join(base,'index.html'),'utf8').replace('<link rel="stylesheet" href="adventure.css">','<style>'+fs.readFileSync(path.join(base,'adventure.css'),'utf8')+'</style>');
for(const f of ['config.js','enemies.js','campaign.js','payload.js','adventure.js']){let source=fs.readFileSync(path.join(base,f),'utf8');if(f==='adventure.js')source=source.replaceAll('chapter-one-map.png','data:image/png;base64,'+fs.readFileSync(path.join(base,'chapter-one-map.png')).toString('base64'));html=html.replace(`<script src="${f}"></script>`,'<script>'+source.replaceAll('</script','<\\/script')+'</script>');}
fs.writeFileSync('outputs/行走异度-PvE冒险-断网余响.html',html);console.log('Built standalone adventure: random routes, 64 cards, bilingual battle; bytes',Buffer.byteLength(html));
