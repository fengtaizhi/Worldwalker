from pathlib import Path
import json
p=Path('work/time-pact-turnbased/dist/engine.js');s=p.read_text(encoding='utf-8')
rows=[('patrol','巡时官',4,1,3,'同名①②③各回合一次。①登场可检索延误通知。②登场后，敌方怪物入场时，可使其剩余部署+2s。③从场上除外，可使一只敌方未登场怪物剩余部署+2s。'),('scribe','缓行书记',5,1,4,'同名①②③各回合一次。①登场可使一只敌方未登场怪物剩余部署+3s。②登场后，己方效果增加敌方怪物部署时间时，可使己方角色回复2点生命。③登场后，敌方怪物因回合结束除外时，可回收墓地一张刻律魔法。'),('rewinder','逆行执事',8,2,4,'同名①②各回合一次。①登场后除外另一张己方场上刻律卡为代价，使一只敌方已登场怪物以4s重新部署；同一目标本回合不能再受此效果。②登场时，若敌方有剩余部署≥6s的怪物，可回收除外区一张刻律魔法。'),('edict','延误通知',2,None,None,'同名①②各回合一次。①入场可使一只敌方未登场怪物剩余部署+3s；若本回合已被己方刻律效果延迟，改为+5s。②墓地：敌方发动减少怪物剩余部署时间的效果时，可除外此牌，使该目标剩余部署+2s。'),('reprieve','暂缓执行',3,None,None,'同名①②各回合一次。①入场可使一只己方已登场刻律怪物以3s重新部署，并选择敌方怪物：未登场则部署+4s；已登场则取消其攻击预告、清空攻击次数、进入完整攻击冷却。②因回合结束除外，可回收除外区一只己方刻律怪物。'),('arbiter','终刻裁定者',10,3,5,'同名①②③各回合一次。①登场可使最多两只敌方未登场怪物剩余部署各+2s。②登场后，敌方怪物因回合结束除外时，可使自身攻击+1，此效果最多累计+3。③登场后移除自身通过②获得的2点攻击为代价，回收除外区一只部署≤5s的刻律怪物。离场失去此效果加攻。')]
insert=''
for k,n,d,a,h,t in rows:
 card=dict(name=('刻律令·' if a is None else '刻律·')+n,short=n,kind='spell' if a is None else 'unit',faction='chronicle',deploy=d,text=t)
 if a is not None:card.update(atk=a,hp=h)
 insert+='CARDS.'+k+'='+json.dumps(card,ensure_ascii=False)+';\n'
s=s.replace('const DECK_COUNTS=',insert+'const DECK_COUNTS=',1).replace('relief:0};','relief:0,patrol:0,scribe:0,rewinder:0,edict:0,reprieve:0,arbiter:0};',1)
s=s.replace("['custom','time','beat'].includes", "['custom','time','beat','control'].includes",1)
s=s.replace("i<(this.c.deckTypes[p.owner]==='beat'?", "i<(this.c.deckTypes[p.owner]==='control'?(this.c.cards[key].faction==='chronicle'?5:0):this.c.deckTypes[p.owner]==='beat'?",1)
s=s.replace("const opening=this.c.deckTypes[p.owner]==='beat'?", "const opening=this.c.deckTypes[p.owner]==='control'?['patrol','scribe','rewinder','edict','reprieve','arbiter']:this.c.deckTypes[p.owner]==='beat'?",1)
s=s.replace("c=>c.owner===o&&this.c.cards[c.key]?.faction!=='garrison'", "c=>c.owner===o&&!['garrison','chronicle'].includes(this.c.cards[c.key]?.faction)",1)
p.write_text(s,encoding='utf-8')
