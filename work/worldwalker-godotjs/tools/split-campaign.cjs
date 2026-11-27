const fs=require('fs');const {embeddedString}=require(process.cwd()+'/work/batch-playtest/player.cjs');
const html=fs.readFileSync('outputs/行走异度-玩家网页版-20261127-长地图.html','utf8');
const camp=embeddedString(html,',CAMPAIGN=');
const scripts=[...camp.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
const out='work/worldwalker-godotjs/reference/';
scripts.forEach((s,i)=>console.log(i,s.length,s.slice(0,70).replace(/\n/g,' ')));
const ui=scripts[5].replace(/data:image\/\w+;base64,[A-Za-z0-9+/=]+/g,'DATA');fs.writeFileSync(out+'campaign-ui.js',ui);
const body=camp.replace(/<script>[\s\S]*?<\/script>/g,'').replace(/data:image\/\w+;base64,[A-Za-z0-9+/=]+/g,'DATA');
fs.writeFileSync(out+'campaign-page.html',body);
const css=[...body.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map(m=>m[1]).join('\n/* ---- */\n');fs.writeFileSync(out+'campaign-css.txt',css);
const shell=[...html.replace(/,CAMPAIGN=".*?",|TUTORIAL=".*?",/s,'').matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
console.log('ui',ui.length,'page',body.length,'css',css.length);
const re=/(?:^|[;}\n])\s*(?:function\s+([A-Za-z_$][\w$]*)\s*\(|(?:let|const)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:function|\([^)]*\)\s*=>|[a-z]+\s*=>))/g;let m,o=[];while((m=re.exec(ui)))o.push((m[1]||m[2])+'@'+m.index);console.log(o.join(' '));

