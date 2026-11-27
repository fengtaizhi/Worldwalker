"""Transfer the authored cells into the user's saved workbook without losing metadata."""
from pathlib import Path
import sys
from zipfile import ZipFile

from lxml import etree
from openpyxl import load_workbook

base = Path("outputs/01a11742-065b-71e2-8714-b8d40d85af20/行走异度-卡牌图鉴编辑表-武装与赤脉战团")
insignia = sys.argv[1:] == ["insignia"]
source_suffix, target_suffix, stage = (
    ("-三张新武装已实装", "-战策军徽已实装", "insignia") if insignia
    else ("-增补四张兽人", "-三张新武装已实装", "three-arms")
)
source = base.with_name(base.name + source_suffix + ".xlsx")
target = base.with_name(base.name + target_suffix + ".xlsx")
draft = load_workbook(f"work/catalog-nov16/{stage}-authored.xlsx").active
part = "xl/worksheets/sheet1.xml"
ns = "{http://schemas.openxmlformats.org/spreadsheetml/2006/main}"
addresses = {"A3", "A5", *(f"{c}{r}" for c in "IJO" for r in (81, 85, 86, 87))}
addresses.update(f"{c}{r}" for c in "ABCDEFGHIJKLMNO" for r in (82, 83, 84))
if insignia:
    addresses = {"A3", "J25", "I82", "J82", "O82", *(f"{col}91" for col in "ABIJLNO")}
with ZipFile(source) as original:
    sheet = etree.fromstring(original.read(part))
    grid = sheet.find(ns + "sheetData")
    rows = {int(row.get("r")): row for row in grid}
    styles = {cell.get("r")[0]: cell.get("s") for cell in rows[85]}
    for number in (() if insignia else (82, 83, 84)):
        rows[number].set("ht", "73")
        rows[number].set("customHeight", "1")
    for address in sorted(addresses):
        number = int(address[1:])
        row = rows[number]
        cell = row.find(f"{ns}c[@r='{address}']")
        if cell is None:
            cell = etree.SubElement(row, ns + "c", r=address)
            row[:] = sorted(row, key=lambda item: item.get("r")[0])
        if not insignia and number in (82, 83, 84) and styles.get(address[0]):
            cell.set("s", styles[address[0]])
        cell.attrib.pop("t", None)
        for child in list(cell):
            cell.remove(child)
        value = draft[address].value
        if isinstance(value, str):
            cell.set("t", "inlineStr")
            etree.SubElement(etree.SubElement(cell, ns + "is"), ns + "t").text = value
        elif value is not None:
            assert isinstance(value, (int, float))
            etree.SubElement(cell, ns + "v").text = str(value)
    with ZipFile(target, "w") as out:
        for member in original.infolist():
            out.writestr(member, etree.tostring(sheet) if member.filename == part else original.read(member))

with ZipFile(source) as original, ZipFile(target) as out:
    assert out.testzip() is None
    assert [name for name in out.namelist() if original.read(name) != out.read(name)] == [part]
before, after = load_workbook(source).active, load_workbook(target).active
for row in before:
    for cell in row:
        expected = draft[cell.coordinate].value if cell.coordinate in addresses else cell.value
        assert after[cell.coordinate].value == expected
ids = [after[f"A{r}"].value for r in range(8, after.max_row+1) if after[f"A{r}"].value]
assert len(set(ids)) == len(ids) == (85 if insignia else 84)
print(target.resolve())
