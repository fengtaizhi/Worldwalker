from pathlib import Path
p=Path('work/time-pact-turnbased/dist/engine.js');s=p.read_text(encoding='utf-8').replace("'guard2','veteran1'].includes", "'guard2','veteran1','recorder2'].includes");p.write_text(s,encoding='utf-8')
