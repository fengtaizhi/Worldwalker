const assert=require('node:assert/strict');
const {loadPlayer}=require('../batch-playtest/player.cjs');
const {Game,rules}=loadPlayer('outputs/行走异度-玩家版.html');
const presets=require('../adventure/duel-presets.json');

{
 const g=new Game({...rules,bot:true,aiVsAi:false});
 for(const player of g.p){player.board.fill(null);player.deck=[];player.hand=[];}
 Object.assign(g,{running:true,active:1,turn:2,now:0});
 const o=1;
 const place=(owner,key,stats)=>{
  const unit=Object.assign(g.card(owner,key),stats);
  g.p[owner].board[g.p[owner].board.indexOf(null)]=unit;
  return unit;
 };
 const breaker=place(o,'breaker',{state:'deploying',atk:3,hp:6,readyAt:30});
 g.p[o].deck=['auroraimpact','fracture','offbeat'].map(key=>g.card(o,key));
 assert(!g.canAbility(breaker,2));
 g.bot(o);
 assert(!g.effects.some(e=>e.code==='breaker2'));
 const shortBeat=g.card(o,'offbeat');
 g.p[o].hand.push(shortBeat);
 assert(g.play(o,shortBeat.id));
 g.now=shortBeat.readyAt;g.drain();g.bot(o);
 const shorten=g.effects.find(e=>e.code==='offbeat1');
 assert(shorten);
 g.now=shorten.at;g.drain();
 assert.equal(breaker.readyAt,g.now+3);
 g.now=breaker.readyAt;g.drain();
 assert.equal(breaker.state,'ready');
 g.active=0;
 place(0,'siegewalker',{state:'ready',atk:5,hp:4,maxHp:7});
 g.bot(o);
 assert.equal(g.p[o].deck.find(u=>u.id===g.effects.find(e=>e.code==='breaker2').data.targetId).key,'fracture');
 const cover=g.effects.find(e=>e.code==='breaker2');
 g.now=cover.at;g.drain();
 const spell=g.coveredBy(breaker);
 assert.equal(spell.key,'fracture');
 g.now=spell.readyAt;g.drain();g.bot(o);
 g.now=g.effects.find(e=>e.code==='fracture1').at;g.drain();
 assert(!g.coveredBy(breaker));
 const secondTarget=place(0,'scribe',{state:'ready',atk:1,hp:2,maxHp:2});
 const secondSpell=g.card(o,'fracture');
 g.p[o].deck.push(secondSpell);
 g.bot(o);
 assert.equal(g.effects.find(e=>e.code==='breaker2').data.targetId,secondSpell.id);
 assert(g.isDeployedMonster(secondTarget));
 assert.equal(g.turn,2);
}

const original={relayrider:3,vanguard:4,medic:3,bulwark:3,veteran:3,breaker:3,relief:3,quartermaster:2,snowdispatch:3,offbeat:3};
const variants={
 original,
 toolbox:presets.beat,
 rotation:{...presets.beat,veteran:1,relayrider:2,offbeat:4,fracture:4},
 tempo:{...presets.beat,veteran:1,auroraimpact:1,offbeat:4,fracture:4},
 control:{...presets.beat,offbeat:2,fracture:4},
 counterattack:{...presets.beat,medic:0,fracture:4},
 formation:{...presets.beat,bulwark:4,relayrider:4,medic:0,veteran:1},
 defense:{...presets.beat,bulwark:4,offbeat:2},
 offensive:{...presets.beat,veteran:3,offbeat:2},
 arms:{...presets.beat,vanguard:3,relayrider:2,veteran:1,snowdispatch:1,auroraimpact:1,armschampion:2,temperedsteelblade:2,challengebanner:1}
};
const seedStart=Number(process.argv[2]||1);
const report={};
for(const [name,counts] of Object.entries(variants)){
 assert.equal(Object.values(counts).reduce((sum,n)=>sum+n,0),30);
 const stats=report[name]={total:{w:0,l:0,d:0},opponents:{},covered:{},offTurn:0,repeatInTurn:0};
 for(const opponent of ['time','warband','spellcontrol','weave']){
  const matchup=stats.opponents[opponent]={w:0,l:0,d:0};
  for(let seed=seedStart;seed<seedStart+12;seed++)for(const side of [0,1]){
   const deckTypes=side===0?['saved:trial',opponent]:[opponent,'saved:trial'];
   const g=new Game({...rules,deckTypes,seed,aiVsAi:true,fixedOpening:false,savedDecks:{'saved:trial':{name,counts}}});
   const usedThisTurn=new Set();
   const resolve=g.resolveEffect;
   g.resolveEffect=function(e){
    resolve.call(this,e);
    if(e.owner===side&&e.code==='breaker2'){
     const host=this.sourceOnField(e.sourceId),spell=host&&this.coveredBy(host);
     if(spell){
      stats.covered[spell.key]=(stats.covered[spell.key]||0)+1;
      if(this.active!==side)stats.offTurn++;
      const activation=`${this.turn}:${host.id}`;
      if(usedThisTurn.has(activation))stats.repeatInTurn++;
      usedThisTurn.add(activation);
     }
    }
   };
   g.running=true;
   for(let i=0;i<6200&&!g.ended;i++)g.tick(.05);
   assert(g.ended);
   const own=Math.max(0,g.p[side].hp),enemy=Math.max(0,g.p[1-side].hp);
   const result=own>enemy?'w':own<enemy?'l':'d';
   stats.total[result]++;matchup[result]++;
  }
 }
}
console.log(JSON.stringify(report,null,2));
