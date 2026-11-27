from zipfile import ZipFile
from xml.etree import ElementTree as E
p='C:/Users/30639/Downloads/privacy-policy-template.docx'
with ZipFile(p) as z:
 root=E.fromstring(z.read('word/document.xml'))
 for para in root.iter('{http://schemas.openxmlformats.org/wordprocessingml/2006/main}p'):
  t=''.join(n.text or '' for n in para.iter('{http://schemas.openxmlformats.org/wordprocessingml/2006/main}t'))
  if t:print(t)
