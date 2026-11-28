const RULES={"turnSeconds":30,"matchSeconds":300,"drawInterval":10,"cards":{"breaker":{"deploy":25}}},TUTORIAL="<<27471252>>",CAMPAIGN="<<40143349>>";
const frame=document.getElementById('playFrame'),menu=document.getElementById('menu'),bar=document.getElementById('playBar'),settings=document.getElementById('settings');let child=null,mode='menu',paused=false;
const defaults={language:'en',sound:true,volume:.35,motion:true};let prefs;try{prefs={...defaults,...JSON.parse(localStorage.getItem('ww-player-v1:preferences')||'{}')};}catch{prefs={...defaults};}
function storePrefs(){localStorage.setItem('ww-player-v1:preferences',JSON.stringify(prefs));localStorage.setItem('ww-player-v1:worldwalker-language',prefs.language);}
function labels(){localizeMenu();const en=prefs.language==='en';document.getElementById('artNotice').textContent=en?'AI-generated image · For reference only':'图片由 AI 生成，仅供参考';document.getElementById('start').textContent=en?'START':'开始';document.getElementById('exit').textContent=en?'EXIT':'退出';document.getElementById('options').textContent=en?'SETTINGS':'设置';document.getElementById('home').textContent=en?'Main menu':'主菜单';document.getElementById('playSettings').textContent=en?'Settings':'设置';document.getElementById('settingTitle').textContent=en?'Settings':'设置';document.getElementById('tagline').textContent=en?'A spark remains where the weave fell silent.':'魔网沉寂之处，余响初醒。';}
function localizeMenu(){const en=prefs.language==='en',text=(selector,zh,enText)=>{document.querySelector(selector).textContent=en?enText:zh;};document.documentElement.lang=en?'en':'zh-CN';text('.cover h1','行走异度','Worldwalker');text('#playBar span','行走异度','Worldwalker');document.querySelector('.cover h1').style.fontSize=en?'clamp(36px,7vw,104px)':'';for(const [id,zh,english]of [['language','语言','Language'],['sound','音效','Sound'],['volume','音量','Volume'],['motion','动态效果','Motion']])document.getElementById(id).parentElement.firstChild.textContent=en?english:zh;text('#resetZones','重置区域入口位置','Reset zone positions');text('#closeSettings','完成','Done');text('#exitScreen h2','已退出游戏','Game closed');text('#exitScreen p','进度已保存，可以关闭这个标签页。','Progress saved. You can now close this tab.');text('#returnMenu','返回主菜单','Main menu');frame.title=en?'Worldwalker game':'行走异度游戏';}
function home(){child?.PlayerView.pause();frame.contentWindow.pauseCampaign?.();mode='menu';menu.hidden=false;frame.hidden=true;bar.hidden=true;document.getElementById('exitScreen').hidden=true;}
function campaign(){mode='campaign';menu.hidden=true;frame.hidden=false;bar.hidden=false;child=null;frame.srcdoc=CAMPAIGN;}
function start(){storePrefs();document.getElementById('exitScreen').hidden=true;if(localStorage.getItem('ww-player-v1:tutorial-complete')==='1')campaign();else{mode='tutorial';menu.hidden=true;frame.hidden=false;bar.hidden=false;frame.srcdoc=TUTORIAL;}}
window.PlayerHost={register(w){child=w;w.PlayerView.settings(prefs);},finishTutorial(){localStorage.setItem('ww-player-v1:tutorial-complete','1');campaign();},home};
window.hubCampaignReady=function(w){w.campaignBattleRules=RULES;};
document.getElementById('start').onclick=start;document.getElementById('home').onclick=home;
function openSettings(){paused=child?.PlayerView.pause()||false;document.getElementById('language').value=prefs.language;document.getElementById('sound').checked=prefs.sound;document.getElementById('volume').value=Math.round(prefs.volume*100);document.getElementById('motion').checked=prefs.motion;settings.showModal();}
function closeSettings(){settings.close();child?.PlayerView.resume(paused);paused=false;}
document.getElementById('options').onclick=openSettings;document.getElementById('playSettings').onclick=openSettings;document.getElementById('closeSettings').onclick=closeSettings;settings.oncancel=e=>{e.preventDefault();closeSettings();};
settings.oninput=()=>{const lang=document.getElementById('language').value,changed=lang!==prefs.language;prefs={language:lang,sound:document.getElementById('sound').checked,volume:+document.getElementById('volume').value/100,motion:document.getElementById('motion').checked};storePrefs();labels();child?.PlayerView.settings(prefs);if(changed&&mode!=='menu'){if(mode==='campaign')frame.contentWindow.setCampaignLanguage?.(lang);if(child&&!child.closed&&child.document?.body?.isConnected)child.PlayerView.language(lang);}};
document.getElementById('resetZones').onclick=()=>{for(const z of ['deck','grave','exiled'])localStorage.removeItem('ww-player-v1:zone-'+z);child?.PlayerView.resetZones();};
document.getElementById('exit').onclick=()=>{home();window.close();document.getElementById('exitScreen').hidden=false;menu.hidden=true;};document.getElementById('returnMenu').onclick=home;
labels();storePrefs();


(function(){
 const hint=document.createElement('div');hint.id='rotateHint';hint.innerHTML='<i>↻</i><b></b><span></span>';document.body.append(hint);
 const full=document.createElement('button');full.id='fullScreen';full.type='button';bar.insertBefore(full,document.getElementById('playSettings'));
 full.onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}catch{full.textContent=prefs.language==='en'?'Use browser fullscreen':'请使用浏览器全屏';}};
 function labelsMobile(){const en=prefs.language==='en';full.textContent=en?'Fullscreen':'全屏';hint.querySelector('b').textContent=en?'Rotate your phone':'请横屏游玩';hint.querySelector('span').textContent=en?'Turn your phone sideways for the battlefield, hand and touch controls. Unlock screen rotation if needed.':'横屏后即可使用战场、手牌和触摸操作。如无法旋转，请关闭系统方向锁定。';}
 const baseLabels=labels;labels=function(){baseLabels();labelsMobile();};labelsMobile();
 let held=null;
 function orientation(){const portrait=matchMedia('(pointer:coarse) and (orientation:portrait)').matches;if(portrait&&child&&!held){held={child,was:child.PlayerView.pause()};}else if(!portrait&&held){if(held.child===child&&!settings.open)child.PlayerView.resume(held.was);held=null;}}
 addEventListener('resize',orientation);orientation();
})();
(function(){const gear=document.createElement('button');gear.id='mobileGear';gear.textContent='⚙';gear.hidden=true;gear.onclick=openSettings;document.body.append(gear);const actions=document.createElement('div');actions.id='mobileSettingsActions';const homeButton=document.createElement('button'),fullscreenButton=document.createElement('button');actions.append(homeButton,fullscreenButton);settings.append(actions);homeButton.onclick=()=>{settings.close();home();};fullscreenButton.onclick=()=>document.getElementById('fullScreen').click();function sync(){const en=prefs.language==='en';gear.hidden=frame.hidden;gear.setAttribute('aria-label',en?'Settings':'设置');homeButton.textContent=en?'Main menu':'主菜单';fullscreenButton.textContent=en?'Fullscreen':'全屏';}new MutationObserver(sync).observe(frame,{attributes:true,attributeFilter:['hidden']});const old=labels;labels=function(){old();sync();};sync();})();


//////// SCRIPT 1
(()=>{
 const button=document.createElement('button');button.id='privacyPolicy';button.type='button';button.textContent='隐私政策 / Privacy Policy';document.querySelector('#settings footer').prepend(button);
 const dialog=document.createElement('dialog');dialog.id='privacyDialog';dialog.style.cssText='width:min(850px,94vw);height:85vh;max-height:90vh;padding:10px;background:#eee4cb;color:#29251c;border:2px solid #88714a;box-sizing:border-box';
 const close=document.createElement('button');close.id='privacyClose';close.textContent='关闭 / Close';close.style.cssText='min-height:40px;float:right;margin-bottom:6px';
 const frame=document.createElement('iframe');frame.title='隐私政策 / Privacy Policy';frame.style.cssText='width:100%;height:calc(100% - 48px);border:0;background:white';frame.setAttribute('sandbox','allow-same-origin');frame.srcdoc="<<privacy policy page omitted>>";
 dialog.append(close,frame);document.body.append(dialog);button.onclick=()=>dialog.showModal();close.onclick=()=>dialog.close();
 const oldLabels=labels;labels=function(){oldLabels();document.getElementById('artNotice').textContent=prefs.language==='en'?'AI-generated content · Images for reference only':'AI 合成内容｜图片由 AI 生成，仅供参考';};labels();
 document.getElementById('artNotice').style.cssText+=';font-size:clamp(11px,1.7vw,16px);background:rgba(245,234,207,.94);color:#33291d;padding:5px 9px;max-width:85vw;';
})();