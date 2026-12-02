// Tide system completion (2026-11-29): five new cards and two retargeted cards, as WW_SRC_PATCH pairs on tide-cards.js.
// Candidates came from DeepSeek (magic/ds-tide-newcards-reply.json); Claude picked and simplified them.
//   tidescribe     抄潮录事   unit 3/5, 4s   tutor: arrival -> add a Tide spell from deck to hand (once per turn)
//   flowchronicle  涨潮编年录 persistent 3s, 40s  engine: each other friendly Tide resolution in flow -> draw 1 (max 2 per turn)
//   ebbreaper      落潮收割者 unit 3/6, 6s   engine: each friendly Tide resolution in ebb -> 1 damage to enemy hero, this +1 ATK this turn
//   tidechorus     潮信齐鸣   instant 3s     burst: every friendly deploying Tide card's remaining time becomes at most 1s
//   tideoath       潮岸守誓者 unit 2/7, 6s   guard: leaving the board for the graveyard -> hero takes 0 damage until your next turn starts
//   backtiderule / tidecutline: the "enemy deploying card" targets (absent on our turn) become "enemy deployed monster: windup +N".
// Usage: node magic/tide-new.cjs [base-patch.json]   -> magic/patch-tide-N.json (base patch pairs are prepended)
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const SRC = fs.readFileSync(path.resolve(__dirname, '../../../desktop-dev/tide-cards.js'), 'utf8');
const P = [];
const add = (find, replace) => P.push([find, replace]);

// ---- card definitions ----
add("Include this resolution. Once per battle per name.']\n };", `Include this resolution. Once per battle per name.'],
  tidescribe: ['抄潮录事', 'Tide Scribe', 4, [3, 5],
   '①登场时，从牌组将一张潮位魔法加入手牌。此牌名的①效果每回合一次。',
   '① On arrival, add a Tide spell from your deck to hand. Once per turn per name.'],
  flowchronicle: ['涨潮编年录', 'Flow Chronicle', 3, 40,
   '①留场期间，己方其他潮位牌每在涨潮结算一次，抽1张。此效果每回合最多抽2张。',
   '① While in play, whenever another friendly Tide card resolves in flow, draw a card (at most 2 per turn).'],
  ebbreaper: ['落潮收割者', 'Ebb Reaper', 6, [3, 6],
   '①在场期间，己方潮位牌每在落潮结算一次（包括此牌），对敌方角色造成1点伤害，此牌攻击+1直到回合结束。',
   '① While deployed, whenever a friendly Tide card resolves in ebb (including this), deal 1 damage to the enemy hero and this gains +1 ATK until end of turn.'],
  tidechorus: ['潮信齐鸣', 'Tide Chorus', 3, null,
   '①结算时，己方所有部署中的潮位牌剩余部署时间减至至多1秒。此牌名的①效果每回合一次。',
   '① On completion, every friendly deploying Tide card has at most 1s remaining. Once per turn per name.'],
  tideoath: ['潮岸守誓者', 'Tideshore Oathkeeper', 6, [2, 7],
   '①登场时，落潮：获得2点护盾。②从场上进入墓地时，直到己方下回合开始，己方角色受到的伤害为0。此牌名的②效果每回合一次。',
   '① On arrival, ebb: gain 2 shields. ② When this goes from the field to the graveyard, your hero takes no damage until your next turn starts. ② once per turn per name.']
 };`);
add("'dualtidemark', 'fulltideverdict']);", "'dualtidemark', 'fulltideverdict', 'tidechorus']);");
add("const REPEATABLE = new Set(['tidegate', 'doubletide', 'tidetable']);", "const REPEATABLE = new Set(['tidegate', 'doubletide', 'tidetable', 'flowchronicle']);");

// ---- engines: every Tide resolution passes markTide ----
add("  row[u.owner]++;\n }", `  row[u.owner]++;
  tideEngines(g, u, mode);
 }
 function tideEngines(g, u, mode) {
  const o = u.owner;
  if (mode === 'flow') {
   for (const x of board(g, o)) {
    if (x?.key !== 'flowchronicle' || x === u || !live(g, x)) continue;
    g.tideChronicle ??= {};
    const row = (g.tideChronicle[g.turn] ??= [0, 0]);
    if (row[o] >= 2) break;
    row[o]++; g.draw(o);
   }
  } else {
   for (const x of deployed(g, o)) if (x.key === 'ebbreaper') { g.damage(g.p[1 - o], 1); buffAtk(g, x, 1); }
  }
 }`);

// ---- effects ----
add("   case 'fulltideverdict':\n    if (mode === 'flow') {\n     const count", `   case 'tidechorus':
    for (const x of deploying(g, o)) if (isTide(g, x) && x !== u) x.readyAt = Math.min(x.readyAt, g.now + 1);
    return null;
   case 'fulltideverdict':
    if (mode === 'flow') {
     const count`);
add("   case 'tidecolossus':\n    if (mode === 'flow') addShield(g, u, 2);", `   case 'tidescribe': {
    const want = ['tidechorus', 'flowcall', 'flowchronicle', 'fulltideverdict', 'tidecut', 'ebbcache', 'ebbhaul', 'dualtidemark'];
    const pool = g.p[o].deck.filter(x => x.kind !== 'unit' && isTide(g, x));
    const t = pool.sort((a, b) => (want.indexOf(a.key) + 1 || 99) - (want.indexOf(b.key) + 1 || 99))[0];
    if (t) g.search(o, t.key, g.c.cards[u.key].short, t.id);
    break;
   }
   case 'tideoath':
    if (mode === 'ebb') addShield(g, u, 2);
    break;
   case 'tidecolossus':
    if (mode === 'flow') addShield(g, u, 2);`);
add(" const baseEndTurn = p.endTurn;\n function clearAttackBuff(u) {", ` const baseSendGrave = p.sendGrave;
 p.sendGrave = function (u, ...rest) {
  const fromField = u?.key === 'tideoath' && u.kind === 'unit' && this.locate(u.id)?.zone === 'board';
  const out = baseSendGrave.call(this, u, ...rest);
  if (fromField && this.canUse(u, 2, 'name')) {
   this.spend(u, 2, 'name');
   const o = u.owner;
   this.p[o].guardUntilTurn = Math.max(this.p[o].guardUntilTurn || 0, this.turn + (this.active === o ? 2 : 1));
   this.log(tr('潮岸守誓者：直到己方下回合开始，己方角色受到的伤害为0', 'Tideshore Oathkeeper: your hero takes no damage until your next turn'));
  }
  return out;
 };
 const baseEndTurn = p.endTurn;
 function clearAttackBuff(u) {`);

// ---- retargets ----
add("options: (g, c, u) => c.data.mode === 'flow' ? deploying(g, u.owner) : deploying(g, 1 - u.owner),\n   apply: (g, c, u, t) => { if (c.data.mode === 'flow') t.readyAt = Math.max(g.now, t.readyAt - 2); else t.readyAt += 2; }",
  "options: (g, c, u) => c.data.mode === 'flow' ? deploying(g, u.owner) : deployed(g, u.owner),\n   apply: (g, c, u, t) => { if (c.data.mode === 'flow') t.readyAt = Math.max(g.now, t.readyAt - 2); else addShield(g, t, 2); }");
add("options: (g, c, u) => c.data.mode === 'flow' ? deploying(g, 1 - u.owner) : deployed(g, 1 - u.owner),\n   apply: (g, c, u, t) => {\n    if (c.data.mode === 'flow') t.readyAt += 3;",
  "options: (g, c, u) => deployed(g, 1 - u.owner),\n   apply: (g, c, u, t) => {\n    if (c.data.mode === 'flow') t.tideWindupPenalty = (t.tideWindupPenalty || 0) + 3;");
add("case 'tideShift': return c.data.mode === 'flow' ? best(x => x.readyAt) : best(x => -x.readyAt);", "case 'tideShift': return c.data.mode === 'flow' ? best(x => x.readyAt) : best(x => (x.shieldTurn === g.turn ? -(x.shield || 0) : 0) + x.atk + x.hp / 3);");
add("case 'tideDelay': return c.data.mode === 'flow' ? best(x => -x.readyAt) : best(x => x.atk || 0);", "case 'tideDelay': return best(x => x.atk || 0);");
add("const other = deploying(this, foe);\n    const targets = mode === 'flow' ? pending.filter(u => u.readyAt > at) : other;", "const other = deployed(this, o);\n    const targets = mode === 'flow' ? pending.filter(u => u.readyAt > at) : other;");
add("const other = deploying(this, foe), enemies = deployed(this, foe);\n    return plan((mode === 'flow' ? other : enemies).length ? 7 : -5, other.length || enemies.length ? 7 : 2);",
  "const enemies = deployed(this, foe);\n    return plan(enemies.length ? 7 : 5, 6);");
// 潮线切断 without an enemy monster: your next Tide card deployed from hand costs 2s less (shared with 落潮守望's discount).
add("   case 'tidecutline': return offer(g, u, 'tideDelay', { mode });",
  "   case 'tidecutline': {\n    const c = offer(g, u, 'tideDelay', { mode });\n    if (!c) g.tideNextDiscount = { ...(g.tideNextDiscount || {}), [o]: Math.max(2, g.tideNextDiscount?.[o] || 0) };\n    return c;\n   }");
// Card text of the two retargeted cards.
add("'①结算时，涨潮：选择一张己方部署中的牌，其剩余部署−2秒；落潮：选择一张敌方部署中的牌，其剩余部署+2秒。此牌名的①效果每回合一次。'",
  "'①结算时，涨潮：选择一张己方部署中的牌，其剩余部署−2秒；落潮：选择一只己方已登场怪物，获得2点护盾。此牌名的①效果每回合一次。'");
add("'①结算时，涨潮：选择一张敌方部署中的牌，其剩余+3秒；落潮：选择一只敌方已登场怪物，其攻击预告+2秒。此牌名的①效果每回合一次。'",
  "'①结算时，选择一只敌方已登场怪物；涨潮：其下次攻击预告+3秒；落潮：其下次攻击预告+2秒。若敌方没有已登场怪物，改为使己方下一张从手牌部署的潮位牌部署−2秒。此牌名的①效果每回合一次。'");

// ---- AI ----
add("   case 'doubletide': return plan(", `   case 'tidechorus': {
    const tide = pending.filter(u => isTide(this, u) && u.readyAt > at + 2);
    const reaper = deployed(this, o).some(u => u.key === 'ebbreaper') && mode === 'ebb';
    return plan(tide.length ? 6 + 2 * tide.length + (reaper ? 3 : 0) : -5);
   }
   case 'flowchronicle':
    return plan(mode === 'flow' && slots >= 2 && !board(this, o).some(u => u?.key === key) ? 8 : -5);
   case 'doubletide': return plan(`);

for (const [find] of P) {
  const n = SRC.split(find).length - 1;
  if (n !== 1) throw Error(`${n} matches in tide-cards.js for ${JSON.stringify(find).slice(0, 100)}`);
}
const base = process.argv[2] ? JSON.parse(fs.readFileSync(process.argv[2], 'utf8')) : [];
const out = path.join(__dirname, process.argv[3] || 'patch-tide-N.json');
fs.writeFileSync(out, JSON.stringify([...base, ...P], null, 1));
console.log(path.basename(out), base.length + P.length, 'replacements');
