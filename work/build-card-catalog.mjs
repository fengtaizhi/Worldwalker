import fs from 'node:fs/promises';
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
const bundledRequire=createRequire('C:/Users/30639/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/runtime.cjs');
const {Workbook,SpreadsheetFile}=bundledRequire('@oai/artifact-tool');
const require=createRequire(import.meta.url);
const {CARDS,DEFAULT}=require('./time-pact-turnbased/dist/engine.js');
const rt=require('./time-pact-current-realtime/dist/engine.js');
assert.deepEqual(CARDS,rt.CARDS);
const wb=Workbook.create(),sh=wb.worksheets.add('卡牌编辑');
const headers=['卡牌ID','卡牌名称','所属卡组','类型','部署（秒）','攻击','生命','通用限制 / 说明','①效果','②效果','③效果','预设张数','原名称','背景描述','修改备注'];
function split(text){
 const hits=[...text.matchAll(/(?:^|(?<=。))\s*([①②③])(?=[^①②③各每])/g)];
 const effects=['','',''];let common=hits.length?text.slice(0,hits[0].index).trim():text;
 for(let i=0;i<hits.length;i++){const idx='①②③'.indexOf(hits[i][1]);effects[idx]=text.slice(hits[i].index,hits[i+1]?.index??text.length).trim();}
 if(!hits.length){effects[0]='①'+common;common='';}
 else if(common&&!/^(同名|单卡|己方场上|此牌)/.test(common)&&!effects[0]){effects[0]='①'+common;common='';}
 return [common,...effects];
}
const rows=Object.entries(CARDS).map(([id,c])=>{
 const faction={garrison:'雪线',chronicle:'树影（旧版）',spellchronicle:'树影（主魔法）'}[c.faction]||'烬契';
 const parts=split(c.text);assert(parts.join('').replaceAll('①','').replaceAll('②','').replaceAll('③','').replace(/\s/g,'')===c.text.replace(/[①②③\s]/g,''),id);
 return [id,c.name,faction,c.kind==='unit'?'怪物':'魔法',c.deploy,c.atk??null,c.hp??null,...parts,faction==='烬契'?DEFAULT.deckCounts[id]:5,c.legacyName||'',c.lore||'',''];
});
assert.equal(rows.length,30);
sh.showGridLines=false;sh.getRange('A2').values=[['行走异度 · 卡牌编辑表']];
sh.getRange('A3').values=[['30种卡牌（含6种树影旧版）｜2026-10-21｜来源：当前原型卡牌定义']];
sh.getRange('A4').values=[['可直接修改数值与效果，筛选所属卡组查看；表格修改不会自动同步游戏。']];
sh.getRange('A5').values=[['张数为对应预设卡组中的数量；魔法攻防留空。效果保留当前卡面文字，即时版行动时机以模式规则为准。']];
sh.getRange('A7:O37').values=[headers,...rows];
const table=sh.tables.add('A7:O37',true,'CardCatalogue');table.showFilterButton=true;
sh.getRange('A1:O37').format.font={name:'Arial',size:11,color:'#182435'};
sh.getRange('A2').format.font={size:16,bold:true};sh.getRange('A2:O2').format.rowHeight=28;
sh.getRange('A3:O5').format.font={size:11,color:'#596579'};sh.getRange('A3:O5').format.rowHeight=22;
sh.getRange('A7:O7').format={fill:'#24354B',font:{bold:true,color:'#FFFFFF'},rowHeight:34,wrapText:true,horizontalAlignment:'center',verticalAlignment:'center'};
const widths=[100,235,135,70,85,60,60,195,320,320,320,85,240,285,250];
for(let i=0;i<widths.length;i++)sh.getRangeByIndexes(0,i,37,1).format.columnWidthPx=widths[i];
sh.getRange('A8:O37').format.wrapText=true;sh.getRange('A8:O37').format.verticalAlignment='top';
for(let i=0;i<rows.length;i++){
 const row=i+8;const longest=Math.max(...rows[i].map((v,j)=>Math.ceil(String(v??'').length/(widths[j]/12))));
 sh.getRange(`A${row}:O${row}`).format.rowHeight=Math.max(76,longest*17+14);
 sh.getRange(`A${row}:O${row}`).format.fill=i%2?'#F3F6FA':'#FFFFFF';
 sh.getRange(`C${row}`).format.fill=rows[i][2]==='烬契'?'#FCE8DA':rows[i][2]==='雪线'?'#E3EDF8':'#EBE5F5';
}
sh.getRange('O8:O37').format.fill='#FFF4D7';sh.getRange('E8:E37').setNumberFormat('0.0');sh.getRange('F8:G37').setNumberFormat('0');sh.getRange('L8:L37').setNumberFormat('0');
sh.getRange('D8:D37').dataValidation={rule:{type:'list',values:['怪物','魔法']}};
sh.getRange('C8:C37').dataValidation={rule:{type:'list',values:['烬契','雪线','树影（旧版）','树影（主魔法）']}};
sh.freezePanes.freezeRows(7);sh.freezePanes.freezeColumns(2);
wb.recalculate();
console.log((await wb.inspect({kind:'region',sheetId:sh.name,range:'A7:H10',maxChars:1500,tableMaxCols:8})).ndjson);
await fs.mkdir('outputs/card-catalog-20261021',{recursive:true});
for(const [range,name]of [['A7:H11','stats'],['H7:K11','effects'],['H23:K25','long-effects']]){
 const png=await wb.render({sheetName:sh.name,range,scale:1,format:'png'});await fs.writeFile(`work/card-catalog-${name}.png`,new Uint8Array(await png.arrayBuffer()));
}
const out=await SpreadsheetFile.exportXlsx(wb);await out.save('outputs/card-catalog-20261021/行走异度-卡牌图鉴编辑表.xlsx');
console.log('Exported 30 cards, 15 columns; all effect text preserved; realtime definitions identical.');
