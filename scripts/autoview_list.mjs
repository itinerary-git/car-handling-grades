// Collect Autoview (오토뷰) road-test videos from public YouTube pages only (/playlist and /watch are
// allowed by robots.txt). Sources: the channel uploads list, the channel's brand playlists, and extra
// video ids passed in EXTRA_IDS (comma separated, e.g. found by web search).
// Output: data/autoview_videos.json  (id, title, date, chapter seconds for 핸들링 and 기본 안정성)
import fs from 'node:fs';
import { hasApi, apiPlaylist, apiVideos } from './yt_api.mjs';

const H = { 'User-Agent': 'Mozilla/5.0', 'Accept-Language': 'ko' };
const CH = 'UCfcgDLazgMa1L92Kl3r9ZAA';
const OUT = new URL('../data/autoview_videos.json', import.meta.url);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const get = async (u) => (await fetch(u, { headers: H, signal: AbortSignal.timeout(20000) })).text();
const unq = (s) => JSON.parse('"' + s + '"');
const STR = '((?:[^"\\\\]|\\\\.)*)'; // JSON string body
const MIN_DATE = '2024-05-18'; // records start at the 2024 Honda Accord Hybrid video; older ones are dropped
const isRoadTest = (t) => /로드테스트|\[리뷰\]|roadtest|로드 테스트/i.test(t);
// titles like "진짜 이 가격? 결국 성능이... 2027 포르쉐 카이엔 터보 쿠페 리뷰" have no road-test tag:
// take any "리뷰" title (not 1분 리뷰 / 프리뷰 / 바이크 / 타이어 / gadgets) and keep it only if its
// description has a 핸들링 or 기본 안정성 chapter
const maybeRoadTest = (t) => /리뷰/.test(t) && !/1분 ?리뷰|프리뷰|바이크|타이어|블랙박스|블박|진단기|First Impression/i.test(t);
const keep = (v) => isRoadTest(v.title) || (maybeRoadTest(v.title) && (v.handling != null || v.stability != null));

const old = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : [];
const byId = new Map(old.map((v) => [v.id, { ...v, title: null, oldTitle: v.title }])); // titles are re-read each run (playlist, else watch page)
for (const id of (process.env.EXTRA_IDS || '').split(',').filter(Boolean)) {
  if (!byId.has(id)) byId.set(id, { id, title: null, source: 'search' });
}

let listed = 0; // videos seen in the channel lists this run (0 = YouTube gave nothing)
if (hasApi()) {
  for (const { id, title } of await apiPlaylist('UU' + CH.slice(2))) {
    listed++;
    if (byId.has(id)) byId.get(id).title = title;
    else if (isRoadTest(title) || maybeRoadTest(title)) byId.set(id, { id, title, source: 'UU' + CH.slice(2) });
  }
}
const plPage = hasApi() ? '' : await get(`https://www.youtube.com/channel/${CH}/playlists`);
const lists = hasApi() ? [] : ['UU' + CH.slice(2), ...new Set([...plPage.matchAll(/list=(PLwM2uSSObhm[\w-]+)/g)].map((m) => m[1]))];
// In the playlist JSON each item's title comes BEFORE its contentId, so pair every id with the nearest preceding title.
const idRe = /"contentId":"([\w-]{11})"/g;
const titleItemRe = new RegExp('"lockupMetadataViewModel":\\{"title":\\{"content":"' + STR + '"', 'g');
for (const list of lists) {
  const h = await get(`https://www.youtube.com/playlist?list=${list}`);
  const titles = [...h.matchAll(titleItemRe)].map((m) => [m.index, unq(m[1])]);
  for (const m of h.matchAll(idRe)) {
    const prev = titles.filter(([i]) => i < m.index).pop();
    if (!prev) continue;
    listed++;
    const [, title] = prev;
    const id = m[1];
    if (byId.has(id)) byId.get(id).title = title; // overwrite titles stored by the old, mis-paired parser
    else if (isRoadTest(title) || maybeRoadTest(title)) byId.set(id, { id, title, source: list });
  }
  await sleep(400);
}

if (!listed) throw new Error('Autoview channel lists could not be read (0 videos)');

// keep the stored title when YouTube does not give one this run (GitHub Actions runners often get no titles):
// a known video must never drop out of the list because a page failed to load
for (const v of byId.values()) if (!v.title && v.oldTitle) v.title = v.oldTitle;

const descRe = new RegExp('"shortDescription":"' + STR + '"');
const titleRe = new RegExp('"title":"' + STR + '","lengthSeconds"');
const dateRe = new RegExp('"publishDate":"' + STR + '"');
const chapter = (desc, re) => {
  const line = desc.split('\n').find((l) => re.test(l) && /^\s*\d{1,2}:\d{2}/.test(l));
  return line ? line.trim().split(/\s+/)[0].split(':').reduce((a, b) => a * 60 + Number(b), 0) : null;
};
if (hasApi()) {
  const todo = [...byId.values()].filter((v) => !v.date || !v.title);
  const meta = new Map((await apiVideos(todo.map((v) => v.id))).map((m) => [m.id, m]));
  for (const v of todo) {
    const m = meta.get(v.id);
    if (!m) continue;
    v.title = v.title || m.title;
    v.date = m.date.slice(0, 10);
    v.handling = chapter(m.desc, /핸들링/);
    v.stability = chapter(m.desc, /기본 ?안정성|긴급 ?회피/);
  }
}
for (const v of byId.values()) {
  if ((v.date && v.title) || hasApi()) continue;
  const h = await get(`https://www.youtube.com/watch?v=${v.id}`);
  const pick = (re) => { const m = h.match(re); return m ? unq(m[1]) : ''; };
  const desc = pick(descRe);
  v.title = v.title || pick(titleRe);
  v.date = pick(dateRe).slice(0, 10);
  v.handling = chapter(desc, /핸들링/);
  v.stability = chapter(desc, /기본 ?안정성|긴급 ?회피/);
  await sleep(350);
}
for (const v of byId.values()) delete v.oldTitle;
const all = [...byId.values()].filter((v) => v.title && keep(v) && (v.date || '') >= MIN_DATE).sort((a, b) => (b.date || '').localeCompare(a.date || ''));
fs.writeFileSync(OUT, JSON.stringify(all, null, 1));
console.log('videos', all.length, 'with handling chapter', all.filter((v) => v.handling != null).length);
