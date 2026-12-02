// Snowline fixed-pack recomposition (2026-11-29, after the Snowline buff rollback). Player-only lever: enemies never use packs.
// Rule: keep each pack's namesake/theme card; replace the cards that do nothing even in a Snowline deck
// (轮换调令, 接阵密令 unless it is the theme, 久战剑士, 断网脉冲) with ones that do (换防号角, 踏雪斥候, 随军医师, 持盾卫士, ...).
//   node magic/snow-packs.cjs   -> magic/decks-snow-packs.json (old vs new) and magic/snow-packs-new.json
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const NEW = {
  snow_outpost_handover: ['vanguard', 'relief', 'relayrider', 'medic', 'rearguard', 'bulwark'],
  snow_valley_watch: ['rearguard', 'relayrider', 'medic', 'quartermaster', 'relief', 'lantern'],
  snow_short_horn_correspondence: ['relief', 'vanguard', 'quartermaster', 'snowlinecourier', 'medic', 'bulwark'],
  snow_first_aid_registry: ['casualtyroll', 'rearguard', 'medic', 'relief', 'vanguard', 'quartermaster'],
  snow_keep_watch: ['bulwark', 'rearguard', 'medic', 'relief', 'quartermaster', 'mend'],
  snow_pass_evacuation: ['leaveposition', 'rearguard', 'snowlinecourier', 'medic', 'relayrider', 'relief'],
  snow_second_watch: ['rallyhorn', 'snowlinecourier', 'quartermaster', 'relayrider', 'vanguard', 'rearguard'],
  snow_avalanche_window: ['avalanche', 'slopesurveyor', 'relayrider', 'relief', 'medic', 'rearguard'],
  snow_logistics_hub: ['command', 'vanguard', 'relief', 'lastsupply', 'relayrider', 'snowlinecourier'],
  snow_rally_behind_wall: ['rallyhorn', 'rearguard', 'quartermaster', 'bulwark', 'relayrider', 'relief'],
  snow_frostline_clearance: ['sinkline', 'casualtyroll', 'medic', 'rearguard', 'relayrider', 'relief'],
  snow_iron_blood_watch: ['vigorinscription', 'veteran', 'rearguard', 'relayrider', 'bulwark', 'medic'],
  snow_last_convoy: ['lastsupply', 'vanguard', 'relief', 'medic', 'leafcourier', 'rearguard'],
};
const packs = require('../../../fixed-packs-snowline.json');
const decks = { starter: { packs: [] } };
for (const p of packs) {
  if (!NEW[p.id]) continue;
  if (NEW[p.id].length !== 6) throw Error(p.id);
  decks['旧:' + p.name] = { packs: [p.cards] };
  decks['新:' + p.name] = { packs: [NEW[p.id]] };
}
const four = packs.slice(0, 4);
decks['旧:前四包'] = { packs: four.map(p => p.cards) };
decks['新:前四包'] = { packs: four.map(p => NEW[p.id] || p.cards) };
fs.writeFileSync(path.join(__dirname, 'decks-snow-packs.json'), JSON.stringify(decks, null, 1));
fs.writeFileSync(path.join(__dirname, 'snow-packs-new.json'), JSON.stringify(NEW, null, 1));
console.log(Object.keys(decks).length, 'decks');
