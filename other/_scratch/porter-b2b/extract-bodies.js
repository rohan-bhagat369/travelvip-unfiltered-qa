import fs from 'fs';

function deepFind(node, pred, out = []) {
  if (!node || typeof node !== 'object') return out;
  if (Array.isArray(node)) {
    node.forEach((n) => deepFind(n, pred, out));
    return out;
  }
  if (pred(node)) out.push(node);
  for (const v of Object.values(node)) deepFind(v, pred, out);
  return out;
}

for (const label of ['api', 'web']) {
  const j = JSON.parse(
    fs.readFileSync(
      `c:/Users/Rohan Bhagat/.cursor/projects/d-Travel-VIP-API-Automation/attachments/906361b4-cc71-475c-b0c3-11052d04b50f/porter_${label}.apidog.json`,
      'utf8',
    ),
  );
  console.log('====', label, '====');
  const cancels = deepFind(j, (n) => n && String(n.path || '').includes('porters/cancel'));
  for (const c of cancels) {
    console.log('CANCEL', c.method, c.path, c.name);
    console.log(JSON.stringify(c.requestBody, null, 2)?.slice(0, 1500));
  }
  const keys = ['create-booking', 'create-extra', 'porters/booking', 'decline', 'finalize', 'offers', 'sendOtp', 'verifyOtp'];
  for (const key of keys) {
    const hits = deepFind(j, (n) => n && (String(n.path || '').includes(key) || String(n.name || '').toLowerCase().includes(key.replace('/', ' '))));
    for (const h of hits) {
      if (!h.path && !h.requestBody) continue;
      console.log(key.toUpperCase(), h.method || '?', h.path || h.name);
      if (h.requestBody?.data) console.log(String(h.requestBody.data).slice(0, 900));
    }
  }
}
