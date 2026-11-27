// Smoke test for the generated rules modules. Runs the same flow in Node that the Godot bridge runs:
// new campaign → first battle (AI vs AI) → result → claim a pack → chapter-two battle against Star Orbit.
// Prints a JSON summary so the Godot run can be compared with it.
function run(load) {
  const R = load('campaign'), B = load('battle_zh');
  const C = R.Campaign;
  const summary = [];
  const fight = (r, nodeId) => {
    r.frontier = [nodeId];
    C.enter(r, nodeId);
    const spec = C.battleSpec(r, {});
    const g = B.CampaignEnemies.setup(B.Game, { ...spec, rules: { ...spec.rules, aiVsAi: true } }, true);
    g.setSelectedOpening(spec.deckMax || 60, [spec.deck.length, spec.enemyDeck.length]);
    B.WorldwalkerRelics.attach(g, spec.relics);
    g.running = true; g.autoRoundPause = false;
    for (let i = 0; i < 8000 && !g.ended; i++) g.tick(.05);
    const a = g.p[0].hp, b = g.p[1].hp, win = a > 0 && (b <= 0 || a > b);
    C.result(r, win, Math.max(1, a));
    summary.push({ node: nodeId, enemy: spec.enemyDeck.length, result: g.result, now: +g.now.toFixed(2), hp: [a, b], phase: r.phase, packs: (r.packs || []).map(p => p.id) });
    if (r.phase === 'reward') C.claim(r, 0);
  };
  const r = C.create(424242, {});
  fight(r, r.frontier[0]);
  const second = C.create(515151, {});
  if (!R.WorldwalkerChapterTwo.start(C, second, true)) throw Error('chapter two preview failed');
  fight(second, 'c2-orbit-survey');
  summary.push({ cards: Object.keys(R.CARD_DATA).length, english: Object.keys(R.CAMPAIGN_EN).length, deck: r.deck.length, collection: r.collection.length });
  return summary;
}
if (require.main === module) {
  const path = require('node:path');
  console.log(JSON.stringify(run(name => require(path.join(__dirname, '../rules', name + '.js')))));
}
module.exports = { run };
