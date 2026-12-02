const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const C=require('../adventure/campaign.js'),R=require('./relics.js'),CFG=require('../adventure/config.js'),A=require('./achievements.js');
R.installCampaign(C);
const profile=A.fresh();A.install(C,profile,()=>{},CFG.defaults);
const run=C.create(901);
let saves=0;
const window={
 applyCampaignSettings(raw,hp=null){run.settings=CFG.normalize(raw);if(hp!==null)run.hp=hp;},
 setRunRelics(ids){run.relics=[...ids];}
};
const ctx={window,run,C,save(){saves++;}};
vm.createContext(ctx);
const ui=fs.readFileSync(__dirname+'/achievement-ui.js','utf8');
vm.runInContext(ui.slice(ui.indexOf('const achApplySettings'),ui.indexOf('const achRender=')),ctx);
window.applyCampaignSettings(CFG.defaults());
window.applyCampaignSettings(CFG.defaults());
window.setRunRelics(['core']);
assert.equal(run.ach.eligible,true,'map synchronization must not invalidate achievements');
C.enter(run,run.frontier[0]);
run.achievementReport={valid:true,seconds:45,damage:0};
C.result(run,true,10);
assert(profile.unlocked.first,'normal victory after map synchronization unlocks first win');
C.claim(run,0);
assert(profile.unlocked.reward);
// A real debug edit: any value other than the default (the default start HP became 50 on 2026-11-30).
window.applyCampaignSettings({...CFG.defaults(),startHp:CFG.defaults().startHp+10});
assert.equal(run.ach.eligible,false,'actual rules edit invalidates run');
console.log('PASS map return -> unchanged sync -> victory -> reward unlock; actual debug edits excluded');
