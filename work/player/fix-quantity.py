from pathlib import Path
import json
p=Path('work/player/campaign-en.json');d=json.loads(p.read_text(encoding='utf-8'));d[' 张']=' cards';p.write_text(json.dumps(d,ensure_ascii=False,indent=2),encoding='utf-8')
