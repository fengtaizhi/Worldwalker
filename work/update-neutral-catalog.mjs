import fs from 'node:fs/promises';
import {createRequire} from 'node:module';
const bundledRequire=createRequire('C:/Users/30639/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/runtime.cjs');
const {FileBlob,SpreadsheetFile}=bundledRequire('@oai/artifact-tool');
const wb=await SpreadsheetFile.importXlsx(await FileBlob.load('outputs/card-catalog-20261021/行走异度-卡牌图鉴编辑表.xlsx'));
const sh=wb.worksheets.getItem('卡牌编辑');
// Preserve original Excel values exactly: the importer misreads some empty shared strings.
const original=JSON.parse(await fs.readFile('work/catalog-original-cells.json','utf8'));
for(const c of original){const range=sh.getRange(c.address);if(c.formula)range.formulas=[[c.value]];else range.values=[[c.value]];}
if(process.argv.includes('--inspect')){
 console.log((await wb.inspect({kind:'sheet',include:'id,name',maxChars:2000})).ndjson);
 console.log((await wb.inspect({kind:'table',maxChars:2000})).ndjson);
 console.log(JSON.stringify(sh.getUsedRange().values.map((r,i)=>[i+1,...r.slice(0,3)])));
 const png=await wb.render({sheetName:sh.name,range:'A7:K10',scale:1,format:'png'});await fs.writeFile('work/neutral-catalog-before.png',new Uint8Array(await png.arrayBuffer()));
}else{
 const cards=JSON.parse(await fs.readFile('work/neutral-cards.json','utf8'));
 const rows=cards.map(c=>{const hits=[...c.textZh.matchAll(/(?<=。)([①②③])/g)];const parts=['','',''];for(let i=0;i<hits.length;i++)parts['①②③'.indexOf(hits[i][1])]=c.textZh.slice(hits[i].index,hits[i+1]?.index??c.textZh.length);return[c.id,c.zh,'无字段',c.kind==='unit'?'怪物':'魔法',c.deploy,c.atk??null,c.hp??null,c.textZh.slice(0,hits[0]?.index??c.textZh.length),...parts,0,'','','2026-10-22 新增；简化回合版已实装'];});
 const values=sh.getUsedRange().values;const last=values.findLastIndex(r=>r[0]&&r[0]!=='卡牌ID')+1;
 const start=last+1,end=last+rows.length;
 const table=sh.tables.items.find(t=>t.name==='CardCatalogue');
 if(table)table.rows.add(null,rows);else sh.getRange(`A${start}:O${end}`).values=rows;
 if(sh.getRange(`A${start}`).values[0][0]!=='traveler')throw new Error('Table append position differs from expected final row');
 for(let row=start;row<=end;row++){sh.getRange(`A${row}:O${row}`).copyFrom(sh.getRange(`A${last}:O${last}`),'all');sh.getRange(`A${row}:O${row}`).values=[rows[row-start]];sh.getRange(`A${row}:O${row}`).format.rowHeight=110;sh.getRange(`C${row}`).format.fill='#E8E8E8';}
 sh.getRange(`C8:C${end}`).dataValidation={rule:{type:'list',values:['烬契','雪线','树影（旧版）','树影（主魔法）','无字段']}};
 sh.getRange('A3').values=[[`${values.filter(r=>r[1]&&['怪物','魔法'].includes(r[3])).length+8}种卡牌（新增8种无字段）｜2026-10-22｜新增卡已实装于简化回合版`]];
 wb.recalculate();
 console.log((await wb.inspect({kind:'region',sheetId:sh.name,range:`A${start}:K${end}`,maxChars:2500,tableMaxCols:11})).ndjson);
 const outdir='outputs/card-catalog-20261022';await fs.mkdir(outdir,{recursive:true});
 for(const [range,name]of [[`A${start}:H${start+3}`,'stats'],[`H${start}:K${start+3}`,'effects'],[`H${start+4}:K${end}`,'effects2']]){const png=await wb.render({sheetName:sh.name,range,scale:1,format:'png'});await fs.writeFile(`${outdir}/neutral-${name}.png`,new Uint8Array(await png.arrayBuffer()));}
 const output=await SpreadsheetFile.exportXlsx(wb);await output.save(`${outdir}/行走异度-卡牌图鉴编辑表.xlsx`);
 console.log(`Appended rows ${start}-${end}; preserved original rows and sheets.`);
}
