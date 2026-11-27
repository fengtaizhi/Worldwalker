from pathlib import Path
import re
p=Path('work/adventure/index.html');s=p.read_text(encoding='utf-8')
s=re.sub(r'<div class="map-title">.*?</span></div>','',s)
s=re.sub(r'<footer>.*?</footer>','',s)
p.write_text(s,encoding='utf-8')
p=Path('work/adventure/adventure.js');s=p.read_text(encoding='utf-8')
start=s.index("let terrain=''");end=s.index('\nconst paths=',start)
s=s[:start]+'''const terrain='<image href="chapter-one-map.png" x="0" y="0" width="1550" height="650" preserveAspectRatio="none"/>';'''+s[end:]
s=s.replace("terrain+'<text x=\"520\" y=\"610\" class=\"map-whisper\">烬土 · 雪线 · 树影</text>'+paths",'terrain+paths')
s=s.replace("terrain+paths+", "terrain+paths.replaceAll('class=\"route\"','class=\"route-halo\"')+paths+")
p.write_text(s,encoding='utf-8')
p=Path('work/adventure/campaign.js');s=p.read_text(encoding='utf-8')
coords={'ash':(180,160),'well':(355,430),'cache':(270,565),'embers':(145,350),'zealot':(205,65),'loom':(435,230),'patrol':(605,170),'trader':(860,510),'patrol2':(660,335),'spring':(990,85),'armory':(985,560),'captain':(865,100),'weave':(1320,515),'inquiry':(1280,330),'bazaar':(1390,350),'inquiry2':(1475,415),'sanctum':(1425,550),'core':(1440,100)}
for key,(x,y) in coords.items():
 s=re.sub(r"(\['"+key+r"','[^']*','[^']*',)\d+,\d+,",lambda m:m[1]+f'{x},{y},',s)
p.write_text(s,encoding='utf-8')
p=Path('work/adventure/adventure.css');s=p.read_text(encoding='utf-8')
s+='''
/* Illustrated parchment map: navigation overlays remain independent of the artwork. */
.map-panel{align-self:start;border:3px solid #a88c61;background:#cdb78f;box-shadow:0 14px 36px #0005;}
.map-scroll{display:block;overflow:auto;line-height:0;}
#map{display:block;min-width:1000px;width:100%;height:auto;min-height:0;aspect-ratio:1550/650;}
.route-halo{fill:none;stroke:#f4e3bd;stroke-width:7;stroke-dasharray:5 7;opacity:.88;}
.route{stroke:#3c3429;stroke-width:2.5;opacity:.95;}
.node .label{stroke:#f1dfb9;stroke-width:5px;stroke-linejoin:round;fill:#30271c;font-size:14px;}
.node circle{filter:drop-shadow(0 3px 4px #0008);}
.node.inactive{opacity:.6;}
@media(max-width:900px){.map-scroll{max-height:none;}}
'''
p.write_text(s,encoding='utf-8')
