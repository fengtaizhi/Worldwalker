from pathlib import Path
import base64,json,re,subprocess,zipfile,hashlib,shutil
import sys
ROOT=Path(__file__).resolve().parents[2]
BASE=ROOT/'work/desktop-dev'
read=lambda p:(ROOT/p).read_text(encoding='utf-8-sig')
js=lambda x:json.dumps(x,ensure_ascii=False).replace('<','\\u003c')
node='C:/Users/30639/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin/node.exe'
relic=read('work/desktop-dev/relics.js')
relic_expansion=read('work/desktop-dev/relic-expansion.js')
relic_expansion_data=json.loads(read('work/desktop-dev/relic-expansion-data.json'))
relic_data_registration='\nObject.assign(WorldwalkerRelics.DATA,'+js(relic_expansion_data)+');\n'
css='''#relicRack{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:10px 24px;background:#263631;color:#f3e4c6}#relicRack button{padding:6px 12px}.relic-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px;margin:15px 0}.relic-card{padding:20px;border:1px solid #ab9064;border-radius:8px;background:#f6ecd5;color:#342d23;display:flex;flex-direction:column;gap:6px}.relic-card h3{margin:3px 0}.relic-card p{line-height:1.7;flex:1}.relic-symbol{font-size:36px;color:#856533}.card-stats{display:inline-block;background:#e2d0ab;padding:4px 9px;border-radius:4px;font-weight:bold;color:#403521}.relic-card button{width:100%}'''
snowline=read('work/desktop-dev/snowline-revision.js')
arms=read('work/desktop-dev/arms-and-warband.js')
selected=read('work/desktop-dev/selected-cards.js')
batch=read('work/desktop-dev/batch-cards-20261126.js')
orbit=read('work/desktop-dev/orbit-cards.js')
orbit_keys=('orbitapprentice orbitwatch offsetbeacon conjunctionofficer longcyclecolossus orbitscribe companionstar perihelionsentry ephemeriskeeper armillary '
 'eccentricring stalledastrolabe derail retrogradecomet observatory aphelion dephase orbitaltide fixedchart fallingstar').split()
tide=read('work/desktop-dev/tide-cards.js')
tide_keys=('tidepicker backtiderule ebbwarden flowcall tidecut doubletide ebbhaul tidemark sunkentider tidetable '
 'tidewatch flowrule ebbcache tidegate ebbguard fulltidecall tidecutline dualtidemark undertowdiver tidecolossus fulltideverdict '
 # 2026-11-29 tide system completion: tutor, flow/ebb engines, burst and guard (see work/competition/claude-lab/magic/).
 'tidescribe flowchronicle ebbreaper tidechorus tideoath').split()
verdict=read('work/desktop-dev/final-verdict.js')
# 2026-11-29 树影 revision: 伏期 (Ambush) fallback for effects that had no target in alternating turns.
shadow_revision=read('work/desktop-dev/shadow-revision.js')
neutral_buff=json.loads(read('work/desktop-dev/neutral-buff-20261129.json'))
neutral_revision=read('work/desktop-dev/neutral-revision.js')
# 2026-11-28 full-buff pass: measured stat buffs applied after every card module (see the module header).
full_buff=read('work/desktop-dev/full-buff-20261128.js')
full_buff_table=json.loads(read('work/desktop-dev/full-buff-20261128.json'))
pack_groups=json.loads(read('work/desktop-dev/fixed-pack-titles-en.json'))
fixed_packs=[]
for group,titles in pack_groups.items():
 recipes=json.loads(read('work/fixed-packs-'+group+'.json'))
 assert len(recipes)==len(titles)
 for recipe,title in zip(recipes,titles):
  family=('arms' if recipe['id'].startswith('arms_') else 'shadow') if group=='shadow-arms' else group
  fixed_packs.append({**{k:recipe[k] for k in ('id','name','tier','cards','requiresFullDeck') if k in recipe},'family':family,'en':title})
assert fixed_packs and len({p['id'] for p in fixed_packs})==len(fixed_packs)
assert all(len(p['cards'])==6 for p in fixed_packs)
duel_presets=json.loads(read('work/adventure/duel-presets.json'))
duel_presets['beat']['vanguard']-=1
duel_presets['beat']['veteran']-=1
duel_presets['beat'].update(snowlinecourier=1,snowlinemandate=1)
web_ai=read('work/adventure/web-combat-ai.js')
inscriptions=json.loads(read('work/desktop-dev/inscription-cards.json'))
covered_ui=read('work/desktop-dev/covered-material-ui.js')
covered_css=read('work/desktop-dev/covered-material-ui.css')
faction_art_css=''
for faction,file,position in [('warband','redvein-warband.webp','50% 30%'),('arms','arms.webp','50% 50%'),('orbit','orbit.webp','50% 42%')]:
 art=base64.b64encode((BASE/'assets'/file).read_bytes()).decode('ascii')
 faction_art_css+=f'[data-art-faction="{faction}"]{{background-image:url(data:image/webp;base64,{art});background-size:cover;background-position:{position}}}'
pages={}
for lang in ['zh','en']:
 h=read('work/time-pact-bilingual/'+lang+'.html')
 marker='const api={Game,TacticalPlan,OpeningDemo,CARDS,SCHEMA,DEFAULT,config};'
 assert marker in h
 def patch(old,new):
  global h
  assert old in h,(lang,old)
  h=h.replace(old,new,1)
 background_notice='页面离开前台，已自动暂停。' if lang=='zh' else 'The page lost focus. Automatically paused.'
 foreground_notice='已回到前台，战斗继续。' if lang=='zh' else 'Back in the foreground. Battle resumed.'
 patch("document.addEventListener('visibilitychange',()=>{if(document.hidden){game.running=false;notice('"+background_notice+"');render()}});",
       "document.addEventListener('visibilitychange',()=>{last=performance.now();if(!document.hidden&&game.running&&!campaignViewSuspended)notice("+js(foreground_notice)+");render();});")
 # Suspend ticking without overwriting the running state owned by tactical pause and effect choices.
 patch('fillSettings(game.c);render();function frame(t){',
       'let campaignViewSuspended=false;fillSettings(game.c);render();function frame(t){if(document.hidden||campaignViewSuspended){last=t;requestAnimationFrame(frame);return;}')
 drop_lookup="document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-owner]')"
 patch("window.addEventListener('pointerup',e=>{if(!drag)return;", """function dragDropTarget(x,y){
 const hit=document.elementFromPoint(x,y);
 const target=hit?.closest('[data-owner]');
 const enemy=1-side;
 if(selected?.type!=='attack'||!hit?.closest('.duelmat > .side')?.contains($('board'+enemy)))return target;
 if(target?.dataset.unit&&game.isDeployedMonster(game.get({owner:enemy,id:Number(target.dataset.unit)})))return target;
 return $('hero'+enemy);
}
window.addEventListener('pointerup',e=>{if(!drag)return;""")
 patch(drop_lookup,"dragDropTarget(e.clientX,e.clientY)")
 old_attack_hint='选择敌方目标发起攻击；必须有剩余攻击次数。' if lang=='zh' else 'Choose an enemy target to attack. You need an available attack charge.'
 new_attack_hint='选择敌方怪物攻击。对方没有已登场怪物时，可拖到敌方半场直攻。' if lang=='zh' else 'Target an enemy monster, or drop onto the enemy half to attack the hero if no deployed monsters block you.'
 patch(old_attack_hint,new_attack_hint)
 patch("const snowActivate=Game.prototype.activate;\nGame.prototype.activate=function(u,code,data={}){const effect=snowActivate.call(this,u,code,data);for(const b of this.field().filter(x=>x.key==='breaker'&&x.state==='ready'&&x.hp>0&&!x.negationUsed))if(b.id!==u.id||code!=='breaker3')this.beatOffer(b,'breaker3',{eventId:effect.id});return effect;};",'')
 patch("if(u.key==='breaker'){u.negationUsed=false;if(this.canUse(u,1,'name')){this.spend(u,1,'name');this.activate(u,'breaker1');}}",'')
 patch("case'patrol2':case'patrol3':case'edict2':this.delayControl(o,t,2);break;", "case'patrol2':case'patrol3':this.delayControl(o,t,5);break;\n case'edict2':this.delayControl(o,t,2);break;")
 patch("case'patrol3':case'scribe1':case'edict1':return opts(pending);", "case'patrol3':case'edict1':return opts(pending);\n case'scribe1':return opts(this.p[1-o].board.filter(x=>x?.kind==='unit'&&x.state==='ready'&&x.hp>0));")
 patch("case'scribe1':this.delayControl(o,t,3);break;", "case'scribe1':if(t)this.redeploy(t,this.c.cards[t.key].deploy);break;")
 patch("case'rewinder1':this.redeploy(t,4);break;", "case'rewinder1':this.redeploy(t,15);break;")
 patch("redeploy(u,seconds){if(!u||u.kind!=='unit'||u.state!=='ready'||u.hp<=0||!this.sourceOnField(u.id))return false;u.state='deploying';",
       "redeploy(u,seconds){if(!u||u.kind!=='unit'||u.state!=='ready'||u.hp<=0||!this.sourceOnField(u.id))return false;if(u.owner!==this.active)u.redeployProtectedTurn=this.turn;u.state='deploying';")
 patch("detach(u){const loc=this.locate(u.id);","detach(u){delete u.redeployProtectedTurn;const loc=this.locate(u.id);")
 patch("resolve(u){if(u.kind==='unit'){u.state='ready';","resolve(u){if(u.kind==='unit'){delete u.redeployProtectedTurn;u.state='ready';")
 patch("endTurn(){if(this.events.length){",
       "keepsRedeployment(u){return u?.state==='deploying'&&u.owner!==this.active&&u.redeployProtectedTurn===this.turn;}\n"
       "banishesAtTurnEnd(u){return u?.state==='deploying'&&!this.keepsRedeployment(u);}\n"
       "risksTurnEndBanishment(u){return this.banishesAtTurnEnd(u)&&(u.owner!==this.active||u.readyAt>this.turnEndsAt+1e-8);}\n"
       "endTurn(){if(this.events.length){")
 patch("const pending=this.field().filter(u=>u.state==='deploying'),listeners=this.field().filter(u=>u.key==='amulet');",
       "const pending=this.field().filter(u=>this.banishesAtTurnEnd(u)),listeners=this.field().filter(u=>u.key==='amulet');")
 patch("?opts(this.pendingTimeSpells(o)):[];", "?opts(this.pendingTimeSpells(o).filter(x=>this.banishesAtTurnEnd(x))):[];")
 patch("filter(u=>u?.state==='deploying'&&u.readyAt>game.turnEndsAt+1e-8).length;", "filter(u=>game.risksTurnEndBanishment(u)).length;")
 carry_label='留场 · 己方回合继续部署 · ' if lang=='zh' else 'Stays · resumes on owner’s turn · '
 risk_label='⚠ 将除外 · ' if lang=='zh' else '⚠ Will be banished · '
 patch("u.readyAt>game.turnEndsAt+1e-8?'"+risk_label+"'",
       "game.keepsRedeployment(u)?"+js(carry_label)+":game.risksTurnEndBanishment(u)?'"+risk_label+"'")
 for old,new in ({
  '每回合结束，双方所有尚未部署成功的牌除外，不经过墓地。':'每回合结束，双方普通场地上尚未部署成功的牌除外，不经过墓地。在对方回合进入重新部署的怪物留场，在自己的回合继续倒计时。',
  '并清理双方未完成部署。':'并结算部署超时除外。',
  '回合结束仍除外双方未部署完成的牌。':'在对方回合被重新部署的怪物留到己方回合继续倒计时。若到己方回合结束仍未登场，则除外。',
  '双方未完成部署全部除外':'结算未完成部署',
  '回合结束：双方未完成部署的牌全部除外':'回合结束会结算部署超时除外',
  '回合结束：双方未完成部署的牌已除外。':'回合结束，已结算部署超时除外。',
  '回合结束时，双方未完成部署的牌都会被除外。':'回合结束时，这两张普通部署中的牌都会被除外。',
  '归零时，双方所有未完成部署的牌都会被除外。':'归零时，双方这两张普通部署中的牌都会被除外。',
 } if lang=='zh' else {
  'At each turn end, all incomplete deployments on BOTH sides are banished without entering the graveyard.':'At turn end, incomplete field deployments on either side are banished without entering the graveyard. A monster put back into deployment during its opponent’s turn stays and resumes counting down on its owner’s turn.',
  'and all incomplete deployments on both sides are cleared.':'and deployment time-outs are resolved.',
  'Both sides’ incomplete deployments are still banished at turn end.':'A monster put back into deployment during its opponent’s turn stays in play. If still deploying when its owner’s next turn ends, it is banished.',
  'All incomplete deployments on both sides banished':'Resolved deployment time-outs',
  'Turn end: all incomplete deployments on both sides are banished':'Turn end: deployment time-outs are resolved',
  'Turn ended: all incomplete deployments on both sides were banished.':'Turn ended: deployment time-outs resolved.',
  'BOTH unfinished cards will be banished when this turn ends.':'Both of these normally deploying cards will be banished when this turn ends.',
 }).items():
  h=h.replace(old,new)
 patch("const ex=this.exiled.find(x=>x.id===u.id);if(fromField&&u.key==='patrol')this.controlOffer(ex,'patrol3');","")
 patch("score+=enemy.length*3-own.filter(x=>x.id!==out.id).length*4", "score+=enemy.length?5:0")
 old_help='魔剑士部署25秒' if lang=='zh' else 'Spellblade Breaker deploys in 25s.'
 new_help=(
  '破阵魔剑士部署25秒。登场时选择并破坏一张敌方场上的牌。登场后，下方没有魔法时，可从卡组盖放一张即时魔法，双方回合均可发动，每回合不限次数。除非卡面另有说明，怪物发动效果须已登场。换防号角墓地救援后，可在当前回合重新部署怪物。'
  if lang=='zh' else
  'Spellblade Breaker deploys in 25s. On arrival, choose and destroy an enemy field card. While deployed, if it has no spell underneath, you may cover an instant spell from the deck on either turn, with no per-turn limit. Monster effects require the monster to be deployed unless the card states otherwise. A monster rescued by Relief Horn can be deployed again this turn.'
 )
 patch(re.search(re.escape(old_help)+r'[^<]*',h).group(),new_help)
 patch("const noCard=new Set(['imp3','demon2','scribe2','arbiter2','breaker3'", "const noCard=new Set(['imp3','demon2','scribe2','arbiter2'")
 patch("if(has('costId')&&has('deckId'))", "if(code==='breaker1')return [['targetId','选择要破坏的敌方卡牌','Choose an enemy card to destroy']];\n if(has('costId')&&has('deckId'))")
 patch("let fields=CardUX.stages(code,options);", """let fields=CardUX.stages(code,options);
 if(c?.data?.selectedDraft){
  const d=c.data,n=(d.picks?.length||0)+1;
  const prompt={
   emptyinvitation1:['选送墓怪物（最多两只）','Choose up to two monsters to mill'],
   finalverse1:['选献祭怪物（最多两只）','Choose up to two monsters to sacrifice'],
   reverseseating1:['选从除外区部署的怪物','Choose a banished monster to deploy'],
   fullsortie1:['选加急部署的怪物','Choose a monster to deploy in 3s'],
   rallyhorn1:['选从牌组部署的雪线怪物','Choose a Snowline monster from the deck'],
   keepbreath1:d.hostId?['选洗回的除外卡（最多五张）','Choose up to five banished cards to shuffle back']:['选回手的烬契怪物','Choose an Emberpact monster to return'],
   thresholdkeeper1:d.costId?['选择要保护的烬契怪兽','Choose the Emberpact monster to protect']:['选除外的烬契魔法','Choose an Emberpact spell to banish'],
   lastchair1:d.slot===undefined?['选择要封存的空格','Choose an empty slot to seal']:['选要回手的敌怪','Choose an enemy monster to return'],
   deckindex1:['选择要洗进牌组的手牌','Choose a hand card to shuffle into the deck'],
   fate1:['公开指定下一次补牌','Reveal the card for your next scheduled draw']
  }[code]||['选择卡牌','Choose a card'];
  fields=[['value',prompt[0]+(d.picks?.length?' · '+n:''),prompt[1]+(d.picks?.length?' · '+n:'')]];
 }""")
 patch("onCardReturned(card){for(const center of this.field().filter(u=>u.key==='command'&&u.owner===card.owner&&u.state==='deploying'))this.activate(center,'command1');}","onCardReturned(){}")
 patch("const queue=[...this.field().filter(u=>u.state==='deploying'", "const queue=[...[...this.field(),...this.snowlineTimedCards()].filter(u=>u.state==='deploying'")
 patch("this.abilityTargets(u,2).sort((a,b)=>(this.sourceOnField(b.id).atk||0)-(this.sourceOnField(a.id).atk||0))","this.abilityTargets(u,2)")
 patch("flatMap(out=>p.hand.filter(x=>this.isGarrison(x)).map(incoming=>({out,incoming})))","flatMap(out=>p.deck.filter(x=>this.isGarrison(x)).map(incoming=>({out,incoming})))")
 patch("if(has('targetId')&&has('handId'))", "if(code==='relief1')return [['targetId','回到手牌的怪物','Monster to return'],['handId','从卡组部署的怪物','Monster to deploy from deck']];\n if(has('targetId')&&has('handId'))")
 patch('function config(raw={}){', "function config(raw={}){const old=raw.cards?.breaker;if(old?.text&&old.deploy===30&&old.atk===3&&old.hp===6&&!raw.cards?.command?.spellType)raw={...raw,cards:{...raw.cards,breaker:{...old,deploy:25}}};")
 patch('u.rechargeAt=this.now+this.c.attackCooldown','u.rechargeAt=this.now+this.attackInterval(u)')
 constructor_end=re.search(r'''this\.log\('[^'\n]*'\);\}\n(?:random|id)\(''',h)
 assert constructor_end,(lang,'constructor opening snapshot')
 patch(constructor_end.group(),constructor_end.group().replace(');}',');this.setSelectedOpening(raw?.selectedDeckLimit??60);}'))
 patch('slot=slot??p.board.indexOf(null);if(slot<0||slot>=p.board.length||p.board[slot])','slot=slot??this.selectedFirstSlot(o);if(!this.selectedSlotOpen(o,slot))')
 patch("...this.events.filter(e=>e.at<=this.now+1e-8).map(e=>({...e,type:'attack',e}))","...this.selectedCrossings(),...this.events.filter(e=>e.at<=this.now+1e-8).map(e=>({...e,type:'attack',e}))")
 patch("if(n.type==='deploy')this.resolve(n.u);else if(n.type==='effect')","if(n.type==='deploy')this.resolve(n.u);else if(n.type==='selectedCross')this.resolveSelectedCrossing(n.e);else if(n.type==='effect')")
 patch('this.draw(p.owner);p.nextDraw+=this.c.drawInterval','this.drawSelectedScheduled(p.owner);p.nextDraw+=this.c.drawInterval')
 h=h.replace('t.rechargeAt=this.now+this.c.attackCooldown','t.rechargeAt=this.now+this.attackInterval(t)')
 patch("const units=this.p[1-o].board.filter(u=>u?.kind==='unit');","const units=this.p[1-o].board.filter(this.isDeployedMonster);")
 patch("const a=this.get(n.source),b=this.get(n.target);if(a&&b){","const a=this.get(n.source),b=this.get(n.target);if(this.isDeployedMonster(a)&&b&&(n.target.id==='hero'||this.isDeployedMonster(b))){")
 patch("this.p[n.target.owner].board.some(u=>u?.kind==='unit')","this.p[n.target.owner].board.some(this.isDeployedMonster)")
 patch("this.combatHits.push({id:n.id,time:this.now,source:{...n.source},target:{...n.target},damage:a.atk});","const attackPower=this.attackDamage(a,b);this.combatHits.push({id:n.id,time:this.now,source:{...n.source},target:{...n.target},damage:attackPower});")
 patch("const attackPower=a.atk,defendPower=","const defendPower=")
 patch("attackerHp=a.hp;this.battleDamage(b,attackPower,a);","attackerHp=a.hp,targetHp=b.hp;this.battleDamage(b,attackPower,a);")
 patch("if(b.kind==='unit')this.battleDamage(a,defendPower,b);this.combatHits.at(-1)","if(b.kind==='unit')this.battleDamage(a,defendPower,b);this.relicCombatResolved?.(a,b,attackerHp,targetHp);this.afterPrimaryAttack(a,b,targetHp);this.combatHits.at(-1)")
 patch("const attackPower=this.attackDamage(a,b);","const [attackPower,defendPower]=this.relicCombatPowers?.(a,b,this.attackDamage(a,b),b.kind==='unit'?b.atk:0)??[this.attackDamage(a,b),b.kind==='unit'?b.atk:0];")
 patch("const defendPower=b.kind==='unit'?b.atk:0,attackerHp=a.hp,targetHp=b.hp;","const attackerHp=a.hp,targetHp=b.hp;")
 patch("this.p[n.target.owner].board.some(this.isDeployedMonster)){","this.p[n.target.owner].board.some(this.isDeployedMonster)){this.relicBlockedDirect?.(a);")
 patch("'graveAbility','choose','skip'].includes(method)","'graveAbility','choose','skip','useRelic'].includes(method)")
 patch("graveAbility:'", "useRelic:'Relic',graveAbility:'")
 patch("p.board.some(u=>u?.kind==='unit')?'🛡","p.board.some(game.isDeployedMonster)?'🛡")
 patch("game.p[o]?.board.some(u=>u?.kind==='unit')","game.p[o]?.board.some(game.isDeployedMonster)")
 patch("const t=enemy.board.filter(x=>x?.kind==='unit').sort","const t=enemy.board.filter(this.isDeployedMonster).sort")
 h=h.replace("x?.kind==='unit'&&x.id!==u.id","this.isDeployedMonster(x)&&x.id!==u.id",2)
 patch("if(t?.kind==='unit'){if(code==='sacrifice1')","if(this.isDeployedMonster(t)){if(code==='sacrifice1')")
 patch("this.p[u.owner].board.filter(x=>x?.kind==='unit'&&x.hp>0).map","this.p[u.owner].board.filter(this.isDeployedMonster).map")
 patch("if(t?.kind==='unit'&&t.owner===o&&this.sourceOnField(t.id))t.atk+=d.amount;","if(this.isDeployedMonster(t)&&t.owner===o)t.atk+=d.amount;")
 patch("p.board.filter(x=>x?.kind==='unit'))x.shield=", "p.board.filter(this.isDeployedMonster))x.shield=")
 patch("const noCard=new Set(['imp3',","const noCard=new Set(['bloodkindlevanguard2','imp3',")
 for old,new in ({
  '怪物（含部署中怪物）':'已登场怪物',
  '怪物（包括部署中的怪物）':'已登场怪物',
  '怪物（包括部署中）':'已登场怪物',
  '预告期间出现怪物':'预告期间敌方有怪物登场',
  '卡牌效果伤害不受阻挡。':'卡牌效果伤害不受阻挡。仍在部署的怪物默认不能成为魔法目标，明确指定部署中怪物的效果除外。',
  '敌方有怪物时':'敌方有已登场怪物时',
  '敌方场上没有怪物时':'敌方场上没有已登场怪物时',
  '若命中前敌方出现怪物':'若命中前敌方有怪物登场',
 } if lang=='zh' else {
  'any monsters, including deploying monsters':'any deployed monsters',
  'Enemy monsters block direct attacks, including monsters still deploying.':'Deployed enemy monsters block direct attacks.',
  'Enemy monsters block direct attacks on the hero.':'Deployed enemy monsters block direct attacks on the hero.',
  'An enemy monster, including one still deploying, blocks direct attacks':'An enemy monster that has arrived blocks direct attacks',
  'Any enemy monster, including one still deploying, blocks direct attacks':'Any deployed enemy monster blocks direct attacks',
  'Effect damage is not blocked.':'Effect damage is not blocked. Spells cannot target a deploying monster unless their text explicitly allows it.',
  'Effect damage ignores this restriction.':'Effect damage ignores this restriction. Spells cannot target a deploying monster unless their text explicitly allows it.',
  'a monster appears before impact':'a monster finishes deploying before impact',
  'an enemy monster appears before impact':'an enemy monster finishes deploying before impact',
  'including monsters that are still deploying':'excluding monsters that are still deploying',
  'including monsters still deploying':'excluding monsters still deploying',
 }).items():
  h=h.replace(old,new)
 filter_tag='<select id="deckFilter">'
 patch(filter_tag,filter_tag+('<option value="drafts">本批新卡</option><option value="tide">潮位</option><option value="orbit">星轨</option><option value="arms">武装</option><option value="warband">赤脉战团</option>' if lang=='zh' else '<option value="drafts">New cards</option><option value="tide">Tide Level</option><option value="orbit">Star Orbit</option><option value="arms">Arms</option><option value="warband">Redvein Warband</option>'))
 patch("['custom','time','beat','control','spellcontrol','weave']", "['custom','time','beat','control','spellcontrol','weave','warband']")
 mixed_name='赤脉战团 · 武装混轴' if lang=='zh' else 'Redvein Warband · Arms'
 patch("function deckSelectOptions(){return [[","function deckSelectOptions(){return [['warband',"+js(mixed_name)+"],[")
 patch("function describeMatch(types){const names={","function describeMatch(types){const names={warband:"+js(mixed_name)+",")
 patch("'雪线 · Beat'" if lang=='zh' else "'Snowline · Beatdown'",
       "'雪线 · 魔剑士调度'" if lang=='zh' else "'Snowline · Spellblade Toolbox'")
 patch('雪线预设已加入2张前线指挥中心，烬契预设已加入2张余火再燃；树影预设每种5张。'
       if lang=='zh' else 'The Snowline preset includes 2 Frontline Commands; Emberpact includes 2 Rekindles. Tree-shadow uses 5 copies of each card.',
       '雪线预设以破阵魔剑士和即时魔法为核心。烬契预设包含余火再燃和归灰收割者。'
       if lang=='zh' else 'The Snowline preset uses Spellblade Breaker to deploy instant spells. Emberpact includes Rekindle and Ash Harvester.')
 patch('deckTypes:selectedDecks(),bot:true,aiVsAi:ai','deckTypes:selectedDecks(),bot:true,aiVsAi:ai,fixedOpening:ai?false:game.c.fixedOpening')
 attack_ai=re.search(r"const ranked=this\.aiPick\(this\.attackTargets\(o\),ref=>\{[^\n]*?\}\);if\(ranked&&ranked\.score>0\)this\.attack",h)
 assert attack_ai
 patch(attack_ai.group(),"const ranked=this.aiPick(this.attackTargets(o),ref=>this.aiAttackScore(o,u,ref));if(ranked&&ranked.score>0)this.attack")
 patch(marker,snowline+"\ninstallSnowlineRevision(Game,CARDS,"+js(lang=='en')+","+js(inscriptions)+",DECK_COUNTS);\n"+arms+"\ninstallArmsAndWarband(Game,CARDS,"+js(lang=='en')+",DECK_COUNTS);\n"+web_ai+"\ninstallWebCombatAI(Game,"+js(duel_presets)+");\n"+selected+"\ninstallSelectedCards(Game,CARDS,"+js(lang=='en')+",DECK_COUNTS);\n"+batch+"\ninstallBatchCards(Game,CARDS,"+js(lang=='en')+",DECK_COUNTS);\n"+orbit+"\ninstallOrbitCards(Game,CARDS,"+js(lang=='en')+",DECK_COUNTS);\n"+tide+"\ninstallTideCards(Game,CARDS,"+js(lang=='en')+",DECK_COUNTS);\n"+shadow_revision+"\ninstallShadowRevision(Game,CARDS,"+js(lang=='en')+");\n"+neutral_revision+"\ninstallNeutralRevision(Game,CARDS,"+js(lang=='en')+");\n"+full_buff+"\ninstallFullBuff(CARDS,"+js(lang=='en')+","+js(full_buff_table['cards'])+");\nfor(const row of SCHEMA){if(row[0]==='turnSeconds')row[2]=30;if(row[0]==='matchSeconds')row[2]=300;if(row[0]==='drawInterval')row[2]=10;}DEFAULT.turnSeconds=30;DEFAULT.matchSeconds=300;DEFAULT.drawInterval=10;"+marker)
 # 2026-11-29 neutral spell buff: effect numbers, then deploy seconds and card text (after every card module).
 for old,new in neutral_buff['effects']:
  assert h.count(old)==1,(lang,'neutral buff',old)
  patch(old,new)
 nb_anchor="for(const row of SCHEMA){if(row[0]==='turnSeconds')row[2]=30;"
 patch(nb_anchor,"for(const [k,s] of Object.entries("+js(neutral_buff['deploy'])+"))if(CARDS[k])CARDS[k].deploy=s;for(const [k,t] of Object.entries("+js(neutral_buff['text'][lang])+"))if(CARDS[k])CARDS[k].text=t;"+nb_anchor)
 # No automatic match timeout. The spell owns a fixed battle-relative deadline.
 h=h.replace('this.c.matchSeconds','this.matchDeadline()').replace('game.c.matchSeconds)-game.now','game.matchDeadline())-game.now')
 patch(marker,verdict+'\ninstallFinalVerdict(Game,CARDS,'+js(lang=='en')+',DECK_COUNTS);\n'+
       read('work/desktop-dev/campaign-route-battle.js')+'\ninstallRouteBattleEffects(Game,'+js(lang=='en')+');\n'+
       "SCHEMA.splice(SCHEMA.findIndex(row=>row[0]==='matchSeconds'),1);\n"+marker)
 patch('const remaining=Math.max(0,Math.ceil(game.c.matchSeconds-game.now));',
       "const remaining=game.finalVerdictActive?Math.max(0,Math.ceil(300-game.now)):Math.floor(game.now);$('clock').nextElementSibling.textContent=game.finalVerdictActive?"+
       js('Final Verdict remaining' if lang=='en' else '终刻裁决剩余')+':'+js('Battle elapsed · No time limit' if lang=='en' else '本场已用 · 无时限')+';')
 h=h.replace('Time Up ·','Final Verdict ·') if lang=='en' else h.replace('时间到 ·','终刻裁决 ·')
 labels={
  'zh':{'breaker1':'① 破坏敌方卡牌','breaker2':'② 盖放即时魔法','command1':'① 回手减少部署时间','command2':'② 检索雪线怪物','coveredTarget':'盖放魔法结算','auroraimpact1':'① 对敌方全体怪物造成3点伤害','patrol2':'② 入场怪物剩余部署+5秒','patrol3':'③ 离场时延长部署5秒','scribe1':'① 使敌方怪物重新部署','rewinder1':'① 使敌方怪物重新部署15秒'},
  'en':{'breaker1':'① Destroy an enemy card','breaker2':'② Cover an instant spell','command1':'① Returning cards shorten deployment','command2':'② Search for a Snowline monster','coveredTarget':'Resolve the covered spell','auroraimpact1':'① Deal 3 damage to all enemy monsters','patrol2':'② Add 5s to the entering monster’s deployment','patrol3':'③ On leaving the field, add 5s to deployment','scribe1':'① Redeploy an enemy monster','rewinder1':'① Redeploy an enemy monster for 15s'}
 }[lang]
 labels['inscription1']='① 强化已登场怪物' if lang=='zh' else '① Strengthen a deployed monster'
 labels['finalverdict1']='① 五分钟生命裁决' if lang=='zh' else '① Five-minute HP verdict'
 labels.update({
  'snowlinecourier1':'① 回收短部署雪线魔法','snowlinecourier2':'② 缩短雪线部署 2 秒','snowlinemandate1':'① 回手并从手牌换人'
 } if lang=='zh' else {
  'snowlinecourier1':'① Recycle a fast Snowline spell','snowlinecourier2':'② Shorten Snowline deployment by 2s','snowlinemandate1':'① Return and replace from hand'
 })
 labels['tacticalinsignia1']='① 绑定5攻怪物，攻击后抽2张' if lang=='zh' else '① Bind a 5+ ATK monster. Draw 2 after it attacks.'
 labels.update(dict(zip(
  ['temperedsteelblade1','temperedsteelshield1','bloodkindlevanguard1','bloodkindlevanguard2','brokencragguard1','brokencragguard2'],
  ['① 绑定钢剑','① 绑定钢盾','① 燃脉：支付6生命，加3攻','② 反扑：支付1生命，加2攻','① 燃脉：支付3生命，加2攻','② 武装后获得护盾']
  if lang=='zh' else ['① Bind the sword','① Bind the shield','① Pay 6 HP for +3 ATK','② Pay 1 HP for +2 ATK','① Pay 3 HP for +2 ATK','② Gain shield when armed']
 )))
 labels.update({'siphonblade1':'① 绑定汲生刃','challengebanner1':'① 绑定决斗战旗','armschampion1':'① 从卡组部署武装','armschampion2':'② 送墓武装，保留1生命'} if lang=='zh' else
               {'siphonblade1':'① Bind Lifedrinker Blade','challengebanner1':'① Bind Duel Banner','armschampion1':'① Deploy Arms from the deck','armschampion2':'② Sacrifice Arms to survive with 1 HP'})
 selected_names=('gale winter warhunt sinkline nailedroad fullsupport leafcourier fullsortie leaveposition namescribe emptyinvitation unansweredseat misnamedwitness reverseseating finalverse lingeringchant thresholdkeeper lastchair keepbreath avalanche slopesurveyor rallyhorn casualtyroll fate deckindex lastsupply borrowedshape ashdraw lineweaver frozenline rollcall unquenchedblade bloodtax emptyboard').split()+orbit_keys+tide_keys
 patch("(filter==='all'||filter==='selected'&&deckDraft[key]>0", "(filter==='all'||filter==='drafts'&&"+js(selected_names)+".includes(key)||filter==='selected'&&deckDraft[key]>0")
 labels.update({key+'1':'① '+('发动效果' if lang=='zh' else 'Activate effect') for key in selected_names})
 labels.update({'fullsupport2':'② 再查看牌组顶4张','lingeringchant2':'② 除外魔法置顶','slopesurveyor2':'② 缩短雪崩5秒'} if lang=='zh' else
               {'fullsupport2':'② Look at the top 4 again','lingeringchant2':'② Put a banished spell on top','slopesurveyor2':'② Shorten Avalanche by 5s'})
 labels.update({'orbitBeacon':'① 对齐下次巡轨','orbitScribe':'① 检索星轨魔法','orbitCompanion':'① 复制轨期与相位','orbitRing':'① 立即巡轨并重新计时',
  'orbitAstrolabe':'① 攻击间隔+2秒','orbitComet':'① 3点伤害或部署+2秒','orbitAphelion':'① 推迟4秒，巡轨结算两次','orbitDephase':'① 冷却+2秒或预告+1秒',
  'orbitChart':'① 保留相位','ephemeriskeeper2':'② 移除3星位，部署−3秒'} if lang=='zh' else
  {'orbitBeacon':'① Align the next pulse','orbitScribe':'① Search a Star Orbit spell','orbitCompanion':'① Copy orbit and phase','orbitRing':'① Pulse now and restart',
  'orbitAstrolabe':'① Attack interval +2s','orbitComet':'① 3 damage or +2s deployment','orbitAphelion':'① Delay 4s, pulse twice','orbitDephase':'① Recharge +2s or windup +1s',
  'orbitChart':'① Keep the phase','ephemeriskeeper2':'② Remove 3 stars: −3s deployment'})
 h=re.sub(r"(?m)^(function renderEffects\(\)\{)",'Object.assign(effectNames,'+js(labels)+');\n'+r'\1',h,count=1)
 msg='Remaining duration ' if lang=='en' else '持续剩余 '
 patch('status=planning&&planning.actions.some', "status=u.state==='ready'&&d.duration?"+js(msg)+"+seconds(Math.max(0,u.durationEndsAt-game.now)):planning&&planning.actions.some")
 patch('<div class="status">${status}</div>', '<div class="status">${status}${game.coveredBy(u)?'+js(' · Covered ' if lang=='en' else ' · 盖放 ')+'+seconds(game.remaining(game.coveredBy(u))):""}</div>')
 # Star Orbit: show the next pulse (and stars) on deployed cards.
 pulse_msg=js(' · Pulse ' if lang=='en' else ' · 巡轨 ')
 star_msg=js(' · Stars ' if lang=='en' else ' · 星位 ')
 patch('<div class="status">${status}${game.coveredBy(u)','<div class="status">${status}${u.state===\'ready\'&&Number.isFinite(u.orbitAt)?'+pulse_msg+'+seconds(Math.max(0,u.orbitAt-game.now)):""}${u.orbitStars?'+star_msg+'+u.orbitStars:""}${game.coveredBy(u)')
 ui_lang=js(lang=='en')
 patch('</head>','<style>'+covered_css+faction_art_css+'</style></head>')
 for key in ['u.key','h.key','previewKey']:
  art_class='art-${'+key+'}"'
  patch(art_class,art_class+' data-art-faction="${d.faction||\'\'}"')
 patch("""art-'+u.key+'"></div><div class="vp-stats">""",
       """art-'+u.key+'" data-art-faction="'+h(d.faction||'')+'"></div><div class="vp-stats">""")
 patch('function renderPreview(){',covered_ui+'\nfunction renderPreview(){')
 patch('<p class="fullEffect">${d.text}</p>','${coveredMaterialMarkup(game,actual,side,'+ui_lang+',esc,seconds)}<p class="fullEffect">${d.text}</p>')
 patch('<div class="effects">${effects(u)}</div>', '<div class="effects">${effects(u)}</div>${coveredStackMarkup(game,u,'+ui_lang+')}')
 h=re.sub(r"u.key==='command'\?'[^']*'\+\(u.commandPoints\|\|0\):u.kind==='unit'", "u.kind==='unit'",h)
 h=re.sub(r"\$\{actual\?\.key==='command'\?[^\n]*?commandPoints[^\n]*?\}:''\}",'',h)
 h=h.replace(":'魔法 / 部署期间可发动'}", ":(d.indefinite?'持续魔法 · 无限':d.duration?'持续魔法 · '+d.duration+'秒':'即时魔法')}")
 h=h.replace(":'Spell / Can activate during deployment'}", ":(d.indefinite?'Persistent spell · No time limit':d.duration?'Persistent spell · '+d.duration+'s':'Instant spell')}")
 binding=js(' · 绑定 ' if lang=='zh' else ' · Bound to ')
 patch('function effects(t){','function effects(t){const bound=game.sourceOnField(t.boundId);if(bound)return '+binding+'+esc(game.c.cards[bound.key].short);')
 patch('const bound=game.sourceOnField(t.boundId);','const revealed=t.selectedFate&&game.locate(t.selectedFate)?.u;if(revealed)return '+js('公开补牌：' if lang=='zh' else 'Revealed draw: ')+'+esc(game.c.cards[revealed.key].short);const bound=game.sourceOnField(t.boundId);')
 patch('if(!u)return `<button class="slot ', 'if(!u&&!game.selectedSlotOpen(o,i))return `<button class="slot selected-sealed" disabled><span>◇</span><span>'+('已封存' if lang=='zh' else 'Sealed')+'</span></button>`;if(!u)return `<button class="slot ')
 patch('</head>','<style>.selected-sealed{background:#292532!important;border-color:#a67582!important;color:#efd3da;opacity:.78}</style></head>')
 patch('progress=pending?', "progress=u.state==='ready'&&d.duration?Math.max(0,u.durationEndsAt-game.now)/d.duration:pending?")
 h=h.replace('(u.rechargeAt-game.now)/game.c.attackCooldown','(u.rechargeAt-game.now)/game.attackInterval(u)')
 caption='Covered spells without a host: ' if lang=='en' else '独立盖放倒计时：'
 queue_notice="const orphaned=game.p.flatMap(p=>(p.coveredSpells||[]).filter(u=>!game.sourceOnField(u.coverHost)));if(orphaned.length)$('telegraphs').insertAdjacentHTML('beforeend','<div class=\"telegraph\">'+ "+js(caption)+"+orphaned.map(u=>esc(game.p[u.owner].name)+' '+seconds(game.remaining(u))).join(' · ')+'</div>');"
 patch('renderEffects();renderHandActions();',queue_notice+'renderEffects();renderHandActions();')
 # 2026-11-29: saved settings carried a full copy of every card's atk/hp/deploy (game.c.cards) and config() let it
 # override CARDS, so balance changes never reached a browser that had saved settings once (the owner's 11-29
 # playtest still ran the pre-11-28 stats). Stamp the card stats; a saved copy from other card data is ignored.
 stamp_fn="function cardStatStamp(){let h=0;for(const [k,d] of Object.entries(CARDS)){const s=k+':'+d.atk+'/'+d.hp+'/'+d.deploy+';';for(let i=0;i<s.length;i++)h=(Math.imul(h,31)+s.charCodeAt(i))|0;}return 'cs'+(h>>>0).toString(36);}"
 patch('function config(raw={}){',stamp_fn+'function config(raw={}){if(raw&&raw.cards&&raw.cardStamp!==cardStatStamp()){raw={...raw};delete raw.cards;}')
 patch('c.deckCounts[k]=n;}return c;}','c.deckCounts[k]=n;}c.cardStamp=cardStatStamp();return c;}')
 patch('campaignBattleRules={...parent.parent.campaignBattleRules,cards:structuredClone(game.c.cards)}','campaignBattleRules={...parent.parent.campaignBattleRules,cards:structuredClone(game.c.cards),cardStamp:game.c.cardStamp}')
 # The settings form is filled from the current game, so its card values belong to the current card data.
 patch('function readSettings(){const c={cards:{},','function readSettings(){const c={cardStamp:game.c.cardStamp,cards:{},')
 # 2026-11-29: battle record export (developer build; inert in the player edition, which defines playerStorage).
 patch('</body>','<script>'+read('work/desktop-dev/battle-record.js').replace('</script','<\\/script')+'</script></body>')
 # 2026-12-01: battle feedback (banner / hero marker / card marker); first event: 伏期 (Ambush).
 patch('</body>','<script>'+read('work/desktop-dev/battle-feedback.js').replace('</script','<\\/script')+'</script></body>')
 pages[lang]=h
 (BASE/'pages').mkdir(exist_ok=True)
 (BASE/'pages'/f'{lang}.html').write_text(h,encoding='utf8')
if '--pages-only' in sys.argv:
 sys.exit(0)
battle_achievements=read('work/desktop-dev/battle-achievements.js')
chapter_two=read('work/desktop-dev/chapter-two.js')
chapter_two_decks=json.loads(read('work/ch2-enemies-recommended.json'))
bridge=read('work/adventure/battle-bridge.js').replace('game=CampaignEnemies.setup(Game,spec);','''game=CampaignEnemies.setup(Game,spec);
 game.setSelectedOpening(spec.deckMax||60,[spec.deck.length,spec.enemyDeck.length]);
 const standard=config({});
 const valid=!game.c.aiVsAi&&SCHEMA.every(([k])=>k==='seed'||game.c[k]===standard[k])&&Object.keys(CARDS).every(k=>['deploy','atk','hp'].every(f=>game.c.cards[k][f]===standard.cards[k][f]));
 WorldwalkerBattleAchievements.attach(game,valid);
 WorldwalkerRelics.attach(game,spec.relics);
 if(spec.relicOpeningDraw){game.draw(0);game.relicLog('leyLantern');}''')
bridge=bridge.replace('a>0&&(b<=0||a>b),a);','a>0&&(b<=0||a>b),a,WorldwalkerBattleAchievements.report(game));')
bridge=bridge.replace('function pauseForHub(){game.running=false;render();}',
 '''function pauseForHub(){campaignViewSuspended=true;last=performance.now();}
function resumeFromHub(){campaignViewSuspended=false;last=performance.now();render();}''')
compact_pause="\n"+read('work/desktop-dev/compact-pause.js')+"\n"
compact_pause_style='<style>'+read('work/desktop-dev/compact-pause.css')+'</style>'
bpages={}
for lang,h in pages.items():
 hooks=read('work/adventure/enemies.js')+'\n'+relic+relic_data_registration+relic_expansion+'\nWorldwalkerRelics.install(Game);\nWorldwalkerRelicExpansion.installBattle(Game);\n'+battle_achievements+'\nWorldwalkerBattleAchievements.install(Game,TacticalPlan);\n'+bridge+'\n'
 h=h.replace('parent.WorldwalkerLocale.ready(window);',hooks+'parent.WorldwalkerLocale.ready(window);\n'+read('work/desktop-dev/battle-relic-ui.js')+'\n'+read('work/desktop-dev/relic-expansion-battle-ui.js'))
 h=h.replace('</head>',compact_pause_style+'</head>').replace('parent.WorldwalkerLocale.ready(window);',compact_pause+'parent.WorldwalkerLocale.ready(window);')
 h=h.replace('</head>','<style>#openingDemo,#learnToPlay,#demoStart,#tutorialStart,#openMatch,#openDeckEditor{display:none!important}</style></head>')
 bpages[lang]=h
shell=read('work/time-pact-bilingual/shell.js').replace('else child.persistLocaleDefaults();','else child.startAdventureBattle(parent.CampaignBattle.spec);')
battle='<!doctype html><html><head><meta charset="utf-8"><style>html,body,iframe{width:100%;height:100%;margin:0;border:0;display:block}</style></head><body><iframe id="gameFrame" allow="autoplay"></iframe><script>const LOCALIZED_PAGES='+js(bpages)+';\n'+shell+'</script></body></html>'
def card_data(lang):
 engine=next(script for script in re.findall(r'<script[^>]*>([\s\S]*?)</script>',pages[lang]) if 'const CARDS=' in script)
 payload=subprocess.check_output([node,'-e',"const fs=require('fs'),vm=require('vm');const c={module:{exports:{}}};vm.runInNewContext(fs.readFileSync(0,'utf8'),c);console.log(JSON.stringify(c.module.exports.CARDS));"],input=engine,cwd=ROOT,text=True,encoding='utf8')
 return json.loads(payload)
data=card_data('zh')
assert all(key in data for pack in fixed_packs for key in pack['cards'])
assert len({deck['id'] for deck in chapter_two_decks})==len(chapter_two_decks)==13
assert all(sum(deck['counts'].values())==30 and all(k in data for k in deck['counts']) for deck in chapter_two_decks)
translations=json.loads(read('work/player/campaign-en.json'))
translations.update({p['name']:p['en'] for p in fixed_packs})
translations.update({'首领战备':'Boss Preparation','在进入首领战之前，从本局收藏中重编卡组。':'Edit your deck from your collection before facing the boss.'})
translations.update(json.loads(subprocess.check_output([node,'-e',"const chapter=require('./work/desktop-dev/chapter-two.js');chapter.configureEncounters(require('./work/ch2-enemies-recommended.json'));console.log(JSON.stringify(chapter.translations));"],cwd=ROOT,text=True,encoding='utf8')))
translations.update({'剧情事件':'Story event','第二章 · 封印之下':'Chapter Two · Beneath the Seal'})
translations.update({'迂回小径':'Detour','山脊小径':'Ridge Trail','谷间岔道':'Valley Fork',
 '小径沿地势拐弯，继续前行可回到原路，也可转入相邻道路。':'Follow the terrain to return to the main path or join a neighbouring route.'})
translations.update({'以结晶购买单卡和遗物，已售商品不会补货。':'Spend crystals on individual cards and relics. Sold items are not restocked.',
 '已购入单卡，放入本局收藏。':'Card purchased and placed in your collection.',
 '已购入单卡，加入当前卡组。':'Card purchased and added to your deck.'})
en_data=card_data('en')
for k,card in data.items():
 for f in ['name','short','text','lore']:
  if card.get(f) and en_data[k].get(f):translations[card[f]]=en_data[k][f]
relic_data=json.loads(subprocess.check_output([node,'-e',"console.log(JSON.stringify(require('./work/desktop-dev/relics.js').DATA))"],cwd=ROOT,text=True,encoding='utf8'))
relic_data.update(relic_expansion_data)
for d in relic_data.values():
 translations[d['name']]=d['en'];translations[d['text']]=d['english']
translations.update({'旅程遗物':'Run relics','遗物图鉴':'Relic catalogue'})
translations['敌方阵营奖励']='Enemy faction reward'
translations['从最多三件尚未持有的遗物中选择一件。']='Choose one of up to three relics you do not own.'
translations.update({'整章战役地图':'Chapter map','全图':'Full map','缩小地图':'Zoom out','放大地图':'Zoom in',
 '下一站':'Next stop','后续路线':'Future routes','走过的路':'Travelled route','后续地点':'Future stop',
 '本次路线不可到达':'Off your current route','所在地点':'Current stop','可到达':'Reachable','已完成':'Completed',
 '虚线显示后续路线。到达地点后揭晓具体内容。':'Dashed lines show future routes. Details are revealed on arrival.',
 '编组 ·':'Deck camp ·','回复 ·':'Rest ·','宝箱 ·':'Chest ·','商店 ·':'Shop ·','剧情 ·':'Story ·',
 '精英 ·':'Elite ·','首领':'Boss','潮位':'Tide Level','星轨':'Star Orbit','烬契':'Ember Pact','雪线':'Snowline','树影':'Tree Shadow','武装':'Armament','兽脉':'Bloodline','路边事件':'Route event','险路':'Risky crossing'})
payload='const CAMPAIGN_EN='+js(translations)+';'+read('work/player/campaign-locale.js').replace('playerStorage','localStorage')+';const CARD_DATA='+js(data)+';const BATTLE_HTML='+js(battle)+';'
del battle,bpages,pages,h
adv="const achHadSave=!endlessMode&&!!localStorage.getItem('worldwalker-adventure-v1');\n"+read('work/adventure/adventure.js')
adv=adv.replace("STORE='worldwalker-adventure-v1'","STORE=endlessMode?WorldwalkerEndless.STORE:'worldwalker-adventure-v1'")
adv=adv.replace('</h3>${p.cards.map(card)', '''</h3>${!shop&&p.enemyReward?'<small>敌方阵营奖励</small>':''}${p.cards.map(card)''')
adv=adv.replace('if(!r||r.version!==1||','if(!r||r.version!==1||(endlessMode?!WorldwalkerEndless.validStage(r):r.mode===WorldwalkerEndless.MODE)||')
adv=adv.replace("'won','lost'","'won','lost','relic','story','routeEvent'")
adv=adv.replace("if(!r||r.version!==1||", "if(!r||r.version!==1||(r.chapter===2&&(!r.chapterTwo||!Array.isArray(r.nodes)||!r.nodes.some(n=>n.id==='c2-N10')||(r.phase==='won'&&!['sealed','shared'].includes(r.chapterTwo.resolution))))||")
adv=adv.replace("const ICON={battle:", "const ICON={trail:'·',story:'✦',routeEvent:'?',battle:").replace("TYPE={battle:", "TYPE={trail:'迂回小径',story:'剧情事件',routeEvent:'路边事件',battle:")
adv=adv.replace('function map(){','function map(){if(!endlessMode)return drawCampaignOverview();')
adv=adv.replace("&&e.target.dataset.node)","&&run.phase==='map'&&run.frontier.includes(e.target.dataset.node))")
adv=adv.replace("const visible=new Set([...run.visited,...run.frontier]);for(const id of run.visited)", "const visited=run.visited.filter(id=>(C.node(id,run).chapter||1)===(run.chapter||1));const visible=new Set([...visited,...run.frontier]);for(const id of visited)")
adv=adv.replace("const paths=run.visited.flatMap","const knownCamps=new Set(campPreviewIds());for(const id of knownCamps)visible.add(id);\nconst paths=visited.flatMap")
adv=adv.replace('const paths=visited.flatMap', '''const nextPaths=run.mode!=='endless'&&run.phase==='map'?run.frontier.flatMap(id=>
 C.node(id,run).next.filter(next=>!run.visited.includes(next)).map(next=>[id,next])):[];
for(const [,next] of nextPaths)visible.add(next);
const routeLine=(id,next,css)=>{const a=C.node(id,run),b=C.node(next,run);return `<path class="${css}" d="M${a.x} ${a.y} C${a.x+(b.x-a.x)*.38} ${a.y} ${b.x-(b.x-a.x)*.38} ${b.y} ${b.x} ${b.y}"/>`;};
const previewPaths=nextPaths.map(([id,next])=>routeLine(id,next,'route route-preview')).join('');
const paths=visited.flatMap''')
adv=re.sub(r'const paths=visited\.flatMap[^\n]+',"const paths=visited.flatMap(id=>C.node(id,run).next.map(next=>routeLine(id,next,'route'))).join('');",adv,count=1)
adv=adv.replace("run.phase==='map'?'选择一条路线后，本次分支的其他地点将无法返回。'", "run.phase==='map'?(endlessMode?'选择一条路线后，本次分支的其他地点将无法返回。':'虚线显示后续路线。到达地点后揭晓具体内容。')")
adv=adv.replace('const n=C.node(run.phase===\'map\'?(run.frontier.includes(focus)?focus:run.frontier[0]):run.current,run);if(!n)return;', '''const n=C.node(run.phase==='map'?(run.frontier.includes(focus)?focus:run.frontier[0]):run.current,run);if(!n)return;
const preview=run.phase==='map'&&!endlessMode;''',1)
adv=adv.replace('<h2>${n.name}</h2><span class="tag">${TYPE[n.type]}</span><p>${n.story}</p>${[\'battle\',\'elite\',\'boss\'].includes(n.type)?', '''<h2>${esc(preview?campaignWaypointLabel(n):n.name)}</h2>${preview?'':`<span class="tag">${TYPE[n.type]}</span><p>${n.story}</p>`}${!preview&&['battle','elite','boss'].includes(n.type)?''')
adv=adv.replace("${preview?'':`<span", """${preview&&['battle','elite','boss'].includes(n.type)?'<button type="button" data-action="enemyDeck">查看敌方构筑</button>':''}${preview?'':`<span""",1)
adv=adv.replace("class=\"node ${available?", "class=\"node ${knownCamps.has(id)&&!available&&!run.visited.includes(id)?'camp-preview ':''}${available?")
adv=adv.replace('class="node ${knownCamps','class="node ${n.type===\'trail\'?\'trail \':\'\'}${knownCamps')
adv=adv.replace('const terrain=\'<image href="chapter-one-map.png"', 'if(!$("campaignRoutes")){const terrain=\'<image id="campaignTerrain"')
adv=adv.replace("""preserveAspectRatio="none"/>';""","""preserveAspectRatio="none"/>';$('map').innerHTML=terrain+'<g id="campaignRoutes"></g>';}
const terrain=$('campaignTerrain'),chapter=String(run.chapter===2?2:1);
if(terrain.dataset.chapter!==chapter){
 terrain.setAttribute('href',CAMPAIGN_MAPS[chapter]);
 terrain.dataset.chapter=chapter;
}""")
adv=adv.replace("$('map').innerHTML=terrain+paths", "$('campaignRoutes').innerHTML=previewPaths+paths")
adv=adv.replace('<span class="chapter">第一章 · 断网余响</span>', '<span class="chapter">${run.chapter===2?"第二章 · 封印之下":"第一章 · 断网余响"}</span>')
adv=adv.replace("run.visited.length===0?'<p class=\"quote\">","run.chapter!==2&&run.visited.length===0?'<p class=\"quote\">")
adv=adv.replace('return r;}',"if(r.phase==='routeEvent'&&!C.routeEvents.events[C.node(r.current,r)?.routeEvent])throw Error('旅程存档无效');return C.routeEvents.prepare(C.connectCampaignCamps(WorldwalkerChapterTwo.refreshMap(C,C.prepareCampaignRoutes(C.refreshPendingRewards(C.refreshRelicRewards(C.restrictChapterOne(r)))))));}",1)
adv=adv.replace("if(a==='chest'){C.chest(run);packs();}", "if(a==='chest'){C.chest(run);if(run.phase==='relic')relicChoices();else toast(relicText('已收集全部可获得的遗物。','All available relics collected.'));}")
adv=adv.replace('C.edit(run,draft.deck,draft.collection);draft=null;', 'commitCampaignDeck();draft=null;')
adv=adv.replace("if($('battleFrame').srcdoc){render();return;}","if($('battleFrame').srcdoc&&window.CampaignBattle.spec?.id===run.current){render();$('battleFrame').contentWindow.document.getElementById('gameFrame')?.contentWindow?.resumeFromHub?.();return;}")
adv=adv.replace("setTimeout(()=>{$('battleFrame').srcdoc='';if(run.phase==='reward')packs();},50);","setTimeout(()=>{if(window.CampaignBattle.spec?.id!==id||run.phase==='battle')return;$('battleFrame').srcdoc='';if(run.phase==='reward')packs();},50);")
adv=adv.replace("if(run.phase==='battle'){const n=", "if(run.phase==='relic')return;if(run.phase==='battle'){const n=",1)
adv=adv.replace('以结晶换取整组的残响；每组本次只能购买一次。','以结晶购买单卡和遗物，已售商品不会补货。')
adv=adv.replace("n.type==='shop'?'以结晶购买", "n.type==='chest'?'从最多三件尚未持有的遗物中选择一件。':n.type==='shop'?'以结晶购买")
adv=adv.replace("toast(n?`购入整组，${n}张进入收藏。`:'整组记忆已加入卡组。')","toast(n?'已购入单卡，放入本局收藏。':'已购入单卡，加入当前卡组。')")
adv=adv.replace('function card(k){const d=CARD_DATA[k];',"function cardData(k){return {...CARD_DATA[k],...(window.campaignBattleRules?.cards?.[k]||{})};}\nfunction cardStats(k){const d=cardData(k),en=document.documentElement.lang.startsWith('en');return `${d.deploy}s · ${d.kind==='unit'?(en?`ATK ${d.atk} / HP ${d.hp}`:`攻${d.atk} / 血${d.hp}`):(d.duration?(en?'Persistent spell ':'持续魔法 ')+d.duration+'s':(en?'Instant spell':'即时魔法'))}`;}\nfunction card(k){const d=cardData(k);")
adv=adv.replace("${d.deploy}s · ${d.kind==='unit'?`攻${d.atk} / 血${d.hp}`:'魔法'}",'${cardStats(k)}')
adv=adv.replace('${CARD_DATA[k].deploy}s · ${esc(CARD_DATA[k].text)}','<span class="card-stats">${cardStats(k)}</span><br>${esc(CARD_DATA[k].text)}')
adv=adv.replace("'<p>'+esc(CARD_DATA[k].text)","'<p>'+esc(CARD_DATA[k].text)") # enemy preview is enriched below
adv=adv.replace("'</b><p>'+esc(CARD_DATA[k].text)","'</b><p><span class=\"card-stats\">'+cardStats(k)+'</span><br>'+esc(CARD_DATA[k].text)")
maps={str(chapter):'data:image/png;base64,'+__import__('base64').b64encode((ROOT/path).read_bytes()).decode('ascii')
      for chapter,path in [(1,'work/adventure/chapter-one-map.png'),(2,'work/desktop-dev/chapter-two-map.png')]}
adv='const CAMPAIGN_MAPS='+js(maps)+';\n'+adv
campaign=read('work/adventure/index.html').replace('<link rel="stylesheet" href="adventure.css">','<style>'+read('work/adventure/adventure.css')+css+'</style>')
campaign=campaign.replace('<small>WORLDWALKER · CHAPTER I</small><h1>断网余响</h1>','<small id="campaignChapterNumber">WORLDWALKER · CHAPTER I</small><h1 id="campaignChapterTitle">断网余响</h1>')
campaign=campaign.replace('</head>','<style>#campaignTerrain[data-chapter="2"]{filter:grayscale(1) sepia(.8) saturate(1.35) brightness(1.13)}.chapter-actions{display:grid;gap:9px;margin-top:16px}.chapter-actions button{text-align:left;white-space:normal}</style></head>')
campaign=campaign.replace('</head>','<style>.endless-mode #expedition{display:block}.endless-mode #expedition[hidden]{display:none}.endless-mode #story{max-width:680px;margin:32px auto}.endless-mode #story button{margin:6px 6px 0 0}</style></head>')
campaign=campaign.replace('</head>','<style>#map.extended-map{width:max(300%,3000px);flex:none;aspect-ratio:1550/650}.map-scroll:has(#map.extended-map){display:block;height:clamp(340px,65vh,760px);overflow:auto;overscroll-behavior:contain}</style></head>')
campaign=campaign.replace('</head>','<style>.node.camp-preview{opacity:1;cursor:default}.node.camp-preview circle{fill:#f5e8bc;stroke:#39645a;stroke-width:3;stroke-dasharray:3 3}.pack-preparation button,.camp-hints button{width:auto;padding:4px 9px}.camp-hints ul{padding-left:18px}.camp-hints li{margin:6px 0}.editor-actions{flex-wrap:wrap}</style></head>')
campaign=campaign.replace('</head>','<style>.merchant-cards{grid-template-columns:repeat(auto-fit,minmax(min(100%,185px),1fr))}</style></head>')
campaign=campaign.replace('</head>','<style>.node.trail circle{stroke-dasharray:3 4}.node.trail .symbol{font-size:30px}</style></head>')
campaign=campaign.replace('</head>','<style>.route.route-preview{fill:none;stroke:#514936;stroke-width:2.4;stroke-dasharray:3 6;opacity:.58;pointer-events:none}</style></head>')
campaign=campaign.replace('</head>','<style>'+read('work/desktop-dev/campaign-map-view.css')+'</style></head>')
def campaign_script(f):
 source=payload if f=='payload.js' else adv if f=='adventure.js' else read('work/adventure/'+f)
 if f=='config.js':
  source=source.replace("['chestGold','宝箱结晶',25,0,9999],",'')
 if f=='campaign.js':
  source=source.replace('function generateMap(seed,layers=10,finalPrep=false)','function generateMap(seed,layers=30,finalPrep=false)')
  source=source.replace('?1:pick([2,3]),row=[]','?1:3,row=[]')
  source=source.replace("campLayers.includes(depth)?'camp':",'').replace("'elite','rest','chest','shop','camp'","'elite','rest','chest','shop'")
  source=source.replace('complete(r);','api.complete(r);')
  source=source.replace("r.packs=rewards(r);","r.packs=api.fixedRewards(r,random);")
  source=source.replace("const api={battleSpec,","const api={random,refreshPendingRewards:r=>refreshLegacyPackReward(api,r,random),battleSpec,")
  source=source.replace("if((r.chapter??1)!==1)return r;","if(r.mode==='endless'||(r.chapter??1)!==1)return r;")
  source=source.replace("if(r.phase!=='reward'||!r.packs?.[index])","const skip=r.mode==='endless'&&index===null;if(r.phase!=='reward'||(!skip&&!r.packs?.[index]))").replace("add(r,r.packs[index].cards)","add(r,skip?[]:r.packs[index].cards)")
  source+='\nCampaign.POOLS.neutral.push(...'+js([*inscriptions,'auroraimpact'])+');\n'+relic+relic_data_registration+relic_expansion+'\nWorldwalkerRelics.installCampaign(Campaign,{chestRelicsOnly:true});\n'+chapter_two+'\nWorldwalkerChapterTwo.configureEncounters('+js(chapter_two_decks)+');\nWorldwalkerChapterTwo.install(Campaign);\nconst selectedBattleSpec=Campaign.battleSpec;Campaign.battleSpec=(run,rules)=>({...selectedBattleSpec(run,rules),deckMax:Campaign.settings(run).deckMax});'
  source+='\n'+read('work/desktop-dev/endless.js')+"\nconst endlessMode=window.frameElement?.dataset.mode==='endless';\nif(endlessMode)WorldwalkerEndless.install(Campaign);"
  source+='\n'+read('work/desktop-dev/fixed-pack-rewards.js')+'\ninstallFixedPackRewards(Campaign,'+js(fixed_packs)+');'
  source+='\n'+read('work/desktop-dev/campaign-preparation.js')+'\ninstallCampaignPreparation(Campaign);'
  source+='\n'+read('work/desktop-dev/campaign-route-events.js')+'\ninstallCampaignRouteEvents(Campaign);'
 if f=='adventure.js':
  source='\n'+read('work/desktop-dev/campaign-shop.js')+'\ninstallCampaignShop(Campaign,CARD_DATA,Campaign.random);\nWorldwalkerRelicExpansion.installCampaign(Campaign);\n'+source
  source+='\n'+read('work/desktop-dev/campaign-map-view.js')
  source+='\n'+read('work/desktop-dev/long-campaign-map.js')
  source+='\n'+read('work/desktop-dev/campaign-shop-ui.js')
  source+='\n'+read('work/desktop-dev/campaign-ui.js')
  source+='\nif(!endlessMode){\n'+'\n'.join(read('work/desktop-dev/'+name) for name in ('achievements.js','achievement-ui.js','story-echoes.js','story-echoes-ui.js','chapter-two-ui.js'))+'\n}'
  source+='\nif(endlessMode){\n'+read('work/desktop-dev/endless-ui.js')+'\n}'
  source+='\n'+read('work/desktop-dev/campaign-preparation-ui.js')
  source+='\n'+read('work/desktop-dev/relic-expansion-campaign-ui.js')
  source+='\nif(!endlessMode){\n'+read('work/desktop-dev/campaign-route-events-ui.js')+'\n}'
  source+='\nif(!endlessMode)initCampaignOverview();'
  source+='\n'+read('work/desktop-dev/battle-record-campaign.js')
 return source.replace('</script','<\\/script')
with (BASE/'campaign.html').open('w',encoding='utf8') as file:
 parts=re.split(r'<script src="([\w.-]+)"></script>',campaign)
 for index,part in enumerate(parts):
  if index%2:
   file.write('<script>')
   file.write(campaign_script(part))
   file.write('</script>')
  else:
   file.write(part)
del payload,adv,maps
# Reuse the developer hub (matchup selector, dual AI, card and campaign debug panels).
hub=read('work/adventure/build-hub.cjs').replace("'work/time-pact-bilingual/'+lang+'.html'","'work/desktop-dev/pages/'+lang+'.html'").replace("'outputs/行走异度-PvE冒险-断网余响.html'","'work/desktop-dev/campaign.html'")
hub="const addOpeningReplay=require('./opening-replay-build.cjs');\n"+hub.replace('pages[lang]=html;',
 'pages[lang]=addOpeningReplay(html,lang).replace("</head>",'+js(compact_pause_style+' </head>')+').replace("parent.WorldwalkerLocale.ready(window);",'+js(compact_pause+'parent.WorldwalkerLocale.ready(window);')+');')
hub=hub.replace("cp.onclick=e=>{if(e.target.dataset.saveCampaign)","cp.onclick=e=>{if(e.target.hasAttribute('data-apply-relics'))parent.parent.applyRelicSettings(cp);if(e.target.dataset.saveCampaign)")
hub=hub.replace('<button id="openMatch">`);','<button id="enterEndless">${lang===\'zh\'?\'无尽模式\':\'Endless Mode\'}</button><button id="openMatch">`);')
hub=hub.replace('parent.parent.openCampaign(game.c);};','parent.parent.openCampaign(game.c);};document.getElementById(\'enterEndless\').onclick=()=>{game.running=false;render();parent.parent.openCampaign(game.c,\'endless\');};')
hub=hub.replace("const campaign=fs.readFileSync('work/desktop-dev/campaign.html','utf8');","const campaignPath='work/desktop-dev/campaign.html';")
hub=hub.replace("const html='<!doctype", "const htmlStart='<!doctype")
hub=hub[:hub.index("+JSON.stringify(main).replaceAll")]
hub=hub.rstrip('+')+";\n"+read('work/desktop-dev/write-hub.cjs')
(BASE/'build-hub.cjs').write_text(hub,encoding='utf8')
out=ROOT/(sys.argv[sys.argv.index('--output')+1] if '--output' in sys.argv else 'outputs/行走异度-电脑开发版.html')
subprocess.run([node,str(BASE/'build-hub.cjs'),str(out)],cwd=ROOT,check=True)
if '--desktop-only' in sys.argv:
 print('Desktop developer build:',out.stat().st_size)
 sys.exit(0)
backup=ROOT/'outputs/开发版更新前-20261029.zip'
aliases=['行走异度-对战与战役.html','行走异度-简化回合版-中英双语.html']
if not backup.exists():
 with zipfile.ZipFile(backup,'w',zipfile.ZIP_DEFLATED) as z:
  for name in aliases:z.write(ROOT/'outputs'/name,name)
for name in aliases:shutil.copyfile(out,ROOT/'outputs'/name)
with zipfile.ZipFile(ROOT/'outputs/行走异度-电脑开发版-20261029.zip','w',zipfile.ZIP_DEFLATED) as z:
 z.write(out,out.name)
 notes=ROOT/'outputs/电脑开发版-更新与遗物说明.md'
 if notes.exists():z.write(notes,notes.name)
print('Desktop developer build:',out.stat().st_size)
