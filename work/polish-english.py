from pathlib import Path
import json,re,base64,zipfile
d=Path('work/time-pact-simple-turnbased-en/dist')
for f in ['app.js','engine.js','index.html']:
 p=d/f;s=p.read_text(encoding='utf-8')
 replacements={
  'Dual  AI':'AI vs AI','dual  AI':'AI vs AI','Dual AI':'AI vs AI',
  'UNIT / Monster':'MONSTER','SPELL / Spell':'SPELL','Snowline · Beat':'Snowline · Beatdown',
  "'Turn  '+game.turn+'  turn · '":"'Turn '+game.turn+' · '",
  "'Turn  '+u.turn+'  turn · '":"'Turn '+u.turn+' · '",
  '${p.name}Hero':'${p.owner===0?"Your":"Enemy"} Hero',
  "game.p[side].name+'Hand'":"(side===0?'Your':'Enemy')+' Hand'",
  "game.p[r.owner].name+'Hero'":"(r.owner===0?'Your':'Enemy')+' Hero'",
  "game.p[t.owner].name+'Hero'":"(t.owner===0?'Your':'Enemy')+' Hero'",
  'Please start or  / resume the match.':'Please start or resume the match.',
  'Changed viewing / /control side':'Changed viewing / control side',
  'No pending arrival /  / graveyard triggers.':'No pending arrival or graveyard triggers.',
  'Delay deployment3s':'Delay deployment by 3s','with delay2s':'with 2s delay',
  'Runaway Embers③':'Runaway Embers ③','Shieldbearer①':'Shieldbearer ①','Rekindle②':'Rekindle ②',
  "Send to grave${":"Send to grave → ${",
  "' activated; costs paid.'":"'Effect activated; costs paid.'",
  "'My '+(o?'Enemy ':'You')+'Deck'":"(o?'Enemy':'My')+' Deck'",
  "'Saved '+name+'”,  and assigned to '+(deckAssignSide?'Enemy ':'You')+' deck.":"'Saved “'+name+'” and assigned to '+(deckAssignSide?'the enemy':'your')+' deck.",
  "'Choose an empty friendly slot for '":"'Choose an empty friendly slot for “'",
  "'Choose a highlighted target for '":"'Choose a highlighted target for “'",
  "' gains '":"' gains “'","' places '":"' places “'","' activates '":"' activates “'","' resolves '":"' resolves “'",
  "'Search failed: deck contains no '":"'Search failed: deck contains no “'",
  "'Search succeeded: '":"'Search succeeded: “'","'Searching for '":"'Searching for “'",
  "'Recorder protects '":"'Recorder protects “'",
  "'① Search for Delay Seal'":"'① Search for Delay Edict'",
  "edict1:'① Delay Seal'":"edict1:'① Delay Edict'",
  "'Current match: '":"'Current match: '",
  'Card Stats & Copies · 30  types':'Card Stats & Copies · 32 types',
  ' (except dual- AI spectating)':' (except AI vs AI spectating)',
  'Worldwalker · Card Game Prototype':'Worldwalker · Simplified Turn-Based Prototype',
 }
 for a,b in replacements.items():s=s.replace(a,b)
 # Restore English spacing in concatenated dynamic labels.
 s=s.replace(".short+'Redeploy'",".short+' · Redeploy'")
 s=s.replace("label(t)+'Deployment","label(t)+' · Deployment").replace("label(a)+'Deployment","label(a)+' · Deployment")
 s=s.replace("'\\nFormer name: '+d.legacyName", "(d.legacyName?'\\nFormer name: '+d.legacyName:'')")
 p.write_text(s,encoding='utf-8')
# Preserve translated flavour text in the inspector.
lores='''hell|The ritual is over. Its untamed embers still search for a way out.
imp|His first lesson was to leave every flame a way to retreat.
echo|Delaying collapse does not erase its cost.
ember|When the inscription ignites, even an unfinished ritual must answer.
furnace|Every failed ritual leaves an echo that can burn again.
amulet|It anchors only the moments before life fades.
ritual|One inscription: one end kindles, the other delays the dying flame.
sacrifice|The sword still burns, though its bearer has fallen.
rebirth|He leaves his final stabilising pattern in another person’s chest.
demon|When the ritual weapon can bear no further release, he becomes its vessel.
guard|The shield has burned white. The oath still holds.
recall|What returns is an ember ready to be inscribed anew, not an untouched yesterday.
vanguard|First the snow hides the footprints, then the road.
bulwark|Until the relief horn sounds, no one behind the shield is left to the storm.
medic|First he asks whether the wounded can walk, then how deep the wound is.
veteran|Recruits remember the charge. He remembers those who returned.
breaker|The ritual blade opens a breach; the soldiers behind him find a path.
relief|Those relieved are the reserve for the next advance.
patrol|Even an unfinished spell leaves traces in the air.
scribe|He adds a stroke to the spell’s structure instead of arguing with its caster.
rewinder|Make a completed structure face its most vulnerable moment again.
edict|Permission granted. But not yet.
reprieve|The judgment stands. Its place in the sequence has changed.
arbiter|His records count the rituals left unfinished, not those who vanished.
delaynote|The seal need only delay one step beyond the final bell.
ceasefire|The blade moves forward, but its moment of arrival stays beyond the veil.
borrowed|Three borrowed breaths must eventually be repaid by another spell.
archive|Failed spells never enter the battle report. They enter his records.
seal|An intact seal delays action; even its broken traces can still bind.
recorder|His ruler marks the things that almost came to pass.'''
p=d/'engine.js';s=p.read_text(encoding='utf-8');start=s.index('const CARDS=')+len('const CARDS=');end=s.index(';\nconst DECK_COUNTS=')
cards=json.loads(s[start:end])
for row in lores.splitlines():
 key,lore=row.split('|',1);cards[key]['lore']=lore
s=s[:start]+json.dumps(cards,ensure_ascii=False)+s[end:];p.write_text(s,encoding='utf-8')
css=d/'style.css';s=css.read_text(encoding='utf-8')+'''
/* English names and labels need more horizontal room. */
.header-caption{display:none}.brand{min-width:205px}.brand h1 small{font-size:10px;letter-spacing:.3px}.toolbar{gap:5px;min-width:0}.toolbar button,.audio-menu summary{font-size:11px;padding:7px 9px}
.card h3{white-space:normal;font-size:10px;line-height:13px;height:26px;margin-bottom:3px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}.cardArt{height:calc(100% - 64px)}
.slot h3{white-space:normal;line-height:12px;height:25px;font-size:10px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}.previewTitle{white-space:normal;line-height:1.25;min-height:34px;font-size:15px}.previewStats{flex-wrap:wrap;gap:4px}.fullName{font-size:18px}.fullEffect,.cardText{line-height:1.6}
.slot .status{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.effectRow{flex-wrap:wrap}.effectRow select,.effectRow button{max-width:100%;white-space:normal}.field{gap:8px}.field input{flex-shrink:0}.turnbar strong{font-size:10px}.hero small{font-size:8px}.handhead span{font-size:9px}.chain-row{overflow-wrap:anywhere}
@media(max-width:1100px){.brand h1{font-size:19px}.toolbar>button,.audio-menu summary{font-size:9px;padding:6px}.brand{min-width:180px}.slot h3{font-size:9px}}
''';css.write_text(s,encoding='utf-8')
