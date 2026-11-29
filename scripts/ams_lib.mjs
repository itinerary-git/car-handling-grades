// auto motor und sport articles for the owner to grab with GrabTxt (the site forbids automated collection,
// so Claude only suggests URLs; the owner fetches them with their own login into data/raw/refs/).
//   data/ams_wanted.json  [{ url, title, cars, why, added, guess?, retry_after? }]  (Claude adds on update)
//   data/raw/refs/        what GrabTxt saved: index*.json / index-*.txt and per-article .md/.txt with a YAML header
// amsWantedRows() feeds the owner page /ams: wanted URLs + the "technische-daten" page of every grabbed test article
// (measured values live there), each with a status: todo | retry | got.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = new URL('../', import.meta.url);
const REFS = fileURLToPath(new URL('data/raw/refs/', root));
const rd = (p, d) => (fs.existsSync(new URL(p, root)) ? JSON.parse(fs.readFileSync(new URL(p, root), 'utf8')) : d);
const norm = (u) => u.trim().replace(/^http:/, 'https:').replace(/[?#].*$/, '').replace(/\/?$/, '/');

const walk = (d) => (fs.existsSync(d) ? fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)])) : []);

// url -> { title, chars, warning, fetched_at } from every GrabTxt index and article header in data/raw/refs
export function loadRefs() {
  const got = new Map();
  const put = (url, v) => {
    if (!url || !/auto-motor-und-sport\.de/.test(url)) return;
    const k = norm(url), old = got.get(k);
    if (!old || (v.fetched_at || '') >= (old.fetched_at || '')) got.set(k, { ...old, ...Object.fromEntries(Object.entries(v).filter(([, x]) => x !== undefined && x !== '')) });
  };
  for (const f of walk(REFS)) {
    if (!/\.(json|txt|md)$/i.test(f)) continue;
    const s = fs.readFileSync(f, 'utf8');
    if (/^\s*\{/.test(s)) { // GrabTxt index.json (also saved as index-*.txt)
      try { for (const [url, v] of Object.entries(JSON.parse(s).articles || {})) put(url, { title: v.list_title || v.title, chars: v.chars, warning: v.warning || '', fetched_at: v.fetched_at }); } catch {}
      continue;
    }
    for (const m of s.matchAll(/^---\r?\n([\s\S]*?)\r?\n---/gm)) { // one header per article (a run file has many)
      const h = Object.fromEntries([...m[1].matchAll(/^(\w+):\s*"?(.*?)"?\s*$/gm)].map((x) => [x[1], x[2]]));
      put(h.url, { title: h.list_title || h.title, chars: Number(h.chars) || undefined, warning: h.warning || '', fetched_at: h.fetched_at });
    }
  }
  return got;
}

export function amsWantedRows() {
  const refs = loadRefs();
  const used = new Set(rd('data/ams_tests.json', []).map((q) => norm(q.url)));
  const rows = new Map();
  for (const w of rd('data/ams_wanted.json', [])) rows.set(norm(w.url), { ...w, url: norm(w.url), from: 'claude' });
  // every grabbed test article has its measured values on a separate "technische-daten" page
  for (const [url, r] of refs) {
    if (!/\/(test|elektroauto|fahrbericht)\/[^/]+\/$/.test(new URL(url).pathname)) continue;
    const td = url + 'technische-daten/';
    if (!rows.has(td)) rows.set(td, { url: td, title: `${r.title || new URL(url).pathname} (Technische Daten)`, cars: '', why: '받은 기사의 기술 데이터 표(슬라럼·차선 변경 값은 이 페이지에 있어요)', added: (r.fetched_at || '').slice(0, 10), guess: true, from: 'auto' });
  }
  // grabbed pages that came back short or behind the paywall
  const isArticle = (u) => /^\/(test|elektroauto|fahrbericht)\//.test(new URL(u).pathname);
  for (const [url, r] of refs) if (r.warning && isArticle(url) && !rows.has(url)) rows.set(url, { url, title: r.title || url, cars: '', why: '다시 받기: 본문이 짧거나 유료 잠금으로 받아졌어요(로그인 확인)', added: (r.fetched_at || '').slice(0, 10), from: 'auto' });
  // everything else already grabbed, so the page doubles as the list of what is in data/raw/refs
  for (const [url, r] of refs) if (!rows.has(url) && isArticle(url)) rows.set(url, { url, title: r.title || url, cars: '', why: '', added: (r.fetched_at || '').slice(0, 10), from: 'refs' });
  return [...rows.values()].map((w) => {
    const r = refs.get(w.url);
    const status = !r ? 'todo' : r.warning || (w.retry_after && (r.fetched_at || '') < w.retry_after) ? 'retry' : 'got';
    return { ...w, status, used: used.has(w.url), fetched: (r?.fetched_at || '').slice(0, 10), chars: r?.chars || null, warning: r?.warning || '' };
  }).sort((a, b) => ['todo', 'retry', 'got'].indexOf(a.status) - ['todo', 'retry', 'got'].indexOf(b.status) || (a.from === b.from ? 0 : a.from === 'claude' ? -1 : 1) || (b.added || '').localeCompare(a.added || ''));
}
