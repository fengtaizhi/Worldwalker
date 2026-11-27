from pathlib import Path
p=Path('work/time-pact-turnbased/dist/engine.js');s=p.read_text(encoding='utf-8')
cards={
'vanguard':('先遣兵',3,2,2,'同名①②③各回合一次。①入场可检索紧急接防。②登场可使另一只己方部署中的驻阵怪物剩余部署−2s。③从场上回手可使一只己方部署中的驻阵怪物剩余部署−2s；发动后本回合不能部署此牌。'),
'bulwark':('盾卫',5,1,5,'同名①②③各回合一次。①登场后可替另一只己方怪物承受攻击；同一攻击只能被此效果改向一次。②受到攻击伤害且存活，可从手牌在空位部署一只基础部署≤5s的驻阵怪物。③从场上回手，可使一只己方已登场驻阵怪物本回合下一次攻击受伤−2，最低0。'),
'medic':('阵地医师',4,1,3,'同名①②③各回合一次。①登场可回收墓地一只基础部署≤5s的驻阵怪物。②登场后将另一只己方已登场驻阵怪物回手，使一只己方已登场怪物回复3点生命，不超过上限。③登场后另一只己方驻阵怪物从场上回手，可使一只己方部署中的驻阵怪物剩余部署−2s。'),
'veteran':('老兵',6,2,4,'①登场后，每当另一只己方驻阵怪物登场或从场上回手，获得1战意，最多3；每个战意攻击+1。②消耗2战意，使自身攻击冷却归零；攻击预告中不可用。③至少持有2战意时，可移除全部战意，代替被攻击伤害破坏，血量变为1。同名②③各回合一次，离场清空战意。'),
'breaker':('破阵手',7,3,3,'同名①②③各回合一次。①入场可将另一只己方已登场驻阵怪物回手，自身剩余部署−3s。②登场可使一只敌方怪物本回合攻击−2，最低0。③攻击破坏怪物，可选：另一只己方已登场且无攻击预告的驻阵怪物攻击冷却−2s；或自身回手并检索一只基础部署≤5s的驻阵怪物。')}
import json
insert='\n'
for k,(name,deploy,atk,hp,desc) in cards.items():
 insert+='CARDS.'+k+'='+json.dumps(dict(name='驻阵·'+name,short=name,kind='unit',faction='garrison',deploy=deploy,atk=atk,hp=hp,text=desc),ensure_ascii=False)+';\n'
insert+='CARDS.relief='+json.dumps(dict(name='驻阵战术·紧急接防',short='紧急接防',kind='spell',faction='garrison',deploy=2,text='同名①②各回合一次。①倒计时结束，可使一只己方已登场驻阵怪物回手，从手牌选另一只驻阵怪物在原位部署，部署−2s，最低1s。②墓地：己方已登场驻阵怪物将被攻击伤害破坏时，可除外此牌，使该怪物回手代替破坏；本回合不能部署该怪物。回手重置属性和强化。'),ensure_ascii=False)+';\n'
s=s.replace('const DECK_COUNTS=',insert+'const DECK_COUNTS=',1)
s=s.replace('echo:3};','echo:3,vanguard:0,bulwark:0,medic:0,veteran:0,breaker:0,relief:0};',1)
s=s.replace('function config(raw={}){const c=JSON.parse(JSON.stringify(DEFAULT));',"function config(raw={}){const c=JSON.parse(JSON.stringify(DEFAULT));c.deckTypes=[0,1].map(o=>['custom','time','beat'].includes(raw.deckTypes?.[o])?raw.deckTypes[o]:'custom');",1)
s=s.replace('i<this.c.deckCounts[key];','i<(this.c.deckTypes[p.owner]===\'beat\'?(this.c.cards[key].faction===\'garrison\'?5:0):this.c.deckTypes[p.owner]===\'time\'?DECK_COUNTS[key]:this.c.deckCounts[key]);',1)
s=s.replace("const opening=['imp','furnace','hell','amulet','ritual','sacrifice'];","const opening=this.c.deckTypes[p.owner]==='beat'?['vanguard','bulwark','medic','veteran','breaker','relief']:['imp','furnace','hell','amulet','ritual','sacrifice'];",1)
s=s.replace('this.damage(b,a.atk);if(this.c.retaliation&&b.kind===\'unit\'&&b.state===\'ready\')this.damage(a,b.atk);','this.battleDamage(b,a.atk,a);if(this.c.retaliation&&b.kind===\'unit\'&&b.state===\'ready\')this.battleDamage(a,b.atk,b);',1)
p.write_text(s,encoding='utf-8')
