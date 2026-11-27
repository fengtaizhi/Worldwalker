import fs from 'node:fs/promises';
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
const require=createRequire(process.execPath.replace(/[/\\]bin[/\\]node\.exe$/i,'/runtime.cjs'));
const {FileBlob,SpreadsheetFile}=require('@oai/artifact-tool');
const source='outputs/card-catalog-20261109/行走异度-卡牌图鉴编辑表.xlsx';
const wb=await SpreadsheetFile.importXlsx(await FileBlob.load(source));
const sh=wb.worksheets.getItem('卡牌编辑');
async function preview(file){
 const img=await wb.render({sheetName:sh.name,range:'A63:I66',scale:1,format:'png'});
 await fs.writeFile('work/'+file,new Uint8Array(await img.arrayBuffer()));
}
if(process.argv.includes('--before')){
 await preview('inscriptions-before.png');
 process.exit(0);
}
const specs=JSON.parse(await fs.readFile('work/desktop-dev/inscription-cards.json','utf8'));
const emptyCells=JSON.parse(await fs.readFile('work/inscription-catalog-empty-cells.json','utf8'));
for(const address of emptyCells)sh.getRange(address).values=[[null]];
const draft=sh.getRange('A63:I66').values;
for(const [i,[id,spec]] of Object.entries(specs).entries()){
 const row=63+i;
 assert(!draft[i][0]&&!draft[i][1]&&draft[i][3]==='即时魔法'&&draft[i][4]===5&&draft[i][8]);
 sh.getRange('A'+row+':C'+row).values=[[id,spec.names[0],'无字段']];
 sh.getRange('I'+row).values=[[spec.texts[0]]];
 sh.getRange('L'+row).values=[[0]];
 sh.getRange('A'+row+':O'+row).format.rowHeight=74;
}
sh.getRange('A3').values=[['68 种卡牌 · 2026-11-09 · 与电脑网页开发版核对']];
sh.getRange('A7:A77').format.columnWidth=23;
wb.recalculate();
const check=await wb.inspect({kind:'region',sheetId:sh.name,range:'A63:I66',maxChars:1400});
console.log(check.ndjson);
await preview('inscriptions-after.png');
await (await SpreadsheetFile.exportXlsx(wb)).save('outputs/card-catalog-20261109/行走异度-卡牌图鉴编辑表-四张刻印.xlsx');
