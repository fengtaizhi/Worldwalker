const output = process.argv[2] || 'outputs/行走异度-电脑开发版.html';
const temporary = output + '.tmp';
const fd = fs.openSync(temporary, 'w');
const write = text => fs.writeSync(fd, text);
function embed(html) {
 write('"');
 for (let start = 0; start < html.length; start += 65536) {
  write(JSON.stringify(html.slice(start, start + 65536)).slice(1, -1).replaceAll('<', '\\u003c'));
 }
 write('"');
}
try {
 write(htmlStart);
 embed(main);
 write(';const CAMPAIGN_HTML=');
 embed(fs.readFileSync(campaignPath,'utf8'));
 write(';\n');
 for (const script of [base+'hub.js', 'work/desktop-dev/hub-relic-ui.js', 'work/desktop-dev/endless-hub.js']) {
  let source = fs.readFileSync(script, 'utf8');
  if (script === base+'hub.js') {
   source = source.replace('CampaignConfig.fields.map(([k,label,d,min,max])', "CampaignConfig.fields.filter(([k])=>k!=='packSize').map(([k,label,d,min,max])")
    .replace('${label}<input type="number" data-cfg', '${({shopBase:"商店计价基准（通用单卡取一半）",shopStep:"商店配合单卡加价"})[k]||label}<input type="number" data-cfg')
    .replace('<th>每组卡牌数</th>','').replace("['hp','gold','cards'].map","['hp','gold'].map")
    .replace('各关留空时跟随默认值；奖励组数、每组张数可分别调整。','各关留空时跟随默认值。战后和宝箱固定卡包每包 6 张，候选组数可调整。');
  }
  write(source);
  write('\n');
 }
 write('</script>');
 if (fs.existsSync('outputs/Worldwalker-AI观战.html')) {
  write('<div style="position:fixed;right:18px;bottom:12px;z-index:99999"><button id="aiSpectatorEntry" type="button" onclick="window.open(\'Worldwalker-AI观战.html\',\'_blank\')">AI 观战 / Watch AI</button></div>');
 }
 write('</body></html>');
} finally {
 fs.closeSync(fd);
}
fs.renameSync(temporary, output);
console.log('Built developer hub with duel, campaign and endless mode');
