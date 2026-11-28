// 行走异度 AI 通关赛 · Claude 参赛脚本 v2（由 work/competition/claude-lab/build-entry.cjs 生成，请改模板后重新生成）
//
// 战斗：搜索。每次轮到己方行动且局面有变化时，列出候选出法（照引擎 AI 走、等待、打出某张牌、某怪物攻击某目标），
//   复制局面、把对方手牌与双方牌组重新洗乱（只用公开信息），用引擎 AI 推演到对方下个回合结束之后，按血量差与
//   场面评分选最优。赛前在 384 场战斗上测试：单场胜率 83.3%（引擎 AI）→ 87.8%。
// 卡牌：价值表来自赛前实测——初始卡组 + 4 张某牌，对第一、二章 192 个敌人各打两局，与初始卡组胜率之差。
// 战役：选路往前看 5 步估算血量；卡包和商店按实测价值；编组留下正价值的牌、移走负价值的牌。
'use strict';

/*__SEARCHBOT__*/

const CARD_DELTA = /*__CARD_DELTA__*/{};
const RELIC_VALUE = /*__RELIC_VALUE__*/{};
const STARTER = { spark: 3, filament: 3, shell: 4, pulse: 3, mend: 3, knot: 3, meshling: 3, weaveanchor: 3, weaveloom: 3, weaveseed: 2 };

// Measured value of one copy (win-rate change per added copy). Unknown cards count as slightly negative,
// because the experiment showed most cards dilute the deck.
// Starter cards: value from the swap experiment (all copies of one starter card replaced by 初生结点/knot):
// per-copy value = knot's per-copy value − gain per swapped copy. Most starter cards are weak, so
// strong new cards replace them instead of only being added on top.
const STARTER_VALUE = { knot: 0.0394, spark: -0.0050, filament: -0.0005, shell: 0.0115, pulse: -0.0195, mend: -0.0095, meshling: -0.0240, weaveanchor: -0.0023, weaveloom: -0.0095, weaveseed: 0.0013 };
function delta(key) {
  if (STARTER_VALUE[key] !== undefined) return STARTER_VALUE[key];
  return CARD_DELTA[key] !== undefined ? CARD_DELTA[key] : -0.002;
}

function limits(settings) { return { min: settings?.deckMin || 30, max: settings?.deckMax || 60 }; }

// Deck value: sum of per-copy values.
function deckValue(deck) {
  let v = 0;
  for (const k of deck) v += delta(k);
  return v;
}

// Best deck from a pool: every positive card, then the best of the rest until the minimum, up to the maximum.
function buildDeck(pool, min, max) {
  const items = pool.map((k, i) => ({ k, i, v: delta(k) }));
  const sorted = [...items].sort((a, b) => b.v - a.v || a.i - b.i);
  const take = new Set();
  for (const x of sorted) { if (take.size >= max) break; if (x.v > 0 || take.size < min) take.add(x.i); }
  const deck = [], collection = [];
  pool.forEach((k, i) => (take.has(i) ? deck : collection).push(k));
  return [deck, collection];
}
// ---------- map: maximise the chance of surviving to the boss ----------
// Measured win rates (engine AI; the search bot adds about 5 points) by node type and starting HP.
function pWin(type, hp, max) {
  const r = hp / (max || 36);
  const base = type === 'elite' ? 0.78 : type === 'boss' ? 0.8 : 0.87;
  const f = r >= 0.83 ? 1 : r >= 0.6 ? 0.89 : r >= 0.42 ? 0.84 : r >= 0.22 ? 0.55 : 0.4;
  return Math.max(0.05, Math.min(0.98, base * f));
}
const LOSS = { battle: 6, elite: 9, boss: 8 };
// Best log-probability of reaching and beating the chapter boss from node id with hp, over the whole map.
function survival(run, id, hp, memo) {
  const key = id + '@' + Math.round(hp / 2);
  if (memo.has(key)) return memo.get(key);
  memo.set(key, -50);
  const n = (run.nodes || []).find(x => x.id === id);
  if (!n) return 0;
  const max = run.maxHp || 36;
  let h = hp, v = 0;
  if (LOSS[n.type]) { v += Math.log(pWin(n.type, h, max)); h = Math.max(1, h - LOSS[n.type]); }
  if (n.type === 'rest') h = Math.min(max, h + 14);
  if (n.type === 'chest') v += 0.02;
  if (n.type === 'shop') v += (run.gold || 0) >= 35 ? 0.015 : 0;
  if (n.type === 'camp') { const [best] = buildDeck([...run.deck, ...run.collection], 30, 60); v += Math.min(0.08, Math.max(0.005, (deckValue(best) - deckValue(run.deck)) * 0.5)); }
  if (n.type === 'battle') v += 0.01; // card packs improve the deck slightly
  let best = -Infinity;
  for (const x of n.next || []) best = Math.max(best, survival(run, x, h, memo));
  const out = v + (n.type === 'boss' || !(n.next || []).length ? 0 : best);
  memo.set(key, out);
  return out;
}
module.exports = {
  meta: { name: 'claude-search', author: 'Claude', version: '2' },

  routeValue(node, run, settings) {
    return survival(run, node.id, run.hp, new Map());
  },

  packValue(cards, pack, run, deckMax) {
    // Whole bundle enters the deck; harmful cards can be moved out at a camp, so count only the gains
    // (measured: clears 16 → 20 of 288 seeds with the engine AI).
    return (pack.cards || []).reduce((s, k) => s + Math.max(0, delta(k)), 0) * 100;
  },

  relicValue(id, run) {
    return RELIC_VALUE[id] !== undefined ? RELIC_VALUE[id] : 0.5;
  },

  editDeck(CARDS, run, settings) {
    const { min, max } = limits(settings);
    return buildDeck([...run.deck, ...run.collection], min, max);
  },

  storyChoice(run, node, options) {
    return options[0];
  },

  routeEventChoice(run, event, options, helpers) {
    if (!options.length) return { fallback: true };
    const worst = list => [...list].sort((a, b) => deckValue([b]) - deckValue([a]))[list.length - 1];
    const byDelta = (a, b) => delta(a) - delta(b);
    const choice = options[0];
    const c = choice.choice || {};
    const out = c.remove || c.copy || c.swap ? [...run.deck].sort(byDelta)[0] : undefined;
    const incoming = c.sell || c.swap ? [...run.collection].filter(k => k !== out).sort((a, b) => delta(b) - delta(a))[0] : undefined;
    const trimmed = c.trim ? [...run.deck].sort(byDelta).slice(0, helpers?.trimCount ? helpers.trimCount(run) : 0) : undefined;
    return { index: choice.index, out, incoming, trimmed };
  },

  battleBot(game, owner, baseBot) {
    return searchBot(game, owner, baseBot);
  }
};
