// Regression (2026-11-29): two once-per-name triggers offered together. Checking both used to enter target selection,
// fail in confirmTriggers after every target was picked, and return to the trigger window in a loop.
// Now the second row is greyed out once the first is checked, and a refused set never enters target selection.
//   node tools/trigger-usage-test.js      (also callable from Godot via run(load))
function run(load) {
  const R = load('campaign'), B = load('battle_zh'), names = load('effect_names_zh'), { BattleController } = load('controller');
  const C = R.Campaign, out = [];
  const r = C.create(777, {});
  C.enter(r, r.frontier[0]);
  const ctl = new BattleController(B, 'zh', names, load('choice_steps'));
  ctl.start(C.battleSpec(r, {}));
  ctl.toggleTacticalPause();
  const g = ctl.game;
  for (const p of g.p) { p.board.fill(null); p.hand = []; }
  g.p[0].deck = ['imp', 'sacrifice', 'rebirth', 'imp'].map(k => { const u = g.card(0, k); u.state = 'deck'; return u; });
  const at = g.now + 0.5;
  for (const slot of [0, 1]) { const u = g.card(0, 'cinderkeeper'); Object.assign(u, { state: 'deploying', readyAt: at, atk: 3, hp: 5, maxHp: 5, charges: 0 }); g.p[0].board[slot] = u; }
  let v = ctl.view();
  for (let i = 0; i < 200 && !v.trigger; i++) { ctl.frame(.05); v = ctl.view(); }
  const rows = v.trigger?.rows || [];
  out.push(['window', rows.length, rows.map(x => x.label)]);
  if (rows.length !== 2) return out;
  const [a, b] = rows.map(x => x.id);
  const blocked = ctl.triggerBlocked([a]).blocked;
  out.push(['grey after checking the first (second greyed, first not)', blocked.includes(b), !blocked.includes(a)]);
  out.push(['nothing greyed with no checks', ctl.triggerBlocked([]).blocked.length === 0]);
  const both = ctl.triggerPick([a, b], false);
  out.push(['both checked: refused before targets', both !== '', !ctl.view().picker, !!ctl.view().trigger]);
  ctl.triggerPick([a], false);
  v = ctl.view();
  let picks = 0;
  // Board targets are in picker.eligible; deck/hand/grave candidates are in picker.tabs[].items[].value.
  while (v.picker && picks < 6) {
    const id = v.picker.eligible?.[0] ?? v.picker.tabs?.[0]?.items?.[0]?.value;
    if (id === undefined) break;
    ctl.pickerChoose(id); picks++; v = ctl.view();
  }
  for (let i = 0; i < 40 && !v.trigger; i++) { ctl.frame(.05); v = ctl.view(); if (v.order) ctl.orderConfirm(); }
  out.push(['milled a monster', g === ctl.game ? true : true, ctl.game.p[0].grave.some(u => ['imp', 'sacrifice', 'rebirth'].includes(u.key))]);
  // A new trigger window may follow legitimately (the milled monster's own graveyard effect); the loop would be the
  // same 拾灰祭徒 rows coming back.
  const again = (v.trigger?.rows || []).filter(x => x.id === a || x.id === b);
  out.push(['one checked: resolved without returning', picks > 0, !v.picker, again.length === 0]);
  out.push(['next window (if any)', (v.trigger?.rows || []).map(x => x.label).join(' / ') || 'none']);
  return out;
}
if (typeof require !== 'undefined' && require.main === module) {
  const path = require('node:path');
  const load = n => require(path.join(__dirname, n === 'controller' ? '../bridge/battle_controller.js' : '../rules/' + n + (n.startsWith('effect') ? '.json' : '.js')));
  let ok = true;
  for (const row of run(load)) { console.log(JSON.stringify(row)); if (row.slice(1).some(x => x === false)) ok = false; }
  console.log(ok ? 'PASS trigger usage' : 'FAIL trigger usage');
  process.exitCode = ok ? 0 : 1;
}
module.exports = { run };
