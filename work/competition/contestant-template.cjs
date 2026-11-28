// 行走异度 AI 通关赛 · 参赛脚本模板
// 复制本文件后改成自己的策略；只能改策略，不要改项目源码。
// 详细规则见 outputs/行走异度-AI通关赛-规则-20261128.md。

module.exports = {
  meta: { name: 'replace-me', author: 'Claude | GPT', version: '1' },

  // 地图节点评分：返回越高越优先
  routeValue(node, run, settings) {
    if (node.type === 'boss') return 100;
    if (node.type === 'elite') return 60;
    if (node.type === 'battle') return 40;
    if (node.type === 'camp') return 30;
    if (node.type === 'shop') return 20;
    if (node.type === 'chest') return 15;
    if (node.type === 'rest') return 10;
    return 5;
  },

  // 战后/宝箱卡包评分：pack.cards 是六张卡 ID
  packValue(cards, pack, run, deckMax) {
    let score = 0;
    for (const key of pack.cards) {
      const d = cards[key];
      if (!d) continue;
      score += d.kind === 'unit' ? (d.atk || 0) + (d.hp || 0) * .8 - (d.deploy || 0) * .2 : 3;
    }
    // 牌组越接近上限，越看重单卡质量而不是补数量
    return score + (run.deck.length / deckMax) * 2;
  },

  // 遗物评分：可以按自己的流派改
  relicValue(id, run) {
    return 1;
  },

  // 编组点：返回 [deck, collection]，必须合法（30–60 张）
  editDeck(CARDS, run, settings) {
    return [run.deck, run.collection];
  },

  // 第二章剧情选项
  storyChoice(run, node, options) {
    return options[0];
  },

  // 路边事件：返回 { index, out, incoming, trimmed } 或 { fallback: true }
  routeEventChoice(run, event, options, helpers) {
    if (!options.length) return { fallback: true };
    const choice = options[0];
    const out = choice.choice.remove || choice.choice.copy || choice.choice.swap ? run.deck[0] : undefined;
    const incoming = choice.choice.sell || choice.choice.swap
      ? run.collection.find(key => key !== out) : undefined;
    const trimmed = choice.choice.trim
      ? run.deck.slice(0, helpers.trimCount ? helpers.trimCount(run) : 0) : undefined;
    return { index: choice.index, out, incoming, trimmed };
  },

  // 战斗：owner 0/1；baseBot 是游戏自带 AI
  // 想接管战斗就自己调用 game.play / game.attack / game.useAbility / game.choose / game.skip。
  battleBot(game, owner, baseBot) {
    return baseBot.call(game, owner);
  }
};
