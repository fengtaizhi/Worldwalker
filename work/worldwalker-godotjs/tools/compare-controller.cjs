// Compares the Godot controller test output (user://controller.json) with the same test run in Node.
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const g = JSON.parse(fs.readFileSync(process.argv[2], 'utf8').replace(/^\uFEFF/, '')).rows;
const n = require(path.join(root, 'tools/controller-test.js')).run(x => require(path.join(root, x === 'controller' ? 'bridge/battle_controller.js' : 'rules/' + x + (x.startsWith('effect') ? '.json' : '.js'))));
console.log('godot==node', JSON.stringify(g) === JSON.stringify(n), 'rows', g.length);
