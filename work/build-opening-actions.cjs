const {Game}=require('./time-pact-turnbased/dist/engine.js'),fs=require('fs'),assert=require('assert/strict');
const raw=JSON.parse(fs.readFileSync('work/opening-best-41.json','utf8'));
const base=new Game({bot:false,startHealth:100});base.running=true;const symbolic=[];
function advance(g,to){while(g.now<to-1e-7&&!g.ended&&g.turn===1){if(g.orderRequest)g.confirmEffectOrder(g.orderRequest.owner,[...g.orderRequest.ids].reverse());if(!g.running&&!g.orderRequest)throw Error('unexpected stop');g.tick(.05);}}
for(const a of raw.actions){advance(base,a.time);const args=a.args;let item={...a,args:JSON.parse(JSON.stringify(args))};if(a.method==='choose'){const c=base.choices.find(x=>x.id===args[1]);item.choiceCode=c.code;item.sourceId=c.sourceId;}if(a.method==='play'){const u=base.p[0].hand.find(x=>x.id===args[1]);item.key=u.key;if(args[2]?.costIds)item.costKeys=args[2].costIds.map(id=>base.p[0].hand.find(x=>x.id===id).key);}assert(base[a.method](...args));symbolic.push(item);}
function replay(improved,health){const g=new Game({bot:false,startHealth:health});g.running=true;g.interactiveOrdering=true;let actions=symbolic.map(x=>structuredClone(x));if(improved){actions.push({time:16.2,method:'useAbility',args:[0,16,1,24]},{time:16.3,method:'choose',choiceCode:'demon2',sourceId:24,args:[0,null,10]});actions.sort((a,b)=>a.time-b.time);}
if(improved>=2){actions=actions.filter(a=>!(a.time===1.1&&a.key==='ember'));for(const a of actions){if(a.costKeys){a.costKeys=['ember','echo'];a.args[2].zone='exiled';a.args[2].id=4;}if(a.time===9.1){a.key='imp';a.args[1]=4;}if(a.time===10)a.args[3]=4;if(a.time===14.1)a.time=32.2;if(a.time===20.2&&a.args[1]===2){a.time=44.3;a.args[3]=20;}if(a.time===21.3)a.time=33.3;if(a.time===25.6)a.time=36.6;}
actions.push({time:10.1,method:'choose',choiceCode:'imp3',sourceId:4,args:[0,null,1]},{time:11.2,method:'play',key:'echo',args:[0,-1,{owner:0,id:14}]},{time:43.1,method:'play',key:'furnace',args:[0,15,null]},{time:44,method:'play',key:'amulet',args:[0,17,null]},{time:44.1,method:'play',key:'guard',args:[0,26,null]},{time:44.2,method:'useAbility',args:[0,15,1,26]});actions.sort((a,b)=>a.time-b.time);}
if(improved===3){for(const a of actions){const old=a.time;if(old===32.2)a.time=38.2;if(old===43.1)a.time=36.1;if(old===44&&a.key==='amulet')a.time=40;
if(old===20)a.time=36.2;if(old===20.2&&a.args[1]===16){a.time=36.3;a.args[1]=13;}
if(old===24)a.time=36.4;if(old===24.4){a.time=36.5;a.args[1]=13;}
if(old===20.3)a.time=40;if(old===24.6)a.time=40.05;
if(old===33.3){a.time=41;a.args[2].id=13;}if(old===36.6){a.time=41.05;a.args[2].id=13;}
if(old===28)a.time=42.2;if(old===28.1){a.time=42.3;a.args[1]=13;}}
actions.sort((a,b)=>a.time-b.time||(a.key==='amulet'?-1:0));}
if(improved===3&&health===100)fs.writeFileSync('work/opening-demo-actions.json',JSON.stringify(actions.filter(a=>!([21,25].includes(a.time)&&a.key==='ember')),null,2));const trace=[],damage=[];const orig=g.resolveEffect.bind(g);g.resolveEffect=e=>{const old=g.p[1].hp;orig(e);if(g.p[1].hp<old)damage.push({time:g.now,code:e.code,damage:old-g.p[1].hp,grave:g.graveCount[0]});};
for(const a of actions){if(improved&&[21,25].includes(a.time)&&a.key==='ember')continue;advance(g,a.time);if(g.ended||g.turn!==1)break;const args=a.args;
 if(a.method==='choose'){const c=g.choices.find(x=>x.code===a.choiceCode&&x.sourceId===a.sourceId);assert(c,'choice '+a.time);args[1]=c.id;}
 if(a.method==='play'){let u=g.p[0].hand.find(x=>x.id===args[1]&&x.key===a.key)||g.p[0].hand.find(x=>x.key===a.key);assert(u,'hand '+a.key+' at '+a.time);args[1]=u.id;if(a.costKeys){const available=[...g.p[0].hand];args[2].costIds=a.costKeys.map(k=>{const i=available.findIndex(x=>x.key===k);assert(i>=0);return available.splice(i,1)[0].id;});}}
 const desc=a.method==='choose'?a.choiceCode:a.key||g.sourceOnField(args[1])?.key||g.p[0].hand.find(x=>x.id===args[1])?.key;const ok=g[a.method](...args);if(!ok)console.log('DEBUG',g.now,g.turn,g.turnEndsAt,g.p[0].board,g.p[0].deck,g.p[0].hand);assert(ok,a.time+' '+a.method);trace.push({time:g.now,method:a.method,card:desc,args});}
while(!g.ended&&g.turn===1&&g.now<60)advance(g,g.now+.05);
return{damage:health-g.p[1].hp,health,time:g.now,turn:g.turn,grave:g.graveLedger[1][0],damageBreakdown:damage,actions:trace,history:g.history};}
for(const h of [100,30])for(const improved of [false,true,2,3]){const result=replay(improved,h);console.log('verified',improved,'health',h,'damage',result.damage,'at',result.time,'grave',result.grave);if(improved)fs.writeFileSync('work/opening-verified-'+improved+'-'+h+'.json',JSON.stringify(result,null,2));}



