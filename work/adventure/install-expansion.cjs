const fs=require('fs'),{WEAVE,EN}=require('./campaign.js'),exp=require('./expansion-data.cjs');
for(const lang of ['zh','en']){
const folder='work/time-pact-simple-turnbased'+(lang==='en'?'-en':'')+'/dist/';let s=fs.readFileSync(folder+'engine.js','utf8');
const defs=Object.fromEntries(Object.entries(WEAVE).map(([k,v])=>[k,{...v,name:lang==='en'?EN[k][0]:v.name,short:lang==='en'?EN[k][0]:v.name,text:lang==='en'?EN[k][1]:v.text,faction:'weave'}]));
for(const d of exp)defs[d.id]={name:d[lang],short:d[lang],kind:d.kind,...(d.faction?{faction:d.faction}:{}),deploy:d.deploy,...(d.kind==='unit'?{atk:d.atk,hp:d.hp}:{}),text:d[lang==='en'?'textEn':'textZh']};
const block=(tag,content)=>`// BEGIN ${tag}\n${content}\n// END ${tag}\n`;
for(const tag of ['EXPANSION_CARDS','EXPANSION_COUNTS','EXPANSION_RULES'])s=s.replace(new RegExp('// BEGIN '+tag+'[\\s\\S]*?// END '+tag+'\\r?\\n'),'');
s=s.replace('const DECK_COUNTS=',block('EXPANSION_CARDS','Object.assign(CARDS,'+JSON.stringify(defs)+');')+'const DECK_COUNTS=');
s=s.replace('const SCHEMA=',block('EXPANSION_COUNTS','Object.assign(DECK_COUNTS,'+JSON.stringify(Object.fromEntries(Object.keys(defs).map(k=>[k,0])))+');')+'const SCHEMA=');
s=s.replace("CARDS[k].faction==='garrison'?5:0","['medic','veteran','breaker','relief'].includes(k)?5:0");
s=s.replace('const api=',block('EXPANSION_RULES',fs.readFileSync('work/adventure/weave-engine.js','utf8')+'\n'+fs.readFileSync('work/adventure/expansion-engine.js','utf8'))+'const api=');const mandatory=['spark1','filament1','shell1','pulse1','mend1','knot1','meshling2','weaveanchor1','weaveanchor2','weaveloom1','weaveloom2','weaveseed2','lantern1','lantern2','wayfarer2','sundial1','sundial2','cinderkeeper2','ashvessel2','soulkiln1','ashharvester2','relayrider2','quartermaster2','rearguard1','rearguard2','siegewalker1','siegewalker2'];s=s.replace("'evacuate2'].includes(x[0].code)","'evacuate2',"+mandatory.map(x=>"'"+x+"'").join(',')+"].includes(x[0].code)");fs.writeFileSync(folder+'engine.js',s);
let a=fs.readFileSync(folder+'app.js','utf8').replace(/\/\/ BEGIN EXPANSION_LABELS[\s\S]*?\/\/ END EXPANSION_LABELS\r?\n/,'');
const names={};for(const [k,d]of Object.entries(defs))for(let n=1;n<=2;n++)names[k+n]=['','① ','② '][n]+d.short;
a=a.replace('function renderChoices', 'function renderChoices');const pos=a.indexOf('\n',a.indexOf('const effectNames='));a=a.slice(0,pos+1)+block('EXPANSION_LABELS','Object.assign(effectNames,'+JSON.stringify(names)+');')+a.slice(pos+1);fs.writeFileSync(folder+'app.js',a);
let h=fs.readFileSync(folder+'index.html','utf8');if(!h.includes('value="weave"'))h=h.replace('<option value="neutral">','<option value="weave">'+(lang==='en'?'Weave':'魔网')+'</option><option value="neutral">');fs.writeFileSync(folder+'index.html',h);
}
