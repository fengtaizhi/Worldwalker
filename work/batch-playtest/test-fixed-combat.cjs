const assert=require('node:assert/strict');
const {factions,decks,featureNames,createExperiment}=require('./fixed-combat.cjs');
const html='outputs/Worldwalker训练数据/运行环境-v1/game.html';
for(const faction of factions){
 const env=createExperiment(html,{faction}),weights=Object.fromEntries(featureNames(env.source.CARDS).map(key=>[key,0]));
 assert.equal(decks[faction].length,3);
 const cases=[];
 for(let i=0;i<18;i++){
  const seed=900001*18+i;
  const baseline=env.episode(seed,null),untrained=env.episode(seed,weights);
  assert.deepEqual(baseline.result,untrained.result,'zero residual must reproduce existing combat AI');
  cases.push(baseline.result);
 }
 for(let i=0;i<3;i++)assert.equal(cases.filter(c=>c.variant===i).length,6);
 for(const enemy of ['time','beat','spellcontrol'])assert.equal(cases.filter(c=>c.opponent===enemy).length,6);
 for(const first of [0,1])assert.equal(cases.filter(c=>c.startingPlayer===first).length,9);
 assert.equal(new Set(cases.map(c=>c.enemyProfile)).size,18,'all three opponents cover all six profiles');
 const altered={...weights,'combat.attack':2,'target.fracture':1,'target.health':.5};
 const a=env.episode(900001*18,altered,{detailed:true}),b=env.episode(900001*18,altered,{detailed:true});
 assert.deepEqual(a,b,'learned action/target preferences remain deterministic');
 assert(a.data.cards.length>0);
 console.log('PASS fixed combat',faction,'balanced decks/opponents/initiative, zero-policy parity, learned replay and telemetry');
}
