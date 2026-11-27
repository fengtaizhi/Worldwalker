from pathlib import Path
p=Path('work/adventure/enemies.js');s=p.read_text(encoding='utf-8')
s=s.replace('relayrider:5,vanguard:4,breaker:3,relief:3,snowdispatch:3,quartermaster:3,medic:3,bulwark:3,lantern:3','relayrider:4,vanguard:3,breaker:2,relief:3,snowdispatch:3,quartermaster:3,medic:4,bulwark:3,rearguard:2,lantern:3')
s=s.replace('ashharvester:4,ashvessel:4,cinderkeeper:4,reignite:3,sacrifice:3,rebirth:2,guard:3,soulkiln:3,ember:2,recall:2','ashharvester:4,ashvessel:3,cinderkeeper:4,reignite:2,sacrifice:3,rebirth:2,hell:4,soulkiln:3,ember:3,furnace:2')
s=s.replace('hell:4,furnace:3,imp:3,sacrifice:3,rebirth:2,demon:1,ashharvester:3,ashvessel:3,cinderkeeper:3,reignite:2,ember:3','hell:6,furnace:4,imp:4,sacrifice:3,rebirth:2,demon:1,ashvessel:2,cinderkeeper:4,soulkiln:2,ember:2')
s=s.replace('seal:4,delaynote:4,edict:3,recorder:4,fracture:4,arbiter:3,siegewalker:4,borrowed:2,archive:2','seal:3,delaynote:3,edict:2,recorder:4,fracture:5,arbiter:4,siegewalker:6,archive:3')
s=s.replace('recorder:5,arbiter:3,fracture:5,siegewalker:5,seal:4,delaynote:3,archive:3,ceasefire:2','recorder:5,arbiter:3,fracture:6,siegewalker:6,seal:3,delaynote:3,archive:2,ceasefire:2')
p.write_text(s,encoding='utf-8')
