(function(){
const b=document.createElement('button');b.id='battleRelics';b.textContent=APP_LANGUAGE==='en'?'Run relics':'旅程遗物';document.querySelector('.toolbar').prepend(b);
const d=document.createElement('dialog');d.id='battleRelicDialog';d.innerHTML='<div class="relic-content"></div><button class="relic-close">'+(APP_LANGUAGE==='en'?'Close':'关闭')+'</button>';document.body.append(d);let resume=false;
b.onclick=()=>{resume=game.running;game.running=false;const en=APP_LANGUAGE==='en';d.querySelector('.relic-content').innerHTML=(game.relics||[]).map(k=>{const r=WorldwalkerRelics.DATA[k];return '<section><h3>'+r.icon+' '+(en?r.en:r.name)+'</h3><p>'+(en?r.english:r.text)+'</p></section>';}).join('')||'<p>'+(en?'No campaign relics in this battle.':'当前对局没有战役遗物。')+'</p>';d.showModal();};
d.querySelector('button').onclick=()=>d.close();d.addEventListener('close',()=>{if(resume&&!game.ended&&!planning&&!game.triggerRequest&&!game.orderRequest)game.running=true;last=performance.now();});
})();
