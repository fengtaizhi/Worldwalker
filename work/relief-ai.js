// Evaluate the actual replacement pair instead of requiring an injured unit.
Game.prototype.aiReliefScore=function(o,out,incoming,lead=0){
 if(!out||!incoming||!this.isGarrison(out)||!this.isGarrison(incoming)||out.id===incoming.id||!this.canBounce(out)||incoming.noDeployTurn===this.turn)return -100;
 const remaining=this.turnEndsAt-this.now,delay=Math.max(1,this.c.cards[incoming.key].deploy*this.c.deployScale-2);
 if(lead+delay+.05>remaining)return -100;
 const p=this.p[o],own=this.field().filter(x=>x.owner===o),enemy=this.p[1-o].board.filter(Boolean),card=this.c.cards[incoming.key];
 let score=(out.maxHp-out.hp)*2+(card.atk-out.atk)*1.5+(card.hp-out.hp)*.4-delay*.35;
 if(out.state==='deploying'&&this.remaining(out)>lead)return -100;
 if(this.events.some(e=>e.source.id===out.id))score-=15;
 if(out.charges>0&&out.state==='ready')score-=3;
 score-=Math.max(0,out.atk-this.c.cards[out.key].atk)*2+(out.war||0)*2;
 if(out.key==='vanguard'&&this.canUse(out,2,'name')&&p.deck.some(x=>this.isGarrison(x)))score+=7;
 if(out.key==='bulwark'&&this.canUse(out,2,'name')&&p.deck.some(x=>this.c.cards[x.key].faction==='garrison'&&x.kind==='spell'))score+=7;
 if(out.key==='medic'&&this.canUse(out,2,'name')&&own.some(x=>x.id!==out.id&&this.isGarrison(x)&&x.state==='ready'))score+=Math.min(3,p.maxHp-p.hp)*2;
 if(own.some(x=>x.key==='command'&&this.remaining(x)>lead))score+=3;
 if(own.some(x=>x.key==='veteran'&&x.id!==out.id&&x.state==='ready'&&(x.war||0)<3))score+=2;
 if(incoming.key==='vanguard'&&this.canUse(incoming,1,'name')&&p.deck.some(x=>x.key==='relief'))score+=5;
 if(incoming.key==='medic'&&p.grave.some(x=>this.isGarrison(x)&&this.c.cards[x.key].deploy<=5))score+=5;
 if(incoming.key==='breaker')score+=enemy.length*3-own.filter(x=>x.id!==out.id).length*4;
 if(own.filter(x=>x.kind==='unit').length===1&&enemy.some(x=>x.kind==='unit'&&x.state==='ready')&&delay>3)score-=8;
 return score;
};
Game.prototype.aiReliefChoice=function(c){const ranked=this.aiPick(this.choiceOptions(c),x=>this.aiReliefScore(c.owner,this.sourceOnField(x.targetId),this.p[c.owner].hand.find(u=>u.id===x.handId),this.c.responseWindow));return ranked&&ranked.score>0?ranked.x:null;};
Game.prototype.aiReliefPlan=function(o){
 const p=this.p[o],spell=p.hand.find(x=>x.key==='relief');if(!spell||!this.canUse(spell,1,'name')||!p.board.includes(null)||p.board.some(x=>x?.key==='relief')||this.effects.some(e=>e.owner===o&&e.code==='relief1'))return {score:-100};
 const lead=this.c.cards.relief.deploy*this.c.deployScale+this.c.responseWindow;
 const pairs=p.board.filter(x=>this.isGarrison(x)&&(x.state==='ready'||x.state==='deploying'&&this.remaining(x)<=lead)).flatMap(out=>p.hand.filter(x=>this.isGarrison(x)).map(incoming=>({out,incoming})));
 const best=this.aiPick(pairs,x=>this.aiReliefScore(o,x.out,x.incoming,lead));return {score:best&&best.score>0?best.score+6:-100};
};
