function campaignFaction(node){
 if(!['battle','elite','boss'].includes(node.type))return null;
 return {time:['烬契','烬','E'],beat:['雪线','雪','S'],spellcontrol:['树影','影','T'],
  arms:['武装','武','A'],warband:['兽脉','兽','B'],orbit:['星轨','轨','O'],tide:['潮位','潮','T']}[node.faction]||null;
}

function campaignWaypointLabel(node){
 if(C.routeEvents.events[node.routeEvent]?.forced)return '险路';
 const faction=campaignFaction(node);
 return faction?TYPE[node.type]+' · '+faction[0]:TYPE[node.type];
}

function spreadCampaignWaypoints(nodes,seed){
 if(!nodes.some(node=>node.depth===29)||nodes.some(node=>!Number.isInteger(node.depth)||node.depth<0||node.depth>29))return nodes;
 // Layout uses its own random stream so moving a marker never changes campaign rewards.
 let state=Math.imul(seed^(seed>>>16),0x9e3779b1)>>>0;
 const draw=()=>{
  state=(Math.imul(state,1664525)+1013904223)>>>0;
  return state/0x100000000;
 };
 const phase=draw()*2*Math.PI;
 const gaps=Array.from({length:29},()=>95+draw()*195);
 const scale=5660/gaps.reduce((total,gap)=>total+gap,0);
 const centers=[115];
 for(const gap of gaps)centers.push(centers.at(-1)+gap*scale);
 const points=nodes.map(node=>{
  const d=node.depth;
  const jitter=Math.min(gaps[d-1]??gaps[0],gaps[d]??gaps.at(-1))*scale*.29;
  const drift=275*Math.sin(d*.37+phase)+146*Math.sin(d*.87+phase*1.7);
  const spread=2.3+.4*Math.sin(d*.58-phase);
  return {...node,
   x:Math.round(centers[d]+jitter*(draw()*2-1)),
   y:(node.y-750)*spread+drift+(draw()-.5)*210
  };
 });
 const low=Math.min(...points.map(node=>node.y)),high=Math.max(...points.map(node=>node.y));
 const top=82,bottom=1400,placed=[];
 for(const node of points){
  const preferred=Math.round(top+(node.y-low)/(high-low)*(bottom-top));
  const exclusions=[];
  for(const other of placed){
   const gap=(node.type==='trail'?22:54)+(other.type==='trail'?22:54);
   const dx=node.x-other.x;
   if(Math.abs(dx)>=gap)continue;
   const dy=Math.ceil(Math.sqrt(gap*gap-dx*dx));
   exclusions.push([other.y-dy,other.y+dy]);
  }
  const choices=[preferred,top,bottom,...exclusions.flat()]
   .filter(y=>y>=top&&y<=bottom&&exclusions.every(([lo,hi])=>y<=lo||y>=hi));
  node.y=choices.sort((a,b)=>Math.abs(a-preferred)-Math.abs(b-preferred))[0]??preferred;
  placed.push(node);
 }
 return points;
}

function drawCampaignOverview(){
 const svg=$('map'),chapter=run.chapter===2?2:1;
 const chapterNodes=run.nodes.filter(node=>(node.chapter||1)===chapter);
 const wide=chapter===2?run.chapterTwo?.longMapVersion===1:run.crossRoutesVersion>=2;
 const nodes=wide?spreadCampaignWaypoints(chapterNodes,run.seed^(chapter===2?0x30ad6b09:0)):chapterNodes;
 const graph=new Map(nodes.map(node=>[node.id,node]));
 const visited=run.visited.filter(id=>graph.has(id));
 const reached=new Set([...visited,run.current]);
 const available=new Set(run.phase==='map'?run.frontier:[]);
 const route=[...visited];
 if(graph.has(run.current)&&!route.includes(run.current))route.push(run.current);
 const walked=new Map(route.slice(0,-1).map((id,index)=>[id,route[index+1]]));
 const possible=new Set(),queue=[...(run.phase==='map'||run.phase==='relic'?run.frontier:graph.get(run.current)?.next||[])];
 if(!['won','lost'].includes(run.phase)){
  for(const id of queue){
   if(possible.has(id)||!graph.has(id))continue;
   possible.add(id);
   queue.push(...graph.get(id).next);
  }
 }
 if(!$('campaignRoutes')){
  svg.innerHTML='<rect id="campaignTerrain" class="blank-parchment" width="1550" height="650"/>'+
   '<g id="campaignRoutes" aria-hidden="true"></g><g id="campaignMarkers"></g>';
 }
 const terrain=$('campaignTerrain');
 terrain.dataset.chapter=chapter;
 svg.setAttribute('aria-label','整章战役地图');
 svg.setAttribute('role','group');
 const current=run.phase==='map'?(available.has(focus)?focus:run.frontier[0]):run.current;
 const edges={passed:[],next:[],future:[],closed:[]};
 for(const from of nodes)for(const id of from.next){
  const to=graph.get(id);
  if(!to)continue;
  const style=walked.get(from.id)===id?'passed':available.has(id)&&from.id===run.current?'next':
   possible.has(from.id)&&possible.has(id)?'future':'closed';
  const dx=(to.x-from.x)*.38;
  edges[style].push(`<path class="route route-${style}${style==='future'?' route-preview':''}" d="M${from.x} ${from.y} C${from.x+dx} ${from.y} ${to.x-dx} ${to.y} ${to.x} ${to.y}"/>`);
 }
 $('campaignRoutes').innerHTML=['closed','future','passed','next'].map(key=>edges[key].join('')).join('');
 const en=document.documentElement.lang.startsWith('en');
 $('campaignMarkers').innerHTML=[...nodes.filter(node=>!available.has(node.id)),...nodes.filter(node=>available.has(node.id))].map(node=>{
  const {id,x,y,type}=node;
  const isAvailable=available.has(id),isVisited=visited.includes(id);
  const state=isAvailable?'available':isVisited?'visited':reached.has(id)?'current':possible.has(id)?'future':'closed';
  const eventName=C.routeEvents.events[node.routeEvent]?.name;
  const label=reached.has(id)?(eventName?.[en?1:0]||node.name):campaignWaypointLabel(node);
  const faction=campaignFaction(node);
  const forced=C.routeEvents.events[node.routeEvent]?.forced;
  const color=(faction?` faction-${node.faction}`:'')+(forced?' toll':'');
  const caption=(isAvailable?'可到达':isVisited?'已完成':state==='current'?'所在地点':state==='future'?'后续地点':'本次路线不可到达');
  const symbol=isVisited?'✓':forced?'!':ICON[type];
  return `<g class="node waypoint ${state}${id===current?' selected':''}${type==='trail'?' trail':''}${color}" data-node="${esc(id)}" data-kind="${esc(type)}" `+
   `${isAvailable?'tabindex="0" role="button"':'role="img"'} aria-label="${esc(label+' · '+caption)}">`+
   `<title>${esc(label+' · '+caption)}</title>`+
   (isAvailable?`<circle class="next-stop-ring" aria-hidden="true" cx="${x}" cy="${y}" r="65"/>`:'')+
   `<circle class="marker-disc" cx="${x}" cy="${y}" r="${type==='trail'?14:26}"/>`+
   `<text class="symbol" x="${x}" y="${y}">${symbol}</text>`+
   (faction&&!isVisited?`<text class="faction-mark" x="${x+18}" y="${y-17}">${en?faction[2]:faction[1]}</text>`:'')+
   `<text class="label" x="${x}" y="${y+49}">${esc(label)}</text></g>`;
 }).join('');
}

function initCampaignOverview({fixedScale=0}={}){
 const svg=$('map'),pane=svg.parentElement;
 if(fixedScale)svg.dataset.mapScale=fixedScale;
 pane.insertAdjacentHTML('beforebegin',`<div class="route-tools">
  <div class="route-zoom-controls">
   <button id="routeZoomOut" type="button" aria-label="缩小地图" disabled>−</button>
   <button id="routeZoom" type="button" aria-pressed="false">全图</button>
   <button id="routeZoomIn" type="button" aria-label="放大地图">+</button>
  </div>
  <span class="route-key"><b class="can-enter"></b>下一站 <b class="future-route"></b>后续路线 <b class="visited-route"></b>走过的路</span>
  <span class="route-key">${ICON.camp} 编组 · ${ICON.rest} 回复 · ${ICON.chest} 宝箱 · ${ICON.shop} 商店 · ${ICON.routeEvent} 路边事件 · ! 险路 · ${ICON.story} 剧情 · ${ICON.elite} 精英 · ${ICON.boss} 首领</span>
 </div>`);
 const button=$('routeZoom'),plus=$('routeZoomIn'),minus=$('routeZoomOut');
 const levels=fixedScale?[0,75,100,125,150]:[100,150,200,275,350,450];
 const closeUpLevel=fixedScale?levels.indexOf(100):levels.indexOf(275);
 let level=0;
 const zoom=next=>{
  if(next===level)return;
  const wasOverview=level===0;
  const x=(pane.scrollLeft+pane.clientWidth/2)/svg.clientWidth;
  const y=(pane.scrollTop+pane.clientHeight/2)/svg.clientHeight;
  level=next;
  pane.classList.toggle('route-overview',!level);
  button.setAttribute('aria-pressed',String(!!level));
  button.textContent=level?levels[level]+'%':'全图';
  plus.disabled=level===levels.length-1;
  minus.disabled=level===0;
  const width=fixedScale&&level
   ? `calc(var(--campaign-map-base-width) * ${levels[level]/100})`
   : levels[level]+'%';
  svg.style.setProperty('--chapter-map-width',width);
  if(wasOverview){
   delete svg.dataset.mapFocus;
   map();
  }else{
   pane.scrollLeft=x*svg.clientWidth-pane.clientWidth/2;
   pane.scrollTop=y*svg.clientHeight-pane.clientHeight/2;
  }
 };
 pane.classList.add('route-overview','chapter-route-pane');
 plus.onclick=()=>zoom(level+1);
 minus.onclick=()=>zoom(level-1);
 button.onclick=()=>zoom(level?0:closeUpLevel);
 let drag=null;
 pane.addEventListener('pointerdown',event=>{
  if(!level||event.pointerType!=='mouse'||event.button!==0||event.target.closest('[data-node]'))return;
  drag={id:event.pointerId,x:event.clientX,y:event.clientY,left:pane.scrollLeft,top:pane.scrollTop};
  pane.setPointerCapture(event.pointerId);
  pane.classList.add('panning');
 });
 pane.addEventListener('pointermove',event=>{
  if(drag?.id!==event.pointerId)return;
  pane.scrollLeft=drag.left+drag.x-event.clientX;
  pane.scrollTop=drag.top+drag.y-event.clientY;
 });
 pane.addEventListener('lostpointercapture',()=>{drag=null;pane.classList.remove('panning');});
 const setLanguage=window.setCampaignLanguage;
 window.setCampaignLanguage=lang=>{setLanguage(lang);map();};
 document.addEventListener('click',event=>{
  const id=event.target.closest('[data-locate-camp]')?.dataset.locateCamp;
  if(!id)return;
  if(!level)zoom(closeUpLevel);
  const marker=[...$('map').querySelectorAll('[data-node]')].find(element=>element.dataset.node===id);
  marker?.scrollIntoView({block:'nearest',inline:'center'});
  marker?.classList.add('located');
 });
 if(fixedScale)zoom(closeUpLevel);
}
