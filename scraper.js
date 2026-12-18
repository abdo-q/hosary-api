// Scrapes the Husary (el-hosary.com) full-Quran MP3 links and writes api.json
// Node 18+ (uses built-in fetch). No dependencies.
const fs = require('fs');

const HOME = 'https://el-hosary.com/';
// Section slug on the site; default is "المصحف المجود" (Mujawwad). Override: SECTION=mofasser node scraper.js
const SECTION = process.env.SECTION || 'elmojawed';
const MIN_ITEMS = 114; // a full Quran = 114 surahs; never overwrite api.json with less

const UA = 'Mozilla/5.0 (compatible; hosary-api-scraper/1.0; +https://github.com)';

async function get(url) {
  const res = await fetch(url, { headers: { 'User-Agent': UA, 'Accept-Language': 'ar,en;q=0.8' }, redirect: 'follow' });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return { html: await res.text(), url: res.url };
}

function mp3Links(html, base) {
  const out = [];
  const re = /(?:href|src|data-src|data-url)\s*=\s*["']([^"']+?\.mp3(?:\?[^"']*)?)["']/gi;
  let m;
  while ((m = re.exec(html))) {
    try { out.push(new URL(m[1].replace(/&amp;/g, '&'), base).href); } catch (_) {}
  }
  // bare URLs inside scripts/text
  const re2 = /https?:\/\/[^\s"'<>\\]+?\.mp3/gi;
  while ((m = re2.exec(html))) out.push(m[0]);
  return out;
}

function sectionLink(html, base) {
  const re = /href\s*=\s*["']([^"']*)["']/gi;
  let m;
  while ((m = re.exec(html))) {
    if (m[1].toLowerCase().includes(SECTION.toLowerCase())) {
      try { return new URL(m[1], base).href; } catch (_) {}
    }
  }
  return new URL(`/${SECTION}/`, base).href;
}

(async () => {
  const home = await get(HOME);
  const urls = new Set(mp3Links(home.html, home.url));

  const page = await get(sectionLink(home.html, home.url));
  console.log('section page:', page.url, 'html length:', page.html.length);
  if (process.env.DEBUG_HTML || !mp3Links(page.html, page.url).length) {
    const h = page.html, i = h.search(/mp3/i);
    console.log('title:', (h.match(/<title>([^<]*)/i) || [])[1]);
    console.log('mp3 mentions:', (h.match(/mp3/gi) || []).length, '| <a> tags:', (h.match(/<a\s/gi) || []).length, '| <audio>:', (h.match(/<audio/gi) || []).length, '| <script>:', (h.match(/<script/gi) || []).length, '| <iframe>:', (h.match(/<iframe/gi) || []).length);
    console.log('first mp3 context:', i < 0 ? 'none' : h.slice(Math.max(0, i - 200), i + 200).replace(/\s+/g, ' '));
    console.log('body start:', h.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, '').replace(/\s+/g, ' ').slice(0, 600));
    console.log('hrefs sample:', [...h.matchAll(/href\s*=\s*["']([^"']+)["']/gi)].slice(0, 40).map((m) => m[1]).join(' | '));
  }
  mp3Links(page.html, page.url).forEach((u) => urls.add(u));

  // unique by lower-cased URL without the www. prefix
  const seen = new Map();
  for (const u of urls) {
    const k = u.toLowerCase().replace('://www.', '://');
    if (!seen.has(k)) seen.set(k, u);
  }
  const list = [...seen.values()].map((u) => ({ audio_url: u, file: decodeURIComponent(new URL(u).pathname.split('/').pop()) }));

  const nums = list.map((x) => parseInt((x.file.match(/\d+/) || [''])[0], 10));
  const numeric = nums.every((n) => Number.isInteger(n)) && new Set(nums).size === nums.length;
  const items = list
    .map((x, i) => ({ id: numeric ? nums[i] : i + 1, file: x.file, audio_url: x.audio_url }))
    .sort((a, b) => a.id - b.id);

  console.log(`found ${items.length} unique MP3 links`);
  if (items.length < MIN_ITEMS) {
    console.error(`Expected at least ${MIN_ITEMS} links - leaving api.json untouched.`);
    process.exit(1);
  }
  fs.writeFileSync('api.json', JSON.stringify(items, null, 2) + '\n');
  console.log('api.json written');
})().catch((e) => { console.error(e); process.exit(1); });
