'use strict';
// Godot owns all rendering and input. This adapter keeps the proven card rules intact.
const {Game,TacticalPlan,CARDS,SCHEMA,DEFAULT,config}=require('./engine');
const C=require('./campaign'),CFG=require('./config'),fs=require('node:fs');
class Session{
 constructor(save=''){this.save=save;this.rules={fixedOpening:false,deckTypes:['weave','time']};this.campaignConfig=CFG.defaults();this.run=null;this.game=null;this.plan=null;this.mode='menu';this.notice='';this.inspect=null;this.catalog=CARDS;try{const v=JSON.parse(fs.readFileSync(save,'utf8'));this.run=v.run;this.rules={...this.rules,...v.rules};this.campaignConfig=CFG.normalize(v.campaignConfig);}catch{}}
 persist(){if(this.save)fs.writeFileSync(this.save,JSON.stringify({run:this.run,rules:this.rules,campaignConfig:this.campaignConfig}));}
 prepare(g){this.game=g;this.plan=null;g.autoRoundPause=true;g.interactiveOrdering=true;g.interactiveTriggers=true;g.running=true;this.inspect=null;this.catalog=g.c.cards;this.mode='battle';if(!g.c.aiVsAi){g.openingPlanShown=true;this.plan=new TacticalPlan(g,0);this.game=this.plan.preview;}this.notice='首回合不能攻击。拖动手牌到空格；空格键执行计划或暂停。';}
 sync(){const g=this.game;if(!g)return;if(g.roundPausePending&&!this.plan&&!g.triggerRequest&&!g.orderRequest&&!g.ended&&!g.c.aiVsAi){g.roundPausePending=null;this.plan=new TacticalPlan(g,0);this.game=this.plan.preview;this.notice='新回合 · 自动战术暂停';}}
 issue(method,args){if(this.game.c.aiVsAi)throw Error('双 AI 观战中不能手动操作');const ok=this.plan?this.plan.add(method,args):this.game[method](...args);if(this.plan)this.game=this.plan.preview;if(!ok&&method!=='skip')throw Error('当前条件不满足，操作未执行');this.notice=this.plan?'已加入预操作，恢复时执行':'已执行';}
 action(m){this.notice='';const g=this.game;switch(m.op){
 case 'hello':return this.snapshot(true);
 case 'poll':if(this.mode==='battle'&&g&&!this.plan)g.tick(Math.min(.2,Math.max(0,m.dt||0)));break;
 case 'inspect':this.inspect=m.id;break;
 case 'duel':this.rules={...this.rules,...m.rules,deckTypes:m.decks||this.rules.deckTypes};this.prepare(new Game({...this.rules,bot:true,aiVsAi:!!m.ai}));this.persist();break;
 case 'settings':{const next={...this.rules,...m.rules};config(next);const campaign=CFG.normalize(m.campaign);this.rules=next;this.campaignConfig=campaign;}this.persist();this.notice='规则已保存，下次新对局 / 新战役生效';break;
 case 'pause':if(g.ended||g.orderRequest||g.triggerRequest)throw Error('请先处理当前效果选择');if(this.plan){const r=this.plan.commit();if(!r.ok)throw Error(r.error);this.game=r.game;this.plan=null;}else if(g.c.aiVsAi)g.running=!g.running;else{this.plan=new TacticalPlan(g,0);this.game=this.plan.preview;}break;
 case 'undo':if(this.plan)this.game=this.plan.undo();break;
 case 'clear':if(this.plan)this.game=this.plan.clear();break;
 case 'issue':this.issue(m.method,m.args);break;
 case 'triggers':if(!g.confirmTriggers(g.triggerRequest.owner,m.selections))throw Error('效果组合不合法，请检查次数限制或目标');break;
 case 'order':if(!g.confirmEffectOrder(g.orderRequest.owner,m.ids))throw Error('顺序已失效');break;
 case 'end':if(this.plan)throw Error('先执行或清空预操作');if(!g.requestEndTurn(0))throw Error('仅己方回合且没有待结算攻击 / 效果时可以结束');break;
 case 'save_deck':{const saved={...(this.rules.savedDecks||{}),[m.id]:{name:m.name,counts:m.counts}};config({...this.rules,savedDecks:saved});this.rules.savedDecks=saved;this.persist();this.notice='卡组已保存，可在主菜单选择';break;}
 case 'menu':this.mode='menu';if(g)g.running=false;break;
 case 'resume_battle':if(!g)throw Error('没有待恢复对局');this.mode='battle';if(!this.plan&&!g.orderRequest&&!g.triggerRequest)g.running=true;break;
 case 'campaign':this.run=C.create(m.seed||Date.now(),this.campaignConfig);this.mode='campaign';this.game=null;this.plan=null;this.persist();break;
 case 'resume_campaign':if(!this.run)throw Error('没有战役存档');if(this.run.phase==='battle'){if(g?.campaignId===this.run.current){this.mode='battle';if(!this.plan&&!g.triggerRequest&&!g.orderRequest)g.running=true;}else this.prepare(C.enemies.setup(Game,C.battleSpec(this.run,this.rules)));}else this.mode='campaign';break;
 case 'enter':C.enter(this.run,m.id);if(this.run.phase==='battle')this.prepare(C.enemies.setup(Game,C.battleSpec(this.run,this.rules)));this.persist();break;
 case 'settle':if(!g?.ended||!g.campaignId)throw Error('战斗尚未结束');C.result(this.run,g.p[0].hp>0&&(g.p[1].hp<=0||g.p[0].hp>g.p[1].hp),g.p[0].hp);this.mode='campaign';this.game=null;this.plan=null;this.persist();break;
 case 'claim':C.claim(this.run,m.index);this.persist();break;
 case 'rest':C.rest(this.run);this.persist();break;
 case 'chest':C.chest(this.run);this.persist();break;
 case 'buy':C.buy(this.run,m.index);this.persist();break;
 case 'leave':if(!['shop','camp'].includes(this.run.phase))throw Error('不能离开当前地点');C.complete(this.run);this.persist();break;
 case 'edit':C.edit(this.run,m.deck,m.collection);this.persist();break;
 default:throw Error('未知命令');}
 this.sync();return this.snapshot(m.op==='settings');}
 card(u){if(!u)return null;return{...u,definition:this.catalog[u.key]};}
 options(u){const g=this.game,o=0,items=[];if(!u||g.c.aiVsAi||g.ended||u.owner!==o)return items;
 const add=(label,method,args,extra={})=>items.push({label,method,args,...extra});
 if(g.p[o].hand.some(x=>x.id===u.id)){
  if(g.active===o){const ts=u.key==='recall'?g.recallOptions(o):g.targets(o,u.key);if(u.key!=='recall'&&!g.c.cards[u.key].target)add('部署 → 点击或拖到空位','play',[o,u.id,null,null],{slot:true});else for(const t of ts)add('部署 → '+(t.label||g.c.cards[t.key]?.short||'目标 #'+t.id),'play',[o,u.id,t,null],{slot:true});}
  if(['ember','echo'].includes(u.key)&&g.active===o&&g.canUse(u,2,'name'))add('② 发动手牌效果','handAbility',[o,u.id]);
  if(u.key==='bulwark'&&g.active!==o&&g.canUse(u,1,'name'))add('① 弃置：本回合禁止攻击宣言','handAbility',[o,u.id]);
 }
 if(g.sourceOnField(u.id)){
  if(g.active===o&&u.state==='ready'&&u.kind==='unit'&&u.charges>0&&!g.events.some(e=>e.source.id===u.id))for(const t of g.attackTargets(o))add('攻击 '+(t.id==='hero'?'敌方角色':g.c.cards[g.get(t)?.key]?.short||'#'+t.id),'attack',[o,u.id,t],{target:t});
  for(const n of [1,2,3])if(g.canAbility(u,n)){const ts=g.abilityTargets(u,n);if(!ts.length)add('发动效果 '+n,'useAbility',[o,u.id,n,null]);else for(const t of ts)add('效果 '+n+' → '+(t.label||g.c.cards[t.key]?.short||'#'+t.id),'useAbility',[o,u.id,n,t.id]);}
 }
 if(u.key==='reignite'&&g.p[o].grave.some(x=>x.id===u.id)){const ts=g.reigniteOptions(o,u.id);if(ts.length>=5)add('② 选择五张牌洗回卡组','graveAbility',[o,u.id,2,[]],{multi:ts.map(t=>({id:t.id,label:g.c.cards[t.key].short}))});}
 return items;}
 snapshot(full=false){const out={mode:this.mode,notice:this.notice,hasRun:!!this.run,hasBattle:!!this.game,rules:this.rules,campaignConfig:this.campaignConfig};if(full){out.cards=CARDS;out.effectNames=require('./labels.cjs');out.schema=SCHEMA;out.campaignFields=CFG.fields;out.defaults=DEFAULT;}
 if(this.mode==='battle'&&this.game){const g=this.game;const selected=g.locate(this.inspect)?.u||g.sourceOnField(this.inspect)||g.exiled.find(u=>u.id===this.inspect);out.battle={now:g.now,turn:g.turn,active:g.active,left:Math.max(0,g.turnEndsAt-g.now),totalLeft:Math.max(0,g.c.matchSeconds-g.now),running:g.running,ended:g.ended,result:g.result,ai:g.c.aiVsAi,campaign:!!g.campaignId,planning:!!this.plan,plan:this.plan?.actions.map(a=>a.label)||[],players:g.p.map((p,o)=>({hp:p.hp,maxHp:p.maxHp,deck:p.deck.length,hand:o===0?p.hand.map(u=>this.card(u)):p.hand.length,grave:p.grave.map(u=>this.card(u)),board:p.board.map(u=>this.card(u)),exiled:g.exiled.filter(u=>u.owner===o).map(u=>this.card(u))})),selected:this.card(selected),options:this.options(selected),history:g.history.slice(-8),events:g.events,effects:g.effects,feedback:g.feedbackEvents||[],hits:g.combatHits,trigger:g.triggerRequest?{...g.triggerRequest,choices:g.triggerRequest.ids.map(id=>{const c=g.choices.find(x=>x.id===id);return{...c,options:g.choiceOptions(c)};})}:null,order:g.orderRequest?{...g.orderRequest,effects:g.orderRequest.ids.map(id=>g.effects.find(x=>x.id===id))}:null,choices:g.choices.filter(c=>c.owner===0).map(c=>({...c,options:g.choiceOptions(c)}))};}
 if(this.mode==='campaign'&&this.run){out.run=JSON.parse(JSON.stringify(this.run));if(this.run.phase==='shop')out.run.shop=C.stock(this.run);out.run.currentNode=C.node(this.run.current,this.run)||null;out.run.visibleNodes=this.run.nodes.filter(n=>this.run.visited.includes(n.id)||this.run.frontier.includes(n.id)).map(n=>({...n,enemy:['battle','elite','boss'].includes(n.type)?C.enemies.get(n):null}));}
 return out;}
}
module.exports={Session};
if(require.main===module){
 const s=new Session(process.argv[2]||'');
 const rl=require('node:readline').createInterface({input:process.stdin,crlfDelay:Infinity});
 rl.on('line',line=>{try{const m=JSON.parse(line);if(m.op==='quit'){process.exit(0);return;}process.stdout.write(JSON.stringify(s.action(m))+'\n');}catch(e){process.stdout.write(JSON.stringify({...s.snapshot(),error:e.message})+'\n');}});
 rl.on('close',()=>process.exit(0));
}
