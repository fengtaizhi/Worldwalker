# 2026-11-29: card change table (Markdown) + catalog update (xlsx), from build dumps.
#   python -I magic/card-changes.py   (run from work/competition/claude-lab)
# Inputs: magic/cards-907a755f.json (frozen contest build, before the 11-28 full buff),
#         magic/cards-49743302.json (current dev build), old/new fixed packs.
import copy, json, re, sys
from pathlib import Path
import openpyxl

LAB = Path(__file__).resolve().parent
ROOT = LAB.parents[3]
OLD = json.loads((LAB / 'cards-907a755f.json').read_text(encoding='utf-8'))
NEW = json.loads((LAB / 'cards-49743302.json').read_text(encoding='utf-8'))
A, B = OLD['cards'], NEW['cards']
CATALOG = ROOT / 'outputs/行走异度-卡牌图鉴编辑表-开发版.xlsx'
REPORT = ROOT / 'outputs/行走异度-卡牌修改对照表-20261129.md'
DATE = '2026-11-29'

wb = openpyxl.load_workbook(CATALOG)
ws = wb['卡牌编辑']
rows = {ws.cell(r, 1).value: r for r in range(8, ws.max_row + 1) if ws.cell(r, 1).value}
group_of = {k: ws.cell(r, 3).value for k, r in rows.items()}
KIND = lambda c: '怪物' if c['kind'] == 'unit' else ('持续魔法' if c['spellType'] == 'persistent' else '即时魔法')

FULL_BUFF = '怪物全面加强（11-28）：逐级试加，取单卡价值达到 +3 的最小一档。'
AMBUSH = '原①选“敌方未登场怪物”，交替回合下几乎没有目标；无目标时改为伏期（敌方下一只入场怪物本回合无法完成部署）。'
REASON = {
 'backtiderule': '落潮原目标“敌方部署中的牌”在己方回合几乎不存在，改为给己方怪物护盾。',
 'tidecutline': '原目标“敌方部署中的牌”几乎不存在；改为延后敌方已登场怪物攻击，无目标时己方下一张潮位牌部署−2秒。',
 'edict': AMBUSH, 'reprieve': AMBUSH, 'delaynote': AMBUSH, 'borrowed': AMBUSH, 'arbiter': AMBUSH,
 'seal': AMBUSH + ' 部署 9→6 秒。',
 'fracture': '中立加强：伤害 4→7，可选择敌方角色（解场与斩杀两用，所有者提议），部署 4→3 秒。',
 'gale': '中立加强：全体伤害 1→3，部署 5→4 秒。',
 'auroraimpact': '中立加强：全体伤害 3→4，部署 15→8 秒。',
 'nailedroad': '中立加强：越线伤害 1→2，部署 4→3 秒。',
 'contract': '中立加强：①抽两张放回一张 → 抽三张放回一张（保留契约风味），部署 15→6 秒。',
 'sundial': '中立加强：①抽一张 → 抽两张，部署 8→5 秒。',
 'edgeinscription': '中立加强：+5/+0 → +5/+2。', 'vigorinscription': '中立加强：+0/+5 → +1/+5。',
 'hasteinscription': '中立加强：附加 +2/+2（原只缩短攻击间隔）。',
 'sinkline': '中立加强：部署 7→4 秒（双方共沉保留）。', 'warhunt': '中立加强：部署 5→3 秒。',
 'leaveposition': '中立加强：部署 5→3 秒。', 'monument': '中立加强：部署 10→5 秒。', 'broker': '中立加强：部署 3→2 秒。',
}
NEW_REASON = {
 'tidescribe': '潮位体系补全·检索：对标抄名侍祭，补潮位魔法检索。',
 'flowchronicle': '潮位体系补全·涨潮兑现：把涨潮结算次数换成牌。',
 'ebbreaper': '潮位体系补全·落潮兑现：对标余魂窑，按落潮结算次数烧血。',
 'tidechorus': '潮位体系补全·集中结算：对标请柬，让多张潮位牌同回合结算。',
 'tideoath': '潮位体系补全·保命：复用灰盾的免伤标记。',
}
def fmt(v): return '—' if v is None else str(v)
def stat(c): return f"{c['atk']}/{c['hp']}" if c['kind'] == 'unit' else '魔'
changed = [k for k in B if k in A and any(A[k][f] != B[k][f] for f in ('deploy', 'atk', 'hp', 'duration', 'text', 'kind', 'spellType'))]
added = [k for k in B if k not in A]
units = [k for k in changed if B[k]['kind'] == 'unit' and k not in REASON]
effects = [k for k in changed if k in REASON]
other = [k for k in changed if k not in units and k not in effects]
if other: sys.exit('unclassified changes: ' + ', '.join(other))

# ---------- Markdown report ----------
md = [f'# 行走异度 · 卡牌修改对照表 · {DATE}', '',
      f"基准：比赛冻结版 `{OLD['build'][:8]}`（11-28 全面加强之前）。现状：开发版 `{NEW['build'][:8]}`（`outputs/行走异度-电脑开发版-长战役.html`）。",
      '数据由两版构建的卡牌表逐字段比较生成（`work/competition/claude-lab/magic/card-changes.py`），不是手抄。',
      f'合计：新增 {len(added)} 张，改动 {len(changed)} 张（怪物加强 {len(units)} 张，效果/魔法改动 {len(effects)} 张）。全部未提交。', '']
md += ['## 一、新增卡牌（潮位，5 张）', '', '| 卡牌 | 类型 | 部署 | 攻/血 | 效果 | 用途 |', '|---|---|---|---|---|---|']
for k in added:
    c = B[k]
    dur = f"（持续 {c['duration']} 秒）" if c['duration'] else ''
    md.append(f"| {c['short']} | {KIND(c)}{dur} | {c['deploy']} | {stat(c) if c['kind']=='unit' else '—'} | {c['text']} | {NEW_REASON.get(k,'')} |")
md += ['', '## 二、效果与魔法改动（%d 张）' % len(effects), '', '| 卡牌 | 字段 | 部署 | 改前 | 改后 | 原因 |', '|---|---|---|---|---|---|']
for k in sorted(effects, key=lambda k: (group_of.get(k) or '', k)):
    a, b = A[k], B[k]
    dep = f"{a['deploy']}→{b['deploy']}" if a['deploy'] != b['deploy'] else str(b['deploy'])
    before = a['text'] if a['text'] != b['text'] else '（文字不变）'
    after = b['text'] if a['text'] != b['text'] else '（文字不变）'
    if a['kind'] == 'unit' and (a['atk'], a['hp']) != (b['atk'], b['hp']): dep += f"；{stat(a)}→{stat(b)}"
    md.append(f"| {b['short']} | {group_of.get(k) or b['faction']} | {dep} | {before} | {after} | {REASON[k]} |")
md += ['', '## 三、怪物加强（11-28，%d 张）' % len(units), '', FULL_BUFF + ' 敌人卡组里的同名怪物同样变强。', '',
       '| 卡牌 | 字段 | 攻/血 改前 | 攻/血 改后 | 部署 改前 | 部署 改后 | 文字 |', '|---|---|---|---|---|---|---|']
for k in sorted(units, key=lambda k: (group_of.get(k) or '', k)):
    a, b = A[k], B[k]
    txt = '持续秒数同步更新' if a['text'] != b['text'] else ''
    md.append(f"| {b['short']} | {group_of.get(k) or b['faction']} | {stat(a)} | **{stat(b)}** | {a['deploy']} | {('**%s**' % b['deploy']) if a['deploy'] != b['deploy'] else b['deploy']} | {txt} |")

# ---------- pack changes ----------
def packs(path): return {p['id']: p for p in json.loads(Path(path).read_text(encoding='utf-8-sig'))}
old_tide = {'tide_first_reading': ['tidepicker', 'tidewatch', 'flowrule', 'tidegate', 'ebbguard', 'backtiderule'],
            'tide_ebb_watch': ['ebbwarden', 'ebbcache', 'tidecut', 'tidemark', 'dualtidemark', 'ebbhaul'],
            'tide_full_call': ['fulltidecall', 'flowcall', 'doubletide', 'tidetable', 'sunkentider', 'undertowdiver'],
            'tide_verdict': ['fulltideverdict', 'tidecolossus', 'tidecutline', 'ebbguard', 'tidewatch', 'dualtidemark']}
old_shadow = {'shadow_boundary_ledger': ['recorder', 'delaynote', 'archive', 'spark', 'shell', 'fracture'],
              'shadow_last_watch': ['ceasefire', 'delaynote', 'weaveanchor', 'shell', 'mend', 'lantern'],
              'shadow_crossing_evidence': ['ceasefire', 'delaynote', 'nailedroad', 'warhunt', 'sinkline', 'shell']}
old_weave = {p['id']: p['cards'] for p in json.loads((LAB / 'fixed-packs-weave-neutral.before-20261129.json').read_text(encoding='utf-8-sig'))}
now = {**packs(ROOT / 'work/fixed-packs-tide.json'), **packs(ROOT / 'work/fixed-packs-shadow-arms.json'), **packs(ROOT / 'work/fixed-packs-weave-neutral.json')}
names = lambda ks: '、'.join(B[k]['short'] for k in ks)
md += ['', '## 四、固定卡包变动', '', '| 卡包 | 阵营 | 改前 | 改后 |', '|---|---|---|---|']
for label, table in (('潮位', old_tide), ('树影', old_shadow), ('魔网/中立', old_weave)):
    for pid, before in table.items():
        after = now[pid]['cards']
        if before == after: continue
        md.append(f"| {now[pid]['name']} | {label} | {names(before)} | {names(after)} |")
md += ['', '## 五、规则说明', '',
       '- **伏期**：直到敌方下一个回合结束，敌方下一只入场的怪物本回合无法完成部署（回合结束时按超时除外）。六张树影牌在原①效果无目标时改为伏期。',
       '- **断章冲击打敌方角色**：AI 在能斩杀，或敌方场上没有怪物时选择角色；其余情况仍按原评分打怪物。',
       '- 双方共用同一张卡表：敌人卡组里的这些牌同样生效。', '']
REPORT.write_text('\n'.join(md), encoding='utf-8')

# ---------- catalog update ----------
def split_text(text, duration_prefix=True):
    general, parts, cur = [], {'①': [], '②': [], '③': []}, None
    for s in [x + '。' for x in text.split('。') if x.strip()]:
        lead = s.lstrip()[:1]
        if lead in parts: cur = lead
        (parts[cur] if cur else general).append(s)
    return ''.join(general) or None, *[''.join(parts[m]) or None for m in '①②③']
def note(r, msg):
    old = ws.cell(r, 15).value
    ws.cell(r, 15).value = (old + '\n' if old else '') + f'{DATE}：{msg}'
log = []
for k in changed:
    r = rows.get(k)
    if not r: sys.exit('catalog has no row for ' + k)
    a, b = A[k], B[k]
    parts = []
    if ws.cell(r, 5).value != b['deploy']: ws.cell(r, 5).value = b['deploy']; parts.append(f"部署 {a['deploy']}→{b['deploy']}")
    if b['kind'] == 'unit' and (ws.cell(r, 6).value, ws.cell(r, 7).value) != (b['atk'], b['hp']):
        ws.cell(r, 6).value, ws.cell(r, 7).value = b['atk'], b['hp']; parts.append(f"攻血 {stat(a)}→{stat(b)}")
    if a['text'] != b['text']:
        for col, v in zip((8, 9, 10, 11), split_text(b['text'])): ws.cell(r, col).value = v
        parts.append('效果文字更新')
    if parts:
        note(r, '；'.join(parts) + '。' + (REASON.get(k) or FULL_BUFF))
        log.append(k)
# New cards: append after the last tide row with the same row styles (alternating fill).
last = max(rows.values())
for i, k in enumerate(added):
    r = last + 1 + i
    src = ws.cell(last - 1 if (i % 2 == 0) else last, 1).row  # alternate the two previous row styles
    for col in range(1, 16):
        ws.cell(r, col)._style = copy.copy(ws.cell(src, col)._style)
    c = B[k]
    general, e1, e2, e3 = split_text(c['text'])
    vals = [k, c['short'], '潮位', KIND(c), c['deploy'], c['atk'], c['hp'], general, e1, e2, e3, 0, None, c['lore'], f'{DATE} 潮位体系补全新增。{NEW_REASON[k]}']
    for col, v in enumerate(vals, 1): ws.cell(r, col).value = v
total = len(rows) + len(added)
ws.cell(3, 1).value = f"{total} 张实装卡 · {DATE} · 来源：行走异度-电脑开发版-长战役.html（SHA-256 {NEW['build'][:8]}…）"
wb.save(CATALOG)
print('report', REPORT.name, '| catalog rows updated', len(log), 'added', len(added), 'total', total)
