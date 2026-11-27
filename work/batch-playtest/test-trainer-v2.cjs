const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const{spawn}=require('node:child_process');
const home=path.resolve('work/trainer-app-v2/packaged-test'),runtime=path.join(home,'运行环境-v2');
const run=(script,output,stopDuringRun=false)=>new Promise((resolve,reject)=>{
 let log='',requested=false;const stop=path.join(output,'stop.request');
 const child=spawn(path.join(runtime,'node.exe'),[path.join(runtime,script),'--html',path.join(runtime,'game.html'),
  '--out',output,'--resume','--continuous','--workers','2','--stop-file',stop],{cwd:runtime,windowsHide:true});
 const timeout=setTimeout(()=>{child.kill();reject(Error('Trainer did not finish safe stop'));},120000);
 child.stdout.on('data',chunk=>{log+=chunk.toString();if(stopDuringRun&&!requested&&log.includes('已保存')){fs.writeFileSync(stop,'stop');requested=true;}});
 child.stderr.on('data',chunk=>{log+=chunk.toString();});
 child.on('error',error=>{clearTimeout(timeout);reject(error);});
 child.on('exit',code=>{clearTimeout(timeout);code?reject(Error(log)):resolve(log);});
});
const factions=['weave','time','beat','spellcontrol'];
const generations=folder=>factions.map(f=>JSON.parse(fs.readFileSync(path.join(folder,f+'-checkpoint.json'))).generation);
(async()=>{
 const pve=path.join(home,'pve-seeded'),fixed=path.join(home,'fixed-seeded');
 fs.writeFileSync(path.join(pve,'stop.request'),'stop');
 const pveBefore=fs.readFileSync(path.join(pve,'checkpoint.json'),'utf8');
 assert((await run('pve/scripts/train.cjs',pve)).includes('Stopped safely'));
 assert.equal(fs.readFileSync(path.join(pve,'checkpoint.json'),'utf8'),pveBefore,'existing PvE progress must be preserved');
 const before=generations(fixed);
 assert.deepEqual(before,[4,4,4,4]);
 const reportBefore=fs.readFileSync(path.join(fixed,'report.html'),'utf8');
 assert((await run('scripts/train-fixed-combat.cjs',fixed,true)).includes('Stopped safely'));
 const first=generations(fixed);assert.equal(first.reduce((a,b)=>a+b,0),17);
 assert.equal(first[0],5);
 fs.unlinkSync(path.join(fixed,'stop.request'));
 assert((await run('scripts/train-fixed-combat.cjs',fixed,true)).includes('Stopped safely'));
 assert.deepEqual(generations(fixed),[5,5,4,4],'resume must continue the next faction');
 assert.equal(fs.readFileSync(path.join(fixed,'report.html'),'utf8'),reportBefore,'safe stop preserves the last full report');
 assert.equal(fs.readFileSync(path.join(pve,'checkpoint.json'),'utf8'),pveBefore);
 console.log('PASS EXE v2: legacy PvE compatibility, four seeded combat models, continuous rotation, safe stop, resume and separate reports');
})().catch(error=>{console.error(error);process.exitCode=1;});
