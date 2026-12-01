import fs from 'fs';
import { randomUUID } from 'crypto';

for (const line of fs.readFileSync('.env', 'utf8').split(/\r?\n/)) {
  const m = line.match(/^([^#=]+)=(.*)$/);
  if (!m) continue;
  const k = m[1].trim();
  let v = m[2].trim();
  if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1);
  if (!process.env[k]) process.env[k] = v;
}

const secrets = [
  'smt_ojny1swtigd4as',
  'smt_palsgcvgscvvs',
  'ojny1swtigd4as',
  'smt_secret',
  'palsgcvgscvvs',
  'smt_vgm_ojny1swtigd4as',
];

const bases = [
  'https://canary-api.travelvip.ai',
  'https://ak-api.travelvip.ai',
  'https://api-staging.travelvip.ai',
];

for (const base of bases) {
  for (const secret of secrets) {
    const res = await fetch(`${base}/auth/partner/token`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Request-Id': randomUUID(),
      },
      body: JSON.stringify({ partner_id: 'smt', partner_secret: secret }),
    });
    const t = await res.text();
    console.log(base.replace('https://', ''), secret, res.status, t.slice(0, 120));
  }
}

// Guest login smoke on canary/ak with Web Dev smt key
const KEY = 'palsgcvgscvvs';
const PID = 'smt';
for (const base of ['https://canary-api.travelvip.ai', 'https://ak-api.travelvip.ai']) {
  const hash = Buffer.from(String(Date.now())).toString('base64');
  const q = new URLSearchParams({
    key: KEY,
    pid: PID,
    platform: 'web',
    client: 'web',
    lang: 'en',
    currency: 'INR',
    hash,
    user_type: 'guest',
  });
  const r = await fetch(`${base}/api/checkGuestLogin?${q}`, {
    headers: { 'X-Request-Id': randomUUID() },
  });
  const text = await r.text();
  console.log('\nguest', base, r.status, text.slice(0, 200));
}
