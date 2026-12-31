<?php
/** Only return lyrics tied to this recording. Keep the same rules as api/lyrics.js. */
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
require_once __DIR__ . '/../../config/database.php';

function lyricKey(string $name): string {
    $name = mb_strtolower($name, 'UTF-8');
    return trim(preg_replace('/[^\p{L}\p{M}\p{N}]+/u', ' ', $name));
}

function lyricArtist(string $artist): string {
    $artist = preg_replace('/\s+-\s+Topic$/iu', '', $artist);
    return trim(preg_replace('/\s+(?:ft|feat|featuring|và|and|x)\s+/u', ' ', lyricKey($artist)));
}

// Strip presentation labels, never the recording version (remix, cover, live, etc.).
function lyricTitle(string $title, string $artist): string {
    $title = trim(preg_replace('/\s*(?:[([]|[-|])\s*(?:official\s+)?(?:m\/?v|music video|video|audio|lyrics?|lyrics? video)\s*[)\]]?\s*$/iu', '', $title));
    $parts = preg_split('/\s+[-|]\s+/u', $title, 2);
    if (count($parts) === 2 && $artist !== '') {
        if (lyricArtist($parts[0]) === lyricArtist($artist)) return $parts[1];
        if (lyricArtist($parts[1]) === lyricArtist($artist)) return $parts[0];
    }
    return $title;
}

function lyricBestMatch(array $requested, array $rows): ?array {
    $best = null;
    $score = INF;
    foreach ($rows as $row) {
        $title = $row['trackName'] ?? '';
        $artist = $row['artistName'] ?? '';
        if (!is_string($title) || !is_string($artist)) continue;
        if (lyricKey(lyricTitle($title, $artist)) !== lyricKey($requested['title'])) continue;
        if (lyricArtist($artist) !== lyricArtist($requested['artist'])) continue;
        $seconds = is_numeric($row['duration'] ?? null) ? (float)$row['duration'] : 0;
        $distance = $requested['duration'] ? abs($requested['duration'] - $seconds) : 0;
        if ($requested['duration'] && ($seconds <= 0 || $distance > 3)) continue;
        $synced = is_string($row['syncedLyrics'] ?? null) ? trim($row['syncedLyrics']) : '';
        $plain = is_string($row['plainLyrics'] ?? null) ? trim($row['plainLyrics']) : '';
        if (!$synced && !$plain) continue;
        $rank = $distance + ($synced ? 0 : 4);
        if ($rank < $score) {
            $score = $rank;
            $best = [$synced ?: $plain, $synced ? 'lrclib_synced' : 'lrclib_plain', (bool)$synced];
        }
    }
    return $best;
}

function lyricLookup(string $path, array $params): ?array {
    $ctx = stream_context_create(['http' => [
        'timeout' => 4, 'user_agent' => 'MinhDucEar/5.10 (web-app)', 'ignore_errors' => true
    ]]);
    $body = @file_get_contents('https://lrclib.net/api/' . $path . '?' . http_build_query($params), false, $ctx);
    $status = (int)(explode(' ', $http_response_header[0] ?? '')[1] ?? 0);
    if ($status === 404) return [];
    if ($status !== 200 || !$body) return null;
    $data = json_decode($body, true);
    return is_array($data) ? $data : null;
}

function lyricResponse(array $track, ?string $lyrics = null, string $source = '', bool $synced = false): void {
    // Successful GETs are private to the full id/title/artist/duration URL.
    if ($lyrics !== null) header('Cache-Control: private, max-age=3600');
    echo json_encode($track + [
        'success' => $lyrics !== null,
        'source' => $source,
        'lyrics' => $lyrics,
        'is_synced' => $synced
    ], JSON_UNESCAPED_UNICODE);
    exit;
}

function lyricParam(string $key): string {
    return is_string($_GET[$key] ?? null) ? trim($_GET[$key]) : '';
}

$id = lyricParam('id') ?: lyricParam('track_id');
$video = lyricParam('youtube_id');
if (!$video && str_starts_with($id, 'yt_')) $video = substr($id, 3);
$title = lyricParam('title');
$artist = lyricParam('artist');
$seconds = lyricParam('duration');
$duration = is_numeric($seconds) && is_finite((float)$seconds) ? max(0, round((float)$seconds)) : 0;

$row = null;
$numericId = ctype_digit($id) && (int)$id > 0;
if (($numericId && $video === '') || ($video !== '' && (!$title || !$artist))) {
    $pdo = Database::getInstance()->getConnection();
    if ($pdo) {
        // A title is never a unique database key. Video IDs are case-sensitive.
        $where = $video !== '' ? 'BINARY youtube_id = ?' : 'id = ?';
        $stmt = $pdo->prepare("SELECT title, artist, duration, youtube_id, source_type, lyrics FROM tracks WHERE $where LIMIT 1");
        $stmt->execute([$video !== '' ? $video : $id]);
        $row = $stmt->fetch(PDO::FETCH_ASSOC);
    }
}

if ($row && (!$title || lyricKey($title) === lyricKey($row['title']))
    && (!$artist || lyricArtist($artist) === lyricArtist($row['artist']))
    && (!$duration || abs($duration - $row['duration']) <= 3)) {
    $title = $title ?: $row['title'];
    $artist = $artist ?: $row['artist'];
    $video = $video ?: ($row['youtube_id'] ?? '');
    $duration = $duration ?: (int)$row['duration'];
    // Older YouTube rows were filled with the first result for a title, regardless
    // of artist. Never use or overwrite those unverified cached responses.
    if (!$video && $row['source_type'] !== 'youtube') {
        $local = trim($row['lyrics'] ?? '');
        $body = trim(preg_replace('/^\[00:00(?:[.:]0+)?\]/', '', $local));
        if ($local !== '' && $body !== $title && !str_contains($local, 'MinhDucEar - Tr') && !str_contains($local, 'Âm thanh mở đầu')) {
            lyricResponse(compact('title', 'artist', 'duration') + ['youtube_id' => ''], $local, 'database', (bool)preg_match('/\[\d+:\d\d/', $local));
        }
    }
}

$track = compact('title', 'artist', 'duration') + ['youtube_id' => $video];
$requested = $track;
$requested['title'] = lyricTitle($title, $artist);
if (lyricKey($requested['title']) === '' || in_array(lyricArtist($artist), ['', 'youtube music', 'unknown artist', 'nghệ sĩ'], true)) {
    lyricResponse($track);
}

$params = ['track_name' => $requested['title'], 'artist_name' => $artist];
if ($duration) $params['duration'] = $duration;
$exact = lyricLookup('get', $params);
$match = lyricBestMatch($requested, [$exact]);
if ($match) lyricResponse($track, ...$match);

$results = lyricLookup('search', ['q' => $requested['title'] . ' ' . $artist]);
if ($results === null || ($results && !array_key_exists(0, $results))) {
    http_response_code(502);
    lyricResponse($track);
}
lyricResponse($track, ...(lyricBestMatch($requested, $results) ?? []));
