from pathlib import Path
import json
p=Path('work/time-pact-turnbased/dist/engine.js');s=p.read_text(encoding='utf-8')
rows=[('delaynote','刻律令·延误通知',3,'同名①②各回合一次。①倒计时结束：选择敌方怪物；未登场则剩余部署+4s，已登场则延后攻击3s。②墓地：敌方怪物入场时，可除外此牌，使其剩余部署+2s。'),('ceasefire','刻律令·停战通告',5,'同名①②各回合一次。①倒计时结束：选择最多两只敌方已登场怪物，各延后攻击3s。②墓地：敌方发动攻击时，可除外此牌和另一张己方墓地刻律魔法，取消此次攻击；需在命中前结算。'),('borrowed','刻律术·借来的三秒',2,'同名①②各回合一次。①入场：选择另一张己方部署中的刻律魔法，使其剩余部署+3s；再选择敌方怪物，未登场则部署+3s，已登场则延后攻击3s。②从场上送墓：可使一张己方部署中的刻律魔法剩余部署−2s。'),('archive','刻律术·档案回拨',4,'同名①②各回合一次。①倒计时结束：回收墓地一张非档案回拨的刻律魔法。②墓地：另一张己方刻律魔法因回合结束除外时，可除外此牌，回收除外区一张非档案回拨的刻律魔法；本回合不能部署回收的牌。'),('seal','刻律令·终刻封缄',9,'同名①②各回合一次。①倒计时结束：选择最多两只敌方怪物，未登场则剩余部署+5s，已登场则延后攻击5s。②因回合结束除外：选择一只敌方已登场怪物，延后攻击2s，并抽一张牌。'),('recorder','刻律使·终刻记录者',6,'同名①③各回合一次。①登场：检索一张刻律魔法。②登场后，己方刻律魔法从场上送墓或除外时，获得1刻度，最多4；每个刻度攻击+1。③己方刻律魔法将因回合结束除外时，可消耗2刻度，使其回手代替除外。离场清空刻度。')]
insert=''
for k,name,d,t in rows:
 card=dict(name=name,short=name.split('·')[-1],kind='unit' if k=='recorder' else 'spell',faction='spellchronicle',deploy=d,text=t)
 if k=='recorder':card.update(atk=2,hp=5)
 insert+='CARDS.'+k+'='+json.dumps(card,ensure_ascii=False)+';\n'
insert+="for(const key of ['patrol','scribe','rewinder','edict','reprieve','arbiter'])CARDS[key].name+='（旧版）';\n"
s=s.replace('const DECK_COUNTS=',insert+'const DECK_COUNTS=',1).replace('arbiter:0};','arbiter:0,delaynote:0,ceasefire:0,borrowed:0,archive:0,seal:0,recorder:0};',1)
s=s.replace("c.deckTypes=[0,1].map(o=>['custom','time','beat','control'].includes(raw.deckTypes?.[o])?raw.deckTypes[o]:'custom');", "c.savedDecks={};for(const [id,entry]of Object.entries(raw.savedDecks||{})){if(!/^saved:[a-zA-Z0-9_-]+$/.test(id))throw Error('卡组编号无效');const counts={};for(const k of Object.keys(CARDS)){const n=Number(entry.counts?.[k]??0);if(!Number.isInteger(n)||n<0||n>6)throw Error('每种卡须为0至6张');counts[k]=n;}if(!Object.values(counts).some(Boolean))throw Error('卡组不能为空');c.savedDecks[id]={name:String(entry.name||'未命名卡组').slice(0,60),counts};}c.deckTypes=[0,1].map(o=>['custom','time','beat','control','spellcontrol'].includes(raw.deckTypes?.[o])||Object.hasOwn(c.savedDecks,raw.deckTypes?.[o])?raw.deckTypes[o]:'custom');",1)
a=s.index("for(let i=0;i<(this.c.deckTypes[p.owner]");b=s.index(';i++)p.deck.push',a)
s=s[:a]+"for(let i=0;i<this.deckCountsFor(p.owner)[key]"+s[b:]
s=s.replace("const opening=this.c.deckTypes[p.owner]==='control'?", "const opening=this.c.deckTypes[p.owner]==='spellcontrol'?['recorder','delaynote','ceasefire','borrowed','archive','seal']:this.c.deckTypes[p.owner]==='control'?",1)
s=s.replace("this.draw(p.owner,this.c.fixedOpening?opening[i]:null)","(this.draw(p.owner,this.c.fixedOpening?opening[i]:null)||this.draw(p.owner))",1)
s=s.replace("!['garrison','chronicle'].includes", "!['garrison','chronicle','spellchronicle'].includes",1)
# Legacy bot only consumes legacy choices; new spell triggers have a dedicated AI handler.
s=s.replace("c=>c.owner===o&&this.isControl({key:c.key})", "c=>c.owner===o&&this.c.cards[c.key]?.faction==='chronicle'",1)
p.write_text(s,encoding='utf-8')
