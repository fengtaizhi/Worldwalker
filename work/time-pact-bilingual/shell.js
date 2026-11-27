let activeLanguage='zh',pendingLocaleState=null;
try{const saved=localStorage.getItem('worldwalker-language');if(saved==='en'||saved==='zh')activeLanguage=saved;}catch{}
const frame=document.getElementById('gameFrame');
window.WorldwalkerLocale={
 change(language,state){if(!['zh','en'].includes(language)||language===activeLanguage)return;pendingLocaleState=state;activeLanguage=language;try{localStorage.setItem('worldwalker-language',language);}catch{}frame.srcdoc=LOCALIZED_PAGES[language];document.documentElement.lang=language==='zh'?'zh-CN':'en';},
 ready(child){if(child!==frame.contentWindow)return;if(pendingLocaleState){const data=pendingLocaleState;child.restoreLocaleState(data);pendingLocaleState=null;}else child.persistLocaleDefaults();}
};
frame.srcdoc=LOCALIZED_PAGES[activeLanguage];document.documentElement.lang=activeLanguage==='zh'?'zh-CN':'en';
