(function(root){
// 2026-11-30: player starting HP 36 → 50 (owner's playtest: pace too fast).
const fields=[['deckMin','卡组下限',30,1,300],['deckMax','卡组上限',60,1,300],['startHp','我方初始生命 / 上限',50,1,999],['startGold','初始结晶',30,0,9999],['packSize','每组奖励张数',6,1,60],['packChoices','战后奖励组数',3,1,6],['restHeal','回复地点治疗量',14,0,999],['battleGold','普通战胜利结晶',25,0,9999],['eliteGold','精英战胜利结晶',50,0,9999],['bossGold','首领战胜利结晶',70,0,9999],['chestGold','宝箱结晶',25,0,9999],['shopBase','商店首组价格',35,0,9999],['shopStep','商店各组价格递增',10,0,9999]];
// Saved settings carry a stamp of the defaults they were made with. A copy saved under other defaults (read back from
// the browser) loses its numeric fields, so a changed default (startHp) reaches browsers that saved settings once;
// per-node overrides are kept. Settings entered in the panel are stamped when normalized and kept.
const STAMP='d'+fields.map(x=>x[0]+x[2]).join('.');
const defaults=()=>({...Object.fromEntries(fields.map(x=>[x[0],x[2]])),nodes:{},defaultsStamp:STAMP});
function fromStorage(raw){if(!raw||typeof raw!=='object'||raw.defaultsStamp===STAMP)return raw||{};return {nodes:raw.nodes||{}};}
function normalize(raw={}){const c=defaults();for(const[k,,d,min,max]of fields){const n=Number(raw[k]??d);if(!Number.isInteger(n)||n<min||n>max)throw Error(k+' 参数超出范围');c[k]=n;}if(c.deckMin>c.deckMax)throw Error('卡组下限不能高于上限');for(const[id,v]of Object.entries(raw.nodes||{})){c.nodes[id]={};for(const k of ['hp','gold','cards'])if(v[k]!==undefined&&v[k]!==''){const n=Number(v[k]),max=k==='cards'?60:9999;if(!Number.isInteger(n)||n<(k==='gold'?0:1)||n>max)throw Error(id+' 参数无效');c.nodes[id][k]=n;}}return c;}
const api={fields,defaults,normalize,fromStorage,STAMP};if(typeof module!=='undefined')module.exports=api;else root.CampaignConfig=api;
})(globalThis);
