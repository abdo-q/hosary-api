# hosary-api

JSON API of Sheikh Al-Husary's full-Quran MP3 links (Mujawwad recitation) scraped from el-hosary.com.

- `scraper.js` – fetches the site, extracts unique MP3 links, writes `api.json` (`[{id, file, audio_url}]`).
- `.github/workflows/main.yml` – runs the scraper on every push and weekly, commits `api.json`.
- Change the recitation with `SECTION=mofasser node scraper.js` (slugs: elmojawed, mofasser, egbroadcast, shatebia, cairosound, ksabroadcast, el-moalem, warch, qaloon, eldory).

Audio files belong to their owners; this repo only lists their public links.
