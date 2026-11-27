const fs=require('fs');const h=fs.readFileSync('reference/mobile-battle-dom.html','utf8');
const ss=[...h.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
ss.forEach((s,i)=>console.log(i,s.length,s.slice(0,80).replace(/\n/g,' ')));
const ui=ss.reduce((a,b)=>b.length>a.length&&!b.includes('const CARDS=')?b:a,'');
fs.writeFileSync('reference/battle-ui-script.js',ui);
const re=/(?:^|[;}\n])\s*(?:function\s+([A-Za-z_$][\w$]*)\s*\(|(?:let|const)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:function|\([^)]*\)\s*=>))/g;let m,out=[];while((m=re.exec(ui)))out.push((m[1]||m[2])+'@'+m.index);console.log(ui.length);console.log(out.join(' '));
