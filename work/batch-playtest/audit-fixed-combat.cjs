const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {createExperiment,factions,factionNames,featureNames}=require('./fixed-combat.cjs');
const {collect}=require('./report.cjs');
const input='outputs/Worldwalker训练数据/固定卡组训练记录';
const output='outputs/PvE-固定卡组-新种子复测';
fs.mkdirSync(output,{recursive:true});
const source='outputs/Worldwalker训练数据/运行环境-v2/game.html';
const seeds=Array.from({length:12},(_,round)=>Array.from({length:18},(_,i)=>(800001+round)*18+i)).flat();
const models=Object.fromEntries(factions.map(f=>[f,JSON.parse(fs.readFileSync(path.join(input,f+'-checkpoint.json')))]));
fs.writeFileSync(path.join(output,'model-snapshot.json'),JSON.stringify(Object.fromEntries(factions.map(f=>[f,{generation:models[f].generation,weights:models[f].weights,sourceSha256:models[f].sourceSha256}])),null,2));
const rows=[],aggregate=collect(createExperiment(source,{faction:'weave'}).source.CARDS);
for(const faction of factions){
 const env=createExperiment(source,{faction});
 assert.equal(env.source.sha256,models[faction].sourceSha256);
 assert.deepEqual(featureNames(env.source.CARDS),models[faction].names);
 const counts={baseline:0,trained:0,trainedOnly:0,baselineOnly:0,both:0,neither:0,variants:{}};
 for(const seed of seeds){
  const pair={};
  for(const mode of ['baseline','trained']){
   const episode=env.episode(seed,mode==='trained'?models[faction].weights:null,{detailed:true,label:faction+'-'+mode});
   aggregate.add(episode.data);pair[mode]=episode.result;
   counts[mode]+=Number(episode.result.outcome==='won');
   rows.push(episode.result);
  }
  const a=pair.baseline.outcome==='won',b=pair.trained.outcome==='won';
  counts[a&&b?'both':a?'baselineOnly':b?'trainedOnly':'neither']++;
  const variant=pair.baseline.variant;
  counts.variants[variant]??={baseline:0,trained:0,total:0};
  counts.variants[variant].baseline+=Number(a);counts.variants[variant].trained+=Number(b);counts.variants[variant].total++;
 }
 counts.total=seeds.length;counts.generation=models[faction].generation;
 console.log(factionNames[faction],JSON.stringify(counts));
 fs.writeFileSync(path.join(output,faction+'.json'),JSON.stringify(counts,null,2));
}
const {summary,html}=aggregate.finish({source:path.resolve(source),sha256:models.weave.sourceSha256,seed:seeds[0],seeds:seeds.length,
 policies:factions.flatMap(f=>[f+'-baseline',f+'-trained']),combatAI:'fresh-seed fixed-deck audit',rules:{turnSeconds:30,matchSeconds:300,drawInterval:10}});
fs.writeFileSync(path.join(output,'summary.json'),JSON.stringify(summary,null,2));
fs.writeFileSync(path.join(output,'results.json'),JSON.stringify(rows,null,2));
fs.writeFileSync(path.join(output,'report.html'),html);
console.log('Saved',path.resolve(output));
