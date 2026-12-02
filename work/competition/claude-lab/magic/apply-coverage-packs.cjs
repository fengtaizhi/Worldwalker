// 2026-11-29: make every card obtainable again. Today's pack changes left 10 cards in no fixed pack (rewards only draw
// from fixed packs); 4 more were never in one. Three new packs carry the removed Tide / Orbit cards with strong units,
// and the four never-offered cards each replace a card in a fitting existing pack.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const W = path.resolve(__dirname, '../../..');
const read = f => JSON.parse(fs.readFileSync(f, 'utf8').replace(/^﻿/, ''));
const write = (f, j) => fs.writeFileSync(f, JSON.stringify(j, null, 2) + '\n');
const NEW = {
  tide: [
    { id: 'tide_phase_rewrite', name: '改写潮位', en: 'Rewriting the Tide', theme: '潮位', tier: '中期',
      cards: ['tidetable', 'doubletide', 'tidegate', 'flowrule', 'tidecolossus', 'tidescribe'],
      combo: '潮汐表把涨潮阈值改到剩余超过10秒，双潮把一张部署中的潮位牌翻成另一种潮位，潮门在结算时定下涨潮减攻或落潮护盾。抄潮录事从牌组拿这些魔法，涨落巨像在后段落潮登场打2点。涨潮尺给手中的潮位怪物减时。',
      risk: '这几张牌本身收益小，价值在于把关键的潮位牌放进想要的那一半回合；场上没有部署中的潮位牌时双潮无事可做。' },
    { id: 'tide_marks_on_the_shore', name: '岸边的潮标', en: 'Marks on the Shore', theme: '潮位', tier: '中期',
      cards: ['tidemark', 'dualtidemark', 'tidecutline', 'sunkentider', 'ebbreaper', 'ebbguard'],
      combo: '潮位标记和双相潮标给已登场的怪物加攻或缩短预告，潮线切断延后敌方已登场怪物的下一次攻击。三张都是便宜的潮位结算，落潮收割者在场时每次落潮结算都烧1点；沉潮者和退潮守卫负责站场。',
      risk: '标记类效果只管下一次攻击，场上没有怪物时会空过；潮线切断在敌方没有怪物时只给下一张潮位牌减2秒。' },
  ],
  orbit: [
    { id: 'orbit_off_phase', name: '失衡的轨道', en: 'Orbits Out of Phase', theme: '星轨', tier: '中期',
      cards: ['aphelion', 'stalledastrolabe', 'orbitaltide', 'orbitwatch', 'perihelionsentry', 'longcyclecolossus'],
      combo: '远日点把一次巡轨推迟4秒并结算两次，停摆星盘让一只敌怪的攻击间隔加2秒，轨道潮汐在己方轨期牌于敌方回合巡轨时缩短敌方回合。轨钟守望和长周期巨像的巡轨把这些时间差换成伤害，近日点哨兵在敌方回合接下打向角色的攻击。',
      risk: '长周期巨像部署14秒，前期靠守望和哨兵站场；轨道潮汐每个敌方回合最多生效3次。' },
  ],
};
const REPLACE = [
  { file: 'shadow-arms', id: 'arms_unquenched_blade', out: 'temperedsteelblade', in: 'tacticalinsignia',
    combo: '未淬的胚刃四秒登场即可检索一张武装；燃脉先锋和断岩护卫用生命把攻击推到五，负钟破城者本身就能直接装备。战策军徽绑在会反复攻击的宿主上，每次攻击后抽两张。' },
  { file: 'shadow-arms', id: 'shadow_deadline_verdict', out: 'meshling', in: 'reprieve',
    combo: '巡痕使检索迟滞裁定，等待对方投入来不及完成的部署；敌方没有目标时两张裁定都改为伏期。暂缓裁决让己方树影怪物以3秒重新部署，同时打断一只敌方怪物的攻击。裁定官负责最后一次有限干预，撤离用于自保。' },
  { file: 'weave-neutral', id: 'neutral_splitbeat_breach', out: 'warhunt', in: 'gale',
    combo: '让极光冲击先开始部署，再让断拍结算，把极光的剩余部署设为3秒。根据敌方登场和进攻的时点安排极光与钉路；狂风对所有已登场敌怪造成3点伤害，和极光一起清掉成群的小怪。空壳载体和持灯者也能单独站场。',
    risk: '断拍是设为3秒，目标只剩不到3秒时会拖慢。极光对每只敌方已登场怪物造成4点伤害，过早结算会漏掉还在部署的怪物；狂风只打已登场的敌怪。' },
  { file: 'snowline', id: 'snow_keep_watch', out: 'mend', in: 'winter',
    combo: '看对局进展决定让持盾卫士登场，还是留在手里阻止敌方后续攻击宣言。寒冬让双方共享攻击计数、每次攻击的预告越来越长，适合在守线时拖住对手的进攻节奏。回到己方行动后用换防号角轮换断后卫兵，雪线整备官补盾，随军医师稳住生命。' },
];
const titlesFile = path.join(W, 'desktop-dev/fixed-pack-titles-en.json');
const titles = read(titlesFile);
for (const [group, packs] of Object.entries(NEW)) {
  const file = path.join(W, `fixed-packs-${group}.json`), list = read(file);
  for (const p of packs) {
    if (list.some(x => x.id === p.id)) throw Error('exists ' + p.id);
    const { en, ...recipe } = p; list.push(recipe); titles[group].push(en);
  }
  write(file, list);
}
write(titlesFile, titles);
for (const r of REPLACE) {
  const file = path.join(W, `fixed-packs-${r.file}.json`), list = read(file), p = list.find(x => x.id === r.id);
  const i = p.cards.indexOf(r.out); if (i < 0) throw Error(r.id + ' has no ' + r.out);
  p.cards[i] = r.in; p.combo = r.combo; if (r.risk) p.risk = r.risk;
  write(file, list);
  console.log(r.id, r.out, '->', r.in);
}
console.log('new packs:', Object.values(NEW).flat().map(p => p.name).join('、'));
