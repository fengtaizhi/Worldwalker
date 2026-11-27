const base = require('./learned-policy.cjs');
const { cardFaction } = require('./draft.cjs');
const { createEnvironment } = require('./training-environment.cjs');

function featureNames(cards) {
  return [...Object.keys(cards).map(key => 'card.' + key),
    ...['weave','ember','snowline','shadow','neutral'].map(faction => 'faction.' + faction),
    'attribute.attack','attribute.health','attribute.deploy','attribute.unit',
    'context.sameFaction','context.duplicates','context.collection','camp.size'];
}
const weight = (model,key) => model[key] || 0;
function value(cards,key,deck,model) {
  const card=cards[key],faction=cardFaction(cards,key);
  const similar=deck.filter(id=>cardFaction(cards,id)===faction).length/Math.max(1,deck.length);
  return weight(model,'card.'+key)+weight(model,'faction.'+faction)
    +weight(model,'attribute.attack')*(card.atk||0)/5
    +weight(model,'attribute.health')*(card.hp||0)/5
    +weight(model,'attribute.deploy')*card.deploy/10
    +weight(model,'attribute.unit')*Number(card.kind==='unit')
    +weight(model,'context.sameFaction')*similar
    +weight(model,'context.duplicates')*Math.min(5,deck.filter(id=>id===key).length);
}
// The seed only breaks ties. It does not consume the campaign's randomness stream.
function tie(seed,text) {
  let hash=seed>>>0;
  for(const c of text)hash=Math.imul(hash^c.charCodeAt(0),16777619)>>>0;
  return hash/4294967296*1e-10;
}
function packValue(cards,pack,run,cap,model) {
  const trial=[...run.deck];let score=0;
  for(const key of pack){
    score+=value(cards,key,trial,model)*(trial.length<cap?1:Math.tanh(weight(model,'context.collection')));
    trial.push(key);
  }
  return score+tie(run.seed,run.current+':'+pack.join(','));
}
function editDeck(cards,run,settings,model) {
  const pool=[...run.deck,...run.collection],deck=[];
  const size=Math.min(pool.length,settings.deckMax,settings.deckMin+Math.max(0,Math.round(weight(model,'camp.size')*4)));
  while(deck.length<size){
    const values=new Map();
    const score=key=>{
      if(!values.has(key))values.set(key,value(cards,key,deck,model)+tie(run.seed,run.current+':'+deck.length+':'+key));
      return values.get(key);
    };
    let best=0;
    for(let i=1;i<pool.length;i++)if(score(pool[i])>score(pool[best]))best=i;
    deck.push(pool.splice(best,1)[0]);
  }
  return[deck,pool];
}
function createExperiment(html,experiment) {
  const frozen=experiment.frozen;
  const policy={...base,packValue,editDeck,
    routeValue:(node,run,settings)=>base.routeValue(node,run,settings,frozen),
    relicValue:id=>base.relicValue(id,frozen),
    installLearnedPolicy(Game){const models=base.installLearnedPolicy(Game);return{set(game){models.set(game,frozen);}};}
  };
  const env=createEnvironment(html,policy),episode=env.episode;
  env.episode=function(seed,model,options){
    const result=episode(seed,{...model,'shop.value':frozen['shop.value']||0},options);
    result.reward=(result.result.outcome==='won'?100:-100)+result.result.wins;
    return result;
  };
  return env;
}
module.exports={featureNames,value,packValue,editDeck,createExperiment};
