import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {createRequire} from 'node:module';

const runtime = createRequire('C:/Users/30639/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/runtime.cjs');
const {Workbook, FileBlob, SpreadsheetFile} = runtime('@oai/artifact-tool');
const {embeddedString} = createRequire(import.meta.url)('./batch-playtest/player.cjs');
const read = path=>fs.readFile(path,'utf8');
const html = await read(process.argv[2] || 'outputs/行走异度-电脑开发版-长战役.html');
const page = embeddedString(embeddedString(html,'const MAIN_HTML='),'const LOCALIZED_PAGES={"zh":');
const source = [...page.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map(m=>m[1]).find(s=>s.includes('const CARDS='));
assert(source,'Missing card definitions');
const context = vm.createContext({});
vm.runInContext(source,context);
const {CARDS,Game} = context.TimePact;
const game = new Game({bot:false});
const files = ['ember','snowline','shadow-arms','weave-neutral','orbit','tide'];
const groups = await Promise.all(files.map(async file=>JSON.parse((await read(`work/fixed-packs-${file}.json`)).replace(/^\uFEFF/,''))));
const packs = groups.flat();
const roles = {garrison:'雪线',chronicle:'树影（旧版）',spellchronicle:'树影（主魔法）',neutral:'无字段',weave:'魔网',arms:'武装',warband:'赤脉战团',orbit:'星轨',tide:'潮位'};
const faction=id=>roles[CARDS[id].faction]||(game.isEmberCard({key:id})?'烬契':'无字段');
const restricted=new Set(['arms','warband','orbit','tide']);
const names = new Set(), ids = new Set(), recipes = new Set(), appearances = new Map();
for(const p of packs) {
 assert(['早期','中期','后期'].includes(p.tier),p.id);
 assert(p.id&&p.name&&p.theme&&p.combo&&p.risk,p.id);
 assert.equal(p.cards.length,6,p.id);
 const recipe=[...p.cards].sort().join(',');
 assert(!ids.has(p.id)&&!names.has(p.name)&&!recipes.has(recipe),p.id);
 ids.add(p.id);names.add(p.name);recipes.add(recipe);
 for(const id of p.cards) {
  assert(Object.hasOwn(CARDS,id),`${p.id}: ${id}`);
  assert.notEqual(id,'reprieve','Known battle-end crash');
  appearances.set(id,(appearances.get(id)||0)+1);
 }
 assert(p.cards.some(id=>CARDS[id].kind==='unit'),p.id);
}
assert(packs.length>0);
const chapter = ({cards}) => cards.some(id=>restricted.has(CARDS[id].faction))?'第二章／无尽':'第一章起／无尽';
const packRows = packs.map(p=>[p.name,p.theme,p.tier,chapter(p)+(p.requiresFullDeck?' · 领包可满编':''),...p.cards.map(id=>CARDS[id].name),p.combo,p.risk,p.id]);
const cardRows = [...appearances.keys()].sort((a,b)=>faction(a).localeCompare(faction(b),'zh')||CARDS[a].name.localeCompare(CARDS[b].name,'zh')).map(id=>{
 const d=CARDS[id];
 const type=d.kind==='unit'?'怪物':d.duration||d.faction==='arms'?'持续魔法':'即时魔法';
 return [d.name,faction(id),type,d.deploy,d.atk??null,d.hp??null,d.duration??(type==='持续魔法'?'不自然到期':null),d.text,appearances.get(id),id];
});
const wb = Workbook.create();
function addSheet(name, title, notes, headers, rows, widths, tableName) {
 const sh=wb.worksheets.add(name), last=7+rows.length, col=String.fromCharCode(64+headers.length);
 sh.showGridLines=false;
 sh.getRange('A2').values=[[title]];
 sh.getRange('A3:A5').values=notes.map(note=>[note]);
 sh.getRange(`A7:${col}${last}`).values=[headers,...rows];
 sh.tables.add(`A7:${col}${last}`,true,tableName).showFilterButton=true;
 sh.getRange(`A1:${col}${last}`).format.font={name:'Microsoft YaHei',size:11,color:'#202C39'};
 sh.getRange('A2').format.font={bold:true,size:19,color:'#24354B'};
 sh.getRange(`A2:${col}2`).format.rowHeight=30;
 sh.getRange(`A3:${col}5`).format.font={size:11,color:'#56687A'};
 sh.getRange(`A3:${col}5`).format.rowHeight=22;
 sh.getRange(`A7:${col}7`).format={fill:'#24354B',font:{bold:true,color:'#FFFFFF'},rowHeight:31,
  wrapText:true,horizontalAlignment:'center',verticalAlignment:'center'};
 sh.getRange(`A8:${col}${last}`).format.wrapText=true;
 sh.getRange(`A8:${col}${last}`).format.verticalAlignment='center';
 widths.forEach((width,i)=>{ sh.getRangeByIndexes(0,i,last,1).format.columnWidthPx=width; });
 for (const [i,row] of rows.entries()) {
  const range=sh.getRange(`A${i+8}:${col}${i+8}`);
  const lines=Math.max(...row.map((v,j)=>Math.ceil([...String(v??'')].reduce((n,ch)=>n+(/[\u2e80-\uffff]/u.test(ch)?15:8),0)/(widths[j]-14))));
  range.format.rowHeight=Math.max(34,lines*16+12);
  range.format.fill=i%2?'#F1F5F9':'#FFFFFF';
 }
 sh.freezePanes.freezeRows(7);
 return sh;
}
addSheet('固定卡包','行走异度 · 固定战后卡包',[
 `${packs.length} 个固定配方 · 每包 6 张 · 基于最新电脑测试版 · 2026-11-24`,
 '候选包可以随机出现，同名卡包的六张内容固定。重复卡位代表多份实体牌。',
 '战后与宝箱共用固定配方。武装与赤脉包在第二章和无尽出现。部分配方要求领包后能满编。'
],['卡包名称','主要打法','投放阶段','投放范围','卡位 1','卡位 2','卡位 3','卡位 4','卡位 5','卡位 6','下一战怎么用','试投放时注意','卡包 ID'],
 packRows,[215,182,87,176,151,151,151,151,151,151,420,390,247],'FixedPacks');
addSheet('包内卡牌','行走异度 · 包内卡牌速查',[
 `${cardRows.length} 种卡 · 对照游戏内现行卡面`,
 '总份数以整份固定配方表为范围，重复卡位分别计数。',
 '来源：行走异度-电脑开发版-长战役.html'
],['卡牌名称','字段','类型','部署（秒）','攻击','生命','持续（秒）','现行效果','卡包总份数','卡牌 ID'],
 cardRows,[180,160,110,93,58,58,108,690,108,200],'PackCardIndex').getRange(`D8:D${cardRows.length+7}`).setNumberFormat('0.0');
const manifest=JSON.parse(await read('work/desktop-dev/space-library.json'));
const output=process.argv[3] || manifest.files.find(file=>file.page==='cards'&&file.path.includes('固定卡包配方')&&file.path.endsWith('.xlsx')).path;
wb.recalculate();
for(const [sheetName,range,id] of [['固定卡包','A2:J12','main'],['固定卡包','J7:M14','combos'],['包内卡牌','A2:I13','reference']]) {
 const image=await wb.render({sheetName,range,scale:.75,format:'png'});
 await fs.writeFile(`work/fixed-packs-preview-${id}.png`,new Uint8Array(await image.arrayBuffer()));
}
await (await SpreadsheetFile.exportXlsx(wb)).save(output);
const verification=await SpreadsheetFile.importXlsx(await FileBlob.load(output));
for(const [name,rows,last] of [['固定卡包',packRows,'M'],['包内卡牌',cardRows,'J']]) {
 const actual=verification.worksheets.getItem(name).getRange(`A8:${last}${7+rows.length}`).values;
 for(const [i,row] of rows.entries()) for(const [j,value] of row.entries()) assert.equal(actual[i][j]??'',value??'',`${name} ${i+8}/${j+1}`);
}
console.log(JSON.stringify({packs:packs.length,distinct:cardRows.length,standard:packs.filter(p=>chapter(p).startsWith('第一章')).length,
 tiers:packs.reduce((counts,p)=>(counts[p.tier]=(counts[p.tier]||0)+1,counts),{}),output}));
