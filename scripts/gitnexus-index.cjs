#!/usr/bin/env node
// Indexes WormEZ with GitNexus. GitNexus does not read JavaScript inside HTML, and most of the app lives in
// inline <script> blocks in WormEZ.html. This writes those blocks to gitnexus-src/WormEZ.html.js with every
// other line blanked, so line numbers match WormEZ.html exactly, then runs `gitnexus analyze`.
// Usage: node scripts/gitnexus-index.cjs [extra analyze args]
const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');
const root = path.resolve(__dirname, '..');
const lines = fs.readFileSync(path.join(root, 'WormEZ.html'), 'utf8').split('\n');
let inScript = false;
const out = lines.map(line => {
  let keep = '';
  let rest = line;
  while (rest.length) {
    if (!inScript) {
      const m = rest.match(/<script(?![^>]*\bsrc=)(?![^>]*type="(?!module|text\/javascript)[^"]*")[^>]*>/i);
      if (!m) break;
      keep += ' '.repeat(rest.indexOf(m[0]) + m[0].length - (keep ? 0 : 0)).replace(/./g, ' ');
      rest = rest.slice(rest.indexOf(m[0]) + m[0].length); inScript = true;
    } else {
      const end = rest.search(/<\/script>/i);
      if (end < 0) { keep += rest; rest = ''; break; }
      keep += rest.slice(0, end) + ';'; rest = rest.slice(end + 9); inScript = false;
    }
  }
  return keep.trimEnd();
});
const dir = path.join(root, 'gitnexus-src');
fs.mkdirSync(dir, { recursive: true });
fs.writeFileSync(path.join(dir, 'WormEZ.html.js'), '' + out.join('\n'));
console.log(`Wrote gitnexus-src/WormEZ.html.js (${out.filter(Boolean).length} script lines)`);
const cli = process.env.GITNEXUS_CLI ? ['node', [process.env.GITNEXUS_CLI]] : ['npx', ['-y', 'gitnexus@1.6.12']];
const r = spawnSync(cli[0], [...cli[1], 'analyze', ...process.argv.slice(2), root], { stdio: 'inherit', env: { GITNEXUS_WORKER_READY_TIMEOUT_MS: '60000', ...process.env } });
process.exit(r.status ?? 1);
