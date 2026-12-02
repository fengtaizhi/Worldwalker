// Battle feedback (2026-12-01): make hidden or delayed rule events visible, like a revealed secret.
// Three moments per event: armed / activated (a close-up or banner says who did what), resolved (a banner states the
// result), lasting (markers on heroes and cards with the reason on hover).
// Close-ups follow the activation rhythm of digital card games (Master Duel style): the card fills the centre for a
// moment with the activating side and the effect, and time is frozen while it plays.
// Events: 树影「伏期」 (Ambush; both sides see that one is armed — owner's decision), 持盾卫士① (attack lock),
// 灰盾守誓者② / 潮岸守誓者② (hero protection: close-up, marker, floating "0" per blocked hit, end banner),
// 换防号角② (replaces a battle destruction: close-up naming the saved monster), turn-end banishment of unfinished
// deployments (red pulse in the last 8 seconds, then a banner naming what each side lost).
// The engine is not changed: events are read from the battle log and from Game.prototype.delayControl, and markers are
// added after every render().
(function installBattleFeedback() {
  if (typeof game === 'undefined' || !game || typeof render !== 'function') return;
  const proto = Object.getPrototypeOf(game);
  if (proto.__battleFeedbackInstalled) return;
  proto.__battleFeedbackInstalled = true;
  const en = () => game.p?.[0]?.name === 'You';
  const T = (zh, english) => (en() ? english : zh);
  const short = key => game.c.cards[key]?.short || game.c.cards[key]?.name || key;
  const keyOfShort = s => Object.keys(game.c.cards).find(k => game.c.cards[k].short === s || game.c.cards[k].name === s);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const name = o => game.p[o].name;
  const ownerOfName = n => game.p.findIndex(p => p.name === n);

  const style = document.createElement('style');
  style.textContent = `
#fxBannerLayer{position:fixed;inset:auto;left:50%;top:9%;transform:translateX(-50%);margin:0;padding:0;border:0;background:transparent;overflow:visible;z-index:9000;pointer-events:none;display:flex;flex-direction:column;align-items:center;gap:8px}
#fxBannerLayer:not(:popover-open){display:none}
.fx-banner{min-width:300px;max-width:min(620px,88vw);padding:12px 22px;border-radius:10px;background:linear-gradient(#2b2236f2,#1b1524f2);border:2px solid #b48ad8;box-shadow:0 0 0 3px #0008,0 10px 40px #000a,0 0 30px #9b6bd055;color:#f3e9ff;text-align:center;animation:fxIn .22s ease-out,fxOut .35s ease-in forwards;animation-delay:0s,var(--fx-hold,2.2s)}
.fx-banner b{display:block;font-size:20px;letter-spacing:.06em;color:#e7c8ff}
.fx-banner span{display:block;margin-top:4px;font-size:14px;color:#d9cfe6}
.fx-banner.fx-result{border-color:#d98a8a}.fx-banner.fx-result b{color:#ffc9c9}
.fx-banner.fx-ward{border-color:#7cc4e8;background:linear-gradient(#162a38f2,#0f1c26f2)}.fx-banner.fx-ward b{color:#bfe6ff}
.fx-banner.fx-lock{border-color:#e0a04a;background:linear-gradient(#33281af2,#1f1810f2)}.fx-banner.fx-lock b{color:#ffd79a}
@keyframes fxIn{from{opacity:0;transform:translateY(-10px) scale(.96)}to{opacity:1;transform:none}}
@keyframes fxOut{to{opacity:0;transform:translateY(-6px)}}
#fxCutIn{position:fixed;inset:0;width:100vw;height:100vh;max-width:none;max-height:none;margin:0;padding:0;border:0;background:radial-gradient(ellipse at center,#0000 25%,#000b 100%);overflow:hidden;z-index:9001;pointer-events:none;place-items:center}
#fxCutIn:popover-open,#fxCutIn.fx-open{display:grid}
#fxCutIn:not(:popover-open):not(.fx-open){display:none}
.fx-cut{--glow:#e07a6a;display:flex;flex-direction:column;align-items:center;gap:10px;animation:cutIn .3s cubic-bezier(.2,1.4,.4,1) both,cutOut .3s ease-in forwards;animation-delay:0s,var(--fx-hold,1.3s)}
.fx-cut.fx-mine{--glow:#6fb6e8}
.fx-cut::before{content:'';position:absolute;left:50%;top:50%;width:760px;height:760px;margin:-380px 0 0 -380px;border-radius:50%;background:conic-gradient(from 0deg,transparent 0 8%,color-mix(in srgb,var(--glow) 35%,transparent) 10%,transparent 12% 33%,color-mix(in srgb,var(--glow) 35%,transparent) 35%,transparent 37% 58%,color-mix(in srgb,var(--glow) 35%,transparent) 60%,transparent 62% 83%,color-mix(in srgb,var(--glow) 35%,transparent) 85%,transparent 87%);animation:cutRays 2.4s linear infinite;z-index:-1;opacity:.55}
.fx-cut-who{font-size:15px;letter-spacing:.35em;color:#fff;background:var(--glow);padding:3px 16px;border-radius:999px;box-shadow:0 0 18px var(--glow)}
.fx-cut-card{width:230px;box-shadow:0 0 0 3px var(--glow),0 0 40px var(--glow),0 20px 60px #000c;border-radius:12px}
.fx-cut-card .previewArt{height:250px}
.fx-cut-name{font-size:24px;font-weight:bold;color:#fff;text-shadow:0 0 12px var(--glow),0 2px 4px #000}
.fx-cut-effect{max-width:440px;text-align:center;font-size:15px;line-height:1.5;color:#f2ece0;background:#000a;border:1px solid var(--glow);border-radius:8px;padding:8px 14px}
@keyframes cutIn{from{opacity:0;transform:scale(.55) rotate(-4deg)}to{opacity:1;transform:none}}
@keyframes cutOut{to{opacity:0;transform:scale(.8) translateY(-30px)}}
@keyframes cutRays{to{transform:rotate(360deg)}}
.fx-hero-badges{display:flex;flex-direction:column;align-items:center;gap:3px;margin:4px 0 2px}
.fx-hero-badge{display:inline-block;white-space:nowrap;padding:2px 8px;border-radius:999px;background:#3a2850;border:1px solid #b48ad8;color:#efdcff;font-size:12px;font-style:normal;cursor:help}
.fx-hero-badge.fx-lock{background:#3d2c12;border-color:#e0a04a;color:#ffe1a8}
.fx-hero-badge.fx-ward{background:#1d3446;border-color:#7cc4e8;color:#d8f1ff}
.fx-float{position:fixed;z-index:8999;pointer-events:none;transform:translate(-50%,-50%);font-weight:bold;font-size:18px;color:#d8f1ff;text-shadow:0 0 8px #4fb0e8,0 2px 3px #000;white-space:nowrap;animation:fxFloat 1.3s ease-out forwards}
@keyframes fxFloat{0%{opacity:0;transform:translate(-50%,-30%) scale(.8)}15%{opacity:1;transform:translate(-50%,-60%) scale(1.1)}100%{opacity:0;transform:translate(-50%,-160%) scale(1)}}
.fx-doomed{position:relative;outline:3px solid #e05a5a!important;outline-offset:-3px;animation:fxDoom 1s ease-in-out infinite}
.fx-doomed .fx-card-badge{background:#8a2c2c}
@keyframes fxDoom{50%{box-shadow:0 0 22px #e05a5acc}}
.fx-ambushed{position:relative;outline:3px solid #b48ad8!important;outline-offset:-3px;box-shadow:0 0 18px #9b6bd0aa!important}
.fx-card-badge{position:absolute;top:26px;left:4px;z-index:3;padding:1px 7px;border-radius:6px;background:#5b3b7e;color:#fff;font-size:12px;font-weight:bold;pointer-events:auto;cursor:help}`;
  document.head.append(style);

  // Both layers are manual popovers: they live in the top layer, above modal dialogs (trigger and order windows often
  // open at the same moment as the event). Re-showing one moves it to the top of the top layer.
  const popoverOK = typeof HTMLElement.prototype.showPopover === 'function';
  const makeLayer = id => { const el = document.createElement('div'); el.id = id; if (popoverOK) el.setAttribute('popover', 'manual'); document.body.append(el); return el; };
  const bannerLayer = makeLayer('fxBannerLayer'), cutLayer = makeLayer('fxCutIn');
  const open = el => { if (!popoverOK) { el.classList.add('fx-open'); return; } try { if (el.matches(':popover-open')) el.hidePopover(); el.showPopover(); } catch (e) { /* ignore */ } };
  const close = el => { if (!popoverOK) { el.classList.remove('fx-open'); return; } try { if (el.matches(':popover-open')) el.hidePopover(); } catch (e) { /* ignore */ } };

  // A modal dialog opened while a banner or close-up is up (activation order, trigger choice) would cover it: raise the
  // open layer above the new dialog once.
  new MutationObserver(records => {
    if (!records.some(r => r.target.tagName === 'DIALOG' && r.target.open)) return;
    for (const el of [bannerLayer, cutLayer]) if (popoverOK && el.matches(':popover-open')) open(el);
  }).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['open'] });

  // Time is frozen while a close-up plays (the page's own suspend flag: ticking stops, game state is untouched).
  let frozeIt = false;
  const freeze = on => {
    try {
      if (on && typeof campaignViewSuspended !== 'undefined' && !campaignViewSuspended) { campaignViewSuspended = true; frozeIt = true; }
      else if (!on && frozeIt) { campaignViewSuspended = false; frozeIt = false; }
    } catch (e) { frozeIt = false; }
  };

  // One queue for banners and close-ups, shown one at a time so a burst of events stays readable.
  const queue = [];
  let showing = false;
  const banner = (title, text, kind = '', hold = 2.2) => { queue.push({ type: 'banner', title, text, kind, hold }); if (!showing) next(); };
  const cutIn = (o, key, label, effect, hold = 1.3) => { queue.push({ type: 'cut', o, key, label, effect, hold }); if (!showing) next(); };
  function next() {
    const b = queue.shift();
    if (!b) { showing = false; close(bannerLayer); close(cutLayer); freeze(false); return; }
    showing = true;
    if (b.type === 'banner') {
      close(cutLayer); freeze(false); open(bannerLayer);
      const el = document.createElement('div');
      el.className = 'fx-banner ' + b.kind;
      el.style.setProperty('--fx-hold', b.hold + 's');
      el.innerHTML = `<b>${esc(b.title)}</b>${b.text ? `<span>${esc(b.text)}</span>` : ''}`;
      bannerLayer.append(el);
      setTimeout(() => { el.remove(); next(); }, (b.hold + 0.4) * 1000);
    } else {
      close(bannerLayer); open(cutLayer); freeze(true);
      const d = game.c.cards[b.key] || {}, mine = b.o === 0;
      const el = document.createElement('div');
      el.className = 'fx-cut' + (mine ? ' fx-mine' : '');
      el.style.setProperty('--fx-hold', b.hold + 's');
      el.innerHTML = `<div class="fx-cut-who">${esc(b.label)}</div>` +
        `<div class="fx-cut-card previewFrame ${d.kind === 'unit' ? 'monster' : 'magic'}"><div class="previewTitle">${esc(short(b.key))}<span>${d.kind === 'unit' ? T('怪', 'M') : T('魔', 'S')}</span></div>` +
        `<div class="previewArt art-${esc(b.key)}" data-art-faction="${esc(d.faction || '')}"><span>${d.kind === 'unit' ? '♜' : '✦'}</span><b>${T('异度行录', 'Worldwalker')}</b></div></div>` +
        `<div class="fx-cut-effect">${esc(b.effect)}</div>`;
      cutLayer.replaceChildren(el);
      setTimeout(() => { el.remove(); next(); }, (b.hold + 0.35) * 1000);
    }
  }
  window.battleFeedbackBanner = banner;
  window.battleFeedbackCutIn = cutIn;
  // Floating text over a hero (a blocked hit): placed at the hero portrait's current position.
  function floatOver(o, text) {
    const hero = document.getElementById('hero' + o);
    if (!hero) return;
    const r = hero.getBoundingClientRect();
    if (!r.width) return;
    const el = document.createElement('div');
    el.className = 'fx-float';
    el.textContent = text;
    el.style.left = (r.left + r.width / 2) + 'px';
    el.style.top = (r.top + r.height / 2) + 'px';
    document.body.append(el);
    setTimeout(() => el.remove(), 1400);
  }

  // Which card a 换防号角 saved: it bounces the monster just before its log line.
  const lastBounce = new WeakMap();
  const baseBounce = proto.bounce;
  if (typeof baseBounce === 'function') proto.bounce = function (u, ...rest) {
    const out = baseBounce.call(this, u, ...rest);
    if (out && u) lastBounce.set(this, { id: u.id, key: u.key, owner: u.owner, now: this.now });
    return out;
  };

  // Which monster an ambush hit: springAmbush calls delayControl(ambusher, victim, seconds) just before its log line.
  const lastDelay = new WeakMap();
  const baseDelay = proto.delayControl;
  if (typeof baseDelay === 'function') proto.delayControl = function (o, u, seconds) {
    const out = baseDelay.call(this, o, u, seconds);
    if (out && u) lastDelay.set(this, { id: u.id, key: u.key, owner: u.owner, by: o, now: this.now });
    return out;
  };

  // During tactical pause `game` is a preview copy (planning.preview); events and state belong to the live game.
  const live = () => (typeof planning !== 'undefined' && planning && planning.live) || game;

  // Turn end: the cards the engine is about to banish for unfinished deployment, recorded with its own predicate.
  const baseEndTurn = proto.endTurn;
  if (typeof baseEndTurn === 'function') proto.endTurn = function (...args) {
    const watched = this === live() && typeof this.banishesAtTurnEnd === 'function';
    const doomed = watched ? this.field().filter(u => this.banishesAtTurnEnd(u)).map(u => ({ id: u.id, key: u.key, owner: u.owner })) : [];
    const turn = this.turn;
    const out = baseEndTurn.apply(this, args);
    if (watched && doomed.length && this.turn !== turn) stateOf(this).endBanish.push({ turn, items: doomed });
    return out;
  };
  const ambushKeys = (g, o) => (g.shadowAmbush?.[o] || []).map(x => x.key);
  const states = new WeakMap();
  const guardOf = (g, o) => g.p[o].guardUntilTurn || 0;
  const stateOf = g => { let s = states.get(g); if (!s) { s = { read: 0, ambushed: new Map(), lists: [[], []], lock: null, ward: [null, null], guard: [guardOf(g, 0), guardOf(g, 1)], endBanish: [] }; states.set(g, s); } return s; };
  window.battleFeedbackState = () => { const s = stateOf(live()); return { read: s.read, lists: s.lists, lock: s.lock, ambushed: [...s.ambushed].map(([id, a]) => ({ id, ...a })) }; };

  function scanLog() {
    const g = live(), s = stateOf(g), h = g.history || [];
    for (; s.read < h.length; s.read++) {
      const text = h[s.read].text || '';
      let m;
      // 伏期 armed: "<short>：伏期" / "<short>: Ambush". The side whose list grew since the last scan set it.
      if ((m = text.match(/^(.+?)(?:：伏期|: Ambush)$/))) {
        const grew = [0, 1].filter(o => ambushKeys(g, o).length > s.lists[o].length);
        const owner = grew.length === 1 ? grew[0] : [0, 1].find(o => ambushKeys(g, o).length) ?? g.active;
        banner(T(`${name(owner)}埋下伏期`, `${name(owner)} set an Ambush`),
          T(`来源：${m[1]}。${name(1 - owner)}下一只入场的怪物本回合无法完成部署`,
            `From ${m[1]}. ${name(1 - owner)}'s next monster to enter cannot finish deploying this turn`));
        s.lists = [ambushKeys(g, 0), ambushKeys(g, 1)];
        continue;
      }
      // 伏期 triggered: revealed like a secret, with the card that set it.
      if ((m = text.match(/^伏期触发：(.+?)本回合无法完成部署$/) || text.match(/^Ambush: (.+?) cannot finish deploying this turn$/))) {
        const d = lastDelay.get(g);
        const ambusher = [0, 1].find(o => ambushKeys(g, o).length < s.lists[o].length) ?? (d ? d.by : (d?.owner === 0 ? 1 : 0));
        const source = ambusher !== undefined ? s.lists[ambusher][0] : null;
        if (d) s.ambushed.set(d.id, { key: d.key, owner: d.owner, turn: g.turn, paid: false, source });
        const effect = T(`${m[1]}本回合无法完成部署，回合结束时将被除外`, `${m[1]} cannot finish deploying this turn and will be banished at turn end`);
        if (source) cutIn(ambusher, source, T(`${name(ambusher)}的伏期触发`, `${name(ambusher)}'s Ambush`), effect);
        else banner(T('伏期触发', 'Ambush triggered'), effect);
        s.lists = [ambushKeys(g, 0), ambushKeys(g, 1)];
        continue;
      }
      // Activations with a close-up: 持盾卫士① (from hand on the opponent's turn), 灰盾守誓者② (sent from the field).
      if ((m = text.match(/^(.+?)发动「(.+?)」(\d)$/) || text.match(/^(.+?) activates “(.+?)”(\d)$/))) {
        const key = keyOfShort(m[2]), o = ownerOfName(m[1]);
        if (key === 'bulwark' && m[3] === '1' && o >= 0) {
          s.lock = { by: o, turn: g.turn };
          cutIn(o, 'bulwark', T(`${name(o)}发动`, `${name(o)} activates`) + ' ①',
            T('从手牌丢弃：本回合双方都不能发动攻击宣言', 'Discarded from hand: neither side can declare attacks this turn'));
        }
        if (key === 'guard' && m[3] === '2' && o >= 0) {
          s.ward[o] = { source: 'guard', turn: g.turn };
          cutIn(o, 'guard', T(`${name(o)}发动`, `${name(o)} activates`) + ' ②',
            T(`从场上送墓：直到${name(o)}下回合开始，${name(o)}角色受到的伤害为 0`, `Sent from the field: until ${name(o)}'s next turn starts, ${name(o)}'s hero takes 0 damage`));
        }
        continue;
      }
      // 潮岸守誓者② has no activation line: its own line, and the side whose protection grew.
      if (/^潮岸守誓者：直到己方下回合开始|^Tideshore Oathkeeper: your hero takes no damage/.test(text)) {
        const o = [0, 1].find(x => guardOf(g, x) > s.guard[x]) ?? g.active;
        s.ward[o] = { source: 'tideoath', turn: g.turn };
        cutIn(o, 'tideoath', T(`${name(o)}发动`, `${name(o)} activates`) + ' ②',
          T(`从场上进入墓地：直到${name(o)}下回合开始，${name(o)}角色受到的伤害为 0`, `Sent from the field: until ${name(o)}'s next turn starts, ${name(o)}'s hero takes 0 damage`));
        s.guard = [guardOf(g, 0), guardOf(g, 1)];
        continue;
      }
      // A hit blocked by the protection: floating "0" over that hero.
      if ((m = text.match(/^(.+?)灰盾护誓：角色伤害降为0$/) || text.match(/^(.+?)Oathkeeper Protection: hero damage reduced to 0$/))) {
        const o = ownerOfName(m[1]);
        if (o >= 0) floatOver(o, T('🛡 护誓 · 伤害 0', '🛡 Protected · 0'));
        continue;
      }
      // 换防号角② replaced a battle destruction: the saved monster went back to hand.
      if (/^换防号角代替攻击破坏$|^Relief Horn replaces battle destruction$/.test(text)) {
        const b = lastBounce.get(g);
        const o = b ? b.owner : g.active === 0 ? 1 : 0;
        const saved = b ? short(b.key) : T('怪物', 'the monster');
        cutIn(o, 'relief', T(`${name(o)}发动`, `${name(o)} activates`) + ' ②',
          T(`${saved}将被攻击破坏：从墓地除外换防号角，${saved}回到手牌`, `${saved} would be destroyed in battle: Relief Horn is banished from the graveyard and ${saved} returns to hand`));
        continue;
      }
      // 持盾卫士① resolved: attack declarations are locked for the rest of the turn.
      if (/^持盾卫士：本回合双方不能发动攻击宣言|^Shieldbearer: no new attacks this turn/.test(text)) {
        if (!s.lock || s.lock.turn !== g.turn) s.lock = { by: null, turn: g.turn };
        banner(T('禁止攻击宣言', 'Attacks locked'),
          T('本回合双方都不能发动攻击宣言；已宣言的攻击照常结算', 'Neither side can declare attacks this turn; attacks already declared still resolve'), 'fx-lock');
      }
    }
    s.lists = [ambushKeys(g, 0), ambushKeys(g, 1)];
    s.guard = [guardOf(g, 0), guardOf(g, 1)];
    // Protection: an activation is recorded first; it counts as on once the engine applies it (after the order window
    // and the 1 s resolution), and "ended" is announced only for a protection that was actually on.
    for (const o of [0, 1]) {
      const w = s.ward[o];
      if (!w) continue;
      if (g.turn < guardOf(g, o)) w.on = true;
      else if (w.on) {
        s.ward[o] = null;
        banner(T('护誓结束', 'Protection ended'), T(`${name(o)}角色恢复正常承受伤害`, `${name(o)}'s hero takes damage normally again`), 'fx-ward');
      } else if (g.turn > w.turn + 1) s.ward[o] = null;   // never applied (negated or cancelled)
    }
    // Turn end: name the cards banished for unfinished deployment (ambush victims have their own banner).
    while (s.endBanish.length) {
      const rec = s.endBanish.shift();
      const items = rec.items.filter(x => !s.ambushed.has(x.id) && (g.exiled || []).some(e => e.id === x.id));
      if (!items.length) continue;
      const side = o => items.filter(x => x.owner === o).map(x => short(x.key)).join(T('、', ', '));
      const parts = [0, 1].filter(o => side(o)).map(o => `${name(o)}${T('：', ': ')}${side(o)}`);
      banner(T('回合结束：未完成部署被除外', 'Turn end: unfinished deployments banished'), parts.join(' · '), 'fx-result', 2.6);
    }
    // 伏期 paid off: an ambushed monster has been banished.
    for (const [id, a] of s.ambushed) {
      if (a.paid) continue;
      if ((g.exiled || []).some(x => x.id === id)) {
        a.paid = true;
        banner(T('伏期兑现', 'Ambush resolved'), T(`${short(a.key)}未能完成部署，已被除外`, `${short(a.key)} did not finish deploying and was banished`), 'fx-result');
      } else if (!g.p.some(p => p.board.some(u => u && u.id === id))) a.paid = true;   // left the field another way
    }
  }

  function decorate() {
    // Markers follow what is on screen (the preview during tactical pause); the records are the live game's.
    const g = game, s = stateOf(live());
    for (const o of [0, 1]) {
      const hero = document.getElementById('hero' + o);
      if (!hero) continue;
      // Markers sit just below the round hero portrait (a sibling, so render() does not wipe them; replaced each time).
      hero.parentElement?.querySelector(`.fx-hero-badges[data-for="${o}"]`)?.remove();
      const badges = [];
      // Armed ambushes: on the ambusher's hero, visible to both sides.
      const list = (g.shadowAmbush?.[o] || []).filter(x => x.expires >= g.turn);
      if (list.length) {
        const sources = list.map(x => short(x.key)).join('、');
        badges.push(['', T(`⧗ 伏期待命${list.length > 1 ? ' ×' + list.length : ''}`, `⧗ Ambush ready${list.length > 1 ? ' ×' + list.length : ''}`),
          T(`伏期（来源：${sources}）：${name(1 - o)}下一只入场的怪物本回合无法完成部署，回合结束时被除外。有效到${name(1 - o)}下一个回合结束。`,
            `Ambush (from ${sources}): ${name(1 - o)}'s next monster to enter cannot finish deploying this turn and is banished at turn end. Lasts until the end of ${name(1 - o)}'s next turn.`)]);
      }
      // Protection (灰盾护誓 / 潮岸守誓者): until that side's next turn starts.
      if (g.turn < (g.p[o].guardUntilTurn || 0)) {
        const src = s.ward[o]?.source ? short(s.ward[o].source) : T('灰盾守誓者', 'Ashen Oathkeeper');
        badges.push(['fx-ward', T('🛡 护誓 · 伤害为0', '🛡 Protected · 0 damage'),
          T(`来源：${src}（从场上送墓）。直到${name(o)}下回合开始，${name(o)}角色受到的伤害为 0。`,
            `From ${src} (sent from the field). Until ${name(o)}'s next turn starts, ${name(o)}'s hero takes 0 damage.`)]);
      }
      // Attack lock: on both heroes for the rest of the turn.
      if (g.attackLockTurn === g.turn) {
        const by = s.lock && s.lock.turn === g.turn && s.lock.by !== null ? name(s.lock.by) : T('一方', 'a player');
        badges.push(['fx-lock', T('⛔ 禁攻 · 本回合', '⛔ No attacks · this turn'),
          T(`${by}从手牌丢弃了持盾卫士：本回合双方都不能发动攻击宣言，已宣言的攻击照常结算。下个回合恢复。`,
            `${by} discarded Shieldbearer from hand: neither side can declare attacks this turn; attacks already declared still resolve. Ends with this turn.`)]);
      }
      if (!badges.length) continue;
      const box = document.createElement('div');
      box.className = 'fx-hero-badges';
      box.dataset.for = o;
      for (const [cls, text, title] of badges) { const b = document.createElement('em'); b.className = 'fx-hero-badge ' + cls; b.textContent = text; b.title = title; box.append(b); }
      hero.after(box);
    }
    // Last 8 seconds of a turn: cards that will not finish deploying pulse red with a "将除外" badge.
    const left = g.turnEndsAt - g.now;
    if (left <= 8 && typeof g.risksTurnEndBanishment === 'function') {
      for (const p of g.p) for (const u of p.board) {
        if (!u || s.ambushed.has(u.id) || !g.risksTurnEndBanishment(u)) continue;
        const el = document.querySelector(`[data-unit="${u.id}"]`);
        if (!el) continue;
        el.classList.add('fx-doomed');
        if (!el.querySelector('.fx-card-badge')) {
          const b = document.createElement('span');
          b.className = 'fx-card-badge';
          b.textContent = T('将除外', 'Banishing');
          b.title = T(`还要 ${Math.max(0, u.readyAt - g.now).toFixed(1)} 秒才能完成部署，本回合只剩 ${Math.max(0, left).toFixed(1)} 秒：回合结束时将被除外。`,
            `Needs ${Math.max(0, u.readyAt - g.now).toFixed(1)}s more to finish deploying but the turn ends in ${Math.max(0, left).toFixed(1)}s: it will be banished at turn end.`);
          el.append(b);
        }
      }
    }
    // Ambushed monsters: outline and badge until they leave.
    for (const [id, a] of s.ambushed) {
      if (a.paid) continue;
      const el = document.querySelector(`[data-unit="${id}"]`);
      if (!el) continue;
      el.classList.add('fx-ambushed');
      if (!el.querySelector('.fx-card-badge')) {
        const b = document.createElement('span');
        b.className = 'fx-card-badge';
        b.textContent = T('伏期', 'Ambush');
        b.title = T(`被伏期命中${a.source ? '（来源：' + short(a.source) + '）' : ''}：本回合无法完成部署，回合结束时将被除外。`,
          `Hit by an Ambush${a.source ? ' (from ' + short(a.source) + ')' : ''}: cannot finish deploying this turn; banished at turn end.`);
        el.append(b);
      }
    }
  }

  const baseRender = render;
  // eslint-disable-next-line no-global-assign
  render = function (...args) {
    const out = baseRender.apply(this, args);
    try { if (typeof game !== 'undefined' && game) { scanLog(); decorate(); } } catch (e) { /* feedback must never break the battle */ }
    return out;
  };
})();
