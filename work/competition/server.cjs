'use strict';
const http = require('node:http');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');
const { spawn } = require('node:child_process');

const ROOT = path.resolve(__dirname, '../..');
const JUDGE = path.join(__dirname, 'judge.cjs');
const PAGE = path.join(__dirname, 'competition.html');
const HOST = process.env.HOST || '127.0.0.1';
const PORT = Number(process.env.PORT || 61888);
const TIMEOUT = 20 * 60 * 1000;
let queue = Promise.resolve();

function enqueue(task) {
  const next = queue.then(task, task);
  queue = next.catch(() => {});
  return next;
}

function runJudge(args) {
  return new Promise((resolve, reject) => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'worldwalker-judge-'));
    const out = path.join(dir, 'result.json');
    const child = spawn(process.execPath, [JUDGE, ...args, '--out', out], {
      cwd: ROOT, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe']
    });
    let stdout = '', stderr = '';
    child.stdout.setEncoding('utf8'); child.stderr.setEncoding('utf8');
    child.stdout.on('data', chunk => { stdout += chunk; });
    child.stderr.on('data', chunk => { stderr += chunk; });
    const timer = setTimeout(() => {
      child.kill();
      reject(new Error('裁判超时'));
    }, TIMEOUT);
    child.on('close', code => {
      clearTimeout(timer);
      try {
        if (code !== 0 && !fs.existsSync(out)) throw new Error((stderr || stdout || ('exit ' + code)).slice(-1200));
        const result = JSON.parse(fs.readFileSync(out, 'utf8'));
        resolve(result);
      } catch (error) {
        reject(error);
      } finally {
        try { fs.rmSync(dir, { recursive: true, force: true }); } catch {}
      }
    });
    child.on('error', error => {
      clearTimeout(timer);
      try { fs.rmSync(dir, { recursive: true, force: true }); } catch {}
      reject(error);
    });
  });
}

async function parallelBatch(n, concurrency = 4) {
  const seeds = Array.from({ length: n }, () => crypto.randomInt(1, 0x7fffffff));
  const results = new Array(n);
  let next = 0;
  async function worker() {
    while (true) {
      const i = next++;
      if (i >= n) return;
      const report = await runJudge(['--seeds', String(seeds[i]), '--max-rounds', '1']);
      if (!report.results?.[0]) throw new Error('seed ' + seeds[i] + ' 没有结果');
      results[i] = report.results[0];
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, n) }, worker));
  const summary = { claudeClears: 0, gptClears: 0, duels: 0, claudeWins: 0, gptWins: 0, draws: 0 };
  for (const row of results) {
    if (row.claude.outcome === 'won') summary.claudeClears++;
    if (row.gpt.outcome === 'won') summary.gptClears++;
    if (row.duel) summary.duels++;
    if (row.winner === 'Claude') summary.claudeWins++;
    else if (row.winner === 'GPT') summary.gptWins++;
    else summary.draws++;
  }
  const first = results[0];
  return {
    batch: true, date: new Date().toISOString(), n,
    html: { path: 'outputs/行走异度-电脑开发版-长战役.html', sha256: '907a755fc396ae051ce1b41be0f4b608ec7f1dece6ce92f49abf20df14727732' },
    scripts: [
      { name: { name: 'claude-search', author: 'Claude', version: '2' }, sha256: 'b2981b0563e439ed3d7ca93b2364c6c697e1cdefda51026c3ffe30aa83cb93ac' },
      { name: { name: 'GPT v2', author: 'GPT', version: '2' }, sha256: '7fdca1fd7a79b64adf921968305a5ebfba42a6243faaef9bf0965013b54157c1' }
    ],
    seeds, results, summary
  };
}

function json(res, code, data) {
  const body = JSON.stringify(data);
  res.writeHead(code, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'access-control-allow-origin': '*'
  });
  res.end(body);
}

function readBody(req) {
  return new Promise(resolve => {
    let data = '';
    req.on('data', chunk => { data += chunk; if (data.length > 1e6) req.destroy(); });
    req.on('end', () => resolve(data));
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://' + HOST + ':' + PORT);
  try {
    if (url.pathname === '/' || url.pathname === '/competition.html') {
      const html = fs.readFileSync(PAGE, 'utf8');
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' });
      res.end(html);
      return;
    }
    if (url.pathname === '/api/run') {
      const seed = Number(url.searchParams.get('seed'));
      if (!Number.isInteger(seed) || seed < 1 || seed > 0x7fffffff) return json(res, 400, { error: '种子必须是 1–2147483647 的整数' });
      const result = await enqueue(() => runJudge(['--seeds', String(seed), '--max-rounds', '1', '--replay']));
      return json(res, 200, result);
    }
    if (url.pathname === '/api/demo') {
      const seed = Number(url.searchParams.get('seed'));
      if (!Number.isInteger(seed) || seed < 1 || seed > 0x7fffffff) return json(res, 400, { error: '种子必须是 1–2147483647 的整数' });
      const result = await enqueue(() => runJudge(['--seeds', String(seed), '--max-rounds', '1', '--replay', '--demo']));
      return json(res, 200, result);
    }
    if (url.pathname === '/api/batch') {
      const n = Number(url.searchParams.get('n'));
      if (!Number.isInteger(n) || n < 1 || n > 50) return json(res, 400, { error: '批量场数必须是 1–50 的整数' });
      const result = await enqueue(() => parallelBatch(n, 6));
      return json(res, 200, result);
    }
    if (url.pathname === '/api/health') return json(res, 200, { ok: true, queue: false });
    json(res, 404, { error: 'not found' });
  } catch (error) {
    console.error(error);
    json(res, 500, { error: String(error && error.message || error) });
  }
});

server.listen(PORT, HOST, () => {
  console.log('Worldwalker AI competition: http://' + HOST + ':' + PORT);
  console.log('Judge:', JUDGE);
});
