from pathlib import Path
import re
ROOT=Path(__file__).resolve().parent
counts="{imp:3,sacrifice:3,rebirth:2,guard:3,demon:1,hell:3,furnace:2,amulet:2,ritual:2,recall:3,ember:3,echo:3}"
methods=r'''
handAbility(o,id){const u=this.p[o].hand.find(x=>x.id===id);if(!this.running||this.ended||o!==this.active||!u||!['ember','echo'].includes(u.key)||!this.canUse(u,2,'name'))return false;this.spend(u,2,'name');this.sendGrave(u);this.activate(u,u.key+'2');return true;}
guardTargets(u){return this.events.filter(e=>e.owner!==u.owner&&e.target.owner===u.owner&&e.target.id!==u.id&&this.get(e.target)?.kind==='unit'&&e.at>this.now).map(e=>({id:e.id,key:this.get(e.target).key}));}
recallOptions(o){const marks=this.p[o].hand.filter(x=>['ember','echo'].includes(x.key));const result=[];if(marks.length)for(const u of this.p[o].grave.filter(x=>x.kind==='unit'))result.push({zone:'grave',id:u.id,key:u.key,costIds:marks.slice(0,1).map(x=>x.id)});if(marks.length>=2&&!this.recallExileUsed[o])for(const u of this.exiled.filter(x=>x.owner===o&&x.kind==='unit'))result.push({zone:'exiled',id:u.id,key:u.key,costIds:marks.slice(0,2).map(x=>x.id)});return result;}
validRecall(u,t){if(!t||!this.canUse(u,1,'name')||!['grave','exiled'].includes(t.zone))return false;const n=t.zone==='grave'?1:2;if(t.zone==='exiled'&&this.recallExileUsed[u.owner])return false;const cards=t.zone==='grave'?this.p[u.owner].grave:this.exiled;if(!cards.some(x=>x.id===t.id&&x.owner===u.owner&&x.kind==='unit'))return false;return Array.isArray(t.costIds)&&t.costIds.length===n&&new Set(t.costIds).size===n&&t.costIds.every(id=>this.p[u.owner].hand.some(x=>x.id===id&&['ember','echo'].includes(x.key)));}
expansionBot(o){
 for(const u of this.p[o].board.filter(x=>x?.key==='guard'))if(this.canAbility(u,1)){const e=this.events.find(e=>this.guardTargets(u).some(t=>t.id===e.id)&&e.at>this.now+this.c.responseWindow&&((this.get(e.source)?.atk||0)>=this.get(e.target).hp||this.get(e.target).atk>u.atk));if(e&&this.useAbility(o,u.id,1,e.id))this.aiReason(o,'守卫拦截攻击，保护主力');}
 if(o!==this.active)return false;
 const recall=this.p[o].hand.find(x=>x.key==='recall'&&this.canUse(x,1,'name'));
 if(recall&&this.p[o].board.includes(null)&&this.turnEndsAt-this.now>this.c.cards.recall.deploy*this.c.deployScale+this.c.responseWindow){const choices=this.recallOptions(o).filter(x=>x.key!=='demon'||this.turnEndsAt-this.now>45);const pick=this.aiPick(choices,x=>({guard:9,imp:8,sacrifice:7,rebirth:7,demon:5}[x.key]||0)-(x.zone==='exiled'?3:0));if(pick&&this.p[o].board.filter(x=>x?.kind==='unit').length<3&&this.play(o,recall.id,pick.x)){this.aiReason(o,'消耗多余刻印，回收怪物重新部署');return true;}}
 for(const u of this.p[o].hand){if(!['ember','echo'].includes(u.key)||!this.canUse(u,2,'name'))continue;const lethal=u.key==='ember'&&this.p[1-o].hp<=1;const excess=this.p[o].hand.filter(x=>x.key===u.key).length>=2;const unneeded=this.aiPlan(o,u.key).score<=0;if((lethal||((excess||unneeded)&&(u.key==='ember'||this.p[o].hp<=this.p[o].maxHp-2)))&&this.handAbility(o,u.id)){this.aiReason(o,u.key==='ember'?'余烬转化为伤害':'回响转化为生命');return true;}}
 return false;
}
'''
for mode in ['realtime','turnbased']:
 p=ROOT/f'time-pact-{mode}/dist/engine.js';s=p.read_text(encoding='utf-8')
 s=s.replace("const SCHEMA=", "CARDS.guard={name:'时契·卫·缄火守卫',short:'缄火守卫',kind:'unit',deploy:6,atk:1,hp:6,text:'同名①②各回合一次。①登场后，可将对己方另一只怪物的攻击预告改为攻击自身。②从场上送墓时，己方角色回复2点生命。'};\nCARDS.recall={name:'时契仪式·归炉召还',short:'归炉召还',kind:'spell',deploy:4,text:'同名每回合仅可部署一次。部署时支付手牌刻印并选定怪物：1张回收己方墓地怪物；2张回收己方除外怪物（此模式每方每局一次）。倒计时结束后回手，再送墓；代价不返还。'};\nCARDS.ember.text+=' ②自己的回合，可从手牌将此卡送墓，对敌方角色造成1点伤害；同名②每回合一次。';\nCARDS.echo.text+=' ②自己的回合，可从手牌将此卡送墓，己方角色回复2点生命；同名②每回合一次。';\nconst DECK_COUNTS="+counts+";\nconst SCHEMA=")
 s=s.replace("['copies','卡组每种牌张数',3,1,6,1,'卡组'],",'')
 s=s.replace('fixedOpening:true,cards:CARDS','fixedOpening:true,deckCounts:DECK_COUNTS,cards:CARDS')
 s=s.replace('return c;}','for(const k of Object.keys(CARDS)){const n=Number(raw.deckCounts?.[k]??DECK_COUNTS[k]);if(!Number.isInteger(n)||n<0||n>6)throw Error("卡组张数应为0至6的整数");c.deckCounts[k]=n;}return c;}',1)
 s=s.replace('this.exiled=[];', 'this.exiled=[];this.recallExileUsed=[false,false];')
 s=s.replace('for(let i=0;i<this.c.copies;i++)for(const key of Object.keys(CARDS))p.deck.push(this.card(p.owner,key));','for(const key of Object.keys(CARDS))for(let i=0;i<this.c.deckCounts[key];i++)p.deck.push(this.card(p.owner,key));')
 s=s.replace('原始十卡','十二卡扩展').replace("aiPolicy:'tactical-v1'", "aiPolicy:'tactical-v2'")
 s=s.replace('p.hand.splice(i,1);Object.assign(u,',"if(u.key==='recall'&&!this.validRecall(u,target))return false;p.hand.splice(i,1);if(u.key==='recall'){this.spend(u,1,'name');u.recallTarget={zone:target.zone,id:target.id};if(target.zone==='exiled')this.recallExileUsed[o]=true;for(const id of target.costIds)this.sendGrave(p.hand.find(x=>x.id===id));}Object.assign(u,")
 s=s.replace("if(u.owner!==this.active&&!(u.key==='hell'&&n===3))", "if(u.owner!==this.active&&!(u.key==='hell'&&n===3)&&!(u.key==='guard'&&n===1))")
 s=s.replace("const pending=u.state==='deploying'", "if(u.key==='guard')return n===1&&u.state==='ready'&&this.canUse(u,1,'name')&&this.guardTargets(u).length>0;const pending=u.state==='deploying'",1)
 s=s.replace('abilityTargets(u,n){if(!u)return[];',"abilityTargets(u,n){if(!u)return[];if(u.key==='guard')return this.guardTargets(u);")
 s=s.replace("if(u.key==='hell'){this.spend", "if(u.key==='guard'){this.spend(u,1,'name');this.activate(u,'guard1',{eventId:targetId});}if(u.key==='hell'){this.spend",1)
 s=s.replace("const listeners=this.field().filter(x=>x.key==='furnace'", "const fromField=this.locate(u.id)?.zone==='board';const listeners=this.field().filter(x=>x.key==='furnace'",1)
 s=s.replace("if(u.kind==='unit'){this.graveCount[u.owner]++;", "if(u.key==='guard'&&fromField&&this.canUse(u,2,'name')){this.spend(u,2,'name');this.activate(u,'guard2');}if(u.kind==='unit'){this.graveCount[u.owner]++;")
 s=s.replace("switch(code){", """switch(code){case'ember2':this.damage(this.p[1-o],1);break;case'echo2':case'guard2':this.p[o].hp=Math.min(this.p[o].maxHp,this.p[o].hp+2);break;
case'guard1':{const a=this.events.find(x=>x.id===d.eventId);if(u?.state==='ready'&&a&&a.target.owner===o&&a.target.id!==u.id&&this.get(a.target)?.kind==='unit'){a.target=this.ref(o,u);this.log('缄火守卫接替攻击目标');}else this.log('守卫拦截落空：攻击已结束或守卫已离场');break;}
case'recall':{const t=d.target,zone=t?.zone==='grave'?this.p[o].grave:this.exiled;const i=zone.findIndex(x=>x.id===t?.id&&x.owner===o&&x.kind==='unit');if(i<0)this.log('归炉召还落空：目标已离开原区域');else if(this.p[o].hand.length>=this.c.handLimit)this.log('归炉召还失败：手牌已满，目标留在原区域');else{const card=zone.splice(i,1)[0];card.state='hand';this.p[o].hand.push(card);this.log('归炉召还：'+this.c.cards[card.key].short+'回到手牌，需重新部署');}if(u)this.sendGrave(u);break;}
""",1)
 s=s.replace("else if(u.key==='ritual'){u.state='resolving';this.activate(u,'ritual');}","else if(['ritual','recall'].includes(u.key)){u.state='resolving';this.activate(u,u.key,u.key==='recall'?{target:u.recallTarget}:{});}")
 s=s.replace('aiPlan(o,key){',methods+'\naiPlan(o,key){')
 s=s.replace("if(d.unique&&v.field", "if(key==='recall')return {score:-100};if(d.unique&&v.field",1)
 s=s.replace('{imp:9,sacrifice:7,rebirth:7,demon:13}', '{imp:9,sacrifice:7,rebirth:7,demon:13,guard:10}')
 s=s.replace('bot(o){if(!this.running||this.ended)return;', 'bot(o){if(!this.running||this.ended)return;const expansionActed=this.expansionBot(o);')
 s=s.replace("if(!this.p[o].board.includes(null))return;", "if(expansionActed||!this.p[o].board.includes(null))return;")
 s=s.replace('graveCount:this.graveCount,','graveCount:this.graveCount,recallExileUsed:this.recallExileUsed,')
 p.write_text(s,encoding='utf-8')
 a=p.with_name('app.js');s=a.read_text(encoding='utf-8')
 s=s.replace("<b>${d.name}</b>${Object.keys(labels)","<b>${d.name}</b><label class=\"field\">卡组张数<input data-count=\"${id}\" type=\"number\" min=\"0\" max=\"6\" value=\"${c.deckCounts[id]}\"></label>${Object.keys(labels)")
 s=s.replace('const c={cards:{}};', 'const c={cards:{},deckCounts:{}};document.querySelectorAll(\'[data-count]\').forEach(e=>{c.deckCounts[e.dataset.count]=Number(e.value)});')
 s=s.replace('renderEffects();renderPreview();', 'renderEffects();renderHandActions();renderPreview();')
 s=s.replace("const effectNames={", "const effectNames={guard1:'① 拦截选中的攻击预告',guard2:'② 离场回复2点',ember2:'② 手牌送墓造成1点伤害',echo2:'② 手牌送墓回复2点',recall:'① 回收怪物',")
 s=s.replace("notice(!d.target?", "notice(selected.key==='recall'?'在左侧手牌效果区选择回收目标和刻印代价，再部署。':!d.target?")
 s += r'''
function renderHandActions(){const h=game.p[side].hand,disabled=!game.running||game.ended||game.c.aiVsAi;const items=[];
for(const u of h.filter(x=>['ember','echo'].includes(x.key)&&game.canUse(x,2,'name')))if(!items.some(x=>x.key===u.key))items.push({key:u.key,html:`<button data-handability="${u.id}" ${disabled||game.active!==side?'disabled':''}>${game.c.cards[u.key].short}②：送墓${u.key==='ember'?'造成1点伤害':'回复2点生命'}</button>`});
const recall=h.find(x=>x.key==='recall'&&game.canUse(x,1,'name'));let html=items.map(x=>x.html).join('');
if(recall){html+='<p>归炉召还：选择目标后部署至首个空格。按钮列出要支付的刻印；代价立即送墓，不返还。</p>';for(const t of game.recallOptions(side))html+=`<button data-recall="${recall.id}" data-zone="${t.zone}" data-target="${t.id}" ${disabled||(typeof game.requestEndTurn==='function'&&side!==game.active)?'disabled':''}>${t.zone==='grave'?'墓地':'除外'}：${game.c.cards[t.key].short} #${t.id} ← 支付 ${t.costIds.map(id=>{const c=h.find(x=>x.id===id);return game.c.cards[c.key].short+' #'+id}).join('、')}</button>`;}
const el=$('handActions');if(!pressing&&el.innerHTML!==html)el.innerHTML=html||'<span class="quiet">手牌刻印可在己方回合发动备用效果。归炉召还需要刻印及可回收的怪物。</span>';
}
$('handActions').onclick=e=>{if(game.c.aiVsAi)return;const b=e.target.closest('button');if(!b)return;let ok=false;if(b.dataset.handability)ok=game.handAbility(side,+b.dataset.handability);if(b.dataset.recall){const t=game.recallOptions(side).find(x=>x.id===+b.dataset.target&&x.zone===b.dataset.zone);if(t)ok=game.play(side,+b.dataset.recall,t);}notice(ok?'已发动，代价已支付。':'条件不满足：检查回合、空格、目标及刻印。');if(ok)selected=null;render();};
'''
 # Initial render runs before appended function assignments, but function declarations are hoisted.
 a.write_text(s,encoding='utf-8')
 p=a.with_name('index.html');s=p.read_text(encoding='utf-8');s=s.replace('<div id="effectControls"', '<h3>手牌效果与回收</h3><div id="handActions"></div><div id="effectControls"');p.write_text(s,encoding='utf-8')
 with a.with_name('style.css').open('a',encoding='utf-8') as f:f.write('\n#handActions button{display:block;width:100%;margin:6px 0;white-space:normal;text-align:left;padding:9px}#handActions p{font-size:12px;line-height:1.6}\n')
