const fs = require('node:fs');
const {embeddedString} = require('../batch-playtest/player.cjs');

const date = process.argv[2];
if (!/^\d{8}$/.test(date)) throw Error('Expected a Beijing date as YYYYMMDD');
const html = fs.readFileSync('outputs/行走异度-电脑开发版-长战役.html','utf8');
const campaign = embeddedString(html,'const CAMPAIGN_HTML=');
const cards = JSON.parse(campaign.match(/const CARD_DATA=([\s\S]*?);const BATTLE_HTML=/)[1]);
const groups = ['ember','snowline','shadow-arms','weave-neutral'];
const tasks = groups.map(group => {
 const packs = JSON.parse(fs.readFileSync(`work/fixed-packs-${group}.json`,'utf8').replace(/^\uFEFF/,''));
 const ids = [...new Set(packs.flatMap(pack => pack.cards))];
 const recipes = packs.map(pack => `${pack.name}｜${pack.tier}${pack.requiresFullDeck?'，领包须可满编':''}｜${pack.cards.map(id=>cards[id].name).join('、')}｜${pack.combo}`);
 const definitions = ids.map(id => {
  const card=cards[id];
  return `${card.name}｜${card.deploy}s${card.kind==='unit'?`｜${card.atk}/${card.hp}`:''}｜${card.text}`;
 });
 return {name:`${date}-pack-review-${group}`,model:'deepseek-flash',max_tokens:2000,
  brief:['现行固定配方',...recipes,'对应卡面',...definitions].join('\n')};
});
fs.writeFileSync(`work/deepseek-card-lab/${date}-pack-review.json`,JSON.stringify(tasks,null,2));
console.log('Prepared',tasks.length,'batches;',tasks.reduce((n,t)=>n+t.brief.length,0),'input characters');
