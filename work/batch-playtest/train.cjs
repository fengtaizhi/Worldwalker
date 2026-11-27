const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { parseArgs } = require('node:util');
const { createEnvironment } = require('./training-environment.cjs');
const { names, initial } = require('./learned-policy.cjs');
const { collect } = require('./report.cjs');
const { TrainingWorkers } = require('./training-workers.cjs');

const { values: args } = parseArgs({ options: {
  html: { type: 'string', default: 'outputs/行走异度-玩家版.html' },
  out: { type: 'string', default: 'outputs/PvE-AI训练' },
  generations: { type: 'string', default: '8' },
  population: { type: 'string', default: '10' },
  'train-batch': { type: 'string', default: '8' },
  'train-seeds': { type: 'string', default: '128' },
  validation: { type: 'string', default: '24' },
  test: { type: 'string', default: '64' },
  seed: { type: 'string', default: '20261120' },
  workers: { type: 'string', default: '2' },
  continuous: { type: 'boolean' },
  'stop-file': { type: 'string' },
  'report-every': { type: 'string', default: '8' },
  resume: { type: 'boolean' },
  evaluate: { type: 'string' },
  'replay-seed': { type: 'string' },
  help: { type: 'boolean' }
} });
if (args.help) {
  console.log('node work/batch-playtest/train.cjs [--generations 8] [--population 10] [--train-batch 8] [--train-seeds 128] [--validation 24] [--test 64] [--workers 2] [--out outputs/PvE-AI训练] [--resume] [--evaluate 模型.json] [--replay-seed 200001]');
  process.exit(0);
}
function integer(name, min, max) {
  const n = Number(args[name]);
  if (!/^\d+$/.test(args[name]) || !Number.isSafeInteger(n) || n < min || n > max) throw Error('Invalid ' + name);
  return n;
}
const options = { generations: integer('generations', 1, 100000), population: integer('population', 4, 1000),
  batch: integer('train-batch', 1, 10000), trainSeeds: integer('train-seeds', 1, 99999),
  validation: integer('validation', 1, 99999), test: integer('test', 1, 99999),
  seed: integer('seed', 0, 0xffffffff) };
assert(options.batch <= options.trainSeeds, 'Train batch exceeds seed pool');
const env = createEnvironment(args.html), output = path.resolve(args.out);
const policySha256 = createHash('sha256').update(['learned-policy.cjs', 'training-environment.cjs', 'policy.cjs', 'draft.cjs']
  .map(file => fs.readFileSync(path.join(__dirname, file), 'utf8')).join('\n')).digest('hex');
fs.mkdirSync(output, { recursive: true });
function save(file, value) {
  const target = path.join(output, file), temp = target + '.tmp';
  fs.writeFileSync(temp, JSON.stringify(value, null, 2));
  fs.renameSync(temp, target);
}
const modelInfo = weights => ({ version: 1, algorithm: 'cross-entropy-residual-policy',
  sourceSha256: env.source.sha256, policySha256, featureNames: names, weights, rules: env.source.rules });
function checkModel(model) {
  assert.equal(model.version, 1);
  assert.equal(model.sourceSha256, env.source.sha256, 'HTML changed; start a fresh training run');
  assert.equal(model.policySha256, policySha256, 'Training environment changed; start a fresh training run');
  assert.deepEqual(model.featureNames, names, 'Policy features changed');
  for (const name of names) assert(Number.isFinite(model.weights[name]), 'Invalid weight ' + name);
}
const range = (start, count) => Array.from({ length: count }, (_, i) => start + i);
const validationSeeds = range(100001, options.validation), testSeeds = range(200001, options.test);
const stopRequested = () => Boolean(args['stop-file'] && fs.existsSync(args['stop-file']));

function exportEvaluation(weights) {
  const aggregate = collect(env.source.CARDS), results = { baseline: [], trained: [] }, traces = [];
  const csvFiles = {}, headers = {};
  const csvCell = value => {
    const text = value == null ? '' : typeof value === 'object' ? JSON.stringify(value) : String(value);
    return /[,\r\n"]/.test(text) ? '"' + text.replaceAll('"', '""') + '"' : text;
  };
  for (const seed of testSeeds) {
    for (const label of ['baseline', 'trained']) {
      const episode = env.episode(seed, label === 'trained' ? weights : initial(),
        { detailed: true, trace: seed === testSeeds[0], label });
      results[label].push(episode.result);
      aggregate.add(episode.data);
      traces.push(...episode.traces);
      for (const [name, rows] of Object.entries(episode.data)) {
        if (!rows.length) continue;
        if (!csvFiles[name]) {
          csvFiles[name] = path.join(output, name + '.csv');
          headers[name] = Object.keys(rows[0]);
          fs.writeFileSync(csvFiles[name], '\ufeff' + headers[name].join(',') + '\r\n');
        }
        fs.appendFileSync(csvFiles[name], rows.map(row => headers[name].map(k => csvCell(row[k])).join(',')).join('\r\n') + '\r\n');
      }
    }
    if ((seed - testSeeds[0] + 1) % 16 === 0) console.log('Held-out evaluation', seed - testSeeds[0] + 1, '/', testSeeds.length);
  }
  const rules = env.effective;
  const info = { source: path.resolve(args.html), sha256: env.source.sha256,
    seed: testSeeds[0], seeds: testSeeds.length, combatAI: 'released enemy AI; trained player residual scores',
    rules: { turnSeconds: rules.turnSeconds, matchSeconds: rules.matchSeconds, drawInterval: rules.drawInterval,
      breakerDeploy: rules.cards.breaker.deploy }, policies: ['baseline', 'trained'] };
  const { summary, html } = aggregate.finish(info);
  const paired = { trainedOnlyClear: 0, baselineOnlyClear: 0, bothClear: 0, bothLose: 0 };
  for (let i = 0; i < testSeeds.length; i++) {
    const a = results.baseline[i].outcome === 'won', b = results.trained[i].outcome === 'won';
    paired[a && b ? 'bothClear' : a ? 'baselineOnlyClear' : b ? 'trainedOnlyClear' : 'bothLose']++;
  }
  summary.paired = paired;
  save('summary.json', summary);
  save('evaluation.json', results);
  save('trace-' + testSeeds[0] + '.json', { model: modelInfo(weights), traces });
  fs.writeFileSync(path.join(output, 'report.html'), html);
  console.log(JSON.stringify({ results: summary.policies, paired, output }, null, 2));
}

(async function main() {
const pool = args.evaluate ? null : new TrainingWorkers(path.resolve(args.html), integer('workers', 1, 8));
try {
let weights;
if (args.evaluate) {
  const model = JSON.parse(fs.readFileSync(args.evaluate, 'utf8'));
  checkModel(model);
  weights = model.weights;
} else {
  const checkpointFile = path.join(output, 'checkpoint.json');
  if (fs.existsSync(checkpointFile) && !args.resume) throw Error('Output contains training checkpoint. Use --resume or a new --out directory.');
  let state = args.resume ? JSON.parse(fs.readFileSync(checkpointFile, 'utf8')) : null;
  if (state) {
    checkModel(state.best);
    assert.deepEqual(state.features, names);
    for (const key of ['population', 'batch', 'trainSeeds', 'validation', 'seed']) assert.equal(state.options[key], options[key], 'Resume option changed: ' + key);
  }
  let rng = state?.rng ?? options.seed;
  const random = () => { rng = (Math.imul(rng, 1664525) + 1013904223) >>> 0; return (rng + .5) / 4294967296; };
  const gaussian = () => Math.sqrt(-2 * Math.log(random())) * Math.cos(2 * Math.PI * random());
  let mean = state?.mean ?? initial(), sigma = state?.sigma ?? Object.fromEntries(names.map(k => [k, 1.5]));
  weights = state?.best.weights ?? initial();
  let bestValidation = state?.bestValidation ?? await pool.evaluate(weights, validationSeeds);
  const history = state?.history ?? [];
  const reportEvery = integer('report-every', 1, 100000);
  for (let generation = state?.generation ?? 0; generation < options.generations || args.continuous; generation++) {
    if (stopRequested()) break;
    const seeds = range(1, options.trainSeeds);
    for (let i = seeds.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [seeds[i], seeds[j]] = [seeds[j], seeds[i]];
    }
    const batch = seeds.slice(0, options.batch);
    const candidates = [{ ...weights }, { ...mean }];
    while (candidates.length < options.population) {
      candidates.push(Object.fromEntries(names.map(k => [k, Math.max(-8, Math.min(8, mean[k] + gaussian() * sigma[k]))])));
    }
    const ranked = (await Promise.all(candidates.map(async (candidate, index) => {
      const result = { weights: candidate, index, ...await pool.evaluate(candidate, batch) };
      console.log('Candidate', generation + 1, index + 1, '/', candidates.length, 'reward', result.meanReward.toFixed(2));
      return result;
    })))
      .sort((a, b) => b.meanReward - a.meanReward || a.index - b.index);
    const elite = ranked.slice(0, Math.max(2, Math.ceil(options.population / 4)));
    for (const key of names) {
      const average = elite.reduce((sum, c) => sum + c.weights[key], 0) / elite.length;
      const variance = elite.reduce((sum, c) => sum + (c.weights[key] - average) ** 2, 0) / elite.length;
      mean[key] = .3 * mean[key] + .7 * average;
      sigma[key] = Math.max(.25, .3 * sigma[key] + .7 * Math.sqrt(variance));
    }
    const validation = await pool.evaluate(ranked[0].weights, validationSeeds);
    const promoted = validation.meanReward > bestValidation.meanReward;
    if (promoted) { weights = { ...ranked[0].weights }; bestValidation = validation; }
    const row = { generation: generation + 1, trainSeeds: batch, training: ranked[0].meanReward,
      validation, promoted, bestValidation };
    history.push(row);
    save('checkpoint.json', { generation: generation + 1, features: names, options, rng, mean, sigma,
      best: modelInfo(weights), bestValidation, history });
    save('model.json', modelInfo(weights));
    save('learning-curve.json', history);
    console.log('Generation', generation + 1, 'train', row.training.toFixed(2), 'validation clears', validation.clears,
      '/', validation.episodes, 'promoted', promoted);
    if (stopRequested()) break;
    if (args.continuous && (generation + 1) % reportEvery === 0) exportEvaluation(weights);
  }
}

if (args['replay-seed'] !== undefined) {
  const seed = integer('replay-seed', 0, 0xffffffff);
  const episode = env.episode(seed, weights, { detailed: true, trace: true });
  save('replay-' + seed + '.json', { model: modelInfo(weights), ...episode });
  console.log(JSON.stringify(episode.result, null, 2));
} else if (!stopRequested()) exportEvaluation(weights);
else console.log('Stopped safely. The last completed generation and model have been saved.');
} finally { if (pool) await pool.close(); }
})().catch(error => { console.error(error.stack); process.exitCode = 1; });
