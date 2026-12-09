#!/usr/bin/env node
/**
 * Prints the live App Store and/or Play Store versions of any app.
 *
 * Usage:
 *   node scripts/check-store-versions.js --ios <bundleId> --android <packageName> [--country us]
 *
 * Pass --ios, --android, or both.
 *
 * App Store: uses Apple's public iTunes Lookup API.
 * Play Store: Google has no public API, so this parses the store page's embedded data.
 *   If Google changes the page format this may break and print "unknown".
 */

const args = process.argv.slice(2);
const arg = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] ? args[i + 1] : fallback;
};

const IOS_BUNDLE_ID = arg('ios');
const ANDROID_PACKAGE = arg('android');
const COUNTRY = arg('country', 'us');

if (!IOS_BUNDLE_ID && !ANDROID_PACKAGE) {
  console.error('Usage: node scripts/check-store-versions.js --ios <bundleId> --android <packageName> [--country us]');
  console.error('Pass --ios, --android, or both.');
  process.exit(1);
}

// The stores sit behind CDNs that can serve stale responses for hours after a release.
// A unique query param plus no-cache headers forces a fresh response.
const NO_CACHE = { 'Cache-Control': 'no-cache', Pragma: 'no-cache' };

async function appStore(bundleId) {
  const url = `https://itunes.apple.com/lookup?bundleId=${encodeURIComponent(bundleId)}&country=${COUNTRY}&_=${Date.now()}`;
  const res = await fetch(url, { headers: NO_CACHE });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const json = await res.json();
  const app = json.results && json.results[0];
  if (!app) throw new Error(`no App Store listing found for ${bundleId} in "${COUNTRY}"`);
  return {
    version: app.version,
    released: app.currentVersionReleaseDate,
    url: app.trackViewUrl,
  };
}

function dig(obj, path) {
  return path.reduce((o, k) => (o == null ? undefined : o[k]), obj);
}

async function playStore(pkg) {
  const url = `https://play.google.com/store/apps/details?id=${encodeURIComponent(pkg)}&hl=en&gl=${COUNTRY}&_=${Date.now()}`;
  const res = await fetch(url, { headers: { ...NO_CACHE, 'Accept-Language': 'en-US' } });
  if (res.status === 404) throw new Error(`no Play Store listing found for ${pkg}`);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const html = await res.text();

  let version;
  let released;

  // The app details live in the "ds:5" data block.
  const block = html.match(/AF_initDataCallback\(\{key: 'ds:5'.*?data:([\s\S]*?), sideChannel: \{\}\}\);/);
  if (block) {
    try {
      const data = JSON.parse(block[1]);
      version = dig(data, [1, 2, 140, 0, 0, 0]);
      const ts = dig(data, [1, 2, 145, 0, 1, 0]);
      if (typeof ts === 'number') released = new Date(ts * 1000).toISOString();
    } catch {
      // fall through to the regex fallback
    }
  }

  // Fallback: the version string usually appears as [[["x.y.z"]],[[[minSdk]]...
  if (!version) {
    const m = html.match(/\[\[\["(\d+(?:\.\d+)+[^"]*)"\]\],\[\[\[\d+\]\]/);
    if (m) version = m[1];
  }

  return { version: version || 'unknown (page format may have changed)', released, url };
}

function formatDate(value) {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  const formatted = d.toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZoneName: 'short',
  });
  const days = Math.floor((Date.now() - d.getTime()) / 86400000);
  const ago = days <= 0 ? 'today' : days === 1 ? '1 day ago' : `${days} days ago`;
  return `${formatted} (${ago})`;
}

async function report(label, id, fn) {
  const lines = [`${label} (${id})`];
  try {
    const r = await fn(id);
    lines.push(`  version : ${r.version}`);
    if (r.released) lines.push(`  released: ${formatDate(r.released)}`);
  } catch (e) {
    lines.push(`  error   : ${e.message}`);
    process.exitCode = 1;
  }
  return lines.join('\n');
}

function startSpinner(text) {
  if (!process.stderr.isTTY) return () => {};
  const frames = ['⠋', '⠙', '⠹', '⠸', '⠼', '⠴', '⠦', '⠧', '⠇', '⠏'];
  let i = 0;
  process.stderr.write('\x1b[?25l'); // hide cursor
  const timer = setInterval(() => {
    process.stderr.write(`\r${frames[(i = (i + 1) % frames.length)]} ${text}`);
  }, 80);
  const stop = () => {
    clearInterval(timer);
    process.stderr.write('\r\x1b[2K\x1b[?25h'); // clear line, show cursor
    process.off('SIGINT', onInt);
  };
  const onInt = () => {
    stop();
    process.exit(130);
  };
  process.on('SIGINT', onInt);
  return stop;
}

(async () => {
  const jobs = [];
  if (IOS_BUNDLE_ID) jobs.push(report('App Store', IOS_BUNDLE_ID, appStore));
  if (ANDROID_PACKAGE) jobs.push(report('Play Store', ANDROID_PACKAGE, playStore));

  const stop = startSpinner('Fetching store versions...');
  let results;
  try {
    results = await Promise.all(jobs);
  } finally {
    stop();
  }

  const sep = '---------';
  console.log([sep, ...results.flatMap((r) => [r, sep])].join('\n'));
})();
