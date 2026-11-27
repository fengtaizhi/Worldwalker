import fs from 'node:fs/promises';
import path from 'node:path';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';

const [modules, mode] = process.argv.slice(2);
const load = createRequire(path.join(modules, '..', 'catalog-runtime.cjs'));
const {FileBlob, SpreadsheetFile} = await import(pathToFileURL(load.resolve('@oai/artifact-tool')).href);
const dir = 'outputs/card-catalog-20261109';
const input = path.join(dir, '行走异度-卡牌图鉴编辑表-已补齐.xlsx');
const wb = await SpreadsheetFile.importXlsx(await FileBlob.load(input));
const title = '卡牌编辑';
const sheet = wb.worksheets.getItem(title);
const stage = 'work/catalog-nov16';
await fs.mkdir(stage, {recursive:true});

async function render(name, range) {
  const image = await wb.render({sheetName:title, range, scale:1, format:'png'});
  await fs.writeFile(path.join(stage, name + '.png'), new Uint8Array(await image.arrayBuffer()));
}
if (mode === 'preview') {
  await render('before', 'A79:J87');
  process.exit(0);
}
if (mode === 'verify') {
  const final = path.join('outputs/01a11742-065b-71e2-8714-b8d40d85af20','行走异度-卡牌图鉴编辑表-武装与赤脉战团.xlsx');
  const review = await SpreadsheetFile.importXlsx(await FileBlob.load(final));
  for (const [name, range] of [['final-cards','A81:J87'], ['final-effects','H81:O87'], ['final-overview','A2:J9'], ['final-reconstruct','A68:J70']]) {
    const image = await review.render({sheetName:title, range, scale:1, format:'png'});
    await fs.writeFile(path.join(stage, name + '.png'), new Uint8Array(await image.arrayBuffer()));
  }
  process.exit(0);
}

const cards = {
  69: ['reconstruct','重构','无字段','即时魔法',20,null,null,'此牌名的①效果每回合只能使用一次。','①倒计时结束时发动。从己方墓地选择尽可能多的本回合进入墓地的怪物，在己方空余场格重新部署。',null,null,0,null,'散落的残响还能拼回原来的形状。','新增草案。按原部署时间重新计时。若空格不足，由发动者选择要重新部署的怪物。'],
  81: ['temperedsteelblade','百炼钢剑','武装','持续魔法',5,null,null,'持续时间无限。倒计时结束后，若①未成功指定目标，将此牌送入墓地。','①倒计时结束时可发动。选择1只已登场且攻击力至少为5的怪物。只要此牌留场，该怪物主动攻击造成伤害时，额外造成2点伤害。','②①所选怪物离场时，将此牌送入墓地。',null,0,null,'每一道锻痕都记录着一次回炉。','新增草案。攻击力门槛在选定目标时检查。'],
  82: ['temperedsteelshield','百炼钢盾','武装','持续魔法',5,null,null,'持续时间无限。倒计时结束后，若①未成功指定目标，将此牌送入墓地。','①倒计时结束时可发动。选择1只已登场且攻击力至少为5的怪物。只要此牌留场，该怪物作为攻击目标受到的攻击伤害减少1点，最低为0。','②①所选怪物离场时，将此牌送入墓地。',null,0,null,'盾缘的凹痕没被敲平，修盾人说那能提醒持盾者上一击从哪来。','新增草案。减伤适用于作为攻击目标受到的战斗伤害。'],
  83: ['bloodkindlevanguard','燃脉先锋','赤脉战团','怪物',5,2,3,'此牌的①②效果每回合各只能使用一次。','①此牌已登场时，可支付己方角色6点生命发动。此牌的攻击力增加3点。','②此牌已登场且实际受到伤害后，可支付己方角色1点生命发动。此牌的攻击力增加2点。',null,0,null,'先锋会先点燃血脉，让身后的战友找到突破口。','新增草案。②在受伤后结算，需此牌仍在场。'],
  84: ['brokencragguard','断岩护卫','赤脉战团','怪物',7,3,5,'此牌的①②效果每回合各只能使用一次。','①此牌已登场时，可支付己方角色3点生命发动。此牌的攻击力增加2点。','②己方「武装」持续魔法成功选定此牌时，此牌获得2点护盾。',null,0,null,'断岩隘口狭窄，足够他把撤离的队伍护在身后。','新增草案。此行原仅填写类型，7秒、3攻、5生命及两项效果为本次补拟。'],
  85: ['warbandsupport','支援','赤脉战团','即时魔法',10,null,null,null,'①倒计时结束时可发动。从己方卡组选择1张怪物卡，加入手牌。',null,null,0,null,'号声传过山道，散开的队伍开始回拢。','新增草案。检索目标不限字段。'],
  86: ['eliteorccommander','精英兽人指挥官','赤脉战团','怪物',20,5,4,null,'①此牌已登场时，可支付己方角色6点生命发动。此牌的攻击力增加3点。','②按此牌本次登场期间①成功发动的次数，依次获得以下效果，已获得的效果累积保留。\n第1次：此牌当前与最大生命各增加3点。\n第2次：此牌此后每3秒回复1点生命。\n第3次：此牌此后每3秒对所有已登场的敌方怪物造成1点伤害。',null,0,'精英兽人指挥','他要决定把最后一段可燃的血脉留给撤离，还是用来反击。','新增草案。三个阶段各解锁一次。离场后清空阶段计数与周期效果。'],
  87: ['armstothefront','武装上阵','武装','即时魔法',20,null,null,'场上有已登场且攻击力至少为5的怪物时，才可从手牌部署此牌。','①倒计时结束时发动。从己方卡组选择尽可能多的「武装」持续魔法，在己方空余场格开始部署。',null,null,0,null,'搬上阵线的剑和盾，很快就得找到能用它们的人。','新增草案。场上门槛在开始部署此牌时检查。由发动者选择要部署的武装，按各自部署时间计时。'],
};

for (const [row, data] of Object.entries(cards)) {
  sheet.getRange('A'+row+':O'+row).values = [data];
}
const cardCount = sheet.getRange('A8:A87').values.filter(([id]) => typeof id === 'string' && id.trim()).length;
sheet.getRange('A3').values = [[cardCount + ' 种卡牌 · 本次新增 8 张设计草案 · 武装与赤脉战团']];
sheet.getRange('C7').values = [['所属卡组 / 字段']];
sheet.getRange('A81:O87').format.wrapText = true;
sheet.getRange('A81:O87').format.rowHeight = 91;
sheet.getRange('A86:O86').format.rowHeight = 135;
sheet.getRange('E81:E87').setNumberFormat('0.0');
sheet.getRange('F81:G87').setNumberFormat('0');
sheet.getRange('L81:L87').setNumberFormat('0');
wb.recalculate();
const errors = await wb.inspect({kind:'match',searchTerm:'#REF!|#DIV/0!|#VALUE!|#NAME\\?|#N/A|#NUM!|#NULL!|#SPILL!|#CALC!',options:{useRegex:true,maxResults:20}});
console.log(errors.ndjson);
await render('after', 'A81:J87');
await render('reference-text', 'H81:O87');
await (await SpreadsheetFile.exportXlsx(wb)).save(path.join(stage, 'artifact-edits.xlsx'));
