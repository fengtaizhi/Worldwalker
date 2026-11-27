from pathlib import Path
p=Path('work/time-pact-turnbased/dist/engine.js');s=p.read_text(encoding='utf-8');s=s.replace('// A frozen rehearsal',Path('work/garrison-extension.js').read_text(encoding='utf-8-sig')+'\n// A frozen rehearsal',1);s=s.replace("'amulet2','guard2'].includes", "'amulet2','guard2','veteran1'].includes",1);p.write_text(s,encoding='utf-8')
