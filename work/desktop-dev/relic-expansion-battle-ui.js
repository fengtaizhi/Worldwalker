(function(){
 const {ACTIVE}=WorldwalkerRelicExpansion;
 const button=document.getElementById('battleRelics'),dialog=document.getElementById('battleRelicDialog');
 const content=dialog.querySelector('.relic-content');
 const en=APP_LANGUAGE==='en',tr=(zh,english)=>en?english:zh;
 const open=button.onclick;
 const name=key=>WorldwalkerRelics.DATA[key][en?'en':'name'];
 const label=id=>{
  if(id==='damage')return tr('造成 5 点伤害','Deal 5 damage');
  if(id==='recycle')return tr('洗回两张并抽牌','Shuffle two cards and draw');
  const u=game.locate(id)?.u||game.exiled.find(x=>x.id===id);
  if(!u)return String(id);
  const slot=game.p[0].board.indexOf(u);
  return game.c.cards[u.key].short+(slot>=0?` · ${tr('格位','Slot')} ${slot+1}`:'');
 };
 const available=()=>side===0&&!game.triggerRequest&&!game.orderRequest?ACTIVE.filter(id=>game.relicOptions(id).length):[];
 const renderOptions=(id,picks=[])=>{
  let options=game.relicOptions(id);
  if(id==='twinDial'&&picks.length)options=options.filter(x=>x!==picks[0]);
  if(id==='lastBell'&&picks[0]==='recycle'){
   const used=game.exiled.find(x=>x.id===picks[1]);
   options=game.exiled.filter(x=>x.owner===0&&x.key!==used?.key).map(x=>x.id);
  }
  const hint=id==='twinDial'?(picks.length?tr('选要加快的牌','Choose the card to speed up'):tr('选要延后的牌','Choose the card to delay')):tr('选择目标或效果','Choose a target or effect');
  content.innerHTML=`<section><h3>${esc(name(id))}</h3><p>${esc(hint)}</p><div class="relic-picks">${options.map((option,i)=>`<button data-relic-pick="${i}">${esc(label(option))}</button>`).join('')}</div><button data-relic-back>${tr('返回','Back')}</button></section>`;
  content.onclick=event=>{
   const b=event.target.closest('button');
   if(b?.hasAttribute('data-relic-back')){list();return;}
   if(b?.dataset.relicPick===undefined)return;
   const next=[...picks,options[Number(b.dataset.relicPick)]];
   if(id==='twinDial'&&next.length===1||id==='lastBell'&&next[0]==='recycle'&&next.length<3){renderOptions(id,next);return;}
   const current=game;
   if(!planning)current.running=true;
   const result=issue('useRelic',0,id,...next);
   if(!planning)current.running=false;
   if(result){dialog.close();render();}
   else{list();notice(tr('当前目标或时机已改变。','That target or timing is no longer valid.'));}
  };
 };
 function list(){
  const ids=available();
  const mark=side===0&&game.relicDocket;
  content.onclick=event=>{
   const id=event.target.closest('[data-use-relic]')?.dataset.useRelic;
   if(id)renderOptions(id);
  };
  content.innerHTML=(ids.length?`<section><h3>${tr('现在可用','Available now')}</h3><div class="relic-picks">${ids.map(id=>`<button data-use-relic="${id}">${esc(name(id))}</button>`).join('')}</div></section>`:'')+
   (mark?`<section><p>${tr('已秘密标记','Privately marked')}`+' · '+esc(game.c.cards[mark.key].short)+'</p></section>':'')+
   (game.relics||[]).map(id=>{
    const data=WorldwalkerRelics.DATA[id];
    return `<section><h3>${data.icon} ${esc(name(id))}</h3><p>${esc(en?data.english:data.text)}</p></section>`;
   }).join('');
 }
 button.onclick=()=>{open();list();};
 const base=render;
 render=function(){
  base();
  const ids=available();
  const mark=side===0&&game.relicDocket;
  button.textContent=tr('旅程遗物','Run relics')+(ids.length?` · ${ids.length}`:mark?' ◉':'');
  if(planning||dialog.open||!game.running)return;
  const reaction=ids.find(id=>id==='gapWhistle'||id==='lockBox');
  if(!reaction)return;
  const signature=reaction==='gapWhistle'?
   game.events.find(e=>e.owner===1&&e.target.owner===0&&e.target.id==='hero')?.id:game.relicLockOffer.ids.join(',');
  if(game.relicReactionShown?.[reaction]===signature)return;
  (game.relicReactionShown??={})[reaction]=signature;
  button.onclick();
  renderOptions(reaction);
 };
})();
