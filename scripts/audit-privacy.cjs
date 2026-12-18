'use strict';
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const ignoreDirs = new Set(['.git', 'node_modules', 'tmp']);
const textExt = new Set(['.md', '.json', '.js', '.cjs', '.mjs', '.html', '.css', '.txt', '.yml', '.yaml', '.toml']);

// Generic PII & internal corporate leak patterns
const rules = [
  {name: 'CN mobile phone number', regex: /(?<!\d)1[3-9]\d{9}(?!\d)/g},
  {name: 'Internal Feishu tenant subdomain', regex: /https?:\/\/(?!www\.|open\.|docs\.)[a-z0-9-]+\.feishu\.cn\//gi},
  {name: 'Internal Feishu applink calendar/event ID', regex: /applink\.feishu\.cn\/client\/calendar/gi},
  {name: 'Private email address', regex: /[a-zA-Z0-9._%+-]+@(?!example\.com|users\.noreply\.github\.com)[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g},
  {name: 'Windows local absolute path', regex: /[A-Za-z]:\\Users\\[^\\\s]+/g}
];

function walk(dir, out = []) {
  for (const entry of fs.readdirSync(dir, {withFileTypes: true})) {
    if (ignoreDirs.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else if (textExt.has(path.extname(entry.name).toLowerCase())) out.push(full);
  }
  return out;
}

const findings = [];
for (const file of walk(root)) {
  const rel = path.relative(root, file).replace(/\\/g, '/');
  if (rel === 'scripts/audit-privacy.cjs') continue;
  const content = fs.readFileSync(file, 'utf8');
  for (const rule of rules) {
    const matches = content.match(rule.regex);
    if (matches) {
      findings.push({file: rel, rule: rule.name, samples: [...new Set(matches)].slice(0, 3)});
    }
  }
}

if (findings.length) {
  console.error('Privacy audit FAILED. Potential sensitive data found:');
  for (const f of findings) {
    console.error(` - [${f.rule}] ${f.file}: ${f.samples.join(', ')}`);
  }
  process.exit(1);
}

console.log(JSON.stringify({status: 'clean', scannedFiles: walk(root).length - 1}));
