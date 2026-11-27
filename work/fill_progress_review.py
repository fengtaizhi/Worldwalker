from pathlib import Path
from zipfile import ZipFile,ZIP_DEFLATED
from lxml import etree as E
import hashlib

root=Path(__file__).resolve().parent.parent
src=Path('C:/Users/30639/Downloads/Progress Review 1 Advanced Practice.docx')
out=root/'outputs/Progress Review 1 - Time Card Game.docx'
ns={'w':'http://schemas.openxmlformats.org/wordprocessingml/2006/main'}
content={
'2068459757':"My project is to design a two-player digital card battle game in which deployment time replaces a separate mana cost. Cards can deploy simultaneously while the player continues thinking and acting. For example, cards with 10- and 15-second deployment times finish independently, rather than costing 25 seconds in total. Players use monsters and spells to reduce the opponent's health to zero, while managing turn time, board space, acceleration and delay. My planned tasks are to research relevant games and literature, refine the rules, test an early browser prototype, develop the game further in Godot, and document design decisions and playtest findings.",
'1630289815':"I have clarified my core design intention: parallel deployment is deliberate, and the project explores time as an alternative to conventional card costs. My initial ideas have been organised into a project brief and card specifications with AI assistance. An AI-assisted browser prototype has been produced from the concept, with 12 card types, deployment timers, combat and drag interactions. Automated rule checks have passed, although browser interaction checks and player testing remain outstanding. Initial literature searches have identified relevant work on game resources, temporal frameworks and card-game balance. These provide a starting point for further reading rather than a completed literature review.",
'-1659678368':"My next priorities are to develop my Godot implementation skills and critically examine whether the rules create meaningful timing choices. In particular, removing unfinished cards at turn end leaves few opportunities to delay an opponent's deployment, and delaying my own cards currently has limited benefit. I need to resolve this interaction and test whether deploying all available cards immediately is consistently optimal. I also need to read the identified literature, verify the prototype through actual playtesting, and keep a structured development log. For professional practice, I will clearly distinguish my own contribution from tool assistance and prepare specific questions and evidence for supervisor discussions."
}
original_hash=hashlib.sha256(src.read_bytes()).hexdigest()
with ZipFile(src) as z:parts={n:z.read(n) for n in z.namelist()}
r=E.fromstring(parts['word/document.xml'])
changed=[]
for s in r.xpath('//w:sdt',namespaces=ns):
 sid=s.find('w:sdtPr/w:id',ns).get('{'+ns['w']+'}val')
 if sid not in content:continue
 ts=s.xpath('./w:sdtContent//w:t',namespaces=ns)
 assert len(ts)==1
 ts[0].text=content[sid]
 pr=s.find('w:sdtPr',ns)
 for x in pr.findall('w:showingPlcHdr',ns):pr.remove(x)
 for x in s.xpath('./w:sdtContent//w:rStyle[@w:val="PlaceholderText"]',namespaces=ns):x.getparent().remove(x)
 changed.append(sid)
assert len(changed)==3
parts['word/document.xml']=E.tostring(r,encoding='utf-8',xml_declaration=True,standalone=True)
with ZipFile(out,'w',ZIP_DEFLATED) as z:
 for n,b in parts.items():z.writestr(n,b)
with ZipFile(src) as a,ZipFile(out) as b:
 assert b.testzip() is None
 assert [n for n in a.namelist() if a.read(n)!=b.read(n)]==['word/document.xml']
 old=E.fromstring(a.read('word/document.xml'));new=E.fromstring(b.read('word/document.xml'))
 for tree in [old,new]:
  for s in tree.xpath('//w:sdt',namespaces=ns):
   sid=s.find('w:sdtPr/w:id',ns).get('{'+ns['w']+'}val')
   if sid in content:s.getparent().remove(s)
 assert E.tostring(old)==E.tostring(new)
assert hashlib.sha256(src.read_bytes()).hexdigest()==original_hash
print(out)
print('Verified: only three student response controls changed; names, date, supervisor fields and template preserved.')
