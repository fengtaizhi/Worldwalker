(function(root){
'use strict';

function attach(game, valid) {
 game.achievementValid=valid;
 game.achievementStats={
  flags:[], damage:0, heroHit:false, played:0, secondEnemyTurn:false,
  grave:{}, graveExile:{}, returned:{}, arrived:{}, delayed:{},
  turn:{}
 };
 return game;
}

function turnState(g) {
 const s=g.achievementStats;
 if(s.turn.number!==g.turn){
  s.turn={number:g.turn,own:g.active===0,deploying:[],arrived:[],hits:[],effects:[],relics:[],enemyBanish:0,cleared:false};
 }
 return s.turn;
}
function flag(g,id){
 const flags=g.achievementStats.flags;
 if(!flags.includes(id))flags.push(id);
}
function unique(list,value){if(!list.includes(value))list.push(value);}

function install(Game,TacticalPlan){
 const p=Game.prototype;
 function wrap(name,after){
  const base=p[name];
  p[name]=function(...args){
   if(!this.achievementStats)return base.apply(this,args);
   return after.call(this,base,args);
  };
 }
 wrap('damage',function(base,args){
  const [target]=args,hp=target?.hp;
  const out=base.apply(this,args);
  if(target===this.p[0]&&target.hp<hp)this.achievementStats.damage+=hp-target.hp;
  if(this.p[0].hp<=5&&this.p[1].hp>=20)flag(this,'comeback');
  return out;
 });
 wrap('play',function(base,args){
  const [owner,id]=args,out=base.apply(this,args);
  if(out&&owner===0){
   this.achievementStats.played++;
   const t=turnState(this),u=this.sourceOnField(id);
   if(u?.kind==='unit'&&this.p[0].board.some(x=>x&&x!==u&&x.kind==='unit'&&x.state==='deploying')){
    for(const x of this.p[0].board)if(x?.kind==='unit'&&x.state==='deploying')unique(t.deploying,x.id);
   }
  }
  return out;
 });
 wrap('resolve',function(base,[u]){
  const pending=u?.state==='deploying',out=base.call(this,u);
  if(pending&&u.owner===0&&u.kind==='unit'&&u.state==='ready'){
   const s=this.achievementStats,t=turnState(this);
   s.arrived[u.id]=true;
   unique(t.arrived,u.id);
   if(this.turnEndsAt-this.now<1&&this.turnEndsAt>=this.now)flag(this,'lastsecond');
  }
  return out;
 });
 wrap('sendGrave',function(base,[u,...rest]){
  const was=this.locate(u?.id)?.zone,out=base.call(this,u,...rest);
  if(u?.owner===0&&u.kind==='unit'&&was!=='grave'&&this.locate(u.id)?.zone==='grave'){
   this.achievementStats.grave[u.id]=this.turn;
  }
  return out;
 });
 wrap('banish',function(base,[u,...rest]){
  const zone=this.locate(u?.id)?.zone,deploying=u?.state==='deploying',out=base.call(this,u,...rest);
  const s=this.achievementStats;
  if(u&&this.exiled.some(x=>x.id===u.id)){
   if(this.closing&&zone==='board'&&deploying){
    if(u.owner===0)flag(this,'missedDeadline');
    if(u.owner===1&&s.delayed[u.id]){
     flag(this,'delay');
     if(++turnState(this).enemyBanish>=2)flag(this,'delay2');
    }
   }
   if(zone==='grave'&&s.grave[u.id]===this.turn)s.graveExile[u.id]=this.turn;
  }
  return out;
 });
 wrap('bounce',function(base,[u,...rest]){
  const out=base.call(this,u,...rest);
  if(out&&u.owner===0&&this.p[0].hand.includes(u)){
   this.achievementStats.returned[u.id]=true;
   delete this.achievementStats.arrived[u.id];
  }
  return out;
 });
 wrap('choose',function(base,args){
  const [owner,id,value]=args,choice=this.choices.find(c=>c.id===id);
  const target=owner===0&&choice?.code==='relief2'?this.choiceOptions(choice).find(x=>x.value===value)?.targetId:null;
  const out=base.apply(this,args);
  if(out&&target&&this.p[0].hand.some(u=>u.id===target))flag(this,'horn');
  return out;
 });
 wrap('resolveEffect',function(base,[e]){
  const s=this.achievementStats,t=turnState(this),enemy=this.p[1],hp=enemy.hp;
  const field=e.owner===0?this.field():[];
  const pending=field.filter(u=>u.owner===1&&u.state==='deploying').map(u=>[u,u.readyAt]);
  const returned=field.filter(u=>u.owner===0).map(u=>u.id);
  const exiled=e.code==='reignite2'&&e.owner===0?e.data.ids.filter(id=>this.exiled.some(u=>u.id===id&&u.owner===0)):[];
  const out=base.call(this,e);
  if(e.owner!==0)return out;
  if(e.code==='hell2'&&hp-enemy.hp>=9)flag(this,'hell9');
  if(exiled.length===5&&exiled.every(id=>!this.exiled.some(u=>u.id===id)))flag(this,'reignite');
  if(s.graveExile[e.sourceId]===this.turn)flag(this,'graveCycle');
  if(returned.filter(id=>this.p[0].hand.some(u=>u.id===id)).length>=3)flag(this,'evacuation');
  for(const [u,at] of pending)if(u.state==='deploying'&&u.readyAt>at)s.delayed[u.id]=true;
  unique(t.effects,e.sourceId);
  if(t.effects.length>=6)flag(this,'combo6');
  return out;
 });
 wrap('battleDamage',function(base,[target,amount,attacker]){
  const hp=target?.hp,out=base.call(this,target,amount,attacker);
  const hit=this.combatHits.at(-1),s=this.achievementStats;
  if(!target||target.hp>=hp||attacker?.owner!==0||hit?.source.id!==attacker.id||hit.target.owner!==1)return out;
  const t=turnState(this);
  if(target===this.p[1]){
   s.heroHit=true;
   if(t.own&&t.cleared)flag(this,'breach');
  }else if(target.hp<=0){
   if(t.own&&!this.p[1].board.some(u=>u?.kind==='unit'&&u.id!==target.id))t.cleared=true;
   if(s.returned[attacker.id]&&s.arrived[attacker.id])flag(this,'rally');
  }
  if(t.own&&t.arrived.includes(attacker.id)&&t.deploying.includes(attacker.id)){
   unique(t.hits,attacker.id);
   if(t.hits.length>=2)flag(this,'parallel');
  }
  return out;
 });
 wrap('endTurn',function(base,args){
  const was=this.turn,owner=this.active,out=base.apply(this,args);
  if(was!==this.turn&&owner===1)this.achievementStats.enemyTurnEnded=true;
  if(was!==this.turn&&this.active===1&&this.achievementStats.enemyTurnEnded)this.achievementStats.secondEnemyTurn=true;
  return out;
 });
 wrap('relicLog',function(base,[key]){
  const out=base.call(this,key),t=turnState(this);
  unique(t.relics,key);
  if(t.relics.length>=3)flag(this,'relicCombo');
  return out;
 });
 const commit=TacticalPlan.prototype.commit;
 TacticalPlan.prototype.commit=function(){
  const count=this.actions.filter(action=>action.method==='play').length;
  const out=commit.call(this);
  if(out.ok&&this.live.achievementStats&&count>=2)flag(this.live,'plan');
  return out;
 };
}

function report(game){
 const s=game.achievementStats;
 return {valid:game.achievementValid,seconds:game.now,damage:s.damage,flags:s.flags,
  heroHit:s.heroHit,played:s.played,secondEnemyTurn:s.secondEnemyTurn};
}
const api={attach,install,report};
if(typeof module!=='undefined')module.exports=api;else root.WorldwalkerBattleAchievements=api;
})(globalThis);
