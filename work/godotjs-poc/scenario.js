// Deterministic AI-vs-AI battles shared by the Node reference run and the Godot run.
// Returns a plain summary so the two hosts can be compared byte for byte.
const decks = {
  survey: { orbitwatch: 4, orbitapprentice: 3, offsetbeacon: 2, companionstar: 2, perihelionsentry: 3, longcyclecolossus: 1, conjunctionofficer: 2, orbitscribe: 2, eccentricring: 2, retrogradecomet: 3, dephase: 1, stalledastrolabe: 1, siegewalker: 2, lantern: 2 },
  patrol: { vanguard: 4, relayrider: 3, rearguard: 4, siegewalker: 2, quartermaster: 2, lantern: 2, medic: 1, snowlinecourier: 1, relief: 3, snowdispatch: 2, fracture: 4, balanceinscription: 2 },
  ember: { cinderkeeper: 4, imp: 3, sacrifice: 3, ashvessel: 2, ashharvester: 3, soulkiln: 2, guard: 2, emptyinvitation: 2, namescribe: 2, unansweredseat: 1, reverseseating: 1, lingeringchant: 1, hell: 1, broker: 1, mend: 2 }
};
function battle(api, seed, a, b) {
  const g = new api.Game({ bot: true, aiVsAi: true, seed, deckTypes: ['custom', 'custom'] });
  const lists = [a, b].map(name => Object.entries(decks[name]).flatMap(([k, n]) => Array(n).fill(k)));
  for (const o of [0, 1]) {
    const p = g.p[o];
    p.hand = [];
    p.deck = lists[o].map(k => g.card(o, k));
    for (let i = p.deck.length - 1; i > 0; i--) { const j = Math.floor(g.random() * (i + 1)); [p.deck[i], p.deck[j]] = [p.deck[j], p.deck[i]]; }
    for (let i = 0; i < 6; i++) g.draw(o);
    p.hp = p.maxHp = 30;
  }
  g.running = true;
  g.autoRoundPause = false;
  let steps = 0;
  for (; steps < 8000 && !g.ended; steps++) g.tick(.05);
  return { seed, a, b, result: g.result, now: +g.now.toFixed(2), turn: g.turn, hp: [g.p[0].hp, g.p[1].hp],
    played: g.metrics.played, attacks: g.metrics.attacks, log: g.history.length, last: g.history.at(-1)?.text };
}
function runAll(api) {
  const out = [];
  for (const [a, b] of [['survey', 'patrol'], ['patrol', 'ember'], ['ember', 'survey']])
    for (const seed of [3, 17, 42]) out.push(battle(api, seed, a, b));
  return out;
}
module.exports = { runAll };
