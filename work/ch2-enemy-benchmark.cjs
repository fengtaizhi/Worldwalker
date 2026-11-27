const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const {embeddedString} = require('./batch-playtest/player.cjs');

const html=fs.readFileSync('outputs/行走异度-电脑开发版-长战役.html','utf8');
const campaign=embeddedString(html,'const CAMPAIGN_HTML=');
const battle=embeddedString(campaign,'const BATTLE_HTML=');
const page=embeddedString(battle,battle.match(/const LOCALIZED_PAGES=\{"zh":\s*/)[0]);
const scripts=source=>[...source.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
const realm=vm.createContext({window:{frameElement:{dataset:{mode:'campaign'}}}});
for(const source of scripts(campaign).slice(0,3)) vm.runInContext(source,realm);
vm.runInContext(scripts(page).find(s=>s.includes('const CARDS=')&&s.includes('root.TimePact=api')),realm);
const {Campaign:C,WorldwalkerRelics:relics}=realm;
const {Game,CARDS}=realm.TimePact;
relics.install(Game);
const flatten=counts=>Object.entries(counts).flatMap(([key,count])=>Array(count).fill(key));
const read=file=>JSON.parse(fs.readFileSync(file,'utf8').replace(/^\uFEFF/,''));
const presets=read('work/adventure/duel-presets.json');
const starter=C.create(1).deck;
const packs=['ember','snowline','weave-neutral'].flatMap(group=>read('work/fixed-packs-'+group+'.json'));
const pack=(...ids)=>ids.flatMap(id=>packs.find(p=>p.id===id).cards);
const decks=[
 {name:'魔网调时',deck:[...starter,...pack('mesh-quickstart')]},
 {name:'雪线换防',deck:[...flatten(presets.beat),...pack('snow_outpost_handover','snow_avalanche_window')]},
 {name:'烬契送墓',deck:[...flatten(presets.time),...pack('ember-crossed-names','ember-chorus-remains')]},
 {name:'混轴满编',deck:[...starter,...pack('mesh-fullwatch','mesh-shape','neutral-line-exchange','snow_first_aid_registry','neutral-watchline')]}
];
const count=Number(process.argv[2]||8), which=process.argv[3]||'all';
const seedBase=Number(process.argv[4]||27101);
const baseline=[];
for(const [faction,profiles] of Object.entries(C.enemies.profiles)){
 for(const [i,[name]] of profiles.entries()){
  const tier=i===5?'boss':i>=3?'elite':'battle';
  const deck=C.enemies.get({name,faction,type:tier,id:'baseline-'+i}).deck;
  if(!deck.includes('reprieve'))baseline.push({id:'base:'+faction+':'+i,name,tier,faction,deck});
 }
}
const opponents=['snow','shadow','special'].flatMap(group=>{
 const file=`work/ch2-enemies-${group}-candidates.json`;
 return fs.existsSync(file)?read(file).map(p=>({...p,group,deck:flatten(p.counts)})):[];
});

const choices=fs.existsSync('work/ch2-enemies-recommended.json')?read('work/ch2-enemies-recommended.json'):[];
const target=which==='baseline'?baseline:which==='candidates'?opponents:
 which==='profile'?choices.map(p=>({...p,group:opponents.find(x=>x.id===p.id).group,deck:flatten(p.counts)})):
 [...baseline,...(choices.length?choices.map(p=>({...p,group:opponents.find(x=>x.id===p.id).group,deck:flatten(p.counts)})):opponents)];
const effects={
 snow:['relief1','snowdispatch1','relayrider1','rearguard2','rallyhorn1','breaker2','casualtyroll1','avalanche1','bulwark1'],
 shadow:['patrol2','scribe1','edict1','delaynote1','seal1','archive1','ceasefire2','rewinder1'],
 special:['bloodkindlevanguard1','brokencragguard1','armschampion1','tacticalinsignia1','temperedsteelblade1','temperedsteelshield1','hell2','lingeringchant1','emptyinvitation1','finalverse1','reignition1']
};
const result=[];
for(const enemy of target){
 if(enemy.group)assert.equal(enemy.deck.length,30,enemy.id);
 assert(enemy.deck.every(id=>CARDS[id]),enemy.id);
 for(const player of decks){
  const row={id:enemy.id,name:enemy.name,tier:enemy.tier,group:enemy.group||'base',player:player.name,win:0,loss:0,draw:0,secs:0,timeout:0,earlyKo:0,hp:0,proc:{},errors:[]};
  for(let seed=0;seed<count;seed++){
   const G=C.enemies.setup(Game,{id:'benchmark',rules:{turnSeconds:30,matchSeconds:300,drawInterval:10},
    seed:seedBase+173*seed,deck:player.deck,enemyDeck:enemy.deck,hp:36,maxHp:36,enemyHp:which==='profile'?enemy.hp:36},true);
   G.setSelectedOpening(60,[player.deck.length,enemy.deck.length]);
   relics.attach(G,['core']);
   G.interactiveOrdering=true;G.interactiveTriggers=true;
   if(enemy.group){
    const original=G.resolveEffect;
    const seen=new Set();
    G.resolveEffect=function(effect){
     if(effect.owner===1&&effects[enemy.group].includes(effect.code))seen.add(effect.code);
     return original.call(this,effect);
    };
    G.deckCheckSeen=seen;
   }
   G.running=true;
   try {
    for(let t=0;t<=6020&&!G.ended;t++)G.tick(.05);
   } catch(error) {
    row.errors.push({seed:seedBase+173*seed,seconds:G.now,error:error.message,choices:G.choices.map(c=>c.code)});
    continue;
   }
   assert(G.ended,`${enemy.id} ${G.now} did not finish`);
   const [a,b]=G.p.map(p=>p.hp);
   row[a>b?'win':a<b?'loss':'draw']++;
   row.secs+=G.now;row.hp+=Math.max(0,a);
   row.timeout+=G.now>=299.95;
   row.earlyKo+=G.now<=45&&a<=0;
   for(const code of G.deckCheckSeen||[])row.proc[code]=(row.proc[code]||0)+1;
  }
  result.push(row);
 }
}
fs.writeFileSync(`work/ch2-enemy-benchmark-${which}.json`,JSON.stringify({sample:count,result},null,2));
for(const enemy of target){
 const rows=result.filter(r=>r.id===enemy.id);
 const totals=rows.reduce((a,r)=>[a[0]+r.win,a[1]+r.loss,a[2]+r.draw,a[3]+r.secs,a[4]+r.timeout,a[5]+r.earlyKo],[0,0,0,0,0,0]);
 console.log(enemy.id,enemy.tier,enemy.name,'player W/L/D',totals.slice(0,3).join('/'),'by deck',rows.map(r=>r.win).join('/'),'mean',Math.round(totals[3]/(count*rows.length)),'timeouts',totals[4],'early losses',totals[5]);
}
