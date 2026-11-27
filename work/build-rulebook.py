from pathlib import Path
from docx import Document
from docx.shared import Pt, Cm, RGBColor
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
import re

src=Path('outputs/行走异度规则书.md')
lines=src.read_text(encoding='utf-8-sig').splitlines()
edition_date=next(line.removeprefix('版本日期 ') for line in lines if line.startswith('版本日期 '))
doc=Document(); sec=doc.sections[0]
sec.page_width=Cm(21);sec.page_height=Cm(29.7)
sec.top_margin=Cm(2);sec.bottom_margin=Cm(1.9);sec.left_margin=Cm(2.2);sec.right_margin=Cm(2.2)
sec.header_distance=Cm(.8);sec.footer_distance=Cm(.8)
for name,size in [('Normal',10.5),('Title',25),('Subtitle',11),('Heading 1',17),('Heading 2',12)]:
 s=doc.styles[name];s.font.name='Calibri';s.font.size=Pt(size);s.font.color.rgb=RGBColor(0,0,0)
 s.element.get_or_add_rPr().rFonts.set(qn('w:eastAsia'),'Microsoft YaHei')
 s.paragraph_format.space_after=Pt(7)
 s.paragraph_format.line_spacing=1.25
 if name in ('Title','Subtitle'):
  properties=s.element.get_or_add_pPr()
  border=properties.find(qn('w:pBdr'))
  if border is not None:properties.remove(border)
 if name.startswith('Heading'):
  s.paragraph_format.space_before=Pt(15);s.paragraph_format.keep_with_next=True
doc.styles['Normal'].paragraph_format.widow_control=True
header=sec.header.paragraphs[0];header.text='行走异度  |  简化响应回合制规则书';header.style=doc.styles['Normal']
for r in header.runs:r.font.size=Pt(8)
footer=sec.footer.paragraphs[0];footer.alignment=2
footer.add_run(edition_date+'  ·  ')
fld=OxmlElement('w:fldSimple');fld.set(qn('w:instr'),'PAGE');footer._p.append(fld)
for r in footer.runs:r.font.size=Pt(8)
i=0
while i<len(lines):
 line=lines[i].strip();i+=1
 if not line:continue
 if line.startswith('|'):
  rows=[line]
  while i<len(lines) and lines[i].startswith('|'):rows.append(lines[i]);i+=1
  rows=[r for r in rows if not re.fullmatch(r'[|\s:-]+',r)]
  table=doc.add_table(rows=0,cols=3);table.style='Table Grid'
  for j,row in enumerate(rows):
   cells=table.add_row().cells
   for k,text in enumerate(row.strip('|').split('|')):
    cells[k].text=text
    for p in cells[k].paragraphs:
     p.paragraph_format.space_after=Pt(4);p.paragraph_format.space_before=Pt(4)
     for run in p.runs:run.font.size=Pt(9);run.bold=j==0
    if j==0:
     shade=OxmlElement('w:shd');shade.set(qn('w:fill'),'E9ECEF');cells[k]._tc.get_or_add_tcPr().append(shade)
   if j==0:
    repeat=OxmlElement('w:tblHeader');table.rows[j]._tr.get_or_add_trPr().append(repeat)
   cant=OxmlElement('w:cantSplit');table.rows[j]._tr.get_or_add_trPr().append(cant)
  doc.add_paragraph();continue
 if line.startswith('# '):doc.add_paragraph(line[2:],'Title')
 elif line.startswith('## '):doc.add_paragraph(line[3:],'Heading 1')
 elif line.startswith('### '):doc.add_paragraph(line[4:],'Heading 2')
 elif line.startswith('电脑网页测试版 · '):doc.add_paragraph(line,'Subtitle')
 else:doc.add_paragraph(line)
doc.core_properties.title='行走异度规则书'
doc.core_properties.subject='电脑网页测试版简化响应回合制、两章战役与无尽模式'
doc.core_properties.comments=edition_date+'  ·  电脑网页测试版'
dest=Path('outputs/行走异度规则书.docx');doc.save(dest)
print(dest, 'paragraphs', len(doc.paragraphs))
