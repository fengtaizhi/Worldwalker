// Parallel benchmark: node par.cjs <botModule|base> <seedFrom> <seedTo> [perSeed] [workers]
'use strict';
const { spawn } = require('node:child_process');
const path = require('node:path');
const [bot, from, to, perSeed, workers] = [process.argv[2], Number(process.argv[3]), Number(process.argv[4]), process.argv[5] || '99', Number(process.argv[6] || 24)];
const seeds = []; for (let s = from; s <= to; s++) seeds.push(s);
let next = 0, running = 0, n = 0, w = 0, hp = 0, byType = {};
const t = Date.now();
function launch() {
  while (running < workers && next < seeds.length) {
    const s = seeds[next++]; running++;
    const child = spawn(process.execPath, [path.join(__dirname, 'bench.cjs'), bot, String(s), String(s), perSeed], { cwd: __dirname });
    let buf = '';
    child.stdout.on('data', d => buf += d);
    child.on('close', () => {
      for (const line of buf.split('\n')) {
        if (!line.startsWith('{"seed"')) continue;
        const r = JSON.parse(line); n++;
        const k = r.type; byType[k] ??= [0, 0]; byType[k][1]++;
        if (r.win) { w++; hp += r.hp; byType[k][0]++; }
      }
      running--;
      if (next >= seeds.length && running === 0) {
        console.log(JSON.stringify({ bot, battles: n, wins: w, rate: +(w / n).toFixed(3), avgHpOnWin: +(hp / Math.max(1, w)).toFixed(1), byType, sec: Math.round((Date.now() - t) / 1000) }));
      } else launch();
    });
  }
}
launch();
