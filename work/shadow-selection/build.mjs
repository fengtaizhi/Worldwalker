import fs from "node:fs/promises";
import path from "node:path";
import {createRequire} from "node:module";
import {pathToFileURL} from "node:url";

const resolveBundled = createRequire(path.join(process.env.WW_SHEET_NODE,"package.json"));
const {Workbook,SpreadsheetFile} = await import(pathToFileURL(resolveBundled.resolve("@oai/artifact-tool")).href);
const work = "work/shadow-selection";
const output = "outputs/01a11742-065b-71e2-8714-b8d40d85af20/行走异度-树影重做待选卡表.xlsx";
const readRows=async file=>(await fs.readFile(path.join(work,file),"utf8")).trim().split(/\r?\n/u).map(line=>line.split("|"));
const cards=await readRows("cards.txt");
const guide=await readRows("guide.txt");
const book=Workbook.create();
const family="Microsoft YaHei";
const ink="#24334A",head="#283E38",light="#536D63";
const wrappedLineCount=(value,width)=>String(value??"").split("\n").reduce((total,line)=>{
 const fitted=[...line].reduce((n,c)=>n+(c.codePointAt(0)>255?1:.55),0);
 return total+Math.max(1,Math.ceil(fitted/Math.max(3,(width-15)/14.5)));
},0);

function createTab({name,title,hint,headers,rows,widths,wrap,nameOfTable}){
 const sheet=book.worksheets.add(name);
 sheet.showGridLines=false;
 sheet.tabColor=head;
 const columns=headers.length;
 const range=sheet.getRangeByIndexes(3,0,rows.length+1,columns);
 range.values=[headers,...rows];
 range.format.font={name:family,size:10,color:ink};
 range.format.verticalAlignment="top";
 widths.forEach((w,i)=>sheet.getRangeByIndexes(0,i,rows.length+4,1).format.columnWidthPx=w);
 sheet.getRangeByIndexes(0,0,1,columns).format.rowHeightPx=35;
 sheet.getRangeByIndexes(1,0,1,columns).format.rowHeightPx=25;
 sheet.getCell(0,0).values=[[title]];
 sheet.getCell(0,0).format.font={name:family,bold:true,size:15,color:head};
 sheet.getCell(1,0).values=[[hint]];
 sheet.getCell(1,0).format.font={name:family,size:10,color:light};
 const table=sheet.tables.add(range.address.split("!").at(-1),true,nameOfTable);
 table.style="TableStyleLight9";
 table.showFilterButton=true;
 const header=sheet.getRangeByIndexes(3,0,1,columns);
 header.format.fill=head;
 header.format.font={name:family,bold:true,size:10,color:"#FFFFFF"};
 header.format.horizontalAlignment="center";
 header.format.verticalAlignment="center";
 header.format.rowHeightPx=30;
 for(const c of wrap)sheet.getRangeByIndexes(4,c,rows.length,1).format.wrapText=true;
 rows.forEach((r,i)=>{
  const lines=Math.max(...wrap.map(c=>wrappedLineCount(r[c],widths[c])),1);
  sheet.getRangeByIndexes(i+4,0,1,columns).format.rowHeightPx=15+18*lines;
 });
 sheet.freezePanes.freezeRows(4);
 return sheet;
}
const value=x=>x===""?null:Number(x);
const valid=cards.length===36&&new Set(cards.map(c=>c[0])).size===36&&new Set(cards.map(c=>c[1])).size===36&&
 cards.every(c=>c.length===11&&c[8]&&c[9]&&Number.isFinite(value(c[4]))&&(c[3]!=="怪物"||c[6]&&c[7]));
if(!valid)throw Error("Card data is inconsistent");
const main=createTab({name:"待选卡",title:"树影重做待选卡",
 hint:"36 张候选。用「选择」下拉框做标记，在「你的修改」写牌文调整，表头可按分组和选择筛选。",
 headers:["编号","卡名","选择","分组","类型","部署（秒）","持续","攻击","生命","牌文草案","对手怎么应对","设计用途","你的修改"],
 rows:cards.map(([id,name,group,kind,duration,presence,attack,health,effect,defense,aim])=>
 [id,name,"待看",group,kind,value(duration),presence||null,value(attack),value(health),effect,defense,aim,null]),
 widths:[61,170,89,125,90,88,145,60,60,485,242,220,234],
 wrap:[1,3,6,9,10,11,12],nameOfTable:"ShadowCardSelection"});
const choice=main.getRange("C5:C40");
choice.format.fill="#F8F2DF";
choice.dataValidation={rule:{type:"list",values:["待看","保留","待改","淘汰"]}};
main.getRange("M5:M40").format.fill="#F8F2DF";
const notes=createTab({name:"规则与连段",title:"秘密记录与取证规则",
 hint:"树影是跨位面情报暗部。表中的时点与公开范围供设计筛选使用。",
 headers:["类别","项目","说明"],rows:guide,
 widths:[80,202,915],wrap:[1,2],nameOfTable:"ShadowRules"});
book.recalculate();
const check=await book.inspect({kind:"table",range:"待选卡!A4:K7",include:"values",tableMaxRows:4,tableMaxCols:11,tableMaxCellChars:65,maxChars:2600});
console.log(check.ndjson);
await fs.mkdir(path.dirname(output),{recursive:true});
const file=await SpreadsheetFile.exportXlsx(book);
await file.save(output);
for(const [sheetName,range,index] of [["待选卡","A1:K8",1],["规则与连段","A1:C10",2]]){
 const preview=await book.render({sheetName,range,scale:1,format:"png"});
 await fs.writeFile(path.join(work,`preview-${index}.png`),new Uint8Array(await preview.arrayBuffer()));
}
console.log(output);

