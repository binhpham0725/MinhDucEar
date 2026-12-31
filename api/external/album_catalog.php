<?php
require_once __DIR__ . '/youtube_music.php';

/**
 * YouTube Music release metadata. albums.json is a selection of albums from the
 * same album search, including their original browse IDs and artwork URLs.
 */
final class AlbumCatalog {
    private const ID_PATTERN = '/^MPRE[a-zA-Z0-9_-]{8,64}$/D';
    private const ALBUM_FILTER = 'EgWKAQIYAWoKEAMQCRAFEAoQBA%3D%3D';

    public static function selection(): array {
        return json_decode(file_get_contents(__DIR__ . '/albums.json'), true) ?: [];
    }

    public static function search(string $query): array {
        $selection = self::selection();
        if ($query === '') return $selection;
        $words = array_diff(explode(' ', YouTubeMusicService::searchText($query)), ['', 'album']);
        if (!$words) return [];

        $live = self::lookup('search', ['query' => $query, 'params' => self::ALBUM_FILTER]);
        $albums = [];
        $seen = [];
        foreach (array_merge($live, $selection) as $album) {
            $name = YouTubeMusicService::searchText($album['title'] . ' ' . $album['artist']);
            if (isset($seen[$name])) continue;
            foreach ($words as $word) {
                // Allow a partial word but don't match short names inside unrelated words.
                if (!str_contains(' ' . $name . ' ', ' ' . $word . (mb_strlen($word) < 3 ? ' ' : ''))) {
                    continue 2;
                }
            }
            $seen[$name] = true;
            $albums[$album['id']] = $album;
        }
        return array_values($albums);
    }

    public static function tracks(string $query): array {
        if (!preg_match(self::ID_PATTERN, $query)) {
            // Favorites saved by older clients used a title and artist in place of a browse ID.
            $key = str_replace(' ', '', YouTubeMusicService::searchText($query));
            if ($key === '') return [];
            $query = '';
            foreach (self::selection() as $album) {
                $title = str_replace(' ', '', YouTubeMusicService::searchText($album['title']));
                $artist = str_replace(' ', '', YouTubeMusicService::searchText($album['artist']));
                if (str_starts_with($key, $title) && str_starts_with($title . $artist, $key)) {
                    $query = $album['id'];
                    break;
                }
            }
            if ($query === '') return [];
        }
        return self::lookup('browse', ['browseId' => $query]);
    }

    private static function lookup(string $method, array $params): array {
        $dir = __DIR__ . '/../../logs/yt_cache';
        $file = $dir . '/albums_' . hash('sha256', json_encode($params)) . '.json';
        $cached = is_file($file) ? json_decode((string)@file_get_contents($file), true) : [];
        $ttl = $method === 'search' ? 3600 : 86400;
        if (!empty($cached) && time() - filemtime($file) < $ttl) return $cached;
        if (!function_exists('curl_init')) return $cached ?: [];

        $params['context']['client'] = [
            'clientName' => 'WEB_REMIX', 'clientVersion' => '1.20240401.01.00',
            'hl' => 'vi', 'gl' => 'VN'
        ];
        $ch = curl_init('https://music.youtube.com/youtubei/v1/' . $method);
        curl_setopt_array($ch, [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_POSTFIELDS => json_encode($params),
            CURLOPT_HTTPHEADER => ['Content-Type: application/json', 'Referer: https://music.youtube.com/'],
            CURLOPT_USERAGENT => 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124.0.0.0 Safari/537.36',
            CURLOPT_CONNECTTIMEOUT => 2, CURLOPT_TIMEOUT => 5
        ]);
        $body = curl_exec($ch);
        $ok = curl_getinfo($ch, CURLINFO_HTTP_CODE) === 200;
        curl_close($ch);
        $data = $ok && $body ? json_decode($body, true) : null;
        if (empty($data['contents'])) return $cached ?: [];

        $result = $method === 'search' ? self::albumsFromSearch($data) : self::tracksFromAlbum($data);
        if (!$result) return $cached ?: [];
        if (!is_dir($dir)) @mkdir($dir, 0755, true);
        @file_put_contents($file, json_encode($result, JSON_UNESCAPED_UNICODE), LOCK_EX);
        return $result;
    }

    private static function column(array $row, int $index): string {
        $runs = $row['flexColumns'][$index]['musicResponsiveListItemFlexColumnRenderer']['text']['runs'] ?? [];
        return trim(preg_replace('/\s+/u', ' ', implode('', array_column($runs, 'text'))));
    }

    private static function artwork(array $images): string {
        $url = end($images)['url'] ?? '';
        return str_starts_with($url, 'https://') ? $url : '';
    }

    private static function albumsFromSearch(array $data): array {
        $tab = $data['contents']['tabbedSearchResultsRenderer']['tabs'][0]['tabRenderer'] ?? [];
        $sections = $tab['content']['sectionListRenderer']['contents'] ?? [];
        $albums = [];
        foreach ($sections as $section) {
            foreach ($section['musicShelfRenderer']['contents'] ?? [] as $item) {
                $row = $item['musicResponsiveListItemRenderer'] ?? [];
                $id = $row['navigationEndpoint']['browseEndpoint']['browseId'] ?? '';
                if (!preg_match(self::ID_PATTERN, $id)) continue;
                $parts = explode(' • ', self::column($row, 1));
                if (in_array($parts[0], ['Đĩa đơn', 'Single'], true)) continue;
                $title = self::column($row, 0);
                $artist = $parts[1] ?? '';
                $year = preg_match('/^\d{4}$/', end($parts)) ? end($parts) : '';
                $cover = self::artwork($row['thumbnail']['musicThumbnailRenderer']['thumbnail']['thumbnails'] ?? []);
                if (!$title || !$artist || !$cover) continue;
                $albums[] = compact('id', 'title', 'artist', 'year', 'cover') + ['query' => $id];
            }
        }
        return $albums;
    }

    private static function tracksFromAlbum(array $data): array {
        $page = $data['contents']['twoColumnBrowseResultsRenderer'] ?? [];
        $header = $page['tabs'][0]['tabRenderer']['content']['sectionListRenderer']['contents'][0]['musicResponsiveHeaderRenderer'] ?? [];
        $meta = $data['microformat']['microformatDataRenderer'] ?? [];
        $title = $meta['title'] ?? $header['title']['runs'][0]['text'] ?? '';
        $cover = self::artwork($meta['thumbnail']['thumbnails'] ?? $header['thumbnail']['musicThumbnailRenderer']['thumbnail']['thumbnails'] ?? []);
        $artist = implode('', array_column($header['straplineTextOne']['runs'] ?? [], 'text'));
        $tracks = [];
        // Only the release's track shelf, never recommendations or alternate editions.
        $sections = $page['secondaryContents']['sectionListRenderer']['contents'] ?? [];
        foreach ($sections as $section) {
            if (!isset($section['musicShelfRenderer'])) continue;
            foreach ($section['musicShelfRenderer']['contents'] ?? [] as $item) {
                $row = $item['musicResponsiveListItemRenderer'] ?? [];
                $video = $row['playlistItemData']['videoId'] ?? '';
                $song = self::column($row, 0);
                if (!preg_match('/^[A-Za-z0-9_-]{11}$/D', $video) || $song === '') continue;
                $time = $row['fixedColumns'][0]['musicResponsiveListItemFixedColumnRenderer']['text']['runs'][0]['text'] ?? '';
                $seconds = 0;
                foreach (explode(':', $time) as $n) $seconds = $seconds * 60 + (int)$n;
                $tracks[] = [
                    'id' => 'yt_' . $video, 'youtube_id' => $video,
                    'title' => $song, 'album' => $title, 'artist' => self::column($row, 1) ?: $artist,
                    'cover_url' => $cover, 'duration' => $seconds, 'duration_str' => $time,
                    'source_type' => 'youtube', 'format' => 'YouTube Music'
                ];
            }
            break;
        }
        return $tracks;
    }
}
