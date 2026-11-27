const assert = require('node:assert/strict');
const { createEnvironment } = require('./training-environment.cjs');
const { initial, names, packValue, editDeck, installLearnedPolicy } = require('./learned-policy.cjs');
const { loadPlayer } = require('./player.cjs');

const file = 'outputs/行走异度-玩家版.html';
const env = createEnvironment(file), model = initial();
assert.equal(new Set(names).size, names.length);
const a = env.episode(42, model, { detailed: true, trace: true });
const b = env.episode(42, model, { detailed: true, trace: true });
assert.deepEqual(a, b, 'identical model and seed must reproduce the complete campaign');
assert.deepEqual(env.episode(42, model).result, a.result, 'telemetry must not alter training outcomes');
assert(['won', 'lost'].includes(a.result.outcome));
assert(a.data.battles.length === a.result.battles);
assert(a.data.cards.length && a.traces.length);
assert(a.data.choices.some(c => c.kind === 'reward'));
for (const battle of a.data.battles) assert.equal(battle.enemyDeckSize, 30);
for (const choice of a.data.choices) {
  if (choice.kind === 'route') assert(choice.offered.some(n => n.id === choice.selected));
  if (choice.kind === 'reward') assert.deepEqual(choice.selected.cards, choice.offered[choice.selected.index].cards);
}
const { Game, rules, CARDS } = loadPlayer(file);
const baseline = new Game({ ...rules, seed: 42, aiVsAi: true, fixedOpening: false });
const beforeEnemy = baseline.p[1].hand.map(u => [u.key, baseline.aiPlan(1, u.key).score]);
const models = installLearnedPolicy(Game);
const changed = initial();
for (const key of names) changed[key] = 3;
models.set(baseline, changed);
assert.deepEqual(baseline.p[1].hand.map(u => [u.key, baseline.aiPlan(1, u.key).score]), beforeEnemy,
  'learned weights must not change the enemy AI');
assert(baseline.p[0].hand.some(u => {
  const withLearning = baseline.aiPlan(0, u.key).score;
  models.set(baseline, initial());
  const withoutLearning = baseline.aiPlan(0, u.key).score;
  models.set(baseline, changed);
  return withLearning !== withoutLearning;
}), 'combat weights must affect player decisions');
const run = env.source.campaign.create(42), settings = env.source.campaign.settings(run);
const draft = initial(); draft['draft.weave'] = 3;
assert.notEqual(packValue(CARDS, ['spark'], run, settings.deckMax, draft), packValue(CARDS, ['spark'], run, settings.deckMax, initial()));
run.collection = ['spark', 'shell', 'mend', 'knot'];
const [deck, reserve] = editDeck(CARDS, run, settings, draft);
assert.deepEqual([...deck, ...reserve].sort(), [...run.deck, ...run.collection].sort());
assert(deck.length >= settings.deckMin && deck.length <= settings.deckMax);
const hidden = baseline.p[1].hand;
baseline.p[1].hand = new Proxy([], { get() { throw Error('Enemy hand leaked'); } });
for (const unit of baseline.p[0].hand) baseline.aiPlan(0, unit.key);
baseline.p[1].hand = hidden;
console.log('PASS deterministic campaign, rewards, inventory, model-driven combat/draft, enemy isolation and hidden hand');
