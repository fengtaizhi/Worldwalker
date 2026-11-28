// Builds a zh→en dictionary for the battle screen from the web edition's two localized battle pages.
// The zh and en pages are built from the same scripts with different string literals, so the literals
// pair up once the surrounding code is aligned. The Godot battle controller emits the zh page's
// wording; rules.js runs its view through this dictionary (longest key first), the same way the web
// campaign page applies CAMPAIGN_EN to its rendered text.
'use strict';

const CJK = /[　-〿㐀-鿿＀-￯]/;

// Splits JS source into alternating code chunks and string literals. Template literals contribute
// their static parts as literals and their ${...} expressions as code.
function tokenize(src) {
  const out = [];
  let code = '';
  const flush = () => { out.push({ code }); code = ''; };
  function template(i) {
    let text = '';
    for (; i < src.length; i++) {
      const c = src[i];
      if (c === '\\') { text += src[i] + src[i + 1]; i++; continue; }
      if (c === '`') { flush(); out.push({ str: unescape(text) }); return i; }
      if (c === '$' && src[i + 1] === '{') {
        flush(); out.push({ str: unescape(text) }); text = '';
        i = expression(i + 2);
        continue;
      }
      text += c;
    }
    return i;
  }
  function expression(i) {
    let depth = 1;
    for (; i < src.length; i++) {
      const c = src[i];
      if (c === '"' || c === "'") { i = quoted(i, c); continue; }
      if (c === '`') { i = template(i + 1); continue; }
      if (c === '/' && src[i + 1] !== '/' && regexStart(i)) { i = regex(i); continue; }
      if (c === '{') depth++;
      if (c === '}' && --depth === 0) { code += '}'; return i; }
      code += c;
    }
    return i;
  }
  function quoted(i, q) {
    let text = '';
    for (i++; i < src.length; i++) {
      if (src[i] === '\\') { text += src[i] + src[i + 1]; i++; continue; }
      if (src[i] === q) break;
      text += src[i];
    }
    flush(); out.push({ str: unescape(text) });
    return i;
  }
  // A '/' starts a regex literal when the previous significant character cannot end an expression.
  function regexStart(i) {
    let k = code.length - 1;
    while (k >= 0 && /\s/.test(code[k])) k--;
    if (k < 0) return true;
    if (/[(,=:[!&|?{};+\-*%<>~^]/.test(code[k])) return true;
    return /(?:^|[^\w$])(?:return|typeof|case|in|of|void|delete)$/.test(code.slice(Math.max(0, k - 8), k + 1));
  }
  function regex(i) {
    let cls = false;
    for (code += src[i++]; i < src.length; i++) {
      const c = src[i];
      code += c;
      if (c === '\\') { code += src[++i]; continue; }
      if (c === '[') cls = true; else if (c === ']') cls = false;
      else if (c === '/' && !cls) return i;
    }
    return i;
  }
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (c === '/' && src[i + 1] === '/') { const e = src.indexOf('\n', i); i = e < 0 ? src.length : e; code += '\n'; continue; }
    if (c === '/' && src[i + 1] === '*') { const e = src.indexOf('*/', i + 2); i = e < 0 ? src.length : e + 1; continue; }
    if (c === '/' && regexStart(i)) { i = regex(i); continue; }
    if (c === '"' || c === "'") { i = quoted(i, c); continue; }
    if (c === '`') { i = template(i + 1); continue; }
    code += c;
  }
  flush();
  return out;
}
// Evaluates the literal body as a plain string (source is the built player page, never user input).
function unescape(s) {
  if (!s.includes('\\')) return s;
  try { return require('node:vm').runInNewContext("'" + s.replace(/(^|[^\\])((?:\\\\)*)'/g, "$1$2\\'") + "'"); } catch { return s; }
}

// Pairs the literals of two token lists: identical code chunks are aligned with an LCS, and the literal
// following each aligned chunk is paired.
function pairs(zhSrc, enSrc) {
  const a = tokenize(zhSrc), b = tokenize(enSrc);
  const ca = a.map((t, i) => t.code !== undefined ? t.code : null), cb = b.map(t => t.code !== undefined ? t.code : null);
  const ia = ca.map((c, i) => c === null ? -1 : i).filter(i => i >= 0), ib = cb.map((c, i) => c === null ? -1 : i).filter(i => i >= 0);
  const n = ia.length, m = ib.length;
  const result = [];
  if (n * m > 4e7) return result;
  const dp = Array.from({ length: n + 1 }, () => new Uint32Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--)
    dp[i][j] = ca[ia[i]] === cb[ib[j]] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  for (let i = 0, j = 0; i < n && j < m;) {
    if (ca[ia[i]] === cb[ib[j]]) {
      const sa = a[ia[i] + 1], sb = b[ib[j] + 1];
      if (sa?.str !== undefined && sb?.str !== undefined) result.push([sa.str, sb.str]);
      i++; j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) i++; else j++;
  }
  return result;
}

// Returns { dictionary, conflicts } from lists of [zhScript, enScript].
function dictionary(scriptPairs) {
  const dict = {}, conflicts = [];
  for (const [zh, en] of scriptPairs) for (const [k, v] of pairs(zh, en)) {
    if (!CJK.test(k) || k === v || CJK.test(v)) continue;
    if (dict[k] === undefined) dict[k] = v;
    else if (dict[k] !== v) conflicts.push([k, dict[k], v]);
  }
  return { dictionary: dict, conflicts };
}

module.exports = { tokenize, pairs, dictionary, CJK };
