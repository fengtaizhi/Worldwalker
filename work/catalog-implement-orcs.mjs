import fs from 'node:fs/promises';
import path from 'node:path';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';

const [modules, mode]=process.argv.slice(2);
const require=createRequire(path.join(modules,'..','catalog-runtime.cjs'));
const {FileBlob,SpreadsheetFile}=await import(pathToFileURL(require.resolve('@oai/artifact-tool')).href);
const dir='outputs/01a11742-065b-71e2-8714-b8d40d85af20';
const finalName='行走异度-卡牌图鉴编辑表-武装与赤脉战团-四张网页版已实装.xlsx';
const sourceName='行走异度-卡牌图鉴编辑表-武装与赤脉战团-增补四张兽人.xlsx';
const wb=await SpreadsheetFile.importXlsx(await FileBlob.load(path.join(dir,mode==='verify'?finalName:sourceName)));
const sheetName='卡牌编辑';
if(mode==='verify'){
 const png=await wb.render({sheetName,range:'H81:O84',format:'png',scale:1});
 await fs.writeFile('work/catalog-nov16/implement-orcs.png',new Uint8Array(await png.arrayBuffer()));
 process.exit(0);
}
const sheet=wb.worksheets.getItem(sheetName);
sheet.getRange('A3').values=[['81 种卡牌 · 第81–84行已实装于网页版']];
sheet.getRange('A5').values=[['即时魔法倒计时结束后结算并送墓，持续魔法可在部署完成后留场。盖放魔法跨回合独立计时。只有已登场怪物能挡直攻。部署中的怪物默认不能成为魔法目标，牌面明确允许时除外。']];
sheet.getRange('I81').values=[['①倒计时结束时可发动。选择1只攻击力至少为5的已登场怪物并绑定。此牌留场期间，该怪物主动攻击造成伤害时，额外造成2点伤害。']];
sheet.getRange('I82').values=[['①倒计时结束时可发动。选择1只攻击力至少为5的已登场怪物并绑定。此牌留场期间，该怪物作为攻击目标受到的攻击伤害减少1点，最低为0。']];
sheet.getRange('J81:J82').values=[['②绑定的怪物离场或开始重新部署时，将此牌送入墓地。'],['②绑定的怪物离场或开始重新部署时，将此牌送入墓地。']];
sheet.getRange('O81:O84').values=[
 ['网页版已实装。5攻门槛在绑定时检查。反击不附带剑的额外伤害。'],
 ['网页版已实装。只减主动攻击命中绑定怪物的伤害。'],
 ['网页版已实装。受伤后必须存活才可发动②。支付生命后己方角色至少保留1点生命。'],
 ['网页版已实装。己方武装绑定后获得2点本回合护盾。支付生命后己方角色至少保留1点生命。']
];
sheet.getRange('J84').values=[['②己方「武装」持续魔法成功绑定此牌时，此牌获得2点护盾，持续至本回合结束。']];
wb.recalculate();
const check=await wb.inspect({kind:'table',range:'卡牌编辑!I81:J84',tableMaxRows:4,tableMaxCols:2});
console.log(check.ndjson);
await (await SpreadsheetFile.exportXlsx(wb)).save('work/catalog-nov16/implemented-authored.xlsx');
