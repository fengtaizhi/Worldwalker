from pathlib import Path
import json,re,base64,zipfile
dst=Path('work/time-pact-simple-turnbased-en/dist')
fragments=json.loads(Path('work/en-fragments.json').read_text(encoding='utf-8'))
mapping={}
for line in Path('work/en-translations.txt').read_text(encoding='utf-8').splitlines():
 i,t=line.split('|',1);mapping[fragments[int(i)]]=t
assert len(mapping)==len(fragments)
for f in ['index.html','app.js','engine.js','combat-fx.js','style.css']:
 p=dst/f;s=p.read_text(encoding='utf-8')
 s=re.sub(r'[\u3400-\u9fff][\u3400-\u9fff，。；：、！？“”「」《》（）…·／]*',lambda m:mapping[m[0]],s)
 s=s.replace('lang="zh-CN"','lang="en"')
 s=s.replace('CARD ARCHIVE / Card Details','CARD DETAILS').replace('OPPONENT FIELD / Enemy Field','OPPONENT FIELD').replace('YOUR FIELD / Your Field','YOUR FIELD')
 s=s.replace('timepact-turnbased-snowline-v2-config','timepact-simple-turnbased-en-config')
 s=s.replace('timepact-deck-library','timepact-en-deck-library')
 # English punctuation. Preserve JS operators and template expressions.
 s=s.replace('「','“').replace('」','”').replace('：',': ').replace('；','; ').replace('。','. ').replace('，',', ').replace('（',' (').replace('）',')')
 p.write_text(s,encoding='utf-8')
html=(dst/'index.html').read_text(encoding='utf-8')
html=html.replace('Card Stats & Copies · 30 types','Card Stats & Copies · 32 types')
html=html.replace('Worldwalker <small>PvE Tactical Pause</small>','Worldwalker <small>Turn-based · Simplified Response</small>')
(dst/'index.html').write_text(html,encoding='utf-8')
