import fs from "node:fs/promises";
import path from "node:path";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";

const resolveBundled = createRequire(path.join(process.env.WW_SHEET_NODE, "package.json"));
const { Workbook, SpreadsheetFile } = await import(pathToFileURL(resolveBundled.resolve("@oai/artifact-tool")).href);

const root = "work/deepseek-sheet";
const dest = "outputs/01a11742-065b-71e2-8714-b8d40d85af20";
const out = path.join(dest, "行走异度-DeepSeek原稿整理表.xlsx");
const data = JSON.parse(await fs.readFile(path.join(root, "data.json"), "utf8"));
const wb = Workbook.create();

function visualUnits(line) {
  return Array.from(line).reduce((n, ch) => n + (ch.codePointAt(0) > 255 ? 1 : 0.55), 0);
}

function wrappingHeight(value, capacity) {
  return String(value ?? "").split("\n").reduce((sum, line) =>
    sum + Math.max(1, Math.ceil(visualUnits(line) / capacity)), 0);
}

function addTab({name, title, hint, headers, rows, widths, wrapped, tableName, accent}) {
  const sheet = wb.worksheets.add(name);
  sheet.showGridLines = false;
  sheet.tabColor = accent;
  const end = rows.length + 4;
  const colCount = widths.length;
  const range = sheet.getRangeByIndexes(3, 0, rows.length + 1, colCount);
  range.values = [headers, ...rows.map(row => row.map(value =>
    typeof value === "string" && value.startsWith("=") ? "'" + value : value))];
  range.format.font = {name: "Microsoft YaHei", size: 10, color: "#202B3C"};
  range.format.verticalAlignment = "top";
  widths.forEach((width, i) => {
    sheet.getRangeByIndexes(0, i, end, 1).format.columnWidthPx = width;
  });

  const titleRow = sheet.getRangeByIndexes(0, 0, 1, colCount);
  titleRow.format.rowHeightPx = 34;
  const caption = sheet.getCell(0, 0);
  caption.values = [[title]];
  caption.format.font = {name: "Microsoft YaHei", size: 15, bold: true, color: "#213347"};
  const hintRow = sheet.getRangeByIndexes(1, 0, 1, colCount);
  hintRow.format.rowHeightPx = 24;
  const hintCell = sheet.getCell(1, 0);
  hintCell.values = [[hint]];
  hintCell.format.font = {name: "Microsoft YaHei", size: 10, color: "#52667D"};

  const tab = sheet.tables.add(range.address.split("!").at(-1), true, tableName);
  tab.style = "TableStyleLight9";
  tab.showFilterButton = true;
  const hdr = sheet.getRangeByIndexes(3, 0, 1, colCount);
  hdr.format.fill = "#21354E";
  hdr.format.font = {name: "Microsoft YaHei", size: 10, bold: true, color: "#FFFFFF"};
  hdr.format.rowHeightPx = 29;
  hdr.format.horizontalAlignment = "center";
  hdr.format.verticalAlignment = "center";
  for (const [col] of wrapped) {
    sheet.getRangeByIndexes(4,col,rows.length,1).format.wrapText = true;
  }

  const heights = rows.map(row => 9 + 18*Math.max(1, ...wrapped.map(([col, chars]) => wrappingHeight(row[col], chars))));
  let begin = 0;
  while (begin < heights.length) {
    let stop = begin + 1;
    while (heights[stop] === heights[begin]) stop++;
    sheet.getRangeByIndexes(begin + 4, 0, stop - begin, colCount).format.rowHeightPx = heights[begin];
    begin = stop;
  }
  sheet.freezePanes.freezeRows(4);
  return sheet;
}

const sortRows = [...data.cards].sort((a,b) => a.start-b.start);
const cards = addTab({
  name: "卡牌草案", title: "DeepSeek 卡牌草案",
  hint: `${sortRows.length} 条草案记录。筛选字段、卡型或批次即可浏览。同名方案各自保留，原稿未注明的数值留空。`,
  headers: ["卡名","字段","类型","部署（秒）","攻击","生命","持续／留场","效果","选择与用途","批次","原稿行号","原稿页行"],
  rows: sortRows.map(c=>[c.name,c.field,c.kind,c.deploy,c.attack,c.life,c.duration,c.effect,c.choice,Number(c.batch),
    c.start===c.end?String(c.start):`${c.start}–${c.end}`,c.origin]),
  widths:[176,91,103,91,61,61,102,480,287,60,100,86],
  wrapped:[[0,11],[1,5],[2,6],[6,6],[7,32],[8,19]],
  tableName:"CardDrafts",accent:"#304C6A"
});
cards.getRange(`E5:F${sortRows.length+4}`).setNumberFormat("0");
cards.getRange(`J5:J${sortRows.length+4}`).setNumberFormat("00");

const batches = addTab({
  name:"批次索引",title:"原稿批次索引",
  hint:"编号与卡牌草案页一致。到原稿全文页筛选同一批次，可阅读连段、反制与测试背景。",
  headers:["批次","主题","输出状态","提取条数","原稿起始行","原稿结束行","原稿页行"],
  rows:data.batches.map(b=>[Number(b.batch),b.topic,b.status,b.extracted,b.first,b.last,b.origin]),
  widths:[75,268,156,100,120,120,114],wrapped:[[1,16]],
  tableName:"DraftBatches",accent:"#61748B"
});
batches.getRange(`A5:A${data.batches.length+4}`).setNumberFormat("00");
const raw = addTab({
  name:"原稿全文",title:"DeepSeek 原稿全文",
  hint:"分段保留原始 Markdown。可按批次筛选，也可用卡牌草案页所列的「原稿页行」定位。",
  headers:["批次","主题","起始行","结束行","原文"],
  rows:data.raw.map(r=>[Number(r.batch),r.topic,r.first,r.last,r.text]),
  widths:[65,188,81,81,1020],wrapped:[[1,12],[4,69]],
  tableName:"RawDraftText",accent:"#788794"
});
raw.getRange(`A5:A${data.raw.length+4}`).setNumberFormat("00");

wb.recalculate();
const inspect = await wb.inspect({kind:"table",range:"卡牌草案!A4:H9",include:"values",tableMaxRows:6,
  tableMaxCols:8,tableMaxCellChars:50,maxChars:3000});
console.log(inspect.ndjson);
console.log(JSON.stringify({tableRows:[sortRows.length,data.batches.length,data.raw.length],
  lastCard:cards.getCell(sortRows.length+3,0).values[0][0],
  lastBatch:batches.getCell(data.batches.length+3,0).values[0][0],
  lastRawLine:raw.getCell(data.raw.length+3,3).values[0][0]}));
await fs.mkdir(dest,{recursive:true});
const file = await SpreadsheetFile.exportXlsx(wb);
await file.save(out);
for (const [i,sheetName,range] of [[1,"卡牌草案","A1:H9"],[2,"批次索引","A1:G10"],[3,"原稿全文","A1:E7"]]) {
  const preview = await wb.render({sheetName,range,scale:1,format:"png"});
  await fs.writeFile(path.join(root,`preview-${i}.png`),new Uint8Array(await preview.arrayBuffer()));
}
console.log(out);

