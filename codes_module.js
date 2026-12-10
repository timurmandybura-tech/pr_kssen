// ══ CODES — база хэшей в codes.json (GitHub Pages) ══
// Обновить коды = залить новый codes.json в репо. HTML трогать не надо.
// Формат: {"codes": {"<sha256>": {"t": "vip", "exp": "2027-01-31"}}}

const CODES_URL = 'codes.json';
const ACCESS_KEY = 'rr_access';

// Фолбэк, если codes.json недоступен (file://, оффлайн) — три старых кода
const FALLBACK_CODES = {
  'b5d0142eec88617f13f2898a2a60502de10d237119f24a8407a639af2b6c5014': 'base',
  '65af08e437d0b48e9ae3eb708a006e8413c4d76938791c54fa202f4abe5e26b5': 'full',
  '9f716e7d55c09092ea8024be485856ffc407c23399d67d4b087595a280896a46': 'vip'
};

// Синхронная реализация SHA-256 (чистый JS, работает и по file://, и по HTTPS)
function sha256hex(ascii) {
  function rightRotate(value, amount) {
    return (value >>> amount) | (value << (32 - amount));
  }

  var mathPow = Math.pow;
  var maxWord = mathPow(2, 32);
  var lengthProperty = 'length';
  var i, j;
  var result = '';

  var words = [];
  var asciiBitLength = ascii[lengthProperty] * 8;

  var hash = sha256hex.h = sha256hex.h || [];
  var k = sha256hex.k = sha256hex.k || [];
  var primeCounter = k[lengthProperty];

  var isComposite = {};
  for (var candidate = 2; primeCounter < 64; candidate++) {
    if (!isComposite[candidate]) {
      for (i = 0; i < 313; i += candidate) {
        isComposite[i] = candidate;
      }
      hash[primeCounter] = (mathPow(candidate, 0.5) * maxWord) | 0;
      k[primeCounter++] = (mathPow(candidate, 1 / 3) * maxWord) | 0;
    }
  }

  ascii += '\x80';
  while (ascii[lengthProperty] % 64 - 56) ascii += '\x00';
  for (i = 0; i < ascii[lengthProperty]; i++) {
    j = ascii.charCodeAt(i);
    if (j >> 8) return '';
    words[i >> 2] |= j << ((3 - i) % 4) * 8;
  }
  words[words[lengthProperty]] = ((asciiBitLength / maxWord) | 0);
  words[words[lengthProperty]] = (asciiBitLength);

  for (j = 0; j < words[lengthProperty];) {
    var w = words.slice(j, j += 16);
    var oldHash = hash;
    hash = hash.slice(0, 8);

    for (i = 0; i < 64; i++) {
      var w15 = w[i - 15], w2 = w[i - 2];

      var a = hash[0], e = hash[4];
      var temp1 = hash[7]
        + (rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25))
        + ((e & hash[5]) ^ ((~e) & hash[6]))
        + k[i]
        + (w[i] = (i < 16) ? w[i] : (
            w[i - 16]
            + (rightRotate(w15, 7) ^ rightRotate(w15, 18) ^ (w15 >>> 3))
            + w[i - 7]
            + (rightRotate(w2, 17) ^ rightRotate(w2, 19) ^ (w2 >>> 10))
          ) | 0
        );
      var temp2 = (rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22))
        + ((a & hash[1]) ^ (a & hash[2]) ^ (hash[1] & hash[2]));

      hash = [(temp1 + temp2) | 0].concat(hash);
      hash[4] = (hash[4] + temp1) | 0;
    }

    for (i = 0; i < 8; i++) {
      hash[i] = (hash[i] + oldHash[i]) | 0;
    }
  }

  for (i = 0; i < 8; i++) {
    for (j = 3; j + 1; j--) {
      var b = (hash[i] >> (j * 8)) & 255;
      result += ((b < 16) ? 0 : '') + b.toString(16);
    }
  }
  return result;
}

function normCode(s) {
  return String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
}

function parseCodes(o) {
  const db = {};
  Object.keys(o || {}).forEach(h => {
    const v = o[h];
    db[h.toLowerCase()] = typeof v === 'string'
      ? { t: v, exp: '' }
      : { t: (v && v.t) || 'base', exp: (v && v.exp) || '' };
  });
  return db;
}

let CODES_DB = null, CODES_ONLINE = false;

const CODES_READY = (function () {
  if (/[?&]reset=1/.test(location.search)) {
    try {
      ['rr_access', 'rr_tier', 'rr_hash', 'rr_used_codes', 'rr_used'].forEach(k => localStorage.removeItem(k));
    } catch (e) {}
  }
  const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const to = setTimeout(() => { if (ctl) ctl.abort(); }, 3500);
  return fetch(CODES_URL + '?t=' + Date.now(), {
    cache: 'no-store',
    signal: ctl ? ctl.signal : undefined
  })
    .then(r => {
      if (!r.ok) throw new Error('http ' + r.status);
      return r.json();
    })
    .then(j => {
      CODES_DB = parseCodes(j.codes);
      CODES_ONLINE = true;
    })
    .catch(() => {
      CODES_DB = parseCodes(FALLBACK_CODES);
      CODES_ONLINE = false;
    })
    .then(() => clearTimeout(to));
})();

function codeExpired(e) {
  return !!(e && e.exp && Date.now() > Date.parse(e.exp + 'T23:59:59'));
}

function lookupCode(raw) {
  const n = normCode(raw);
  if (!n) return { ok: false, msg: 'Введи код' };
  const h = sha256hex(n), e = (CODES_DB || {})[h];
  if (!e) return { ok: false, msg: 'Неверный код' };
  if (codeExpired(e)) return { ok: false, msg: 'Срок кода истёк' };
  return { ok: true, tier: e.t, hash: h };
}

function rrStoreAccess(res) {
  try {
    localStorage.setItem(ACCESS_KEY, '1');
    localStorage.setItem('rr_tier', res.tier);
    localStorage.setItem('rr_hash', res.hash);
  } catch (e) {}
}

function rrOpenGate(res) {
  rrStoreAccess(res);
  if (typeof applyTierAccess === 'function') applyTierAccess(res.tier);
  const g = document.getElementById('gate');
  if (g) g.style.display = 'none';
  document.body.classList.remove('locked');
  const pub = document.getElementById('post-unlock-btns');
  if (pub) pub.style.display = 'flex';
  if (typeof spawnConfetti === 'function') spawnConfetti();
}

function rrCloseGate() {
  try {
    ['rr_access', 'rr_tier', 'rr_hash'].forEach(k => localStorage.removeItem(k));
  } catch (e) {}
  const g = document.getElementById('gate');
  if (g) g.style.display = '';
  document.body.classList.add('locked');
}

// При каждой загрузке сверяем сохранённый доступ с актуальным codes.json
// (удалил хэш / истёк срок → человека выкидывает на gate)
function rrBoot() {
  let acc = null, h = null, t0 = 'base';
  try {
    acc = localStorage.getItem(ACCESS_KEY);
    h = localStorage.getItem('rr_hash');
    t0 = localStorage.getItem('rr_tier') || 'base';
  } catch (e) {}
  if (acc !== '1') return;
  if (CODES_ONLINE) {
    const e = h && CODES_DB[h];
    if (!e || codeExpired(e)) {
      rrCloseGate();
      return;
    }
    rrOpenGate({ tier: e.t, hash: h });
  } else {
    rrOpenGate({ tier: t0, hash: h || '' });
  }
}

CODES_READY.then(rrBoot);
