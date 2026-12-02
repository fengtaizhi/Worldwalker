// 2026-11-28 full-buff balance pass (Claude Code).
// Applies the measured stat buffs from full-buff-20261128.json on top of every earlier card module.
// Only generic fields are changed here: atk, hp, deploy and duration. Effect amounts that live in card code
// are changed in the card's own module and listed in the work log.
// The starter deck cards are never in the table.
function installFullBuff(CARDS, en, table) {
  const durationText = (text, from, to) => {
    if (!text || from === to) return text;
    return en
      ? text.replace(new RegExp('(Persistent spell, (?:lasts )?)' + from + 's', 'g'), '$1' + to + 's')
      : text.replace(new RegExp('持续' + from + '秒', 'g'), '持续' + to + '秒');
  };
  for (const [key, change] of Object.entries(table)) {
    const d = CARDS[key];
    if (!d) throw Error('full buff: unknown card ' + key);
    for (const field of ['atk', 'hp', 'deploy', 'duration']) {
      if (change[field] === undefined) continue;
      if (typeof d[field] !== 'number') throw Error('full buff: ' + key + ' has no ' + field);
      if (field === 'duration') d.text = durationText(d.text, d.duration, change.duration);
      d[field] = change[field];
    }
  }
}
// No module.exports here: this file is inlined into the engine script, whose module.exports carries CARDS.
