function playerCardLead(key, card) {
  const en = document.documentElement.lang === 'en';
  const opening = {
    imp: ['入场获得余烬刻印', 'Gain a Quickening Inscription'],
    spark: ['登场对敌方角色造成1伤害', 'Deal 1 hero damage on arrival'],
    filament: ['缩短另一张牌的部署', 'Shorten another deployment'],
    shell: ['登场回复2生命', 'Heal 2 HP on arrival'],
    pulse: ['伤害敌方怪物或角色', 'Damage an enemy monster or hero'],
    mend: ['回复3生命并抽牌', 'Heal 3 HP and draw'],
    knot: ['登场抽一张牌', 'Draw on arrival']
  };
  if (opening[key]) return esc(opening[key][en ? 1 : 0]);
  const label = effectNames[key + '1'] || effectNames[key];
  if (label) {
    const short = label.replace(/^①\s*/, '');
    if (short !== card.short && short !== card.name) return esc(short);
  }
  const firstEffect = card.text.match(/(?:^|[。.!?；;]\s*)①(?![②③])([\s\S]*)/);
  const first = (firstEffect?.[1] || card.text).split(/[。；②③]|\.(?:\s|$)/)[0].trim();
  return esc(first);
}

function playerFullEffect(card, unit) {
  const available = new Set();
  if (unit?.owner === side && !game.ended && !game.c.aiVsAi && !demo) {
    if ((game.running || planning) && game.p[side].board.includes(unit)) {
      for (const number of [1, 2, 3]) {
        if (game.canAbility(unit, number)) available.add(number);
      }
    }
    for (const choice of game.choices) {
      if (choice.sourceId !== unit.id || choice.turn !== game.turn || choice.until < game.now) continue;
      if (!game.choiceOptions(choice).length) continue;
      const number = Number(choice.code.match(/[123]$/)?.[0] || 1);
      available.add(number);
    }
    if ((game.running || planning) && game.p[side].hand.includes(unit)) {
      if (unit.key === 'bulwark' && game.active !== side && game.canUse(unit, 1, 'name')) available.add(1);
      if (['ember', 'echo'].includes(unit.key) && game.active === side && game.canUse(unit, 2, 'name')) available.add(2);
    }
  }

  const en = document.documentElement.lang === 'en';
  const parts = card.text.split(/(?<=[。.!?；;])\s*(?=[①②③](?![①②③]))|\n(?=[①②③])/);
  return '<div class="fullEffect player-effect-list">' + parts.map(part => {
    const number = '①②③'.indexOf(part[0]) + 1;
    const active = available.has(number);
    const badge = active ? '<small class="player-effect-ready">' + (en ? 'Available' : '当前可用') + '</small>' : '';
    return '<div class="player-effect-line' + (active ? ' is-ready' : '') + '">' + badge + esc(part) + '</div>';
  }).join('') + '</div>';
}
