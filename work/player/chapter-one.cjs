const fs=require('node:fs'),vm=require('node:vm');
const dev=name=>fs.readFileSync('work/desktop-dev/'+name,'utf8');
const relics=dev('relics.js');

function cards(page){
 const script=[...page.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].find(m=>m[1].includes('const CARDS='))[1];
 const context={module:{exports:{}}};
 vm.runInNewContext(script,context);
 return context.module.exports.CARDS;
}

function battleBridge(bridge,longCampaign=false,currentCampaign=false){
 const expansion=currentCampaign?'\nObject.assign(WorldwalkerRelics.DATA,'+dev('relic-expansion-data.json')+');\n'+
  dev('relic-expansion.js')+'\nWorldwalkerRelicExpansion.installBattle(Game);\n':'';
 const configured=bridge
  .replace('function pauseForHub(){game.running=false;render();}',currentCampaign?
   'function pauseForHub(){campaignViewSuspended=true;last=performance.now();}\nfunction resumeFromHub(){campaignViewSuspended=false;last=performance.now();render();}':
   'function pauseForHub(){game.running=false;render();}');
 return relics+'\nWorldwalkerRelics.install(Game);\n'+expansion+dev('battle-achievements.js')+
 '\nWorldwalkerBattleAchievements.install(Game,TacticalPlan);\n'+configured
 .replace('game=CampaignEnemies.setup(Game,spec);',`game=CampaignEnemies.setup(Game,spec);
 ${longCampaign?'game.setSelectedOpening(spec.deckMax,[spec.deck.length,spec.enemyDeck.length]);':''}
 const standard=config({});
 const valid=!game.c.aiVsAi&&SCHEMA.every(([key])=>key==='seed'||game.c[key]===standard[key])&&Object.keys(CARDS).every(key=>['deploy','atk','hp'].every(field=>game.c.cards[key][field]===standard.cards[key][field]));
 WorldwalkerBattleAchievements.attach(game,valid);
 WorldwalkerRelics.attach(game,spec.relics);
 ${currentCampaign?"if(spec.relicOpeningDraw){game.draw(0);game.relicLog('leyLantern');}":''}`)
 .replace('a>0&&(b<=0||a>b),a);','a>0&&(b<=0||a>b),a,WorldwalkerBattleAchievements.report(game));');
}

const battleUI=(currentCampaign=false)=>dev('battle-relic-ui.js').replace("document.querySelector('.toolbar').prepend(b);","$('endTurn').before(b);")+
 (currentCampaign?'\n'+dev('relic-expansion-battle-ui.js'):'');

function currentPlayerCampaign(battleHTML){
 const source=dev('campaign.html');
 const battleStart=source.indexOf('const BATTLE_HTML=');
 const scriptEnd=source.indexOf('</script>',battleStart);
 if(battleStart<0||scriptEnd<0)throw Error('Build the current desktop campaign before packaging the player');
 // Replace the desktop battle with the player shell before adapting campaign storage.
 const before=source.slice(0,battleStart).replaceAll('localStorage','playerStorage');
 let after=source.slice(scriptEnd).replaceAll('localStorage','playerStorage');
 after=after.replace(/<button id="achPreview">.*?<\/button>/,'');
 const preview="else if(!second&&run.phase==='map'&&!run.visited.length&&!run.battles)";
 const start=after.indexOf(preview);
 if(start<0)throw Error('Missing developer chapter preview hook');
 after=after.slice(0,start)+after.slice(after.indexOf('\n};',start));
 after=after.replaceAll('调试面板中的卡组数量范围','卡组数量要求')
  .replaceAll('按调试设置回复魔力','恢复魔力')
  .replaceAll('；可导出存档备份','')
  .replaceAll('；请用“导出旅程”保留进度','');
 const overviewInit='initCampaignOverview();';
 if(!after.includes(overviewInit))throw Error('Missing desktop campaign map controls');
 after=after.replace(overviewInit,`initCampaignOverview(matchMedia('(pointer:coarse) and (max-width:1100px)').matches
  ? {fixedScale:0.7} : undefined);`);
 const storageKey="STORE=endlessMode?WorldwalkerEndless.STORE:'worldwalker-adventure-v1'";
 const loadSave='valid(JSON.parse(playerStorage.getItem(STORE)))';
 if(!after.includes(storageKey)||!after.includes(loadSave))throw Error('Missing player campaign save hooks');
 // Keep the short campaign available to older builds. Resume compatible long saves in the new slot.
 after=after.replace(storageKey,"STORE=endlessMode?WorldwalkerEndless.STORE:'worldwalker-adventure-long-v1'")
  .replace("!!playerStorage.getItem('worldwalker-adventure-v1')",
   "!!(playerStorage.getItem('worldwalker-adventure-long-v1')||playerStorage.getItem('worldwalker-adventure-v1'))")
  .replace(loadSave,'valid(loadLongPlayerRun())')
  .replace('function loadCampaignSettings(){',`function loadLongPlayerRun(){
 const current=playerStorage.getItem(STORE);
 if(current!==null)return JSON.parse(current);
 const legacy=JSON.parse(playerStorage.getItem('worldwalker-adventure-v1'));
 const chapter=legacy?.chapter===2?2:1;
 if(legacy?.nodes?.some(node=>(node.chapter||1)===chapter&&node.depth===29))return legacy;
 return null;
}
function loadCampaignSettings(){`);
 const style='<style>'+fs.readFileSync('work/player/mobile-campaign.css','utf8')+css+
  '#export,#import,#newRun{display:none!important}</style>';
 return (before+'const BATTLE_HTML='+JSON.stringify(battleHTML).replaceAll('<','\\u003c')+';'+after)
  .replace('</head>',style+'</head>');
}
const neutralRewards = [...Object.keys(JSON.parse(dev('inscription-cards.json'))), 'auroraimpact'];
const campaignCore=()=>`\nCampaign.POOLS.neutral.push(...${JSON.stringify(neutralRewards)});\n${relics}\nWorldwalkerRelics.installCampaign(Campaign);`;
function campaignUI(adv,longCampaign=false){
 const hadSave="const achHadSave=!!localStorage.getItem('worldwalker-adventure-v1');\n";
 const core=adv.replace("'won','lost'","'won','lost','relic'")
 .replace('return r;}',longCampaign?'return WorldwalkerRelics.migrate(C.refreshPendingRewards(C.restrictChapterOne(r)));}':'return WorldwalkerRelics.migrate(C.restrictChapterOne(r));}')
 .replace("if(run.phase==='battle'){const n=","if(run.phase==='relic')return;if(run.phase==='battle'){const n=")
 .replace("setTimeout(()=>{$('battleFrame').srcdoc='';if(run.phase==='reward')packs();},50)","setTimeout(()=>{if(run.phase==='battle')return;$('battleFrame').srcdoc='';if(run.phase==='reward')packs();},50)")
 .replace('function card(k){',`function cardStats(k){const d=CARD_DATA[k],en=document.documentElement.lang.startsWith('en');return d.deploy+'s · '+(d.kind==='unit'?(en?'ATK '+d.atk+' / HP '+d.hp:'攻'+d.atk+' / 血'+d.hp):d.indefinite?(en?'Persistent spell · No time limit':'持续魔法 · 无限'):d.duration?(en?'Persistent spell ':'持续魔法 ')+d.duration+'s':en?'Instant spell':'即时魔法');}\nfunction card(k){`)
 .replace("${d.deploy}s · ${d.kind==='unit'?`攻${d.atk} / 血${d.hp}`:'魔法'}",'${cardStats(k)}')
 .replace('${CARD_DATA[k].deploy}s · ${esc(CARD_DATA[k].text)}','<span class="card-stats">${cardStats(k)}</span><br>${esc(CARD_DATA[k].text)}');
 const scripts=['campaign-ui.js','achievements.js','achievement-ui.js','story-echoes.js','story-echoes-ui.js'];
 const revive=fs.readFileSync('work/player/campaign-revive.js','utf8');
 return [hadSave,core,longCampaign?dev('long-campaign-map.js'):'',...scripts.map(name=>dev(name).replace(/<button id="achPreview">.*?<\/button>/,'')),revive].join('\n').replaceAll('localStorage','playerStorage');
}

function fixedPacks(cards){
 const titles=JSON.parse(dev('fixed-pack-titles-en.json'));
 return Object.entries(titles).flatMap(([group,english])=>{
  const packs=JSON.parse(fs.readFileSync('work/fixed-packs-'+group+'.json','utf8'));
  if(packs.length!==english.length)throw Error('Fixed pack title count: '+group);
  return packs.map(({id,name,tier,cards:keys,requiresFullDeck},index)=>{
   if(keys.length!==6||keys.some(key=>!cards[key]))throw Error('Invalid fixed pack: '+id);
   const family=group==='shadow-arms'?(id.startsWith('arms_')?'arms':'shadow'):group;
   return {id,name,tier, cards:keys,family,en:english[index],requiresFullDeck};
  });
 });
}
function longCampaignCore(source,packs){
 return source.replace('function generateMap(seed,layers=10,finalPrep=false)','function generateMap(seed,layers=30,finalPrep=false)')
 .replaceAll('r.packs=rewards(r);','r.packs=api.fixedRewards(r,random);')
 .replace('const api={battleSpec,','const api={refreshPendingRewards:r=>refreshLegacyPackReward(api,r,random),battleSpec,')
 +campaignCore()+'\n'+dev('fixed-pack-rewards.js')+`\ninstallFixedPackRewards(Campaign,${JSON.stringify(packs)});\n`
 +'const playerBattleSpec=Campaign.battleSpec;Campaign.battleSpec=(r,rules)=>({...playerBattleSpec(r,rules),deckMax:Campaign.settings(r).deckMax});';
}
function longCampaignMap(source){
 return source.replace("const terrain='<image href=", "if(!$('campaignRoutes')){const terrain='<image id=\"campaignTerrain\" href=")
  .replace(`preserveAspectRatio="none"/>';`,`preserveAspectRatio="none"/>';$('map').innerHTML=terrain+'<g id="campaignRoutes"></g>';}`)
  .replace("$('map').innerHTML=terrain+paths","$('campaignRoutes').innerHTML=paths");
}
const longMapCSS=`
#map.extended-map{width:max(300%,3000px);flex:none;aspect-ratio:1550/650}
.map-scroll:has(#map.extended-map){display:block;overflow:auto;overscroll-behavior:contain}
@media(pointer:coarse) and (max-width:1100px){
 #map.extended-map{width:2700px!important;min-width:2700px!important;min-height:0!important;height:auto!important}
}
`;

const css=`
#relicRack{display:flex;gap:6px;align-items:center;padding:6px 12px;overflow-x:auto;white-space:nowrap;background:#263631;color:#f3e4c6}
#relicRack[hidden]{display:none}#relicRack button{min-height:32px;flex:none;padding:4px 8px}
.relic-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px;margin:8px 0}
.relic-card{padding:12px;border:1px solid #ab9064;border-radius:6px;background:#f6ecd5;color:#342d23}
.relic-card h3{margin:3px 0}.relic-symbol{font-size:24px;color:#856533}.relic-card button{width:100%}
@media(pointer:coarse) and (max-width:1100px){#relicRack{font-size:12px}#expedition,#story{max-height:calc(100dvh - 96px);min-height:0}#expedition>.map-panel{height:calc(100dvh - 96px);min-height:0}.ach-entry{padding:8px;gap:8px}}
`;
module.exports={cards,battleBridge,battleUI,campaignCore,campaignUI,css,fixedPacks,longCampaignCore,longCampaignMap,longMapCSS,currentPlayerCampaign};
