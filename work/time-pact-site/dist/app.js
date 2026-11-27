'use strict';
const {Game,CARDS}=TimePact,game=new Game();const $=id=>document.getElementById(id);let selection=null,last=performance.now(),speed=1,renderKey='',resultShown=false;let pointer=null,ghost=null,suppressClickUntil=0;
function card(c,owner,hand=false){let d=CARDS[c.key],targetable=selection&&((selection.type==='spell'&&game.validTarget(selection.key,c.id))||(selection.type==='attack'&&owner!==game.active&&c.ready&&d.type==='monster'));let cls=['card',!hand&&!c.ready?'pending':'',!hand&&game.canAttack(c.id)?'attackable':'',targetable?'targetable':'',selection&&selection.id===c.id?'selected':''].join(' ');
 return `<button class="${cls}" data-card="${c.id}" data-owner="${owner}" data-hand="${hand}" title="${d.name}：${d.text}"><span class="kind">${{monster:'怪物',spell:'法术',engine:'持续法术',response:'响应'}[d.type]}${c.token?' · 衍生':''}</span><span class="symbol">${d.icon}</span><span class="name">${d.name}</span>${hand?`<span class="desc">${d.text}</span>`:''}<span class="stats">${d.type==='monster'?`<span>⚔ ${c.atk}</span><span>♡ ${c.hp}</span>`:`<span>${d.type==='response'?'响应攻击':'时契'}</span>`}</span><span class="timer">${hand?(d.time?d.time+' 秒部署':'即时响应'):c.ready?(game.canAttack(c.id)?'可以攻击':c.born===game.turn&&d.type==='monster'?'本回合休整':'已部署'):`<span data-timer="${c.id}">${c.remaining.toFixed(1)}</span> 秒`}</span>${!hand&&c.ready&&c.key==='martyr'&&owner===game.active?'<span class="sac" data-sac="'+c.id+'">牺牲 → 造成 2 点伤害</span>':''}${!hand&&!c.ready?`<span class="progress"><i data-progress="${c.id}" style="width:${Math.min(100,c.remaining/d.time*100)}%"></i></span>`:''}</button>`;}
function player(owner,isOwn){let p=game.players[owner];return `<div class="player ${isOwn?'own':'opponent'}"><div class="playerbar"><button class="heroBtn ${selection&&selection.type==='attack'&&!isOwn&&!p.board.some(c=>c&&c.ready&&CARDS[c.key].type==='monster')?'targetable':''}" data-hero="${owner}"><span class="avatar">${owner===0?'◈':'◉'}</span><span class="playername">${game.name(owner)}${isOwn?' · 行动方':''}</span></button><span class="meta">牌库 ${p.deck.length} · 墓地 ${p.grave.length} · 除外 ${p.exile.length}</span><span class="hp">${Math.max(0,p.hp)} <small>/ 30</small></span></div><div class="board" data-board="${owner}">${p.board.map((c,i)=>c?card(c,owner):`<div class="slot" data-slot="${i}" data-owner="${owner}">0${i+1}</div>`).join('')}</div>${!isOwn?`<div class="otherhand"><span>公开手牌 ${p.hand.length}</span>${p.hand.map(c=>`<span>${CARDS[c.key].name}</span>`).join('')}</div>`:''}</div>`;}
function render(force=false){let key=JSON.stringify([game.turn,game.players,game.response,game.winner,selection],(k,v)=>k==='remaining'?undefined:v);
 if(!ghost&&(force||key!==renderKey)){renderKey=key;$('opponent').innerHTML=player(1-game.active,false);$('current').innerHTML=player(game.active,true);$('hand').innerHTML=game.players[game.active].hand.map(c=>card(c,game.active,true)).join('');$('handcount').textContent=game.players[game.active].hand.length+' / 10';}
 for(let p of game.players)for(let c of p.board)if(c&&!c.ready){let timer=document.querySelector(`[data-timer="${c.id}"]`),bar=document.querySelector(`[data-progress="${c.id}"]`);if(timer)timer.textContent=c.remaining.toFixed(1);if(bar)bar.style.width=Math.min(100,c.remaining/CARDS[c.key].time*100)+'%';}
 $('turnlabel').textContent=`ROUND ${String(game.turn).padStart(2,'0')} · ${game.name(game.active)}行动`;$('clock').innerHTML=Math.ceil(game.time)+'<span>s</span>';$('clockfill').style.width=game.time/60*100+'%';$('pause').textContent=game.paused?'开始 / 继续':'暂停';$('step').disabled=!game.paused||!!game.response||game.winner!==null;$('end').disabled=!!game.response||game.winner!==null;$('pause').disabled=!!game.response||game.winner!==null;
 $('status').textContent=game.winner!==null?'对局已结束':game.response?'等待防守方响应 · 时钟暂停':game.paused?'测试已暂停 · 可以布置卡牌，或逐秒推进':`${game.name(game.active)}时间正在流逝 · 回合末未部署卡牌将除外`;
 $('hint').textContent=selection?selection.type==='spell'?'点击高亮的部署中卡牌作为目标。':'点击敌方已部署怪物；无怪物时点击敌方角色。':'手牌拖到己方空格；目标法术拖到卡牌；金边怪物拖向敌方目标。';$('cancel').hidden=!selection;
 $('log').innerHTML=game.log.map(t=>`<p>${t}</p>`).join('');
 if(game.response){$('responseTitle').textContent=game.name(game.response.defender)+'，是否响应？';$('responseActions').innerHTML=game.players[game.response.defender].hand.filter(c=>c.key==='ward').map(c=>`<button class="primary" data-ward="${c.id}">使用瞬时屏障</button>`).join('')+'<button data-pass>放行攻击</button>';if(!$('response').open)$('response').showModal();}else if($('response').open)$('response').close();
 if(game.winner!==null&&!resultShown){resultShown=true;$('winner').textContent=game.winner==='draw'?'双方同归于尽':game.name(game.winner)+'赢得对局';$('result').showModal();}}
document.addEventListener('click',e=>{if(performance.now()<suppressClickUntil)return;let sac=e.target.closest('[data-sac]');if(sac){game.sacrifice(+sac.dataset.sac);selection=null;render(true);return;}let b=e.target.closest('[data-card]');if(b){let id=+b.dataset.card,owner=+b.dataset.owner,hand=b.dataset.hand==='true';if(game.response||game.winner!==null)return;if(hand){let c=game.players[owner].hand.find(c=>c.id===id);if(!game.canPlay(id)){game.note(c.key==='ward'?'瞬时屏障只能在防守响应窗口使用。':'无法放置：场地已满，或已有焚炉引擎。');}else if(CARDS[c.key].target)selection={type:'spell',key:c.key,id};else{game.play(id);selection=null;}}else if(selection&&selection.type==='spell'){if(game.play(selection.id,id))selection=null;}else if(selection&&selection.type==='attack'){if(game.attack(selection.id,id))selection=null;}else if(game.canAttack(id))selection={type:'attack',id};render(true);return;}
 let hero=e.target.closest('[data-hero]');if(hero&&+hero.dataset.hero!==game.active&&selection&&selection.type==='attack'){if(game.attack(selection.id,null))selection=null;render(true);}let ward=e.target.closest('[data-ward]');if(ward){game.respond(+ward.dataset.ward);render(true);}if(e.target.closest('[data-pass]')){game.respond();render(true);}});
$('pause').onclick=()=>{game.paused=!game.paused;last=performance.now();render();};$('step').onclick=()=>{let turn=game.turn;game.tick(1,true);if(turn!==game.turn)selection=null;render(true);};$('end').onclick=()=>{game.endTurn();selection=null;render(true);};$('cancel').onclick=()=>{selection=null;render(true);};$('speed').onchange=e=>speed=+e.target.value;
function restart(){game.reset();selection=null;resultShown=false;last=performance.now();for(let id of ['response','result'])if($(id).open)$(id).close();render(true);}
$('restart').onclick=()=>{if(confirm('放弃当前对局并开始新对局？'))restart();};$('again').onclick=restart;$('review').onclick=()=>$('result').close();$('help').onclick=()=>{game.paused=true;$('rules').showModal();render();};$('closehelp').onclick=()=>$('rules').close();$('response').addEventListener('cancel',e=>e.preventDefault());
$('export').onclick=()=>{let data=JSON.stringify({version:'0.2',time:new Date().toISOString(),turn:game.turn,winner:game.winner,players:game.players,events:[...game.log].reverse()},null,2),a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type:'application/json'}));a.download='time-pact-match.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);};
document.addEventListener('visibilitychange',()=>{if(document.hidden){game.paused=true;render();}last=performance.now();});
setInterval(()=>{let now=performance.now(),dt=Math.min((now-last)/1000,.25)*speed;last=now;let turn=game.turn;game.tick(dt);if(turn!==game.turn){selection=null;clearDrag();}if(game.winner!==null||game.response)clearDrag();render();},100);render(true);

function dropTarget(el){
 if(!el)return null;const c=el.closest('[data-card]');if(c)return c.dataset.hand==='true'?null:{kind:'card',id:+c.dataset.card,owner:+c.dataset.owner,element:c};
 const h=el.closest('[data-hero]');if(h)return {kind:'hero',owner:+h.dataset.hero,element:h};
 const slot=el.closest('[data-slot]');if(slot)return {kind:'slot',slot:+slot.dataset.slot,owner:+slot.dataset.owner,element:slot};
 const b=el.closest('[data-board]');return b?{kind:'board',owner:+b.dataset.board,element:b}:null;
}
function clearDrag(){if(ghost)ghost.remove();ghost=null;pointer=null;document.body.classList.remove('dragging');document.querySelectorAll('.drop-valid,.drop-hover').forEach(e=>e.classList.remove('drop-valid','drop-hover'));}
function paintDrop(x,y){document.querySelectorAll('.drop-hover').forEach(e=>e.classList.remove('drop-hover'));let t=dropTarget(document.elementFromPoint(x,y));if(TimePactDrag.intent(game,CARDS,pointer,t))t.element.classList.add('drop-hover');}
// Pointer Events support both mouse and touch without disabling click-to-play.
 document.addEventListener('pointerdown',e=>{
  if(e.button!==0||game.response||game.winner!==null||e.target.closest('[data-sac]'))return;
  const el=e.target.closest('[data-card]');if(!el)return;let id=+el.dataset.card,hand=el.dataset.hand==='true';
  if(hand?!game.canPlay(id):!game.canAttack(id))return;
  pointer={id,hand,pointerId:e.pointerId,x:e.clientX,y:e.clientY,el};
 });
 document.addEventListener('dragstart',e=>{if(e.target.closest('[data-card]'))e.preventDefault();});
 document.addEventListener('pointermove',e=>{
  if(!pointer||e.pointerId!==pointer.pointerId)return;
  if(!ghost&&Math.hypot(e.clientX-pointer.x,e.clientY-pointer.y)<8)return;
  e.preventDefault();
  if(!ghost){selection=null;ghost=pointer.el.cloneNode(true);ghost.classList.add('drag-ghost');ghost.removeAttribute('data-card');document.body.appendChild(ghost);document.body.classList.add('dragging');
   document.querySelectorAll('[data-slot],[data-card][data-hand="false"],[data-hero]').forEach(el=>{if(TimePactDrag.intent(game,CARDS,pointer,dropTarget(el)))el.classList.add('drop-valid');});
  }
  ghost.style.left=(e.clientX-65)+'px';ghost.style.top=(e.clientY-40)+'px';paintDrop(e.clientX,e.clientY);
 },{passive:false});
 document.addEventListener('pointerup',e=>{
  if(!pointer||e.pointerId!==pointer.pointerId)return;
  if(!ghost){pointer=null;return;}
  const action=TimePactDrag.intent(game,CARDS,pointer,dropTarget(document.elementFromPoint(e.clientX,e.clientY)));
  clearDrag();suppressClickUntil=performance.now()+250;
  if(action){if(action.kind==='play')game.play(action.id,action.target,action.slot);else game.attack(action.id,action.target);}
  selection=null;render(true);
 });
 document.addEventListener('pointercancel',()=>{clearDrag();render(true);});
 window.addEventListener('blur',()=>{clearDrag();render(true);});
 $('combos').onclick=()=>{game.paused=true;clearDrag();$('comboGuide').showModal();render(true);};
 $('closeCombos').onclick=()=>$('comboGuide').close();
