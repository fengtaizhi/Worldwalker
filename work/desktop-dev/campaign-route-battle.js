function installRouteBattleEffects(Game,english){
 const p=Game.prototype,key='routePromissoryNote';
 const tr=(zh,en)=>english?en:zh;
 function startTurn(game){
  const effects=game.routeBattleEffects;
  if(game.active===0&&effects.sundown){
   const seconds=5*effects.sundown;
   delete effects.sundown;
   game.turnEndsAt=Math.max(game.now+2,game.turnEndsAt-seconds);
   game.log(tr(`路边事件：己方首回合缩短 ${seconds} 秒（最低 2 秒）。`,`Route events: your first turn is shortened by ${seconds}s (minimum 2s).`));
  }
  if(game.active===1&&effects.patrol){
   delete effects.patrol;
   game.draw(1);
   game.log(tr('巡逻队的补给：敌方首回合额外补牌。','Patrol supplies: an extra enemy draw on their first turn.'));
  }
 }
 p.applyRouteBattleEffects=function(effects){
  if(!effects?.length||this.routeBattleEffects)return;
  this.routeBattleEffects={};
  for(const kind of effects)this.routeBattleEffects[kind]=(this.routeBattleEffects[kind]||0)+1;
  if(this.routeBattleEffects.debt&&this.p[0].hand.length){
   const player=this.p[0];
   const short=tr('借据','Promissory Note');
   this.c.cards={...this.c.cards,[key]:{name:short,short,kind:'routeDebt',deploy:0,
    text:tr('不能部署。己方首回合结束时消失。','Cannot be deployed. Disappears after your first turn.')}};
   const count=Math.min(player.hand.length,this.routeBattleEffects.debt);
   player.deck.unshift(...player.hand.splice(-count,count));
   this.routeBattleEffects.noteIds=Array.from({length:count},()=>{
    const note=this.card(0,key);player.hand.push(note);return note.id;
   });
  }
  startTurn(this);
 };
 const play=p.play;
 p.play=function(owner,id,...args){
  if(this.p[owner]?.hand.some(card=>card.id===id&&card.key===key))return false;
  return play.call(this,owner,id,...args);
 };
 const endTurn=p.endTurn;
 p.endTurn=function(...args){
  const before=this.turn,owner=this.active;
  const out=endTurn.apply(this,args);
  const effects=this.routeBattleEffects;
  if(!effects||this.turn===before)return out;
  if(owner===0&&effects.noteIds){
   for(const id of effects.noteIds){
    const note=this.locate(id)?.u;
    if(note)this.detach(note);
   }
   this.exiled=this.exiled.filter(card=>!effects.noteIds.includes(card.id));
   delete effects.noteIds;
  }
  startTurn(this);
  return out;
 };
}
