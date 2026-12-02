// Write the zh battle engine script of a build to a file, one statement per line, for reading/grepping.
//   node magic/dump-engine.cjs <build.html> <out.js>
'use strict';
const fs = require('node:fs');
const { embeddedString } = require('../../../batch-playtest/player.cjs');
const html = fs.readFileSync(process.argv[2], 'utf8');
const campaign = embeddedString(html, 'const CAMPAIGN_HTML=');
const battle = embeddedString(campaign, 'const BATTLE_HTML=');
const page = (process.argv[4] === 'en' ? embeddedString(battle.slice(battle.indexOf('"en": ')), '"en": ') : embeddedString(battle, 'const LOCALIZED_PAGES={"zh": '));
const s = [...page.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map(m => m[1]).find(x => x.includes('const CARDS=') && x.includes('root.TimePact=api'));
fs.writeFileSync(process.argv[3], s.replace(/;(?=[a-zA-Z_$])/g, ';\n'));
console.log('engine chars', s.length);
