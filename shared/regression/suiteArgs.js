import { randomUUID } from 'crypto';

/**
 * Parse --tags / --tags=CSV (or env fallback) into a Set of uppercase tag names.
 */
export function parseTags({ argv = process.argv.slice(2), envKey, defaults = [] } = {}) {
  const idx = argv.findIndex((a) => a === '--tags' || a.startsWith('--tags='));
  let raw = envKey ? (process.env[envKey] || '') : '';
  if (idx >= 0) {
    raw = argv[idx].includes('=') ? argv[idx].split('=')[1] : (argv[idx + 1] || '');
  }
  return new Set(
    (raw || defaults.join(','))
      .split(',')
      .map((t) => t.trim().toUpperCase())
      .filter(Boolean),
  );
}

export function want(tags, ...names) {
  return names.some((n) => tags.has(n));
}

export function envLabel(url) {
  const u = String(url || '');
  if (u.includes('staging')) return 'staging';
  if (u.includes('canary')) return 'canary';
  if (u.includes('preprod')) return 'preprod';
  return 'api';
}

/**
 * Pin staging defaults used by hotel/flight regression suites.
 * Mutates process.env only when values are missing/blank.
 */
export function ensureSuiteEnv({
  baseUrl = 'https://api-staging.travelvip.ai',
  tierId = '10546901',
  partnerPid,
} = {}) {
  if (!process.env.BASE_URL) process.env.BASE_URL = baseUrl;
  if (!process.env.TIER_ID || String(process.env.TIER_ID).trim() === '') {
    process.env.TIER_ID = tierId;
  }
  if (!process.env.CORRELATION_ID) process.env.CORRELATION_ID = randomUUID();
  if (partnerPid) {
    process.env.FLIGHT_ISSUE_PID = process.env.FLIGHT_ISSUE_PID || process.env.HOTEL_PID || partnerPid;
  }
  return {
    baseUrl: process.env.BASE_URL,
    tierId: process.env.TIER_ID,
    correlationId: process.env.CORRELATION_ID,
  };
}

export function hasFailFast(argv = process.argv.slice(2)) {
  return argv.includes('--fail-fast');
}
