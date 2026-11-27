const assert=require('node:assert/strict');
const A=require('./achievements.js'),C=require('../adventure/campaign.js');
const R=require('./relics.js'),CFG=require('../adventure/config.js');
R.installCampaign(C);
const profile=A.fresh(),events=[];
const system=A.install(C,profile,id=>events.push(id),CFG.defaults);

function win(run,report,hp=36){
 C.enter(run,run.frontier[0]);
 if(report)run.achievementReport=report;
 C.result(run,true,hp);
 C.claim(run,0);
 if(run.phase==='relic')C.claimRelic(run,run.relicOffer[0]);
}

const run=C.create(42);
win(run,{valid:true,seconds:40,damage:0},1);
for(const id of ['first','one','reward','relic'])assert(profile.unlocked[id],id);

const altered=C.create(23,{startHp:99});
altered.nodes[0].type='elite';
win(altered,{valid:true,seconds:40,damage:0},1);
assert(!profile.unlocked.elite&&!profile.unlocked.flawless);

const eligible=C.create(24);
eligible.nodes[0].type='elite';
win(eligible,{valid:true,seconds:60,damage:0});
assert(profile.unlocked.elite&&profile.unlocked.flawless);

// Model a previously completed three-faction save with the old invalid flag.
const completed=C.create(25);
const route=completed.nodes.slice(0,3);
route.forEach((node,i)=>{
 node.type=i===2?'boss':'battle';
 node.faction=['beat','time','spellcontrol'][i];
 node.next=i===2?[]:[route[i+1].id];
});
completed.visited=route.map(node=>node.id);
completed.battles=3;
completed.phase='won';
completed.frontier=[];
completed.current=route[2].id;
completed.ach={eligible:false,seconds:0};
const saved=JSON.parse(JSON.stringify(completed));
system.syncProgress(saved);
for(const id of ['first','time','beat','spellcontrol','chapter','three','reward'])assert(profile.unlocked[id],id);
assert(!profile.unlocked.speed,'old save does not prove completion time');
const before=events.length;
system.syncProgress(saved);
assert.equal(events.length,before);
assert.equal(events.length,new Set(events).size);

const speed=C.create(26);
speed.nodes[0].type='boss';
speed.nodes[0].next=[];
win(speed,{valid:true,seconds:50,damage:0});
assert(profile.unlocked.speed);
assert.deepEqual(A.load(JSON.parse(JSON.stringify(profile))),profile);
assert.equal(Object.keys(A.DATA).length,58);
const story=require('./story-echoes.js');
assert(story.choose(C,saved,'lamp',0));
assert(story.choose(C,saved,'identity',1));
assert(story.choose(C,saved,'ashes',0));
assert(story.choose(C,saved,'note',0));
assert(!story.choose(C,saved,'lamp',1));
system.syncProgress(saved);
for(const id of ['lamp','identity','ashes','note','echoes','noRest'])assert(profile.unlocked[id],id);
const watch=C.create(31);
watch.nodes[0].faction='beat';
assert(story.choose(C,watch,'watch',0));
system.syncProgress(watch);
assert(!profile.unlocked.watch);
win(watch,{valid:true,seconds:50,damage:0,flags:['plan','lastsecond'],heroHit:false});
for(const id of ['watch','plan','lastsecond','punctual','burn'])assert(profile.unlocked[id],id);
console.log('PASS: existing completed save recovery, new unlocks, challenge evidence, deduplication and persistence');
