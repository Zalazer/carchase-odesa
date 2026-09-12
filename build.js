#!/usr/bin/env node
/* Assemble the single-file game from template.html + project.json.
 *   node build.js [--out=FILE] [--verify]
 */
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const ROOT = __dirname;
const argv = process.argv.slice(2);
const flag = (n) => { const a = argv.find(x => x.startsWith('--' + n + '=')); return a ? a.slice(n.length + 3) : null; };
const proj = JSON.parse(fs.readFileSync(path.join(ROOT, 'project.json'), 'utf8'));
const data = proj.data || {};
const MARK = /\/\*@XINLINE:([\w.]+)\*\//g;
const rd = (rel) => fs.readFileSync(path.join(ROOT, rel)).toString('latin1');
let html = rd('template.html');
for (const rel of proj.files) {
  const mark = '<!--@SCRIPT:' + rel + '|';
  const at = html.indexOf(mark);
  if (at < 0) { console.error('missing marker ' + mark); process.exit(1); }
  const end = html.indexOf('-->', at);
  const attrs = html.slice(at + mark.length, end);
  const marker = html.slice(at, end + 3);
  let code = rd(rel);
  code = code.replace(MARK, (m, id) => {
    if (!data[id]) return m;              /* marker already a comment in the source build */
    return rd(data[id]);
  });
  html = html.replace(marker, () => '<script' + (attrs.trim() ? ' ' + attrs.trim() : '') + '>' + code + '</script>');
}
const buf = Buffer.from(html, 'latin1');
const sha = crypto.createHash('sha256').update(buf).digest('hex');
if (argv.includes('--verify')) {
  const want = proj.sha256;
  console.log('sha256 ' + sha);
  console.log(want ? (sha === want ? 'VERIFY OK' : 'VERIFY FAIL, expected ' + want) : 'no sha256 in project.json');
  process.exit(want && sha !== want ? 1 : 0);
}
const out = flag('out') || path.join(ROOT, 'dist', proj.source || 'index.html');
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, buf);
console.log('wrote ' + out + ' (' + (buf.length / 1048576).toFixed(2) + ' MB) sha256 ' + sha);
