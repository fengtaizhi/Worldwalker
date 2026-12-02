// Write the 2026-11-29 Orbit (v3) and Arms pack recomposition (cards, combo, risk).
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const ROOT = path.resolve(__dirname, '../../..');
const CARDS = {
  orbit_first_reading: ['orbitapprentice', 'orbitwatch', 'orbitscribe', 'companionstar', 'eccentricring', 'dephase'],
  orbit_conjunction_watch: ['offsetbeacon', 'conjunctionofficer', 'companionstar', 'orbitwatch', 'orbitapprentice', 'ephemeriskeeper'],
  orbit_falling_star: ['fallingstar', 'armillary', 'ephemeriskeeper', 'conjunctionofficer', 'fixedchart', 'orbitwatch'],
  arms_first_fitting: ['bloodkindlevanguard', 'brokencragguard', 'temperedsteelblade', 'unquenchedblade', 'temperedsteelshield', 'bloodtax'],
  arms_shield_delivery: ['brokencragguard', 'siegewalker', 'temperedsteelshield', 'unquenchedblade', 'bloodkindlevanguard', 'challengebanner'],
  arms_blood_debt_repaid: ['bloodkindlevanguard', 'brokencragguard', 'siphonblade', 'temperedsteelshield', 'unquenchedblade', 'bloodtax'],
  arms_banners_at_gate: ['bloodkindlevanguard', 'brokencragguard', 'challengebanner', 'temperedsteelshield', 'siegewalker', 'unquenchedblade'],
  // Design note in the pack: no repeat-draw 战策军徽 here; only 借得的形体 is replaced.
  arms_borrowed_parade: ['armschampion', 'brokencragguard', 'temperedsteelblade', 'temperedsteelshield', 'traveler', 'bloodkindlevanguard'],
  arms_blood_tax: ['bloodtax', 'bloodkindlevanguard', 'brokencragguard', 'challengebanner', 'temperedsteelshield', 'unquenchedblade'],
};
const TEXT = {
  orbit_first_reading: ['测轨学徒和轨钟守望先站场。开局早下，巡轨就落在己方回合，能配合攻击；压到回合末再下，接下来整个敌方回合都在巡轨。轨迹抄手检索偏心环，把守望的下一次巡轨挪到敌怪刚登场的时点；伴星对齐相位。失相拖住敌方攻击，给巡轨留出补刀时间。', '巡轨只打已登场怪物，对手主要靠延迟和部署时，守望容易打空。偏心环同名每回合一次，场上没有轨期牌时只能空放。'],
  orbit_conjunction_watch: ['先让轨钟守望或测轨学徒登场，再用时差信标或伴星对齐它的相位，两张牌同时巡轨就算合轨。合轨星官在场时，每回合第一次合轨抽一张并造成1点伤害；星历编纂官随每次巡轨积累星位。', '合轨星官部署9秒，相位对齐太早会在它登场前浪费掉第一次合轨。伴星被打掉时会让同伴立即巡轨一次，相位随之错开。'],
  orbit_falling_star: ['轨钟守望和其他轨期牌先站场，把巡轨压进敌方回合。天穹仪登场时让己方其他轨期牌立即巡轨一次，星历编纂官把巡轨换成攻击或3秒减时，合轨星官在合轨时补牌。最后用坠星把上一个己方回合以来的巡轨次数一次结算成伤害。锚定星图防止相位被重置。', '坠星没有伤害上限，也不限次数，场上轨期牌少时伤害很低。天穹仪部署18秒，需要整回合排程。'],
  arms_first_fitting: ['未淬的胚刃登场时找一件武装，本身就是五攻宿主；先锋或护卫燃脉后也能达到五攻。钢剑和钢盾分给两名宿主，血税官再给攻击者加两攻。', '两件装备都需要五攻宿主，燃脉要付生命。早期档是赤脉与武装开放后的早期。'],
  arms_shield_delivery: ['破城者凭基础攻击达标，胚刃登场即可检索武装；护卫燃脉也能较早接盾。决斗战旗把对手的攻击引到持盾的宿主身上。', '只发一面护盾且占用一格。慢速宿主在盾完成前可能被拆。'],
  arms_blood_debt_repaid: ['血量下降时让汲生刃随宿主完成攻击回血，或用钢盾降低保场风险。胚刃提供稳定的五攻宿主，血税官在低血时补牌。决定是在15点附近先抽空补血，还是把这一段血量转换成一次武装进攻。', '己方角色生命超过15时汲生刃送墓；血税官与燃脉都要付生命，注意别把自己送进斩杀线。'],
  arms_banners_at_gate: ['破城者或胚刃作为宿主，先准备挡招再立战旗，把对手的下一次攻击引到它身上，钢盾减轻这一击。先锋燃脉可作为第二名宿主。', '战旗仅一张，只限制新的攻击宣告。不要与同关其他整回合禁攻包同时发。'],
  arms_borrowed_parade: ['以旅人温和加速冠军，再让一件武装绑定，衔接冠军从牌组部署其余装备的效果。燃脉先锋在冠军登场前顶住前线。', '冠军部署时间长，早期要先靠先锋和护卫站场。只放两件武装，且不给可反复抽牌的军徽。'],
  arms_blood_tax: ['血税官每回合用三点生命给另一只怪物加两攻；燃脉先锋、断岩护卫和未淬的胚刃负责铺出可攻击的宿主，决斗战旗与钢盾保护投资。', '血税官自己血量不高，反复支付会进入敌方直攻线；生命低于十五时它才补一张，别为了抽牌先把自己打到危险线。'],
};
let n = 0;
for (const name of ['fixed-packs-orbit.json', 'fixed-packs-shadow-arms.json']) {
  const file = path.join(ROOT, name);
  const packs = JSON.parse(fs.readFileSync(file, 'utf8').replace(/^﻿/, ''));
  for (const p of packs) if (CARDS[p.id]) { p.cards = CARDS[p.id]; [p.combo, p.risk] = TEXT[p.id]; n++; }
  fs.writeFileSync(file, JSON.stringify(packs, null, 2) + '\n');
}
if (n !== Object.keys(CARDS).length) throw Error('updated ' + n);
console.log('updated', n, 'packs');
