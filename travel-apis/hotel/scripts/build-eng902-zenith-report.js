import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(__dirname, '..', 'reports', 'gamma-hotel-callback-stripe');
const src = path.join(OUT, 'run-1796724500134.json');
const j = JSON.parse(fs.readFileSync(src, 'utf8'));
j.baseUrl = 'https://zenith-api.travelvip.ai';
fs.writeFileSync(path.join(OUT, 'latest.json'), JSON.stringify(j, null, 2));

const A = j.partA.results;
const B = j.partB.results;
const counts = { PASS: 0, BUG: 0, CHECK: 0, 'NOT TESTED': 0 };
for (const v of [...Object.values(A), ...Object.values(B)]) {
  counts[v.status] = (counts[v.status] || 0) + 1;
}
const cell = (v) => String(v.note || v.callbackMsg || v.after || v.finalStatus || v.stripeStatus || v.detail || '')
  .replace(/\|/g, '/')
  .slice(0, 100);

let md = '# ENG-902 retest — Hotel supplier callback + Stripe race (zenith)\n\n';
md += '**Base:** `https://zenith-api.travelvip.ai`  \n';
md += '**Creds:** api-staging vgm (`.env`) · callback/SMT `pid/key=smt/palsgcvgscvvs`  \n';
md += `**At:** ${j.at}\n\n`;
md += '## Counts\n\n| PASS | BUG | CHECK | NOT TESTED |\n|---:|---:|---:|---:|\n';
md += `| ${counts.PASS || 0} | ${counts.BUG || 0} | ${counts.CHECK || 0} | ${counts['NOT TESTED'] || 0} |\n\n`;
md += '## Part A — `updateHotelBooking`\n\n| TC | Status | BR | Evidence |\n|---|---|---|---|\n';
for (const [k, v] of Object.entries(A)) {
  md += `| ${k} | **${v.status}** | ${v.br || '-'} | ${cell(v)} |\n`;
}
md += '\n## Part B — Card / Stripe (SMT)\n\n| TC | Status | BR | Evidence |\n|---|---|---|---|\n';
for (const [k, v] of Object.entries(B)) {
  md += `| ${k} | **${v.status}** | ${v.br || v.relatedBr || '-'} | ${cell(v)} |\n`;
}
md += `\n## Notes\n\n`;
md += `- Env: **zenith** (api-staging creds). Gamma had finalize cache/500 issues.\n`;
md += `- Date-stepping: unique stay per book.\n`;
md += `- A4.1/A4.2 CHECK — cancel/callback path needs review (not BUG).\n`;
md += `- B2/B3/B8/B9 NOT TESTED — Stripe webhook not pointed/controllable on host.\n`;
md += `- Probe: \`travel-apis/hotel/scripts/probe-gamma-hotel-callback-stripe.js\` · raw \`run-1796724500134.json\`\n`;

fs.writeFileSync(path.join(OUT, 'ENG-902-RETEST-ZENITH-2026-12-08.md'), md);
fs.writeFileSync(path.join(OUT, 'ENG-902-REPORT.md'), md);
console.log(md);
console.log('counts', counts);
