const fs=require('fs');const h=fs.readFileSync('reference/mobile-battle-dom.html','utf8');
const css=[...h.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map(m=>m[1]).join('\n/* ---- */\n').replace(/data:image\/\w+;base64,[A-Za-z0-9+/=]+/g,'DATA');
fs.writeFileSync('reference/battle-css.txt',css);console.log(css.length);
const pos=css.match(/[^{}]*background-position[^{}]*\{[^}]*\}|[^{}]*\{[^}]*background-position[^}]*\}/g)||[];console.log(pos.slice(0,25).join('\n'));
