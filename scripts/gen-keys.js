// KEY_SECRET=... node scripts/gen-keys.js 200
// пишет keys/base.txt keys/full.txt keys/vip.txt — это твой блокнот, в git НЕ коммитить
const fs = require('fs');
const { TIERS, codeFor } = require('../api/_lib');

const secret = process.env.KEY_SECRET;
if (!secret) { console.error('нет KEY_SECRET'); process.exit(1); }
const n = parseInt(process.argv[2] || '200', 10);
if (!(n >= 1 && n <= 1000)) { console.error('N от 1 до 1000'); process.exit(1); }

const seen = new Set();
fs.mkdirSync('keys', { recursive: true });
for (const t of TIERS) {
  const list = [];
  for (let i = 0; i < n; i++) {
    const c = codeFor(secret, t, i);
    if (seen.has(c)) { console.error('коллизия ' + c + ', смени KEY_SECRET'); process.exit(1); }
    seen.add(c); list.push(c);
  }
  fs.writeFileSync('keys/' + t + '.txt', list.join('\n') + '\n');
  console.log(t + ': ' + list.length + ' -> keys/' + t + '.txt');
}
console.log('в Vercel: KEYS_ISSUED=' + n);
