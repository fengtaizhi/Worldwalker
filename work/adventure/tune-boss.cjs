const C=require('./campaign'),{Game}=require('../time-pact-simple-turnbased/dist/engine'),fs=require('fs');
const candidates=[
{hell:3,imp:2,echo:2,ember:3,furnace:2,amulet:2,sacrifice:2,rebirth:2,demon:1,guard:2,recall:1,reignite:1,cinderkeeper:2,ashvessel:2,ashharvester:1,soulkiln:2},
{hell:4,imp:3,echo:2,ember:3,furnace:3,amulet:3,sacrifice:3,rebirth:2,demon:1,guard:2,cinderkeeper:2,ashvessel:2},
{hell:3,imp:3,echo:3,ember:3,furnace:3,amulet:3,sacrifice:3,rebirth:2,demon:1,guard:2,cinderkeeper:2,ashvessel:2},
{hell:3,imp:3,echo:2,ember:2,furnace:3,amulet:3,sacrifice:3,rebirth:2,demon:2,guard:2,cinderkeeper:2,ashvessel:2,soulkiln:1},
{hell:4,imp:3,echo:2,ember:2,furnace:3,amulet:3,sacrifice:2,rebirth:2,demon:1,guard:3,cinderkeeper:2,ashvessel:2,soulkiln:1}
];
const result=[];for(const [i,counts]of candidates.entries()){const deck=Object.entries(counts).flatMap(([k,n])=>Array(n).fill(k));if(deck.length!==30)throw Error(i+':'+deck.length);let wins=0,hp=0;for(let seed=1;seed<=60;seed++){const r=C.create(seed),g=C.enemies.setup(Game,{id:'tune',deck:r.deck,enemyDeck:deck,hp:36,maxHp:36,enemyHp:44,seed},true);g.running=true;for(let t=0;t<10000&&!g.ended;t++)g.tick(.05);wins+=g.p[0].hp>0&&(g.p[1].hp<=0||g.p[0].hp>g.p[1].hp);hp+=Math.max(0,g.p[0].hp);}result.push({i,wins,hp:hp/60,counts});}console.log(result);fs.writeFileSync('outputs/balance-20261023/boss-candidates.json',JSON.stringify(result,null,2));
