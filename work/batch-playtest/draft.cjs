const themes = {
  ember: {
    faction: 'ember',
    enablers: ['imp', 'cinderkeeper', 'sacrifice', 'rebirth', 'ashvessel'],
    payoffs: ['hell', 'furnace', 'ashharvester', 'soulkiln', 'reignite', 'recall']
  },
  snowline: {
    faction: 'snowline',
    enablers: ['relief', 'snowdispatch', 'relayrider', 'breaker'],
    payoffs: ['command', 'quartermaster', 'rearguard', 'medic', 'vanguard', 'veteran']
  },
  shadow: {
    faction: 'shadow',
    enablers: ['delaynote', 'ceasefire', 'seal'],
    payoffs: ['recorder', 'archive', 'borrowed']
  }
};
const emberCards = new Set(['imp', 'sacrifice', 'rebirth', 'guard', 'demon', 'hell', 'furnace',
  'amulet', 'ritual', 'recall', 'reignite', 'ember', 'echo', 'cinderkeeper', 'ashvessel', 'soulkiln', 'ashharvester']);
const flexible = { pulse: 3, fracture: 4, mend: 2, shell: 1, guard: 2, lantern: 1, knot: 1,
  edgeinscription: 2, balanceinscription: 2, vigorinscription: 1, hasteinscription: 1 };
const groupNames = ['weave', 'ember', 'snowline', 'shadow', 'neutral'];

function cardFaction(cards, key) {
  const faction = cards[key].faction;
  if (emberCards.has(key)) return 'ember';
  if (faction === 'garrison') return 'snowline';
  if (faction === 'spellchronicle' || faction === 'chronicle') return 'shadow';
  return faction === 'weave' ? 'weave' : 'neutral';
}

function composition(cards, deck) {
  const result = Object.fromEntries(groupNames.map(name => [name, 0]));
  for (const key of deck) result[cardFaction(cards, key)]++;
  return result;
}

function observedTheme(source, target, type) {
  if (!['triggers', 'buff', 'deployment_haste', 'searched', 'recovered', 'sentToGrave', 'exiled', 'returned'].includes(type)) return null;
  for (const [name, { enablers, payoffs }] of Object.entries(themes)) {
    if (enablers.includes(source) && payoffs.includes(target) || payoffs.includes(source) && enablers.includes(target)) return name;
  }
  return null;
}

function createDraft(cards, policy) {
  const focus = themes[policy]?.faction;
  const mixed = policy === 'mixed';
  const values = Object.fromEntries(Object.entries(cards).map(([key, card]) => [key, {
    faction: cardFaction(cards, key),
    unit: card.kind === 'unit',
    fast: card.kind === 'unit' && card.deploy <= 7,
    quality: card.kind === 'unit'
      ? 3.5 + card.atk * .62 + card.hp * .48 - card.deploy * .21
      : 5 - card.deploy * .24 + (flexible[key] || 0)
  }]));

  function deckValue(deck) {
    const counts = {};
    const factions = { weave: 0, ember: 0, snowline: 0, shadow: 0, neutral: 0 };
    let quality = 0, units = 0, fast = 0;
    for (const key of deck) {
      const card = values[key];
      const copies = counts[key] = (counts[key] || 0) + 1;
      quality += card.quality - Math.min(6, Math.max(0, copies - 2) * 1.2);
      factions[card.faction]++;
      units += Number(card.unit);
      fast += Number(card.fast);
    }
    for (const [name, theme] of Object.entries(themes)) {
      const have = ids => ids.reduce((sum, key) => sum + Math.min(2, counts[key] || 0), 0);
      const sources = have(theme.enablers), payoffs = have(theme.payoffs);
      quality += Math.min(6, sources, payoffs) * (focus === name ? 5 : 3.5);
    }
    if (focus) quality += 6 * Math.min(12, factions[focus]) + 2 * Math.max(0, Math.min(18, factions[focus]) - 12);
    if (mixed) {
      for (const faction of ['ember', 'snowline', 'shadow']) quality += 3 * Math.min(5, factions[faction]);
      quality += 2 * Math.min(6, factions.neutral);
    }
    return quality + Math.min(units, Math.ceil(deck.length * .5)) * 2
      + Math.min(fast, Math.ceil(deck.length * .28)) * 2;
  }

  function score(pack, deck, cap) {
    const available = Math.max(0, cap - deck.length);
    const next = [...deck, ...pack.slice(0, available)];
    const withOverflow = [...next, ...pack.slice(available)];
    return deckValue(next) - deckValue(deck) + (deckValue(withOverflow) - deckValue(next)) * .2;
  }

  function trim(deck, collection, min, max) {
    const picked = [...deck, ...collection];
    const reserve = [];
    const target = Math.min(picked.length, max, Math.max(min, 33));
    while (picked.length > target) {
      let best = -Infinity, index = -1;
      for (const key of new Set(picked)) {
        const i = picked.lastIndexOf(key);
        const value = deckValue(picked.toSpliced(i, 1));
        if (value > best) {
          best = value;
          index = i;
        }
      }
      reserve.push(picked.splice(index, 1)[0]);
    }
    return [picked, reserve];
  }

  return { score, trim };
}

module.exports = { createDraft, composition, observedTheme, themes, cardFaction };
