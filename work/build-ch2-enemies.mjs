import fs from 'node:fs/promises';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';

const runtime=createRequire('C:/Users/30639/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/runtime.cjs');
const {Workbook,FileBlob,SpreadsheetFile}=runtime('@oai/artifact-tool');
const {embeddedString}=createRequire(import.meta.url)('./batch-playtest/player.cjs');
const read=path=>fs.readFile(path,'utf8');
const load=async path=>JSON.parse((await read(path)).replace(/^\uFEFF/,''));
const battlebook=await read('outputs/行走异度-电脑开发版-长战役.html');
const page=embeddedString(embeddedString(battlebook,'const MAIN_HTML='),'const LOCALIZED_PAGES={"zh":');
const engine=[...page.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].find(m=>m[1].includes('const CARDS='))[1];
const realm=vm.createContext({});
vm.runInContext(engine,realm);
const {CARDS}=realm.TimePact;
const setup=await load('work/ch2-enemies-recommended.json');
const {sample,result}=await load('work/ch2-enemy-benchmark-all.json');
const aimed=await load('work/ch2-enemy-benchmark-profile.json');
const labels={battle:'普通战',elite:'精英战',boss:'首领战',time:'烬契',beat:'雪线',spellcontrol:'树影',warband:'赤脉／武装'};

function sum(rows){
 return rows.reduce((tot,row)=>({
  n:tot.n+row.win+row.loss+row.draw,
  wins:tot.wins+row.win,
  early:tot.early+row.earlyKo,
  timeout:tot.timeout+row.timeout,
  errors:tot.errors+(row.errors?.length||0)
 }),{n:0,wins:0,early:0,timeout:0,errors:0});
}
function baselineFor(entry){
 const tier=result.filter(row=>row.group==='base'&&row.tier===entry.tier);
 const sameFaction=tier.filter(row=>row.faction===entry.faction || row.id.startsWith('base:'+entry.faction+':'));
 return sum(sameFaction.length?sameFaction:tier);
}
const cardRows=[], listRows=[];
for(const p of setup){
 const tested=sum(result.filter(row=>row.id===p.id)), base=baselineFor(p);
 const intended=sum(aimed.result.filter(row=>row.id===p.id));
 assert(Object.keys(p.counts).every(id=>CARDS[id]),p.id);
 assert.equal(Object.values(p.counts).reduce((a,b)=>a+b,0),30,p.id);
 assert.equal(tested.n+tested.errors,4*sample,p.id);
 assert.equal(intended.n+intended.errors,4*aimed.sample,p.id);
 listRows.push([p.id,p.name,labels[p.faction],labels[p.tier],p.location,p.hp,
  tested.wins/tested.n,base.wins/base.n,intended.wins/intended.n,intended.early,p.plan,p.counter,p.note]);
 for(const [id,count] of Object.entries(p.counts)){
  const d=CARDS[id];
  cardRows.push([p.id,p.name,d.name,count,d.kind==='unit'?'怪物':d.duration||d.indefinite?'持续魔法':'即时魔法',
   d.deploy,d.atk??null,d.hp??null,id,d.text]);
 }
}
const chosen=new Set(setup.map(p=>p.id));
const details=[...result.filter(r=>r.group==='base'||chosen.has(r.id)).map(row=>['36 生命对照',row]),
 ...aimed.result.filter(r=>chosen.has(r.id)).map(row=>['建议生命验证',row])].map(([mode,row])=>[
  mode,row.id,row.name,labels[row.tier],row.player,row.win,row.loss,row.draw,row.timeout,row.earlyKo,
  Object.entries(row.proc).filter(([,n])=>n>0).sort((a,b)=>b[1]-a[1]).slice(0,6).map(([k,n])=>k+' ×'+n).join('，'),
  row.errors?.map(e=>`种子 ${e.seed} · ${e.seconds}秒 · ${e.error}`).join('；')||null
 ]);
const wb=Workbook.create();
function addSheet(name,title,notes,headers,rows,widths,tableName){
 const sheet=wb.worksheets.add(name),last=7+rows.length,col=String.fromCharCode(64+headers.length);
 sheet.showGridLines=false;
 sheet.getRange('A2').values=[[title]];
 sheet.getRange('A3:A5').values=notes.map(note=>[note]);
 sheet.getRange(`A7:${col}${last}`).values=[headers,...rows];
 sheet.tables.add(`A7:${col}${last}`,true,tableName).showFilterButton=true;
 sheet.getRange(`A1:${col}${last}`).format.font={name:'Microsoft YaHei',size:10,color:'#203043'};
 sheet.getRange('A2').format.font={bold:true,size:18,color:'#203447'};
 sheet.getRange('A2').format.rowHeight=32;
 sheet.getRange('A3:A5').format.rowHeight=22;
 sheet.getRange(`A7:${col}7`).format={fill:'#24354B',font:{bold:true,color:'#FFFFFF'},rowHeight:34,
  wrapText:true,horizontalAlignment:'center',verticalAlignment:'center'};
 sheet.getRange(`A8:${col}${last}`).format.wrapText=true;
 sheet.getRange(`A8:${col}${last}`).format.verticalAlignment='center';
 widths.forEach((width,i)=>{sheet.getRangeByIndexes(0,i,last,1).format.columnWidthPx=width;});
 for(const [i,row] of rows.entries()){
  const range=sheet.getRange(`A${i+8}:${col}${i+8}`);
  const lines=Math.max(...row.map((v,j)=>Math.ceil([...String(v??'')].reduce((n,c)=>n+(/[\u2e80-\uffff]/u.test(c)?15:8),0)/(widths[j]-14))));
  range.format.rowHeight=Math.max(30,lines*16+9);
  range.format.fill=i%2?'#F2F6FA':'#FFFFFF';
 }
 sheet.freezePanes.freezeRows(7);
 return sheet;
}
addSheet('遭遇总览','行走异度 · 第二章敌人构筑',[
 `2026-11-24 · 当前测试版实装牌 · ${setup.length} 套候选 · 每套 30 张`,
 `同血测试：玩家与敌人各 36 生命；4 种玩家构筑，每种 ${sample} 个种子。胜率是玩家视角，越低越难。`,
 '第一章取同阵营同档均值；武装取全阵营同档。已知崩溃构筑及异常中断局不计入胜率，见对照明细。'
],['敌人 ID','名称','阵营','定位','建议出现位置','建议敌人生命','同血玩家胜率','第一章同档','建议生命玩家胜率','45 秒内玩家败场','敌人怎么打','玩家怎么拆','投放备注'],
 listRows,[212,205,100,85,176,93,100,100,115,100,345,320,310],'EncounterList').getRange(`G8:I${listRows.length+7}`).setNumberFormat('0.0%');
const deckSheet=addSheet('完整构筑','行走异度 · 第二章敌人完整牌表',[
 '按敌人名称筛选即可看到一整套。张数可编辑。',
 '卡牌数值取当前电脑测试版，攻血空白代表魔法。',
 '装备门槛、登场条件与回手限制以游戏实际结算为准。'
],['敌人 ID','敌人牌组','卡牌名称','张数','类型','部署（秒）','攻击','生命','卡牌 ID','现行效果'],
 cardRows,[210,205,168,65,101,94,62,62,181,650],'EnemyCards');
deckSheet.getRange(`D8:D${cardRows.length+7}`).format.fill='#FFF3D9';
addSheet('对照明细','行走异度 · 双 AI 对照明细',[
 '同一档下，两种构筑之间沿用同一组洗牌种子。双方使用当前电脑测试版 AI。',
 '玩家四套为魔网调时、雪线换防、烬契送墓及混轴满编，开局无固定手牌；玩家生命 36，带基础遗物。',
 '效果代码计的是「至少结算过一次的对局数」，不是总发动次数。AI 结果可发现偏弱构筑及交互风险，真人难度仍需试玩。'
],['对照方式','敌人 ID','敌人名称','定位','玩家构筑','玩家胜','玩家负','平局','超时','早败','部分敌方效果结算','异常中断'],
 details,[135,205,198,86,120,70,70,66,70,70,490,340],'EncounterTests');
wb.recalculate();
for(const [sheetName,range,id] of [['遭遇总览','A2:J13','summary'],['遭遇总览','J7:M14','plans'],['完整构筑','B7:J14','decks'],['对照明细','A2:J13','tests']]){
 const preview=await wb.render({sheetName,range,scale:.8,format:'png'});
 await fs.writeFile(`work/ch2-enemies-preview-${id}.png`,new Uint8Array(await preview.arrayBuffer()));
}
const out='outputs/行走异度-第二章敌人构筑与难度测试.xlsx';
await (await SpreadsheetFile.exportXlsx(wb)).save(out);
const reopened=await SpreadsheetFile.importXlsx(await FileBlob.load(out));
for(const [name,end,rows] of [['遭遇总览','M',listRows],['完整构筑','J',cardRows],['对照明细','L',details]]){
 const actual=reopened.worksheets.getItem(name).getRange(`A8:${end}${7+rows.length}`).values;
 rows.forEach((row,i)=>row.forEach((v,j)=>assert.equal(actual[i][j]??'',v??'',`${name} ${i+8} ${j+1}`)));
}
console.log(out,listRows.map(r=>[r[1],r[6],r[7],r[8],r[9]]));
