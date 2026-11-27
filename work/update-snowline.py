from pathlib import Path
import json,openpyxl,re
p=Path('work/time-pact-turnbased/dist')
book=Path('outputs/card-catalog-20261021/行走异度-卡牌图鉴编辑表.xlsx')
rows={r[0]:list(r) for r in openpyxl.load_workbook(book,data_only=True).active.values if r[0] in ['vanguard','bulwark','medic','veteran','breaker','relief']}
Path('work/snowline-user-edits.json').write_text(json.dumps(rows,ensure_ascii=False,indent=2),encoding='utf-8')
f=p/'engine.js';s=f.read_text(encoding='utf-8')
# Keep a local pre-update copy; never rewrite the user's workbook.
backup=Path('work/snowline-before-update-engine.js')
if not backup.exists():backup.write_text(s,encoding='utf-8')
def replace(old,new):
 global s
 assert old in s,old[:100]
 s=s.replace(old,new)
cards={k:{'deploy':r[4],'atk':r[5],'hp':r[6],'text':''.join(str(x or '') for x in r[7:11])} for k,r in rows.items() if k not in ['breaker','relief']}
for c in cards.values():
 for k in ['atk','hp']:
  if c[k] is None:del c[k]
insert='\n// Revised from the user-edited card catalogue.\nfor(const [key,data] of Object.entries('+json.dumps(cards,ensure_ascii=False)+'))Object.assign(CARDS[key],data);\nfor(const c of Object.values(CARDS))c.name=c.short;\n'
replace('const DECK_COUNTS=',insert+'const DECK_COUNTS=')
replace("if(!this.canUse(u,n,'name'))return;const c=", "if(!(u.key==='veteran'&&n===3)&&!this.canUse(u,n,u.key==='veteran'?'card':'name'))return;const c=")
replace("if(key==='vanguard')this.beatOffer(u,'vanguard3');if(key==='bulwark')this.beatOffer(u,'bulwark3');for(const m of this.readyGarrison(o).filter(x=>x.key==='medic'))this.beatOffer(m,'medic3');", "if(key==='vanguard')this.beatOffer(u,'vanguard2');if(key==='bulwark')this.beatOffer(u,'bulwark2');if(key==='medic')this.beatOffer(u,'medic2');")
replace("if(['vanguard','medic','breaker'].includes(u.key))this.beatOffer(u,u.key+(u.key==='medic'?'1':'2'));", "if(['medic','breaker'].includes(u.key))this.beatOffer(u,u.key+(u.key==='medic'?'1':'2'));")
replace("!this.canUse(u,+c.code.slice(-1),'name')", "(!(u.key==='veteran'&&c.code==='veteran3')&&!this.canUse(u,+c.code.slice(-1),u.key==='veteran'?'card':'name'))")
replace("case'vanguard2':case'vanguard3':case'medic3':return opts(pending.filter(x=>x.id!==u.id));", "case'vanguard2':return opts(p.deck.filter(x=>this.isGarrison(x)));\n case'medic2':return opts(ready.filter(x=>x.id!==u.id&&this.canBounce(x)));\n case'bulwark1':return u.state!=='grave'&&p.hand.includes(u)&&o!==this.active?[{value:u.id,targetId:u.id,label:'弃置持盾卫士，本回合双方不能宣言攻击'}]:[];")
replace("case'bulwark2':return p.board.includes(null)?opts(p.hand.filter(x=>this.isGarrison(x)&&this.c.cards[x.key].deploy<=5&&x.noDeployTurn!==this.turn)):[];", "case'bulwark2':return opts(p.deck.filter(x=>this.c.cards[x.key].faction==='garrison'&&x.kind==='spell'));")
replace("this.spend(u,+c.code.slice(-1),'name');this.choices=this.choices.filter(x=>x.id!==id);", "if(c.code!=='veteran3')this.spend(u,+c.code.slice(-1),u.key==='veteran'?'card':'name');this.choices=this.choices.filter(x=>x.id!==id);")
replace("this.warChange(u,-3);u.hp=1;", "this.warChange(u,-2);u.hp=1;")
replace("this.log('久战剑士移除战意，代替攻击破坏');", "this.log('久战剑士移除2战意，代替攻击破坏');")
replace("else {if(c.code==='vanguard3')u.noDeployTurn=this.turn;this.activate(u,c.code,{...option});}", "else {if(c.code==='bulwark1')this.sendGrave(u);this.activate(u,c.code,{...option});}")
old=s[s.index(' canAbility(u,n){if(u&&this.c.cards[u.key]?.faction'):s.index(' resolveEffect(e){if(this.c.cards[e.key]?.faction')]
new=''' canAbility(u,n){if(u&&this.c.cards[u.key]?.faction==='garrison'){if(!this.sourceOnField(u.id)||u.state!=='ready'||u.hp<=0||!this.canUse(u,n,u.key==='veteran'?'card':'name'))return false;if(u.owner!==this.active)return false;if(u.key==='vanguard'&&n===3)return this.abilityTargets(u,n).length>0;if(u.key==='veteran'&&n===2)return (u.war||0)>0&&this.abilityTargets(u,n).length>0;return false;}return baseGarrison.canAbility.call(this,u,n);},
 abilityTargets(u,n){if(u?.key==='vanguard'&&n===3)return this.field().filter(x=>x.kind==='unit'&&x.state==='ready'&&x.hp>0&&this.canBounce(x)).map(x=>({id:x.id,key:x.key,label:this.p[x.owner].name+' '+this.c.cards[x.key].short+' #'+x.id}));if(u?.key==='veteran'&&n===2)return this.p[u.owner].board.filter(x=>x?.kind==='unit'&&x.hp>0).map(x=>({id:x.id,key:x.key}));return baseGarrison.abilityTargets.call(this,u,n);},
 useAbility(o,id,n,targetId){const u=this.sourceOnField(id);if(!u||this.c.cards[u.key]?.faction!=='garrison')return baseGarrison.useAbility.call(this,o,id,n,targetId);if(!this.running||this.ended||u.owner!==o||!this.canAbility(u,n))return false;if(!this.abilityTargets(u,n).some(t=>t.id===targetId))return false;this.spend(u,n,u.key==='veteran'?'card':'name');const data={targetId};if(u.key==='veteran'){data.amount=u.war;this.warChange(u,-u.war);}this.activate(u,u.key+n,data);this.drain();return true;},
'''
replace(old,new)
replace("case'vanguard2':case'vanguard3':case'medic3':if(t?.state==='deploying'&&this.sourceOnField(t.id))t.readyAt=Math.max(this.now,t.readyAt-2);break;", "case'vanguard2':case'bulwark2':if(t&&this.p[o].deck.includes(t))this.search(o,t.key,this.c.cards[e.key].short,t.id);break;\n case'vanguard3':if(t?.kind==='unit'&&t.state==='ready'&&t.hp>0)this.bounce(t);break;")
replace("case'bulwark1':{const a=this.events.find(x=>x.id===d.eventId);if(u?.state==='ready'&&a&&!a.bulwarkRedirect){a.target=this.ref(o,u);a.bulwarkRedirect=true;}break;}\n case'bulwark2':if(t&&this.p[o].hand.includes(t))this.deployBeat(o,t.id);break;", "case'bulwark1':if(e.turn===this.turn){this.attackLockTurn=this.turn;this.log('持盾卫士：本回合双方不能发动攻击宣言，已宣言的攻击继续结算');}break;")
replace("case'medic2':if(t?.state==='ready'&&this.sourceOnField(t.id))t.hp=Math.min(t.maxHp,t.hp+3);break;", "case'medic2':if(t?.state==='ready'&&this.isGarrison(t)&&t.owner===o&&this.bounce(t))this.p[o].hp=Math.min(this.p[o].maxHp,this.p[o].hp+3);break;")
replace("case'veteran2':if(u?.state==='ready'&&!this.events.some(x=>x.source.id===u.id)){u.rechargeAt=this.now;u.charges=this.c.attacksPerRecharge;}break;", "case'veteran2':if(t?.kind==='unit'&&t.owner===o&&this.sourceOnField(t.id))t.atk+=d.amount;break;")
replace("else if(t.key==='bulwark')this.beatOffer(t,'bulwark2');",'')
replace("label:'移除全部战意，保留1点生命'","label:'移除2点战意，保留1点生命'")
# Replace the old snowline AI active-effect loop, leaving other deck AI intact.
start=s.index(' this.clean();for(const u of this.readyGarrison(o))');end=s.index('\n return baseGarrison.bot.call',start)
s=s[:start]+''' this.clean();
 const shield=this.p[o].hand.find(u=>u.key==='bulwark'&&this.canUse(u,1,'name'));if(shield&&o!==this.active&&this.attackLockTurn!==this.turn&&this.p[1-o].board.some(u=>u?.state==='ready'&&u.charges>0))this.handAbility(o,shield.id);
 for(const u of this.readyGarrison(o)){if(this.canAbility(u,2)&&u.key==='veteran'){const targets=this.abilityTargets(u,2).filter(t=>t.id!==u.id).sort((a,b)=>this.sourceOnField(b.id).atk-this.sourceOnField(a.id).atk);if((u.war||0)>=2&&targets[0])this.useAbility(o,u.id,2,targets[0].id);}if(this.canAbility(u,3)&&u.key==='vanguard'){const ts=this.abilityTargets(u,3);const pick=ts.find(t=>this.sourceOnField(t.id).owner!==o)||ts.find(t=>t.id!==u.id&&['medic','bulwark'].includes(t.key));if(pick)this.useAbility(o,u.id,3,pick.id);}}
'''+s[end:]
at='// Chronicle control deck.'
extra='''// Opposing-round hand response and round-scoped attack declaration lock.
const snowAttack=Game.prototype.attack,snowHand=Game.prototype.handAbility;
Game.prototype.attack=function(o,id,target){if(this.attackLockTurn===this.turn)return false;return snowAttack.call(this,o,id,target);};
Game.prototype.handAbility=function(o,id){const u=this.p[o].hand.find(x=>x.id===id);if(u?.key!=='bulwark')return snowHand.call(this,o,id);if(!this.running||this.ended||o===this.active||!this.canUse(u,1,'name'))return false;this.spend(u,1,'name');this.sendGrave(u);this.activate(u,'bulwark1');return true;};

'''
replace(at,extra+at)
f.write_text(s,encoding='utf-8')
f=p/'app.js';s=f.read_text(encoding='utf-8')
for old,new in [('② 加速部署','② 回手检索雪线怪物'),('③ 回手加速（本回合不能再部署）','③ 已登场怪物回手'),('① 接替攻击','① 弃置手牌，封锁攻击宣言'),('② 受击部署后备','② 回手检索雪线魔法'),('② 轮换治疗','② 回手联动，角色回复3点'),('② 战意换攻击','② 消耗全部战意，目标加攻')]:s=s.replace(old,new)
s=s.replace("['sacrifice2','rebirth2']","['sacrifice2','rebirth2','vanguard1','vanguard2','bulwark2']")
s=s.replace("['imp2','sacrifice2','rebirth2']","['imp2','sacrifice2','rebirth2','vanguard1','vanguard2','bulwark2']")
s=s.replace("const recall=h.find", "const shield=h.find(x=>x.key==='bulwark'&&game.canUse(x,1,'name'));if(shield)html+=`<button data-handability=\"${shield.id}\" ${disabled||side===game.active?'disabled':''}>持盾卫士①：弃置，本回合双方不能宣言攻击（对方回合）</button>`;\nconst recall=h.find")
s=s.replace("'条件不满足：检查回合、空格、目标及铭文。'","'条件不满足：检查回合、空格、目标及代价。'")
f.write_text(s,encoding='utf-8')
