// Orbit and Arms fixed-pack recomposition (2026-11-29). Player-only lever.
// Orbit: units are strong in an Orbit deck, spells are not -> keep each pack's theme spell, replace the others with units.
// Arms: the equipment spells work once an ATK>=5 host is present, but the packs lacked hosts and carried neutral filler
// -> about 2 hosts + 2 equipment + 2 warband units per pack; 战策军徽 joins 借甲出阵.
//   node magic/orbit-arms-packs.cjs   -> magic/decks-orbit-arms.json, magic/orbit-arms-packs-new.json
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const NEW = {
  orbit_first_reading: ['orbitapprentice', 'orbitwatch', 'orbitscribe', 'companionstar', 'offsetbeacon', 'eccentricring'],
  orbit_conjunction_watch: ['offsetbeacon', 'conjunctionofficer', 'companionstar', 'orbitwatch', 'orbitapprentice', 'ephemeriskeeper'],
  orbit_long_cycle: ['longcyclecolossus', 'observatory', 'retrogradecomet', 'perihelionsentry', 'orbitwatch', 'orbitapprentice'],
  orbit_falling_star: ['fallingstar', 'armillary', 'ephemeriskeeper', 'conjunctionofficer', 'perihelionsentry', 'orbitwatch'],
  arms_first_fitting: ['bloodkindlevanguard', 'brokencragguard', 'temperedsteelblade', 'unquenchedblade', 'temperedsteelshield', 'bloodtax'],
  arms_shield_delivery: ['brokencragguard', 'siegewalker', 'temperedsteelshield', 'unquenchedblade', 'bloodkindlevanguard', 'challengebanner'],
  arms_blood_debt_repaid: ['bloodkindlevanguard', 'brokencragguard', 'siphonblade', 'temperedsteelshield', 'unquenchedblade', 'bloodtax'],
  arms_banners_at_gate: ['bloodkindlevanguard', 'brokencragguard', 'challengebanner', 'temperedsteelshield', 'siegewalker', 'unquenchedblade'],
  arms_borrowed_parade: ['armschampion', 'brokencragguard', 'temperedsteelblade', 'temperedsteelshield', 'tacticalinsignia', 'bloodkindlevanguard'],
  arms_blood_tax: ['bloodtax', 'bloodkindlevanguard', 'brokencragguard', 'challengebanner', 'temperedsteelshield', 'unquenchedblade'],
};
const orbit = require('../../../fixed-packs-orbit.json');
const arms = require('../../../fixed-packs-shadow-arms.json').filter(p => p.id.startsWith('arms_'));
const decks = { starter: { packs: [] } };
for (const [label, list] of [['星轨', orbit], ['武装', arms]]) {
  for (const p of list) {
    if (!NEW[p.id]) continue;
    if (NEW[p.id].length !== 6) throw Error(p.id);
    decks[`旧:${p.name}`] = { packs: [p.cards] };
    decks[`新:${p.name}`] = { packs: [NEW[p.id]] };
  }
  decks[`旧:${label}前四包`] = { packs: list.slice(0, 4).map(p => p.cards) };
  decks[`新:${label}前四包`] = { packs: list.slice(0, 4).map(p => NEW[p.id] || p.cards) };
}
fs.writeFileSync(path.join(__dirname, 'decks-orbit-arms.json'), JSON.stringify(decks, null, 1));
fs.writeFileSync(path.join(__dirname, 'orbit-arms-packs-new.json'), JSON.stringify(NEW, null, 1));
console.log(Object.keys(decks).length, 'decks');
