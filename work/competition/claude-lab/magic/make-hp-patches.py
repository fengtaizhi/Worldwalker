# Make campaign/engine patches that scale both sides' HP, the rest heal and the match time limit (2026-11-29).
#   python make-hp-patches.py 1.5 2
import json, sys
from pathlib import Path
HERE = Path(__file__).resolve().parent
ENEMY = "(n.type==='boss'?44:n.type==='elite'?34:n.faction==='time'||n.depth===0?20:28)"
for arg in sys.argv[1:]:
    m = float(arg); tag = arg.replace('.', '')
    r = lambda x: str(int(round(x * m)))
    camp = [
        ["['startHp','我方初始生命 / 上限',36,", "['startHp','我方初始生命 / 上限'," + r(36) + ","],
        ["['restHeal','回复地点治疗量',14,", "['restHeal','回复地点治疗量'," + r(14) + ","],
        [ENEMY, f"(n.type==='boss'?{r(44)}:n.type==='elite'?{r(34)}:n.faction==='time'||n.depth===0?{r(20)}:{r(28)})"],
    ]
    src = [["DEFAULT.matchSeconds=300;", f"DEFAULT.matchSeconds={r(300)};"]]
    (HERE / f'camp-patch-hp{tag}.json').write_text(json.dumps(camp, ensure_ascii=False), encoding='utf-8')
    (HERE / f'src-patch-hp{tag}.json').write_text(json.dumps(src, ensure_ascii=False), encoding='utf-8')
    print(arg, '->', f'camp-patch-hp{tag}.json', f'src-patch-hp{tag}.json')
