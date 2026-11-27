from pathlib import Path
p=Path('work/player/mobile-battle.js');s=p.read_text(encoding='utf-8');a=s.index(' let touchStart=null;');b=s.index(' const hint=',a)
s=s[:a]+''' let touchStart=null;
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
''' +s[b:];p.write_text(s,encoding='utf-8')
