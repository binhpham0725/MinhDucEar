/**
 * MinhDucEar - Vercel Serverless Function: Tracks API
 * Genuine YouTube Music Innertube API (WEB_REMIX) Integration with:
 * - Strict Songs-Only Music Filtering (params=EgWKAQIIAWoMEAMQBBAJEAoQBRAV, 45s-720s, zero vlogs/gaming/podcasts)
 * - Real YouTube Music Automix Radio (RDAMVM) for Smart-Next & Google-Account Recommendations
 * - Weighted Taste Ranking & Artist Diversity Interleaving
 */

import albumSelection from './external/albums.json' with { type: 'json' };

const historyCache = new Map(); // key: userId -> array of history items

const FIREBASE_CONFIG = {
  projectId: process.env.FIREBASE_PROJECT_ID || 'minhducear-f055d',
  apiKey: process.env.FIREBASE_API_KEY || 'AIzaSyA_dQjex_0sZj4h2rZl4Fb0Gk_aumJ-c0'
};

const FIRESTORE_BASE_URL = `https://firestore.googleapis.com/v1/projects/${FIREBASE_CONFIG.projectId}/databases/(default)/documents`;
const YTM_SONGS_ONLY_PARAMS = 'EgWKAQIIAWoMEAMQBBAJEAoQBRAV';

function cleanId(str) {
  return String(str || '').trim().toLowerCase().replace(/[^a-z0-9_]/g, '_');
}

function normalizeTitleKey(title = '') {
  return String(title || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\(.*?\)|\[.*?\]/g, '')
    .replace(/[^a-z0-9]/g, '')
    .slice(0, 42);
}

function toFirestoreFields(obj) {
  const fields = {};
  for (const [key, val] of Object.entries(obj)) {
    if (val === undefined || val === null) {
      fields[key] = { nullValue: null };
    } else if (typeof val === 'boolean') {
      fields[key] = { booleanValue: val };
    } else if (typeof val === 'number') {
      if (Number.isInteger(val)) {
        fields[key] = { integerValue: String(val) };
      } else {
        fields[key] = { doubleValue: val };
      }
    } else if (typeof val === 'string') {
      fields[key] = { stringValue: val };
    } else if (Array.isArray(val)) {
      fields[key] = {
        arrayValue: {
          values: val.map(item => {
            if (typeof item === 'object' && item !== null) {
              return { mapValue: { fields: toFirestoreFields(item) } };
            }
            return { stringValue: String(item) };
          })
        }
      };
    } else if (typeof val === 'object') {
      fields[key] = { mapValue: { fields: toFirestoreFields(val) } };
    }
  }
  return fields;
}

function fromFirestoreFields(fields = {}) {
  const obj = {};
  for (const [key, valObj] of Object.entries(fields)) {
    if ('stringValue' in valObj) obj[key] = valObj.stringValue;
    else if ('integerValue' in valObj) obj[key] = parseInt(valObj.integerValue, 10);
    else if ('doubleValue' in valObj) obj[key] = parseFloat(valObj.doubleValue);
    else if ('booleanValue' in valObj) obj[key] = valObj.booleanValue;
    else if ('nullValue' in valObj) obj[key] = null;
    else if ('timestampValue' in valObj) obj[key] = valObj.timestampValue;
    else if ('arrayValue' in valObj) {
      obj[key] = (valObj.arrayValue.values || []).map(v => {
        if ('mapValue' in v) return fromFirestoreFields(v.mapValue.fields);
        return Object.values(v)[0];
      });
    } else if ('mapValue' in valObj) {
      obj[key] = fromFirestoreFields(valObj.mapValue.fields || {});
    }
  }
  return obj;
}

// Keep the recording id case-sensitive across Firestore and the memory cache.
function historyTrack(track) {
  const rawId = String(track.id || track.track_id || track.db_id || '').trim();
  const local = ['database', 'stream', 'firebase'].includes(track.source_type)
    || (track.audio_url && track.source_type !== 'youtube');
  const video = local ? '' : String(track.youtube_id || (rawId.startsWith('yt_') ? rawId.slice(3) : '')).trim();
  if (video && !/^[\w-]{11}$/.test(video)) return null;
  if (!video && (!rawId || rawId === 'yt_' || track.source_type === 'youtube')) return null;
  const id = video ? 'yt_' + video : rawId;
  const dbId = [track.db_id, track.track_id, track.id].find(v => /^[1-9]\d*$/.test(v));
  const audioUrl = video ? '' : String(track.audio_url || '');
  return {
    id,
    db_id: dbId || null,
    track_id: dbId || id,
    youtube_id: video,
    source_type: video ? 'youtube' : track.source_type || (audioUrl ? 'stream' : 'database'),
    audio_url: audioUrl,
    title: track.title || 'Bản nhạc',
    artist: track.artist || 'Nghệ sĩ',
    album: track.album || '',
    cover_url: track.cover_url || (video ? 'https://i.ytimg.com/vi/' + video + '/hqdefault.jpg' : ''),
    duration: Math.max(0, parseInt(track.duration, 10) || 0),
    format: video ? 'YouTube Music' : track.format || ''
  };
}

async function getFirestoreHistory(uid, limitCount = 50) {
  try {
    const cleanUid = cleanId(uid);
    const url = `${FIRESTORE_BASE_URL}/users/${cleanUid}/history?key=${FIREBASE_CONFIG.apiKey}&pageSize=${limitCount}`;
    const res = await fetch(url);
    if (!res.ok) return [];
    const data = await res.json();
    if (!data || !data.documents) return [];
    return data.documents.map(d => {
      const parsed = fromFirestoreFields(d.fields);
      const track = historyTrack(parsed.track || parsed);
      if (!track) return null;
      const playedAt = new Date(parsed.playedAt || parsed.played_at || d.createTime).getTime() || 0;
      return { ...track, playedAt, played_at: new Date(playedAt).toISOString() };
    }).filter(Boolean);
  } catch (e) {
    return [];
  }
}

async function saveFirestoreHistory(uid, trackKey, historyData) {
  try {
    const cleanUid = cleanId(uid);
    const cleanKey = encodeURIComponent(trackKey.replace(/[/.]/g, '_'));
    const url = `${FIRESTORE_BASE_URL}/users/${cleanUid}/history/${cleanKey}?key=${FIREBASE_CONFIG.apiKey}`;
    await fetch(url, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fields: toFirestoreFields(historyData) })
    });
  } catch (e) {}
}

async function deleteFirestoreHistory(uid) {
  try {
    const cleanUid = cleanId(uid);
    const url = FIRESTORE_BASE_URL + '/users/' + cleanUid + '/history?key=' + FIREBASE_CONFIG.apiKey + '&pageSize=100';
    const response = await fetch(url);
    if (!response.ok) return;
    const data = await response.json();
    await Promise.all((data.documents || []).map(d =>
      fetch("https://firestore.googleapis.com/v1/" + d.name + "?key=" + FIREBASE_CONFIG.apiKey, { method: 'DELETE' })
    ));
  } catch (e) {
    console.warn('[Firestore] deleteHistory error:', e);
  }
}

const CATEGORY_QUERIES = {
  all: [
    'thinh hanh nhac tre vpop 2026',
    'nhac chill acoustic ballad viet nam',
    'nhac tre moi phat hanh 2026',
    'indie pop chill viet nam',
    'nhac hay nhat 2026 moi nguoi deu nghe'
  ],
  supermix: [
    'thinh hanh nhac tre vpop 2026',
    'nhac tre acoustic ballad viet nam',
    'vpop hot hits youtube music',
    'indie pop chill viet nam'
  ],
  chill: [
    'nhac chill thu gian nhe nhang acoustic',
    'lofi hip hop beats chill',
    'coffee shop acoustic chill viet nam',
    'nhac ballad acoustic chill dem khuya',
    'r&b soul smooth chill viet nam'
  ],
  relax: [
    'nhac chill thu gian nhe nhang acoustic',
    'lofi hip hop beats chill',
    'coffee shop acoustic chill viet nam'
  ],
  energy: [
    'workout gym edm music boost',
    'nhac edm nang luong tap luyen',
    'nhac tre remix hot trend 2026',
    'electro house festival dance'
  ],
  workout: [
    'workout gym edm music boost',
    'nhac edm nang luong tap luyen'
  ],
  mood: [
    'nhac ballad tam trang buon viet nam 2026',
    'nhac suy ngam dem muon ballad hay nhat',
    'indie viet nam tam trang nhe nhang'
  ],
  ballad: [
    'nhac ballad tam trang buon viet nam 2026',
    'top ballad viet nam trieu view'
  ],
  focus: [
    'deep focus piano instrumental study',
    'nhac khong loi tap trung lam viec',
    'lofi beats for coding and study'
  ],
  study: [
    'deep focus piano instrumental study',
    'lofi beats for coding and study'
  ],
  vpop: [
    'bang xep hang top hits vpop 2026',
    'top nhac tre vpop thinh hanh nhat',
    'vpop trending youtube music'
  ],
  trending: [
    'bang xep hang top hits vpop 2026',
    'thinh hanh nhac tre vpop 2026'
  ],
  retro: [
    'synthwave cyberpunk retro chill',
    'retrowave darksynth neon night drive',
    'city pop japanese 80s retro groove'
  ],
  synthwave: [
    'synthwave cyberpunk retro chill',
    'retrowave darksynth neon night drive'
  ],
  lofi: [
    'lofi hip hop beats chill',
    'vietnamese lofi chill beats'
  ],
  anime: [
    'anime ost best epic soundtrack',
    'anime emotional piano orchestral ost'
  ],
  audiophile: [
    'audiophile vocal acoustic jazz',
    'acoustic guitar vocal reference'
  ]
};

// Strict Non-Music Filter (excludes vlogs, podcasts, reactions, gaming, full movies, compilations)
const NON_MUSIC_PATTERNS = [
  /\bgameplay\b/i, /\bgaming\b/i, /\blive\s*stream\b/i, /\blivestream\b/i, /\btập\s*\d+\b/i,
  /\bphim\b/i, /\btập\s*full\b/i, /\btrailer\b/i, /\bshort\s*film\b/i, /\bfull\s*movie\b/i,
  /\bvlog\b/i, /\breview\b/i, /\btin\s*tức\b/i, /\bthời\s*sự\b/i, /\btin\s*mới\b/i,
  /\bhài\s*kịch\b/i, /\btáo\s*quân\b/i, /\bphóng\s*sự\b/i, /\bsách\s*nói\b/i, /\baudiobook\b/i,
  /\bthuyết\s*pháp\b/i, /\btụng\s*kinh\b/i, /\bgiảng\s*pháp\b/i, /\bphật\s*pháp\b/i,
  /\bpodcast\b/i, /\breaction\b/i, /\binterview\b/i, /\bphỏng\s*vấn\b/i, /\bhậu\s*trường\b/i,
  /\bbehind\s*the\s*scenes\b/i, /\bmaking\s*of\b/i, /\bunboxing\b/i, /\btutorial\b/i,
  /\bparody\b/i, /\b#shorts\b/i, /\bfull\s*album\s*experience\b/i, /\b[1-9]\s*(?:hour|hours|hr|hrs|giờ|tiếng)\b/i
];

function isNonMusic(title = '', artist = '') {
  const text = `${title} ${artist}`.toLowerCase();
  return NON_MUSIC_PATTERNS.some(p => p.test(text));
}

function parseDurationSeconds(durationStr = '') {
  const parts = String(durationStr || '').split(':').map(Number);
  if (parts.some(Number.isNaN)) return 0;
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  return 0;
}

function extractItemsRecursively(obj, out = [], rendererKey = 'musicResponsiveListItemRenderer') {
  if (!obj || typeof obj !== 'object') return;
  if (obj[rendererKey]) {
    out.push(obj[rendererKey]);
    return;
  }
  for (const key of Object.keys(obj)) {
    extractItemsRecursively(obj[key], out, rendererKey);
  }
}

/**
 * Search YouTube Music via official Innertube WEB_REMIX endpoint.
 * When songsOnly=true, passes YouTube Music's Songs-only filter param so results are 100% pure songs.
 */
async function searchYouTubeMusic(query, songsOnly = true, maxDuration = 720) {
  if (!query || !query.trim()) return [];
  const runQuery = async (useSongsFilter) => {
    const body = {
      context: {
        client: {
          clientName: 'WEB_REMIX',
          clientVersion: '1.20240401.01.00',
          hl: 'vi',
          gl: 'VN'
        }
      },
      query: query.trim()
    };
    if (useSongsFilter) {
      body.params = YTM_SONGS_ONLY_PARAMS;
    }

    const res = await fetch('https://music.youtube.com/youtubei/v1/search', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
        'Referer': 'https://music.youtube.com/'
      },
      body: JSON.stringify(body)
    });

    if (!res.ok) return [];
    const data = await res.json();
    const items = [];
    extractItemsRecursively(data, items, 'musicResponsiveListItemRenderer');

    const tracks = [];
    const seen = new Set();

    for (const item of items) {
      const navEndpoint = item.navigationEndpoint || item.overlay?.musicItemThumbnailOverlayRenderer?.content?.musicPlayButtonRenderer?.playNavigationEndpoint;
      const videoId = item.playlistItemData?.videoId || navEndpoint?.watchEndpoint?.videoId;
      if (!videoId || seen.has(videoId)) continue;

      const titleRuns = item.flexColumns?.[0]?.musicResponsiveListItemFlexColumnRenderer?.text?.runs || [];
      const title = titleRuns.map(r => r.text || '').join('').trim();
      if (!title || isNonMusic(title)) continue;

      const subRuns = item.flexColumns?.[1]?.musicResponsiveListItemFlexColumnRenderer?.text?.runs || [];
      const artists = new Set();
      let album = '';
      let durationText = '';
      for (const run of subRuns) {
        const text = (run.text || '').trim();
        const type = run.navigationEndpoint?.browseEndpoint?.browseEndpointContextSupportedConfigs?.browseEndpointContextMusicConfig?.pageType;
        if (!text) continue;
        if (type === 'MUSIC_PAGE_TYPE_ARTIST' || type === 'MUSIC_PAGE_TYPE_USER_CHANNEL') {
          artists.add(text);
        } else if (type === 'MUSIC_PAGE_TYPE_ALBUM') {
          album = text;
        } else if (/^\d+:\d+(?::\d+)?$/.test(text)) {
          durationText = text;
        }
      }
      if (!durationText) continue;
      const artist = [...artists].join(', ') || subRuns[0]?.text || 'YouTube Music';
      const durationSeconds = parseDurationSeconds(durationText);
      if (isNonMusic(title, artist)) continue;
      if (durationSeconds < 45 || durationSeconds > maxDuration) continue;

      const thumbs = item.thumbnail?.musicThumbnailRenderer?.thumbnail?.thumbnails || [];
      let cover = thumbs.at(-1)?.url;
      if (!cover || cover.includes('sqp=')) {
        cover = 'https://i.ytimg.com/vi/' + videoId + '/hqdefault.jpg';
      } else if (cover.includes('googleusercontent.com/')) {
        cover = cover.replace(/=w\d+-h\d+/, '=w544-h544');
      }

      seen.add(videoId);
      tracks.push({
        id: 'yt_' + videoId,
        youtube_id: videoId,
        title,
        artist,
        album,
        duration: durationSeconds,
        duration_text: durationText,
        format: 'YouTube Music',
        cover_url: cover,
        source_type: 'youtube',
        _origin: 'ytm_songs_search'
      });
    }
    return tracks;
  };

  try {
    let tracks = await runQuery(songsOnly);
    if (tracks.length < 3 && songsOnly) {
      const fallback = await runQuery(false);
      const seen = new Set(tracks.map(t => t.youtube_id));
      for (const f of fallback) {
        if (!seen.has(f.youtube_id)) {
          tracks.push(f);
          seen.add(f.youtube_id);
        }
      }
    }
    return tracks;
  } catch (err) {
    console.error('[YTM Search Error]:', err);
    return [];
  }
}

/**
 * Official YouTube Music Automix Radio (youtubei/v1/next with RDAMVM<videoId>)
 * Returns genuinely similar pure songs directly from YouTube Music's audio similarity graph.
 */
async function fetchYouTubeMusicRadio(seedVideoId, limit = 15) {
  if (!seedVideoId || !/^[a-zA-Z0-9_-]{8,15}$/.test(seedVideoId)) return [];
  try {
    const res = await fetch('https://music.youtube.com/youtubei/v1/next', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
        'Referer': 'https://music.youtube.com/'
      },
      body: JSON.stringify({
        context: {
          client: {
            clientName: 'WEB_REMIX',
            clientVersion: '1.20240401.01.00',
            hl: 'vi',
            gl: 'VN'
          }
        },
        videoId: seedVideoId,
        playlistId: 'RDAMVM' + seedVideoId,
        isAudioOnly: true
      })
    });

    if (!res.ok) return [];
    const data = await res.json();
    const items = [];
    extractItemsRecursively(data, items, 'playlistPanelVideoRenderer');

    const tracks = [];
    const seen = new Set([seedVideoId]);

    for (const item of items) {
      const videoId = item.videoId;
      if (!videoId || seen.has(videoId)) continue;

      const title = (item.title?.runs || []).map(r => r.text || '').join('').trim();
      const artist = (item.shortBylineText?.runs || []).map(r => r.text || '').join('').trim() || 'YouTube Music';
      const durationText = (item.lengthText?.runs || []).map(r => r.text || '').join('').trim();
      const durationSeconds = parseDurationSeconds(durationText);

      if (!title || isNonMusic(title, artist)) continue;
      if (durationSeconds < 45 || durationSeconds > 720) continue;

      const thumbs = item.thumbnail?.thumbnails || [];
      let cover = thumbs.length ? thumbs[thumbs.length - 1].url : `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
      if (!cover || cover.includes('googleusercontent') || cover.includes('sqp=')) {
        cover = `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
      }

      seen.add(videoId);
      tracks.push({
        id: 'yt_' + videoId,
        youtube_id: videoId,
        title,
        artist,
        album: 'YouTube Music Radio',
        duration: durationSeconds,
        duration_text: durationText,
        format: 'YouTube Music',
        cover_url: cover,
        source_type: 'youtube',
        _origin: 'ytm_radio',
        views_count: Math.floor(Math.random() * 50000) + 5000
      });

      if (tracks.length >= limit) break;
    }

    return tracks;
  } catch (err) {
    console.error('[YTM Radio Error]:', err);
    return [];
  }
}

/**
 * Weighted Personalization Ranker & Artist Diversity Interleaver
 */
function rankAndDiversifyTracks(candidates, options = {}) {
  const {
    excludeIds = new Set(),
    excludeTitleKeys = new Set(),
    tasteArtists = [],
    currentArtist = '',
    maxPerArtist = 2,
    limit = 10,
    tagLabel = 'FOR YOU'
  } = options;

  const normTasteArtists = tasteArtists.map(a => a.toLowerCase().trim()).filter(Boolean);
  const normCurArtist = currentArtist.toLowerCase().trim();

  const seenIds = new Set(excludeIds);
  const seenTitles = new Set(excludeTitleKeys);
  const scored = [];

  for (let i = 0; i < candidates.length; i++) {
    const t = candidates[i];
    if (!t || !t.youtube_id || seenIds.has(t.youtube_id)) continue;
    const tKey = normalizeTitleKey(t.title);
    if (tKey && seenTitles.has(tKey)) continue;

    seenIds.add(t.youtube_id);
    if (tKey) seenTitles.add(tKey);

    let score = 50 - Math.min(25, i * 0.6); // preserve strong upstream ordering
    const artLower = (t.artist || '').toLowerCase();

    if (t._origin === 'ytm_radio') score += 32;
    if (t._origin === 'ytm_taste_radio') score += 36;
    if (t._origin === 'ytm_taste_artist') score += 28;

    // Affinity boost with user's Google/YouTube top artists
    const artistMatched = normTasteArtists.some(a => artLower.includes(a) || a.includes(artLower));
    if (artistMatched) score += 40;

    // Gentle boost for standard song length (2m - 6m)
    const dur = Number(t.duration) || 0;
    if (dur >= 120 && dur <= 360) score += 12;

    // Mild jitter for freshness across refreshes
    score += Math.random() * 6;

    const cleanTrack = { ...t };
    delete cleanTrack._origin;
    if (!cleanTrack.tag) {
      cleanTrack.tag = artistMatched ? tagLabel : (t._origin === 'ytm_radio' ? 'CÙNG GU' : tagLabel);
    }
    scored.push({ track: cleanTrack, score, artLower });
  }

  scored.sort((a, b) => b.score - a.score);

  // Artist diversity interleaving: max `maxPerArtist` per artist, avoid back-to-back same artist
  const final = [];
  const artistCounts = new Map();
  let lastArtist = normCurArtist;
  const deferred = [];

  for (const item of scored) {
    const key = item.artLower.split(/[,&·•]/)[0].trim() || 'unknown';
    const count = artistCounts.get(key) || 0;
    if (count >= maxPerArtist) continue;
    if (key !== 'unknown' && key === lastArtist) {
      deferred.push({ item, key });
      continue;
    }
    final.push(item.track);
    artistCounts.set(key, count + 1);
    lastArtist = key;
    if (final.length >= limit) break;
  }

  if (final.length < limit) {
    for (const { item, key } of deferred) {
      const count = artistCounts.get(key) || 0;
      if (count >= maxPerArtist) continue;
      final.push(item.track);
      artistCounts.set(key, count + 1);
      if (final.length >= limit) break;
    }
  }

  return final;
}

// Album browse IDs select an exact release. Never rebuild its tracks with a song search.
const albumIdPattern = /^MPRE[a-zA-Z0-9_-]{8,64}$/;
const albumFilter = 'EgWKAQIYAWoKEAMQCRAFEAoQBA%3D%3D';

function albumText(text) {
  return text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/g, 'd')
    .replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}

function albumColumn(row, index) {
  const runs = row.flexColumns?.[index]?.musicResponsiveListItemFlexColumnRenderer?.text?.runs || [];
  return runs.map(r => r.text).join('').replace(/\s+/g, ' ').trim();
}

async function albumMetadata(method, params) {
  try {
    const client = { clientName: 'WEB_REMIX', clientVersion: '1.20240401.01.00', hl: 'vi', gl: 'VN' };
    const response = await fetch('https://music.youtube.com/youtubei/v1/' + method, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Referer: 'https://music.youtube.com/' },
      signal: AbortSignal.timeout(5000),
      body: JSON.stringify({ context: { client }, ...params })
    });
    return response.ok ? await response.json() : {};
  } catch {
    return {};
  }
}

async function findAlbums(query) {
  if (!query) return albumSelection;
  const words = albumText(query).split(' ').filter(word => word && word !== 'album');
  if (!words.length) return [];
  const data = await albumMetadata('search', { query, params: albumFilter });
  const tab = data.contents?.tabbedSearchResultsRenderer?.tabs?.[0]?.tabRenderer;
  const sections = tab?.content?.sectionListRenderer?.contents || [];
  const candidates = [];
  for (const section of sections) {
    for (const entry of section.musicShelfRenderer?.contents || []) {
      const row = entry.musicResponsiveListItemRenderer;
      const id = row?.navigationEndpoint?.browseEndpoint?.browseId;
      if (!albumIdPattern.test(id)) continue;
      const [kind, artist, year] = albumColumn(row, 1).split(' • ');
      if (!artist || kind === 'Đĩa đơn' || kind === 'Single') continue;
      const title = albumColumn(row, 0);
      const cover = row.thumbnail?.musicThumbnailRenderer?.thumbnail?.thumbnails?.at(-1)?.url;
      if (title && cover?.startsWith('https://')) {
        candidates.push({ id, query: id, title, artist, cover, year: /^\d{4}$/.test(year) ? year : '' });
      }
    }
  }
  const seen = new Set();
  return candidates.concat(albumSelection).filter(album => {
    const name = ' ' + albumText(album.title + ' ' + album.artist) + ' ';
    if (seen.has(name) || seen.has(album.id)) return false;
    if (!words.every(word => name.includes(' ' + word + (word.length < 3 ? ' ' : '')))) return false;
    seen.add(name);
    seen.add(album.id);
    return true;
  });
}

async function getAlbumTracks(query) {
  let browseId = query;
  if (!albumIdPattern.test(browseId)) {
    // Older favorites contained a text query instead of a browse ID.
    const key = albumText(query).replaceAll(' ', '');
    browseId = albumSelection.find(album => {
      const title = albumText(album.title).replaceAll(' ', '');
      const artist = albumText(album.artist).replaceAll(' ', '');
      return key.startsWith(title) && (title + artist).startsWith(key);
    })?.id;
    if (!browseId) return [];
  }
  const data = await albumMetadata('browse', { browseId });
  const page = data.contents?.twoColumnBrowseResultsRenderer;
  const header = page?.tabs?.[0]?.tabRenderer?.content?.sectionListRenderer?.contents?.[0]?.musicResponsiveHeaderRenderer;
  const meta = data.microformat?.microformatDataRenderer;
  const album = meta?.title || header?.title?.runs?.[0]?.text || '';
  const cover = meta?.thumbnail?.thumbnails?.at(-1)?.url
    || header?.thumbnail?.musicThumbnailRenderer?.thumbnail?.thumbnails?.at(-1)?.url || '';
  const artist = header?.straplineTextOne?.runs?.map(r => r.text).join('') || '';
  const sections = page?.secondaryContents?.sectionListRenderer?.contents || [];
  const shelf = sections.find(section => section.musicShelfRenderer)?.musicShelfRenderer;
  const tracks = [];
  for (const entry of shelf?.contents || []) {
    const row = entry.musicResponsiveListItemRenderer;
    const video = row?.playlistItemData?.videoId;
    if (!/^[a-zA-Z0-9_-]{11}$/.test(video)) continue;
    const title = albumColumn(row, 0);
    if (!title) continue;
    const time = row.fixedColumns?.[0]?.musicResponsiveListItemFixedColumnRenderer?.text?.runs?.[0]?.text || '';
    tracks.push({
      id: 'yt_' + video, youtube_id: video, title, album, artist: albumColumn(row, 1) || artist,
      duration: time ? parseDurationSeconds(time) : 0, duration_str: time,
      cover_url: cover, source_type: 'youtube', format: 'YouTube Music'
    });
  }
  return tracks;
}


export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.status(200).end();

  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  let bodyObj = (typeof req.body === 'object' && req.body !== null) ? req.body : {};
  if (typeof req.body === 'string') {
    try { bodyObj = JSON.parse(req.body) || {}; } catch {}
  }
  const action = url.searchParams.get('action') || bodyObj.action || 'initial_feed';
  const category = (url.searchParams.get('category') || bodyObj.category || 'all').toLowerCase();
  const limit = Math.min(parseInt(url.searchParams.get('limit') || bodyObj.limit || '8', 10), 30);
  const offset = parseInt(url.searchParams.get('offset') || bodyObj.offset || '0', 10);
  const query = (url.searchParams.get('q') || url.searchParams.get('query') || bodyObj.q || '').trim();
  const excludeParam = url.searchParams.get('exclude') || bodyObj.exclude || '';
  const excludeIds = new Set(excludeParam ? excludeParam.split(',').map(s => s.trim()).filter(Boolean) : []);

  const rawSeeds = url.searchParams.get('seed_ids') || bodyObj.seed_ids || '';
  const seedIds = rawSeeds ? rawSeeds.split(',').map(s => s.trim()).filter(id => /^[a-zA-Z0-9_-]{8,15}$/.test(id)) : [];
  const rawArtists = url.searchParams.get('taste_artists') || bodyObj.taste_artists || '';
  const tasteArtists = rawArtists ? rawArtists.split(',').map(s => s.trim()).filter(Boolean) : [];
  const rawGenres = url.searchParams.get('taste_genres') || bodyObj.taste_genres || '';
  const tasteGenres = rawGenres ? rawGenres.split(',').map(s => s.trim()).filter(Boolean) : [];
  const tasteSource = (url.searchParams.get('taste_source') || bodyObj.taste_source || '').trim();
  const userIdParam = String(url.searchParams.get('user_id') || bodyObj.user_id || '').trim();

  try {
    // 1. INITIAL FEED / MADE FOR YOU (Google-Account Personalized Songs-Only Engine)
    if (action === 'initial_feed' || action === 'list' || action === 'made_for_you') {
      const allowPersonalization = (category === 'all' || category === 'supermix');

      // If logged-in user didn't pass client seeds yet, pull seeds from Firestore history automatically
      let effectiveSeeds = [...seedIds];
      let effectiveArtists = [...tasteArtists];
      if (allowPersonalization && effectiveSeeds.length === 0 && userIdParam && cleanId(userIdParam) !== 'guest') {
        const remoteHist = await getFirestoreHistory(userIdParam, 15);
        for (const h of remoteHist) {
          if (h.youtube_id && /^[a-zA-Z0-9_-]{8,15}$/.test(h.youtube_id) && !effectiveSeeds.includes(h.youtube_id)) {
            effectiveSeeds.push(h.youtube_id);
          }
          if (h.artist && !/youtube|nghệ sĩ/i.test(h.artist) && !effectiveArtists.includes(h.artist)) {
            effectiveArtists.push(h.artist);
          }
          if (effectiveSeeds.length >= 6) break;
        }
      }

      const hasPersonalizedSignals = allowPersonalization && (effectiveSeeds.length > 0 || effectiveArtists.length > 0 || tasteGenres.length > 0);

      if (hasPersonalizedSignals) {
        const jobs = [];
        // Pick up to 2 rotated seeds for YTM Automix Radio
        const chosenSeeds = effectiveSeeds.slice(0, 6).sort(() => Math.random() - 0.5).slice(0, 2);
        for (const sid of chosenSeeds) {
          jobs.push(
            fetchYouTubeMusicRadio(sid, 12).then(list => list.map(t => ({ ...t, _origin: 'ytm_taste_radio' })))
          );
        }
        // Pick up to 2 top artists (or genres) for YTM Songs-Only Search
        const chosenArtists = effectiveArtists.slice(0, 8).sort(() => Math.random() - 0.5).slice(0, 2);
        for (const art of chosenArtists) {
          jobs.push(
            searchYouTubeMusic(art, true, 720).then(list => list.map(t => ({ ...t, _origin: 'ytm_taste_artist' })))
          );
        }
        if (jobs.length < 2 && tasteGenres.length > 0) {
          const gKey = tasteGenres[Math.floor(Math.random() * tasteGenres.length)].toLowerCase();
          const gQ = (CATEGORY_QUERIES[gKey] && CATEGORY_QUERIES[gKey][0]) || `${gKey} music`;
          jobs.push(searchYouTubeMusic(gQ, true, 720));
        }

        const results = await Promise.all(jobs);
        const pool = results.flat();
        const tagLabel = tasteSource === 'youtube_oauth' ? 'YT GU BẠN' : 'CÙNG GU';

        const ranked = rankAndDiversifyTracks(pool, {
          excludeIds,
          tasteArtists: effectiveArtists,
          maxPerArtist: 2,
          limit,
          tagLabel
        });

        if (ranked.length > 0) {
          return res.status(200).json({
            success: true,
            is_personalized: true,
            taste_source: tasteSource || (seedIds.length > 0 ? 'google_hybrid' : 'firestore_history'),
            tracks: ranked,
            made_for_you: ranked,
            category,
            total: ranked.length
          });
        }
      }

      // Guest or specific mood category: Strict Songs-Only search
      const catQueries = CATEGORY_QUERIES[category] || CATEGORY_QUERIES.all;
      const searchQuery = catQueries[Math.floor(Math.random() * Math.min(2, catQueries.length))];
      const maxDur = ['lofi', 'focus', 'study'].includes(category) ? 1800 : 720;
      const tracks = await searchYouTubeMusic(searchQuery, true, maxDur);
      const filtered = rankAndDiversifyTracks(tracks, {
        excludeIds,
        maxPerArtist: 2,
        limit,
        tagLabel: category === 'all' ? 'FOR YOU' : category.toUpperCase()
      });

      return res.status(200).json({
        success: true,
        is_personalized: false,
        tracks: filtered,
        made_for_you: filtered,
        category,
        total: filtered.length
      });
    }

    // 2. RELATED TRACKS / SMART-NEXT RADIO ENGINE (70% Current Track Radio + 30% Google Taste Affinity)
    if (action === 'related_tracks') {
      const ytId = (url.searchParams.get('youtube_id') || bodyObj.youtube_id || '').trim();
      const curTitle = (url.searchParams.get('title') || bodyObj.title || '').trim();
      const curArtist = (url.searchParams.get('artist') || bodyObj.artist || '').trim();

      if (ytId) excludeIds.add(ytId);
      const excludeTitleKeys = new Set();
      if (curTitle) excludeTitleKeys.add(normalizeTitleKey(curTitle));

      const jobs = [];
      // Signal A (Primary - 70%): Official YouTube Music Automix Radio from current song
      if (ytId && /^[a-zA-Z0-9_-]{8,15}$/.test(ytId)) {
        jobs.push(fetchYouTubeMusicRadio(ytId, 16));
      }

      // Signal B: Same-artist / similar-vibe Songs-Only Search fallback
      const cleanArtist = curArtist.replace(/youtube music|nghệ sĩ youtube|nghệ sĩ/ig, '').trim();
      if (cleanArtist) {
        jobs.push(searchYouTubeMusic(`${cleanArtist} ${curTitle}`.trim(), true, 720));
      } else if (curTitle) {
        jobs.push(searchYouTubeMusic(curTitle, true, 720));
      }

      // Signal C (30% Google Account Taste Blending): 1 taste seed radio or 1 taste artist Songs-Only
      const altSeeds = seedIds.filter(id => id !== ytId && !excludeIds.has(id));
      if (altSeeds.length > 0) {
        const pickedSeed = altSeeds[Math.floor(Math.random() * Math.min(4, altSeeds.length))];
        jobs.push(
          fetchYouTubeMusicRadio(pickedSeed, 8).then(list => list.map(t => ({ ...t, _origin: 'ytm_taste_radio' })))
        );
      } else if (tasteArtists.length > 0) {
        const pickedArtist = tasteArtists[Math.floor(Math.random() * Math.min(5, tasteArtists.length))];
        jobs.push(
          searchYouTubeMusic(pickedArtist, true, 720).then(list => list.slice(0, 6).map(t => ({ ...t, _origin: 'ytm_taste_artist' })))
        );
      }

      const batches = await Promise.all(jobs);
      const pool = batches.flat();

      const ranked = rankAndDiversifyTracks(pool, {
        excludeIds,
        excludeTitleKeys,
        tasteArtists,
        currentArtist: cleanArtist,
        maxPerArtist: 2,
        limit: Math.max(limit, 10),
        tagLabel: tasteSource === 'youtube_oauth' ? 'YT RADIO' : 'ĐỒNG ĐIỆU'
      });

      return res.status(200).json({
        success: true,
        is_personalized: tasteArtists.length > 0 || seedIds.length > 0,
        tracks: ranked,
        total: ranked.length
      });
    }

    // 3. SEARCH (Strict Songs-Only)
    if (action === 'search') {
      const styles = {
        chill: 'chill', energy: 'remix', mood: 'ballad', focus: 'instrumental',
        vpop: 'vpop', retro: 'retro', audiophile: 'acoustic'
      };
      const topic = CATEGORY_QUERIES[category] || CATEGORY_QUERIES.all;
      const page = Math.floor(offset / Math.max(1, limit));
      const term = query ? [query, styles[category]].filter(Boolean).join(' ') : topic[page % topic.length];
      const tracks = await searchYouTubeMusic(term, true, 900);
      const words = [...new Set(albumText(query).split(' ').filter(w => w && w !== 'album'))];
      const unique = new Set();
      const exact = [];
      const partial = [];
      for (const track of tracks) {
        const key = [track.title, track.artist, track.album].join('|').toLowerCase();
        if (unique.has(key)) continue;
        unique.add(key);
        if (!query) {
          exact.push(track);
          continue;
        }
        if (!words.length) continue;
        const text = ' ' + albumText(key) + ' ';
        const matched = words.filter(w => text.includes(' ' + w + (w.length < 3 ? ' ' : ''))).length;
        if (matched === words.length) exact.push(track);
        else if (matched >= Math.ceil(words.length * 0.75)) partial.push(track);
      }
      const matches = (exact.length ? exact : partial).filter(t => !excludeIds.has(t.youtube_id));
      const start = query && !excludeIds.size ? offset : 0;
      return res.status(200).json({
        success: true,
        tracks: matches.slice(start, start + limit),
        has_more: matches.length > start + limit
      });
    }

    // 4. EXPLORE
    if (action === 'explore') {
      const exploreQueries = [
        'bang xep hang top hits vpop 2026',
        'nhac chill acoustic ballad viet nam',
        'indie pop chill viet nam',
        'audiophile vocal acoustic jazz',
        'synthwave cyberpunk retro chill'
      ];
      const page = Math.floor(offset / Math.max(1, limit));
      const q = exploreQueries[page % exploreQueries.length];
      const tracks = await searchYouTubeMusic(q, true, 720);
      const filtered = tracks.filter(t => !excludeIds.has(t.youtube_id)).slice(0, limit);
      return res.status(200).json({
        success: true,
        tracks: filtered,
        has_more: filtered.length >= limit
      });
    }

    // 5. FEATURED RELEASES AND ALBUM SEARCH
    if (action === 'featured_albums') {
      return res.status(200).json({ success: true, albums: albumSelection.slice(0, 3), is_personalized: false, user: null });
    }
    if (action === 'more_albums') {
      const start = Math.max(0, offset || 0);
      const size = Math.min(40, Math.max(1, parseInt(url.searchParams.get('limit') || bodyObj.limit || '12', 10) || 12));
      const albums = await findAlbums(query.slice(0, 160));
      return res.status(200).json({
        success: true, is_personalized: false, offset: start, limit: size, total: albums.length,
        albums: albums.slice(start, start + size),
        has_more: start + size < albums.length
      });
    }

    // 6. ALBUM TRACKS
    if (action === 'album_tracks') {
      const token = query || String(bodyObj.query || '').trim();
      const size = parseInt(url.searchParams.get('limit') || bodyObj.limit || '0', 10);
      const list = await getAlbumTracks(token);
      const tracks = size > 0 ? list.slice(0, size) : list;
      return res.status(200).json({ success: true, query: token, tracks, total: tracks.length });
    }


    const userKey = cleanId(userIdParam);
    const guest = !userKey || userKey === 'guest' || userKey === '0';

    if (action === 'history_record') {
      if (guest) return res.status(200).json({ success: false, is_guest: true });
      const track = historyTrack({ ...Object.fromEntries(url.searchParams), ...bodyObj });
      if (!track) return res.status(400).json({ success: false, message: 'Không xác định được bản thu' });

      const playedAt = Date.now();
      const event = { playedAt, played_at: new Date(playedAt).toISOString() };
      const others = (historyCache.get(userKey) || []).filter(item => item.id !== track.id);
      historyCache.set(userKey, [{ ...track, ...event }, ...others].slice(0, 60));
      await saveFirestoreHistory(userKey, track.id, { track, ...event });
      return res.status(200).json({ success: true, track_id: track.track_id });
    }

    if (action === 'history_list') {
      if (guest) return res.status(200).json({ success: true, history: [] });
      const reqLimit = Math.min(60, Math.max(1, parseInt(url.searchParams.get('limit') || '50', 10)));
      const remote = await getFirestoreHistory(userKey, reqLimit);
      const all = [...(historyCache.get(userKey) || []), ...remote].sort((a, b) => b.playedAt - a.playedAt);
      const seen = new Set();
      const history = all.filter(item => {
        if (seen.has(item.id)) return false;
        seen.add(item.id);
        return true;
      });
      historyCache.set(userKey, history.slice(0, 60));
      return res.status(200).json({ success: true, history: history.slice(0, reqLimit) });
    }

    if (action === 'history_clear') {
      if (guest) return res.status(200).json({ success: false, is_guest: true });
      historyCache.delete(userKey);
      await deleteFirestoreHistory(userKey);
      return res.status(200).json({ success: true, message: 'Đã xóa toàn bộ lịch sử nghe nhạc!' });
    }

    return res.status(400).json({ success: false, message: `Unknown action: ${action}` });
  } catch (error) {
    console.error('[API Handler Error]:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
}
