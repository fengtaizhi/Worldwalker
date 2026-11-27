// Walks the campaign controller through a chapter-one route with in-memory storage. Runs in Node and Godot.
function run(load) {
  const R = load('campaign'), { CampaignController } = load('campaign_controller');
  let saved = null;
  const ctl = new CampaignController(R, { read: () => saved, write: t => { saved = t; } });
  ctl.restart();
  const out = [], seen = {};
  let v = ctl.view();
  out.push(['start', v.phase, v.map.long, v.map.extent, v.map.markers.length, v.map.markers.filter(m => m.state === 'available').length, v.story.title, v.story.button?.label]);
  for (let step = 0; step < 12 && ctl.run.phase !== 'won' && ctl.run.phase !== 'lost'; step++) {
    v = ctl.view();
    if (ctl.run.phase === 'map') {
      const target = v.map.markers.find(m => m.state === 'available');
      ctl.selectNode(target.id);
      const spec = ctl.action('enter');
      const type = ctl.C.node(ctl.run.current, ctl.run).type;
      seen[type] = (seen[type] || 0) + 1;
      if (spec) { ctl.finishBattle(true, Math.max(1, ctl.run.hp - 3)); v = ctl.view(); if (v.modal?.kind === 'packs') ctl.claim(0); }
    }
    v = ctl.view();
    if (v.modal?.kind === 'relicChoice') ctl.relicClaim(v.modal.relics[0]?.id || null);
    if (v.modal?.kind === 'shop') { if (!v.modal.items[0].disabled) ctl.buy(0); ctl.action('leaveShop'); }
    if (v.modal?.kind === 'editor') ctl.action('saveDeck');
    const phase = ctl.run.phase;
    if (phase === 'rest') ctl.action('rest');
    if (phase === 'chest') { ctl.action('chest'); const m = ctl.view().modal; if (m?.kind === 'relicChoice') ctl.relicClaim(m.relics[0]?.id || null); }
    if (phase === 'camp') ctl.action('saveDeck');
    if (phase === 'routeEvent') { const C = ctl.C, ev = C.routeEvents; const n = C.node(ctl.run.current, ctl.run); const choice = ev.options?.(ctl.run)?.[0];
      try { if (choice) ev.choose(ctl.run, choice.id ?? 0); else ev.skip?.(ctl.run); } catch {} if (ctl.run.phase === 'routeEvent') ctl.run.phase = 'map'; }
    if (phase === 'story') { ctl.C.complete(ctl.run); }
  }
  v = ctl.view();
  const reloaded = new CampaignController(R, { read: () => saved, write: () => {} });
  out.push(['walk', seen, v.phase, ctl.run.visited.length, ctl.run.deck.length, ctl.run.relics.length, ctl.run.gold, 'reload', reloaded.run.visited.length === ctl.run.visited.length]);
  out.push(['story', v.story?.kind, v.story?.title, (v.story?.camps || []).length]);

  // Chapter one boss -> chapter two, as render() does on the page.
  const boss = ctl.run.nodes.find(n => n.type === 'boss' && (n.chapter || 1) === 1);
  Object.assign(ctl.run, { current: boss.id, phase: 'battle' });
  ctl.battle = { id: boss.id };
  ctl.finishBattle(true, 20);
  if (ctl.view().modal?.kind === 'packs') ctl.claim(0);
  if (ctl.view().modal?.kind === 'relicChoice') ctl.relicClaim(null);
  v = ctl.view();
  out.push(['chapter2', v.chapter, v.chapterTitle, v.phase, v.toast.text]);

  // Walk chapter two to its ending: scenes, route events, battles, supplies.
  const kinds = {}; let scenes = [], events = 0, guard = 0;
  while (ctl.run.phase !== 'won' && ctl.run.phase !== 'lost' && guard++ < 120) {
    v = ctl.view();
    const s = v.story;
    if (v.modal?.kind === 'packs') { ctl.claim(0); continue; }
    if (v.modal?.kind === 'relicChoice') { ctl.relicClaim(v.modal.relics[0]?.id || null); continue; }
    if (v.modal?.kind === 'shop') { ctl.action('leaveShop'); continue; }
    if (v.modal?.kind === 'editor') { ctl.action('saveDeck'); continue; }
    if (s?.kind === 'scene') { scenes.push(s.title + ':' + s.choices[0].id); ctl.chapterChoice(s.choices[0].id); continue; }
    if (s?.kind === 'routeEvent') {
      events++;
      const ch = s.choices.find(c => c.available);
      if (!ch) ctl.routeChoice('fallback');
      else ctl.routeChoice(ch.index, ch.deck ? s.deckCards[0]?.key : '', ch.collection ? s.collectionCards[0]?.key : '', ch.trim ? s.trimCards.slice(0, ch.trim).map(x => x.key) : []);
      if (ctl.run.phase === 'routeEvent') ctl.routeChoice('fallback');
      continue;
    }
    const phase = ctl.run.phase;
    if (phase === 'map') {
      // Prefer route events at forks so they are covered.
      const avail = v.map.markers.filter(m => m.state === 'available');
      const target = avail.find(m => ctl.C.node(m.id, ctl.run).routeEvent) || avail[0];
      ctl.selectNode(target.id);
      const spec = ctl.action('enter');
      const type = ctl.C.node(ctl.run.current, ctl.run).type; kinds[type] = (kinds[type] || 0) + 1;
      if (spec) ctl.finishBattle(true, Math.max(1, ctl.run.hp - 2));
      continue;
    }
    if (phase === 'rest') ctl.action('rest');
    else if (phase === 'chest') { ctl.action('chest'); if (ctl.view().modal?.kind === 'relicChoice') ctl.relicClaim(null); }
    else if (phase === 'camp') ctl.action('saveDeck');
    else if (phase === 'shop') ctl.action('leaveShop');
    else if (phase === 'reward') ctl.action('reward');
    else if (phase === 'relic') ctl.relicClaim(null);
  }
  v = ctl.view();
  out.push(['chapter2-end', v.phase, ctl.run.chapterTwo?.resolution, v.story?.title, 'events', events, 'kinds', kinds, 'scenes', scenes.length, 'guard', guard]);
  return out;
}
if (typeof require !== 'undefined' && require.main === module) {
  const path = require('node:path');
  const load = n => require(path.join(__dirname, n === 'campaign_controller' ? '../bridge/campaign_controller.js' : '../rules/' + n + '.js'));
  for (const row of run(load)) console.log(JSON.stringify(row));
}
module.exports = { run };
