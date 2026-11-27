from pathlib import Path
p=Path('work/adventure/check-release.cjs');s=p.read_text(encoding='utf-8').replace("'work/adventure/test-config.cjs'","'work/adventure/test-config.cjs','work/adventure/test-setup.cjs'");p.write_text(s,encoding='utf-8')
