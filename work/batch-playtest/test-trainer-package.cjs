const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const home = path.resolve('work/trainer-app/packaged-test');
const runtime = path.join(home, '运行环境-v1');
const executable = path.join(runtime, 'node.exe');
const script = path.join(runtime, 'scripts/train.cjs');
const html = path.join(runtime, 'game.html');

function run(output, options, requestDuringRun) {
  return new Promise((resolve, reject) => {
    const stop = path.join(output, 'stop.request');
    let logs = '', requested = false;
    const child = spawn(executable, [script, '--html', html, '--out', output, '--stop-file', stop, ...options],
      { cwd: runtime, windowsHide: true });
    const timer = setTimeout(() => { child.kill(); reject(Error('Packaged trainer did not stop')); }, 90000);
    child.on('error', reject);
    child.stdout.on('data', data => {
      logs += data.toString();
      if (requestDuringRun && !requested && logs.includes('Candidate')) {
        fs.writeFileSync(stop, 'stop');
        requested = true;
      }
    });
    child.stderr.on('data', data => { logs += data.toString(); });
    child.on('exit', code => {
      clearTimeout(timer);
      if (code) reject(Error(logs));
      else resolve(logs);
    });
  });
}
(async () => {
  const smoke = path.join(home, 'smoke');
  const before = JSON.parse(fs.readFileSync(path.join(smoke, 'checkpoint.json'))).generation;
  const options = ['--resume', '--continuous', '--population', '4', '--train-batch', '1',
    '--train-seeds', '4', '--validation', '1', '--test', '1', '--workers', '2'];
  let logs = await run(smoke, options, true);
  assert(logs.includes('Stopped safely'));
  const after = JSON.parse(fs.readFileSync(path.join(smoke, 'checkpoint.json'))).generation;
  assert.equal(after, before + 1, 'stop saves the complete generation');
  fs.unlinkSync(path.join(smoke, 'stop.request'));
  logs = await run(smoke, options, true);
  assert(logs.includes('Stopped safely'));
  assert.equal(JSON.parse(fs.readFileSync(path.join(smoke, 'checkpoint.json'))).generation, after + 1);
  const seeded = path.join(home, 'seeded');
  fs.mkdirSync(seeded, { recursive: true });
  for (const file of ['checkpoint.json', 'model.json']) fs.copyFileSync(path.join(runtime, 'initial', file), path.join(seeded, file));
  fs.writeFileSync(path.join(seeded, 'stop.request'), 'stop');
  await run(seeded, ['--resume', '--continuous', '--workers', '2'], false);
  assert.equal(JSON.parse(fs.readFileSync(path.join(seeded, 'checkpoint.json'))).generation, 8);
  console.log('PASS packaged EXE extraction, bundled Node, training, safe stop, resume and shipped model compatibility');
})().catch(error => { console.error(error); process.exitCode = 1; });
