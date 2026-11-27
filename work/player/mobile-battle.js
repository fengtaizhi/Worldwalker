(function(){
 const mobile=()=>matchMedia('(pointer:coarse) and (max-width:1100px)').matches;
 const button=document.createElement('button');button.id='mobileInspect';button.type='button';
 const planPanel=$('planPanel'),anchor=document.createComment('plan panel position');planPanel.before(anchor);function layoutPlan(){if(mobile())document.querySelector('.inspector').append(planPanel);else anchor.after(planPanel);}layoutPlan();addEventListener('resize',layoutPlan);
 const en=document.documentElement.lang.startsWith('en');button.textContent=en?'Guide / Card':'教程 / 卡牌';button.setAttribute('aria-expanded','false');
 button.onclick=()=>{const open=document.body.classList.toggle('mobile-inspecting');button.setAttribute('aria-expanded',String(open));};document.querySelector('.toolbar').prepend(button);
 // Horizontal swipes browse the hand. Vertical drags play cards. Tapping remains available.
 let touchStart=null;
 function clearTouch(){touchStart?.ghost?.remove();touchStart=null;pressing=false;}
 document.querySelector('.arena').addEventListener('pointerdown',e=>{
  if(!mobile()||e.pointerType!=='touch'||demo||game.c.aiVsAi)return;
  const card=e.target.closest('[data-hand],[data-unit]');if(!card||(!card.dataset.hand&&+card.dataset.owner!==side))return;
  e.stopImmediatePropagation();pressing=true;drag=null;touchStart={id:e.pointerId,card,x:e.clientX,y:e.clientY,left:$('hand').scrollLeft,axis:null};
 },true);
 window.addEventListener('pointermove',e=>{
  const t=touchStart;if(!t||e.pointerId!==t.id)return;
  const dx=e.clientX-t.x,dy=e.clientY-t.y;
  if(!t.axis&&Math.hypot(dx,dy)>8){t.axis=t.card.dataset.hand&&Math.abs(dx)>Math.abs(dy)*1.25?'scroll':'play';if(t.axis==='play'){select(t.card);t.ghost=document.createElement('div');t.ghost.className='mobile-drag-label';t.ghost.textContent=game.c.cards[t.card.dataset.key||game.get({owner:side,id:+t.card.dataset.unit})?.key]?.short||'';document.body.append(t.ghost);}}
  if(t.axis){e.preventDefault();e.stopImmediatePropagation();if(t.axis==='scroll')$('hand').scrollLeft=t.left-dx;else{t.ghost.style.left=e.clientX+'px';t.ghost.style.top=e.clientY+'px';}}
 },{capture:true,passive:false});
 window.addEventListener('pointerup',e=>{
  const t=touchStart;if(!t||e.pointerId!==t.id)return;
  if(t.axis){e.preventDefault();e.stopImmediatePropagation();suppressClick=Date.now()+400;if(t.axis==='play'){const target=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-owner]');if(target)action(target);}clearTouch();handKey='';render();}else clearTouch();
 },true);
 window.addEventListener('pointercancel',()=>{if(touchStart){clearTouch();render();}},true);
 const hint=document.createElement('span');hint.className='mobile-hand-hint';hint.textContent=en?'Swipe to browse · Drag up to play · Tap again for details':'滑动浏览 · 上拖出牌 · 再点查看效果';document.querySelector('.handhead').append(hint);
 if(mobile()&&tutorial){document.body.classList.add('mobile-inspecting');button.setAttribute('aria-expanded','true');}
 // Opening details uses the same inspector as desktop, without hover-only interactions.
 document.querySelector('.arena').addEventListener('click',e=>{if(!mobile())return;if(e.target.closest('[data-hand],[data-unit]'))button.textContent=en?'Card details / Guide':'卡牌详情 / 教程';});
})();

