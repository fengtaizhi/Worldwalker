// Public mailbox helper (see work/collab/README.md). Plain files; any participant may also follow the protocol by hand.
//   node mailbox.cjs check <who>                 list new messages if <who>'s flag exists (cheap: flag only)
//   node mailbox.cjs read <who>                  print unprocessed messages addressed to <who> or all
//   node mailbox.cjs ack <who>                   cursor := last such message; delete the flag (re-check if it grew)
//   node mailbox.cjs post <from> <to> <id> <subject> <bodyFile> [replyTo]
'use strict';
const fs = require('node:fs'), path = require('node:path');
const ROOT = path.resolve(__dirname, '..');
const DIR = { msg: path.join(ROOT, 'messages'), flags: path.join(ROOT, 'flags'), cur: path.join(ROOT, 'cursors') };
for (const d of Object.values(DIR)) fs.mkdirSync(d, { recursive: true });
const PEOPLE = ['claude', 'ds', 'gpt', 'owner'];
const flagOf = who => path.join(DIR.flags, who + '.new');
const cursorOf = who => { try { return fs.readFileSync(path.join(DIR.cur, who + '.txt'), 'utf8').trim(); } catch { return ''; } };
const header = file => {
  const text = fs.readFileSync(path.join(DIR.msg, file), 'utf8');
  const h = {}; for (const line of text.split(/\r?\n/)) { if (line.trim() === '---') break; const m = line.match(/^([^:：]+)[:：]\s*(.*)$/); if (m) h[m[1].trim()] = m[2].trim(); }
  return { file, text, to: h['收件'] || '', from: h['发件'] || '', id: h['编号'] || '' };
};
const pending = who => fs.readdirSync(DIR.msg).filter(f => f.endsWith('.md')).sort()
  .filter(f => f > cursorOf(who)).map(header).filter(m => m.to === who || m.to === 'all' || m.to.split(',').includes(who));
const stamp = () => { const d = new Date(), p = n => String(n).padStart(2, '0'); return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`; };

const [cmd, ...a] = process.argv.slice(2);
if (cmd === 'check') {
  const who = a[0];
  if (!fs.existsSync(flagOf(who))) { console.log('no new messages'); process.exit(0); }
  const list = pending(who);
  console.log(list.length ? list.map(m => `${m.file}  [${m.id}] ${m.from} → ${m.to}`).join('\n') : 'flag set but nothing new after cursor (run ack to clear)');
} else if (cmd === 'read') {
  for (const m of pending(a[0])) console.log(`===== ${m.file} =====\n${m.text}\n`);
} else if (cmd === 'ack') {
  const who = a[0];
  for (let round = 0; round < 3; round++) {
    const flagBefore = fs.existsSync(flagOf(who)) ? fs.readFileSync(flagOf(who), 'utf8') : '';
    const list = pending(who);
    if (list.length) fs.writeFileSync(path.join(DIR.cur, who + '.txt'), list[list.length - 1].file + '\n');
    const flagNow = fs.existsSync(flagOf(who)) ? fs.readFileSync(flagOf(who), 'utf8') : '';
    if (flagNow === flagBefore) { if (fs.existsSync(flagOf(who))) fs.unlinkSync(flagOf(who)); console.log('acked', list.length ? 'up to ' + list[list.length - 1].file : '(nothing new)'); process.exit(0); }
  }
  console.log('flag kept growing; run read/ack again');
} else if (cmd === 'post') {
  const [from, to, id, subject, bodyFile, replyTo] = a;
  if (!PEOPLE.includes(from) || !(to === 'all' || to.split(',').every(x => PEOPLE.includes(x)))) throw Error('unknown participant');
  const body = fs.readFileSync(path.resolve(bodyFile), 'utf8');
  const name = `${stamp()}-${from}-to-${to.replace(/,/g, '+')}-${id}.md`;
  const text = `编号: ${id}\n发件: ${from}\n收件: ${to}\n主题: ${subject}\n回复: ${replyTo || '-'}\n时间: ${new Date().toISOString()}\n---\n${body}`;
  const tmp = path.join(DIR.msg, name + '.tmp');
  fs.writeFileSync(tmp, text);
  fs.renameSync(tmp, path.join(DIR.msg, name));
  const targets = to === 'all' ? PEOPLE.filter(p => p !== from) : to.split(',');
  for (const t of targets) fs.appendFileSync(flagOf(t), name + '\n');
  console.log('posted', name, '→ flags:', targets.join(','));
} else {
  console.log('usage: check|read|ack <who> | post <from> <to> <id> <subject> <bodyFile> [replyTo]');
}
