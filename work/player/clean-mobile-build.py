from pathlib import Path
p=Path('work/player/build.cjs');s=p.read_text(encoding='utf-8');s=s.replace("read('work/player/mobile-battle.js')", "read('work/player/mobile-battle.js')+'\\n'+read('work/player/mobile-battle-clean.js')");p.write_text(s,encoding='utf-8')
