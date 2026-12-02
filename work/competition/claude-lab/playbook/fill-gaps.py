# Fill coverage gaps with DeepSeek (2026-11-29, playbook pilot).
#   python fill-gaps.py <faction>
# Reads coverage-<faction>.json (coverage.cjs), cards-now.json and lines-<faction>.raw.json.
# Writes lines-<faction>.channels.json, lines-<faction>.solo.json, lines-<faction>.edges.json and lines-<faction>.extra.json.
import json, runpy, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[4]
HERE = Path(__file__).resolve().parent
lab = runpy.run_path(str(ROOT / 'work/deepseek-card-lab.py'), run_name='lab')
request = lab['request']
request.__globals__['KEY'] = lab['saved_key']()      # never printed

faction = sys.argv[1]
cov = json.loads((HERE / f'coverage-{faction}.json').read_text(encoding='utf-8'))
cards = json.loads((HERE / 'cards-now.json').read_text(encoding='utf-8'))['cards']
lines = json.loads((HERE / f'lines-{faction}.raw.json').read_text(encoding='utf-8'))['lines']
pool = list(cov['roles'].keys())
card_lines = '\n'.join(
    f"{k} | {cards[k]['name']} | {'怪物' if cards[k]['kind']=='unit' else '魔法'} | 部署{cards[k]['deploy']}s" +
    (f" | {cards[k]['atk']}/{cards[k]['hp']}" if cards[k]['kind'] == 'unit' else '') + f" | {cards[k]['text']}" for k in pool)
CH_NAME = {'grave': '进入墓地（送墓、破坏、丢弃）', 'banish': '被除外', 'bounce': '从场上回到手牌'}
generic = cov['generic']
specific = [e for e in cov['openEdges'] if not all(c in generic for c in e['chans'])]
existing = '\n'.join(f"- {l['id']}：{l['name']}" for l in lines)

prompt = f'''你是集换式卡牌游戏《行走异度》的高手玩家，正在为出牌 AI 补全「{faction}」阵营的打法知识。

## 卡池（key | 名称 | 类型 | 部署时间 | 身材 | 规则文字）
{card_lines}

## 已有连招线（不要重复）
{existing}

## 任务 A：通用联动分值表
以下事件在本阵营里几乎所有卡都会涉及，AI 不按固定连招处理，而是按分值挑目标：{', '.join(f"{c}={CH_NAME.get(c, c)}" for c in generic)}。
对卡池里每一张卡，给出“这张卡发生该事件时，对己方的价值”，-3 到 +5 的整数：+5=核心收益（触发强力效果），0=无所谓，负数=亏（例如失去关键场面）。
并用一句话说明（不超过 25 字）。

## 任务 B：没有着落的卡
{json.dumps([{'k': c['k'], 'name': c['name']} for c in cov['uncoveredCards']], ensure_ascii=False)}
每张要么写一条新连招线（格式同下），要么判定为“单卡独立使用”并说明什么时候打出（不超过 40 字）。

## 任务 C：具体联动逐对判断（a 提供事件，b 受益）
{json.dumps([{'a': e['a'], 'b': e['b'], 'an': e['an'], 'bn': e['bn'], 'chans': e['chans']} for e in specific], ensure_ascii=False)}
每对判断是否成立：ok=true 时给出一条连招线（可多对合并为一条线，在 covers 里列出它覆盖的 "a|b"）；ok=false 时说明原因（不超过 30 字）。

## 连招线格式
{{"id":"英文id","name":"中文名","goal":"clear|burn|protect|tempo|value",
 "when":{{"hand":[],"board":[],"grave":[],"deck":[],"enemyUnitsAtLeast":0,"enemyHpAtMost":99,"myHpAtMost":99,"myTurn":true}},
 "steps":[{{"do":"play|ability|attack|wait","card":"key","n":1,"target":"none|enemy_unit_best|enemy_unit_any|enemy_hero|own_unit:key|deck:key|grave:key|hand:key","note":"不超过40字"}}],
 "payoff":{{"heroDamage":0,"enemyUnitsRemoved":0,"cardsDrawn":0,"turnsProtected":0}},"abortIf":[],"covers":["a|b"]}}
只用卡池里的 key；每一步必须是规则文字明确允许的动作，不确定写进 note，不要编造效果。

## 输出（只输出 JSON）
{{"channels":{{"<事件>":{{"values":{{"key":数字}},"why":{{"key":"说明"}}}}}},
 "solo":{{"key":"何时打出"}},
 "edges":{{"a|b":{{"ok":true或false,"why":"说明"}}}},
 "lines":[连招线...]}}'''

res = request('/chat/completions', {
    'model': 'deepseek-flash', 'temperature': 0.2, 'max_tokens': 16000,
    'thinking': {'type': 'disabled'},
    'response_format': {'type': 'json_object'},
    'messages': [{'role': 'user', 'content': prompt}]})
text = res['choices'][0]['message']['content']
(HERE / f'fill-{faction}.raw.json').write_text(text, encoding='utf-8')
data = json.loads(text)
(HERE / f'lines-{faction}.channels.json').write_text(json.dumps(data.get('channels', {}), ensure_ascii=False, indent=1), encoding='utf-8')
(HERE / f'lines-{faction}.solo.json').write_text(json.dumps(data.get('solo', {}), ensure_ascii=False, indent=1), encoding='utf-8')
(HERE / f'lines-{faction}.edges.json').write_text(json.dumps(data.get('edges', {}), ensure_ascii=False, indent=1), encoding='utf-8')
(HERE / f'lines-{faction}.extra.json').write_text(json.dumps({'lines': data.get('lines', [])}, ensure_ascii=False, indent=1), encoding='utf-8')
print(faction, 'channels', {k: len(v.get('values', {})) for k, v in data.get('channels', {}).items()}, 'solo', len(data.get('solo', {})),
      'edges', len(data.get('edges', {})), 'lines', len(data.get('lines', [])), '| finish', res['choices'][0].get('finish_reason'))
