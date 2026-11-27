import fs from 'node:fs/promises';
import {createRequire} from 'node:module';
const require=createRequire('C:/Users/30639/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/runtime.cjs');
const {FileBlob,SpreadsheetFile}=require('@oai/artifact-tool');
const local=createRequire(import.meta.url);
const wb=await SpreadsheetFile.importXlsx(await FileBlob.load('outputs/card-catalog-20261022/行走异度-卡牌图鉴编辑表.xlsx'));
const sh=wb.worksheets.getItem('卡牌编辑');
if(process.argv.includes('--inspect')){
 console.log((await wb.inspect({kind:'region',sheetId:sh.name,range:'A42:O43',maxChars:1600})).ndjson);
 const b=await wb.render({sheetName:sh.name,range:'H42:K44',scale:1,format:'png'});await fs.writeFile('work/catalog-20261023-before.png',new Uint8Array(await b.arrayBuffer()));
}else{
 const original=JSON.parse(await fs.readFile('work/catalog-20261023-original.json','utf8'));
 for(const c of original){const r=wb.worksheets.getItem(c.sheet).getRange(c.address);if(c.formula)r.formulas=[[c.value]];else r.values=[[c.value]];}
 const {WEAVE}=local('./adventure/campaign.js'),exp=local('./adventure/expansion-data.cjs');
 const cards=[...Object.entries(WEAVE).map(([id,d])=>({id,zh:d.name,faction:'weave',...d,textZh:d.text})),...exp];
 const starter=local('./adventure/campaign.js').create(42).deck;
 const rows=cards.map(c=>{const hits=[...c.textZh.matchAll(/[①②③](?![①②③])/g)].filter(m=>m.index===0||c.textZh[m.index-1]==='。');const parts=['','',''];for(let i=0;i<hits.length;i++)parts['①②③'.indexOf(hits[i][0])]=c.textZh.slice(hits[i].index,hits[i+1]?.index??c.textZh.length);return[c.id,c.zh,{weave:'魔网',neutral:'无字段',garrison:'雪线'}[c.faction]||'烬契',c.kind==='unit'?'怪物':'魔法',c.deploy,c.atk??null,c.hp??null,c.textZh.slice(0,hits[0]?.index??c.textZh.length),...parts,0,'','',c.faction==='weave'?'魔网起始卡组 '+starter.filter(k=>k===c.id).length+' 张；2026-10-23 已实装':'2026-10-23 新增；简化回合版已实装'];});
 sh.tables.items.find(t=>t.name==='CardCatalogue').rows.add(null,rows);
 for(let r=50;r<=73;r++){sh.getRange(`A${r}:O${r}`).copyFrom(sh.getRange('A49:O49'),'all');sh.getRange(`A${r}:O${r}`).values=[rows[r-50]];sh.getRange(`A${r}:O${r}`).format.rowHeight=110;sh.getRange(`C${r}`).format.fill=rows[r-50][2]==='魔网'?'#DCEDE8':rows[r-50][2]==='烬契'?'#F5E3D4':rows[r-50][2]==='雪线'?'#E3EDF7':'#E8E8E8';}
 sh.getRange('C8:C73').dataValidation={rule:{type:'list',values:['烬契','雪线','树影（旧版）','树影（主魔法）','无字段','魔网']}};
 sh.getRange('A3').values=[['64种卡牌（含10种魔网、14种无字段）｜2026-10-23｜本次新增18种，补录6种魔网起始牌']];
 wb.recalculate();
 console.log((await wb.inspect({kind:'region',sheetId:sh.name,range:'A50:K53',maxChars:1600})).ndjson);
 console.log((await wb.inspect({kind:'match',searchTerm:'#REF!|#DIV/0!|#VALUE!|#NAME\\?|#NUM!',options:{useRegex:true,maxResults:20},maxChars:1000})).ndjson);
 const out='outputs/card-catalog-20261023';await fs.mkdir(out,{recursive:true});
 for(const[range,name]of [['A50:H53','stats'],['H56:K59','effects-weave'],['H62:K65','effects-neutral'],['H66:K69','effects-ember'],['H70:K73','effects-snow']]){const b=await wb.render({sheetName:sh.name,range,scale:1,format:'png'});await fs.writeFile(out+'/'+name+'.png',new Uint8Array(await b.arrayBuffer()));}
 const x=await SpreadsheetFile.exportXlsx(wb);await x.save(out+'/行走异度-卡牌图鉴编辑表.xlsx');console.log('Appended 24 cards, 64 total.');
}
