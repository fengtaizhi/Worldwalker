const assert=require('node:assert/strict');
const {OpeningDemo}=require('./time-pact-turnbased/dist/engine.js');
for(const dt of [.016,.05,.137,1]){
 const d=new OpeningDemo();d.advance(.5);const now=d.game.now;
 d.game.running=false;d.advance(20);assert.equal(d.game.now,now);d.game.running=true;
 let budget=10000;while(!d.done&&budget--)d.advance(dt);
 assert.equal(d.error,'');assert.equal(d.damage,53);assert.equal(d.game.now,50.2);
 assert.equal(d.index,d.total);assert.equal(d.game.turn,1);assert.equal(d.game.graveCount[0],13);
 assert.equal(d.game.p[1].hp,-23);assert.equal(d.game.interactiveTriggers,false);
 console.log('PASS actual engine replay, pause and frame interval',dt,'53 damage / 50.2s /',d.total,'legal actions');
}
