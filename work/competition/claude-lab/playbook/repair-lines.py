# Repair playbook lines that failed in the engine, with DeepSeek (2026-11-29).
#   python repair-lines.py <faction> <lines.json> [more lines.json ...]
# Reads run-<faction>.json (run-lines.cjs) for every line whose status is not "ok", sends DS the card texts, the line,
# the executor errors, the measured result and the engine log, and asks for a corrected line or a verdict to drop it.
# Writes lines-<faction>.repaired.json: {"lines":[...all ok lines unchanged + repaired lines...], "dropped":{id:why}}.
import json, runpy, sys, concurrent.futures
from pathlib import Path

ROOT = Path(__file__).resolve().parents[4]
HERE = Path(__file__).resolve().parent
lab = runpy.run_path(str(ROOT / 'work/deepseek-card-lab.py'), run_name='lab')
request = lab['request']
request.__globals__['KEY'] = lab['saved_key']()      # never printed

faction, files = sys.argv[1], sys.argv[2:]
cards = json.loads((HERE / 'cards-now.json').read_text(encoding='utf-8'))['cards']
lines = [l for f in files for l in json.loads(Path(f).read_text(encoding='utf-8')).get('lines', [])]
runs = {r['id']: r for r in json.loads((HERE / f'run-{faction}.json').read_text(encoding='utf-8'))}
pool = list(json.loads((HERE / f'coverage-{faction}.json').read_text(encoding='utf-8'))['roles'].keys())
card_text = '\n'.join(
    f"{k} | {cards[k]['name']} | {'怪物' if cards[k]['kind']=='unit' else '魔法'} | 部署{cards[k]['deploy']}s" +
    (f" | {cards[k]['atk']}/{cards[k]['hp']}" if cards[k]['kind'] == 'unit' else '') + f" | {cards[k]['text']}" for k in pool)

RULES = '''执行器规则（修正时必须遵守）：
- 场景：己方第 2 回合 0 秒开始，每回合 30 秒，双方轮流。敌方由引擎 AI 操作，场上有 2 只（清场/保命线为 4 只）已登场的初生结点（4/5，登场抽一张），会在它的回合攻击。
- when 里的牌按区域预先摆好（hand/board 已登场/grave/deck/exiled 除外区）；steps 里 play 的牌若不在 when 中会自动放进手牌。
- play：从手牌打出后立即进入下一步，不等部署完成；所有步骤结束后统一等部署结算。
- ability：怪物/魔法的“可发动”效果。若是登场时、倒计时结束时、进入墓地时、对方回合从手牌丢弃等时点效果，执行器会等待该时点出现并按 target 选择；若该效果是强制效果（规则文字没有“可发动”），不要写 ability 步骤，它会自动结算。
- attack：等该怪物就位后攻击 target。wait：一直推进到己方下个回合开始（中间敌方回合会攻击）。
- target 只能是：none|enemy_unit_best|enemy_unit_any|enemy_hero|own_unit:key|deck:key|grave:key|hand:key。
- 部署时间超过本回合剩余时间的怪物，到回合结束仍未完成部署会被结算掉；长部署牌必须提前开始部署或配合减时。'''

def repair(line):
    r = runs.get(line['id'])
    prompt = f'''你是集换式卡牌游戏《行走异度》的高手玩家。下面这条连招线在真实引擎里没有按预期打出来。请根据规则文字和执行日志修正它。

## 卡池（key | 名称 | 类型 | 部署时间 | 身材 | 规则文字）
{card_text}

## {RULES}

## 原连招线
{json.dumps(line, ensure_ascii=False)}

## 实测
状态：{r['status']}；执行器错误：{r['errors']}；未达成：{r['shortfalls']}
实际结果：{json.dumps(r['result'], ensure_ascii=False)}
执行器记录：{r['log']}
引擎日志（时间 秒，事件）：
{chr(10).join(r['engineLog'])}

## 要求
1. 先判断失败原因（线写错 / 前提不现实 / 收益估高 / 根本不成立）。
2. 能修就输出修正后的完整连招线（同一 id，格式同原线；payoff 改成实际能达到的数值）；根本不成立就判定删除。
3. 只输出 JSON：{{"diagnosis":"不超过60字","action":"fix|drop","line":修正后的线或null}}'''
    res = request('/chat/completions', {
        'model': 'deepseek-flash', 'temperature': 0.2, 'max_tokens': 4000,
        'thinking': {'type': 'disabled'}, 'response_format': {'type': 'json_object'},
        'messages': [{'role': 'user', 'content': prompt}]})
    return line['id'], json.loads(res['choices'][0]['message']['content'])

todo = [l for l in lines if runs.get(l['id'], {}).get('status') != 'ok']
keep = [l for l in lines if runs.get(l['id'], {}).get('status') == 'ok']
out, dropped, notes = list(keep), {}, {}
with concurrent.futures.ThreadPoolExecutor(6) as pool_:
    for lid, d in pool_.map(repair, todo):
        notes[lid] = d.get('diagnosis', '')
        if d.get('action') == 'fix' and d.get('line'):
            d['line']['id'] = lid
            out.append(d['line'])
        else:
            dropped[lid] = d.get('diagnosis', '')
(HERE / f'lines-{faction}.repaired.json').write_text(json.dumps({'lines': out, 'dropped': dropped, 'diagnosis': notes}, ensure_ascii=False, indent=1), encoding='utf-8')
print(faction, 'kept', len(keep), 'repaired', len(out) - len(keep), 'dropped', len(dropped))
for lid, why in notes.items(): print(' ', lid, ('[删]' if lid in dropped else '[修]'), why)
