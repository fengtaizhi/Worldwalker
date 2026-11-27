from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
from lxml import etree as E
import hashlib

root=Path(__file__).resolve().parent.parent
src=Path('C:/Users/30639/Downloads/Advanced Practice Personal Brief.docx')
out=root/'outputs/Advanced Practice Personal Brief - Card Game Proposal.docx'
ns={'w':'http://schemas.openxmlformats.org/wordprocessingml/2006/main'}
def q(t):return '{'+ns['w']+'}'+t
content=[[
"I will independently design and develop a two-player digital card battle game. Players take turns placing monster and spell cards on a board, using attacks and card effects to reduce their opponent's health to zero. Instead of paying mana, cards must complete a deployment countdown before their main effects become available.",
"Multiple cards can deploy simultaneously. For example, cards requiring 10 and 15 seconds, placed together, complete after 10 and 15 seconds respectively, rather than costing 25 seconds. Players can think and place other cards while deployment continues, or use effects to accelerate or delay deployment. Limited turn time and board space require decisions about what to play and when. Cards still deploying at the end of the turn are removed from the game."
],[
"Design focus: Explore whether deployment time can fulfil the limiting role of conventional card costs while player thinking, actions and deployment share the same passage of time. The core mechanics are parallel deployment, card combinations and timing decisions, rather than deducting each card's duration from a shared time bank.",
"Development: Build a browser-based prototype for early testing, then develop the game further in Godot. The initial scope is local two-player play, fixed decks and approximately 12 card types. Starting parameters are 30 health per player, seven board slots per side and 60-second turns, subject to testing. Implement drawing, deployment, acceleration and delay, monster combat, spell effects, removal of unfinished cards at turn end, and win conditions.",
"Research and testing: Review relevant games and academic literature on card resources and game time. Test whether players understand deployment, choose different card sequences and find acceleration or delay strategically useful. Investigate whether immediately playing all available cards is consistently the best option, and collect feedback on waiting and time pressure. Revise the mechanics and record the reasons for changes.",
"Proposed outputs: A playable prototype, rules and card specifications, research notes, and playtest and iteration records. Maintain a development log to support an independently written individual reflective report, following the module assessment requirements."
]]
source_hash=hashlib.sha256(src.read_bytes()).hexdigest()
with ZipFile(src) as z:parts={n:z.read(n) for n in z.namelist()}
r=E.fromstring(parts['word/document.xml']);rows=r.find('w:body/w:tbl',ns).findall('w:tr',ns)
assert len(rows)==5
for idx,paras in zip([2,4],content):
 cell=rows[idx].find('w:tc',ns)
 for p in cell.findall('w:p',ns):cell.remove(p)
 for text in paras:
  p=E.SubElement(cell,q('p'));pr=E.SubElement(p,q('pPr'))
  E.SubElement(pr,q('spacing'),{q('after'):'100',q('line'):'240',q('lineRule'):'auto'})
  run=E.SubElement(p,q('r'));E.SubElement(run,q('t')).text=text
parts['word/document.xml']=E.tostring(r,encoding='utf-8',xml_declaration=True,standalone=True)
with ZipFile(out,'w',ZIP_DEFLATED) as z:
 for n,b in parts.items():z.writestr(n,b)
with ZipFile(src) as a,ZipFile(out) as b:
 assert b.testzip() is None
 assert [n for n in a.namelist() if a.read(n)!=b.read(n)]==['word/document.xml']
 old=E.fromstring(a.read('word/document.xml'));new=E.fromstring(b.read('word/document.xml'))
 for tree in [old,new]:
  rr=tree.find('w:body/w:tbl',ns).findall('w:tr',ns)
  for i in [2,4]:
   cc=rr[i].find('w:tc',ns)
   for pp in cc.findall('w:p',ns):cc.remove(pp)
 assert E.tostring(old)==E.tostring(new)
assert source_hash==hashlib.sha256(src.read_bytes()).hexdigest()
print(out)
print('Verified: two response cells filled; template and original preserved.')
