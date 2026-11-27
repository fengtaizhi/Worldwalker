const byId=id=>document.getElementById(id);
let currentModel=WATCH_MODEL,api=null,playing=false,lastTime=0;
const fixedModelByFaction={...WATCH_FIXED.models};
const isFixed=()=>byId('watchMode').value==='fixed';
function fixedSelection(){
 const faction=byId('fixedFaction').value,variant=Number(byId('fixedVariant').value);
 return {faction,variant,name:WATCH_FIXED.factionNames[faction],counts:WATCH_FIXED.decks[faction][variant],
  model:byId('fixedPolicy').value==='trained'?fixedModelByFaction[faction]:null};
}
function modelLabel(){
 if(isFixed()){
  const {model,name}=fixedSelection();
  byId('modelInfo').textContent=model
   ? name+' · '+(model.generation?'已训练 '+model.generation+' 轮':'已导入模型')
    +(model.bestGeneration?' · 最佳参数来自第 '+model.bestGeneration+' 轮':'')
   : name+' · 原 AI';
  return;
 }
 byId('modelInfo').textContent='训练进度 '+(currentModel.generation??'导入')+' 轮 · 验证通关 '+(currentModel.validation?currentModel.validation.clears+'/'+currentModel.validation.episodes:'未提供');
}
for(const faction of WATCH_FIXED.factions)byId('fixedFaction').add(new Option(WATCH_FIXED.factionNames[faction],faction));
function updateMode(){
 byId('fixedControls').hidden=!isFixed();
 modelLabel();
}
byId('watchMode').onchange=updateMode;
byId('fixedFaction').onchange=modelLabel;
byId('fixedPolicy').onchange=modelLabel;
byId('showDeck').onclick=()=>{
 const {name,variant,counts}=fixedSelection();
 byId('deckTitle').textContent=name+' · '+byId('fixedVariant').options[variant].text+' · 30 张';
 byId('deckCards').replaceChildren(...Object.entries(counts).filter(([,count])=>count>0).map(([key,count])=>{
  const li=document.createElement('li');li.textContent=(api?.cardName(key)||key)+' × '+count;return li;
 }));
 byId('deckDialog').showModal();
};
window.PlayerHost={register(){},finishTutorial(){},home(){playing=false;},settings(){}};
window.SpectatorHost={
 rules:WATCH_RULES,
 ready(value){api=value;byId('start').disabled=false;},
 message(text){byId('status').textContent=text;const p=document.createElement('p');p.textContent=text;byId('events').prepend(p);while(byId('events').children.length>100)byId('events').lastChild.remove();},
 battle(state){byId('status').textContent='第 '+state.turn+' 回合 · '+state.time.toFixed(1)+' 秒 · 己方 '+Math.max(0,state.hp)+' / 敌方 '+Math.max(0,state.enemyHp);byId('battleLog').textContent=state.history.map(row=>typeof row==='string'?row:row.text||JSON.stringify(row)).join('\n');byId('battleLog').style.whiteSpace='pre-wrap';},
 finished(result){
  playing=false;byId('pause').disabled=true;byId('next').disabled=true;
  if(result.fixed){
   this.message((result.hp===result.enemyHp?'平局':result.win?'己方获胜':'敌方获胜')
    +'，剩余生命 '+result.hp+' / '+result.enemyHp+'，耗时 '+result.seconds.toFixed(1)+' 秒。');
   return;
  }
  this.message((result.outcome==='won'?'第一章通关':'本次旅程结束')+'，完成 '+result.wins+' 场战斗，剩余生命 '+Math.ceil(result.hp)+'。');
 }
};
byId('start').disabled=true;
byId('start').onclick=()=>{
 const seed=byId('seed').valueAsNumber;if(!Number.isInteger(seed)||seed<0||seed>4294967295){alert('种子需要是 0–4294967295 的整数。');return;}
 playing=false;byId('events').replaceChildren();byId('battleLog').textContent='';
 if(isFixed())api.startFixed(seed,fixedSelection());
 else api.start(seed,currentModel);
 playing=true;byId('pause').disabled=false;byId('next').disabled=false;byId('pause').textContent='暂停';byId('start').textContent='重新开始';
};
byId('pause').onclick=()=>{playing=!playing;byId('pause').textContent=playing?'暂停':'继续';};
byId('next').onclick=()=>{playing=false;byId('pause').textContent='继续';api.next();};
byId('importButton').onclick=()=>byId('import').click();
byId('import').onchange=async event=>{
 const file=event.target.files[0];if(!file)return;
 try{
  const raw=JSON.parse(await file.text());
  if(raw.algorithm==='fixed-combat-residual-v1'){
   const expected=WATCH_FIXED.models[raw.faction];
   const featureNames=raw.featureNames??raw.names;
   if(!expected||raw.sourceSha256!==expected.sourceSha256||raw.fingerprint!==expected.fingerprint||
    JSON.stringify(featureNames)!==JSON.stringify(expected.featureNames)||featureNames.some(key=>!Number.isFinite(raw.weights?.[key])))throw Error('该固定卡组模型与本观战版的版本不兼容。');
   fixedModelByFaction[raw.faction]={...raw,featureNames,bestGeneration:raw.history?.findLast(row=>row.promoted)?.generation};
   byId('watchMode').value='fixed';byId('fixedFaction').value=raw.faction;byId('fixedPolicy').value='trained';updateMode();
  }else{
   const model=raw.best?{...raw.best,generation:raw.generation,validation:raw.bestValidation}:raw;
  if(model.sourceSha256!==WATCH_MODEL.sourceSha256||model.policySha256!==WATCH_MODEL.policySha256||
   JSON.stringify(model.featureNames)!==JSON.stringify(WATCH_MODEL.featureNames)||model.featureNames.some(key=>!Number.isFinite(model.weights?.[key])))throw Error('该模型与本观战版的游戏或策略版本不兼容。');
   currentModel=model;byId('watchMode').value='campaign';updateMode();
  }
  playing=false;byId('pause').textContent='继续';SpectatorHost.message('已导入模型，点击重新开始后生效。');
 }catch(error){alert(error.message);}event.target.value='';
};
if(location.hash==='#fixed')byId('watchMode').value='fixed';
updateMode();
byId('campaign').srcdoc=WATCH_CAMPAIGN;
function watchFrame(now){const dt=lastTime?Math.min(.25,(now-lastTime)/1000):0;lastTime=now;
 if(playing&&api)try{api.step(dt*Number(byId('speed').value));}catch(error){playing=false;SpectatorHost.message('观战停止：'+error.message);console.error(error);}
 requestAnimationFrame(watchFrame);
}
requestAnimationFrame(watchFrame);
window.WorldwalkerSpectator={state:()=>api?.state(),step:seconds=>{playing=false;api.step(seconds);},start:()=>byId('start').click(),model:()=>currentModel,playing:()=>playing};
