// Improved base policy experiments (no search): small rules applied before the engine AI acts.
// Selected with env BP (comma list). Exported as searchBot so bench.cjs can run it directly.
'use strict';
const RULES = new Set((process.env.BP || '').split(',').filter(Boolean));
function slot(g, o) { return g.p[o].board.findIndex((u, i) => !u && (!g.selectedSlotOpen || g.selectedSlotOpen(o, i))); }
function basePlus(g, o, baseBot) {
  if (g.running && !g.ended && g.active === o && !g.orderRequest && !g.triggerRequest) {
    const p = g.p[o];
    // mend: heal and draw as soon as possible instead of holding it.
    if (RULES.has('mend')) {
      const m = p.hand.find(h => h.key === 'mend');
      if (m && p.hand.length < g.c.handLimit) {
        const d = g.c.cards.mend;
        if (d.target) { const t = (g.targets(o, 'mend') || [])[0]; if (t) g.play(o, m.id, { owner: t.owner, id: t.id }); }
        else { const s = slot(g, o); if (s >= 0) g.play(o, m.id, null, s); }
      }
    }
    // attack: every ready monster with a charge attacks (hero if open, else the weakest enemy monster).
    if (RULES.has('attack') && g.turn > 1 && g.attackLockTurn !== g.turn) {
      for (const u of p.board) {
        if (!u || u.kind !== 'unit' || u.state !== 'ready' || !(u.charges > 0) || g.events.some(e => e.source.id === u.id)) continue;
        const ts = g.attackTargets(o) || [];
        if (!ts.length) break;
        const hero = ts.find(t => t.id === 'hero');
        const pick = hero || ts.map(t => ({ t, u: g.get(t) })).filter(x => x.u).sort((a, b) => a.u.hp - b.u.hp)[0]?.t;
        if (pick) g.attack(o, u.id, { owner: pick.owner, id: pick.id });
      }
    }
  }
  return baseBot.call(g, o);
}
module.exports = { searchBot: basePlus, OPTS: {} };
