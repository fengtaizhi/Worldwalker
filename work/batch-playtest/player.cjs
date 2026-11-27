const fs = require('node:fs');
const vm = require('node:vm');
const { createHash } = require('node:crypto');

function embeddedString(source, marker) {
  const index = source.indexOf(marker);
  const start = index + marker.length;
  if (index < 0 || source[start] !== '"') throw Error('找不到网页内容 ' + marker);
  for (let end = start + 1; end < source.length; end++) {
    if (source[end] === '\\') end++;
    else if (source[end] === '"') return JSON.parse(source.slice(start, end + 1));
  }
  throw Error('网页字符串未闭合 ' + marker);
}

const scripts = html => [...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map(m => m[1]);

function loadPlayer(file) {
  const html = fs.readFileSync(file, 'utf8');
  const campaign = embeddedString(html, ',CAMPAIGN=');
  const battle = embeddedString(campaign, 'const BATTLE_HTML=');
  const page = embeddedString(battle, 'const LOCALIZED_PAGES={"zh":');
  const rulesText = html.match(/const RULES=(.*?)\s*,TUTORIAL=/)?.[1];
  if (!rulesText) throw Error('找不到玩家版规则');
  const battleScripts = scripts(page);
  const campaignScripts = scripts(campaign);
  const context = vm.createContext({});
  const run = (source, name) => {
    if (!source) throw Error('网页缺少 ' + name);
    vm.runInContext(source, context, { filename: name, timeout: 5000 });
  };
  for (const [marker, name] of [
    ['root.CampaignConfig=api', 'campaign config'],
    ['root.CampaignEnemies=api', 'campaign enemies'],
    ['root.Campaign=api', 'campaign and relics']
  ]) run(campaignScripts.find(s => s.includes(marker)), name);
  run(battleScripts.find(s => s.includes('const CARDS=') && s.includes('root.TimePact=api')), 'battle engine');
  if (!context.WorldwalkerRelics || !context.Campaign.claimRelic) throw Error('网页缺少战役遗物规则');
  context.WorldwalkerRelics.install(context.TimePact.Game);
  return {
    ...context.TimePact,
    campaign: context.Campaign,
    relics: context.WorldwalkerRelics,
    rules: JSON.parse(rulesText),
    sha256: createHash('sha256').update(html).digest('hex')
  };
}

module.exports = { loadPlayer, embeddedString };
