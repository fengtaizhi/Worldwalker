function installArmsAndWarband(Game, cards, english, deckCounts) {
 const p=Game.prototype;
 const tr=(zh,en)=>english?en:zh;
 const blade='temperedsteelblade', shield='temperedsteelshield';
 const siphon='siphonblade', banner='challengebanner', insignia='tacticalinsignia', champion='armschampion';
 const vanguard='bloodkindlevanguard', guard='brokencragguard';
 const equipment=new Set([blade,shield,siphon,banner,insignia]);
 const burn={[vanguard]:[6,3],[guard]:[3,2]};
 const ready=u=>u?.kind==='unit'&&u.state==='ready'&&u.hp>0;
 p.isDeployedMonster=ready;
 const wrap=(method,run)=>{
  const previous=p[method];
  p[method]=function(...args){return run.call(this,previous,args);};
 };
 const equipText=(zh,en)=>tr(
  '持续魔法，持续时间无限。①倒计时结束时可发动，选择1只攻击力至少为5的已登场怪物。'+zh+'未成功绑定则将此牌送墓。②所选怪物离场或开始重新部署时，将此牌送墓。',
  'Persistent spell with no time limit. ① When deployment ends, you may choose a deployed monster with at least 5 ATK. '+en+' If no monster is bound, send this spell to the graveyard. ② When the bound monster leaves the field or begins redeploying, send this spell to the graveyard.'
 );
 const burnText=(cost,attack)=>tr(
  '此牌的①②效果每回合各只能使用一次。①此牌已登场时，可支付己方角色'+cost+'点生命发动。此牌的攻击力增加'+attack+'点。',
  'Each effect is once per turn for this card. ① While deployed, you may pay '+cost+' hero HP to give this card +'+attack+' ATK.'
 );
 const add=(key,zh,en,spec)=>{
  const name=tr(zh,en);
  cards[key]={name,short:name,...spec};
  deckCounts[key]=0;
 };
 add(blade,'百炼钢剑','Tempered Steel Sword',{kind:'spell',faction:'arms',deploy:5,spellType:'persistent',indefinite:true,
  text:equipText('只要此牌留场，该怪物主动攻击造成伤害时，额外造成2点伤害。','While this spell remains on the field, the monster deals 2 extra damage when its own attack deals damage.')});
 add(shield,'百炼钢盾','Tempered Steel Shield',{kind:'spell',faction:'arms',deploy:5,spellType:'persistent',indefinite:true,
  text:equipText('只要此牌留场，该怪物作为攻击目标受到的攻击伤害减少1点，最低为0。','While this spell remains on the field, the monster takes 1 less damage when attacked, to a minimum of 0.')});
 add(siphon,'汲生刃','Lifedrinker Blade',{kind:'spell',faction:'arms',deploy:5,spellType:'persistent',indefinite:true,
  text:tr('持续魔法，持续时间无限。①倒计时结束时可发动，绑定1只已登场怪物。该怪物主动攻击结算后，己方角色回复等同于主目标实际损失生命的数值。未成功绑定则送墓。②所选怪物离场、开始重新部署，或己方角色生命超过15点时，将此牌送墓。',
   'Persistent spell with no time limit. ① When deployment ends, you may bind any deployed monster. After it attacks, heal your hero equal to the HP actually lost by the primary target. If no monster is bound, send this spell to the graveyard. ② Send this spell to the graveyard if the bound monster leaves, starts redeploying or your hero has more than 15 HP.')});
 add(banner,'决斗战旗','Duel Banner',{kind:'spell',faction:'arms',deploy:5,spellType:'persistent',indefinite:true,
  text:equipText('此牌留场期间，敌方宣告攻击时，只能选择受此效果约束的怪物。','While this spell remains on the field, enemies can only declare attacks against monsters protected by effects of this kind.')});
 add(insignia,'战策军徽','Tactical Insignia',{kind:'spell',faction:'arms',deploy:5,spellType:'persistent',indefinite:true,
  text:equipText('此牌留场期间，该怪物每次主动攻击结算后，己方抽2张牌。','While this spell remains on the field, draw 2 cards after each attack made by the bound monster resolves.')});
 add(champion,'武装冠军','Arms Champion',{kind:'unit',faction:'arms',deploy:20,atk:5,hp:6,
  text:tr('①有「武装」持续魔法成功绑定此牌时，可从己方卡组选择1张「武装」持续魔法，在己方空余场格开始部署。②此牌将因致命伤害离场时，可将己方场上1张已完成部署的「武装」持续魔法送入墓地作为代价，使此牌留场并将生命恢复至1点。',
   '① When an Arms persistent spell binds this card, you may deploy an Arms persistent spell from your deck into an empty friendly slot. ② If lethal damage would make this card leave the field, you may send a deployed Arms persistent spell from your field to the graveyard to keep this card on the field with 1 HP.')});
 add(vanguard,'燃脉先锋','Bloodkindle Vanguard',{kind:'unit',faction:'warband',deploy:5,atk:2,hp:3,
  text:burnText(...burn[vanguard])+tr('②此牌实际受到伤害后，若仍在场，可支付己方角色1点生命发动。此牌的攻击力增加2点。',' ② After this card takes damage and survives, you may pay 1 hero HP to give it +2 ATK.')});
 add(guard,'断岩护卫','Broken Crag Guard',{kind:'unit',faction:'warband',deploy:7,atk:3,hp:5,
  text:burnText(...burn[guard])+tr('②己方「武装」持续魔法成功绑定此牌时，此牌获得2点护盾，持续至本回合结束。',' ② When a friendly Arms persistent spell binds this card, it gains 2 shield for the current turn.')});

 const attached=(game,u)=>game.field().filter(spell=>equipment.has(spell.key)&&spell.state==='ready'&&spell.boundId===u?.id);
 const onBoard=(game,u)=>u&&game.get({owner:u.owner,id:u.id})===u;
 const canBind=(key,u)=>ready(u)&&(key===siphon||u.atk>=5);
 const rescueCosts=(game,owner)=>game.p[owner].board.filter(u=>u?.state==='ready'&&equipment.has(u.key));
 const choiceCodes=new Set([vanguard+'2',champion+'1',champion+'2',...[...equipment].map(key=>key+'1')]);
 const options=(game,units)=>units.map(t=>({value:t.id,targetId:t.id,label:game.c.cards[t.key].short+' #'+t.id}));
 const hasChoice=(game,u,code)=>game.choices.some(c=>c.sourceId===u.id&&c.code===code);
 function sinkSiphons(game){
  for(const spell of game.field().filter(u=>u.key===siphon&&u.state==='ready')){
   const monster=game.sourceOnField(spell.boundId);
   if(!monster||game.p[spell.owner].hp>15)game.sendGrave(spell);
  }
 }
 const canPay=(game,o,cost)=>game.p[o].hp>cost;
 function pay(game,u,n,cost){
  game.spend(u,n);
  game.p[u.owner].hp-=cost;
  game.feedback('damage',{power:cost,target:{owner:u.owner,id:'hero'},battle:false});
 }
 function sendAttachments(game,u){
  for(const spell of attached(game,u))game.sendGrave(spell);
 }

 wrap('detach',function(base,[u]){
  const wasOnBoard=onBoard(this,u);
  const result=base.call(this,u);
  if(wasOnBoard&&u.kind==='unit')sendAttachments(this,u);
  if(wasOnBoard&&u.key===champion)delete u.championRescue;
  if(wasOnBoard&&equipment.has(u.key))delete u.boundId;
  return result;
 });
 wrap('redeploy',function(base,[u,seconds]){
  const result=base.call(this,u,seconds);
  if(result)sendAttachments(this,u);
  return result;
 });

 wrap('resolve',function(base,[u]){
  if(!equipment.has(u.key))return base.call(this,u);
  u.state='resolving';
  const choice=this.offer(u,u.key+'1');
  if(!this.choiceOptions(choice).length)this.sendGrave(u);
 });
 wrap('choiceOptions',function(base,[choice]){
  if(!choiceCodes.has(choice.code))return base.call(this,choice);
  const u=this.sourceOnField(choice.sourceId);
  if(!onBoard(this,u)||choice.turn!==this.turn||choice.until<this.now)return [];
  if(choice.code===champion+'1')return ready(u)&&(this.selectedFirstSlot?.(u.owner)??this.p[u.owner].board.indexOf(null))>=0?
   options(this,this.p[u.owner].deck.filter(t=>equipment.has(t.key))):[];
  if(choice.code===champion+'2')return u.championRescue?options(this,rescueCosts(this,u.owner)):[];
  if(choice.code===vanguard+'2')return ready(u)&&this.canUse(u,2)&&canPay(this,u.owner,1)?
   [{value:1,label:tr('支付1点生命，攻击力+2','Pay 1 hero HP for +2 ATK')}]:[];
  if(u.state!=='resolving')return [];
  return options(this,this.field().filter(t=>canBind(u.key,t)));
 });
 wrap('choose',function(base,[owner,id,value]){
  const choice=this.choices.find(c=>c.id===id&&c.owner===owner);
  if(!choice||!choiceCodes.has(choice.code))return base.call(this,owner,id,value);
  if(!this.running||this.ended||!this.choiceOptions(choice).some(t=>t.value===value))return false;
  const u=this.sourceOnField(choice.sourceId);
  this.choices=this.choices.filter(c=>c!==choice);
  if(choice.code===champion+'2'){
   const cost=this.get({owner,id:value});
   this.sendGrave(cost);
   u.hp=1;
   delete u.championRescue;
   delete u.battleDeath;
   delete u.battleKiller;
   delete u.rescueOffered;
   this.feedback('activate',{owner});
   this.feedback('heal',{power:1});
   this.log(tr('武装冠军将武装送墓，以1点生命留场。','Arms Champion sends an Arms spell to the graveyard and survives with 1 HP.'));
   return true;
  }
  if(choice.code===vanguard+'2')pay(this,u,2,1);
  this.activate(u,choice.code,{targetId:value});
  this.drain();
  return true;
 });
 wrap('skip',function(base,[owner,id]){
  const choice=this.choices.find(c=>c.id===id&&c.owner===owner);
  const result=base.call(this,owner,id);
  if(choice&&equipment.has(choice.key)){
   const spell=this.sourceOnField(choice.sourceId);
   if(spell?.state==='resolving')this.sendGrave(spell);
  }
  return result;
 });
 wrap('clean',function(base,args){
  sinkSiphons(this);
  const held=[];
  for(const u of this.field().filter(t=>t.key===champion&&t.state==='ready'&&t.hp<=0)){
   if(!u.championRescue&&rescueCosts(this,u.owner).length){
    u.championRescue=true;
    this.offer(u,champion+'2');
   }
   if(this.choices.some(c=>c.sourceId===u.id&&c.code===champion+'2'&&this.choiceOptions(c).length)){
    held.push([u,u.hp]);
    u.hp=1;
   }
  }
  const result=base.apply(this,args);
  for(const [u,hp] of held)u.hp=hp;
  for(const spell of this.field().filter(u=>equipment.has(u.key)&&u.state==='resolving'))
   if(!this.choices.some(c=>c.sourceId===spell.id)&&!this.effects.some(e=>e.sourceId===spell.id))this.sendGrave(spell);
  return result;
 });
 wrap('canAbility',function(base,[u,n]){
  if(!burn[u?.key])return base.call(this,u,n);
  return n===1&&ready(u)&&onBoard(this,u)&&u.owner===this.active&&this.canUse(u,1)&&canPay(this,u.owner,burn[u.key][0]);
 });
 wrap('useAbility',function(base,[owner,id,n,target]){
  const u=this.get({owner,id});
  if(!burn[u?.key])return base.call(this,owner,id,n,target);
  if(!this.running||this.ended||!this.canAbility(u,n))return false;
  pay(this,u,n,burn[u.key][0]);
  this.activate(u,u.key+'1');
  this.drain();
  return true;
 });
 wrap('damage',function(base,[u,n]){
  const oldHp=u?.hp;
  const result=base.call(this,u,n);
  if(u?.key===vanguard&&oldHp>u.hp&&ready(u)&&onBoard(this,u)&&this.canUse(u,2)&&canPay(this,u.owner,1)&&
    !this.choices.some(c=>c.sourceId===u.id&&c.code===vanguard+'2')){
   this.offer(u,vanguard+'2');
  }
  return result;
 });
 wrap('resolveEffect',function(base,[effect]){
  const u=this.sourceOnField(effect.sourceId);
  if(equipment.has(effect.key)){
   if(!onBoard(this,u)||u.state!=='resolving')return;
   const target=this.sourceOnField(effect.data.targetId);
   if(!canBind(effect.key,target)||!onBoard(this,target)){this.sendGrave(u);return;}
   u.state='ready';
   u.boundId=target.id;
   this.feedback('arrive',{owner:u.owner,cardId:u.id});
   if(target.owner===u.owner&&target.key===guard&&this.canUse(target,2)){
    this.spend(target,2);
    this.activate(target,guard+'2');
   }
   if(target.key===champion){
    const c=this.offer(target,champion+'1');
    if(!this.choiceOptions(c).length)this.skip(target.owner,c.id);
   }
   return;
  }
  if(effect.code===champion+'1'){
   const player=this.p[effect.owner];
   const spell=player.deck.find(t=>t.id===effect.data.targetId&&equipment.has(t.key));
   const slot=this.selectedFirstSlot?.(effect.owner)??player.board.indexOf(null);
   if(!ready(u)||!spell||slot<0)return;
   this.detach(spell);
   Object.assign(spell,{state:'deploying',readyAt:this.now+this.c.cards[spell.key].deploy*this.c.deployScale});
   player.board[slot]=spell;
   this.metrics.played[spell.owner]++;
   this.log(tr('武装冠军从卡组部署「','Arms Champion deploys 「')+this.c.cards[spell.key].short+'」');
   this.feedback('place',{owner:spell.owner,cardId:spell.id});
   return;
  }
  if(!burn[effect.key])return base.call(this,effect);
  if(!ready(u)||!onBoard(this,u))return;
  if(effect.code===guard+'2'){
   u.shield=(u.shield||0)+2;
   u.shieldTurn=this.turn;
  }else u.atk+=effect.code===vanguard+'2'?2:burn[u.key][1];
 });

 p.attackDamage=function(attacker,target){
  const sword=attached(this,attacker).filter(spell=>spell.key===blade).length;
  const shields=attached(this,target).filter(spell=>spell.key===shield).length;
  const damage=Math.max(0,attacker.atk-shields);
  const temporaryShield=target.shieldTurn===this.turn?(target.shield||0):0;
  return damage+(damage>temporaryShield?2*sword:0);
 };
 wrap('attackTargets',function(base,[owner]){
  const targets=base.call(this,owner);
  const challenged=targets.filter(ref=>ref.id!=='hero'&&attached(this,this.get(ref)).some(spell=>spell.key===banner));
  return challenged.length?challenged:targets;
 });
 p.afterPrimaryAttack=function(attacker,target,startHp){
  const gear=attached(this,attacker);
  for(const spell of gear)if(spell.key===insignia){
   this.draw(spell.owner);
   this.draw(spell.owner);
  }
  const lost=Math.max(0,startHp-Math.max(0,target.hp));
  if(!lost)return;
  for(const spell of gear.filter(u=>u.key===siphon)){
   const hero=this.p[spell.owner];
   if(!onBoard(this,spell)||hero.hp>15)continue;
   const heal=Math.min(lost,hero.maxHp-hero.hp);
   if(heal<=0)continue;
   hero.hp+=heal;
   this.feedback('heal',{power:heal});
   sinkSiphons(this);
  }
 };
 wrap('aiPlan',function(base,[owner,key]){
  if(!equipment.has(key))return base.call(this,owner,key);
  const {p:player,budget}=this.aiView(owner);
  if(key===siphon&&player.hp>15)return {score:-100};
  if(key===insignia&&(!player.deck.length||player.hand.length>=this.c.handLimit))return {score:-100};
  const deploy=this.c.cards[key].deploy*this.c.deployScale;
  const suitable=player.board.filter(u=>canBind(key,u)||(ready(u)&&this.canAbility(u,1)&&
    u.atk+(burn[u.key]?.[1]||0)>=5)||(u?.kind==='unit'&&u.state==='deploying'&&
    this.remaining(u)<=deploy&&(key===siphon||u.atk>=5)));
  if(!suitable.length||budget<=deploy+this.c.responseWindow)return {score:-100};
  const reserve=player.board.filter(u=>!u).length===1&&player.hand.some(u=>u.kind==='unit')&&
   player.board.filter(u=>u?.kind==='unit').length<2;
  return {score:reserve?2:suitable.some(u=>u.key===champion)?12:key===siphon||key===insignia?11:8};
 });
 wrap('bot',function(base,[owner]){
  if(!this.running||this.ended)return;
  for(const choice of [...this.choices])if(choice.owner===owner&&choiceCodes.has(choice.code)){
   const opts=this.choiceOptions(choice);
   const bestTarget=opt=>{
    const u=this.get({owner,id:opt.value});
    if(!u)return -Infinity;
    const extra=u.key===champion&&this.p[owner].board.includes(null)&&this.p[owner].deck.some(t=>equipment.has(t.key))?7:0;
    return extra+(choice.key===banner||choice.key===shield?u.hp*2+u.atk:u.atk*2+u.hp);
   };
   const player=this.p[owner];
   const priority={[blade]:6,[shield]:5,[banner]:4,[siphon]:player.hp<=15?7:-2,
    [insignia]:player.deck.length>2&&player.hand.length<=this.c.handLimit-2?8:3};
   const pick=equipment.has(choice.key)?this.aiPick(opts,bestTarget)?.x:
    choice.code===champion+'1'?this.aiPick(opts,o=>priority[this.locate(o.value).u.key])?.x:
    choice.code===champion+'2'?this.aiPick(opts,o=>-priority[this.locate(o.value).u.key])?.x:
    this.p[owner].hp>=6?opts[0]:null;
   if(pick)this.choose(owner,choice.id,pick.value);
   else this.skip(owner,choice.id);
  }
  if(this.active===owner)for(const u of this.p[owner].board)if(burn[u?.key]&&this.canAbility(u,1)){
   const player=this.p[owner],[cost,gain]=burn[u.key];
   const threshold=u.atk<5&&u.atk+gain>=5&&[...player.hand,...player.board].some(t=>equipment.has(t?.key)&&t.key!==siphon&&t.state!=='ready');
   const enoughTime=this.aiView(owner).budget>this.c.responseWindow+this.c.attackWindup;
   const targets=this.attackTargets(owner);
   const betterHit=targets.some(ref=>{
    const t=this.get(ref);
    if(ref.id==='hero')return this.turn>=(t.guardUntilTurn||0)&&(t.hp<=u.atk+gain||player.hp>=cost+19);
    const life=t.hp+(t.shieldTurn===this.turn?(t.shield||0):0),damage=this.attackDamage(u,t);
    return life>damage&&life<=damage+gain;
   });
   if(player.hp>=cost+8&&(threshold||u.charges>0&&enoughTime&&betterHit)&&this.useAbility(owner,u.id,1))break;
  }
  return base.call(this,owner);
 });
}
