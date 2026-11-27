const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {parseArgs}=require('node:util');
const {createHash}=require('node:crypto');
const {TrainingWorkers}=require('./training-workers.cjs');
const {factions,factionNames,decks,featureNames,createExperiment}=require('./fixed-combat.cjs');
const {collect}=require('./report.cjs');
const{values:args}=parseArgs({options:{out:{type:'string',default:'outputs/PvE-固定卡组战斗训练'},
 generations:{type:'string',default:'4'},workers:{type:'string',default:'3'},resume:{type:'boolean'},
 html:{type:'string',default:'outputs/Worldwalker训练数据/运行环境-v1/game.html'},
 continuous:{type:'boolean'},'stop-file':{type:'string'},'report-every':{type:'string',default:'8'}}});
const generations=Number(args.generations),workers=Number(args.workers);
const reportEvery=Number(args['report-every']);
assert(Number.isSafeInteger(generations)&&generations>=1&&generations<=10000);
assert(Number.isSafeInteger(workers)&&workers>=1&&workers<=8);
assert(Number.isSafeInteger(reportEvery)&&reportEvery>=1&&reportEvery<=100000);
const sourceFile=path.resolve(args.html);
const out=path.resolve(args.out);fs.mkdirSync(out,{recursive:true});
const write=(name,value)=>{const file=path.join(out,name),temp=file+'.tmp';fs.writeFileSync(temp,JSON.stringify(value,null,2));fs.renameSync(temp,file);};
const envs=Object.fromEntries(factions.map(faction=>[faction,createExperiment(sourceFile,{faction})]));
const names=featureNames(envs.weave.source.CARDS),zero=()=>Object.fromEntries(names.map(name=>[name,0]));
const fingerprint=createHash('sha256').update(['fixed-combat.cjs','learned-policy.cjs','draft.cjs','policy.cjs','../adventure/duel-presets.json']
 .map(file=>fs.readFileSync(path.join(__dirname,file),'utf8')).join('\n')).digest('hex');
const block=(round,start)=>Array.from({length:18},(_,i)=>(start+round)*18+i);
const validation=block(0,600001),test=[...block(0,700001),...block(1,700001),...block(2,700001),...block(3,700001)];
const stopRequested=()=>Boolean(args['stop-file']&&fs.existsSync(args['stop-file']));

async function main(){
 const trained={};
 let firstPass=true;
 let target=args.continuous?Math.min(...factions.map(faction=>{
  const file=path.join(out,faction+'-checkpoint.json');return fs.existsSync(file)?JSON.parse(fs.readFileSync(file)).generation:0;
 }))+1:generations;
 do {
 for(const[factionIndex,faction]of factions.entries()){
  if(stopRequested())break;
  const file=path.join(out,faction+'-checkpoint.json');
  if(fs.existsSync(file)&&!args.resume&&firstPass)throw Error('已有实验，请使用 --resume 或新的 --out');
  const old=fs.existsSync(file)?JSON.parse(fs.readFileSync(file)):null;
  if(old){assert.equal(old.fingerprint,fingerprint);assert.equal(old.sourceSha256,envs[faction].source.sha256);assert.deepEqual(old.names,names);}
  let rng=old?.rng??(20261120+factionIndex),weights=old?.weights??zero(),mean=old?.mean??zero();
  const sigma=old?.sigma??Object.fromEntries(names.map(name=>[name,1.5])),history=old?.history??[];
  const random=()=>{rng=(Math.imul(rng,1664525)+1013904223)>>>0;return(rng+.5)/4294967296;};
  const gaussian=()=>Math.sqrt(-2*Math.log(random()))*Math.cos(2*Math.PI*random());
  const pool=new TrainingWorkers(sourceFile,workers,{kind:'fixed-combat',faction});
  try{
   let best=old?.best??await pool.evaluate(weights,validation);
   for(let generation=old?.generation??0;generation<target;generation++){
    if(stopRequested())break;
    console.log('训练中',factionNames[faction],'第',generation+1,'轮');
    const seeds=block(Math.floor(random()*1024),500001),candidates=[{...weights},{...mean}];
    while(candidates.length<8)candidates.push(Object.fromEntries(names.map(name=>[name,Math.max(-6,Math.min(6,mean[name]+gaussian()*sigma[name]))])));
    const cache=new Map();
    const ranked=(await Promise.all(candidates.map(async(model,index)=>{
     const id=JSON.stringify(model);if(!cache.has(id))cache.set(id,pool.evaluate(model,seeds));
     return{model,index,...await cache.get(id)};
    }))).sort((a,b)=>b.meanReward-a.meanReward||a.index-b.index);
    const elite=ranked.slice(0,3);
    for(const name of names){const average=elite.reduce((sum,c)=>sum+c.model[name],0)/3;
     const variance=elite.reduce((sum,c)=>sum+(c.model[name]-average)**2,0)/3;
     mean[name]=.3*mean[name]+.7*average;sigma[name]=Math.max(.3,.3*sigma[name]+.7*Math.sqrt(variance));}
    const result=await pool.evaluate(ranked[0].model,validation),promoted=result.meanReward>best.meanReward;
    if(promoted){weights={...ranked[0].model};best=result;}
    history.push({generation:generation+1,seeds,train:ranked[0].meanReward,validation:result,promoted,best});
    const state={algorithm:'fixed-combat-residual-v1',faction,generation:generation+1,rng,weights,mean,sigma,history,best,
     names,fingerprint,sourceSha256:envs[faction].source.sha256};
    write(faction+'-checkpoint.json',state);
    write(faction+'-model.json',{algorithm:state.algorithm,faction,weights,featureNames:names,fingerprint,sourceSha256:state.sourceSha256});
    console.log('已保存',factionNames[faction],'第',generation+1,'轮','验证胜场',result.clears,'/ 18','保留最佳',best.clears,'更新',promoted);
   }
   trained[faction]=weights;
  }finally{await pool.close();}
 }
 if(stopRequested()){console.log('Stopped safely. 固定卡组模型与进度已保存。');break;}
 if(!args.continuous||target%reportEvery===0){
 console.log('正在生成固定卡组独立测试报告…');
 const aggregate=collect(envs.weave.source.CARDS),columns={runs:[],battles:[],cards:[],combos:[],choices:[]},results=[];
 for(const faction of factions){
  const summaries={};
  for(const mode of ['baseline','trained']){
   const label=faction+'-'+mode,counts={wins:0,draws:0,losses:0,variants:{},opponents:{},first:{}};
   for(const seed of test){
    if(stopRequested()){console.log('Stopped safely. 评估已停止，模型与上一份完整报告已保留。');return;}
    const e=envs[faction].episode(seed,mode==='trained'?trained[faction]:null,{detailed:true,label,trace:seed===test[0]});
    const r=e.result,result=r.draw?'draws':r.outcome==='won'?'wins':'losses';counts[result]++;
    for(const[name,key]of [['variants',r.variant],['opponents',r.opponent],['first',r.startingPlayer]]){
     counts[name][key]??={wins:0,draws:0,losses:0};counts[name][key][result]++;}
    aggregate.add(e.data);for(const key of Object.keys(columns))columns[key].push(...e.data[key]);
    if(e.trace)write(faction+'-'+mode+'-trace.json',e.trace);
   }
   summaries[mode]=counts;
   console.log('独立测试',factionNames[faction],mode,counts.wins,'/ 72');
  }
  results.push({faction,name:factionNames[faction],...summaries});
 }
 const cell=value=>{const s=value==null?'':typeof value==='object'?JSON.stringify(value):String(value);return /[,\r\n"]/.test(s)?'"'+s.replaceAll('"','""')+'"':s;};
 for(const[name,rows]of Object.entries(columns))if(rows.length){const headers=Object.keys(rows[0]);fs.writeFileSync(path.join(out,name+'.csv'),'\ufeff'+headers.join(',')+'\r\n'+rows.map(row=>headers.map(key=>cell(row[key])).join(',')).join('\r\n'));}
 const rules=envs.weave.effective;
 const{summary,html}=aggregate.finish({source:sourceFile,sha256:envs.weave.source.sha256,seed:test[0],seeds:test.length,
  policies:factions.flatMap(faction=>[faction+'-baseline',faction+'-trained']),combatAI:'fixed-deck combat learning, player only',
  rules:{turnSeconds:rules.turnSeconds,matchSeconds:rules.matchSeconds,drawInterval:rules.drawInterval}});
 write('decks.json',{names:factionNames,decks});write('comparison.json',results);write('summary.json',summary);
 fs.writeFileSync(path.join(out,'report.html'),html);
 console.log(JSON.stringify(results.map(r=>({faction:r.name,baseline:r.baseline.wins,trained:r.trained.wins,total:72})),null,2));
 }
 firstPass=false;target++;
 } while(args.continuous&&!stopRequested());
}
main().catch(error=>{console.error(error);process.exitCode=1;});
