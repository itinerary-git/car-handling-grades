// YouTube Data API v3 helpers, used when YOUTUBE_API_KEY is set (weekly GitHub Actions run: YouTube serves its web pages
// unreliably to datacenter IPs, so new videos were missed there). Without a key the list scripts read the public pages.
// Quota: 1 unit per call; one weekly run needs well under 100 of the free 10,000 units a day.
const KEY = process.env.YOUTUBE_API_KEY || '';
export const hasApi = () => !!KEY;

async function call(path, params) {
  const u = new URL('https://www.googleapis.com/youtube/v3/' + path);
  for (const [k, v] of Object.entries(params)) if (v) u.searchParams.set(k, v);
  // the key goes in a header, never in the URL, so it cannot end up in an error message or log
  const r = await fetch(u, { headers: { 'X-Goog-Api-Key': KEY }, signal: AbortSignal.timeout(20000) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`YouTube API ${path} ${r.status}: ${j.error?.message || ''}`);
  return j;
}

// newest `pages` x 50 entries of a playlist: [{ id, title, channelId }]
export async function apiPlaylist(playlistId, pages = 4) {
  const out = [];
  let pageToken = '';
  for (let i = 0; i < pages; i++) {
    const j = await call('playlistItems', { part: 'snippet', playlistId, maxResults: '50', pageToken });
    for (const it of j.items || []) out.push({ id: it.snippet.resourceId.videoId, title: it.snippet.title, channelId: it.snippet.videoOwnerChannelId || '' });
    pageToken = j.nextPageToken;
    if (!pageToken) break;
  }
  if (!out.length) throw new Error(`YouTube API: playlist ${playlistId} is empty`);
  return out;
}

// same shape as scripts/yt_meta.mjs: [{ id, title, channel, date, desc }]
export async function apiVideos(ids) {
  const out = [];
  for (let i = 0; i < ids.length; i += 50) {
    const j = await call('videos', { part: 'snippet', id: ids.slice(i, i + 50).join(',') });
    for (const v of j.items || []) out.push({ id: v.id, title: v.snippet.title, channel: v.snippet.channelTitle, date: v.snippet.publishedAt, desc: v.snippet.description });
  }
  return out;
}
export const uploadsOf = (channelId) => 'UU' + channelId.slice(2);
