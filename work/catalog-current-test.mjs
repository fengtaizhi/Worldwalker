import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {createRequire} from 'node:module';

const runtime = createRequire('C:/Users/30639/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/runtime.cjs');
const {Workbook, FileBlob, SpreadsheetFile} = runtime('@oai/artifact-tool');
const {embeddedString} = createRequire(import.meta.url)('./batch-playtest/player.cjs');
const input = 'outputs/行走异度-电脑开发版.html';
const output = 'outputs/行走异度-卡牌图鉴编辑表-测试版同步.xlsx';
const template = 'outputs/01a11742-065b-71e2-8714-b8d40d85af20/行走异度-卡牌图鉴编辑表-武装与赤脉战团-战策军徽已实装.xlsx';
const html = await fs.readFile(input,'utf8');
const duel = embeddedString(embeddedString(html,'const MAIN_HTML='),'const LOCALIZED_PAGES={"zh":');
const code = [...duel.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map(match=>match[1]).find(script=>script.includes('const CARDS='));
const realm = vm.createContext({});
vm.runInContext(code,realm);
const {CARDS, DEFAULT, Game} = realm.TimePact;
const game = new Game({bot:false});
const previous = await SpreadsheetFile.importXlsx(await FileBlob.load(template));
const source = previous.worksheets.getItem('卡牌编辑');
const [headers, ...oldRows] = source.getRange('A7:O95').values;
const old = new Map(oldRows.filter(r=>r[0]).map(r=>[r[0],r]));
const pending = oldRows.filter(r=>(r[0]||r[1]||r.slice(8,11).some(Boolean))&&!Object.hasOwn(CARDS,r[0]));
const factionNames = {garrison:'雪线',chronicle:'树影（旧版）',spellchronicle:'树影（主魔法）',neutral:'无字段',weave:'魔网',arms:'武装',warband:'赤脉战团'};

function split(text) {
 const matches = [...text.matchAll(/(?:^|(?<=[。\s；]))([①②③])(?![①②③各效果])/gu)];
 if (!matches.length) return ['',text,'',''];
 const parts = [text.slice(0,matches[0].index).trim(),'','',''];
 if (matches[0][1]!=='①' && parts[0] && !/^(同名|单卡|此牌名|此牌的|己方场上|持续魔法)/.test(parts[0])) {
  parts[1]=parts[0];parts[0]='';
 }
 for (const [i,m] of matches.entries()) {
  const n = '①②③'.indexOf(m[1])+1;
  parts[n] += text.slice(m.index,matches[i+1]?.index??text.length).trim();
 }
 assert.equal(parts.join('').replace(/\s/g,''),text.replace(/\s/g,''),text);
 return parts;
}

const keys = [...old.keys()].filter(key=>Object.hasOwn(CARDS,key));
const known = new Set(keys);
keys.push(...Object.keys(CARDS).filter(id=>!known.has(id)));
const rows = keys.map(id=>{
 const card = CARDS[id], before = old.get(id) || [];
 const faction = factionNames[card.faction] || (game.isEmberCard({key:id})?'烬契':'无字段');
 const kind = card.kind==='unit'?'怪物':card.duration||card.faction==='arms'?'持续魔法':'即时魔法';
 const effects = split(card.text);
 if (card.duration && !card.text.includes('持续'+card.duration+'秒')) {
  effects[0] = effects[0] ? '持续 '+card.duration+' 秒。'+effects[0] : '持续 '+card.duration+' 秒。';
 }
 return [id,card.name,faction,kind,card.deploy,card.atk??null,card.hp??null,...effects,
  DEFAULT.deckCounts[id]??0,card.legacyName||before[12]||null,card.lore||before[13]||null,
  before[14]||null];
});
assert.equal(rows.length,Object.keys(CARDS).length);
assert.equal(new Set(rows.map(r=>r[0])).size,rows.length);
const wb = Workbook.create();
const widths = [148,184,137,97,85,63,63,250,350,350,325,90,195,285,285];
function catalogue(name,title,subtitles,values,tableName) {
 const sheet=wb.worksheets.add(name), last=7+values.length;
 sheet.showGridLines=false;
 sheet.getRange('A2').values=[[title]];
 sheet.getRange('A3:A5').values=subtitles.map(text=>[text]);
 sheet.getRange(`A7:O${last}`).values=[headers,...values];
 const table=sheet.tables.add(`A7:O${last}`,true,tableName);
 table.showFilterButton=true;
 sheet.getRange(`A1:O${last}`).format.font={name:'Microsoft YaHei',size:11,color:'#1C2836'};
 sheet.getRange('A2').format.font={size:17,bold:true,color:'#23344A'};
 sheet.getRange('A2:O2').format.rowHeight=29;
 sheet.getRange('A3:O5').format.rowHeight=22;
 sheet.getRange('A3:O5').format.font={size:10,color:'#52647A'};
 sheet.getRange('A7:O7').format={fill:'#24354B',font:{bold:true,color:'#FFFFFF'},rowHeight:31,
  horizontalAlignment:'center',verticalAlignment:'center',wrapText:true};
 for(const [index,width] of widths.entries()) sheet.getRangeByIndexes(0,index,last,1).format.columnWidthPx=width;
 sheet.getRange(`A8:O${last}`).format.wrapText=true;
 sheet.getRange(`A8:O${last}`).format.verticalAlignment='top';
 for (const [index,row] of values.entries()) {
  const line=index+8;
  const height=Math.max(37,...row.map((value,column)=>{
   const lines=String(value??'').split('\n').reduce((count,text)=>count+Math.max(1,Math.ceil(
    [...text].reduce((width,char)=>width+(/[\u2E80-\uFFFF]/u.test(char)?15:8),0)/(widths[column]-15))),0);
   return 16*lines+12;
  }));
  const range=sheet.getRange(`A${line}:O${line}`);
  range.format.fill=index%2?'#F2F6FA':'#FFFFFF';
  range.format.rowHeight=height;
 }
 sheet.getRange(`E8:E${last}`).setNumberFormat('0.0');
 sheet.getRange(`F8:G${last}`).setNumberFormat('0');
 sheet.getRange(`L8:L${last}`).setNumberFormat('0');
 sheet.freezePanes.freezeRows(7);
 return sheet;
}
catalogue('卡牌编辑','行走异度 · 卡牌编辑表',[
 `${rows.length} 张实装卡 · 2026-11-24 · 来源：行走异度-电脑开发版.html`,
 '卡名、类别、部署、攻血、效果和预设张数按测试版同步。预设张数取引擎默认自定义卡组。',
 '通用限制列含持续秒数。背景及修改备注含旧表编辑资料。修改此表需另行实装。'
],rows,'CardCatalogue');
if (pending.length) catalogue('待实装草案','行走异度 · 旧图鉴草案',[
 `${pending.length} 条 · 保留上一版图鉴中的待实装记录`,
 '这一页保留原有数值、效果和备注，方便后续修改。',
 '来源：卡牌图鉴编辑表 · 战策军徽已实装'
],pending,'CardDrafts');
wb.recalculate();
for(const [sheetName,range,id] of [['卡牌编辑','A7:K12','current'],['卡牌编辑','H106:K111','new'],['待实装草案','A7:K11','drafts']]){
 if(sheetName==='待实装草案'&&!pending.length)continue;
 const image=await wb.render({sheetName,range,scale:.8,format:'png'});
 await fs.writeFile(`work/catalog-test-${id}.png`,new Uint8Array(await image.arrayBuffer()));
}
await (await SpreadsheetFile.exportXlsx(wb)).save(output);
const check = await SpreadsheetFile.importXlsx(await FileBlob.load(output));
const actual = check.worksheets.getItem('卡牌编辑').getRange(`A8:O${7+rows.length}`).values;
for (let i=0;i<actual.length;i++) for(let j=0;j<15;j++) assert.equal(actual[i][j]??'',rows[i][j]??'',`row ${i+8} col ${j+1}`);
console.log(JSON.stringify({live:rows.length,retained:keys.filter(k=>old.has(k)).length,drafts:pending.length,output}));
