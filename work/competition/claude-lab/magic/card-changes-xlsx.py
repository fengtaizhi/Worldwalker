# 2026-11-29: the card change table as a workbook (same data as card-changes.py, no catalog edits).
#   python -I magic/card-changes-xlsx.py   (run from work/competition/claude-lab)
import json, sys
from pathlib import Path
import openpyxl
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side

LAB = Path(__file__).resolve().parent
ROOT = LAB.parents[3]
sys.path.insert(0, str(LAB))
OLD = json.loads((LAB / 'cards-907a755f.json').read_text(encoding='utf-8'))
NEW = json.loads((LAB / 'cards-49743302.json').read_text(encoding='utf-8'))
A, B = OLD['cards'], NEW['cards']
OUT = ROOT / 'outputs/行走异度-卡牌修改对照表-20261129.xlsx'

# Faction labels as the catalog writes them (read from the backup taken before today's catalog update).
cat = openpyxl.load_workbook(LAB / '卡牌图鉴编辑表-开发版.before-20261129.xlsx')['卡牌编辑']
group_of = {cat.cell(r, 1).value: cat.cell(r, 3).value for r in range(8, cat.max_row + 1) if cat.cell(r, 1).value}
KIND = lambda c: '怪物' if c['kind'] == 'unit' else ('持续魔法' if c['spellType'] == 'persistent' else '即时魔法')

FULL_BUFF = '怪物全面加强（11-28）：逐级试加，取单卡价值达到 +3 的最小一档。'
AMBUSH = '原①选“敌方未登场怪物”，交替回合下几乎没有目标；无目标时改为伏期。'
REASON = {
 'backtiderule': '落潮原目标“敌方部署中的牌”在己方回合几乎不存在，改为给己方怪物护盾。',
 'tidecutline': '原目标“敌方部署中的牌”几乎不存在；改为延后敌方已登场怪物攻击，无目标时己方下一张潮位牌部署−2秒。',
 'edict': AMBUSH, 'reprieve': AMBUSH, 'delaynote': AMBUSH, 'borrowed': AMBUSH, 'arbiter': AMBUSH,
 'seal': AMBUSH + '部署 9→6 秒。',
 'fracture': '伤害 4→7，可选择敌方角色（解场与斩杀两用，所有者提议），部署 4→3 秒。',
 'gale': '全体伤害 1→3，部署 5→4 秒。', 'auroraimpact': '全体伤害 3→4，部署 15→8 秒。',
 'nailedroad': '越线伤害 1→2，部署 4→3 秒。',
 'contract': '①抽两张放回一张 → 抽三张放回一张（保留契约风味），部署 15→6 秒。',
 'sundial': '①抽一张 → 抽两张，部署 8→5 秒。',
 'edgeinscription': '+5/+0 → +5/+2。', 'vigorinscription': '+0/+5 → +1/+5。', 'hasteinscription': '附加 +2/+2（原只缩短攻击间隔）。',
 'sinkline': '部署 7→4 秒（双方共沉保留）。', 'warhunt': '部署 5→3 秒。', 'leaveposition': '部署 5→3 秒。',
 'monument': '部署 10→5 秒。', 'broker': '部署 3→2 秒。',
}
CATEGORY = {**{k: '树影·伏期' for k in ('edict', 'reprieve', 'delaynote', 'borrowed', 'arbiter', 'seal')},
            'backtiderule': '潮位·改写目标', 'tidecutline': '潮位·改写目标'}
NEW_REASON = {
 'tidescribe': '检索：对标抄名侍祭，补潮位魔法检索。', 'flowchronicle': '涨潮兑现：把涨潮结算次数换成牌。',
 'ebbreaper': '落潮兑现：对标余魂窑，按落潮结算次数烧血。', 'tidechorus': '集中结算：对标请柬，让多张潮位牌同回合结算。',
 'tideoath': '保命：复用灰盾的免伤标记。',
}
changed = [k for k in B if k in A and any(A[k][f] != B[k][f] for f in ('deploy', 'atk', 'hp', 'duration', 'text', 'kind', 'spellType'))]
added = [k for k in B if k not in A]
units = sorted([k for k in changed if B[k]['kind'] == 'unit' and k not in REASON], key=lambda k: (group_of.get(k) or '', k))
effects = sorted([k for k in changed if k in REASON], key=lambda k: (CATEGORY.get(k, '中立加强'), k))
assert len(units) + len(effects) == len(changed)

# ---------- styles (match the catalog: Microsoft YaHei, dark header, alternating fill) ----------
FONT, BOLD = Font(name='Microsoft YaHei', size=10), Font(name='Microsoft YaHei', size=10, bold=True, color='FFFFFFFF')
TITLE, NOTE = Font(name='Microsoft YaHei', size=14, bold=True), Font(name='Microsoft YaHei', size=10, color='FF555555')
HEAD = PatternFill('solid', fgColor='FF24354B')
FILLS = [PatternFill('solid', fgColor='FFFFFFFF'), PatternFill('solid', fgColor='FFF2F6FA')]
UP = Font(name='Microsoft YaHei', size=10, bold=True, color='FF1F6E3A')
LINE = Border(bottom=Side(style='thin', color='FFD5DCE4'))
WRAP = Alignment(wrap_text=True, vertical='top')

wb = openpyxl.Workbook()
wb.remove(wb.active)
def sheet(title, subtitle, header, widths, rows, emphasis=()):
    ws = wb.create_sheet(title)
    ws['A1'] = title; ws['A1'].font = TITLE
    ws['A2'] = subtitle; ws['A2'].font = NOTE
    for c, (h, w) in enumerate(zip(header, widths), 1):
        cell = ws.cell(4, c, h); cell.font = BOLD; cell.fill = HEAD; cell.alignment = Alignment(vertical='center', wrap_text=True)
        ws.column_dimensions[openpyxl.utils.get_column_letter(c)].width = w
    for i, row in enumerate(rows):
        for c, v in enumerate(row, 1):
            cell = ws.cell(5 + i, c, v)
            cell.font = UP if (c in emphasis and v not in (None, '')) else FONT
            cell.fill = FILLS[i % 2]; cell.alignment = WRAP; cell.border = LINE
    ws.freeze_panes = 'C5'
    ws.auto_filter.ref = f'A4:{openpyxl.utils.get_column_letter(len(header))}{4 + len(rows)}'
    ws.row_dimensions[4].height = 22
    return ws

base = f"基准：比赛冻结版 {OLD['build'][:8]}（11-28 全面加强之前） · 现状：开发版 {NEW['build'][:8]} · 由两版构建的卡牌表逐字段比较生成"
sheet('新增卡牌', f'潮位体系补全新增 {len(added)} 张。' + base,
      ['卡牌ID', '卡牌名称', '所属卡组 / 字段', '类型', '部署（秒）', '持续（秒）', '攻击', '生命', '效果', '用途'],
      [18, 14, 12, 10, 9, 9, 7, 7, 60, 40],
      [[k, B[k]['short'], '潮位', KIND(B[k]), B[k]['deploy'], B[k]['duration'], B[k]['atk'], B[k]['hp'], B[k]['text'], NEW_REASON[k]] for k in added])

def diff(a, b): return b if a != b else None
sheet('效果与魔法改动', f'{len(effects)} 张。“改后”列只在数值有变化时填写；文字不变时效果两列留空。' + base,
      ['卡牌ID', '卡牌名称', '类别', '所属卡组 / 字段', '类型', '部署 改前', '部署 改后', '效果 改前', '效果 改后', '原因'],
      [16, 13, 14, 14, 10, 9, 9, 52, 52, 40],
      [[k, B[k]['short'], CATEGORY.get(k, '中立加强'), group_of.get(k) or B[k]['faction'], KIND(B[k]),
        A[k]['deploy'], diff(A[k]['deploy'], B[k]['deploy']),
        A[k]['text'] if A[k]['text'] != B[k]['text'] else None, B[k]['text'] if A[k]['text'] != B[k]['text'] else None, REASON[k]] for k in effects],
      emphasis=(7, 9))

sheet('怪物加强', f'11-28 怪物全面加强 {len(units)} 张。{FULL_BUFF}敌人卡组里的同名怪物同样变强。“改后”列只在有变化时填写。' + base,
      ['卡牌ID', '卡牌名称', '所属卡组 / 字段', '攻击 改前', '攻击 改后', '生命 改前', '生命 改后', '部署 改前', '部署 改后', '持续 改前', '持续 改后'],
      [18, 14, 16, 9, 9, 9, 9, 9, 9, 9, 9],
      [[k, B[k]['short'], group_of.get(k) or B[k]['faction'], A[k]['atk'], diff(A[k]['atk'], B[k]['atk']), A[k]['hp'], diff(A[k]['hp'], B[k]['hp']),
        A[k]['deploy'], diff(A[k]['deploy'], B[k]['deploy']), A[k]['duration'], diff(A[k]['duration'], B[k]['duration'])] for k in units],
      emphasis=(5, 7, 9, 11))

def packs(path): return {p['id']: p for p in json.loads(Path(path).read_text(encoding='utf-8-sig'))}
old = {'tide_first_reading': ['tidepicker', 'tidewatch', 'flowrule', 'tidegate', 'ebbguard', 'backtiderule'],
       'tide_ebb_watch': ['ebbwarden', 'ebbcache', 'tidecut', 'tidemark', 'dualtidemark', 'ebbhaul'],
       'tide_full_call': ['fulltidecall', 'flowcall', 'doubletide', 'tidetable', 'sunkentider', 'undertowdiver'],
       'tide_verdict': ['fulltideverdict', 'tidecolossus', 'tidecutline', 'ebbguard', 'tidewatch', 'dualtidemark'],
       'shadow_boundary_ledger': ['recorder', 'delaynote', 'archive', 'spark', 'shell', 'fracture'],
       'shadow_last_watch': ['ceasefire', 'delaynote', 'weaveanchor', 'shell', 'mend', 'lantern'],
       'shadow_crossing_evidence': ['ceasefire', 'delaynote', 'nailedroad', 'warhunt', 'sinkline', 'shell']}
old.update({p['id']: p['cards'] for p in json.loads((LAB / 'fixed-packs-weave-neutral.before-20261129.json').read_text(encoding='utf-8-sig'))})
family = {**{k: '潮位' for k in old if k.startswith('tide')}, **{k: '树影' for k in old if k.startswith('shadow')}}
now = {**packs(ROOT / 'work/fixed-packs-tide.json'), **packs(ROOT / 'work/fixed-packs-shadow-arms.json'), **packs(ROOT / 'work/fixed-packs-weave-neutral.json')}
names = lambda ks: '、'.join(B[k]['short'] for k in ks)
rows = []
for pid, before in old.items():
    after = now[pid]['cards']
    if before == after: continue
    out = [B[k]['short'] for k in before if k not in after or before.count(k) > after.count(k)]
    inn = [B[k]['short'] for k in after if k not in before or after.count(k) > before.count(k)]
    rows.append([pid, now[pid]['name'], family.get(pid, '魔网/中立'), now[pid].get('tier'), names(before), names(after), '、'.join(dict.fromkeys(out)), '、'.join(dict.fromkeys(inn))])
sheet('卡包变动', f'{len(rows)} 个固定卡包。包名、数量与阶段不变。',
      ['卡包ID', '卡包名称', '阵营', '阶段', '改前', '改后', '移出', '加入'],
      [24, 12, 11, 8, 44, 44, 26, 26], rows, emphasis=(8,))

ws = wb.create_sheet('说明')
lines = [('行走异度 · 卡牌修改对照表 · 2026-11-29', TITLE), (base, NOTE), ('', FONT),
         (f'合计：新增 {len(added)} 张；改动 {len(changed)} 张（效果与魔法 {len(effects)} 张、怪物加强 {len(units)} 张）；固定卡包 {len(rows)} 个。全部未提交。', FONT),
         ('伏期：直到敌方下一个回合结束，敌方下一只入场的怪物本回合无法完成部署（回合结束时按超时除外）。六张树影牌在原①效果无目标时改为伏期。', FONT),
         ('断章冲击打敌方角色：AI 在能斩杀，或敌方场上没有怪物时选择角色；其余情况仍按原评分打怪物。', FONT),
         ('双方共用同一张卡表：敌人卡组里的这些牌同样生效。', FONT),
         ('绿色加粗 = 改后的新值。', FONT),
         ('生成脚本：work/competition/claude-lab/magic/card-changes-xlsx.py；同内容的文字版：outputs/行走异度-卡牌修改对照表-20261129.md。', NOTE)]
for i, (t, f) in enumerate(lines, 1):
    ws.cell(i, 1, t).font = f; ws.cell(i, 1).alignment = Alignment(wrap_text=True, vertical='top')
ws.column_dimensions['A'].width = 120
wb.move_sheet('说明', offset=-4)
wb.save(OUT)
print(OUT.name, 'sheets', wb.sheetnames, 'rows', len(added), len(effects), len(units), len(rows))
