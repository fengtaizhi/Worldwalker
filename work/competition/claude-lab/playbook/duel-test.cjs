// Acceptance duels for the playbook bot (2026-11-29).
//   [WW_HTML=<build>] node duel-test.cjs <faction> <lines.json> <seeds> [workers]
// My deck: starter + the faction's first four packs (magic/decks-factions.json), played by the engine AI ("engine")
// and by the playbook bot ("playbook"). Opponents (engine AI): starter + 24 初生结点 ("knots", the all-knot strategy)
// and the weave-neutral four-pack deck ("weave"). Seats alternate by seed. One process per (bot, opponent, seed).
'use strict';
const fs = require('node:fs'), path = require('node:path');
const { spawn } = require('node:child_process');
const HERE = __dirname;
if (process.argv[2] === 'one') {
  const [, , , faction, linesFile, botName, opp, seedS] = process.argv;
  const J = require('../judgecore.cjs');
  const { makeBot } = require('./playbot.cjs');
  const starter = J.C.create(1).deck;
  const lines = JSON.parse(fs.readFileSync(path.resolve(linesFile), 'utf8')).lines;
  // A built-out faction deck: the 15 cards used most by the line library, 2 copies each (30 cards).
  const freq = {};
  for (const l of lines) {
    const ks = new Set([...['hand', 'board', 'grave', 'exiled', 'deck'].flatMap(z => l.when?.[z] || []), ...(l.steps || []).map(s => s.card).filter(Boolean)]);
    for (const k of ks) if (J.CARDS[k]) freq[k] = (freq[k] || 0) + 1;
  }
  // env DECK=<comma keys> overrides it with a hand-built deck.
  const mine = process.env.DECK ? process.env.DECK.split(',') : Object.entries(freq).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 15).flatMap(([k]) => [k, k]);
  // knots: 20 初生结点 + 10 starter cards (the all-knot strategy); weave: the plain starter deck.
  const theirs = opp === 'knots' ? [...Array(20).fill('knot'), 'shell', 'shell', 'shell', 'shell', 'mend', 'mend', 'mend', 'pulse', 'pulse', 'pulse'] : [...starter];
  const bot = botName === 'playbook' ? makeBot(lines) : null;
  const seed = Number(seedS);
  const r = J.duel(seed, mine, theirs, { battleBot: bot }, { battleBot: null });
  console.log(JSON.stringify({ bot: botName, opp, seed, win: r.winner === 'Claude' ? 1 : r.winner === 'draw' ? 0.5 : 0, hp: r.hp, turns: r.turns, error: r.error, stats: bot?.stats, deck: seed === 1 ? [...new Set(mine)].join(',') : undefined }));
} else {
  const [faction, linesFile, seedsS, workersS] = process.argv.slice(2);
  const seeds = Number(seedsS || 20), workers = Number(workersS || 16);
  const jobs = [];
  for (const bot of ['engine', 'playbook']) for (const opp of ['knots', 'weave']) for (let s = 1; s <= seeds; s++) jobs.push([bot, opp, s]);
  const rows = []; let next = 0, running = 0; const t0 = Date.now();
  const launch = () => {
    while (running < workers && next < jobs.length) {
      const [bot, opp, s] = jobs[next++]; running++;
      const child = spawn(process.execPath, [__filename, 'one', faction, linesFile, bot, opp, String(s)], { cwd: HERE });
      let out = '', err = ''; child.stdout.on('data', d => out += d); child.stderr.on('data', d => err += d);
      child.on('close', () => {
        const line = out.split('\n').find(l => l.startsWith('{'));
        rows.push(line ? JSON.parse(line) : { bot, opp, seed: s, error: err.slice(0, 300) });
        running--;
        if (next >= jobs.length && running === 0) report(); else launch();
      });
    }
  };
  const report = () => {
    fs.writeFileSync(path.join(HERE, `duel-${faction}.json`), JSON.stringify(rows, null, 1));
    console.log(`${faction}: ${rows.length} duels, ${Math.round((Date.now() - t0) / 1000)}s`);
    for (const bot of ['engine', 'playbook']) for (const opp of ['knots', 'weave']) {
      const r = rows.filter(x => x.bot === bot && x.opp === opp && x.win !== undefined);
      const errs = rows.filter(x => x.bot === bot && x.opp === opp && (x.win === undefined || x.error)).length;
      const wr = r.reduce((a, x) => a + x.win, 0) / Math.max(1, r.length);
      const hpd = r.reduce((a, x) => a + (x.hp[0] - x.hp[1]), 0) / Math.max(1, r.length);
      console.log(`  ${bot.padEnd(8)} vs ${opp.padEnd(5)}: win ${(wr * 100).toFixed(1)}%  hpDiff ${hpd.toFixed(1)}  n=${r.length}${errs ? '  errors ' + errs : ''}`);
    }
    const agg = {};
    for (const x of rows.filter(x => x.stats)) for (const [id, s] of Object.entries(x.stats.byLine)) { const a = (agg[id] ||= { committed: 0, done: 0, abort: 0 }); a.committed += s.committed; a.done += s.done; a.abort += s.abort; }
    console.log('  lines used (committed/done/abort):', Object.entries(agg).sort((a, b) => b[1].committed - a[1].committed).slice(0, 15).map(([id, s]) => `${id} ${s.committed}/${s.done}/${s.abort}`).join('  ') || 'none');
    const ab = {}; for (const x of rows.filter(x => x.stats?.aborts)) for (const [k, n] of Object.entries(x.stats.aborts)) ab[k] = (ab[k] || 0) + n;
    console.log('  abort points:', Object.entries(ab).sort((a, b) => b[1] - a[1]).slice(0, 12).map(([k, n]) => `${k} ×${n}`).join('  ') || 'none');
    const deckLine = rows.find(x => x.deck)?.deck; if (deckLine) console.log('  my deck:', deckLine);
  };
  launch();
}
