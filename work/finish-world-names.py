from pathlib import Path
for file in ['dist/app.js','dist/index.html','README.md','ui-smoke.cjs']:
 p=Path('work/time-pact-turnbased')/file;s=p.read_text(encoding='utf-8-sig');s=s.replace('获得余烬','获得速燃铭文').replace('获得回响','获得迟燃铭文').replace('小鬼','学徒').replace('狱火','余火');
 if file=='ui-smoke.cjs':s=s.replace("includes('余烬')","includes('速燃铭文')").replace("includes('引燃学徒')","includes('引燃小鬼')")
 p.write_text(s,encoding='utf-8')
p=Path('work/time-pact-turnbased/dist/engine.js');s=p.read_text(encoding='utf-8');i=s.index('const DECK_COUNTS=');s=s[:i]+s[i:].replace('获得余烬','获得速燃铭文').replace('获得回响','获得迟燃铭文').replace('小鬼','学徒').replace('狱火','余火');p.write_text(s,encoding='utf-8')
