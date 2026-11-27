import fs from 'node:fs/promises';
import path from 'node:path';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';

const [modules, mode]=process.argv.slice(2);
const require=createRequire(path.join(modules,'..','catalog-runtime.cjs'));
const {FileBlob,SpreadsheetFile}=await import(pathToFileURL(require.resolve('@oai/artifact-tool')).href);
const base='outputs/01a11742-065b-71e2-8714-b8d40d85af20/行走异度-卡牌图鉴编辑表-武装与赤脉战团';
const sheetName='卡牌编辑';
const load=async suffix=>SpreadsheetFile.importXlsx(await FileBlob.load(base+suffix+'.xlsx'));
if(mode==='insignia'||mode==='verify-insignia'){
 const wb=await load(mode==='insignia'?'-三张新武装已实装':'-战策军徽已实装');
 const sheet=wb.worksheets.getItem(sheetName);
 if(mode==='insignia'){
  const row=sheet.getRange('A91:O91').values[0];
  if(row[0]||row[2]!=='武装'||row[4]!==5||!row[8].includes('抽2张牌'))throw Error('Unexpected card at row 91');
  sheet.getRange('A91:B91').values=[['tacticalinsignia','战策军徽']];
  sheet.getRange('I91:J91').values=[[
   '①倒计时结束时可发动，选择1只攻击力至少为5的已登场怪物并绑定。此牌留场期间，该怪物每次主动攻击结算后，己方抽2张牌。',
   '②绑定的怪物离场或开始重新部署时，将此牌送入墓地。'
  ]];
  sheet.getRange('L91').values=[[0]];
  sheet.getRange('N91:O91').values=[['每一次出击，军徽上便多刻下一条阵线。','网页版已实装。由军徽控制者抽牌，攻击结算时即使没有造成伤害也能抽牌。']];
  const previous=(await load('-魔剑士盖放修订')).worksheets.getItem(sheetName);
  for(const address of ['J25','I82','J82','O82'])sheet.getRange(address).values=previous.getRange(address).values;
  const count=sheet.getRange('A8:A95').values.filter(([id])=>id).length;
  sheet.getRange('A3').values=[[`${count} 种卡牌 · 新增战策军徽`]];
  await (await SpreadsheetFile.exportXlsx(wb)).save('work/catalog-nov16/insignia-authored.xlsx');
 }else{
  const image=await wb.render({sheetName,range:'A91:O91',format:'png',scale:1});
  await fs.writeFile('work/catalog-nov16/insignia-rule.png',new Uint8Array(await image.arrayBuffer()));
 }
 process.exit(0);
}
if(mode==='breaker'||mode==='verify-breaker'){
 const wb=await load(mode==='breaker'?'-汲生刃修订':'-魔剑士盖放修订');
 if(mode==='breaker'){
  const sheet=wb.worksheets.getItem(sheetName);
  if(sheet.getRange('A25').values[0][0]!=='breaker')throw Error('Unexpected card at row 25');
  sheet.getRange('J25').values=[['②此牌已登场且下方没有魔法时，可从卡组盖放一张即时魔法。对方回合也可发动，每回合不限次数。']];
  wb.recalculate();
  await (await SpreadsheetFile.exportXlsx(wb)).save('work/catalog-nov16/breaker-authored.xlsx');
 }else{
  const image=await wb.render({sheetName,range:'H25:K25',format:'png',scale:1});
  await fs.writeFile('work/catalog-nov16/breaker-rule.png',new Uint8Array(await image.arrayBuffer()));
 }
 process.exit(0);
}
if(mode==='verify'||mode==='verify-siphon'){
 const wb=await load(mode==='verify-siphon'?'-汲生刃修订':'-三张新武装已实装');
 for(const [id,range] of [['names','A81:J87'],['notes','H81:O87']]){
  const image=await wb.render({sheetName,range,format:'png',scale:1});
  await fs.writeFile('work/catalog-nov16/three-arms-'+id+'.png',new Uint8Array(await image.arrayBuffer()));
 }
 process.exit(0);
}
const wb=await load('-增补四张兽人');
const original=(await load('-四张网页版已实装')).worksheets.getItem(sheetName);
const sheet=wb.worksheets.getItem(sheetName);
sheet.getRange('A3').values=[['84 种卡牌 · 新增汲生刃、决斗战旗与武装冠军']];
sheet.getRange('A5').values=original.getRange('A5').values;
for(const [target,previous] of [[81,81],[85,82],[86,83],[87,84]]){
 for(const col of ['I','J','O'])sheet.getRange(col+target).values=original.getRange(col+previous).values;
}
const limit=sheet.getRange('H81').values[0][0];
sheet.getRange('A82:O84').values=[
 ['siphonblade','汲生刃','武装','持续魔法',5,null,null,limit,
  '①倒计时结束时可发动，绑定1只已登场怪物。该怪物主动攻击结算后，己方角色回复等同于主目标实际损失生命的数值。',
  '②绑定的怪物离场、开始重新部署，或己方角色生命超过15点时，将此牌送入墓地。',
  null,0,null,'刃脊上的细槽会在每次命中后短暂亮起。','网页版已实装。可绑定任一侧怪物，无攻击力门槛。回血和15点生命检查均以汲生刃控制者的角色为准。'],
 ['challengebanner','决斗战旗','武装','持续魔法',5,null,null,limit,
  '①倒计时结束时可发动，绑定1只攻击力至少为5的已登场怪物。此牌留场期间，敌方宣告攻击时，只能选择受决斗战旗约束的怪物。',
  '②绑定的怪物离场或开始重新部署时，将此牌送入墓地。',
  null,0,null,'战旗被钉在阵前，上面的名字足够让对手举起武器。','网页版已实装。若有多只战旗目标，可择一攻击。仅限制新宣告的攻击。'],
 ['armschampion','武装冠军','武装','怪物',20,5,6,null,
  '①有「武装」持续魔法成功绑定此牌时，可从己方卡组选择1张「武装」持续魔法，在己方空余场格开始部署。',
  '②此牌将因致命伤害离场时，可将己方场上1张已完成部署的「武装」持续魔法送入墓地作为代价，使此牌留场并将生命恢复至1点。',
  null,0,null,'看台上的人只记得他的名字，铁匠们记得他换过的每一副甲。','网页版已实装。①按被选卡原部署时间计时。②在离场前结算，可支付绑定其他怪物的己方武装。']
];
wb.recalculate();
console.log((await wb.inspect({kind:'table',range:'卡牌编辑!A82:G84',tableMaxRows:3,tableMaxCols:7})).ndjson);
await (await SpreadsheetFile.exportXlsx(wb)).save('work/catalog-nov16/three-arms-authored.xlsx');
