const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');

const source = 'outputs/行走异度-玩家版.html';
const page = fs.readFileSync(path.resolve(__dirname, '../..', source), 'utf8');
const host = fs.readFileSync(path.join(__dirname, 'desktop-host.js'), 'utf8');
const end = page.lastIndexOf('</body>');
if (end < 0 || page.includes('window.WorldwalkerRewardedAds={preview:true')) {
  throw Error('Expected the standard player HTML');
}
fs.writeFileSync(path.join(__dirname, 'web/index.html'), page.slice(0, end) + '<script>' + host + '</script>' + page.slice(end));
const versionPath = path.join(__dirname, 'source-version.json');
const version = JSON.parse(fs.readFileSync(versionPath, 'utf8'));
version.web_sha256 = createHash('sha256').update(page).digest('hex');
version.source = source;
fs.writeFileSync(versionPath, JSON.stringify(version, null, 2) + '\n');
