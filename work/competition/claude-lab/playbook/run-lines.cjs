// Run playbook lines in the real engine and report what each one actually achieves (2026-11-29).
//   [WW_HTML=<build>] node run-lines.cjs <faction> <lines.json> [more lines.json ...] [--only id] [--verbose]
// Scenario: my turn 2 at 0s, both heroes 30 HP. Enemy (engine AI) has 4 ready 初生结点 (4/5) on board and 2 in hand.
// The line's when-cards are placed in their zones; cards a step plays from hand are put in hand, deck:/grave: targets
// into deck/grave; the deck is topped up with the faction pool. Steps run in order; choices are answered by matching
// the step targets. Writes run-<faction>.json.
'use strict';
const fs = require('node:fs'), path = require('node:path');
const J = require('../judgecore.cjs');
const { Game } = J;
const args = process.argv.slice(2);
const flag = n => { const i = args.indexOf(n); if (i < 0) return null; const v = args[i + 1]; args.splice(i, 2); return v; };
const only = flag('--only');
const verbose = args.includes('--verbose'); if (verbose) args.splice(args.indexOf('--verbose'), 1);
const [faction, ...files] = args;
const lines = files.flatMap(f => { const d = JSON.parse(fs.readFileSync(path.resolve(f), 'utf8')); return d.lines || d; })
  .filter(l => !only || l.id === only);
const cov = JSON.parse(fs.readFileSync(path.join(__dirname, `coverage-${faction}.json`), 'utf8'));
const POOL = Object.keys(cov.roles);

const keyOf = spec => String(spec || '').split(':')[1];
function setup(line) {
  const g = new Game({ bot: true, startingPlayer: 0, seed: 7 });
  Object.assign(g, { active: 0, turn: 2, now: 0, turnEndsAt: 30, running: true, interactiveOrdering: false, interactiveTriggers: false, autoRoundPause: false });
  // My hero has 99 HP in the mechanics check so an enemy turn cannot cut a line short; flood lines play at 30.
  for (const p of g.p) { p.board.fill(null); p.deck = []; p.hand = []; p.grave = []; p.hp = p.maxHp = 30; p.nextDraw = 10; }
  if (!['clear', 'protect'].includes(line.goal)) g.p[0].hp = g.p[0].maxHp = 99;
  g.exiled = g.exiled || [];
  const add = (owner, key, zone) => {
    if (!g.c.cards[key]) throw Error('unknown card ' + key);
    const u = g.card(owner, key), d = g.c.cards[key], p = g.p[owner];
    Object.assign(u, { state: zone === 'board' ? 'ready' : zone, charges: zone === 'board' ? 1 : 0, rechargeAt: zone === 'board' ? 0 : 999 });
    if (d.kind === 'unit') Object.assign(u, { atk: d.atk, hp: d.hp, maxHp: d.hp });
    if (zone === 'board') { const i = p.board.indexOf(null); if (i < 0) return null; p.board[i] = u; } else p[zone].push(u);
    return u;
  };
  // flood: 4 ready knots + 2 in hand (only for clear/protect lines); otherwise a quiet board of 2 knots, empty hand.
  const flood = ['clear', 'protect'].includes(line.goal);
  // A line may set its own scene: {"enemyBoard": n ready knots, "enemyHand": n knots in hand}.
  const scene = line.scene || {};
  for (let i = 0; i < (scene.enemyBoard ?? (flood ? 4 : 2)); i++) add(1, 'knot', 'board');
  for (let i = 0; i < (scene.enemyHand ?? (flood ? 2 : 0)); i++) add(1, 'knot', 'hand');
  for (let i = 0; i < 10; i++) add(1, 'knot', 'deck');
  const w = line.when || {};
  for (const k of w.board || []) add(0, k, 'board');
  for (const k of w.grave || []) add(0, k, 'grave');
  for (const k of w.exiled || []) { const u = g.card(0, k); u.state = 'exiled'; g.exiled.push({ ...u, turn: 1, time: 0 }); }
  const hand = [...(w.hand || [])];
  for (const s of line.steps || []) {
    if ((s.do === 'play' || (s.do === 'ability' && !(w.board || []).includes(s.card))) && s.card && !hand.includes(s.card) && !(w.board || []).includes(s.card)) hand.push(s.card);
  }
  for (const k of hand) add(0, k, 'hand');
  const deck = [...(w.deck || []), ...(line.steps || []).flatMap(s => String(s.target || '').startsWith('deck:') ? [keyOf(s.target)] : [])];
  for (const s of line.steps || []) if (String(s.target || '').startsWith('grave:') && !g.p[0].grave.some(u => u.key === keyOf(s.target))) add(0, keyOf(s.target), 'grave');
  // Fillers first, the line's own deck cards last, so the scheduled draws (from the top) do not take them first.
  for (const k of POOL) if (g.p[0].deck.length < 20 - deck.length && !['hell', 'demon'].includes(k) && !deck.includes(k)) add(0, k, 'deck');
  const fill = g.p[0].deck.splice(0);
  for (const k of deck) add(0, k, 'deck');
  g.p[0].deck = g.__drawFromEnd ? [...g.p[0].deck, ...fill] : [...fill, ...g.p[0].deck];
  return g;
}

function findCard(g, id) {
  for (const p of g.p) for (const z of ['board', 'hand', 'deck', 'grave']) { const u = p[z].find(x => x && x.id === id); if (u) return { u, zone: z, owner: p.owner }; }
  const u = (g.exiled || []).find(x => x.id === id); return u ? { u, zone: 'exiled', owner: u.owner } : null;
}
// Score an option against a target spec: higher is a better match.
function optionScore(g, opt, spec) {
  const ref = [opt.value, opt.targetId, opt.handId, opt.deckId, opt.id].map(v => (v !== undefined ? findCard(g, v) : null)).find(Boolean);
  if (!spec || spec === 'none') return 0;
  if (spec === 'enemy_hero') return /英雄|角色|hero/i.test(String(opt.label)) || opt.value === 'hero' ? 10 : -1;
  if (!ref) return -1;
  const [kind, key] = String(spec).split(':');
  if (kind === 'enemy_unit_best' || kind === 'enemy_unit_any') return ref.owner === 1 && ref.u.kind === 'unit' ? 5 + (ref.u.atk || 0) + (ref.u.hp || 0) / 2 : -1;
  if (key) return ref.u.key === key && (kind !== 'own_unit' || ref.owner === 0) && (!['deck', 'grave', 'hand'].includes(kind) || ref.zone === kind) ? 10 : (ref.u.key === key ? 6 : -1);
  return 0;
}
function answerChoices(g, specs, log) {
  let acted = false;
  for (const c of [...g.choices].filter(c => c.owner === 0)) {
    const opts = g.choiceOptions(c) || [];
    if (!opts.length) continue;
    const mine = specs.filter(s => s.card === c.key);
    const want = (mine.length ? mine : specs).map(s => s.target).filter(Boolean);
    let best = null, bestScore = -Infinity;
    for (const o of opts) { const sc = Math.max(0, ...want.map(t => optionScore(g, o, t))); if (sc > bestScore) { bestScore = sc; best = o; } }
    if (g.choose(0, c.id, best.value)) { acted = true; (g.__chosen ||= new Set()).add(c.code); log.push(`  choice ${c.code} -> ${best.label}`); }
  }
  return acted;
}
function advance(g, seconds, specs, log, stop) {
  const end = g.now + seconds;
  for (let i = 0; i < seconds * 20 + 40 && !g.ended; i++) {
    answerChoices(g, specs, log);
    if (stop && stop()) return true;
    if (g.now >= end && g.active === 0) break;
    if (!g.running) g.running = true;
    g.tick(.05);
  }
  answerChoices(g, specs, log);
  return stop ? stop() : true;
}

function runLine(line) {
  const log = [], errors = [];
  let g;
  try { g = setup(line); } catch (e) { return { id: line.id, status: 'setup-error', errors: [String(e.message)] }; }
  const start = { enemyHp: g.p[1].hp, myHp: g.p[0].hp, deck: g.p[0].deck.length, knots: g.p[1].board.filter(Boolean).length };
  let drawn = 0, minMyHpLoss = 0, protectedTurns = 0;
  const steps = line.steps || [];
  for (let i = 0; i < steps.length && !g.ended; i++) {
    const s = steps[i], rest = steps.slice(i);
    const hand = () => g.p[0].hand.find(u => u.key === s.card);
    const board = () => g.p[0].board.find(u => u && u.key === s.card);
    if (s.do === 'wait') {
      const turn = g.turn, hp = g.p[0].hp;
      advance(g, 70, rest, log, () => g.active === 0 && g.turn > turn);
      if (g.p[0].hp === hp) protectedTurns++;
      log.push(`wait -> turn ${g.turn}, my hp ${hp}→${g.p[0].hp}`);
      continue;
    }
    if (s.do === 'delay') { advance(g, Number(s.seconds) || 1, rest, log); log.push(`delay ${s.seconds}s -> ${g.now.toFixed(1)}`); continue; }
    // enemy_turn_end: wait until the opponent's turn has at most `secondsLeft` seconds left (respond after they commit).
    if (s.do === 'enemy_turn_end') {
      const left = Number(s.secondsLeft) || 10;
      advance(g, 70, rest, log, () => g.active !== 0 && g.turnEndsAt - g.now <= left);
      log.push(`enemy turn, ${(g.turnEndsAt - g.now).toFixed(1)}s left (turn ${g.turn})`);
      continue;
    }
    // Plays and attacks happen on my turn; effects may be used on the opponent's turn (魔剑士②, 持盾卫士①).
    if (g.active !== 0 && s.do !== 'ability') advance(g, 70, rest, log, () => g.active === 0);
    if (s.do === 'play') {
      const u = hand();
      if (!u) { errors.push(`step ${i + 1}: ${s.card} not in hand`); continue; }
      const slot = g.p[0].board.indexOf(null);
      // Cards with a play target (铭文 pick a deploying card, 余烬招还 a monster, ...): best match for the step target.
      let target;
      if (g.c.cards[s.card].target) {
        const refs = g.targets(0, s.card) || [];
        target = refs.map(r => ({ r, sc: optionScore(g, { value: r.id }, s.target) })).sort((a, b) => b.sc - a.sc)[0]?.r;
        if (!target) { errors.push(`step ${i + 1}: ${s.card} has no legal play target`); continue; }
      }
      const ok = g.play(0, u.id, target, slot < 0 ? undefined : slot);
      if (!ok) { errors.push(`step ${i + 1}: play ${s.card} refused`); continue; }
      log.push(`play ${s.card} (ready at ${u.readyAt?.toFixed?.(1)})`);
      // Do not wait for the deployment: many lines act while it is still deploying (熔炉, 余魂窑, 借形). Attacks wait
      // for readiness themselves, and everything left settles after the last step.
      advance(g, .3, rest, log);
    } else if (s.do === 'ability') {
      const code = s.card + (s.n || 1);
      // The same effect can appear in several steps (魔剑士② sets 狂风, then 共沉线): this step needs one more firing
      // than the earlier steps with the same code.
      const need = steps.slice(0, i + 1).filter(x => x.do === 'ability' && x.card === s.card && (x.n || 1) === (s.n || 1)).length;
      const firedCount = () => g.history.filter(h => h.text.startsWith(g.p[0].name) && h.text.includes('发动「' + (g.c.cards[s.card]?.short || s.card) + '」' + (s.n || 1))).length;
      if (firedCount() >= need) { log.push(`ability ${code} (already fired)`); continue; }
      const u = board() || hand() || g.p[0].grave.find(x => x.key === s.card) || g.p[0].deck.find(x => x.key === s.card) || (g.exiled || []).find(x => x.owner === 0 && x.key === s.card);
      if (!u) { errors.push(`step ${i + 1}: ${s.card} not found in any zone`); continue; }
      // Effects offered as choices (on arrival, from grave, from hand on the opponent's turn) are answered by advance();
      // activated abilities go through useAbility / handAbility.
      const n = s.n || 1;
      // Fired = answered as a choice, or the engine logged 「short」n for my card (mandatory effects resolve without a choice).
      const short = g.c.cards[s.card]?.short || s.card;
      const chosen = () => (need === 1 && !!g.__chosen?.has(code)) || firedCount() >= need;
      let ok = false;
      if (g.p[0].board.includes(u) && g.canAbility(u, n)) {
        const ts = g.abilityTargets(u, n);
        const t = ts.length ? ts.map(x => ({ x, sc: optionScore(g, { value: x.id }, s.target) })).sort((a, b) => b.sc - a.sc)[0].x : null;
        ok = g.useAbility(0, u.id, n, t?.id);
        if (t) log.push(`  ${code} target ${t.key}#${t.id} (want ${s.target}; options ${ts.map(x => x.key + '#' + x.id).join(',')})`);
        if (!ok) { errors.push(`step ${i + 1}: ability ${code} refused`); continue; }
      } else if (u.state === 'hand' && ['ember', 'echo'].includes(u.key)) {
        ok = g.handAbility(0, u.id);
        if (!ok) { errors.push(`step ${i + 1}: hand ability ${code} refused`); continue; }
      } else {
        // Offered as a choice (arrival, graveyard), or a hand effect usable later (持盾卫士 on the opponent's turn, which
        // the engine AI fires with handAbility): wait for it, up to one full round, trying the hand effect each tick.
        const viaHand = () => {
          if (u.state !== 'hand' || !g.p[0].hand.includes(u)) return false;
          let ok = false; try { ok = g.handAbility(0, u.id); } catch (e) { ok = false; }
          if (ok) { (g.__chosen ||= new Set()).add(code); log.push(`  hand effect ${code} at ${g.now.toFixed(1)}s (turn ${g.turn})`); }
          return ok;
        };
        // Activated abilities that only become usable later (横在门槛的人 after it arrives): activate as soon as legal,
        // then the choices it opens are answered by advance().
        let activated = false;
        const viaActivate = () => {
          if (activated || !g.p[0].board.includes(u) || !g.canAbility(u, n)) return false;
          const ts = g.abilityTargets(u, n) || [];
          const t = ts.length ? ts.map(x => ({ x, sc: optionScore(g, { value: x.id }, s.target) })).sort((a, b) => b.sc - a.sc)[0].x : null;
          activated = g.useAbility(0, u.id, n, t?.id);
          if (activated) log.push(`  activated ${code} at ${g.now.toFixed(1)}s`);
          return false;   // keep going until its choices are answered (fired)
        };
        advance(g, 65, rest, log, () => chosen() || viaHand() || viaActivate() || (activated && !g.choices.some(c => c.owner === 0 && c.sourceId === u.id)));
        if (activated) (g.__chosen ||= new Set()).add(code);
        if (!chosen()) { errors.push(`step ${i + 1}: ability ${code} never offered (card ${u.state})`); continue; }
      }
      log.push(`ability ${code}`);
      advance(g, 3, rest, log);
    } else if (s.do === 'attack') {
      const u = board();
      if (!u) { errors.push(`step ${i + 1}: ${s.card} not on board`); continue; }
      advance(g, 40, rest, log, () => u.state === 'ready' && u.charges > 0 && g.active === 0);
      const ts = g.attackTargets(0) || [];
      const t = s.target === 'enemy_hero' ? ts.find(r => !findCard(g, r.id)) || ts[0] : ts.filter(r => findCard(g, r.id)).sort((a, b) => (findCard(g, b.id).u.atk || 0) - (findCard(g, a.id).u.atk || 0))[0] || ts[0];
      if (!t || !g.attack(0, u.id, t)) { errors.push(`step ${i + 1}: attack with ${s.card} refused`); continue; }
      log.push(`attack ${s.card}`);
      advance(g, 3, rest, log);
    }
  }
  // Settle: let my pending deployments and countdowns finish (within this turn), answering choices with the line's targets.
  // Activated effects resolve about 1s later (g.effects), so wait for those too.
  const pendingChoice = () => g.choices.some(c => c.owner === 0 && (g.choiceOptions(c) || []).length);
  // On my turn also wait for my deployments; on the opponent's turn only for my pending effects (魔剑士 covers).
  advance(g, 40, steps, log, () => !(g.effects || []).some(e => e.owner === 0) && !pendingChoice() &&
    (g.active !== 0 || !g.p[0].board.some(u => u && u.state === 'deploying')));
  const result = {
    heroDamage: start.enemyHp - g.p[1].hp,
    // Enemy monsters that left the board: destroyed (grave), banished or bounced; the enemy only owns knots here.
    enemyUnitsRemoved: g.p[1].grave.filter(u => u.kind === 'unit').length + (g.exiled || []).filter(u => u.owner === 1).length +
      g.history.filter(h => /^对手「.+」(返回手牌|回到手牌|回手)/.test(h.text)).length,
    enemyOnBoard: g.p[1].board.filter(Boolean).length,
    turnsProtected: protectedTurns,
    ended: g.ended ? (g.p[0].hp <= 0 ? 'I died' : 'enemy died') : null,
    myHpLoss: start.myHp - g.p[0].hp
  };
  result.cardsDrawn = start.deck - g.p[0].deck.length;
  const engineLog = g.history.filter(h => !/AI：/.test(h.text)).slice(1, 45).map(h => `${h.time} ${h.text}`);
  if (verbose) log.push('  engine log:', ...engineLog.map(x => '    ' + x));
  const claim = line.payoff || {};
  const shortfalls = ['heroDamage', 'enemyUnitsRemoved', 'turnsProtected'].filter(k => (claim[k] || 0) > 0 && result[k] < claim[k]);
  const status = errors.length ? 'fail' : shortfalls.length ? 'partial' : 'ok';
  return { id: line.id, name: line.name, goal: line.goal, status, errors, claim, result, shortfalls, log: verbose ? log : log.slice(0, 20), engineLog };
}

const out = lines.map(runLine);
fs.writeFileSync(path.join(__dirname, `run-${faction}.json`), JSON.stringify(out, null, 1));
const tally = {}; for (const r of out) tally[r.status] = (tally[r.status] || 0) + 1;
console.log(faction, JSON.stringify(tally));
for (const r of out) console.log(`${r.status.padEnd(7)} ${r.id.padEnd(30)} dmg ${r.result?.heroDamage ?? '-'}/${r.claim?.heroDamage ?? 0} clear ${r.result?.enemyUnitsRemoved ?? '-'}/${r.claim?.enemyUnitsRemoved ?? 0} prot ${r.result?.turnsProtected ?? '-'}/${r.claim?.turnsProtected ?? 0} draw ${r.result?.cardsDrawn ?? '-'} hpLoss ${r.result?.myHpLoss ?? '-'}${r.result?.ended ? ' ' + r.result.ended : ''} ${r.errors?.length ? '| ' + r.errors.join('; ') : ''}`);
if (verbose) for (const r of out) { console.log('--', r.id); for (const l of r.log || []) console.log(l); }
