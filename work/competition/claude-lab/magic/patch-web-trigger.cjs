// 2026-11-29: port the Godot trigger-window fix to the web pages (work/time-pact-bilingual/zh.html, en.html).
// updateTriggerUsage only handled oncePerName choices; other limits (此牌名每回合一次, 每场一次) could still be checked
// together, refused after every target was picked, and loop back to the trigger window.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const DIR = path.resolve(__dirname, '../../../time-pact-bilingual');
const NOTE = { zh: '与已勾选的效果不能同时发动（同名一回合一次或每场一次）。取消另一个的勾选后可改选这个。',
  en: 'Cannot be activated together with a checked effect (once per turn or per battle by name). Uncheck the other to select this one.' };
const REFUSE = { zh: '所选效果不能同时发动（例如同名一回合一次），请取消其中一个的勾选。',
  en: 'These effects cannot activate together (for example once per turn by name). Uncheck one of them.' };
const OLD_NOTE = { zh: '同名效果每回合只能发动一次。取消另一张的勾选后可改选这张。', en: 'Once per turn per card name. Uncheck the other copy to select this one.' };
for (const lang of ['zh', 'en']) {
  const file = path.join(DIR, lang + '.html');
  let s = fs.readFileSync(file, 'utf8');
  const start = s.indexOf('function updateTriggerUsage(){'), end = s.indexOf('function updateGuards(){', start);
  if (start < 0 || end < 0 || s.indexOf('function updateTriggerUsage(){', start + 1) >= 0) throw Error(lang + ': updateTriggerUsage not unique');
  if (!s.slice(start, end).includes(OLD_NOTE[lang])) throw Error(lang + ': unexpected updateTriggerUsage body');
  const replacement = `// Dry run of confirmTriggers on a copy of the game: can these trigger choices all be activated together? Covers every
// usage limit (once per name, per turn, per battle). The first legal option stands in for the target.
function triggerFeasible(ids){
 const r=game.triggerRequest;if(!r)return false;
 let trial;try{trial=Object.assign(Object.create(Object.getPrototypeOf(game)),JSON.parse(JSON.stringify(game)));}catch(e){return true;}
 trial.used=new Set(game.used);if(trial.graveLedger)trial.graveLedger[trial.turn]=trial.graveCount;
 trial.confirmingTriggers=true;trial.running=true;trial.triggerRequest=null;
 try{for(const id of ids){const c=trial.choices.find(x=>x.id===id),opt=c&&trial.choiceOptions(c)[0];if(!opt||!trial.choose(r.owner,id,opt.value))return false;}}catch(e){return true;}
 return true;
}
window.triggerFeasible=triggerFeasible;
let triggerUsageKey='',triggerUsageBlocked=new Set();
// Grey out a row only when it works alone and the checked set works, but not both (a dry-run limit never blocks a legal pick).
function updateTriggerUsage(){
 const request=game.triggerRequest;
 if(!request){triggerUsageKey='';return;}
 const required=id=>!!game.choices.find(c=>c.id===id)?.data?.required;
 const base=request.ids.filter(id=>$('triggerUse'+id)?.checked||required(id));
 const key=request.ids.join(',')+'|'+base.join(',')+'|'+game.turn+'|'+game.now;
 if(key!==triggerUsageKey){
  triggerUsageKey=key;
  triggerUsageBlocked=new Set(base.length&&triggerFeasible(base)?request.ids.filter(id=>!base.includes(id)&&triggerFeasible([id])&&!triggerFeasible([...base,id])):[]);
 }
 for(const id of request.ids){
  const input=$('triggerUse'+id);if(!input||required(id))continue;
  const blocked=!input.checked&&triggerUsageBlocked.has(id);
  input.disabled=blocked;
  const label=input.closest('label');
  let note=label.querySelector('.trigger-usage-note');
  if(blocked&&!note){
   note=document.createElement('small');
   note.className='trigger-usage-note';
   note.textContent=${JSON.stringify(NOTE[lang])};
   label.append(document.createTextNode(' '),note);
  }
  if(note)note.hidden=!blocked;
 }
}
`;
  s = s.slice(0, start) + replacement + s.slice(end);
  // Visual picker: refuse a set confirmTriggers would refuse before entering target selection (that was the loop).
  const re = /if\(b\.id==='triggerConfirm'\|\|b\.id==='triggerSkip'\)\{\r?\n  const r=game\.triggerRequest;if\(!r\)return;/g;
  const found = s.match(re) || [];
  if (found.length !== 1) throw Error(lang + ': picker trigger entry found ' + found.length);
  const pick = found[0];
  s = s.replace(pick, () => pick + `\n  if(b.id==='triggerConfirm'&&window.triggerFeasible){const chosen=r.ids.filter(id=>$('triggerUse'+id)?.checked||game.choices.find(c=>c.id===id)?.data?.required);if(chosen.length>1&&chosen.every(id=>window.triggerFeasible([id]))&&!window.triggerFeasible(chosen)){e.preventDefault();e.stopImmediatePropagation();const err=$('triggerError');if(err)err.textContent=${JSON.stringify(REFUSE[lang])};notice(${JSON.stringify(REFUSE[lang])});return;}}`);
  fs.writeFileSync(file, s);
  console.log(lang, 'patched');
}
