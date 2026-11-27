from pathlib import Path
p=Path('work/adventure/simulate.cjs');s=p.read_text(encoding='utf-8');s=s.replace("label=process.argv[3]||'baseline';","label=process.argv[3]||'baseline',policy=process.argv[4]||'safe';")
s=s.replace("enemy:n.faction,type:n.type","enemy:n.faction,type:n.type,profile:C.enemies.get(n).name,location:n.name,enemyHp:g.p[1].hp,attacks:g.metrics.attacks")
s=s.replace('const n=options[0];','const n=policy===\'random\'?options[((seed*1103515245+steps*12345)>>>0)%options.length]:options[0];')
s=s.replace('summary={label,seeds:count','summary={label,policy,seeds:count')
s=s.replace("JSON.stringify({summary,runs}","JSON.stringify({summary,method:{rules:new Game({}).c,policy,notes:'AI proxy; no tactical planning or shops; safe route prefers healing/camp; static reward score; seeds start at 1.'},runs}")
p.write_text(s,encoding='utf-8')
