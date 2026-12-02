// Where does a string occur in the build's campaign scripts?  node magic/camp-find.cjs "<text>"
'use strict';
const fs = require('node:fs'), path = require('node:path');
const { embeddedString } = require('../../../batch-playtest/player.cjs');
const html = fs.readFileSync(path.resolve(__dirname, '../../../..', process.env.WW_HTML), 'utf8');
const campaign = embeddedString(html, 'const CAMPAIGN_HTML=');
const scripts = [...campaign.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map(m => m[1]);
scripts.forEach((s, i) => { const n = s.split(process.argv[2]).length - 1; if (n) console.log('script', i, 'matches', n, s.includes('root.CampaignEnemies=api') ? '(enemies)' : ''); });
const k = scripts.findIndex(s => s.includes('root.CampaignEnemies=api'));
console.log('enemies script', k, (scripts[k] || '').slice((scripts[k] || '').indexOf("['灰烬搜寻者'"), (scripts[k] || '').indexOf("['灰烬搜寻者'") + 200));
