from pathlib import Path
for folder in ['time-pact-realtime','time-pact-turnbased']:
 p=Path('work')/folder
 f=p/'dist/engine.js';s=f.read_text(encoding='utf-8').replace('this.effects=[];this.choices=[];', 'this.effects=[];this.searchResults=[];this.choices=[];')
 start=s.index('search(o,key){');end=s.index('\nusage(',start)
 s=s[:start]+'''search(o,key,source='双相调律',preferredId){const p=this.p[o];let i=preferredId===undefined?-1:p.deck.findIndex(u=>u.id===preferredId);if(i<0)i=p.deck.findIndex(u=>u.key===key);const result={time:this.now,owner:o,source,key,id:null,outcome:'missing'};if(i<0){this.log(p.name+'「'+source+'」检索失败：卡组没有「'+this.c.cards[key].short+'」');}else{const u=p.deck.splice(i,1)[0];result.id=u.id;if(p.hand.length<this.c.handLimit){p.hand.push(u);result.outcome='hand';this.log(p.name+'「'+source+'」检索成功：「'+this.c.cards[u.key].short+'」加入手牌');}else{result.outcome='overflow';this.log(p.name+'「'+source+'」检索「'+this.c.cards[u.key].short+'」，手牌已满，送入墓地');this.sendGrave(u);}}this.searchResults.push(result);return result;}
''' +s[end:]
 s=s.replace("this.activate(u,c.code,{value,deckId:value});", "this.activate(u,c.code,{value,deckId:value,deckKey:this.p[o].deck.find(x=>x.id===value)?.key});")
 old="case'sacrifice2':case'rebirth2':{const p=this.p[o],i=p.deck.findIndex(x=>x.id===d.deckId);if(i>=0){const x=p.deck.splice(i,1)[0];if(p.hand.length<this.c.handLimit)p.hand.push(x);else this.sendGrave(x);}break;}"
 new="case'sacrifice2':case'rebirth2':{const key=d.deckKey||this.p[o].deck.find(x=>x.id===d.deckId)?.key;if(key)this.search(o,key,this.c.cards[e.key].short,d.deckId);break;}"
 assert old in s;s=s.replace(old,new).replace('metrics:this.metrics,log:this.history','metrics:this.metrics,searchResults:this.searchResults,log:this.history')
 f.write_text(s,encoding='utf-8')
 f=p/'dist/index.html';s=f.read_text(encoding='utf-8').replace('<div class="handhead">','<section class="searchHistory"><b>卡组检索记录</b><div id="searchResults"></div></section><div class="handhead">');f.write_text(s,encoding='utf-8')
 f=p/'dist/app.js';s=f.read_text(encoding='utf-8')
 s=s.replace("let previewKey='imp'", "const chosenSearch=new Map();let previewKey='imp'")
 s=s.replace("function renderEffects(){", "function renderEffects(){\n $('searchResults').innerHTML=game.searchResults.length?game.searchResults.slice(-6).reverse().map(r=>`<div class=\"searchResult ${r.outcome}\"><time>${r.time.toFixed(1)}s</time> ${game.p[r.owner].name} · ${r.source} → <b>${game.c.cards[r.key].short}</b> <span>${r.outcome==='hand'?'已加入手牌':r.outcome==='overflow'?'手牌已满 → 墓地':'检索失败：卡组已无此牌'}</span></div>`).join(''):'<span class=\"quiet\">成功、满手送墓或卡组无目标都会显示在这里；牌被打出后记录仍保留。</span>';\n")
 # Preserve dropdown selections when reactive panels rebuild.
 s=s.replace("if(!pressing&&key!==panelKey){panelKey=key;", "if(!pressing&&key!==panelKey){document.querySelectorAll('#choices select').forEach(el=>chosenSearch.set(+el.id.replace('choiceTarget',''),+el.value));panelKey=key;")
 s=s.replace("<option value=\"${x.value}\">${x.label}", "<option value=\"${x.value}\" ${chosenSearch.get(c.id)===x.value?'selected':''}>${x.label}")
 s=s.replace("</select><button data-choice=\"${c.id}\"", "</select>${['sacrifice2','rebirth2'].includes(c.code)?`<div class=\"searchPicker\">${[...new Map(game.choiceOptions(c).map(x=>[game.p[c.owner].deck.find(u=>u.id===x.value)?.key,x])).values()].map(x=>`<button class=\"searchPick\" data-pick=\"${x.value}\" data-pickchoice=\"${c.id}\" ${game.c.aiVsAi?'disabled':''}>${x.label}</button>`).join('')}</div>`:''}<button data-choice=\"${c.id}\"")
 s=s.replace("if(b.dataset.choice){const id=", "if(b.dataset.pick){const id=+b.dataset.pickchoice;chosenSearch.set(id,+b.dataset.pick);$('choiceTarget'+id).value=b.dataset.pick;notice('已选择检索目标，点击「发动」确认。');return;}if(b.dataset.choice){const id=")
 f.write_text(s,encoding='utf-8')
 f=p/'dist/style.css';s=f.read_text(encoding='utf-8')+'\n.searchHistory{margin:8px 0;padding:9px 12px;border:1px solid #385779;background:#0b192b;border-radius:6px;font-size:11px}.searchHistory>b{color:var(--gold)}#searchResults{max-height:125px;overflow:auto;margin-top:5px}.searchResult{padding:4px 0;color:#a6bed5}.searchResult b{color:var(--mint)}.searchResult time{font-variant-numeric:tabular-nums;color:#7c94ae}.searchResult span{margin-left:6px;color:var(--gold)}.searchResult.missing span,.searchResult.overflow span{color:var(--red)}.searchPicker{grid-column:1/-1;display:flex;gap:4px;flex-wrap:wrap}.searchPick{font-size:10px;padding:5px 7px}\n';f.write_text(s,encoding='utf-8')
 f=p/'README.md';s=f.read_text(encoding='utf-8')+'''
## 检索反馈修正

献祭魔、转生魔的可选触发提供检索牌名按钮，也保留下拉选择；选择后点击发动。界面刷新保留尚有效的选择。双相调律仍自动检索两种指定刻印。

场地下方新增检索记录：显示来源、目标及「加入手牌／满手送墓／卡组无此牌」。AI 随即打出检索牌时，记录也保留。若所选实体卡在响应期间被抽走，优先取卡组里另一张同名牌；没有同名牌则明确提示失败，不改检索其他牌。检索记录包含在导出数据中。

墓地可选效果的发动规则未改；AI 控制的一方仍会自动选择发动，人类控制的一方仍可选择或放弃。
''';f.write_text(s,encoding='utf-8')
