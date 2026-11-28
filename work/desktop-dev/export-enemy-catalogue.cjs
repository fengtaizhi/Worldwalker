const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const { embeddedString } = require('../batch-playtest/player.cjs');

const root = path.resolve(__dirname, '../..');
const output = path.join(root, 'outputs', '行走异度-敌人卡组图鉴-测试版实装.md');
const html = fs.readFileSync(path.join(root, 'outputs', '行走异度-电脑开发版-长战役.html'), 'utf8');
const campaign = embeddedString(html, 'const CAMPAIGN_HTML=');
const scripts = [...campaign.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(match => match[1]);
const context = vm.createContext({ window: { frameElement: { dataset: { mode: 'campaign' } } } });
for (const script of scripts.slice(0, 3)) vm.runInContext(script, context);
const dataStart = scripts[3].indexOf('const CARD_DATA=');
const dataEnd = scripts[3].indexOf(';const BATTLE_HTML=', dataStart);
const cardData = vm.runInContext(scripts[3].slice(dataStart, dataEnd) + ';CARD_DATA', context);
const C = context.Campaign;
const chapters = [new Map(), new Map()];
const categories = { battle: '普通', elite: '精英', boss: '首领' };
const factions = { time: '烬契', beat: '雪线', spellcontrol: '树影', warband: '赤脉战团', orbit: '星轨', tide: '潮位' };

function collect(run, chapter) {
 for (const node of run.nodes) {
  if ((node.chapter || 1) !== chapter || !categories[node.type] || node.encounterId) continue;
  const { name, description } = C.enemies.get(node);
  const { enemyDeck, enemyHp } = C.battleSpec({ ...run, current: node.id });
  const counts = Object.fromEntries([...new Set(enemyDeck)].sort().map(key => [key, enemyDeck.filter(card => card === key).length]));
  assert(enemyDeck.every(key => cardData[key]), 'Unlisted card in ' + node.name);
  const record = { node, name, description, enemyHp, counts, locations: new Set([node.name]) };
  const variant = chapter === 1 ? [node.faction, node.type, name, node.depth === 0].join(':') : node.id;
  const previous = chapters[chapter - 1].get(variant);
  if (previous) {
   assert.deepEqual(previous.counts, counts, 'Unexpected construction change for ' + variant);
   previous.locations.add(node.name);
  }
  else chapters[chapter - 1].set(variant, record);
 }
}

for (let seed = 1; seed <= 160; seed++) {
 const run = C.create(seed);
 collect(run, 1);
 assert(context.WorldwalkerChapterTwo.start(C, run, true));
 collect(run, 2);
}
assert.equal(chapters[1].size, Object.keys(context.WorldwalkerChapterTwo.encounters).length);
const rank = Object.keys(categories);
const lines = ['# 《行走异度》敌人卡组图鉴', '',
 '以下为当前电脑测试版载入的敌方构筑。生命值采用默认战役配置，调试设置可以覆盖。', ''];
for (const [index, chapter] of chapters.entries()) {
 lines.push(`## 第${index + 1}章 · ${chapter.size} 套构筑`, '');
 const ordered = [...chapter.values()].sort((a, b) => rank.indexOf(a.node.type) - rank.indexOf(b.node.type) ||
  a.node.faction.localeCompare(b.node.faction) || a.node.name.localeCompare(b.node.name, 'zh-CN') ||
  a.name.localeCompare(b.name, 'zh-CN'));
 for (const { node, name, description, enemyHp, counts, locations } of ordered) {
  const heading = node.depth === 0 ? `${name}（开局）` : `${node.name} · ${name}`;
  lines.push(`### ${heading}`, '',
   `${categories[node.type]}战 · ${factions[node.faction] || node.faction} · ${enemyHp} 生命 · ${Object.values(counts).reduce((a, b) => a + b, 0)} 张`, '',
   description, '', ...(locations.size>1 ? [`出现地点：${[...locations].sort().join('、')}`, ''] : []),
   Object.entries(counts).map(([key, count]) => `${cardData[key].short || cardData[key].name}（${key}）×${count}`).join('，'), '');
 }
}
const result = lines.join('\n');
if (!fs.existsSync(output) || fs.readFileSync(output, 'utf8') !== result) fs.writeFileSync(output, result);
console.log(chapters.map(chapter => chapter.size).join(' + ') + ' enemy decks');
