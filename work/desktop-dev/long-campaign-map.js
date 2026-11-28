const baseMap = map;
map = function () {
 baseMap();
 const svg = $('map');
 const second = run.chapter === 2;
 const longMap = second ? run.chapterTwo?.longMapVersion===1 : run.nodes?.some(node=>node.depth===29);
 const wide = longMap&&(second||run.crossRoutesVersion>=2);
 const extent = longMap ? (wide?[5900,1500]:[4650,1950]) : [1550,650];
 svg.classList.toggle('extended-map',!!longMap);
 svg.style.aspectRatio=extent.join(' / ');
 svg.setAttribute('viewBox','0 0 '+extent.join(' '));
 if(svg.dataset.mapScale)svg.style.setProperty('--campaign-map-base-width',extent[0]*Number(svg.dataset.mapScale)+'px');
 const terrain = $('campaignTerrain');
 terrain.setAttribute('width',extent[0]);
 terrain.setAttribute('height',extent[1]);
 terrain.setAttribute('preserveAspectRatio',wide?'xMidYMid slice':'none');
 if (!longMap||svg.parentElement.classList.contains('route-overview')) {
  delete svg.dataset.mapFocus;
  return;
 }
 const id = run.phase==='map' || run.phase==='relic'
  ? (run.frontier.includes(focus)?focus:run.frontier[0])
  : run.current;
 const marker=[...svg.querySelectorAll('[data-node]')].find(element=>element.dataset.node===id);
 const pane=svg.parentElement;
 const key=run.seed+':'+id;
 if(!marker||pane.clientWidth===0||svg.dataset.mapFocus===key) return;
 svg.dataset.mapFocus=key;
 const area=pane.getBoundingClientRect(), point=marker.getBoundingClientRect();
 pane.scrollLeft+=point.left+point.width/2-area.left-pane.clientWidth/2;
 pane.scrollTop+=point.top+point.height/2-area.top-pane.clientHeight/2;
};
