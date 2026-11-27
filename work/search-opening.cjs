const {Game}=require('./time-pact-turnbased/dist/engine.js');const fs=require('fs');
let best=JSON.parse(fs.readFileSync('work/opening-best.json','utf8'));
function run(seed){let rng=seed;const rand=()=>{rng=(Math.imul(rng,1664525)+1013904223)>>>0;return rng/4294967296;},pick=xs=>xs[Math.floor(rand()*xs.length)];
const g=new Game({bot:false,startHealth:100});g.running=true;const actions=[];
const act=(m,...a)=>{const ok=g[m](...a);if(ok)actions.push({time:g.now,method:m,args:a});return ok;};
const strategy={hell:pick([0,3,6,9,12,20,30]),core:rand(),demon:rand()*.08,play:rand(),save:rand()};
for(let step=0;step<650&&g.turn===1&&!g.ended;step++){
 const p=g.p[0],remaining=g.turnEndsAt-g.now,field=p.board.filter(Boolean);
 for(const c of [...g.choices].filter(x=>x.owner===0)){const opts=g.choiceOptions(c);if(!opts.length)continue;let choice;
 if(c.code==='demon2')choice=opts.find(x=>x.value===10);
 else if(c.code==='imp3')choice=opts[0];
 else if(c.code==='sacrifice2'){const wanted=['amulet','furnace','ritual','recall','echo','hell'];const available=wanted.filter(k=>!p.hand.some(x=>x.key===k)&&!field.some(x=>x.key===k));const key=pick(available.length?available:wanted);choice=opts.find(x=>p.deck.find(u=>u.id===x.value)?.key===key)||pick(opts);}
 else if(c.code==='rebirth2'){const key=pick(['imp','sacrifice','rebirth','demon','guard']);choice=opts.find(x=>p.deck.find(u=>u.id===x.value)?.key===key)||pick(opts);}
 else if(c.code==='imp2'){choice=opts.find(x=>p.deck.find(u=>u.id===x.value)?.key==='demon')||pick(opts);}
 if(choice&&rand()<.92)act('choose',0,c.id,choice.value);
 }
 for(const u of [...p.board].filter(Boolean)){
  if(!g.canAbility(u,1))continue;
  const ts=g.abilityTargets(u,1);
  if(u.key==='hell'){const t=ts.find(x=>x.key==='demon')||pick(ts);if(t)act('useAbility',0,u.id,1,t.id);}
  else if(u.key==='demon'){if(remaining<3||!p.hand.some(x=>['sacrifice','rebirth'].includes(x.key)))act('useAbility',0,u.id,1);}
  else if(['sacrifice','rebirth'].includes(u.key)){const t=ts.find(x=>x.key==='demon')||pick(ts);if(t&&rand()<.75)act('useAbility',0,u.id,1,t.id);}
  else if(['amulet','furnace'].includes(u.key)){
   const pending=ts.filter(x=>x.kind==='unit'&&x.key!=='demon'&&!g.effects.some(e=>e.data.target?.id===x.id&&e.code==='furnace1'));
   const t=pick(pending.filter(x=>x.key==='imp'||x.key==='guard'||remaining<7||rand()<strategy.core));
   if(t&&(u.key==='amulet'?(g.remaining(u)<3.5||rand()<.25):!field.some(x=>x.key==='amulet')&&g.remaining(u)>3)&&rand()<.8)act('useAbility',0,u.id,1,t.id);
  }
 }
 if(!g.canUse({owner:0,key:'ember'},2,'name')){}else{const m=p.hand.find(x=>x.key==='ember');if(m&&(remaining<3||rand()<.02))act('handAbility',0,m.id);}
 if(p.board.includes(null)){
  const candidates=[];
  for(const u of p.hand){const d=g.c.cards[u.key];if(d.unique&&p.board.some(x=>x?.key===u.key))continue;let score=0,target;
   if(u.key==='recall'){if(!g.canUse(u,1,'name'))continue;const opts=g.recallOptions(0);const t=pick(opts);if(t&&remaining>6){target=t;score=6;}}
   else if(d.target){let ts=g.targets(0,u.key).map(x=>g.get(x));if(u.key==='echo')ts=ts.filter(x=>['furnace','amulet','hell'].includes(x.key)&&g.remaining(x)<4.5);else ts=ts.filter(x=>x.key==='demon'||(['sacrifice','rebirth','ritual'].includes(x.key)&&rand()<.25)||(x.key==='hell'&&remaining<5));const t=pick(ts);if(t){target=g.ref(0,t);score=7;}}
   else if(u.key==='hell'){if(g.canUse(u,2,'name')&&remaining>2&&remaining<12+strategy.hell&&!p.board.some(x=>x?.key==='hell'))score=12;}
   else if(u.key==='furnace')score=remaining>3?13:0;
   else if(u.key==='amulet')score=remaining>4?11:0;
   else if(u.key==='ritual')score=remaining>8&&p.deck.some(x=>x.key==='echo'||x.key==='ember')?5:0;
   else if(u.kind==='unit'){if(u.key==='demon')score=rand()<strategy.demon&&remaining>12?3:0;else score=field.some(x=>['amulet','furnace'].includes(x.key))?8:4;}
   if(score>0)candidates.push({u,target,score:score*(.25+rand()*1.5)});
  }
  candidates.sort((a,b)=>b.score-a.score);for(const c of candidates.slice(0,1))act('play',0,c.u.id,c.target);
 }
 if(g.turnEndsAt-g.now<1&&p.board.some(x=>x?.key==='hell'&&x.state==='deploying')){const a=p.board.find(x=>x?.key==='amulet'),f=p.board.find(x=>x?.key==='furnace'),h=p.board.find(x=>x?.key==='hell');if(a&&g.canAbility(a,1))act('useAbility',0,a.id,1,h.id);else if(f&&g.canAbility(f,1))act('useAbility',0,f.id,1,h.id);}
 g.tick(.1);
}
// Exclude effects resolving after the first-turn boundary.
const damage=100-g.p[1].hp;return {damage,seed,actions,now:g.now,turn:g.turn,grave:g.graveLedger[1][0],log:g.history};}
const count=Number(process.argv[2]||5000);for(let i=1;i<=count;i++){const x=run(i);if(x.damage>best.damage){best=x;console.log('best',x.damage,'policy seed',i,'time',x.now,'grave',x.grave);fs.writeFileSync('work/opening-best.json',JSON.stringify(best,null,2));}}
console.log('DONE',best.damage);
