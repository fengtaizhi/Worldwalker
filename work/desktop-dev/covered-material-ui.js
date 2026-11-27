function coveredStackMarkup(game, host, english) {
 const spell=game.coveredBy(host);
 if(!spell)return '';
 const label=english?'1 covered spell':'1 张盖放魔法';
 return '<span class="covered-stack" title="'+label+'" aria-label="'+label+'"><i aria-hidden="true"></i>1</span>';
}

function coveredMaterialMarkup(game, host, viewer, english, escape, formatSeconds) {
 if(!host||host.owner!==viewer||game.locate(host.id)?.zone!=='board')return '';
 const spell=game.coveredBy(host);
 if(!spell)return '';
 const card=game.c.cards[spell.key];
 const title=english?'Covered material':'盖放素材';
 const remaining=english?'Deployment remaining':'剩余部署';
 return '<section class="covered-material"><h3>'+title+' <span>1</span></h3>'+
  '<div class="covered-material-card"><div class="covered-material-art art-'+escape(spell.key)+'" aria-hidden="true">✦</div>'+
  '<div><strong>'+escape(card.name)+'</strong><div class="covered-material-time">'+remaining+' · '+
  formatSeconds(game.remaining(spell))+'</div></div></div><p>'+escape(card.text)+'</p></section>';
}
