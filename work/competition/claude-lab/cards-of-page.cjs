// Prints the CARDS table of a built battle page (same extraction as build.py card_data).
//   node cards-of-page.cjs work/desktop-dev/pages/en.html [key,key]
'use strict';
const fs = require('node:fs'), vm = require('node:vm');
const html = fs.readFileSync(process.argv[2], 'utf8');
const engine = [...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map(m => m[1]).find(s => s.includes('const CARDS='));
const c = { module: { exports: {} } };
vm.runInNewContext(engine, c);
const C = c.module.exports.CARDS;
const keys = process.argv[3] ? process.argv[3].split(',') : Object.keys(C);
for (const k of keys) console.log(k, JSON.stringify(C[k]));
