from pathlib import Path
p=Path('work/time-pact-turnbased')
f=p/'dist/engine.js';s=f.read_text(encoding='utf-8').replace("attackTargets(o){const units=", "attackTargets(o){if(this.turn===1)return [];const units=").replace("if(o!==this.active||!this.running||this.ended||u?.state", "if(this.turn===1||o!==this.active||!this.running||this.ended||u?.state");f.write_text(s,encoding='utf-8')
f=p/'dist/app.js';s=f.read_text(encoding='utf-8').replace("+'行动 · 剩余 '","+'行动'+(game.turn===1?' · 首回合禁止攻击':'')+' · 剩余 '")
s=s.replace("if(side!==game.active||u.state!=='ready'", "if(game.turn===1||side!==game.active||u.state!=='ready'")
s=s.replace("notice('在效果操作台查看并发动这张牌的效果。');", "notice(game.turn===1&&u.kind==='unit'?'整局第一回合怪物不能攻击，仍可在效果台发动合法效果。':'在效果操作台查看并发动这张牌的效果。');")
s=s.replace("e?'攻击预告 '+seconds(e.at-game.now):u.charges?", "e?'攻击预告 '+seconds(e.at-game.now):game.turn===1?'首回合禁止攻击':u.charges?")
f.write_text(s,encoding='utf-8')
f=p/'dist/index.html';s=f.read_text(encoding='utf-8').replace('<strong>攻击阻挡：</strong>', '<strong>首回合保护：</strong>整局第1回合所有怪物不能攻击，第2回合起恢复正常。卡牌效果伤害不受影响。</p><p><strong>攻击阻挡：</strong>');f.write_text(s,encoding='utf-8')
f=p/'README.md';s=f.read_text(encoding='utf-8')+'\n## 首回合攻击限制\n\n整局第1回合，所有怪物禁止宣告攻击（无论目标是角色还是怪物），AI与手动操作均受限；不消耗攻击次数。第2回合起正常攻击，不是每位玩家自己的第一回合都禁止。部署和合法效果照常进行，卡牌效果伤害不受此限制。此改动仅适用于交替回合版。\n';f.write_text(s,encoding='utf-8')
f=p/'test.cjs';s=f.read_text(encoding='utf-8')
s=s.replace("test('attack cooldown freezes in opposing turn',()=>{const g=make();", "test('attack cooldown freezes in opposing turn',()=>{const g=make();g.turn=3;")
s=s.replace("test('cannot manually end during attack or effect response',()=>{const g=make();", "test('cannot manually end during attack or effect response',()=>{const g=make();g.turn=3;")
s=s.replace("const g=make({turnSeconds:8});const u=", "const g=make({turnSeconds:8});g.turn=3;const u=")
s=s.replace("console.log(n+' turn-based tests passed');",'''test('opening turn blocks attacks for either starting player without consuming charges',()=>{for(const owner of [0,1]){const g=make({startingPlayer:owner});const u=play(g,owner,'sacrifice');g.tick(6);assert.equal(g.attackTargets(owner).length,0);assert(!g.attack(owner,u.id,g.ref(1-owner)));const t=g.card(1-owner,'imp');Object.assign(t,{state:'ready',atk:1,hp:1,charges:0});g.p[1-owner].board[0]=t;assert(!g.attack(owner,u.id,g.ref(1-owner,t)));assert.equal(u.charges,1);assert.equal(g.events.length,0)}});
test('second global turn allows the second player to attack',()=>{const g=make();assert(g.requestEndTurn(0));const u=play(g,1,'sacrifice');g.tick(6);assert.equal(g.turn,2);assert(g.attack(1,u.id,g.ref(0)));g.tick(1.5);assert.equal(g.p[0].hp,29)});
test('opening turn effects can still deal damage',()=>{const g=make();const h=play(g,0,'hell');g.sendGrave(deck(g,0,'sacrifice'));g.sendGrave(h);g.tick(.25);assert.equal(g.turn,1);assert.equal(g.p[1].hp,27)});
test('dual AI respects opening attack prohibition',()=>{for(const startingPlayer of [0,1]){const g=make({aiVsAi:true,bot:true,startingPlayer});g.tick(10);assert.equal(g.turn,1);assert.deepEqual(g.metrics.attacks,[0,0])}});
console.log(n+' turn-based tests passed');''')
f.write_text(s,encoding='utf-8')
