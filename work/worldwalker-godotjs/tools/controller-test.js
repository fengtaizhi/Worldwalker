// Scripted check of bridge/battle_controller.js against the real rules. Runs in Node and in Godot.
function run(load) {
  const R = load('campaign'), B = load('battle_zh'), names = load('effect_names_zh'), { BattleController } = load('controller');
  const C = R.Campaign, out = [];
  const r = C.create(777, {});
  C.enter(r, r.frontier[0]);
  const ctl = new BattleController(B, 'zh', names);
  ctl.start(C.battleSpec(r, {}));
  let v = ctl.view();
  out.push(['opening', v.planning, v.state, v.pause, v.notice, v.hand.length]);
  // Plan two cards into empty slots, as a player would by tapping hand card then slot.
  for (const slot of [0, 1]) {
    const card = ctl.view().hand.find(h => h.kind === 'unit') || ctl.view().hand[0];
    ctl.tap({ hand: card.id });
    ctl.tap({ owner: 0, slot });
  }
  v = ctl.view();
  out.push(['planned', v.plan.list, v.boards[0].slice(0, 2).map(b => b.status)]);
  ctl.toggleTacticalPause();
  v = ctl.view();
  out.push(['resumed', v.planning, v.notice]);
  // Run the battle: confirm any order/trigger windows, resume every auto pause, end turns when allowed.
  let windows = 0, pauses = 0;
  for (let i = 0; i < 20000 && !ctl.game.ended; i++) {
    ctl.frame(.05);
    v = ctl.view();
    if (v.order) { windows++; ctl.orderConfirm(); }
    if (v.trigger) { windows++; ctl.triggerConfirm(v.trigger.rows.filter(x => x.required).map(x => ({ id: x.id, value: x.options[0]?.value }))); }
    if (v.planning) {
      pauses++;
      // Deploy what fits, attack with everything that can, then resume.
      for (const h of v.hand) { const slot = v.boards[0].findIndex(b => b.empty); if (slot < 0) break; ctl.tap({ hand: h.id }); ctl.tap({ owner: 0, slot }); }
      ctl.toggleTacticalPause();
    }
    if (ctl.game.active === 0 && ctl.game.running) {
      for (const u of ctl.game.p[0].board.filter(u => u && u.kind === 'unit' && u.state === 'ready' && u.charges > 0)) {
        ctl.tap({ owner: 0, unit: u.id });
        const foe = ctl.game.p[1].board.find(x => ctl.game.isDeployedMonster(x));
        ctl.tap(foe ? { owner: 1, unit: foe.id } : { owner: 1, hero: true });
      }
      if (ctl.game.turnEndsAt - ctl.game.now < 20 && !v.endTurnDisabled) ctl.endTurn();
    }
  }
  v = ctl.view();
  out.push(['end', v.ended, v.result, v.hp, 'windows', windows, 'pauses', pauses, 'turn', ctl.game.turn]);
  return out;
}
if (typeof require !== 'undefined' && require.main === module) {
  const path = require('node:path');
  const load = n => require(path.join(__dirname, n === 'controller' ? '../bridge/battle_controller.js' : '../rules/' + n + (n.startsWith('effect') ? '.json' : '.js')));
  for (const row of run(load)) console.log(JSON.stringify(row));
}
module.exports = { run };
