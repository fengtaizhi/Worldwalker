(()=>{
 const native=window.WorldwalkerNative;
 window.WorldwalkerAndroid={
  back(){const ad=document.getElementById('rewardedAdPreview');if(ad?.open){ad.close();return;}const p=document.getElementById('privacyDialog');if(p?.open){p.close();return;}if(settings.open){closeSettings();return;}if(mode!=='menu'){openSettings();return;}if(confirm(prefs.language==='en'?'Exit Worldwalker?':'退出行走异度？'))native.exit();},
  suspend(){if(child&&!settings.open)openSettings();},
 };
 document.getElementById('exit').onclick=()=>{home();native.exit();};
 document.getElementById('fullScreen').onclick=()=>native.fullscreen();
 document.addEventListener('visibilitychange',()=>{if(document.hidden)window.WorldwalkerAndroid.suspend();});
})();
