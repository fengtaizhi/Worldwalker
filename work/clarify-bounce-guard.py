from pathlib import Path
import json,re
for lang,folder in [('zh','time-pact-simple-turnbased'),('en','time-pact-simple-turnbased-en')]:
 d=Path('work')/folder/'dist';p=d/'engine.js';s=p.read_text(encoding='utf-8')
 marker=' // Assign attacks without stacking needless damage onto a target already covered by incoming attacks.'
 reason='对方角色受灰盾保护，伤害为0，暂不直接攻击；保护将在对方下回合开始时结束。' if lang=='zh' else 'Enemy hero has Oathkeeper Protection: damage is 0, so hold direct attacks until their next turn starts.'
 addition="\n if(this.p[o].aiGuardWaitTurn!==this.turn&&this.turn<(this.p[1-o].guardUntilTurn||0)&&this.attackTargets(o).some(r=>r.id==='hero')&&this.p[o].board.some(u=>u?.kind==='unit'&&u.state==='ready'&&u.charges>0&&!this.events.some(e=>e.source.id===u.id)&&!this.effects.some(e=>e.owner===o&&e.code==='relief1'&&e.data.targetId===u.id))){this.p[o].aiGuardWaitTurn=this.turn;this.aiReason(o,"+json.dumps(reason,ensure_ascii=False)+");}\n"
 assert marker in s;s=s.replace(marker,addition+marker,1);p.write_text(s,encoding='utf-8')
 p=d/'index.html';s=p.read_text(encoding='utf-8');s=s.replace('<dialog id="triggerDialog"><h2>','<dialog id="triggerDialog"><h2 id="triggerTitle">',1);p.write_text(s,encoding='utf-8')
 p=d/'app.js';s=p.read_text(encoding='utf-8')
 marker=" const key=r.owner+':'+r.ids.join(',');if(dialog.dataset.batch!==key)"
 label="'触发效果 · '+game.p[r.owner].name+'选择发动'" if lang=='zh' else "'Triggered Effects · '+(r.owner===0?'Your choice':'Opponent choice')"
 assert marker in s;s=s.replace(marker," $('triggerTitle').textContent="+label+";\n"+marker,1);p.write_text(s,encoding='utf-8')
