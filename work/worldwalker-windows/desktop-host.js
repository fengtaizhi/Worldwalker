(()=>{
 const send=(action,data={})=>window.ipc.postMessage(JSON.stringify({host:'worldwalker',action,...data}));
 window.WorldwalkerDesktop={
  suspend(){if(child&&!settings.open)openSettings();},
  exportBattleState(){
   let battle=null;
   if(mode!=='menu'&&child&&!child.closed&&child.document.body?.isConnected){
    // The battle engine lives in the same-origin game iframe.
    battle=child.eval(`(() => {
     if (typeof game === 'undefined') return null;
     const card = u => u && ({
      id:u.id,key:u.key,name:game.c.cards[u.key]?.short,kind:u.kind,state:u.state,
      attack:u.atk,health:u.hp,maxHealth:u.maxHp,shield:u.shield,
      charges:u.charges,rechargeAt:u.rechargeAt,readyAt:u.readyAt
     });
     return {
      time:game.now,turn:game.turn,activePlayer:game.active,turnEndsAt:game.turnEndsAt,
      drawInterval:game.c.drawInterval,running:game.running,result:game.result||null,
      campaignId:game.campaignId??null,matchSeconds:game.c.matchSeconds,
      players:game.p.map((p,i)=>({
       health:p.hp,maxHealth:p.maxHp,hand:i===0?p.hand.map(card):undefined,
       handCount:p.hand.length,remainingDeck:p.deck.length,board:p.board.map(card),
       grave:p.grave.map(card),exiled:game.exiled.filter(u=>u.owner===i).map(card)
      })),
      attacks:game.events,effects:game.effects.map(e=>({owner:e.owner,code:e.code,sourceId:e.sourceId,at:e.at})),
      choices:game.choices.filter(c=>c.owner===0).map(c=>({id:c.id,code:c.code,options:game.choiceOptions(c).map(o=>({value:o.value,label:o.label}))})),
      effectOrder:game.orderRequest,triggerChoice:game.triggerRequest,
      plannedActions:planning?.actions,log:game.history.slice(-12)
     };
    })()`);
   }
   send('battle-state',{snapshot:{version:1,mode,battle}});
  }
 };
 document.getElementById('exit').onclick=()=>{home();send('exit');};
 document.getElementById('fullScreen').onclick=()=>send('fullscreen');
 const hotkeys=w=>w.addEventListener('keydown',e=>{if(e.code==='F11'){e.preventDefault();send('fullscreen');}});
 hotkeys(window);
 const register=PlayerHost.register;PlayerHost.register=function(w){register.call(this,w);hotkeys(w);};
 document.addEventListener('visibilitychange',()=>{if(document.hidden)WorldwalkerDesktop.suspend();});
 document.addEventListener('contextmenu',e=>e.preventDefault());
 send('ready');
})();
