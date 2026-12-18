// Merges api.json (from scraper.js) with meta.json -> surahs.json + surah/<id>.json
const fs = require('fs');
const api = JSON.parse(fs.readFileSync('api.json', 'utf8'));
const meta = JSON.parse(fs.readFileSync('meta.json', 'utf8'));
const byId = new Map(api.map((x) => [x.id, x]));
if (byId.size < 114) throw new Error('api.json has only ' + byId.size + ' items');
const all = meta.map((m) => ({ ...m, file: byId.get(m.id).file, audio_url: byId.get(m.id).audio_url }));
fs.writeFileSync('surahs.json', JSON.stringify(all, null, 1));
fs.mkdirSync('surah', { recursive: true });
for (const s of all) fs.writeFileSync(`surah/${s.id}.json`, JSON.stringify(s, null, 1));
console.log('built surahs.json + ' + all.length + ' files');
