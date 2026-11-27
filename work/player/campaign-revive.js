const rewardedAds=parent.WorldwalkerRewardedAds;
let revivePending=false;

function canRevive(){
 return run.phase==='lost'&&run.hp===0&&!run.adRevived&&
  ['battle','elite','boss'].includes(C.node(run.current,run)?.type);
}

const renderBeforeRevive=render;
render=function(){
 renderBeforeRevive();
 if(!rewardedAds||!canRevive())return;
 const story=$('story');
 const detail=document.createElement('p');
 detail.textContent=relicText('每段旅程可复活一次。恢复一半生命，从头重打本场战斗。','One revival per journey. Restore half your health and retry this battle from the start.');
 const button=document.createElement('button');
 button.type='button';
 button.id='rewardedRevive';
 button.disabled=revivePending;
 button.textContent=rewardedAds.preview?
  relicText('观看测试广告并复活','Watch a test ad to revive'):
  relicText('观看广告并复活','Watch an ad to revive');
 button.onclick=reviveAfterAd;
 const restart=story.querySelector('[data-action="restart"]');
 restart.before(detail,button);
 restart.disabled=revivePending;
};

async function reviveAfterAd(){
 if(revivePending||!canRevive())return;
 const lostRun=run;
 revivePending=true;
 render();
 let result;
 try{result=await rewardedAds.show();}catch{result='unavailable';}
 revivePending=false;
 if(run!==lostRun||!canRevive())return;
 if(result!=='earned'){
  render();
  toast(result==='closed'?
   relicText('广告尚未看完。','The ad was closed before completion.'):
   relicText('广告暂不可用，可以稍后再试。','Ad unavailable. Try again later.'));
  return;
 }
 run.adRevived=true;
 run.hp=Math.ceil(run.maxHp/2);
 if(run.ach)run.ach.eligible=false;
 run.phase='battle';
 $('battleFrame').srcdoc='';
 save();
 begin();
}

render();
