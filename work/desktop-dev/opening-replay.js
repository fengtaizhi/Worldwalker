function makeOpeningReplay(Game, enemies, replay, english) {
  const game = enemies.setup(Game, {
    id: null,
    seed: replay.seed,
    rules: { turnSeconds: 30, matchSeconds: 300, drawInterval: 10, cards: { breaker: { deploy: 30 } } },
    hp: 100, maxHp: 100, enemyHp: 100,
    deck: replay.deck,
    enemyDeck: Array(30).fill('shell')
  });
  const player = game.p[0];
  game.c.bot = false;
  game.interactiveOrdering = true;
  game.prepareTriggerChoice = () => false;
  game.running = true;
  const demo = {
    game, done: false, error: '', index: 0, total: replay.trace.length,
    label: english ? 'Fixed opening, seed 42' : '固定起手 · 种子 42',
    get damage() { return 100 - game.p[1].hp; },
    get nextTime() { return replay.trace[this.index]?.[0]; }
  };
  let accumulator = 0;
  const settleOrder = () => {
    while (game.orderRequest) {
      const { owner, ids } = game.orderRequest;
      if (!game.confirmEffectOrder(owner, [...ids].reverse())) throw Error('Effect order rejected');
    }
  };
  demo.advance = dt => {
    if (demo.done || !game.running) return;
    accumulator += dt;
    try {
      while (accumulator >= .05 - 1e-9 && game.running) {
        while (demo.nextTime <= game.now + 1e-7) {
          const [, action, key, source, target] = replay.trace[demo.index];
          let ok, shown = key;
          if (action === 'play') {
            ok = player.hand.some(card => card.id === source && card.key === key)
              && game.play(0, source, target == null ? undefined : { owner: 0, id: target });
          } else if (action === 'skill') {
            ok = game.useAbility(0, source, 1, target ?? undefined);
          } else if (action === 'handAbility') {
            ok = game.handAbility(0, source);
          } else {
            const choice = game.choices.find(c => c.code === action && (source == null || c.sourceId === source));
            const option = choice && [...game.choiceOptions(choice)].reverse().find(o => {
              if (typeof key === 'number') return o.value === key;
              if (action === 'offbeat1' || action === 'inscription1') return o.targetId === 74;
              return game.locate(o.targetId ?? o.value)?.u.key === key;
            });
            ok = option && game.choose(0, choice.id, option.value);
            shown = choice?.key;
          }
          if (!ok) throw Error(action + ' @ ' + game.now + 's');
          demo.lastKey = shown;
          demo.label = game.now.toFixed(2) + 's · ' + (game.c.cards[shown]?.short || action);
          demo.index++;
          settleOrder();
        }
        game.tick(.05);
        accumulator -= .05;
        settleOrder();
        if (game.ended || game.turn > 1) {
          if (demo.index !== demo.total || demo.damage !== 58 || game.now !== replay.firstTurnSeconds) {
            throw Error('Expected 58 damage by ' + replay.firstTurnSeconds + 's');
          }
          demo.done = true;
          game.running = false;
        }
      }
    } catch (error) {
      demo.error = error.message;
      demo.done = true;
      game.running = false;
    }
  };
  return demo;
}
