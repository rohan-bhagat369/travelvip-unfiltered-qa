import fs from 'fs';
import crypto from 'crypto';
import { createSignature, createTimestamp, createRequestId } from '../../../shared/lib/signature.js';

for (const line of fs.readFileSync('.env', 'utf8').split(/\r?\n/)) {
  const m = line.match(/^([^#=]+)=(.*)$/);
  if (!m) continue;
  let v = m[2].trim();
  if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1);
  if (!process.env[m[1].trim()]) process.env[m[1].trim()] = v;
}

const KEY = 'palsgcvgscvvs';
const PID = 'smt';
const PRE = 'https://preprod-api.travelvip.ai';

const hash = Buffer.from(`${Date.now()}-x`).toString('base64');
const auth = await (await fetch(`${PRE}/api/checkGuestLogin?${new URLSearchParams({
  key: KEY, pid: PID, platform: 'web', client: 'web', lang: 'en', currency: 'INR', hash, user_type: 'guest',
})}`)).json();
const token = auth.token;

async function call(pathName, query) {
  const qs = new URLSearchParams({
    key: KEY, pid: PID, platform: 'web', client: 'web', lang: 'en', currency: 'INR',
    ...Object.fromEntries(Object.entries(query).map(([k, v]) => [k, String(v)])),
  });
  const ts = createTimestamp();
  const r = await fetch(`${PRE}${pathName}?${qs}`, {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/json',
      'X-Timestamp': ts,
      'X-Signature': createSignature('', ts, process.env.SIGNING_KEY),
      'X-Request-Id': createRequestId(),
      'X-Correlation-ID': crypto.randomUUID(),
    },
  });
  const d = await r.json();
  return { status: r.status, d };
}

const cases = [
  ['meetngreet', { servicetype: 'meetngreet', airport: 'DEL', page: 1, perpage: 20 }],
  ['porter', { servicetype: 'porter', airport: 'DEL', page: 1, perpage: 20 }],
  ['dutyfree', { servicetype: 'dutyfree', airport: 'DEL', page: 1, perpage: 20 }],
  ['parking', { servicetype: 'airport_parking', airport: 'LHR', page: 1, perpage: 20 }],
  ['companion', { servicetype: 'airport_companion', airport: 'DEL', page: 1, perpage: 20 }],
  ['lounge', { servicetype: 'lounge', airport: 'DEL', page: 1, perpage: 20 }],
  ['fasttrack', { servicetype: 'fasttrack', airport: 'BOM', page: 1, perpage: 20 }],
  ['meetngreet type', { type: 'meetngreet', airport: 'DEL', page: 1, perpage: 20 }],
];

for (const [label, q] of cases) {
  const { status, d } = await call('/api/getServices', q);
  const products = d.products || d.result || d.data || [];
  const arr = Array.isArray(products) ? products : [];
  const p0 = arr[0] || null;
  console.log(label, status, 'products', arr.length, 'keys', Object.keys(d).slice(0, 10).join(','),
    'first', p0 ? {
      name: p0.name || p0.title || p0.productName,
      price: p0.price ?? p0.sellingPrice ?? p0.amount ?? p0.displayPrice,
      terminal: p0.terminal || p0.terminalName,
      airport: p0.airport || p0.airportCode,
    } : null,
    'info', d.info || null);
}

// getAppPage detail
for (const pageType of ['meetngreet', 'lounge', 'porter', 'parking', 'fasttrack', 'dutyfree', 'airportcompanion', 'meet-and-greet']) {
  const airport = pageType.includes('park') || pageType === 'parking' ? 'LHR' : (pageType === 'fasttrack' ? 'BOM' : 'DEL');
  const { status, d } = await call('/api/getAppPage', { pageType, airport, page: 1, perpage: 10, version: 2 });
  const tabs = d.tabs || d.sections || d.widgets || [];
  console.log('getAppPage', pageType, status, 'keys', Object.keys(d).slice(0, 12).join(','),
    'tabs', Array.isArray(tabs) ? tabs.length : typeof tabs,
    'sample', JSON.stringify(d).slice(0, 180));
}
