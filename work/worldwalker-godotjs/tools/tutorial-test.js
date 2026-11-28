// Plays the interactive tutorial from the first step to "进入战役", then switches language mid-run.
// Runs in Node and in Godot (Rules.tutorial_test). load(name) returns a module.
function run(load) {
  const { BattleController } = load('controller'), T = load('tutorial'), steps = load('choice_steps');
  const ctl = new BattleController(load('battle_zh'), 'zh', load('effect_names_zh'), steps);
  ctl.startTutorial(T.zh);
  const out = [], seen = [];
  const hand = key => ctl.game.p[0].hand.find(u => u.key === key);
  const unit = (o, key) => ctl.game.p[o].board.find(u => u?.key === key);
  const free = () => ctl.game.p[0].board.findIndex(u => !u);
  const tick = (limit = 40) => { for (let i = 0; i < limit * 20 && [5, 9, 12, 14].includes(ctl.tutorial?.step); i++) ctl.frame(0.05); };
  const play = key => { ctl.tap({ hand: hand(key).id }); ctl.tap({ owner: 0, slot: free() }); };
  for (let guard = 0; ctl.tutorial && guard < 40; guard++) {
    const v = ctl.view(), s = v.tutorial.step;
    seen.push(s);
    if (s === 0 || s === 2 || s === 4 || s === 6 || s === 8 || s === 10 || s === 15) ctl.tutorialNext();
    else if (s === 1) play('sacrifice');
    else if (s === 3) play('rebirth');
    else if (s === 7) play('demon');
    else if (s === 5 || s === 9 || s === 12 || s === 14) tick();
    else if (s === 11) { ctl.tap({ owner: 0, unit: unit(0, 'sacrifice').id }); ctl.tap({ owner: 1, unit: ctl.tutorial.defender }); }
    else if (s === 13) { ctl.tap({ owner: 0, unit: unit(0, 'rebirth').id }); ctl.tap({ owner: 1, hero: true }); }
    if (s === 9) out.push(['banished', ctl.game.exiled.length, ctl.game.p[0].board.filter(Boolean).length]);
  }
  out.push(['steps', seen.join(','), 'done', ctl.tutorialDone, 'enemyHp', ctl.game.p[1].hp]);
  // A guided misplay is refused with the page's message.
  ctl.startTutorial(T.zh);
  ctl.tutorialNext();
  ctl.tap({ hand: hand('demon').id }); ctl.tap({ owner: 0, slot: 0 });
  const refused = ctl.view();
  out.push(['refused', refused.tutorial.step, refused.notice]);
  // Switching language keeps the tutorial step and planned actions.
  ctl.setLanguage(load('battle_en'), 'en', load('effect_names_en'), T.en);
  const en = ctl.view();
  out.push(['english', en.tutorial.step, en.tutorial.title, en.tutorial.body, en.hand.map(h => h.name).join('/'), en.heroes[0].label]);
  return out;
}
if (typeof require !== 'undefined' && require.main === module) {
  const path = require('node:path');
  const load = n => n === 'controller' ? require('../bridge/battle_controller.js') : n.endsWith('.json') || n.startsWith('effect_names') || n === 'tutorial' ?
    require(path.join(__dirname, '../rules/' + n + '.json')) : require(path.join(__dirname, '../rules/' + n + '.js'));
  for (const row of run(load)) console.log(JSON.stringify(row));
}
module.exports = { run };
