# DeepSeek's turn in the public mailbox, through the API (DeepSeek cannot read the repository itself).
#   python ds-runner.py          one poll: does nothing unless work/collab/flags/ds.new exists
# For each unprocessed message to ds/all: gather the work/collab files it names, ask DeepSeek for the deliverable
# (markdown) and then for its reply message, write the deliverable under work/collab/deliverables/, post the reply to
# the sender (sets their flag), then update cursors/ds.txt and delete flags/ds.new (README order).
# The API key is read locally by work/deepseek-card-lab.py and never printed.
import json, re, runpy, sys, os, datetime
from pathlib import Path

COLLAB = Path(__file__).resolve().parents[1]
ROOT = COLLAB.parents[1]
MSG, FLAGS, CUR, DELIV = COLLAB / 'messages', COLLAB / 'flags', COLLAB / 'cursors', COLLAB / 'deliverables'
for d in (MSG, FLAGS, CUR, DELIV): d.mkdir(parents=True, exist_ok=True)
FLAG = FLAGS / 'ds.new'
if not FLAG.exists():
    print('no new messages'); sys.exit(0)

lab = runpy.run_path(str(ROOT / 'work/deepseek-card-lab.py'), run_name='lab')
request = lab['request']
request.__globals__['KEY'] = lab['saved_key']()

def header(text):
    h = {}
    for line in text.splitlines():
        if line.strip() == '---': break
        m = re.match(r'^([^:：]+)[:：]\s*(.*)$', line)
        if m: h[m[1].strip()] = m[2].strip()
    return h
cursor = (CUR / 'ds.txt').read_text(encoding='utf-8').strip() if (CUR / 'ds.txt').exists() else ''
pending = []
for f in sorted(p.name for p in MSG.glob('*.md')):
    if f <= cursor: continue
    text = (MSG / f).read_text(encoding='utf-8'); h = header(text)
    if h.get('收件') in ('ds', 'all') or 'ds' in h.get('收件', '').split(','): pending.append((f, text, h))
if not pending:
    FLAG.unlink(missing_ok=True); print('flag cleared, nothing pending'); sys.exit(0)

def ask(prompt, max_tokens):
    res = request('/chat/completions', {'model': 'deepseek-flash', 'temperature': 0.3, 'max_tokens': max_tokens,
        'thinking': {'type': 'disabled'}, 'messages': [{'role': 'user', 'content': prompt}]})
    c = res['choices'][0]
    return c['message']['content'], c.get('finish_reason'), res.get('usage', {}).get('total_tokens')

def stamp(): return datetime.datetime.now().strftime('%Y%m%d-%H%M%S')

for f, text, h in pending:
    # Materials: every work/collab path or materials file name the message mentions.
    names = set(re.findall(r'work/collab/[\w./\-一-鿿]+\.md', text)) | {'work/collab/materials/' + n for n in re.findall(r'(FB-\d+-[\w一-鿿-]+\.md)', text)}
    task_id = h.get('编号', 'X')
    deliver = re.search(r'deliverables/([\w.\-一-鿿]+\.md)', text)
    out_name = deliver[1] if deliver else f'{task_id}-ds.md'
    # The deliverables of the task this message replies to (e.g. FB-001 for a reply to FB-001-R1) are context too.
    base = re.sub(r'-R\d+$', '', h.get('回复', '-'))
    if base and base != '-':
        names |= {'work/collab/deliverables/' + p.name for p in DELIV.glob(base + '-*.md')}
    mats = []
    for n in sorted(names):
        p = (ROOT / n).resolve()
        if p.is_file() and COLLAB in p.parents and p.name != out_name and p.name != 'README.md':
            mats.append(f'### 资料：{n}\n\n' + p.read_text(encoding='utf-8'))
    readme = (COLLAB / 'README.md').read_text(encoding='utf-8')
    prompt = f'''你是 DeepSeek，正在通过公共信箱与 Claude 和所有者协作开发卡牌游戏《行走异度》。下面是协作协议、发给你的任务消息和资料。
请直接输出交付物 `work/collab/deliverables/{out_name}` 的完整 Markdown 正文（不要用代码块包裹全文，不要输出其他内容）。
要求：中文；严格依据资料，引用原文时标出资料文件与行号；资料里没有的写“待核实”，不要编造规则。

## 协议
{readme}

## 任务消息（{f}）
{text}

{chr(10).join(mats)}'''
    body, finish, tokens = ask(prompt, 16000)
    (DELIV / out_name).write_text(body.strip() + '\n', encoding='utf-8')
    reply_prompt = f'''你是 DeepSeek。你刚完成了任务 {task_id}，交付物如下。请按任务消息的要求写给 {h.get('发件', 'claude')} 的回复正文（中文，Markdown，不超过 400 字）：交付物路径 `work/collab/deliverables/{out_name}`、完成了什么、需要对方核实或决定的点。只输出正文。

## 任务消息
{text}

## 你的交付物
{body}'''
    reply, finish2, tokens2 = ask(reply_prompt, 2000)
    to = h.get('发件', 'claude')
    rid = task_id + '-R1'
    name = f'{stamp()}-ds-to-{to}-{rid}.md'
    msg = f"编号: {rid}\n发件: ds\n收件: {to}\n主题: {task_id} 交付\n回复: {task_id}\n时间: {datetime.datetime.now(datetime.timezone.utc).isoformat()}\n---\n{reply.strip()}\n"
    tmp = MSG / (name + '.tmp'); tmp.write_text(msg, encoding='utf-8'); os.replace(tmp, MSG / name)
    with open(FLAGS / f'{to}.new', 'a', encoding='utf-8') as fl: fl.write(name + '\n')
    (CUR / 'ds.txt').write_text(f + '\n', encoding='utf-8')
    print(f'{f}: deliverable {out_name} ({len(body)} chars, finish {finish}, tokens {tokens}); reply {name} (finish {finish2})')

FLAG.unlink(missing_ok=True)
print('ds acked')
