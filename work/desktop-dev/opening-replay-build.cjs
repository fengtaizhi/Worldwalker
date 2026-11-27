const fs = require('node:fs');
const path = require('node:path');
const read = file => fs.readFileSync(path.resolve(__dirname, file), 'utf8');

module.exports = function addOpeningReplay(html, lang) {
  const replay = JSON.parse(read('../../outputs/烬契全卡池先手伤害-种子42.json').replace(/^\uFEFF/, ''));
  const source = read('../adventure/enemies.js') + '\n' + read('opening-replay.js');
  const start = 'demo=new OpeningDemo();';
  if (!html.includes(start) || !html.includes('id="openingDemo"')) throw Error('Missing opening demo: ' + lang);
  return html
    .replace(/(<button id="openingDemo">)[^<]+/, '$1' + (lang === 'en' ? 'Seed 42 · 58 Damage Demo' : '种子42 · 58伤害演示'))
    .replace(/(<button id="openingDemo">[^<]+<\/button>)/, '$1<button id="snowlinePractice">' + (lang === 'en' ? 'Snowline Combo Practice' : '雪线连段练习') + '</button>')
    .replace('demo.damage+\' / 53', 'demo.damage+\' / 58')
    .replace(start, () => 'demo=makeOpeningReplay(Game,CampaignEnemies,' + JSON.stringify(replay) + ',' + (lang === 'en') + ');')
    .replace('function startOpeningDemo(){', () => source + '\n' + read('snowline-practice.js') + "\nfunction startOpeningDemo(){\n const menu = $('openingDemo').closest('details');\n if (menu) menu.open = false;");
};
