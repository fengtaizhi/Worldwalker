const fs=require('fs');const h=fs.readFileSync('reference/mobile-battle-dom.html','utf8');
const names=['factions','weave','neutral','warband','arms','orbit'];let i=0;
for(const m of h.matchAll(/url\((?:"|')?data:image\/(\w+);base64,([A-Za-z0-9+/=]+)/g)){const f=`assets/art/${names[i++]}.${m[1]}`;fs.writeFileSync(f,Buffer.from(m[2],'base64'));console.log(f,fs.statSync(f).size);}
