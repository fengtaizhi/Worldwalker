# Draft structured combo lines for one faction with DeepSeek (2026-11-29, playbook pilot).
#   python draft-lines.py <faction> <fixed-packs json> [extra notes file]
# Inputs: playbook/cards-now.json (dump-cards.cjs of the current build) and the faction's fixed packs (combo/risk notes).
# Output: playbook/lines-<faction>.raw.json (DeepSeek draft; Claude validates every line in the engine before use).
import json, runpy, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[4]          # .../new-chat
HERE = Path(__file__).resolve().parent
lab = runpy.run_path(str(ROOT / 'work/deepseek-card-lab.py'), run_name='lab')
request = lab['request']
request.__globals__['KEY'] = lab['saved_key']()      # never printed

faction, packs_file = sys.argv[1], Path(sys.argv[2])
notes = Path(sys.argv[3]).read_text(encoding='utf-8') if len(sys.argv) > 3 else ''
cards = json.loads((HERE / 'cards-now.json').read_text(encoding='utf-8'))['cards']
packs = json.loads(packs_file.read_text(encoding='utf-8-sig'))
keys = sorted({k for p in packs for k in p['cards']})
pool = {k: cards[k] for k in keys if k in cards}
card_lines = '\n'.join(
    f"{k} | {c['name']} | {'怪物' if c['kind']=='unit' else '魔法'} | 部署{c['deploy']}s" +
    (f" | {c['atk']}/{c['hp']}" if c['kind'] == 'unit' else '') + f" | {c['text']}" for k, c in pool.items())
pack_lines = '\n'.join(f"- {p['name']}（{','.join(p['cards'])}）连招：{p['combo']} 风险：{p.get('risk','')}" for p in packs)

SCHEMA = '''输出一个 JSON 对象 {"lines":[...]}，每条连招线格式：
{
 "id": "英文短横线id",
 "name": "中文名",
 "goal": "clear|burn|protect|tempo|value",
 "when": {
   "hand": ["key"], "board": ["key"], "grave": ["key"], "deck": ["key"],
   "enemyUnitsAtLeast": 0, "enemyHpAtMost": 99, "myHpAtMost": 99, "myTurn": true
 },
 "steps": [
   {"do": "play|ability|attack|wait", "card": "key", "n": 1,
    "target": "none|enemy_unit_best|enemy_unit_any|enemy_hero|own_unit:key|deck:key|grave:key|hand:key",
    "slot": "any|empty", "note": "为什么这样做/时机"}
 ],
 "payoff": {"heroDamage": 0, "enemyUnitsRemoved": 0, "cardsDrawn": 0, "turnsProtected": 0},
 "abortIf": ["条件文字"],
 "source": "卡包名或 owner"
}
字段说明：when 是发动前提（hand=手牌需有，board=己方场上需有且已登场，grave=己方墓地需有，deck=卡组需有），全部可省略；
steps 按顺序执行，ability 的 n 是效果编号（①=1）；goal 取 清场clear/烧血burn/保命protect/抢节奏tempo/资源value。
要求：
1. 只用下面卡池里的 key；每一步必须是规则文字明确允许的动作。不确定的写进 note，不要编造效果。
2. "wait" 表示等到己方下回合（例如先封住对方攻击宣言，下回合再清场）。
3. 覆盖：每个卡包的核心连招、跨包的强力组合、以及针对“对面铺满大身材白板怪物”的应对线。
4. 15~22 条，按重要性排序，note 每条不超过 40 字。只输出 JSON。'''

prompt = f'''你是集换式卡牌游戏《行走异度》的高手玩家。下面是「{faction}」阵营的卡池与固定卡包的连招说明。
请把它们整理成可以交给出牌 AI 执行的结构化连招线。

## 卡池（key | 名称 | 类型 | 部署时间 | 身材 | 规则文字）
{card_lines}

## 固定卡包连招说明
{pack_lines}

## 所有者的实战经验
{notes}

## 输出格式
{SCHEMA}'''

res = request('/chat/completions', {
    'model': 'deepseek-flash', 'temperature': 0.3, 'max_tokens': 16000,
    'thinking': {'type': 'disabled'},
    'response_format': {'type': 'json_object'},
    'messages': [{'role': 'user', 'content': prompt}]})
text = res['choices'][0]['message']['content']
out = HERE / f'lines-{faction}.raw.json'
out.write_text(text, encoding='utf-8')
(HERE / f'prompt-{faction}.txt').write_text(prompt, encoding='utf-8')
data = json.loads(text)
print(faction, 'lines:', len(data.get('lines', [])), '->', out.name, '| finish', res['choices'][0].get('finish_reason'), '| tokens', res.get('usage', {}).get('total_tokens'))
