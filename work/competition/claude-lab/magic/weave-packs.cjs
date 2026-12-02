// 魔网/中立 pack recomposition (2026-11-29). Writes magic/decks-weave.json (old vs new per pack) and magic/weave-packs-new.json.
// Rule: keep each pack's theme and tier; cut duplicated weak starter cards (断网脉冲, 织线幼灵, 残网重织, 游离火花);
// add strong 魔网 cards and neutral units. Neutral spells stay where they are (they are buffed separately).
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const d = require('./dossier.json');
const byName = Object.fromEntries([...d.spells, ...d.units].map(c => [c.name, c.key]));
const k = names => names.map(n => { if (!byName[n]) throw Error('unknown ' + n); return byName[n]; });
const NEW = {
  'mesh-first-aid': ['空壳载体', '锚定构体', '回流缝合', '并线工', '留页的信差', '初生结点'],
  'mesh-quickstart': ['织线幼灵', '牵丝微灵', '锚定构体', '初生结点', '并线工', '空壳载体'],
  'mesh-pulse': ['游离火花', '断网脉冲', '牵丝微灵', '初生结点', '裂纹日晷', '留页的信差'],
  'mesh-return': ['记忆结种', '锚定构体', '残网重织', '无名碑', '未完成的契约', '拾遗行者'],
  'mesh-shape': ['借得的形体', '空壳载体', '初生结点', '记忆结种', '候场替身', '并线工'],
  'neutral-courier': ['失约信使', '逆流旅人', '牵丝微灵', '紧急撤离', '空壳载体', '留页的信差'],
  'neutral-watchline': ['钉路', '战后追捕', '断章冲击', '持灯者', '空壳载体', '候场替身'],
  'neutral-sinkline': ['共沉线', '共沉线', '踏雪斥候', '空壳载体', '锚定构体', '拾遗行者'],
  'neutral_understudy_relay': ['候场替身', '破阵魔剑士', '满编紧急出库', '留页的信差', '锚定构体', '并线工'],
  'neutral_final_watch': ['终刻裁决', '空壳载体', '回流缝合', '断后卫兵', '立刻放弃阵地', '记忆结种'],
  'neutral_wayfarer_return': ['拾遗行者', '拾遗行者', '续脉医者', '灰盾守誓者', '记忆易货', '空壳载体'],
  'weave_parallel_lines': ['并线工', '牵丝微灵', '锚定构体', '初生结点', '空壳载体', '留页的信差'],
};
const packs = require('../../../fixed-packs-weave-neutral.json');
const decks = { starter: { packs: [] } }, updated = [];
for (const p of packs) {
  const cards = NEW[p.id] ? k(NEW[p.id]) : p.cards;
  updated.push({ id: p.id, cards });
  if (!NEW[p.id] || p.requiresFullDeck) continue;
  decks['旧:' + p.name] = { packs: [p.cards] };
  decks['新:' + p.name] = { packs: [cards] };
}
const early = packs.filter(p => p.tier === '早期' && !p.requiresFullDeck).slice(0, 4);
decks['旧:四个早期包'] = { packs: early.map(p => p.cards) };
decks['新:四个早期包'] = { packs: early.map(p => updated.find(u => u.id === p.id).cards) };
for (const id of Object.keys(NEW)) if (!packs.some(p => p.id === id)) throw Error('no pack ' + id);
fs.writeFileSync(path.join(__dirname, 'decks-weave.json'), JSON.stringify(decks, null, 1));
fs.writeFileSync(path.join(__dirname, 'weave-packs-new.json'), JSON.stringify(updated, null, 1));
console.log(Object.keys(decks).length, 'decks; early packs:', early.map(p => p.name).join(' / '));
