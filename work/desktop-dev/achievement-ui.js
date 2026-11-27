const ACH_KEY='worldwalker-achievements-v1';let achProfile;
try{achProfile=WorldwalkerAchievements.load(JSON.parse(localStorage.getItem(ACH_KEY)));}catch{achProfile=WorldwalkerAchievements.fresh();}
function achSave(){try{localStorage.setItem(ACH_KEY,JSON.stringify(achProfile));}catch{toast('成就无法保存 / Achievements could not be saved');}}
const achQueue=[];let achBusy=false;
function achNotify(id){achSave();achQueue.push({id,preview:false});setTimeout(achNext,0);}
function achNext(){if(achBusy||!achQueue.length)return;achBusy=true;const {id,preview}=achQueue.shift(),d=WorldwalkerAchievements.DATA[id];let el=$('achievementToast');if(!el){el=document.createElement('aside');el.id='achievementToast';el.setAttribute('popover','manual');el.setAttribute('role','status');el.setAttribute('aria-live','polite');document.body.append(el);}el.innerHTML='<span class="ach-medal">✦</span><div><small>'+(preview?relicText('提示预览 · 不解锁','PREVIEW · NO UNLOCK'):relicText('成就达成','ACHIEVEMENT UNLOCKED'))+'</small><strong>'+relicText(d[0],d[1])+'</strong><p>'+relicText(d[2],d[3])+'</p></div>';if(el.showPopover&&!el.matches(':popover-open'))el.showPopover();el.classList.add('visible');setTimeout(()=>{el.classList.remove('visible');setTimeout(()=>{if(el.hidePopover&&el.matches(':popover-open'))el.hidePopover();achBusy=false;achNext();},350);},4200);}
if(!achHadSave)run.ach={eligible:JSON.stringify(C.settings(run))===JSON.stringify(CampaignConfig.defaults()),seconds:0,deckChecks:0,allThirty:true};
const achSystem=WorldwalkerAchievements.install(C,achProfile,achNotify,CampaignConfig.defaults);
// Challenge records require valid telemetry. Milestones can be recovered from campaign progress.
const achCreate=C.create;C.create=(...a)=>{const r=achCreate(...a);achSystem.gather(r);achSave();return r;};
const achSaveRun=save;save=function(){achSaveRun();achSave();};
const achFinish=CampaignBattle.finish;CampaignBattle.finish=function(id,win,hp,report){if(run.phase==='battle'&&run.current===id)run.achievementReport=report;return achFinish(id,win,hp);};
// Returning to the map synchronizes unchanged settings. Only real edits invalidate a run.
const achApplySettings = window.applyCampaignSettings;
window.applyCampaignSettings = function(raw, hp = null) {
 const previous = JSON.stringify(C.settings(run));
 const previousHp = run.hp;
 const out = achApplySettings(raw, hp);
 const changed = previous !== JSON.stringify(C.settings(run)) ||
   (hp !== null && run.hp !== previousHp);
 if (changed && run.ach) run.ach.eligible = false;
 save();
 return out;
};
const achSetRelics = window.setRunRelics;
window.setRunRelics = function(ids) {
 const previous = [...(run.relics || [])].sort().join(',');
 const out = achSetRelics(ids);
 if (previous !== [...(run.relics || [])].sort().join(',') && run.ach) {
  run.ach.eligible = false;
 }
 save();
 return out;
};
const achRender=render;render=function(){const previous=JSON.stringify(achProfile);achSystem.syncProgress(run);if(previous!==JSON.stringify(achProfile))achSave();achRender();if(!$('achievementOpen')){const b=document.createElement('button');b.id='achievementOpen';b.onclick=achCatalogue;$('relicRack').append(b);}$('achievementOpen').textContent=relicText('成就','Achievements')+' '+Object.keys(achProfile.unlocked).length+'/'+Object.keys(WorldwalkerAchievements.DATA).length;};
function achievementLabel(id,text){
 return WorldwalkerAchievements.HIDDEN.includes(id)&&!achProfile.unlocked[id]?
  relicText('隐藏成就','Hidden achievement'):text;
}
function achCatalogue(){show(relicText('同化记录 · 成就','Assimilation Record · Achievements'),'<p>'+relicText('剧情与收集成就会按存档进度补发。战斗技巧与竞速成就需要默认规则及相应的战斗记录。计时不含暂停、地图与选择界面。','Story and collection achievements are recovered from saved progress. Battle challenges and speed achievements require default rules and recorded battle data. Timers exclude pauses, the map and choice screens.')+'</p><p>'+relicText('本局挑战成就：','Challenge achievements: ')+(achSystem.eligible(run)?relicText('可解锁','Eligible'):relicText('本局无有效挑战记录','No valid challenge record for this run'))+' · '+relicText('已收集卡牌种类：','Card types collected: ')+achProfile.cards.length+'</p><button id="achPreview">'+relicText('预览完成提示（不解锁）','Preview notification (no unlock)')+'</button><div class="ach-list">'+Object.entries(WorldwalkerAchievements.DATA).map(([id,d])=>'<section class="ach-entry '+(achProfile.unlocked[id]?'earned':'')+'"><span class="ach-medal">'+(achProfile.unlocked[id]?'✦':'◇')+'</span><div><b>'+achievementLabel(id,relicText(d[0],d[1]))+'</b><p>'+achievementLabel(id,relicText(d[2],d[3]))+'</p><small>'+(achProfile.unlocked[id]?relicText('已完成','Unlocked')+' · '+new Date(achProfile.unlocked[id]).toLocaleDateString():relicText('未完成','Locked'))+'</small></div></section>').join('')+'</div>');}
const achStyle=document.createElement('style');achStyle.textContent=`#achievementToast{margin:0;right:auto;bottom:auto;position:fixed;left:20px;top:20px;z-index:2147483647;pointer-events:none;display:flex;gap:15px;width:min(360px,85vw);box-sizing:border-box;padding:18px 20px;color:#f6e6bb;background:linear-gradient(110deg,#243731,#13211e);border:2px solid #ac8d48;border-radius:8px;box-shadow:0 5px 24px #0009;transform:translateX(-120%);opacity:0;transition:transform .3s,opacity .3s}#achievementToast.visible{transform:translateX(0);opacity:1}#achievementToast small{color:#d4b56c;letter-spacing:1px}#achievementToast strong{display:block;font-size:21px;margin-top:4px}#achievementToast p{color:#f1e1bc;font-size:13px;margin:7px 0 0;line-height:1.5}.ach-medal{font-size:36px;color:#bf9944;align-self:center}.ach-list{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.ach-entry{display:flex;gap:15px;padding:15px;border:1px solid #b5a98e;background:#eee5d3;color:#625d52}.ach-entry.earned{border-color:#aa8137;background:#f7e8bc;color:#362c1a}.ach-entry p{line-height:1.5;margin:5px 0}.ach-entry small{opacity:.8}@media(prefers-reduced-motion:reduce){#achievementToast{transition:none}}`;document.head.append(achStyle);render();

$('modal').addEventListener('toggle',()=>{const el=$('achievementToast');if(achBusy&&el?.showPopover){if(el.matches(':popover-open'))el.hidePopover();el.showPopover();}});

document.addEventListener('click',e=>{if(e.target.id==='achPreview'){achQueue.push({id:'first',preview:true});achNext();}});
