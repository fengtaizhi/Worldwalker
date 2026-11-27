// Local playback simulator included only in the revival preview build.
if(!window.WorldwalkerRewardedAds){
 window.WorldwalkerRewardedAds={preview:true,show(){
  return new Promise(resolve=>{
   const en=prefs.language==='en';
   const dialog=document.createElement('dialog');
   dialog.id='rewardedAdPreview';
   dialog.innerHTML=en?
    '<h2>Test ad</h2><p>Simulated playback. No ad network is connected.</p><p role="status"></p><button type="button">Close early</button>':
    '<h2>测试广告</h2><p>这里模拟广告播放，未连接广告平台。</p><p role="status"></p><button type="button">提前关闭</button>';
   const status=dialog.querySelector('[role="status"]');
   const button=dialog.querySelector('button');
   const endsAt=performance.now()+5000;
   let earned=false;
   const update=()=>{
    const seconds=Math.max(0,Math.ceil((endsAt-performance.now())/1000));
    earned=seconds===0;
    status.textContent=earned?(en?'Ad completed.':'广告播放完成。'):(en?`${seconds}s remaining`:`剩余 ${seconds} 秒`);
    if(earned){
     clearInterval(timer);
     button.textContent=en?'Claim revival':'领取复活';
    }
   };
   button.onclick=()=>dialog.close();
   dialog.addEventListener('close',()=>{
    clearInterval(timer);
    dialog.remove();
    resolve(earned?'earned':'closed');
   },{once:true});
   document.body.append(dialog);
   const timer=setInterval(update,100);
   update();
   dialog.showModal();
  });
 }};
}
