from pathlib import Path
p=Path('work/adventure/enemies.js');s=p.read_text(encoding='utf-8').replace('hell:6,furnace:4,imp:4,sacrifice:3,rebirth:2,demon:1,ashvessel:2,cinderkeeper:4,soulkiln:2,ember:2','hell:3,imp:2,echo:2,ember:3,furnace:2,amulet:2,sacrifice:2,rebirth:2,demon:1,guard:2,recall:1,reignite:1,cinderkeeper:2,ashvessel:2,ashharvester:1,soulkiln:2');p.write_text(s,encoding='utf-8')
