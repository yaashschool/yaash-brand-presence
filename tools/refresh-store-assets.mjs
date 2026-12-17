#!/usr/bin/env node
// Pulls each app's real icon, screenshots and rating from Google Play, the App Store
// and the Chrome Web Store, and writes them into apps.json. Run it by hand when a
// listing changes:   node tools/refresh-store-assets.mjs
// Needs Node 18+ (built-in fetch). No packages. Nothing here runs on a schedule.
import { readFile, writeFile } from 'node:fs/promises';

const FILE = new URL('../apps.json', import.meta.url);
const UA = { 'user-agent': 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/124 Mobile Safari/537.36', 'accept-language': 'en-US,en;q=0.9' };
const MAX_SHOTS = 6;

const get = async (url) => { const r = await fetch(url, { headers: UA }); if (!r.ok) throw new Error(`${r.status} ${url}`); return r.text(); };
const meta = (html, prop) => (html.match(new RegExp(`<meta[^>]+property="${prop}"[^>]+content="([^"]+)"`)) || [])[1];
const unescape = (s) => s.replace(/&amp;/g, '&');

async function play(url) {
  const id = new URL(url).searchParams.get('id');
  const html = await get(`https://play.google.com/store/apps/details?id=${id}&hl=en&gl=US`);
  const icon = meta(html, 'og:image');
  const shots = [...html.matchAll(/<img[^>]+src="(https:\/\/play-lh\.googleusercontent\.com\/[^"]+)"[^>]*alt="Screenshot image"/g)]
    .map((m) => unescape(m[1]).replace(/=w\d+-h\d+.*$/, '=h720'));
  let rating, ratingCount;
  for (const m of html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)) {
    try { const j = JSON.parse(m[1]); if (j.aggregateRating) { rating = Number(j.aggregateRating.ratingValue); ratingCount = Number(j.aggregateRating.ratingCount); } } catch {}
  }
  return { icon: icon && unescape(icon).replace(/=[^=]*$/, '=s256'), shots: [...new Set(shots)].slice(0, MAX_SHOTS), rating, ratingCount };
}

async function apple(ids) {
  const j = JSON.parse(await get(`https://itunes.apple.com/lookup?id=${ids.join(',')}&country=us`));
  return Object.fromEntries((j.results || []).map((x) => [String(x.trackId), {
    icon: x.artworkUrl512 || x.artworkUrl100, shots: (x.screenshotUrls || []).slice(0, MAX_SHOTS),
    rating: x.averageUserRating, ratingCount: x.userRatingCount }]));
}

async function chrome(url) {
  const html = await get(url);
  const icon = meta(html, 'og:image');
  return { icon: icon && unescape(icon), shots: [] };
}

const data = JSON.parse(await readFile(FILE, 'utf8'));
const apps = data.suites.flatMap((s) => s.apps);
const ios = await apple(apps.filter((a) => a.itunesId).map((a) => a.itunesId)).catch((e) => (console.warn('App Store:', e.message), {}));

for (const a of apps) {
  const p = a.platforms || {};
  let got = null;
  try {
    if (p.playStore) got = await play(p.playStore);
    else if (p.chrome) got = await chrome(p.chrome);
  } catch (e) { console.warn(`${a.id}: ${e.message}`); }
  const i = a.itunesId && ios[a.itunesId];
  a.store = a.store || {};
  if (got) a.store.android = { shots: got.shots, rating: got.rating, ratingCount: got.ratingCount };
  if (i) a.store.ios = { shots: i.shots, rating: i.rating, ratingCount: i.ratingCount };
  a.iconUrl = (got && got.icon) || (i && i.icon) || a.iconUrl || '';
  console.log(`${a.id.padEnd(14)} icon:${a.iconUrl ? 'yes' : 'no '}  android shots:${a.store.android?.shots?.length ?? '-'}  ios shots:${a.store.ios?.shots?.length ?? '-'}`);
  await new Promise((r) => setTimeout(r, 600));
}
data.storeAssetsUpdated = new Date().toISOString().slice(0, 10);
await writeFile(FILE, JSON.stringify(data, null, 2) + '\n');
console.log('apps.json updated');
