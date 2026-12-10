const crypto = require('crypto');

const TIERS = ['base', 'full', 'vip'];

function eq(a, b) {
  const A = Buffer.from(String(a)), B = Buffer.from(String(b));
  return A.length === B.length && crypto.timingSafeEqual(A, B);
}

// код = 3 цифры serial + 7 цифр MAC(secret, tier:serial). всего 10
function mac(secret, tier, serial) {
  const h = crypto.createHmac('sha256', secret).update(tier + ':' + serial).digest();
  return String(h.readUIntBE(0, 6) % 1e7).padStart(7, '0');
}

function codeFor(secret, tier, n) {
  const s = String(n).padStart(3, '0');
  return s + mac(secret, tier, s);
}

function tierOf(secret, code, issued) {
  if (!/^\d{10}$/.test(code)) return null;
  const s = code.slice(0, 3), m = code.slice(3);
  if (parseInt(s, 10) >= issued) return null;
  let found = null;
  for (const t of TIERS) if (eq(mac(secret, t, s), m)) found = t; // без раннего выхода
  return found;
}

function hashCode(code) {
  return crypto.createHash('sha256').update(code).digest('hex').slice(0, 16);
}

function makeToken(secret, obj) {
  const p = Buffer.from(JSON.stringify(obj)).toString('base64url');
  const s = crypto.createHmac('sha256', secret).update('tok.' + p).digest('base64url');
  return p + '.' + s;
}

function readToken(secret, tok) {
  if (typeof tok !== 'string') return null;
  const [p, s] = tok.split('.');
  if (!p || !s) return null;
  const e = crypto.createHmac('sha256', secret).update('tok.' + p).digest('base64url');
  if (!eq(e, s)) return null;
  try { return JSON.parse(Buffer.from(p, 'base64url').toString()); } catch { return null; }
}

module.exports = { TIERS, codeFor, tierOf, hashCode, makeToken, readToken };
