function installFinalVerdict(Game, cards, english, deckCounts) {
 const p=Game.prototype, tr=(zh,en)=>english?en:zh;
 const name=tr('终刻裁决','Final Verdict');
 cards.finalverdict={name,short:name,faction:'neutral',kind:'spell',spellType:'instant',deploy:5,
  text:tr('①结算后，在本场战斗累计时间达到5分钟时，角色当前生命值较高的一方获胜，相同则平局。若结算时已满5分钟，立即判定。重复结算不重置时间。',
   '① After resolution, when this battle reaches 5 minutes of elapsed battle time, the hero with more current HP wins; equal HP is a draw. If 5 minutes have already elapsed, judge immediately. Repeated resolutions do not reset the deadline.')};
 deckCounts.finalverdict=0;
 p.matchDeadline=function(){return this.finalVerdictActive?300:Infinity;};
 const resolve=p.resolve;
 p.resolve=function(u){
  if(u.key!=='finalverdict'||u.durationTick)return resolve.call(this,u);
  if(this.locate(u.id)?.zone==='coveredSpells'){
   this.detach(u);(this.p[u.owner].resolvingSpells??=[]).push(u);
  }
  u.state='resolving';this.activate(u,'finalverdict1');
 };
 const effect=p.resolveEffect;
 p.resolveEffect=function(e){
  if(e.code!=='finalverdict1')return effect.call(this,e);
  this.finalVerdictActive=true;
  this.log(tr('终刻裁决生效：本场累计5分钟时比较双方角色生命。','Final Verdict: compare hero HP at 5 minutes of battle time.'));
  const u=this.sourceOnField(e.sourceId);if(u)this.sendGrave(u);
  this.finish();
 };
 const plan=p.aiPlan;
 p.aiPlan=function(o,key){
  if(key!=='finalverdict')return plan.call(this,o,key);
  const duration=this.c.cards[key].deploy*this.c.deployScale+this.c.responseWindow;
  const lead=this.p[o].hp-this.p[1-o].hp;
  return {score:this.finalVerdictActive||duration>this.turnEndsAt-this.now||lead<=0?-100:(this.now>=240?14:3)};
 };
}
