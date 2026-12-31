/** Keep the recording checks in sync with api/endpoints/lyrics.php. */
function key(value) {
  return value.toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim();
}

function artistKey(value) {
  return key(value.replace(/\s+-\s+Topic$/iu, ''))
    .replace(/\s+(?:ft|feat|featuring|và|and|x)\s+/gu, ' ').trim();
}

function trackTitle(title, artist) {
  // Only remove presentation labels. A remix, cover or live take is a different recording.
  const name = title.replace(/\s*(?:[([]|[-|])\s*(?:official\s+)?(?:m\/?v|music video|video|audio|lyrics?|lyrics? video)\s*[)\]]?\s*$/iu, '').trim();
  const pair = name.match(/^(.+?)\s+[-|]\s+(.+)$/u);
  if (pair && artist) {
    if (artistKey(pair[1]) === artistKey(artist)) return pair[2];
    if (artistKey(pair[2]) === artistKey(artist)) return pair[1];
  }
  return name;
}

function bestMatch({ title, artist, duration }, rows) {
  let match = null;
  let score = Infinity;
  for (const row of rows) {
    if (typeof row?.trackName !== 'string' || typeof row.artistName !== 'string') continue;
    if (key(trackTitle(row.trackName, row.artistName)) !== key(title)) continue;
    if (artistKey(row.artistName) !== artistKey(artist)) continue;
    const distance = duration ? Math.abs(row.duration - duration) : 0;
    if (duration && (!(row.duration > 0) || distance > 3)) continue;
    const synced = typeof row.syncedLyrics === 'string' && row.syncedLyrics.trim();
    const plain = typeof row.plainLyrics === 'string' && row.plainLyrics.trim();
    if (!synced && !plain) continue;
    const rank = distance + (synced ? 0 : 4);
    if (rank < score) {
      score = rank;
      match = { lyrics: synced || plain, source: synced ? 'lrclib_synced' : 'lrclib_plain', is_synced: !!synced };
    }
  }
  return match;
}

async function lookup(path, params) {
  try {
    const response = await fetch('https://lrclib.net/api/' + path + '?' + new URLSearchParams(params), {
      signal: AbortSignal.timeout(4000),
      headers: { 'User-Agent': 'MinhDucEar/5.10 (web-app)' }
    });
    if (response.status === 404) return [];
    if (!response.ok) return null;
    return await response.json();
  } catch {
    return null;
  }
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'OPTIONS') return res.status(200).end();

  const query = new URL(req.url, 'http://localhost').searchParams;
  const get = name => (query.get(name) || '').trim();
  const id = get('id') || get('track_id');
  const youtube_id = get('youtube_id') || (id.startsWith('yt_') ? id.slice(3) : '');
  const title = get('title');
  const artist = get('artist');
  const seconds = Number(get('duration'));
  const duration = Number.isFinite(seconds) ? Math.max(0, Math.round(seconds)) : 0;
  const track = { title, artist, duration, youtube_id };
  const requested = { ...track, title: trackTitle(title, artist) };
  const missing = { ...track, success: false, lyrics: null, source: '', is_synced: false };
  if (!key(requested.title) || ['', 'youtube music', 'unknown artist', 'nghệ sĩ'].includes(artistKey(artist))) {
    return res.status(200).json(missing);
  }

  const params = { track_name: requested.title, artist_name: artist };
  if (duration) params.duration = duration;
  let match = bestMatch(requested, [await lookup('get', params)]);
  if (!match) {
    const rows = await lookup('search', { q: requested.title + ' ' + artist });
    if (!Array.isArray(rows)) return res.status(502).json(missing);
    match = bestMatch(requested, rows);
  }
  if (!match) return res.status(200).json(missing);
  res.setHeader('Cache-Control', 'private, max-age=3600');
  return res.status(200).json({ ...track, success: true, ...match });
}
