const fs=require('fs');const h=fs.readFileSync('reference/mobile-battle-dom.html','utf8');
const ss=[...h.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
const names={1:'player-card-lead',3:'combat-fx',4:'tutorial',5:'battle-ui',6:'choice-steps',7:'visual-picker',8:'locale-bridge-mobile'};
for(const [i,n] of Object.entries(names))fs.writeFileSync(`reference/ui-${n}.js`,ss[i]);
fs.unlinkSync('reference/battle-ui-script.js');
const ui=ss[5];const re=/(?:^|[;}\n])\s*(?:function\s+([A-Za-z_$][\w$]*)\s*\(|(?:let|const)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:function|\([^)]*\)\s*=>|[a-z]+\s*=>))/g;let m,out=[];while((m=re.exec(ui)))out.push((m[1]||m[2])+'@'+m.index);console.log(out.join(' '));
