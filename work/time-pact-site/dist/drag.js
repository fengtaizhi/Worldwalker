(function(root){
function intent(game,cards,source,target){
 if(!source||!target||game.response||game.winner!==null)return null;
 if(source.hand){
  if(!game.canPlay(source.id))return null;
  const c=game.players[game.active].hand.find(c=>c.id===source.id);
  if(cards[c.key].target)return target.kind==='card'&&game.validTarget(c.key,target.id)?{kind:'play',id:c.id,target:target.id,slot:null}:null;
  if(target.owner!==game.active)return null;
  if(target.kind==='slot'&&game.players[game.active].board[target.slot]===null)return {kind:'play',id:c.id,target:null,slot:target.slot};
  if(target.kind==='board')return {kind:'play',id:c.id,target:null,slot:null};
  return null;
 }
 if(!game.canAttack(source.id)||target.owner===game.active)return null;
 const blockers=game.players[1-game.active].board.filter(c=>c&&c.ready&&cards[c.key].type==='monster');
 if(target.kind==='card'&&blockers.some(c=>c.id===target.id))return {kind:'attack',id:source.id,target:target.id};
 if(target.kind==='hero'&&target.owner===1-game.active&&!blockers.length)return {kind:'attack',id:source.id,target:null};
 return null;
}
root.TimePactDrag={intent};if(typeof module!=='undefined')module.exports={intent};
})(typeof window!=='undefined'?window:globalThis);
