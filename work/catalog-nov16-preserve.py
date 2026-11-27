"""Merge the authored cells into the source package to retain Excel metadata."""
from pathlib import Path
from zipfile import ZipFile

from lxml import etree as ET
from openpyxl import load_workbook

source = Path("outputs/card-catalog-20261109/行走异度-卡牌图鉴编辑表-已补齐.xlsx")
draft = Path("work/catalog-nov16/artifact-edits.xlsx")
output = Path("outputs/01a11742-065b-71e2-8714-b8d40d85af20/行走异度-卡牌图鉴编辑表-武装与赤脉战团.xlsx")
ns = "{http://schemas.openxmlformats.org/spreadsheetml/2006/main}"
sheet_part = "xl/worksheets/sheet1.xml"
table_part = "xl/tables/table1.xml"
new_rows = (69, *range(81, 88))

authored = load_workbook(draft, read_only=True).active
with ZipFile(source) as archive:
    sheet = ET.fromstring(archive.read(sheet_part))
    table = ET.fromstring(archive.read(table_part))
    grid = sheet.find(ns + "sheetData")
    rows = {int(row.get("r")): row for row in grid}
    normal = {cell.get("r")[0]: cell.get("s") for cell in rows[68]}
    effects = {cell.get("r")[0]: cell.get("s") for cell in rows[80]}

    def update(address, value, style=None):
        row = rows[int(address[1:])]
        cell = next((c for c in row if c.get("r") == address), None)
        if cell is None:
            cell = ET.SubElement(row, ns + "c", r=address)
            row[:] = sorted(row, key=lambda item: item.get("r")[0])
        if style is not None:
            cell.set("s", style)
        for child in list(cell):
            cell.remove(child)
        cell.attrib.pop("t", None)
        if isinstance(value, str):
            cell.set("t", "inlineStr")
            text = ET.SubElement(ET.SubElement(cell, ns + "is"), ns + "t")
            text.text = value
        elif value is not None:
            assert isinstance(value, (int, float)), (address, value)
            ET.SubElement(cell, ns + "v").text = str(value)

    for address in ("A3", "C7"):
        update(address, authored[address].value)
    for row in new_rows:
        if row >= 81:
            rows[row].set("ht", "115" if row == 86 else "65")
            rows[row].set("customHeight", "1")
        for col in "ABCDEFGHIJKLMNO":
            address = f"{col}{row}"
            style = (effects[col] if col in "HIJK" else normal[col]) if row >= 81 else None
            update(address, authored[address].value, style)

    view = sheet.find(".//" + ns + "sheetView")
    view.find(ns + "pane").set("topLeftCell", "C8")
    for selection in view.findall(ns + "selection"):
        if selection.get("pane") == "bottomRight":
            selection.set("activeCell", "C8")
            selection.set("sqref", "C8")
    field_choices = next(v for v in sheet.iter(ns + "formula1") if "旧版" in v.text)
    field_choices.text = field_choices.text[:-1] + ',武装,赤脉战团"'
    field_column = list(table.find(ns + "tableColumns"))[2]
    assert field_column.get("name") == "所属卡组"
    field_column.set("name", authored["C7"].value)

    parts = {sheet_part: ET.tostring(sheet), table_part: ET.tostring(table)}
    output.parent.mkdir(parents=True, exist_ok=True)
    with ZipFile(output, "w") as target:
        for member in archive.infolist():
            target.writestr(member, parts.get(member.filename, archive.read(member.filename)))

with ZipFile(source) as a, ZipFile(output) as b:
    assert b.testzip() is None
    assert a.namelist() == b.namelist()
    assert {n for n in a.namelist() if a.read(n) != b.read(n)} == {sheet_part, table_part}

old, new = load_workbook(source).active, load_workbook(output).active
for row in range(1, 88):
    for column in range(1, 16):
        if row not in new_rows and (row, column) not in {(3, 1), (7, 3)}:
            assert old.cell(row, column).value == new.cell(row, column).value
            assert old.cell(row, column).style_id == new.cell(row, column).style_id
        else:
            assert new.cell(row, column).value == authored.cell(row, column).value

ids = [new[f"A{row}"].value for row in range(8, 88) if new[f"A{row}"].value]
assert len(ids) == len(set(ids)) and new["A3"].value.startswith(str(len(ids)) + " 种")
assert new.tables["CardCatalogue"].ref == "A7:O87" and new.freeze_panes == "C8"
assert any("武装,赤脉战团" in v.formula1 for v in new.data_validations.dataValidation)
assert all(isinstance(new[f"E{row}"].value, int) for row in new_rows)
print(output.resolve())
