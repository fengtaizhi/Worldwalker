from pathlib import Path
d=Path('work/time-pact-simple-turnbased-en/dist')
replacements={
 'Opening Turn53 Damage Route':'Opening Turn · 53 Damage Route',
 '③、Oathkeeper':'③, Oathkeeper',
 'Placement＝deployment begins; Arrival＝a monster finishes its countdown.':'Placement = deployment begins; Arrival = a monster finishes its countdown.',
 '</strong>During':'</strong> During', '</strong>If':'</strong> If',
 '/Queued|Activated/':'/Queued|Activated/i',
 "'Turn  '+game.turn+' Turn start:":"'Turn '+game.turn+' — Turn start:",
 "'Turn  '+this.turn+' Turn ended":"'Turn '+this.turn+' ended",
 "'Turn  '+this.turn+'  turn · '":"'Turn '+this.turn+' · '",
 "error:'Turn '+(i+1)":"error:'Planned action '+(i+1)",
 "this.error='Turn  '+(this.index+1)+'  step: '":"this.error='Step '+(this.index+1)+': '",
 "this.log(p.name+'“'+source+'”Search failed: deck contains no '+this.c.cards[key].short+'”')":"this.log(p.name+' · '+source+': search failed; deck contains no '+this.c.cards[key].short)",
 "this.log(p.name+'“'+source+'”Search succeeded: '+this.c.cards[u.key].short+'” added to hand')":"this.log(p.name+' · '+source+': '+this.c.cards[u.key].short+' added to hand')",
 "this.log(p.name+'“'+source+'”Searching for '+this.c.cards[u.key].short+'”, Hand full: sent to graveyard')":"this.log(p.name+' · '+source+': '+this.c.cards[u.key].short+' sent to graveyard (hand full)')",
 "this.log(this.p[o].name+'“'+d.short+'”Return to hand')":"this.log(this.p[o].name+' · '+d.short+' returned to hand')",
 "'Your monsters sent to grave this turn ":"'Monsters sent to grave this turn (you : opponent) ",
 '`Your monsters sent to grave this turn ':'`Monsters sent to grave this turn (you : opponent) ',
}
for f in ['index.html','engine.js','app.js']:
 p=d/f;s=p.read_text(encoding='utf-8')
 for old,new in replacements.items():s=s.replace(old,new)
 p.write_text(s,encoding='utf-8')
