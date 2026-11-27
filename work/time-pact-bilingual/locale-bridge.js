// Transfer a single live match between localized views without replaying actions.
function captureLocaleState(){
 const state={game,planning,side,previewKey,previewId,selected,inspected,deckLibrary,deckDraft,deckEditId,deckAssignSide,demo,demoReturn,tutorial,tutorialReturn,orderKey,orderDraft,chosenSearch,recycleDraft};
 const games=[],plans=[],demos=[],seen=new Set();
 function visit(x){if(!x||typeof x!=='object'||seen.has(x))return;seen.add(x);if(x instanceof Game)games.push(x);if(x instanceof TacticalPlan)plans.push(x);if(x instanceof OpeningDemo)demos.push(x);for(const v of Object.values(x))visit(v);}
 visit(state);
 const fields=[...document.querySelectorAll('input,select,textarea')].filter(e=>e.id!=='languageSelect').map(e=>({id:e.id,dataset:{...e.dataset},value:e.value,checked:e.checked}));
 const dialogs=[...document.querySelectorAll('dialog[open]')].map(e=>e.id);
 return structuredClone({state,games,plans,demos,fields,dialogs});
}
function restoreLocaleState(bundle){
 for(const g of bundle.games){Object.setPrototypeOf(g,Game.prototype);for(const [key,card]of Object.entries(g.c.cards)){const local=CARDS[key];for(const field of ['name','short','text','lore','legacyName']){if(local[field]!==undefined)card[field]=local[field];else delete card[field];}}for(const p of g.p)p.name=p.owner?LOCALE_TEXT.opponent:LOCALE_TEXT.you;}
 for(const p of bundle.plans){Object.setPrototypeOf(p,TacticalPlan.prototype);for(const a of p.actions){const u=p.preview.locate(a.args[1])?.u||p.live.locate(a.args[1])?.u;a.label=(u?p.live.c.cards[u.key].short+' · ':'')+(LOCALE_TEXT.actions[a.method]||a.method);}}
 for(const d of bundle.demos)Object.setPrototypeOf(d,OpeningDemo.prototype);
 const s=bundle.state;
 ({game,planning,side,previewKey,previewId,selected,inspected,deckLibrary,deckDraft,deckEditId,deckAssignSide,demo,demoReturn,tutorial,tutorialReturn,orderKey,orderDraft}=s);
 chosenSearch.clear();for(const [k,v]of s.chosenSearch)chosenSearch.set(k,v);recycleDraft.clear();for(const [k,v]of s.recycleDraft)recycleDraft.set(k,v);
 panelKey='';handKey='';zoneKey='';orderRenderKey='';$('triggerDialog').dataset.batch='';last=performance.now();combatFX?.clear();fillSettings(game.c);render();
 // Rebuild an open deck editor before restoring its inputs, then apply its filters.
 if(deckDraft)renderDeckEditor();
 const all=[...document.querySelectorAll('input,select,textarea')];
 for(const f of bundle.fields){const e=f.id?document.getElementById(f.id):all.find(x=>Object.keys(f.dataset).length&&Object.keys(f.dataset).every(k=>x.dataset[k]===f.dataset[k]));if(!e||e.id==='languageSelect'||e.type==='file')continue;e.value=f.value;e.checked=f.checked;}
 if(deckDraft&&bundle.dialogs.includes('deckEditor'))renderDeckEditor();
 for(const id of bundle.dialogs){const e=document.getElementById(id);if(e&&!e.open)e.showModal();}
 $('languageSelect').value=APP_LANGUAGE;
 notice(LOCALE_TEXT.switched);
}
$('languageSelect').value=APP_LANGUAGE;
function persistLocaleDefaults(){try{if(!localStorage.getItem('worldwalker-bilingual-config'))localStorage.setItem('worldwalker-bilingual-config',JSON.stringify(game.c));if(!localStorage.getItem('worldwalker-bilingual-decks'))localStorage.setItem('worldwalker-bilingual-decks',JSON.stringify(deckLibrary));}catch{}}
$('languageSelect').onchange=()=>{const next=$('languageSelect').value;if(next===APP_LANGUAGE)return;try{parent.WorldwalkerLocale.change(next,captureLocaleState());}catch(e){$('languageSelect').value=APP_LANGUAGE;notice(LOCALE_TEXT.failed+e.message);}};
parent.WorldwalkerLocale.ready(window);
