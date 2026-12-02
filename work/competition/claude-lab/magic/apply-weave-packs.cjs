// Write the 2026-11-29 魔网/中立 pack recomposition into work/fixed-packs-weave-neutral.json (cards, combo, risk).
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const file = path.resolve(__dirname, '../../../fixed-packs-weave-neutral.json');
const packs = JSON.parse(fs.readFileSync(file, 'utf8').replace(/^﻿/, ''));
const cards = Object.fromEntries(require('./weave-packs-new.json').map(p => [p.id, p.cards]));
const TEXT = {
  'mesh-first-aid': ['载体或构体先挡直攻，初生结点登场补牌；并线工在两张牌同时部署时抽牌，留页的信差整理牌顶。缝合把掉的生命补回来。', '保守路线，只留一张缝合；满血时缝合收益会下降。'],
  'mesh-quickstart': ['两种早到的怪物都能加速；先确定让构体提前挡刀，还是让结点提前补牌。并线工把同时部署的两张变成抽牌，载体负责前排。', '幼灵只留一张；并线工需要场上同时有两张以上在部署。'],
  'mesh-pulse': ['先用脉冲压低血怪或清理阻挡，结点再接战。微灵或日晷有机会把正卡在回合末的脉冲或结点提前；信差整理牌顶找下一张。', '适合对付散铺；脉冲只剩一张，需要精确指定目标时会自动选最低血目标。'],
  'mesh-return': ['构体已就绪时，一张赶不及的怪物还能转成回血。结种可回收墓地的构体，拾遗行者把低攻怪物置底并回血；重织与契约在窗口不足时仍有结算分支。', '优先正常部署。被除外的收益仅作补救，勿把无名碑当成直接回手。'],
  'mesh-shape': ['把载体、结点或结种提前送进场，先拿回复、抽牌或回收，再利用临时留场窗口。候场替身在敌方攻击时改写目标，并线工补足多线部署。', '借形只剩一张；回到手里的怪物要重新安排部署。'],
  'neutral-courier': ['信使押上一张暂时不用的牌，旅人或微灵帮它赶到；有被除外风险时用撤离止损。载体可以先独立上场，信差整理牌顶。', '信使离场时仍在下方的牌会送墓，别押本回合必须使用的牌。'],
  'neutral-watchline': ['先布钉路让下一轮攻击带伤，载体拖住战线，候场替身在敌方攻击时接下关键一击；攻击过的敌怪可以用战后追捕处理，其余目标交给断章冲击。', '钉路只在攻击途中出伤；追捕要等目标真正完成过攻击。'],
  'neutral-sinkline': ['踏雪斥候和载体先交战把敌怪打成伤员，共沉线只破坏敌方伤员；构体先用护盾吸收伤害，拾遗行者回收低攻怪物。', '两张共沉线提高见牌率；敌方怪物满血时共沉线没有目标。'],
  'neutral_understudy_relay': ['让已登场的魔剑士在对方回合盖放满编紧急出库。若牌顶六张有候场替身，从空格让它以3秒开始部署；攻击预告出现后用替身改写攻击目标。信差可先理牌顶，并线工在多线部署时补牌，锚定构体可在替身后来被除外时为角色回血。', '拿完可满编才出这包。出库要求该场以满编开局，并有空格及合法牌顶目标。替身已在手中就不能用这条链路。'],
  'neutral_final_watch': ['用载体和缝合找回血差，将断后卫兵部署到敌方威胁正对的格子；记忆结种回收倒下的怪物。必要时用立刻放弃阵地让双方对位怪物回手，触发卫兵回血。先判断能守住领先，再安排终刻裁决结算。', '比较的是本场累计5分钟时的当前生命。落后时使用裁决可能替对方收尾，同血会平局。'],
  'neutral_wayfarer_return': ['从场上送墓的拾遗行者可以补牌，记忆易货也能先把低基础攻击怪物送墓。另一只行者登场后可将墓地低攻怪置底并回血；续脉医者的墓地检索可以再从牌组找回那张怪物。灰盾与载体独立稳场。', '墓地没有基础攻击不超过2的怪物时，行者的回收不会生效。两只行者共享各自编号效果的同名每回合限制。'],
  'weave_parallel_lines': ['并线工在两张以上部署中时抽牌，并在每次部署完成时累积护盾；牵丝微灵加速、载体挡前排、初生结点补牌，信差整理牌顶。', '并线工需要宽场；牌组太薄时抽不到第二张部署中的牌。护盾每回合只加一次。'],
};
let n = 0;
for (const p of packs) {
  if (!TEXT[p.id]) continue;
  p.cards = cards[p.id]; [p.combo, p.risk] = TEXT[p.id]; n++;
}
if (n !== Object.keys(TEXT).length) throw Error('updated ' + n);
fs.writeFileSync(file, JSON.stringify(packs, null, 2) + '\n');
console.log('updated', n, 'packs');
