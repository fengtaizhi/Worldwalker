"""Apply the authored cell text without replacing the source workbook's native features."""
from pathlib import Path
from zipfile import ZipFile

from lxml import etree
from openpyxl import load_workbook

directory = Path("outputs/01a11742-065b-71e2-8714-b8d40d85af20")
base = "行走异度-卡牌图鉴编辑表-武装与赤脉战团"
source = directory / f"{base}-增补四张兽人.xlsx"
target = directory / f"{base}-四张网页版已实装.xlsx"
authored = load_workbook("work/catalog-nov16/implemented-authored.xlsx", read_only=True).active
part = "xl/worksheets/sheet1.xml"
ns = "{http://schemas.openxmlformats.org/spreadsheetml/2006/main}"
addresses = {"A3", "A5", "I81", "I82", "J81", "J82", "J84", "O81", "O82", "O83", "O84"}
with ZipFile(source) as original:
    sheet = etree.fromstring(original.read(part))
    for address in addresses:
        cell = sheet.find(f".//{ns}c[@r='{address}']")
        assert cell is not None and isinstance(authored[address].value, str)
        cell.set("t", "inlineStr")
        for child in list(cell):
            cell.remove(child)
        etree.SubElement(etree.SubElement(cell, ns + "is"), ns + "t").text = authored[address].value
    with ZipFile(target, "w") as out:
        for member in original.infolist():
            out.writestr(member, etree.tostring(sheet) if member.filename == part else original.read(member))
with ZipFile(source) as original, ZipFile(target) as out:
    assert out.testzip() is None
    assert [name for name in out.namelist() if original.read(name) != out.read(name)] == [part]
before, after = load_workbook(source).active, load_workbook(target).active
for row in before:
    for cell in row:
        expected = authored[cell.coordinate].value if cell.coordinate in addresses else cell.value
        assert after[cell.coordinate].value == expected
        assert after[cell.coordinate].style_id == cell.style_id
print(target.resolve())
