"""Retain the native table, filters and styles while inserting the authored cells."""
from pathlib import Path
from zipfile import ZipFile

from lxml import etree as ET
from openpyxl import load_workbook

directory = Path("outputs/01a11742-065b-71e2-8714-b8d40d85af20")
base = "行走异度-卡牌图鉴编辑表-武装与赤脉战团"
source = directory / (base + ".xlsx")
target = directory / (base + "-增补四张兽人.xlsx")
draft = load_workbook("work/catalog-nov16/orcs-authored.xlsx").active
ns = "{http://schemas.openxmlformats.org/spreadsheetml/2006/main}"
sheet_path = "xl/worksheets/sheet1.xml"
table_path = "xl/tables/table1.xml"


def write_value(cell, value):
    cell.attrib.pop("t", None)
    for child in list(cell):
        cell.remove(child)
    if isinstance(value, str):
        cell.set("t", "inlineStr")
        ET.SubElement(ET.SubElement(cell, ns + "is"), ns + "t").text = value
    elif value is not None:
        assert isinstance(value, (int, float))
        ET.SubElement(cell, ns + "v").text = str(value)


with ZipFile(source) as original:
    sheet = ET.fromstring(original.read(sheet_path))
    table = ET.fromstring(original.read(table_path))
    write_value(sheet.find(f".//{ns}c[@r='A3']"), draft["A3"].value)
    grid = sheet.find(ns + "sheetData")
    existing = grid.find(f"{ns}row[@r='84']")
    styles = {cell.get("r")[0]: cell.get("s") for cell in existing}
    for number in range(88, 92):
        row = ET.SubElement(grid, ns + "row", r=str(number), ht="73", customHeight="1")
        for col in "ABCDEFGHIJKLMNO":
            address = f"{col}{number}"
            cell = ET.SubElement(row, ns + "c", r=address)
            if styles.get(col):
                cell.set("s", styles[col])
            write_value(cell, draft[address].value)
    sheet.find(ns + "dimension").set("ref", "A1:O91")
    table.set("ref", "A7:O91")
    table.find(ns + "autoFilter").set("ref", "A7:O91")
    for validator in sheet.findall(f"{ns}dataValidations/{ns}dataValidation"):
        column = "C" if "赤脉战团" in validator.find(ns + "formula1").text else "D"
        validator.set("sqref", validator.get("sqref") + f" {column}88:{column}91")
    changed = {sheet_path: ET.tostring(sheet), table_path: ET.tostring(table)}
    with ZipFile(target, "w") as output:
        for member in original.infolist():
            output.writestr(member, changed.get(member.filename, original.read(member.filename)))

old = load_workbook(source).active
new = load_workbook(target).active
with ZipFile(target) as archive:
    assert archive.testzip() is None
assert old.freeze_panes == new.freeze_panes
assert new.tables["CardCatalogue"].ref == new.tables["CardCatalogue"].autoFilter.ref == "A7:O91"
for row in old:
    for cell in row:
        if cell.coordinate != "A3":
            assert cell.value == new[cell.coordinate].value and cell.style_id == new[cell.coordinate].style_id
assert [[c.value for c in new[row]] for row in range(88, 92)] == [[c.value for c in draft[row]] for row in range(88, 92)]
assert [new[f"B{row}"].value for row in range(88, 92)] == ["摧城老兵", "裂阵斧手", "折阵长枪兵", "裂谷冠军"]
assert "②" not in new["H90"].value and "每回合" not in new["J90"].value
ids = [new[f"A{row}"].value for row in range(8, 92) if new[f"A{row}"].value]
assert len(ids) == len(set(ids)) == 81
print(target.resolve())
