from pathlib import Path
for base in ['work/time-pact-simple-turnbased/dist','work/time-pact-simple-turnbased-en/dist']:
 p=Path(base)/'visual-picker.js';s=p.read_text(encoding='utf-8-sig');old="document.addEventListener('pointerdown',e=>{if(session&&!box.contains(e.target)){e.stopImmediatePropagation();e.preventDefault();}},true);"
 new="""let fieldPress=null,fieldClick=null;
// Freeze board DOM between press and release; the normal drag listener is bypassed.
document.addEventListener('pointerdown',e=>{if(session&&!box.contains(e.target)){e.stopImmediatePropagation();if(e.button!==0)return;const b=e.target.closest('.slot.vp-eligible[data-id]');pressing=true;fieldPress=b?{id:b.dataset.id,x:e.clientX,y:e.clientY,pointer:e.pointerId}:null;}},true);
document.addEventListener('pointerup',e=>{if(!session||box.contains(e.target)&&!fieldPress)return;const p=fieldPress;fieldPress=null;pressing=false;e.stopImmediatePropagation();if(p&&p.pointer===e.pointerId&&Math.hypot(e.clientX-p.x,e.clientY-p.y)<10&&e.target.closest('.slot[data-id]')?.dataset.id===p.id){fieldClick={id:p.id,until:performance.now()+400};choose(p.id);}else render();},true);
document.addEventListener('pointercancel',()=>{fieldPress=null;pressing=false;},true);"""
 assert old in s;s=s.replace(old,new).replace(" if(passing)return;"," if(passing)return;\n if(fieldClick&&performance.now()<fieldClick.until&&e.target.closest('.slot[data-id]')?.dataset.id===fieldClick.id){fieldClick=null;e.preventDefault();e.stopImmediatePropagation();return;}")
 p.write_text(s,encoding='utf-8')
 p=Path(base)/'style.css';p.write_text(p.read_text(encoding='utf-8-sig').replace('cursor:crosshair!important','cursor:pointer!important'),encoding='utf-8')
