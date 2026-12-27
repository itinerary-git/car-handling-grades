// Weekly batch step: find new videos for the owner's input pages (Autoview, Quattroruote, Teknikens Värld) and list what is
// still waiting for input. Exits 1 when a list could not be read, so the workflow run is marked failed instead of silently empty.
//   node scripts/list_new.mjs [summary file]     (GitHub Actions passes $GITHUB_STEP_SUMMARY)
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { hasApi } from './yt_api.mjs';
import { expandVideos } from './autoview_lib.mjs';

const root = new URL('../', import.meta.url);
const rd = (p) => JSON.parse(fs.readFileSync(new URL(p, root), 'utf8'));
const jl = (p) => fs.readFileSync(new URL(p, root), 'utf8').trim().split('\n').filter(Boolean).map(JSON.parse);
const failed = [];
if (process.env.GITHUB_ACTIONS && !hasApi()) failed.push('YOUTUBE_API_KEY secret is not set: new videos may be missing');
// one after another: qr_list and tv_list both write data/state.json
for (const s of ['autoview_list', 'qr_list', 'tv_list']) {
  try { execFileSync('node', [`scripts/${s}.mjs`], { cwd: root, stdio: 'inherit' }); } catch { failed.push(`${s}.mjs failed`); }
}
const av = rd('data/autoview_ratings.json'), qr = rd('data/qr_ratings.json'), tv = rd('data/tv_ratings.json');
const site = 'https://moose-grade.vercel.app';
const groups = [
  ['오토뷰', '/autoview', expandVideos(rd('data/autoview_videos.json')).filter((x) => !av[x.key]).map((x) => `${x.date} ${x.car}`)],
  ['Quattroruote', '/quattroruote', jl('data/qr_stab_meta.jsonl').filter((x) => !qr[x.id]).map((x) => `${x.date.slice(0, 10)} ${x.title}`)],
  ['Teknikens Värld', '/teknikens', jl('data/tv_meta.jsonl').filter((x) => !tv[x.id]).map((x) => `${x.date.slice(0, 10)} ${x.title}`)],
];
const md = ['### 입력할 자료', ...failed.map((f) => `- ⚠️ ${f}`),
  ...groups.flatMap(([n, p, rows]) => [`**[${n}](${site}${p})** ${rows.length}개`, ...rows.sort().reverse().map((r) => `- ${r}`), ''])].join('\n');
console.log(md);
if (process.argv[2]) fs.appendFileSync(process.argv[2], md + '\n');
process.exitCode = failed.length ? 1 : 0;
