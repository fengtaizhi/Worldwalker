// Neutral spell buff (2026-11-29): WW_SRC_PATCH pairs on the built engine.
//   node magic/neutral-buff.cjs <level 1|2> [out.json]
// Level 1: shorter deploys, small effect bumps. Level 2: level-1 deploys plus effects sized to break even
// (removal that kills buffed monsters, draw spells that net a card).
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const level = Number(process.argv[2] || 1);
const DEPLOY = { auroraimpact: 8, contract: 6, sundial: 5, sinkline: 4, warhunt: 3, leaveposition: 3, monument: 5, fracture: 3, gale: 4, nailedroad: 3, broker: 2 };
const L = level === 1
  ? { fracture: 5, gale: 2, aurora: 3, road: 2, edge: [5, 2], vigor: [2, 5], haste: [2, 2], sinkOnlyEnemy: false, contractNet: false, sundialDraw: 1 }
  : { fracture: 7, gale: 3, aurora: 4, road: 2, edge: [5, 2], vigor: [1, 5], haste: [2, 2], sinkOnlyEnemy: true, contractNet: true, sundialDraw: 2 };
const P = [];
const add = (a, b) => { if (a !== b) P.push([a, b]); };
// Deploy changes are applied after every card module, next to the full-buff install, so later modules cannot undo them.
const anchor = "for(const row of SCHEMA){if(row[0]==='turnSeconds')row[2]=30;";
add(anchor, `for(const [k,s] of Object.entries(${JSON.stringify(DEPLOY)}))if(CARDS[k])CARDS[k].deploy=s;\n` + anchor);
add("case'fracture1':if(t?.owner===1-o&&this.sourceOnField(t.id)&&t.kind==='unit'){this.damage(t,4);",
  `case'fracture1':if(t?.owner===1-o&&this.sourceOnField(t.id)&&t.kind==='unit'){this.damage(t,${L.fracture});`);
add("case 'gale1':for(const enemy of ready(g,1-o))g.damage(enemy,1);", `case 'gale1':for(const enemy of ready(g,1-o))g.damage(enemy,${L.gale});`);
add("for(const target of enemyCards(this,e.owner))if(target.kind==='unit')this.damage(target,3);", `for(const target of enemyCards(this,e.owner))if(target.kind==='unit')this.damage(target,${L.aurora});`);
add("if(amount)this.damage(attacker,amount);", `if(amount)this.damage(attacker,${L.road}*amount);`);
if (L.sinkOnlyEnemy) add("for(const x of [...ready(g,o),...ready(g,1-o)].filter(x=>x.hp<x.maxHp))g.sendGrave(x);", "for(const x of [...ready(g,1-o)].filter(x=>x.hp<x.maxHp))g.sendGrave(x);");
if (L.contractNet) add("if(source&&p.hand.length)this.neutralOffer(source,'contract3',{required:true});", "");
add("x.readyAt=Math.max(this.now,x.readyAt-1);this.draw(o);", "x.readyAt=Math.max(this.now,x.readyAt-1);" + "this.draw(o);".repeat(L.sundialDraw));
// Inscription data (inscription-cards.json, embedded as a JSON literal in the Snowline install call).
add('monster +5 ATK."], "atk": 5}', `monster +5 ATK."], "atk": ${L.edge[0]}, "hp": ${L.edge[1]}}`);
add('monster +5 HP."], "hp": 5}', `monster +5 HP."], "hp": ${L.vigor[1]}, "atk": ${L.vigor[0]}}`);
add('"haste": 1}', `"haste": 1, "atk": ${L.haste[0]}, "hp": ${L.haste[1]}}`);
const out = path.join(__dirname, process.argv[3] || `patch-neutral-N${level}.json`);
fs.writeFileSync(out, JSON.stringify(P, null, 1));
console.log(path.basename(out), P.length, 'replacements');
