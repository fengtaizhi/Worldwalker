(function(root){'use strict';
// Presentation only: consumes immutable hit receipts, never changes game clocks or RNG.
class CombatFX{
 constructor(){
  this.layer=document.createElement('div');this.layer.className='combat-layer';this.layer.setAttribute('aria-hidden','true');document.body.append(this.layer);
  this.canvas=document.createElement('canvas');this.layer.append(this.canvas);this.ctx=this.canvas.getContext('2d');
  this.sprites=new Map();this.impacts=[];this.anchors=new Map();this.seen=new Set();this.hidden=[];this.clock=0;this.last=0;this.game=null;
  this.reduced=root.matchMedia?.('(prefers-reduced-motion: reduce)');this.motion=!this.reduced?.matches;this.sound=true;this.volume=.35;
  try{const s=JSON.parse(localStorage.getItem('timepact-feedback')||'null');if(s){this.sound=s.sound!==false;this.motion=s.motion!==false&&!this.reduced?.matches;this.volume=Math.max(0,Math.min(1,Number(s.volume)||0));}}catch{}
  this.audio=null;this.lastSound=-10;this.setupControls();
  document.addEventListener('pointerdown',()=>this.unlock(),{passive:true});document.addEventListener('keydown',()=>this.unlock());
  document.addEventListener('visibilitychange',()=>{if(document.hidden){this.clear();if(this.audio)this.audio.suspend().catch(()=>{});}});
  this.reduced?.addEventListener?.('change',e=>{if(e.matches){this.motion=false;this.clear();this.labels();}});
 }
 setupControls(){const by=id=>document.getElementById(id);this.soundButton=by('fxSound');this.motionButton=by('fxMotion');this.volumeInput=by('fxVolume');
  if(this.soundButton)this.soundButton.onclick=()=>{this.sound=!this.sound;this.unlock();if(this.master)this.master.gain.value=this.sound?this.volume:0;this.save();};
  if(this.motionButton)this.motionButton.onclick=()=>{this.motion=!this.motion;this.clear();this.save();};
  if(this.volumeInput){this.volumeInput.value=Math.round(this.volume*100);this.volumeInput.oninput=()=>{this.volume=Number(this.volumeInput.value)/100;if(this.master)this.master.gain.value=this.sound?this.volume:0;this.save();};}this.labels();
 }
 labels(){if(this.soundButton){this.soundButton.textContent=this.sound?'音效 开':'音效 关';this.soundButton.setAttribute('aria-pressed',String(this.sound));}if(this.motionButton){this.motionButton.textContent=this.motion?'动效 标准':'动效 简化';this.motionButton.setAttribute('aria-pressed',String(this.motion));}}
 save(){this.labels();try{localStorage.setItem('timepact-feedback',JSON.stringify({sound:this.sound,motion:this.motion,volume:this.volume}));}catch{}}
 unlock(){if(!this.sound)return;try{if(!this.audio){const A=root.AudioContext||root.webkitAudioContext;if(!A)return;this.audio=new A();this.master=this.audio.createGain();this.master.gain.value=this.volume;const limiter=this.audio.createDynamicsCompressor();limiter.threshold.value=-16;limiter.ratio.value=8;this.master.connect(limiter);limiter.connect(this.audio.destination);}if(this.audio.state==='suspended')this.audio.resume().catch(()=>{});}catch{}}
 hitSound(power){const a=this.audio;if(!this.sound||!a||a.state!=='running'||a.currentTime-this.lastSound<.055)return;this.lastSound=a.currentTime;const t=a.currentTime,heavy=power>=5,duration=heavy?.28:.14;
  const osc=a.createOscillator(),gain=a.createGain();osc.type='sine';osc.frequency.setValueAtTime(heavy?105:180,t);osc.frequency.exponentialRampToValueAtTime(heavy?38:65,t+duration);gain.gain.setValueAtTime(heavy?.6:.32,t);gain.gain.exponentialRampToValueAtTime(.001,t+duration);osc.connect(gain);gain.connect(this.master);osc.start(t);osc.stop(t+duration);osc.onended=()=>{osc.disconnect();gain.disconnect();};
  const size=Math.ceil(a.sampleRate*duration),buffer=a.createBuffer(1,size,a.sampleRate),samples=buffer.getChannelData(0);let seed=9317;for(let i=0;i<size;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;samples[i]=(seed/4294967296*2-1)*Math.pow(1-i/size,2);}
  const noise=a.createBufferSource(),filter=a.createBiquadFilter(),ng=a.createGain();noise.buffer=buffer;filter.type='lowpass';filter.frequency.value=heavy?1400:2600;ng.gain.value=heavy?.36:.17;noise.connect(filter);filter.connect(ng);ng.connect(this.master);noise.start(t);noise.onended=()=>{noise.disconnect();filter.disconnect();ng.disconnect();};
 }
 clear(){for(const s of this.sprites.values())s.el.remove();this.sprites.clear();this.impacts=[];for(const el of this.hidden)el.style.visibility='';this.hidden=[];const mat=document.querySelector('.duelmat');if(mat)mat.style.transform='';if(this.ctx)this.ctx.clearRect(0,0,this.width||0,this.height||0);}
 anchor(ref){return this.anchors.get(ref.owner+':'+ref.id);}
 before(game){if(this.game!==game){this.clear();this.game=game;this.seen.clear();this.anchors.clear();}
  for(const el of this.hidden)el.style.visibility='';this.hidden=[];
  const mat=document.querySelector('.duelmat');if(mat)mat.style.transform='';
  this.anchors.clear();for(const o of [0,1]){const hero=document.getElementById('hero'+o);this.cache(o,'hero',hero);for(const u of game.p[o].board.filter(Boolean))this.cache(o,u.id,document.querySelector('[data-unit="'+u.id+'"]'));}
 }
 cache(o,id,el){if(!el)return;const r=el.getBoundingClientRect();if(r.width>0&&r.height>0)this.anchors.set(o+':'+id,{el,x:r.left+r.width/2,y:r.top+r.height/2,w:r.width,h:r.height});}
 sprite(id,source,target){const a=this.anchor(source),b=this.anchor(target);if(!a||!b)return null;const el=a.el.cloneNode(true);el.removeAttribute('id');el.removeAttribute('data-unit');el.removeAttribute('data-owner');el.classList.add('combat-card');el.style.visibility='visible';el.style.width=a.w+'px';el.style.height=a.h+'px';el.style.margin='0';el.style.position='absolute';el.style.left='0';el.style.top='0';this.layer.append(el);const s={el,source,target,a,b,hit:null};this.sprites.set(id,s);return s;}
 frame(game,stamp){const delta=this.last?Math.min(.1,(stamp-this.last)/1000):0;this.last=stamp;if(game.running||game.ended)this.clock+=delta;
  const w=root.innerWidth,h=root.innerHeight,dpr=Math.min(2,root.devicePixelRatio||1);if(this.width!==w||this.height!==h||this.dpr!==dpr){this.width=w;this.height=h;this.dpr=dpr;this.canvas.width=w*dpr;this.canvas.height=h*dpr;this.canvas.style.width=w+'px';this.canvas.style.height=h+'px';this.ctx?.setTransform(dpr,0,0,dpr,0,0);}
  if(document.hidden)return;
  const receipts=game.combatHits||[];for(const hit of receipts){if(this.seen.has(hit.id))continue;this.seen.add(hit.id);const b=this.anchor(hit.target);if(!b)continue;let s=this.sprites.get(hit.id);if(this.motion&&!s)s=this.sprite(hit.id,hit.source,hit.target);if(s){s.b=b;s.target=hit.target;s.hit=this.clock;}this.impacts.push({x:b.x,y:b.y,born:this.clock,power:hit.damage,id:hit.id});this.hitSound(hit.damage);}
  // Bound memory even in very long AI sessions.
  const liveIds=new Set(receipts.map(x=>x.id));for(const id of this.seen)if(!liveIds.has(id))this.seen.delete(id);
  if(this.motion)for(const e of game.events){if(e.at-game.now>.20)continue;let s=this.sprites.get(e.id)||this.sprite(e.id,e.source,e.target);if(s){s.target=e.target;s.b=this.anchor(e.target)||s.b;}}
  for(const[id,s]of this.sprites){const e=game.events.find(x=>x.id===id);let k,scale=1;
   if(s.hit!==null){const age=this.clock-s.hit;if(age>.24){s.el.remove();this.sprites.delete(id);continue;}k=1-Math.pow(Math.min(1,age/.24),.65);scale=1+.08*(1-age/.24);}
   else if(e){const p=Math.max(0,Math.min(1,1-(e.at-game.now)/.20));k=p<.25?-.055*Math.sin(p/.25*Math.PI):Math.pow((p-.25)/.75,2);scale=1+.09*Math.sin(p*Math.PI);}
   else{s.el.remove();this.sprites.delete(id);continue;}
   const a=this.anchor(s.source);if(a){s.a=a;const live=document.querySelector('[data-unit="'+s.source.id+'"]');if(live){live.style.visibility='hidden';this.hidden.push(live);}}else if(s.hit!==null)s.el.style.opacity=String(Math.max(0,1-(this.clock-s.hit)/.24));const x=s.a.x+(s.b.x-s.a.x)*k-s.a.w/2,y=s.a.y+(s.b.y-s.a.y)*k-s.a.h/2;s.el.style.transform=`translate(${x}px,${y}px) scale(${scale}) rotate(${Math.sin(k*Math.PI)*4}deg)`;
  }
  this.draw();
 }
 draw(){const c=this.ctx;if(!c)return;c.clearRect(0,0,this.width,this.height);this.impacts=this.impacts.filter(i=>this.clock-i.born<1.1);let shake=0;
  for(const i of this.impacts){const age=this.clock-i.born,p=age/.45,heavy=i.power>=5,r=heavy?54:30;
   if(this.motion){if(heavy&&age<.9){c.save();c.translate(i.x,i.y);c.scale(1,.38);c.globalAlpha=.5*(1-age/.9);c.fillStyle='#17120e';c.strokeStyle='#9c7956';c.lineWidth=3;c.beginPath();c.ellipse(0,0,31,22,0,0,Math.PI*2);c.fill();c.stroke();c.restore();}
    if(p<1){c.globalAlpha=(1-p)*.8;c.strokeStyle=heavy?'#ffd59b':'#fff0cf';c.lineWidth=(1-p)*4;c.beginPath();c.arc(i.x,i.y,8+r*p,0,Math.PI*2);c.stroke();
     for(let n=0;n<(heavy?12:6);n++){const a=n*2.399+i.id,reach=(heavy?65:35)*p;const x=i.x+Math.cos(a)*reach,y=i.y+Math.sin(a)*reach*.65+18*p*p;c.fillStyle=n%2?'#a58c70':'#e2c59b';c.globalAlpha=(1-p)*.65;c.beginPath();c.arc(x,y,(heavy?5:3)*(1-p)+1,0,Math.PI*2);c.fill();}}
    if(age<.16)shake=Math.max(shake,(heavy?4:1.4)*(1-age/.16));
   }
   c.globalAlpha=Math.min(1,(1.1-age)*3);c.font=`bold ${heavy?32:25}px sans-serif`;c.textAlign='center';c.lineWidth=4;c.strokeStyle='#261414';c.fillStyle=heavy?'#ffd394':'#fff3dc';const y=i.y-15-(this.motion?age*34:0);c.strokeText('−'+i.power,i.x,y);c.fillText('−'+i.power,i.x,y);c.globalAlpha=1;
  }
  const mat=document.querySelector('.duelmat');if(mat)mat.style.transform=shake?`translate(${Math.sin(this.clock*110)*shake}px,${Math.cos(this.clock*137)*shake*.6}px)`:'';
 }
}
root.TimePactFX=CombatFX;
})(typeof window!=='undefined'?window:globalThis);
