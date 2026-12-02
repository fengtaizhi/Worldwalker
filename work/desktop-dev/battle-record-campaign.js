// Campaign map: export the latest battle records kept by battle-record.js (2026-11-29; developer build and player
// edition).
(function installBattleRecordExport() {
  const nav = document.querySelector('header nav');
  if (!nav || document.getElementById('exportBattles')) return;
  const b = document.createElement('button');
  b.id = 'exportBattles';
  b.type = 'button';
  b.textContent = '导出最近战斗记录';
  b.title = '下载最近 40 场战斗的记录（战斗日志、每回合的完整局面和结构化操作记录）。';
  b.onclick = () => {
    let list = [];
    // The player edition's battle pages store through playerStorage (prefixed keys); read the same store here.
    const store = typeof playerStorage !== 'undefined' ? playerStorage : localStorage;
    try { list = JSON.parse(store.getItem('worldwalker-battle-records') || '[]'); } catch (e) { list = []; }
    if (!list.length) { alert('还没有战斗记录。打完一场战斗后再导出。'); return; }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify({ format: 'worldwalker-battle-records/1', exportedAt: new Date().toISOString(), records: list }, null, 1)], { type: 'application/json' }));
    a.download = 'worldwalker-recent-battles-' + new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-') + '.json';
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };
  const exportRun = document.getElementById('export');
  if (exportRun) exportRun.after(b); else nav.append(b);
})();
