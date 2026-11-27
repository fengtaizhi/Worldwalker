const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {parseArgs}=require('node:util');
const {createHash}=require('node:crypto');
const {createEnvironment}=require('./training-environment.cjs');
const {featureNames,createExperiment}=require('./zero-draft.cjs');
const {TrainingWorkers}=require('./training-workers.cjs');
const {collect}=require('./report.cjs');
const {values:args}=parseArgs({options:{out:{type:'string',default:'outputs/PvE-零基础选牌实验'},
  generations:{type:'string',default:'8'},resume:{type:'boolean'},workers:{type:'string',default:'3'}}});
const generations=Number(args.generations),workers=Number(args.workers);
assert(Number.isSafeInteger(generations)&&generations>=1&&generations<=10000);
assert(Number.isSafeInteger(workers)&&workers>=1&&workers<=8);
const html=path.resolve('outputs/Worldwalker训练数据/运行环境-v1/game.html');
const out=path.resolve(args.out);fs.mkdirSync(out,{recursive:true});
const save=(name,value)=>{const file=path.join(out,name),temp=file+'.tmp';fs.writeFileSync(temp,JSON.stringify(value,null,2));fs.renameSync(temp,file);};
const checkpointFile=path.join(out,'checkpoint.json');
if(fs.existsSync(checkpointFile)&&!args.resume)throw Error('实验已存在，请用 --resume 或新的 --out');
const previous=args.resume?JSON.parse(fs.readFileSync(checkpointFile)):null;
const frozen=previous?.frozen??JSON.parse(fs.readFileSync('work/spectator/model.json'));
const experiment={frozen:frozen.weights};
const env=createExperiment(html,experiment),manual=createEnvironment(html);
assert.equal(env.source.sha256,frozen.sourceSha256);
const names=featureNames(env.source.CARDS),zero=()=>Object.fromEntries(names.map(name=>[name,0]));
const fingerprint=createHash('sha256').update(['zero-draft.cjs','training-environment.cjs','learned-policy.cjs','draft.cjs','policy.cjs']
  .map(file=>fs.readFileSync(path.join(__dirname,file),'utf8')).join('\n')).digest('hex');
if(previous){assert.equal(previous.fingerprint,fingerprint);assert.deepEqual(previous.names,names);}
const range=(start,n)=>Array.from({length:n},(_,i)=>start+i);
const validationSeeds=range(2000001,32),testSeeds=range(3000001,64);
const modelInfo=weights=>({algorithm:'zero-base-draft-v1',sourceSha256:env.source.sha256,fingerprint,
  featureNames:names,weights,frozenCombatAndRoute:frozen,
  reward:'chapter clear +100 / death -100 / battle victory +1',tieBreak:'seeded hash only for equal scores'});

async function main(){
 const pool=new TrainingWorkers(html,workers,experiment);
 try{
  let rng=previous?.rng??9002026;
  const random=()=>{rng=(Math.imul(rng,1664525)+1013904223)>>>0;return(rng+.5)/4294967296;};
  const gaussian=()=>Math.sqrt(-2*Math.log(random()))*Math.cos(2*Math.PI*random());
  let mean=previous?.mean??zero(),sigma=previous?.sigma??Object.fromEntries(names.map(name=>[name,1]));
  let weights=previous?.weights??zero();
  let bestValidation=previous?.bestValidation??await pool.evaluate(weights,validationSeeds);
  const history=previous?.history??[];
  for(let generation=previous?.generation??0;generation<generations;generation++){
   const available=range(1000001,1024);
   for(let i=available.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[available[i],available[j]]=[available[j],available[i]];}
   const seeds=available.slice(0,12),candidates=[{...weights},{...mean}];
   while(candidates.length<12)candidates.push(Object.fromEntries(names.map(name=>[name,Math.max(-6,Math.min(6,mean[name]+gaussian()*sigma[name]))])));
   const cache=new Map();
   const ranked=(await Promise.all(candidates.map(async(candidate,index)=>{
    const id=JSON.stringify(candidate);if(!cache.has(id))cache.set(id,pool.evaluate(candidate,seeds));
    return{weights:candidate,index,...await cache.get(id)};
   }))).sort((a,b)=>b.meanReward-a.meanReward||a.index-b.index);
   const elite=ranked.slice(0,3);
   for(const name of names){const average=elite.reduce((sum,x)=>sum+x.weights[name],0)/elite.length;
    const variance=elite.reduce((sum,x)=>sum+(x.weights[name]-average)**2,0)/elite.length;
    mean[name]=.3*mean[name]+.7*average;sigma[name]=Math.max(.25,.3*sigma[name]+.7*Math.sqrt(variance));
   }
   const finalists=ranked.slice(0,2);
   const validated=await Promise.all(finalists.map(async x=>({...x,validation:await pool.evaluate(x.weights,validationSeeds)})));
   validated.sort((a,b)=>b.validation.meanReward-a.validation.meanReward||a.index-b.index);
   const candidate=validated[0],promoted=candidate.validation.meanReward>bestValidation.meanReward;
   if(promoted){weights={...candidate.weights};bestValidation=candidate.validation;}
   history.push({generation:generation+1,trainingSeeds:seeds,trainReward:ranked[0].meanReward,validation:candidate.validation,promoted,bestValidation});
   save('checkpoint.json',{generation:generation+1,rng,mean,sigma,weights,bestValidation,history,frozen,fingerprint,names});
   save('model.json',modelInfo(weights));save('learning-curve.json',history);
   console.log('Zero-draft generation',generation+1,'validation clears',candidate.validation.clears,'/ 32','best',bestValidation.clears,'promoted',promoted);
  }
  const aggregate=collect(env.source.CARDS),rows={runs:[],battles:[],cards:[],combos:[],choices:[]},results={};
  const policies=[['manual',manual,frozen.weights],['zero-untrained',env,zero()],['zero-trained',env,weights]];
  for(const[label]of policies)results[label]=[];
  for(let i=0;i<testSeeds.length;i++){
   for(const[label,environment,policy]of policies){
    const episode=environment.episode(testSeeds[i],policy,{detailed:true,label,trace:i===0});
    aggregate.add(episode.data);results[label].push(episode.result);
    for(const key of Object.keys(rows))rows[key].push(...episode.data[key]);
    if(i===0)save('trace-'+label+'.json',episode.traces);
   }
   if((i+1)%16===0)console.log('Independent test',i+1,'/ 64');
  }
  const cell=value=>{const text=value==null?'':typeof value==='object'?JSON.stringify(value):String(value);return /[,\r\n"]/.test(text)?'"'+text.replaceAll('"','""')+'"':text;};
  for(const[name,data]of Object.entries(rows))if(data.length){const headers=Object.keys(data[0]);fs.writeFileSync(path.join(out,name+'.csv'),'\ufeff'+headers.join(',')+'\r\n'+data.map(row=>headers.map(k=>cell(row[k])).join(',')).join('\r\n'));}
  const{summary,html:report}=aggregate.finish({source:html,sha256:env.source.sha256,seed:testSeeds[0],seeds:64,
   policies:policies.map(([label])=>label),combatAI:'same frozen player battle/route/relic policy for all arms',
   rules:{turnSeconds:env.effective.turnSeconds,matchSeconds:env.effective.matchSeconds,drawInterval:env.effective.drawInterval}});
  save('summary.json',summary);save('evaluation.json',results);
  fs.writeFileSync(path.join(out,'report.html'),report);
  console.log(JSON.stringify({results:summary.policies,out},null,2));
 }finally{await pool.close();}
}
main().catch(error=>{console.error(error);process.exitCode=1;});
