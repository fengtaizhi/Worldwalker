// Runs in each localized UI harness, using the real TacticalPlan implementation.
run('startTutorial()');elements.get('pause').onclick();assert(run('tutorial.step===1&&!!planning'));
run("issue('play',0,game.p[0].hand.find(u=>u.key==='sacrifice').id,null,1);render()");
assert(run('planning.actions.length===1&&planning.live.p[0].board.every(u=>!u)&&planning.live.p[0].hand.length===3&&game.now===0'));
elements.get('planUndo').onclick();assert(run('tutorial.step===1&&planning.actions.length===0&&game.p[0].hand.length===3'));
run("issue('play',0,game.p[0].hand.find(u=>u.key==='sacrifice').id,null,1);render()");elements.get('tutorialNext').onclick();
run("issue('play',0,game.p[0].hand.find(u=>u.key==='rebirth').id,null,3);render()");
assert(run('tutorial.step===4&&planning.actions.length===2&&planning.live.p[0].board.every(u=>!u)'));
elements.get('planClear').onclick();assert(run('tutorial.step===1&&planning.actions.length===0&&game.p[0].hand.length===3'));
run("issue('play',0,game.p[0].hand.find(u=>u.key==='sacrifice').id,null,1)");elements.get('tutorialNext').onclick();run("issue('play',0,game.p[0].hand.find(u=>u.key==='rebirth').id,null,3);render()");
elements.get('planResume').onclick();assert(run('!planning&&tutorial.step===5&&game.running&&game.p[0].hand.length===1&&game.p[0].board[1].readyAt===game.p[0].board[3].readyAt'));
run('advanceTutorial(.25);var pausedAt=game.now');elements.get('pause').onclick();assert(run('!!planning&&!game.running'));run('advanceTutorial(.25)');assert(run('game.now===pausedAt'));
elements.get('planResume').onclick();run('advanceTutorial(.25)');assert(run('!planning&&game.now>pausedAt'));
elements.get('tutorialExit').onclick();assert(run('!tutorial&&planning===savedPlan'));
console.log('PASS tactical pause lesson: live field untouched, undo/clear, simultaneous commit, manual pause/resume and original plan restored');
