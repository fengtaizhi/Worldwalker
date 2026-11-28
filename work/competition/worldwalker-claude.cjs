// 行走异度 AI 通关赛 · Claude 参赛脚本
// 接口按 outputs/行走异度-AI通关赛-规则-20261128.md（模板 contestant-template.cjs）。
//
// 策略来自赛前用真实引擎做的模拟实验：
// 1. 初始卡组本身很强。整包收卡会冲淡卡组，拼出来的大卡组打不过初始的 30 张。
//    所以编组永远压回 30 张：保留初始牌，只有明显更好的新牌才换进来。
// 2. 用引擎 AI 打仗，单场胜负很极端，掉血主要看能不能赢。选路时按当前血量避开高风险战斗：
//    血少去回复点；精英战只在接近满血时打；卡组变大了就去织点精简。
// 3. 卡包按平均单卡质量选，不追求数量。
// 战斗沿用游戏自带 AI。
'use strict';

// 初始卡组（所有种子相同）。
const STARTER = { spark: 3, filament: 3, shell: 4, pulse: 3, mend: 3, knot: 3, meshling: 3, weaveanchor: 3, weaveloom: 3, weaveseed: 2 };
const STARTER_BONUS = 0.18;

// 单卡价值：每秒部署换来的身材，效果和魔法给固定加成；太慢的牌回合内难以落地，打折。
function cardValue(cards, key) {
  const d = cards && cards[key];
  if (!d) return 0;
  const deploy = Math.max(1, d.deploy || 5);
  const effect = d.text && d.text.length > 4 ? 2.5 : 0;
  let v = d.kind === 'unit'
    ? ((d.atk || 0) * 1.15 + (d.hp || 0) * 0.85 + effect) / (deploy + 3)
    : (4.2 + effect * 0.6) / (deploy + 3);
  if (deploy > 15) v *= 0.55;
  return v;
}

function limits(settings) {
  return { min: settings?.deckMin || 30, max: settings?.deckMax || 60 };
}

// 从全部库存里挑出最好的 n 张；初始牌加分，同名超过 4 张的边际价值打折。
function bestDeck(cards, pool, n) {
  const seen = {};
  const ranked = pool.map((k, i) => {
    seen[k] = (seen[k] || 0) + 1;
    const starter = seen[k] <= (STARTER[k] || 0) ? STARTER_BONUS : 0;
    const dup = seen[k] > 4 ? 0.85 : 1;
    return { k, i, v: (cardValue(cards, k) + starter) * dup };
  }).sort((a, b) => b.v - a.v || a.i - b.i);
  const take = new Set(ranked.slice(0, n).map(x => x.i));
  const deck = [], collection = [];
  pool.forEach((k, i) => (take.has(i) ? deck : collection).push(k));
  return [deck, collection];
}

module.exports = {
  meta: { name: 'claude-lean-starter', author: 'Claude', version: '1' },

  // 地图：按血量控制风险；卡组变大时优先去织点精简。
  routeValue(node, run, settings) {
    const ratio = run.maxHp ? run.hp / run.maxHp : 1;
    const { min } = limits(settings);
    switch (node.type) {
      case 'boss': return 100;
      case 'rest': return ratio < 0.5 ? 95 : ratio < 0.8 ? 50 : 8;
      case 'camp': return run.deck.length > min + 3 ? 80 : 25;
      case 'chest': return 55;
      case 'shop': return (run.gold || 0) >= 35 ? 35 : 5;
      case 'battle': return ratio >= 0.6 ? 45 : ratio >= 0.4 ? 22 : 4;
      case 'elite': return ratio >= 0.85 ? 40 : 2;
      case 'story': return 30;
      case 'routeEvent': return 28;
      default: return 15;
    }
  },

  // 卡包：平均单卡质量，整包会进卡组，所以不看数量。
  packValue(cards, pack, run, deckMax) {
    const list = pack.cards || [];
    if (!list.length) return 0;
    return list.reduce((s, k) => s + cardValue(cards, k), 0) / list.length * 10;
  },

  // 遗物：没有可靠数据，平均对待；偏好开局多抽牌和调时间的。
  relicValue(id, run) {
    return { leyLantern: 3, twinDial: 2 }[id] || 1;
  },

  // 编组：永远压回下限张数，保留初始牌，只有明显更好的新牌才换进来。
  editDeck(CARDS, run, settings) {
    const { min } = limits(settings);
    return bestDeck(CARDS, [...run.deck, ...run.collection], min);
  },

  // 第二章剧情：没有收益差异的数据，取第一个选项。
  storyChoice(run, node, options) {
    return options[0];
  },

  // 路边事件：取第一个可支付的选项；需要交出或移除牌时交最弱的，换入时拿最强的。
  routeEventChoice(run, event, options, helpers) {
    if (!options.length) return { fallback: true };
    const cards = helpers?.cards || helpers?.CARDS || {};
    const weakFirst = list => [...list].sort((a, b) => cardValue(cards, a) - cardValue(cards, b));
    const choice = options[0];
    const c = choice.choice || {};
    const out = c.remove || c.copy || c.swap ? weakFirst(run.deck)[0] : undefined;
    const incoming = c.sell || c.swap ? [...run.collection].filter(k => k !== out).sort((a, b) => cardValue(cards, b) - cardValue(cards, a))[0] : undefined;
    const trimmed = c.trim ? weakFirst(run.deck).slice(0, helpers?.trimCount ? helpers.trimCount(run) : 0) : undefined;
    return { index: choice.index, out, incoming, trimmed };
  },

  // 战斗：游戏自带 AI。
  battleBot(game, owner, baseBot) {
    return baseBot.call(game, owner);
  }
};
