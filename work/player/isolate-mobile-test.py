from pathlib import Path
p=Path('work/player/test-mobile.cjs');s=p.read_text(encoding='utf-8-sig');s=s.replace('async function next(){const final=',"async function next(){console.log('NEXT',await w.evaluate(()=>tutorial.step));const final=")
a=s.index('await w.evaluate(()=>{\n const source=');b=s.index('assert.equal(await w.evaluate(()=>tutorial.step),4);',a)
s=s[:a]+'''await tap('[data-hand][data-key="rebirth"]');await tap('#board0 [data-slot="1"]');''' +s[b:]
p.write_text(s,encoding='utf-8')
