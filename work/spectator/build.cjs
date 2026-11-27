const fs = require('node:fs'), path = require('node:path'), crypto = require('node:crypto');
const { embeddedString } = require('../batch-playtest/player.cjs');
const assert = require('node:assert/strict');
const { factions, factionNames, decks } = require('../batch-playtest/fixed-combat.cjs');
const read = file => fs.readFileSync(file, 'utf8');
const json = value => JSON.stringify(value).replaceAll('<', '\\u003c');
const modelSource = 'outputs/Worldwalker训练数据/训练记录/checkpoint.json';
const checkpoint = JSON.parse(read(modelSource));
const model = { ...checkpoint.best, generation: checkpoint.generation, validation: checkpoint.bestValidation };
const source = read('outputs/Worldwalker训练数据/运行环境-v1/game.html');
const sha = crypto.createHash('sha256').update(source).digest('hex');
if (sha !== model.sourceSha256) throw Error('Model and game snapshot differ');
const fixedFiles = ['fixed-combat.cjs','learned-policy.cjs','draft.cjs','policy.cjs','../adventure/duel-presets.json'];
const fixedFingerprint = crypto.createHash('sha256').update(fixedFiles
  .map(file => read(path.join('work/batch-playtest', file))).join('\n')).digest('hex');
const fixedModels = Object.fromEntries(factions.map(faction => {
  const saved = JSON.parse(read('outputs/Worldwalker训练数据/固定卡组训练记录/' + faction + '-checkpoint.json'));
  assert.equal(saved.faction, faction);
  assert.equal(saved.algorithm, 'fixed-combat-residual-v1');
  assert.equal(saved.sourceSha256, sha);
  assert.equal(saved.fingerprint, fixedFingerprint);
  assert(saved.names.every(key => Number.isFinite(saved.weights[key])));
  return [faction, {faction, algorithm:saved.algorithm, weights:saved.weights, featureNames:saved.names,
    generation:saved.generation, bestGeneration:saved.history.findLast(row=>row.promoted)?.generation,
    sourceSha256:sha, fingerprint:fixedFingerprint}];
}));
fs.writeFileSync('work/spectator/model.json', JSON.stringify(model, null, 2));
let campaign = embeddedString(source, ',CAMPAIGN=');
let battle = embeddedString(campaign, 'const BATTLE_HTML=');
const pageMatch = battle.match(/const LOCALIZED_PAGES=(\{[^\n]+\});/);
if (!pageMatch) throw Error('Battle pages missing');
const pages = JSON.parse(pageMatch[1]);
const modules = ['policy', 'draft', 'learned-policy'];
const bundle = `(function(){const factories={${modules.map(name => json('./' + name + '.cjs') + ':function(module,exports,require){\n' + read('work/batch-playtest/' + name + '.cjs') + '\n}').join(',')}};const cache={};function require(name){if(!cache[name]){const m={exports:{}};cache[name]=m;factories[name](m,m.exports,require);}return cache[name].exports;}window.WorldwalkerLearned=require('./learned-policy.cjs');})();`;
// Only the browser-compatible policy runs in the viewer. The training harness stays in Node.
const fixedSource = read('work/batch-playtest/fixed-combat.cjs');
const policyStart = fixedSource.indexOf('function installPolicy(Game)');
const harnessStart = fixedSource.indexOf('function createExperiment(', policyStart);
assert(policyStart >= 0 && harnessStart > policyStart);
const fixedBundle = '(function(){const basePolicy=window.WorldwalkerLearned;\n'
  + fixedSource.slice(policyStart, harnessStart) + '\nwindow.WorldwalkerFixedPolicy=installPolicy;})();';
for (const language of Object.keys(pages)) {
  const hook = 'parent.WorldwalkerLocale.ready(window);';
  if (!pages[language].includes(hook)) throw Error('Battle startup hook missing');
  pages[language] = pages[language].replace(hook, bundle + '\n' + fixedBundle + '\n' + read('work/spectator/battle.js') + '\n' + hook);
  pages[language] = pages[language].replaceAll('ww-player-v1:', 'ww-spectator-v1:');
}
battle = battle.replace(pageMatch[0], 'const LOCALIZED_PAGES=' + json(pages) + ';');
function replaceString(text, marker, value) {
  const start = text.indexOf(marker) + marker.length;
  if (start < marker.length || text[start] !== '"') throw Error('Missing ' + marker);
  for (let end = start + 1; end < text.length; end++) {
    if (text[end] === '\\') end++;
    else if (text[end] === '"') return text.slice(0, start) + json(value) + text.slice(end + 1);
  }
  throw Error('Unclosed string');
}
campaign = replaceString(campaign, 'const BATTLE_HTML=', battle);
campaign = campaign.replaceAll('ww-player-v1:', 'ww-spectator-v1:');
campaign = campaign.replace('</body>', '<script>' + bundle + '\n' + read('work/spectator/campaign.js').replaceAll('</script', '<\\/script') + '</script></body>');
const rules = JSON.parse(source.match(/const RULES=(.*?)\s*,TUTORIAL=/)[1]);
const fixedData = {factions, factionNames, decks, models:fixedModels};
const viewer = read('work/spectator/index.html').replace('/* DATA */', 'const WATCH_CAMPAIGN=' + json(campaign) + ',WATCH_MODEL=' + json(model) + ',WATCH_RULES=' + json(rules) + ',WATCH_FIXED=' + json(fixedData) + ';').replace('/* CONTROLLER */', read('work/spectator/viewer.js'));
fs.writeFileSync('outputs/Worldwalker-AI观战.html', viewer);
for (const file of ['outputs/行走异度-玩家版.html', 'outputs/行走异度-电脑开发版.html']) {
  let html = read(file);
  if (!html.includes('id="aiSpectatorEntry"')) {
    const button = '<button id="aiSpectatorEntry" type="button" onclick="window.open(\'Worldwalker-AI观战.html\',\'_blank\')">AI 观战 / Watch AI</button>';
    html = file.includes('玩家版') ? html.replace('<nav id="menuButtons">', '<nav id="menuButtons">' + button)
      : html.replace('</body>', '<div style="position:fixed;right:18px;bottom:12px;z-index:99999">' + button + '</div></body>');
    fs.writeFileSync(file, html);
  }
}
console.log(JSON.stringify({ generation: model.generation, validation: model.validation, bytes: Buffer.byteLength(viewer) }));
