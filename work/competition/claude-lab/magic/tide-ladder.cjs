// Tide spell buff ladder (2026-11-29). Writes magic/patch-tide-L<k>.json for WW_SRC_PATCH.
// Level 1 ≈ DeepSeek's "medium" proposals (magic/ds-tide-reply.json); levels 2 and 3 are Claude's larger steps.
// Every find string must occur exactly once in work/desktop-dev/tide-cards.js (checked here) and in the built
// engine (checked by judgecore when the patch is applied).
//   node magic/tide-ladder.cjs        -> writes patch-tide-L1..L3.json and prints the per-level table
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const SRC = fs.readFileSync(path.resolve(__dirname, '../../../desktop-dev/tide-cards.js'), 'utf8');

// Card definition lines: change deploy seconds and (persistent) duration.
const spec = (key, zh, en, deploy, shape) => `${key}: ['${zh}', '${en}', ${deploy}, ${shape},`;
const DEF = {
  flowcall: ['涨潮号', 'Flow Call', 4, 'null'], tidecut: ['潮线切口', 'Tide Cut', 4, 'null'],
  dualtidemark: ['双相潮标', 'Dual Tide Mark', 4, 'null'], tidemark: ['潮位标记', 'Tide Mark', 3, 'null'],
  fulltideverdict: ['满潮裁决', 'Full Tide Verdict', 5, 'null'], ebbhaul: ['退潮搬运', 'Ebb Haul', 4, 'null'],
  ebbcache: ['落潮匣', 'Ebb Cache', 3, 'null'], flowrule: ['涨潮尺', 'Flow Rule', 2, 'null'],
  tidecutline: ['潮线切断', 'Tide Cutline', 3, 'null'], backtiderule: ['逆流尺', 'Backtide Rule', 2, 'null'],
  doubletide: ['双潮', 'Double Tide', 5, 15], tidegate: ['潮门', 'Tide Gate', 4, 12], tidetable: ['潮汐表', 'Tide Table', 4, 12],
};
function deployPatch(key, deploy, duration) {
  const [zh, en, d0, s0] = DEF[key];
  const s1 = duration ?? s0;
  if (deploy === d0 && s1 === s0) return [];
  return [[spec(key, zh, en, d0, s0), spec(key, zh, en, deploy, s1)]];
}

// Level parameters per spell. Numbers at level 0 are the current card.
const L = {
  //            L0                     L1                         L2                              L3
  flowcall:     [{ dep: 4 },           { dep: 3 },                { dep: 2 },                     { dep: 2 }],
  tidecut:      [{ dep: 4, f: 2, e: 4 }, { dep: 4, f: 3, e: 5 },  { dep: 3, f: 3, e: 6 },         { dep: 3, f: 4, e: 7 }],
  dualtidemark: [{ dep: 4, atk: 2, w: 0.5 }, { dep: 4, atk: 3, w: 0.7 }, { dep: 3, atk: 4, w: 1 }, { dep: 2, atk: 5, w: 1 }],
  tidemark:     [{ dep: 3, atk: 2, w: 0.5 }, { dep: 3, atk: 3, w: 0.7 }, { dep: 2, atk: 4, w: 1 }, { dep: 2, atk: 5, w: 1 }],
  fulltideverdict: [{ per: 2, add: 0, thr: 6 }, { per: 2, add: 2, thr: 4 }, { per: 2, add: 3, thr: 4 }, { per: 2, add: 4, thr: 4 }],
  ebbhaul:      [{ dep: 4 },           { dep: 4, fallback: 1 },   { dep: 3, fallback: 1, exileHand: 1 }, { dep: 3, fallback: 1, exileHand: 1, draw: 1 }],
  ebbcache:     [{ dep: 3 },           { dep: 3, flowDraw: 1 },   { dep: 2, flowDraw: 1, fallback: 1 }, { dep: 2, flowDraw: 2, fallback: 1 }],
  flowrule:     [{ dep: 2, cut: 3, atk: 1 }, { dep: 2, cut: 4, atk: 2 }, { dep: 2, cut: 5, atk: 2, any: 1 }, { dep: 2, cut: 6, atk: 3, any: 1 }],
  tidecutline:  [{ dep: 3, f: 3, e: 2 }, { dep: 3, f: 4, e: 3 },  { dep: 2, f: 5, e: 3 },         { dep: 2, f: 6, e: 4 }],
  backtiderule: [{ dep: 2, s: 2 },     { dep: 2, s: 3 },          { dep: 2, s: 4 },               { dep: 2, s: 5 }],
  doubletide:   [{ dep: 5, dur: 15 },  { dep: 3, dur: 15 },       { dep: 3, dur: 15, draw: 1 },   { dep: 2, dur: 15, draw: 1 }],
  tidegate:     [{ dep: 4, dur: 12, f: 1, e: 1 }, { dep: 4, dur: 12, f: 2, e: 2 }, { dep: 3, dur: 15, f: 2, e: 2 }, { dep: 2, dur: 18, f: 3, e: 3 }],
  tidetable:    [{ dep: 4, dur: 12 },  { dep: 2, dur: 12 },       { dep: 2, dur: 12, draw: 1 },   { dep: 2, dur: 18, draw: 1 }],
};

function patches(k) {
  const v = key => L[key][k], out = [];
  const add = (find, replace) => { if (find !== replace) out.push([find, replace]); };
  for (const key of Object.keys(L)) out.push(...deployPatch(key, v(key).dep ?? DEF[key][2], v(key).dur));

  // 潮线切口: effect, AI target pick, AI plan.
  { const { f, e } = v('tidecut');
    add("apply: (g, c, u, t) => g.damage(t, c.data.mode === 'flow' ? 2 : 4)", `apply: (g, c, u, t) => g.damage(t, c.data.mode === 'flow' ? ${f} : ${e})`);
    add("const damage = c.data.mode === 'flow' ? 2 : 4;", `const damage = c.data.mode === 'flow' ? ${f} : ${e};`);
    add("const damage = mode === 'ebb' ? 4 : 2;", `const damage = mode === 'ebb' ? ${e} : ${f};`); }
  // 潮位标记 / 双相潮标.
  { const a = v('tidemark'), b = v('dualtidemark');
    add("if (c.data.mode === 'flow') buffAtk(g, t, 2);\n    else t.tideWindup = (t.tideWindup || 0) + 0.5;",
      `if (c.data.mode === 'flow') buffAtk(g, t, ${a.atk});\n    else t.tideWindup = (t.tideWindup || 0) + ${a.w};`);
    add("if (c.data.mode === 'flow') buffAtk(g, t, 2);\n    else { t.tideWindup = (t.tideWindup || 0) + 0.5; t.tideDrawOnHit = 1; }",
      `if (c.data.mode === 'flow') buffAtk(g, t, ${b.atk});\n    else { t.tideWindup = (t.tideWindup || 0) + ${b.w}; t.tideDrawOnHit = 1; }`); }
  // 满潮裁决: ebb damage floor, and the AI's damage estimate and threshold.
  { const { per, add: plus, thr } = v('fulltideverdict');
    add("g.damage(g.p[1 - o], 2 * x);", `g.damage(g.p[1 - o], ${per} * x + ${plus});`);
    add("const damage = 2 * (accumulated + ebbBefore(this, o, at) + 1);", `const damage = ${per} * (accumulated + ebbBefore(this, o, at) + 1) + ${plus};`);
    add("return { score: damage >= 6 && gap <= wait ? 24 : -100 };", `return { score: damage >= ${thr} && gap <= wait ? 24 : -100 };`); }
  // 退潮搬运.
  { const h = v('ebbhaul');
    if (h.fallback) add("case 'ebbhaul': return offer(g, u, 'tideHaul', { mode });",
      `case 'ebbhaul': { ${h.draw ? 'g.draw(o); ' : ''}const c = offer(g, u, 'tideHaul', { mode }); if (!c) g.draw(o); return c; }`);
    if (h.exileHand) add("else exiledToDeckBottom(g, t);", "else exiledToHand(g, t);"); }
  // 落潮匣.
  { const c = v('ebbcache');
    if (c.flowDraw || c.fallback) add("if (mode === 'flow') return offer(g, u, 'tideHandDown');\n    return offer(g, u, 'tideGrave');",
      (c.flowDraw ? `if (mode === 'flow') { ${'g.draw(o); '.repeat(c.flowDraw)}return null; }` : "if (mode === 'flow') return offer(g, u, 'tideHandDown');") +
      (c.fallback ? "\n    { const c = offer(g, u, 'tideGrave'); if (!c) g.draw(o); return c; }" : "\n    return offer(g, u, 'tideGrave');")); }
  // 涨潮尺.
  { const r = v('flowrule');
    add("t.tideNextDiscount = (t.tideNextDiscount || 0) + 3;", `t.tideNextDiscount = (t.tideNextDiscount || 0) + ${r.cut};`);
    add("return offer(g, u, 'tideBuff', { amount: 1 });", `return offer(g, u, 'tideBuff', { amount: ${r.atk}${r.any ? ', anyMonster: true' : ''} });`); }
  // 潮线切断.
  { const { f, e } = v('tidecutline');
    add("if (c.data.mode === 'flow') t.readyAt += 3;\n    else t.tideWindupPenalty = (t.tideWindupPenalty || 0) + 2;",
      `if (c.data.mode === 'flow') t.readyAt += ${f};\n    else t.tideWindupPenalty = (t.tideWindupPenalty || 0) + ${e};`); }
  // 逆流尺.
  { const { s } = v('backtiderule');
    add("t.readyAt = Math.max(g.now, t.readyAt - 2); else t.readyAt += 2;", `t.readyAt = Math.max(g.now, t.readyAt - ${s}); else t.readyAt += ${s};`); }
  // 潮门.
  { const { f, e } = v('tidegate');
    add("x.tideMode === 'flow').length;", `x.tideMode === 'flow').length * ${f};`);
    add("x.tideMode === 'ebb')) addShield(g, u, 1);", `x.tideMode === 'ebb')) addShield(g, u, ${e});`); }
  // 双潮 / 潮汐表: draw a card when the persistent spell completes.
  { const draws = ['doubletide', 'tidetable'].filter(key => v(key).draw);
    if (draws.length) add("  markTide(this, u, mode);\n  if (u.key === 'tidegate')",
      `  markTide(this, u, mode);\n  if (${JSON.stringify(draws)}.includes(u.key)) this.draw(o);\n  if (u.key === 'tidegate')`); }

  for (const [find] of out) {
    const n = SRC.split(find).length - 1;
    if (n !== 1) throw Error(`level ${k}: ${n} matches in tide-cards.js for ${JSON.stringify(find).slice(0, 90)}`);
  }
  return out;
}

for (const k of [1, 2, 3]) {
  const list = patches(k);
  fs.writeFileSync(path.join(__dirname, `patch-tide-L${k}.json`), JSON.stringify(list, null, 1));
  console.log(`L${k}: ${list.length} replacements`);
}
if (require.main === module) for (const [key, row] of Object.entries(L)) console.log(key.padEnd(16), row.map(x => JSON.stringify(x)).join('  '));
module.exports = { L, patches };
