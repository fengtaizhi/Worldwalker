from pathlib import Path
p=Path('work/adventure/simulate.cjs');s=p.read_text(encoding='utf-8');a=s.index('const g=new Game(');b=s.index('g.running=true;',a);s=s[:a]+'const g=C.enemies.setup(Game,C.battleSpec(r),true);\n '+s[b:];p.write_text(s,encoding='utf-8')
