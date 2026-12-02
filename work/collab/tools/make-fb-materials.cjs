// Build the materials for FB-001 (feedback optimisation): surprising rule events in the engine log, card texts with
// hidden or reactive effects, and the owner's lost battle as a timeline. Output: work/collab/materials/FB-001-*.md
//   node work/collab/tools/make-fb-materials.cjs
'use strict';
const fs = require('node:fs'), path = require('node:path');
const ROOT = path.resolve(__dirname, '../../..');                       // .../new-chat
const OUT = path.resolve(__dirname, '../materials');
fs.mkdirSync(OUT, { recursive: true });
const engine = fs.readFileSync(path.join(ROOT, 'work/competition/claude-lab/playbook/engine-now.js'), 'utf8').split('\n');
const cards = JSON.parse(fs.readFileSync(path.join(ROOT, 'work/competition/claude-lab/playbook/cards-now.json'), 'utf8')).cards;

// 1. Log lines that announce something the player may not expect.
const KEY = /不能|无法|除外|伏期|代替|改为|免疫|为0|降为0|取消|侦察|封攻|封存|超时|结算未完成|阻止|无效|失败|拦截|响应|推迟|延迟|回手|返回手牌|强制|护誓|宣言|承受|改向|送墓|裁决|时限|手牌已满/;
const rows = [];
engine.forEach((line, i) => {
  for (const m of line.matchAll(/(?:this|game|g)\.log\(([^;]{0,220})/g)) {
    const text = m[1];
    rows.push(`- L${i + 1}${KEY.test(text) ? ' ★' : ''}: \`${text.replace(/`/g, "'").slice(0, 200)}\``);
  }
});
fs.writeFileSync(path.join(OUT, 'FB-001-引擎日志.md'), `# 战斗引擎的全部日志调用（${rows.length} 条）\n\n来源：当前开发版战斗引擎导出 \`work/competition/claude-lab/playbook/engine-now.js\`，Lxxx 为该文件行号。日志是玩家在“战斗记录”里能看到的文字；代码里拼接的部分照原样保留，tr(中文, 英文) 是双语文本。★ = 含“不能、无法、除外、伏期、代替、改为、免疫、取消、侦察、封、超时、响应、回手、强制、宣言”等关键词，优先看。\n\n${rows.join('\n')}\n`);

// 2. Card texts with reactive, hidden, delayed or rule-bending effects.
const CK = /对方回合|对方.{0,6}时|响应|攻击宣言|伏期|代替|改为攻击|代为承受|伤害为0|伤害.{0,4}0|无法|不能|除外|延迟|推迟|[+＋−-]\s?\d+\s?秒|部署时间|回合结束|自然到期|封存|回手|强制|无效/;
const crows = Object.entries(cards).filter(([, c]) => CK.test(c.text || '')).map(([k, c]) => `| ${k} | ${c.name} | ${c.kind === 'unit' ? '怪物' : '魔法'} | ${(c.text || '').replace(/\|/g, '｜').replace(/\n/g, ' ')} |`);
fs.writeFileSync(path.join(OUT, 'FB-001-相关卡牌.md'), `# 有响应、隐藏、延迟或改变规则效果的卡牌（${crows.length} 张）\n\n来源：当前开发版卡牌数据 \`cards-now.json\`。\n\n| key | 名称 | 类型 | 规则文字 |\n| --- | --- | --- | --- |\n${crows.join('\n')}\n`);

// 3. The owner's lost battle (route_11_2) as a timeline.
const recFile = process.argv[2] || 'C:/Users/30639/Downloads/worldwalker-recent-battles-2026-11-29-23-11-48.json';
if (fs.existsSync(recFile)) {
  const rec = JSON.parse(fs.readFileSync(recFile, 'utf8')).records[0];
  const lines = rec.history.filter(h => !/AI：|战术暂停恢复|选择同一时点效果/.test(h.text)).map(h => `${h.time} ${h.text}`);
  const hp = rec.snapshots.map(s => `- ${s.reason} 第 ${s.turn} 回合 ${s.now}s：我方 ${s.players[0].hp}，对手 ${s.players[1].hp}`).join('\n');
  fs.writeFileSync(path.join(OUT, 'FB-001-所有者对局.md'), `# 所有者 11-29 的一局（输）：精英战，雪线重装队\n\n血量变化：\n${hp}\n\n战斗日志（已去掉 AI 说明行；“我方”是所有者）：\n\n\`\`\`\n${lines.join('\n')}\n\`\`\`\n`);
}
console.log('log rows', rows.length, '| cards', crows.length, '| written to', OUT);
