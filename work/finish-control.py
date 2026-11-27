from pathlib import Path
p=Path('work/time-pact-turnbased/ui-smoke.cjs');s=p.read_text(encoding='utf-8-sig');s=s.replace("vm.runInContext(`const r=game.p[0].hand.find(u=>u.key==='rewinder')", "vm.runInContext(`{const r=game.p[0].hand.find(u=>u.key==='rewinder')").replace("game.active=0;inspected=r.id;render();`,context)","game.active=0;inspected=r.id;render();}`,context)");p.write_text(s,encoding='utf-8')
p=Path('work/time-pact-turnbased/dist/engine.js');s=p.read_text(encoding='utf-8').replace('此效果最多累计+3。','此效果的当前攻击加成最多+3。');p.write_text(s,encoding='utf-8')
