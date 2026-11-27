const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm');
for(const mode of ['turnbased','current-realtime']){
 const dir='work/time-pact-'+mode+'/dist/';const html=fs.readFileSync(dir+'index.html','utf8');
 const ids=[...html.matchAll(/\sid="([^"]+)"/g)].map(x=>x[1]);assert.equal(new Set(ids).size,ids.length,'unique DOM IDs');
 for(const id of ['openMatch','closeMatch','matchDialog','openJournal','closeJournal','journalDialog','roundProgress','board0','board1','hand','pause'])assert(ids.includes(id),id);
 assert(!html.includes('searchHistory'));assert(html.indexOf('class="matchup-panel"')>html.indexOf('<dialog id="matchDialog"'));
 const css=fs.readFileSync(dir+'style.css','utf8');assert(css.includes('WORLDWALKER')||css.includes('Worldwalker'));assert(css.includes("url('factions.png')"));
 new vm.Script(fs.readFileSync(dir+'app.js','utf8'));new vm.Script(fs.readFileSync(dir+'engine.js','utf8'));
 console.log('PASS '+mode+': unique controls, modal deck setup/journal, current artwork and script syntax');
}
for(const file of ['outputs/时契PvE战术暂停版.html','outputs/行走异度-即时对比版.html']){
 const html=fs.readFileSync(file,'utf8');assert(html.includes('data:image/png;base64,'));assert(!html.includes("url('factions.png')"));
 for(const x of html.matchAll(/<script>([\s\S]*?)<\/script>/g))new vm.Script(x[1]);
 console.log('PASS standalone artwork embedded: '+file);
}
