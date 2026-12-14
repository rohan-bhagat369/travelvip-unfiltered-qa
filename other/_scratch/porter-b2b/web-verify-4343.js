const base = 'https://api-staging.travelvip.ai';
const KEY = 'palsgcvgscvvs';
const MOB = '9921862715';

async function get(path, q) {
  const u = new URL(base + path);
  Object.entries(q).forEach(([k, v]) => {
    if (v !== undefined && v !== null) u.searchParams.set(k, String(v));
  });
  const res = await fetch(u, {
    headers: { Accept: 'application/json', 'X-Request-Id': 'req-' + Date.now() },
  });
  const t = await res.text();
  let data;
  try {
    data = JSON.parse(t);
  } catch {
    data = t;
  }
  return { status: res.status, data, url: u.toString() };
}

function extractToken(data) {
  const s = JSON.stringify(data || {});
  const m = s.match(/"auth_token"\s*:\s*"([^"]+)"/);
  return m?.[1] || null;
}

const send = await get('/api/sendOtp', {
  pid: 'smt',
  key: KEY,
  platform: 'web',
  client: 'web',
  lang: 'en',
  currency: 'INR',
  mobnum: MOB,
  callingcode: '+91',
});
console.log('send', send.status, JSON.stringify(send.data));

const otpId = send.data?.otpId || send.data?.data?.otpId;
const msgId = send.data?.msgId || send.data?.data?.msgId;

const variants = [
  { otp: '4343', callingcode: '+91' },
  { otp: '4343', callingcode: '91' },
  { otp: '4343', callingcode: '+91', otpId: otpId || 'undefined', msgId: msgId || 'undefined' },
  { otp: '4343', callingcode: '+91', otpId: '', msgId: '' },
];

let token = null;
for (const v of variants) {
  const q = {
    pid: 'smt',
    key: KEY,
    platform: 'web',
    client: 'web',
    lang: 'en',
    currency: 'INR',
    mobnum: MOB,
    ...v,
  };
  const r = await get('/api/verifyOtp', q);
  token = extractToken(r.data);
  console.log('verify', JSON.stringify(v), r.status, JSON.stringify(r.data).slice(0, 350), 'token=' + (token ? 'YES' : 'no'));
  if (token) break;
}

if (token) {
  console.log('AUTH_TOKEN_LEN', token.length);
  const fs = await import('fs');
  fs.writeFileSync('other/_scratch/porter-b2b/web/auth.json', JSON.stringify({ auth_token: token, at: new Date().toISOString() }, null, 2));
} else {
  process.exitCode = 2;
}
