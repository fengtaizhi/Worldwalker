import fs from 'node:fs/promises';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

const [modules, mode] = process.argv.slice(2);
const resolve = createRequire(path.join(modules, '..', 'catalog-runtime.cjs'));
const { FileBlob, SpreadsheetFile } = await import(pathToFileURL(resolve.resolve('@oai/artifact-tool')).href);
const dir = 'outputs/01a11742-065b-71e2-8714-b8d40d85af20';
const stage = 'work/catalog-nov16';
const base = '行走异度-卡牌图鉴编辑表-武装与赤脉战团';
const sheetName = '卡牌编辑';
const load = async file => SpreadsheetFile.importXlsx(await FileBlob.load(path.join(dir, file)));

if (mode === 'verify') {
  const final = await load(base + '-增补四张兽人.xlsx');
  for (const [id, range] of [['cards', 'A88:J91'], ['notes', 'I88:O91']]) {
    const preview = await final.render({sheetName, range, scale:1, format:'png'});
    await fs.writeFile(path.join(stage, 'orcs-' + id + '.png'), new Uint8Array(await preview.arrayBuffer()));
  }
  process.exit(0);
}

const wb = await load(base + '.xlsx');
const sheet = wb.worksheets.getItem(sheetName);
const cards = [
  {
    id:'siegeveteran', name:'摧城老兵', stats:[11,4,5], cost:4, gain:3,
    limit:'此牌的①②效果每回合各只能使用一次。',
    effect:'②此牌本回合发动过①时，若其攻击使主目标送入墓地，将该次攻击超过主目标受击前剩余护盾与生命之和的伤害给予敌方角色。',
    lore:'碰上守城的队伍，他总先问谁站在最前面。',
    notes:'新增草案。溢出伤害未设上限，只按对主目标的攻击伤害计算。'
  },
  {
    id:'lineaxeman', name:'裂阵斧手', stats:[9,3,5], cost:3, gain:3,
    limit:'此牌的①效果每回合只能使用一次。',
    effect:'②此牌攻击力至少为6时，若其攻击并对敌方怪物实际造成伤害，同时对主目标左侧紧邻场格内的已登场敌方怪物造成2点伤害。',
    lore:'斧锋越过第一面盾时，第二面盾才听见风声。',
    notes:'新增草案。左侧空格不跳过，只有主目标参与互伤。'
  },
  {
    id:'ranklancer', name:'折阵长枪兵', stats:[10,4,4], cost:3, gain:2,
    limit:'此牌的①效果每回合只能使用一次。',
    effect:'②此牌本回合发动过①时，若其攻击使一只敌方怪物送入墓地且此牌仍在场，使此牌当前剩余攻击冷却减少2秒。',
    lore:'枪尖收回得够快，敌人就来不及把缺口补上。',
    notes:'新增草案。②无每回合次数限制。满足条件的每次击杀均可触发。'
  },
  {
    id:'riftchampion', name:'裂谷冠军', stats:[18,5,6], cost:6, gain:4,
    limit:'此牌的①效果每回合只能使用一次。',
    effect:'②此牌发动①后，本回合的下一次攻击若使主目标怪物送入墓地，可选择另一只已登场的敌方怪物，对其造成3点伤害。',
    third:'③若②使所选择的怪物送入墓地，使此牌当前剩余攻击冷却减少3秒。',
    lore:'裂谷里传回第二声闷响时，战斗才算结束。',
    notes:'新增草案。②在①后的下一次攻击检查是否击杀主目标，窗口只持续到本回合结束。'
  }
];
sheet.getRange('A88:O91').values = cards.map(card => [
  card.id, card.name, '赤脉战团', '怪物', ...card.stats, card.limit,
  `①此牌已登场时，可支付己方角色${card.cost}点生命发动。此牌的攻击力增加${card.gain}点。`,
  card.effect, card.third ?? null, 0, null, card.lore, card.notes
]);
const count = sheet.getRange('A8:A91').values.filter(([id]) => typeof id === 'string' && id.trim()).length;
sheet.getRange('A3').values = [[`${count} 种卡牌 · 新增 4 张赤脉战团怪物`]];
wb.recalculate();
const check = await wb.inspect({kind:'table', range:'卡牌编辑!A88:H91', tableMaxRows:4, tableMaxCols:8});
console.log(check.ndjson);
await (await SpreadsheetFile.exportXlsx(wb)).save(path.join(stage, 'orcs-authored.xlsx'));
