from pathlib import Path
p=Path('work/player/mobile-battle.js');s=p.read_text(encoding='utf-8');a=s.index(" document.querySelector('.arena').addEventListener('pointerdown'");b=s.index(' if(mobile()&&tutorial)',a)
s=s[:a]+''' let touchStart=null;
 document.querySelector('.arena').addEventListener('pointerdown',e=>{if(!mobile()||e.pointerType!=='touch')return;const card=e.target.closest('[data-hand]');if(card)touchStart={id:e.pointerId,x:e.clientX,y:e.clientY,left:$('hand').scrollLeft,axis:null};},true);
 window.addEventListener('pointermove',e=>{if(!touchStart||e.pointerId!==touchStart.id)return;const dx=e.clientX-touchStart.x,dy=e.clientY-touchStart.y;if(!touchStart.axis&&Math.hypot(dx,dy)>7)touchStart.axis=Math.abs(dx)>Math.abs(dy)*1.25?'scroll':'play';if(touchStart.axis==='scroll'){e.preventDefault();drag=null;$('hand').scrollLeft=touchStart.left-dx;}}, {capture:true,passive:false});
 window.addEventListener('pointerup',e=>{if(touchStart?.axis==='scroll'){e.preventDefault();e.stopImmediatePropagation();drag=null;pressing=false;suppressClick=Date.now()+400;render();}touchStart=null;},true);
 window.addEventListener('pointercancel',()=>{touchStart=null;},true);
 const hint=document.createElement('span');hint.className='mobile-hand-hint';hint.textContent=en?'Swipe to browse · Drag up to play':'左右滑动浏览 · 向上拖动出牌';document.querySelector('.handhead').append(hint);
''' +s[b:];p.write_text(s,encoding='utf-8')
