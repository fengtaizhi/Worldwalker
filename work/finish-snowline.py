from pathlib import Path
import json
p=Path('work/time-pact-turnbased/dist');f=p/'engine.js';s=f.read_text(encoding='utf-8')
def rep(a,b):
 global s
 assert a in s,a[:90]
 s=s.replace(a,b)
rows=json.loads(Path('work/snowline-user-edits.json').read_text(encoding='utf-8'))
updates={k:{'deploy':rows[k][4],'text':''.join(str(x or '') for x in rows[k][7:11])} for k in ['breaker','relief']}
updates['breaker'].update(atk=rows['breaker'][5],hp=rows['breaker'][6])
updates['breaker']['text']='同名①②各回合一次。①入场时，使自身以外双方场上全部卡牌回到各自手牌（含部署中与魔法）。②登场后，选择敌方场上一张牌，将其破坏。③登场后，卡牌效果发动时可发动，使该效果无效；每次在场期间一次，重新入场重置。'
updates['relief']['text']='同名①②各回合一次。①倒计时结束，可使一只己方已登场雪线怪物回手，从手牌选另一只雪线怪物在原位部署，部署−2s，最低1s。②墓地：己方已登场雪线怪物将被攻击伤害破坏时，可除外此牌，使该怪物回手代替破坏。回手后可在本回合重新部署。'
rep('for(const c of Object.values(CARDS))c.name=c.short;', 'for(const [key,data] of Object.entries('+json.dumps(updates,ensure_ascii=False)+'))Object.assign(CARDS[key],data);\nfor(const c of Object.values(CARDS))c.name=c.short;')
rep("if(!(u.key==='veteran'&&n===3)&&!this.canUse(u,n,u.key==='veteran'?'card':'name'))return;", "if(u.key==='breaker'&&n===3){if(u.negationUsed)return;}else if(!(u.key==='veteran'&&n===3)&&!this.canUse(u,n,u.key==='veteran'?'card':'name'))return;")
rep("if(u.key==='breaker')this.beatOffer(u,'breaker1');", "if(u.key==='breaker'){u.negationUsed=false;if(this.canUse(u,1,'name')){this.spend(u,1,'name');this.activate(u,'breaker1');}}")
rep("if(['medic','breaker'].includes(u.key))this.beatOffer(u,u.key+(u.key==='medic'?'1':'2'));", "if(u.key==='medic')this.beatOffer(u,'medic1');")
rep("(!(u.key==='veteran'&&c.code==='veteran3')&&!this.canUse(u,+c.code.slice(-1),u.key==='veteran'?'card':'name'))", "(c.code==='breaker3'?u.negationUsed:(!(u.key==='veteran'&&c.code==='veteran3')&&!this.canUse(u,+c.code.slice(-1),u.key==='veteran'?'card':'name')))")
start=s.index(" case'breaker3':{if(u.state!==");end=s.index("\n case'relief1':",start)
s=s[:start]+" case'breaker3':return u.state==='ready'&&!u.negationUsed?this.effects.filter(e=>e.id===c.data.eventId).map(e=>({value:e.id,targetId:e.id,label:this.p[e.owner].name+' '+this.c.cards[e.key].short+' '+e.code+'（无效）'})):[];"+s[end:]
rep("if(c.code!=='veteran3')this.spend", "if(!['veteran3','breaker3'].includes(c.code))this.spend")
rep("this.bounce(this.sourceOnField(option.targetId),true);", "this.bounce(this.sourceOnField(option.targetId));")
rep("else {if(c.code==='bulwark1')this.sendGrave(u);this.activate(u,c.code,{...option});}", "else if(c.code==='breaker3')this.negateWithBreaker(u,option.targetId);else {if(c.code==='bulwark1')this.sendGrave(u);this.activate(u,c.code,{...option});}")
rep("if(!this.sourceOnField(u.id)||u.state!=='ready'||u.hp<=0||!this.canUse(u,n,u.key==='veteran'?'card':'name'))return false;if(u.owner!==this.active)return false;", "if(!this.sourceOnField(u.id)||u.state!=='ready'||u.hp<=0)return false;if(u.key==='breaker'&&n===3)return !u.negationUsed&&this.abilityTargets(u,n).length>0;if(!this.canUse(u,n,u.key==='veteran'?'card':'name'))return false;if(u.owner!==this.active)return false;if(u.key==='breaker'&&n===2)return this.abilityTargets(u,n).length>0;")
rep("abilityTargets(u,n){if(u?.key==='vanguard'", "abilityTargets(u,n){if(u?.key==='breaker'&&n===2)return this.p[1-u.owner].board.filter(Boolean).map(t=>({id:t.id,key:t.key}));if(u?.key==='breaker'&&n===3)return this.effects.filter(e=>e.sourceId!==u.id||e.code!=='breaker3').map(e=>({id:e.id,key:e.key,label:this.p[e.owner].name+' '+this.c.cards[e.key].short+' '+e.code+'（无效）'}));if(u?.key==='vanguard'")
rep("if(!this.abilityTargets(u,n).some(t=>t.id===targetId))return false;this.spend", "if(!this.abilityTargets(u,n).some(t=>t.id===targetId))return false;if(u.key==='breaker'&&n===3){this.negateWithBreaker(u,targetId);this.drain();return true;}this.spend")
rep("case'breaker1':if(u?.state==='deploying'&&t?.state==='ready'&&this.bounce(t))u.readyAt=Math.max(this.now,u.readyAt-3);break;", "case'breaker1':{const targets=this.field().filter(x=>x.id!==e.sourceId);for(const x of targets){if(!this.bounce(x))this.log(this.c.cards[x.key].short+'回手失败：持有者手牌已满');}break;}")
rep("case'breaker2':if(t&&this.sourceOnField(t.id)){const n=Math.min(2,t.atk);t.atk-=n;t.debuff=(t.debuff||0)+n;t.debuffTurn=this.turn;}break;", "case'breaker2':if(t&&t.owner!==o&&this.sourceOnField(t.id))this.sendGrave(t);break;")
start=s.index(" case'breaker3':if(d.value<0)");end=s.index("\n case'relief1':",start)
s=s[:start]+" case'breaker3':{const effect=this.effects.find(x=>x.id===d.targetId);if(effect){this.effects=this.effects.filter(x=>x.id!==effect.id);this.log(this.c.cards[effect.key].short+'的效果被破阵魔剑士无效');const source=this.sourceOnField(effect.sourceId);if(source?.state==='resolving'&&!this.effects.some(x=>x.sourceId===source.id)&&!this.choices.some(x=>x.sourceId===source.id))this.sendGrave(source);}break;}"+s[end:]
rep("if(killer?.key==='breaker'&&killer.hp>0)this.beatOffer(killer,'breaker3');",'')
rep("if(c.code==='breaker3')pick=options.find(x=>x.value>0)||pick;", "if(c.code==='breaker3'){pick=options.find(x=>this.effects.find(e=>e.id===x.value)?.owner!==o);}")
rep("for(const u of this.readyGarrison(o)){if(this.canAbility(u,2)&&u.key==='veteran')", "for(const u of this.readyGarrison(o)){if(u.key==='breaker'&&this.canAbility(u,2)){const ts=this.abilityTargets(u,2).sort((a,b)=>(this.sourceOnField(b.id).atk||0)-(this.sourceOnField(a.id).atk||0));if(ts[0])this.useAbility(o,u.id,2,ts[0].id);}if(this.canAbility(u,2)&&u.key==='veteran')")
at='// Opposing-round hand response'
extra='''// Hold the selected effect until its negation response has resolved.
Game.prototype.negateWithBreaker=function(u,targetId){const target=this.effects.find(e=>e.id===targetId);if(!target||u.negationUsed)return false;u.negationUsed=true;const counter=this.activate(u,'breaker3',{targetId});target.at=Math.max(target.at,counter.at+.05);return true;};
const snowActivate=Game.prototype.activate;
Game.prototype.activate=function(u,code,data={}){const effect=snowActivate.call(this,u,code,data);for(const b of this.field().filter(x=>x.key==='breaker'&&x.state==='ready'&&x.hp>0&&!x.negationUsed))if(b.id!==u.id||code!=='breaker3')this.beatOffer(b,'breaker3',{eventId:effect.id});return effect;};

'''
rep(at,extra+at)
f.write_text(s,encoding='utf-8')
f=p/'app.js';s=f.read_text(encoding='utf-8').replace("breaker1:'① 换人加速'","breaker1:'① 自身以外全场回手'").replace("breaker2:'② 压制攻击'","breaker2:'② 破坏敌方卡牌'").replace("breaker3:'③ 追击或回手检索'","breaker3:'③ 无效一个发动的效果'")
# Keep hand response ownership requirement explicit when realtime removes action ownership gates.
s=s.replace("disabled||side===game.active?'disabled':''}>持盾", "disabled||game.active===side?'disabled':''}>持盾")
f.write_text(s,encoding='utf-8')
# Old saved configs must not silently restore the old 6s/8s timings.
for f in [p/'app.js']:
 s=f.read_text(encoding='utf-8').replace('timepact-turnbased-config','timepact-turnbased-snowline-v2-config');f.write_text(s,encoding='utf-8')
f=Path('work/build-current-realtime.py');s=f.read_text(encoding='utf-8').replace("s=s.replace('timepact-turnbased-config','timepact-current-realtime-config')","s=s.replace('timepact-turnbased-snowline-v2-config','timepact-current-realtime-snowline-v2-config')")
# Do not erase the opposing-round-only rule from shield choice options.
s=s.replace(".replace('o!==this.active||','')", ".replace('o!==this.active||','')")
f.write_text(s,encoding='utf-8')
