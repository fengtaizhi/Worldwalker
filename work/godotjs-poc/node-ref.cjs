const api=require('./engine.js');const {runAll}=require('./scenario.js');
const t=Date.now();const r=runAll(api);require('fs').writeFileSync('reference.json',JSON.stringify(r,null,1));
console.log('node ms',Date.now()-t);for(const x of r)console.log(x.a,x.b,x.seed,x.result,x.now,x.hp.join('/'),x.log);
