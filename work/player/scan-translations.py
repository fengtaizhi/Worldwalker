import re,json
from pathlib import Path
files=['campaign.js','enemies.js','adventure.js','index.html','config.js']
parts=set()
for f in files:
 s=Path('work/adventure',f).read_text(encoding='utf-8-sig')
 parts.update(re.findall(r'[\u3400-\u9fff]+',s))
Path('work/player/cjk-parts.json').write_text(json.dumps(sorted(parts),ensure_ascii=False,indent=2),encoding='utf-8')
print('\n'.join(sorted(parts)))
