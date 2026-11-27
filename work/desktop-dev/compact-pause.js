{
 const pausePanel=$('planPanel');
 const actions=$('planUndo').parentElement;
 for(const child of pausePanel.children)child.hidden=child!==actions;
 $('planClear').hidden=true;
 pausePanel.setAttribute('aria-label',document.documentElement.lang.startsWith('en')?'Tactical pause':'战术暂停');
 $('pause').after(pausePanel);
}
