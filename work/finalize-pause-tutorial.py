from pathlib import Path
code=Path('work/add-tutorial-zh.py').read_text(encoding='utf-8')
pack="from pathlib import Path\nimport base64,shutil,zipfile\nd=Path('work/time-pact-simple-turnbased/dist')\n"+code[code.index('# Update only'):code.index('# Reuse the same')]
Path('work/package-simple-zh.py').write_text(pack,encoding='utf-8')
extra=Path('work/check-pause-tutorial.cjs').read_text(encoding='utf-8')
for name in ['test-english.cjs','test-tutorial-zh.cjs']:
 p=Path('work')/name;s=p.read_text(encoding='utf-8')
 if '// Runs in each localized' not in s:p.write_text(s+'\n'+extra,encoding='utf-8')
