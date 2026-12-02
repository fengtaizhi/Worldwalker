// Full-campaign evaluation with the judge's own campaign flow.
//   node camp.cjs <entry.cjs> <seedFrom> <seedTo> [workers]      (parallel, one process per seed)
//   node camp.cjs one <entry.cjs> <seed>                         (worker)
'use strict';
const path = require('node:path');
const { spawn } = require('node:child_process');
if (process.argv[2] === 'one') {
  const J = require('./judgecore.cjs');
  const entry = J.loadContestant(path.resolve(process.argv[3]));
  const r = J.campaign(entry, Number(process.argv[4]));
  console.log(JSON.stringify({ seed: r.seed, outcome: r.outcome, twoChapter: r.twoChapter, battles: r.battles, wins: r.wins, deckSize: r.deckSize, sec: r.seconds, deck: r.deck,
    losses: r.battleLog.filter(b => !b.win).map(b => ({ type: b.nodeType, enemy: b.enemy, startHp: b.startHp, hp: b.hp, enemyHp: b.enemyHp, ended: b.ended, deck: b.deckSize })), log: r.battleLog.map(b => [b.nodeType, b.startHp, b.win ? 1 : 0, b.deckSize, b.turns, Math.round(b.seconds), b.hp, b.enemyHp, b.enemy]) }));
} else {
  const [entry, from, to, workers] = [process.argv[2], Number(process.argv[3]), Number(process.argv[4]), Number(process.argv[5] || 24)];
  const seeds = []; for (let s = from; s <= to; s++) seeds.push(s);
  const rows = []; let next = 0, running = 0; const t = Date.now();
  const launch = () => {
    while (running < workers && next < seeds.length) {
      const s = seeds[next++]; running++;
      const child = spawn(process.execPath, [__filename, 'one', entry, String(s)], { cwd: __dirname });
      let buf = '', err = ''; child.stdout.on('data', d => buf += d); child.stderr.on('data', d => err += d);
      child.on('close', () => {
        const line = buf.split('\n').find(l => l.startsWith('{"seed"'));
        if (line) rows.push(JSON.parse(line)); else rows.push({ seed: s, error: err.slice(0, 300) });
        running--;
        if (next >= seeds.length && running === 0) {
          const ok = rows.filter(r => !r.error);
          const won = ok.filter(r => r.outcome === 'won').length, two = ok.filter(r => r.twoChapter).length;
          const b = ok.reduce((a, r) => a + r.battles, 0), w = ok.reduce((a, r) => a + r.wins, 0);
          const secs = ok.map(r => r.sec).sort((x, y) => x - y);
          console.log(JSON.stringify({ entry: path.basename(entry), runs: ok.length, errors: rows.length - ok.length, cleared: won, reachedChapterTwo: two, battleWinRate: +(w / b).toFixed(3), battles: b, avgWins: +(w / ok.length).toFixed(2),
            secMedian: secs[secs.length >> 1], secMax: secs.at(-1), wall: Math.round((Date.now() - t) / 1000) }));
          require('node:fs').writeFileSync(path.join(__dirname, 'camp-last.json'), JSON.stringify(rows));
          for (const r of rows.sort((x, y) => x.seed - y.seed)) console.log(r.error ? `${r.seed} ERROR ${r.error}` : `${r.seed} ${r.outcome} ch2=${r.twoChapter} ${r.wins}/${r.battles} deck=${r.deckSize} ${Math.round(r.sec)}s lost: ${JSON.stringify(r.losses)}`);
        } else launch();
      });
    }
  };
  launch();
}
