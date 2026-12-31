<?php
/**
 * Tracks API Endpoint
 * Real YouTube Music API Integration, Dynamic Search & Category Filtering (No Demo Tracks)
 */
if (session_status() === PHP_SESSION_NONE) {
    session_start();
}
// Do not block song or lyrics requests while searching the catalog.
session_write_close();
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}
header('Content-Type: application/json; charset=utf-8');
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../external/youtube_music.php';
require_once __DIR__ . '/../external/album_catalog.php';

$rawJsonInput = json_decode(file_get_contents('php://input'), true);
if (is_array($rawJsonInput)) {
    $_REQUEST = array_merge($_REQUEST, $rawJsonInput);
}

$action = $_GET['action'] ?? $_POST['action'] ?? $_REQUEST['action'] ?? 'list';
$db = Database::getInstance();
$pdo = $db->getConnection();
$userId = $_SESSION['user']['id'] ?? null;
$rawUserInput = trim($_REQUEST['user_id'] ?? $_REQUEST['owner_uid'] ?? $_REQUEST['uid'] ?? '');
if (!$userId && !empty($rawUserInput) && strtolower($rawUserInput) !== 'guest') {
    if (is_numeric($rawUserInput)) {
        $userId = (int)$rawUserInput;
    } else if (strpos($rawUserInput, 'user_') === 0 && is_numeric(substr($rawUserInput, 5))) {
        $userId = (int)substr($rawUserInput, 5);
    } else if ($pdo) {
        $cleanRaw = strtolower($rawUserInput);
        $cleanEmailDot = str_replace('_', '.', $cleanRaw);
        $stmt = $pdo->prepare("SELECT id FROM users WHERE email = ? OR email = ? OR username = ? OR firebase_uid = ? OR google_id = ? OR uuid = ? OR REPLACE(REPLACE(LOWER(email), '@', '_'), '.', '_') = ? LIMIT 1");
        $stmt->execute([$rawUserInput, $cleanEmailDot, $rawUserInput, $rawUserInput, $rawUserInput, $rawUserInput, $cleanRaw]);
        $found = $stmt->fetchColumn();
        if ($found) $userId = (int)$found;
    }
}

/**
 * Helper to cache YouTube track into MySQL database
 */
function cacheYouTubeTrack($pdo, $t) {
    if (!$pdo || !preg_match('/^[A-Za-z0-9_-]{11}$/D', $t['youtube_id'] ?? '')) return null;
    try {
        $chk = $pdo->prepare("SELECT id FROM tracks WHERE source_type = 'youtube' AND youtube_id = BINARY ? ORDER BY id LIMIT 1");
        $chk->execute([$t['youtube_id']]);
        $existingId = $chk->fetchColumn();
        if ($existingId) {
            return (int)$existingId;
        }

        $ins = $pdo->prepare("INSERT INTO tracks (uuid, title, artist, album, duration, format, cover_url, source_type, youtube_id)
            VALUES (UUID(), ?, ?, ?, ?, 'YouTube Music', ?, 'youtube', ?)");
        $ins->execute([
            $t['title'] ?? 'YouTube Track',
            $t['artist'] ?? 'YouTube Music',
            $t['album'] ?? 'YouTube Music',
            max(0, (int)($t['duration'] ?? 0)),
            $t['cover_url'] ?? '',
            $t['youtube_id']
        ]);
        return (int)$pdo->lastInsertId();
    } catch (Exception $e) {
        return null;
    }
}

/** Keep the home page usable without another request to the catalog. */
function getFeaturedAlbums(array $artists = []) {
    $selection = AlbumCatalog::selection();
    $preferred = [];
    foreach ($artists as $artist) {
        foreach ($selection as $album) {
            if (mb_strtolower($artist) === mb_strtolower($album['artist'])) {
                $preferred[$album['id']] = $album;
            }
        }
    }
    $user = $_SESSION['user'] ?? null;
    return [
        'is_personalized' => !empty($preferred),
        'user' => $user ? array_intersect_key($user, array_flip(['id', 'display_name', 'email', 'avatar_url', 'music_taste'])) : null,
        'albums' => array_slice(array_values($preferred + array_column($selection, null, 'id')), 0, 3)
    ];
}

// History List & Clear Endpoints (Per User Account)
if ($action === 'history_list') {
    if (!$userId || !$pdo) {
        echo json_encode(['success' => true, 'history' => []]);
        exit;
    }
    $limit = min(60, max(1, intval($_GET['limit'] ?? 30)));
    $stmt = $pdo->prepare("
        SELECT h.id as history_id, h.duration_played, h.played_at, 
               t.id, t.title, t.artist, t.album, t.cover_url, t.duration, t.format, t.youtube_id, t.source_type, t.audio_url,
               UNIX_TIMESTAMP(h.played_at) * 1000 as playedAt
        FROM history h
        JOIN tracks t ON h.track_id = t.id
        WHERE h.user_id = ?
        ORDER BY h.played_at DESC
        LIMIT ?
    ");
    $stmt->bindValue(1, $userId, PDO::PARAM_INT);
    $stmt->bindValue(2, $limit, PDO::PARAM_INT);
    $stmt->execute();
    $rows = $stmt->fetchAll(PDO::FETCH_ASSOC);
    echo json_encode(['success' => true, 'history' => $rows]);
    exit;
}

if ($action === 'history_record') {
    if (!$userId || !$pdo) {
        echo json_encode(['success' => false, 'is_guest' => !$userId]);
        exit;
    }

    $rawId = trim((string)($_REQUEST['track_id'] ?? ''));
    $local = in_array($_REQUEST['source_type'] ?? '', ['database', 'stream', 'firebase'], true);
    $ytId = $local ? '' : trim($_REQUEST['youtube_id'] ?? '');
    if (!$local && $ytId === '' && str_starts_with($rawId, 'yt_')) $ytId = substr($rawId, 3);

    // A cached numeric id may refer to a previous selection. YouTube ids
    // are case-sensitive; song titles are not unique recording identifiers.
    $trackId = 0;
    if ($ytId !== '') {
        $trackId = cacheYouTubeTrack($pdo, [
            'youtube_id' => $ytId,
            'title' => trim($_REQUEST['title'] ?? '') ?: 'YouTube Track',
            'artist' => trim($_REQUEST['artist'] ?? '') ?: 'YouTube Music',
            'cover_url' => trim($_REQUEST['cover_url'] ?? '') ?: "https://i.ytimg.com/vi/{$ytId}/hqdefault.jpg",
            'duration' => $_REQUEST['duration'] ?? 0
        ]);
    } elseif (ctype_digit($rawId) && ($_REQUEST['source_type'] ?? '') !== 'youtube') {
        $chk = $pdo->prepare("SELECT id FROM tracks WHERE id = ? AND source_type IN ('database', 'stream', 'firebase')");
        $chk->execute([$rawId]);
        $trackId = (int)$chk->fetchColumn();
    }

    if ($trackId > 0) {
        // Prevent duplicate spamming when clicking repeatedly within 15 seconds, but update played_at to NOW()
        $chkRecent = $pdo->prepare("SELECT id FROM history WHERE user_id = ? AND track_id = ? AND played_at >= DATE_SUB(NOW(), INTERVAL 15 SECOND) ORDER BY played_at DESC LIMIT 1");
        $chkRecent->execute([$userId, $trackId]);
        $recentId = $chkRecent->fetchColumn();

        if ($recentId) {
            $pdo->prepare("UPDATE history SET played_at = NOW() WHERE id = ?")->execute([$recentId]);
        } else {
            $hUuid = vsprintf('%s%s-%s-%s-%s-%s%s%s', str_split(bin2hex(random_bytes(16)), 4));
            $stmtH = $pdo->prepare("INSERT INTO history (uuid, user_id, track_id, duration_played, played_at) VALUES (?, ?, ?, 0, NOW())");
            $stmtH->execute([$hUuid, $userId, $trackId]);
        }

        echo json_encode(['success' => true, 'track_id' => $trackId, 'message' => 'Recorded to account history']);
        exit;
    }

    echo json_encode(['success' => false, 'message' => 'Không xác định được bản thu']);
    exit;
}

// -------------------------------------------------------------
// Related Tracks / Smart Radio Endpoint (Same Artist & Genre-Matched Peers)
// -------------------------------------------------------------
if ($action === 'related_tracks') {
    $rawArtist = trim($_REQUEST['artist'] ?? '');
    $rawTitle = trim($_REQUEST['title'] ?? '');
    $excludeYtId = trim($_REQUEST['youtube_id'] ?? $_REQUEST['exclude_id'] ?? '');
    $limit = min(20, max(6, intval($_REQUEST['limit'] ?? 10)));

    // Clean artist & title
    $artist = $rawArtist;
    $title = $rawTitle;
    if (empty($artist) || $artist === 'YouTube Music' || $artist === 'Nghệ sĩ' || $artist === 'Nghệ sĩ YouTube') {
        if (preg_match('/^(.*?)\s*[-–—|:]\s*(.*?)$/u', $title, $m)) {
            $candidateA = trim($m[1]);
            $candidateB = trim(preg_replace('/[\(\[\{].*?[\)\]\}]|official|mv|audio|video|lyrics/iu', '', $m[2]));
            if (mb_strlen($candidateA) < 30) {
                $artist = $candidateA;
                $title = $candidateB;
            }
        }
    }
    $cleanArtist = trim(preg_replace('/(official|channel|vevo|music|topic|\s*ft\.|\s*feat\.|\s*x\s*|\s*,\s*|\s*\/\s*).*$/iu', '', $artist));
    $cleanTitle = trim(preg_replace('/[\(\[\{].*?[\)\]\}]|official|audio|mv|remix|lyrics|video|4k|hd|live/iu', '', $title));

    $related = [];
    $seenIds = [];
    if (!empty($excludeYtId)) {
        $seenIds[$excludeYtId] = true;
    }
    $extraExclude = trim($_REQUEST['exclude'] ?? '');
    if (!empty($extraExclude)) {
        foreach (explode(',', $extraExclude) as $exId) {
            $exId = trim($exId);
            if ($exId !== '') $seenIds[$exId] = true;
        }
    }
    $rawTasteSeeds = trim($_REQUEST['seed_ids'] ?? '');
    $tasteSeedIds = array_values(array_filter(array_map('trim', explode(',', $rawTasteSeeds)), function($id) {
        return preg_match('/^[a-zA-Z0-9_-]{8,15}$/', $id);
    }));
    $rawTasteArtists = trim($_REQUEST['taste_artists'] ?? '');
    $tasteArtistsList = array_values(array_filter(array_map('trim', explode(',', $rawTasteArtists))));
    $tasteSource = trim($_REQUEST['taste_source'] ?? '');

    // PRIMARY SIGNAL (70%): Official YouTube Music Automix Radio (RDAMVM) from current playing song
    $radioPool = [];
    if (!empty($excludeYtId)) {
        $ytmRadio = YouTubeMusicService::fetchRadio($excludeYtId, 16);
        foreach ($ytmRadio as $rt) {
            $rId = $rt['youtube_id'] ?? '';
            if (!$rId || !empty($seenIds[$rId])) continue;
            $seenIds[$rId] = true;
            $rt['tag'] = ($tasteSource === 'youtube_oauth') ? 'YT RADIO' : 'ĐỒNG ĐIỆU';
            $rt['badge'] = 'SMART RADIO';
            $radioPool[] = $rt;
        }
    }

    // SECONDARY SIGNAL (30%): Google Account Taste Blending (1 seed track radio or 1 taste artist)
    $tastePool = [];
    $altSeeds = array_values(array_filter($tasteSeedIds, function($id) use ($seenIds) {
        return empty($seenIds[$id]);
    }));
    if (!empty($altSeeds)) {
        $pickedSeed = $altSeeds[array_rand($altSeeds)];
        $tRadio = YouTubeMusicService::fetchRadio($pickedSeed, 6);
        foreach ($tRadio as $trItem) {
            $rId = $trItem['youtube_id'] ?? '';
            if (!$rId || !empty($seenIds[$rId])) continue;
            $seenIds[$rId] = true;
            $trItem['tag'] = ($tasteSource === 'youtube_oauth') ? 'YT GU BẠN' : 'CÙNG GU';
            $trItem['badge'] = 'GU CỦA BẠN';
            $tastePool[] = $trItem;
            if (count($tastePool) >= 4) break;
        }
    } elseif (!empty($tasteArtistsList)) {
        $pickedArtist = $tasteArtistsList[array_rand($tasteArtistsList)];
        $tSearch = YouTubeMusicService::search($pickedArtist, 4);
        foreach ($tSearch as $tsItem) {
            $rId = $tsItem['youtube_id'] ?? '';
            if (!$rId || !empty($seenIds[$rId])) continue;
            $seenIds[$rId] = true;
            $tsItem['tag'] = ($tasteSource === 'youtube_oauth') ? 'YT GU BẠN' : 'CÙNG GU';
            $tsItem['badge'] = 'GU CỦA BẠN';
            $tastePool[] = $tsItem;
            if (count($tastePool) >= 3) break;
        }
    }

    // If YTM Automix Radio returned rich songs, blend 70% current-track radio + 30% Google taste affinity & return immediately!
    if (count($radioPool) >= 4) {
        // Re-rank radioPool slightly upward when artist matches user's Google taste artists
        if (!empty($tasteArtistsList)) {
            usort($radioPool, function($a, $b) use ($tasteArtistsList) {
                $aMatch = 0; $bMatch = 0;
                $aArt = mb_strtolower($a['artist'] ?? '', 'UTF-8');
                $bArt = mb_strtolower($b['artist'] ?? '', 'UTF-8');
                foreach ($tasteArtistsList as $ta) {
                    $taLow = mb_strtolower($ta, 'UTF-8');
                    if ($taLow && str_contains($aArt, $taLow)) $aMatch = 1;
                    if ($taLow && str_contains($bArt, $taLow)) $bMatch = 1;
                }
                return $bMatch <=> $aMatch;
            });
        }
        $ri = 0; $ti = 0;
        while (count($related) < $limit && ($ri < count($radioPool) || $ti < count($tastePool))) {
            // 2 from current-track radio, then 1 from user's Google taste pool
            if ($ri < count($radioPool)) $related[] = $radioPool[$ri++];
            if (count($related) < $limit && $ri < count($radioPool)) $related[] = $radioPool[$ri++];
            if (count($related) < $limit && $ti < count($tastePool)) $related[] = $tastePool[$ti++];
        }
        if ($pdo && !empty($related)) {
            foreach ($related as &$rel) {
                $dbId = cacheYouTubeTrack($pdo, $rel);
                if ($dbId) $rel['db_id'] = $dbId;
            }
            unset($rel);
        }
        echo json_encode([
            'success' => true,
            'is_personalized' => (!empty($tasteArtistsList) || !empty($tasteSeedIds)),
            'tracks' => array_values($related),
            'artist' => $artist,
            'title' => $title
        ]);
        exit;
    }

    // Comprehensive Genre & Peer Artist Knowledge Graph
    $genreClusters = [
        'vpop_mainstream' => [
            'keywords' => ['sơn tùng', 'm-tp', 'soobin', 'hieuthuhai', 'mono', 'vũ cát tường', 'wren evans', 'grey d', 'đức phúc', 'erik', 'noo phước thịnh', 'isaac', 'lou hoàng', 'onlyc', 'quân a.p', 'kai đinh'],
            'peers' => ['Sơn Tùng M-TP', 'SOOBIN', 'HIEUTHUHAI', 'MONO', 'Wren Evans', 'GREY D', 'Đức Phúc', 'Erik', 'Quân A.P', 'Lou Hoàng']
        ],
        'v_indie_ballad' => [
            'keywords' => ['vũ.', 'thái đinh', 'thịnh suy', 'chillies', 'ngọt', 'trang', 'hà anh tuấn', 'nguyên hà', 'bùi anh tuấn', 'trung quân', 'hoàng dũng', 'kai đinh', 'những đứa trẻ', 'the sheep', 'hứa kim tuyền'],
            'peers' => ['Vũ.', 'Thái Đinh', 'Thịnh Suy', 'Chillies', 'Ngọt', 'Hà Anh Tuấn', 'Hoàng Dũng', 'Trung Quân', 'Nguyên Hà']
        ],
        'v_rap_hiphop' => [
            'keywords' => ['đen', 'đen vâu', 'mck', 'tlinh', 'b ray', 'karik', 'justatee', 'bigdaddy', 'low g', '24k.right', 'andree', 'obito', 'wxrdie', 'rhymastic', 'binz', 'tage', 'double2t'],
            'peers' => ['Đen', 'HIEUTHUHAI', 'MCK', 'tlinh', 'B Ray', 'Karik', 'JustaTee', 'Low G', '24k.Right', 'Binz']
        ],
        'usuk_pop' => [
            'keywords' => ['taylor swift', 'olivia rodrigo', 'sabrina carpenter', 'billie eilish', 'ariana grande', 'dua lipa', 'bruno mars', 'ed sheeran', 'the weeknd', 'justin bieber', 'charlie puth', 'katy perry', 'shawn mendes'],
            'peers' => ['Taylor Swift', 'Olivia Rodrigo', 'Sabrina Carpenter', 'Billie Eilish', 'Ariana Grande', 'Dua Lipa', 'Bruno Mars', 'The Weeknd']
        ],
        'kpop' => [
            'keywords' => ['bts', 'blackpink', 'newjeans', 'le sserafim', 'aespa', 'ive', 'twice', 'iu', 'seventeen', 'jungkook', 'jennie', 'rose', 'jisoo', 'g-dragon', 'bigbang'],
            'peers' => ['BLACKPINK', 'NewJeans', 'BTS', 'LE SSERAFIM', 'aespa', 'IVE', 'TWICE', 'IU']
        ],
        'bolero' => [
            'keywords' => ['như quỳnh', 'quang lê', 'phi nhung', 'đan nguyên', 'mạnh quỳnh', 'lệ quyên', 'cẩm ly', 'trường vũ', 'chế linh', 'tuấn vũ', 'giao linh'],
            'peers' => ['Như Quỳnh', 'Quang Lê', 'Phi Nhung', 'Đan Nguyên', 'Mạnh Quỳnh', 'Lệ Quyên', 'Trường Vũ']
        ]
    ];

    $matchedCluster = null;
    $lowerText = mb_strtolower("{$cleanArtist} {$cleanTitle}", 'UTF-8');
    foreach ($genreClusters as $clusterKey => $clusterData) {
        foreach ($clusterData['keywords'] as $kw) {
            if (str_contains($lowerText, $kw)) {
                $matchedCluster = $clusterData;
                break 2;
            }
        }
    }

    $artistHits = [];
    // 1. Same Artist Singles (Official audio / MV)
    if (!empty($cleanArtist) && mb_strlen($cleanArtist) >= 2) {
        $rawSame = YouTubeMusicService::search("{$cleanArtist} official audio mv", 8);
        foreach ($rawSame as $hit) {
            $yId = $hit['youtube_id'] ?? $hit['id'];
            if ($yId && empty($seenIds[$yId])) {
                $seenIds[$yId] = true;
                $hit['tag'] = '[CÙNG NGHỆ SĨ]';
                $hit['badge'] = 'CÙNG CA SĨ';
                $artistHits[] = $hit;
                if (count($artistHits) >= 4) break;
            }
        }
    }

    // 2. Peer Artists in the Same Genre Cluster
    $peerHits = [];
    if ($matchedCluster && !empty($matchedCluster['peers'])) {
        $peers = $matchedCluster['peers'];
        $peers = array_values(array_filter($peers, function($p) use ($cleanArtist) {
            return mb_stripos($p, $cleanArtist) === false && mb_stripos($cleanArtist, $p) === false;
        }));
        shuffle($peers); // Randomize so it never repeats the exact same sequence!
        $selectedPeers = array_slice($peers, 0, 3);
        foreach ($selectedPeers as $peer) {
            $rawPeer = YouTubeMusicService::search("{$peer} official audio", 4);
            foreach ($rawPeer as $ph) {
                $yId = $ph['youtube_id'] ?? $ph['id'];
                if ($yId && empty($seenIds[$yId])) {
                    $seenIds[$yId] = true;
                    $ph['tag'] = '[ĐỒNG ĐIỆU]';
                    $ph['badge'] = 'CÙNG THỂ LOẠI';
                    $peerHits[] = $ph;
                    if (count($peerHits) >= 6) break 2;
                }
            }
        }
    } else {
        // Fallback for unclustered artist: search YouTube Music Radio by artist/title
        $radioQuery = trim("{$cleanArtist} {$cleanTitle} radio");
        $rawRadio = YouTubeMusicService::search($radioQuery, 6);
        foreach ($rawRadio as $rh) {
            $yId = $rh['youtube_id'] ?? $rh['id'];
            if ($yId && empty($seenIds[$yId])) {
                $seenIds[$yId] = true;
                $rh['tag'] = '[ĐỒNG ĐIỆU]';
                $rh['badge'] = 'GỢI Ý TƯƠNG TỰ';
                $peerHits[] = $rh;
            }
        }
    }

    // 3. Interleave Same Artist and Peers (1 same artist, 1 peer, 1 same artist...)
    $maxCount = max(count($artistHits), count($peerHits));
    for ($i = 0; $i < $maxCount; $i++) {
        if (isset($artistHits[$i])) $related[] = $artistHits[$i];
        if (isset($peerHits[$i])) $related[] = $peerHits[$i];
        if (count($related) >= $limit) break;
    }

    // 4. Fallback if still under limit
    if (count($related) < $limit) {
        foreach (array_merge($artistHits, $peerHits) as $item) {
            $yId = $item['youtube_id'] ?? $item['id'];
            if (!in_array($yId, array_column($related, 'youtube_id'))) {
                $related[] = $item;
                if (count($related) >= $limit) break;
            }
        }
    }

    // Cache to DB
    if ($pdo && !empty($related)) {
        foreach ($related as &$rel) {
            $dbId = cacheYouTubeTrack($pdo, $rel);
            if ($dbId) $rel['db_id'] = $dbId;
        }
        unset($rel);
    }

    echo json_encode([
        'success' => true,
        'tracks' => array_values($related),
        'artist' => $artist,
        'title' => $title
    ], JSON_UNESCAPED_UNICODE);
    exit;
}

if ($action === 'history_clear') {
    if (!$userId || !$pdo) {
        echo json_encode(['success' => false, 'is_guest' => !$userId]);
        exit;
    }
    $pdo->prepare("DELETE FROM history WHERE user_id = ?")->execute([$userId]);
    echo json_encode(['success' => true, 'message' => 'Đã xóa lịch sử phát nhạc của tài khoản']);
    exit;
}

// -------------------------------------------------------------
// 1. Initial Real Feed & Made For You (YouTube Music Moods & Categories)
// -------------------------------------------------------------
if ($action === 'list' || $action === 'initial_feed' || $action === 'made_for_you') {
    $isLoggedIn = !empty($userId) || !empty($_SESSION['user']);
    $category = strtolower(trim($_GET['category'] ?? 'all'));

    $userTaste = 'lofi, synthwave, chill';
    if ($userId && $pdo) {
        try {
            $stmtT = $pdo->prepare("SELECT music_taste FROM users WHERE id = ?");
            $stmtT->execute([$userId]);
            $tVal = $stmtT->fetchColumn();
            if (!empty($tVal)) $userTaste = $tVal;
        } catch (Exception $e) {}
    }

    $topArtists = [];
    $recentHistoryTracks = [];
    $userFavorites = [];

    if ($userId && $pdo) {
        // 1. History tracks (Nghe lại / Listen Again)
        try {
            $stmtHist = $pdo->prepare("
                SELECT DISTINCT t.id, t.title, t.artist, t.album, t.cover_url, t.duration, t.format, t.youtube_id, t.source_type, t.audio_url,
                       h.played_at, UNIX_TIMESTAMP(h.played_at) * 1000 as playedAt
                FROM history h
                JOIN tracks t ON h.track_id = t.id
                WHERE h.user_id = ?
                ORDER BY h.played_at DESC
                LIMIT 8
            ");
            $stmtHist->execute([$userId]);
            $recentHistoryTracks = $stmtHist->fetchAll(PDO::FETCH_ASSOC);
        } catch (Exception $e) {}

        // 2. User top artists from history & favorites
        try {
            $stmtArtist = $pdo->prepare("
                SELECT t.artist, COUNT(*) as cnt 
                FROM history h 
                JOIN tracks t ON h.track_id = t.id 
                WHERE h.user_id = ? AND t.artist NOT IN ('YouTube Music', 'Nghệ sĩ', 'Unknown Artist', '') 
                GROUP BY t.artist 
                ORDER BY cnt DESC 
                LIMIT 3
            ");
            $stmtArtist->execute([$userId]);
            $topArtists = $stmtArtist->fetchAll(PDO::FETCH_COLUMN);

            if (empty($topArtists)) {
                $stmtFavArt = $pdo->prepare("
                    SELECT t.artist, COUNT(*) as cnt 
                    FROM favorites f 
                    JOIN tracks t ON f.track_id = t.id 
                    WHERE f.user_id = ? AND t.artist NOT IN ('YouTube Music', 'Nghệ sĩ', 'Unknown Artist', '') 
                    GROUP BY t.artist 
                    ORDER BY cnt DESC 
                    LIMIT 3
                ");
                $stmtFavArt->execute([$userId]);
                $topArtists = $stmtFavArt->fetchAll(PDO::FETCH_COLUMN);
            }
        } catch (Exception $e) {}

        // 3. User favorites
        try {
            $stmtFav = $pdo->prepare("
                SELECT t.id, t.title, t.artist, t.album, t.duration, t.format, t.cover_url, t.youtube_id, t.source_type, t.audio_url,
                       f.created_at, UNIX_TIMESTAMP(f.created_at) * 1000 as favoritedAt
                FROM favorites f
                JOIN tracks t ON f.track_id = t.id
                WHERE f.user_id = ?
                ORDER BY f.created_at DESC
                LIMIT 8
            ");
            $stmtFav->execute([$userId]);
            $userFavorites = $stmtFav->fetchAll(PDO::FETCH_ASSOC);
        } catch (Exception $e) {}
    }

    $madeForYou = [];
    $seenYt = [];

    // If specific mood requested (not all and not supermix), fetch genuine YouTube tracks for that mood
    if ($category !== 'all' && $category !== 'supermix') {
        $moodTracks = YouTubeMusicService::search('', 12, $category);
        if ($pdo && !empty($moodTracks)) {
            foreach ($moodTracks as &$yt) {
                $dbId = cacheYouTubeTrack($pdo, $yt);
                if ($dbId) $yt['db_id'] = $dbId;
            }
            unset($yt);
        }
        foreach ($moodTracks as $mt) {
            $yId = $mt['youtube_id'] ?: $mt['id'];
            if ($yId && empty($seenYt[$yId])) {
                $seenYt[$yId] = true;
                $mt['tag'] = '[' . strtoupper($category) . ']';
                if ($yId) {
                    $mt['cover_url'] = "https://i.ytimg.com/vi/{$yId}/hqdefault.jpg";
                    $mt['cover'] = "https://i.ytimg.com/vi/{$yId}/hqdefault.jpg";
                }
                $madeForYou[] = $mt;
            }
            if (count($madeForYou) >= 12) break;
        }
    } else {
        // 'all' or 'supermix': Prioritize user favorites / synced tracks first, then personalized
        if (!empty($userFavorites)) {
            foreach ($userFavorites as $st) {
                $yId = $st['youtube_id'] ?: $st['id'];
                if ($yId && empty($seenYt[$yId])) {
                    $seenYt[$yId] = true;
                    $st['badge'] = 'YÊU THÍCH';
                    $st['tag'] = '[YÊU THÍCH]';
                    if (!empty($st['youtube_id']) && empty($st['cover_url'])) {
                        $st['cover_url'] = "https://i.ytimg.com/vi/{$yId}/hqdefault.jpg";
                        $st['cover'] = "https://i.ytimg.com/vi/{$yId}/hqdefault.jpg";
                    }
                    $madeForYou[] = $st;
                }
            }
        }

        $clientSeedsRaw = trim($_REQUEST['seed_ids'] ?? '');
        $clientSeedIds = array_values(array_filter(array_map('trim', explode(',', $clientSeedsRaw)), function($id) {
            return preg_match('/^[a-zA-Z0-9_-]{8,15}$/', $id);
        }));
        $clientArtistsRaw = trim($_REQUEST['taste_artists'] ?? '');
        $clientArtists = array_values(array_filter(array_map('trim', explode(',', $clientArtistsRaw))));
        $clientSource = trim($_REQUEST['taste_source'] ?? '');

        // Merge DB history seeds if client didn't send any yet
        if (empty($clientSeedIds) && !empty($recentHistoryTracks)) {
            foreach ($recentHistoryTracks as $rh) {
                if (!empty($rh['youtube_id'])) $clientSeedIds[] = $rh['youtube_id'];
            }
        }
        if (empty($clientArtists) && !empty($topArtists)) {
            $clientArtists = $topArtists;
        }

        $tasteTracks = [];
        $personalizedTag = ($clientSource === 'youtube_oauth') ? 'YT GU BẠN' : 'CÙNG GU';

        // 1) Official YTM Automix Radio from user's YouTube/Google seed songs (100% pure music)
        if (!empty($clientSeedIds)) {
            shuffle($clientSeedIds);
            foreach (array_slice($clientSeedIds, 0, 2) as $sid) {
                $rBatch = YouTubeMusicService::fetchRadio($sid, 8);
                foreach ($rBatch as $rb) {
                    $rb['tag'] = $personalizedTag;
                    $tasteTracks[] = $rb;
                }
            }
        }
        // 2) Songs-Only Search from user's top YouTube/Google artists
        if (!empty($clientArtists)) {
            shuffle($clientArtists);
            foreach (array_slice($clientArtists, 0, 2) as $artName) {
                $aBatch = YouTubeMusicService::search($artName, 6, 'music');
                foreach ($aBatch as $ab) {
                    $ab['tag'] = $personalizedTag;
                    $tasteTracks[] = $ab;
                }
            }
        }
        // 3) Fallback to userTaste or V-Pop trending Songs-Only
        if (count($tasteTracks) < 8) {
            $searchQuery = $isLoggedIn
                ? ($userTaste . ' best songs')
                : 'thinh hanh nhac tre vpop 2026';
            $extra = YouTubeMusicService::search($searchQuery, 12, 'music');
            foreach ($extra as $ex) {
                $tasteTracks[] = $ex;
            }
        }
        if (empty($tasteTracks) || count($tasteTracks) < 6) {
            $backup = YouTubeMusicService::search($userTaste . ' chill', 12, 'music');
            foreach ($backup as $bk) {
                if (count($tasteTracks) >= 12) break;
                $tasteTracks[] = $bk;
            }
        }

        if ($pdo && !empty($tasteTracks)) {
            foreach ($tasteTracks as &$yt) {
                $dbId = cacheYouTubeTrack($pdo, $yt);
                if ($dbId) $yt['db_id'] = $dbId;
            }
            unset($yt);
        }

        foreach ($tasteTracks as $tt) {
            $yId = $tt['youtube_id'] ?: $tt['id'];
            if ($yId && empty($seenYt[$yId])) {
                $seenYt[$yId] = true;
                if ($yId) {
                    $tt['cover_url'] = "https://i.ytimg.com/vi/{$yId}/hqdefault.jpg";
                    $tt['cover'] = "https://i.ytimg.com/vi/{$yId}/hqdefault.jpg";
                }
                $madeForYou[] = $tt;
            }
            if (count($madeForYou) >= 14) break;
        }
    }

    // ---------------------------------------------------------
    // YouTube Music Shelves Generation
    // ---------------------------------------------------------
    // Shelf A: Quick Picks (Lựa chọn nhanh - 8 cards)
    $quickPicks = [];
    $seenQuick = [];
    // Prioritize 4 from user favorites / history, then 4 from taste
    $sourcePicks = array_merge($userFavorites, $recentHistoryTracks, $madeForYou);
    foreach ($sourcePicks as $sp) {
        $yId = $sp['youtube_id'] ?: $sp['id'];
        if ($yId && empty($seenQuick[$yId])) {
            $seenQuick[$yId] = true;
            $sp['badge'] = 'QUICK PICK';
            $sp['tag'] = '[LỰA CHỌN]';
            if (!empty($sp['youtube_id'])) {
                $sp['cover_url'] = $sp['cover_url'] ?: "https://i.ytimg.com/vi/{$yId}/hqdefault.jpg";
                $sp['cover'] = $sp['cover_url'];
            }
            $quickPicks[] = $sp;
            if (count($quickPicks) >= 8) break;
        }
    }

    // Shelf B: Similar To Top Artist (Tương tự như [Top Artist])
    $primaryArtist = !empty($topArtists[0]) ? $topArtists[0] : 'Sơn Tùng M-TP';
    $cleanPrimaryArtist = trim(preg_replace('/(\s*ft\.|\s*feat\.|\s*x\s*|\s*,\s*|\s*\/\s*).*$/i', '', $primaryArtist));
    if (empty($cleanPrimaryArtist)) $cleanPrimaryArtist = 'Sơn Tùng M-TP';

    $similarRaw = YouTubeMusicService::search("{$cleanPrimaryArtist} bài hát hay nhất tuyển tập official audio", 8);
    $similarTracks = [];
    $seenSimilar = [];
    foreach ($similarRaw as $sr) {
        $yId = $sr['youtube_id'] ?: $sr['id'];
        if ($yId && empty($seenSimilar[$yId])) {
            $seenSimilar[$yId] = true;
            $sr['badge'] = 'GỢI Ý TƯƠNG TỰ';
            $sr['tag'] = '[CÙNG NGHỆ SĨ]';
            if ($yId) {
                $sr['cover_url'] = "https://i.ytimg.com/vi/{$yId}/hqdefault.jpg";
                $sr['cover'] = "https://i.ytimg.com/vi/{$yId}/hqdefault.jpg";
            }
            $similarTracks[] = $sr;
        }
    }
    if ($pdo && !empty($similarTracks)) {
        foreach ($similarTracks as &$st) {
            $dbId = cacheYouTubeTrack($pdo, $st);
            if ($dbId) $st['db_id'] = $dbId;
        }
        unset($st);
    }

    // Shelf C: Trending Hits (Thịnh hành V-Pop 2026)
    $trendingRaw = YouTubeMusicService::search("bảng xếp hạng vpop hot trending 2026", 8, 'music');
    $trendingTracks = [];
    $seenTrending = [];
    foreach ($trendingRaw as $tr) {
        $yId = $tr['youtube_id'] ?: $tr['id'];
        if ($yId && empty($seenTrending[$yId])) {
            $seenTrending[$yId] = true;
            $tr['badge'] = 'HOT TREND';
            $tr['tag'] = '[THỊNH HÀNH]';
            if ($yId) {
                $tr['cover_url'] = "https://i.ytimg.com/vi/{$yId}/hqdefault.jpg";
                $tr['cover'] = "https://i.ytimg.com/vi/{$yId}/hqdefault.jpg";
            }
            $trendingTracks[] = $tr;
        }
    }
    if ($pdo && !empty($trendingTracks)) {
        foreach ($trendingTracks as &$tr) {
            $dbId = cacheYouTubeTrack($pdo, $tr);
            if ($dbId) $tr['db_id'] = $dbId;
        }
        unset($tr);
    }

    // Fallback for Listen Again if user has no server history yet:
    if (empty($recentHistoryTracks) && $pdo) {
        try {
            $stmtPop = $pdo->query("SELECT id, title, artist, album, duration, format, cover_url, source_type, youtube_id, audio_url, views_count FROM tracks ORDER BY views_count DESC, id DESC LIMIT 8");
            $recentHistoryTracks = $stmtPop->fetchAll(PDO::FETCH_ASSOC);
        } catch (Exception $e) {}
    }

    // Existing local DB tracks for player playlist
    $dbTracks = [];
    if ($pdo) {
        $stmt = $pdo->query("SELECT id, title, artist, album, duration, format, cover_url, source_type, youtube_id, audio_url, is_featured, views_count FROM tracks ORDER BY id DESC LIMIT 15");
        $dbTracks = $stmt->fetchAll(PDO::FETCH_ASSOC);
    }

    // Merge all tracks for player playlist
    $allTracks = [];
    $seenAll = [];

    $collectionsToMerge = [$madeForYou, $quickPicks, $similarTracks, $trendingTracks, $dbTracks];
    foreach ($collectionsToMerge as $col) {
        foreach ($col as $t) {
            $yId = $t['youtube_id'] ?: $t['id'];
            if ($yId && empty($seenAll[$yId])) {
                $allTracks[] = $t;
                $seenAll[$yId] = true;
            }
        }
    }

    $featuredData = getFeaturedAlbums($topArtists);

    $moodCategories = [
        ['id' => 'all', 'name' => 'Tất cả', 'icon' => 'explore', 'badge' => 'ALL'],
        ['id' => 'supermix', 'name' => 'My Supermix', 'icon' => 'shuffle', 'badge' => 'SUPERMIX'],
        ['id' => 'chill', 'name' => 'Thư giãn', 'icon' => 'spa', 'badge' => 'CHILL & RELAX'],
        ['id' => 'energy', 'name' => 'Năng lượng', 'icon' => 'bolt', 'badge' => 'ENERGY & WORKOUT'],
        ['id' => 'mood', 'name' => 'Tâm trạng', 'icon' => 'sentiment_very_satisfied', 'badge' => 'MOOD & BALLAD'],
        ['id' => 'focus', 'name' => 'Tập trung', 'icon' => 'self_improvement', 'badge' => 'DEEP FOCUS'],
        ['id' => 'vpop', 'name' => 'Thịnh hành', 'icon' => 'local_fire_department', 'badge' => 'TOP HITS'],
        ['id' => 'retro', 'name' => 'Hoài niệm', 'icon' => 'history', 'badge' => 'RETRO & NOSTALGIA'],
        ['id' => 'audiophile', 'name' => 'Audiophile', 'icon' => 'album', 'badge' => 'HI-RES STUDIO']
    ];

    echo json_encode([
        'success' => true,
        'category' => $category,
        'mood_categories' => $moodCategories,
        'made_for_you' => array_slice($madeForYou, 0, 8),
        'quick_picks' => array_slice($quickPicks, 0, 8),
        'listen_again' => array_slice($recentHistoryTracks, 0, 8),
        'similar_to' => [
            'artist' => $cleanPrimaryArtist,
            'title' => 'Tương tự như ' . $cleanPrimaryArtist,
            'tracks' => array_slice($similarTracks, 0, 8)
        ],
        'trending' => array_slice($trendingTracks, 0, 8),
        'featured_albums' => $featuredData['albums'],
        'is_personalized' => $featuredData['is_personalized'],
        'user' => $featuredData['user'],
        'tracks' => $allTracks,
        'total' => count($allTracks)
    ], JSON_UNESCAPED_UNICODE);
    exit;
}

// -------------------------------------------------------------
// 1.5 Featured releases
// -------------------------------------------------------------
if ($action === 'featured_albums') {
    $featuredData = getFeaturedAlbums();
    echo json_encode(array_merge(['success' => true], $featuredData), JSON_UNESCAPED_UNICODE);
    exit;
}

// -------------------------------------------------------------
// 2. Dynamic Search with Category Filters (Default 8 tracks + Offset Pagination)
// -------------------------------------------------------------
if ($action === 'search') {
    $q = trim($_GET['q'] ?? $_POST['q'] ?? '');
    $category = trim($_GET['category'] ?? $_POST['category'] ?? 'all');
    $limit = min(30, max(4, intval($_GET['limit'] ?? $_POST['limit'] ?? 8)));
    $offset = max(0, intval($_GET['offset'] ?? $_POST['offset'] ?? 0));
    $excludeRaw = trim($_GET['exclude'] ?? $_POST['exclude'] ?? '');
    $excludeIds = !empty($excludeRaw) ? array_filter(array_map('trim', explode(',', $excludeRaw))) : [];

    // Prefer current metadata. Older cached YouTube rows may still contain
    // placeholder artwork or a video thumbnail instead of the album sleeve.
    $tracks = YouTubeMusicService::searchPage($q, $category, $limit, $offset, $excludeIds);
    $local = [];
    if ($pdo && $q !== '' && $offset === 0) {
        $stmt = $pdo->prepare("SELECT id, title, artist, album, duration, format, cover_url, source_type, youtube_id, audio_url, views_count
            FROM tracks WHERE source_type IN ('database', 'stream', 'firebase')
            AND (title LIKE ? OR artist LIKE ? OR album LIKE ?) LIMIT 2");
        $like = '%' . addcslashes($q, '%_') . '%';
        $stmt->execute([$like, $like, $like]);
        foreach ($stmt->fetchAll() as $track) {
            if (preg_match('~/aida-public/|images\.unsplash\.com~i', $track['cover_url'] ?? '')) continue;
            $local[] = $track;
        }
    }

    $merged = array_merge($local, $tracks);
    $hasMore = count($merged) > $limit;
    $merged = array_slice($merged, 0, $limit);
    if ($pdo) {
        foreach ($merged as $i => $track) {
            if ($track['source_type'] !== 'youtube') continue;
            $cachedId = cacheYouTubeTrack($pdo, $track);
            if ($cachedId) $merged[$i]['db_id'] = $cachedId;
        }
    }

    echo json_encode([
        'success' => true,
        'query' => $q,
        'category' => $category,
        'offset' => $offset,
        'limit' => $limit,
        'tracks' => $merged,
        'total' => count($merged),
        'has_more' => $hasMore
    ]);
    exit;
}

// -------------------------------------------------------------
// 2.5 Explore Action (Default 12 tracks + Fast Offset Pagination)
// -------------------------------------------------------------
if ($action === 'explore') {
    $limit = min(30, max(4, intval($_GET['limit'] ?? $_POST['limit'] ?? 12)));
    $offset = max(0, intval($_GET['offset'] ?? $_POST['offset'] ?? 0));
    $excludeRaw = trim($_GET['exclude'] ?? $_POST['exclude'] ?? '');
    $excludeIds = !empty($excludeRaw) ? array_filter(array_map('trim', explode(',', $excludeRaw))) : [];

    // Curated trending rotation queries - 12 diverse genres
    $queries = [
        'thinh hanh nhac tre vpop 2026',
        'lofi chill beats study relax',
        'synthwave cyberpunk neon hits',
        'anime ost epic orchestral songs',
        'indie acoustic ballad viet nam',
        'us uk top hits trending 2026',
        'kpop hot trend blackpink newjeans bts',
        'rap viet underground hot trend',
        'edm festival bounce electro house',
        'deep focus ambient binaural beats',
        'r&b soul smooth groove chill',
        'jazz cafe piano relaxation'
    ];
    $qIdx = (int)floor($offset / max(1, $limit)) % count($queries);
    $q = $queries[$qIdx];

    $ytResults = YouTubeMusicService::search($q, $limit, 'all', 0, $excludeIds);

    // Cache newly found tracks into MySQL
    if ($pdo && !empty($ytResults)) {
        foreach ($ytResults as &$yt) {
            $cachedId = cacheYouTubeTrack($pdo, $yt);
            if ($cachedId) {
                $yt['db_id'] = $cachedId;
            }
        }
        unset($yt);
    }

    // Ensure explore tracks count is a multiple of 4 so grid rows are never khuyết!
    if (count($ytResults) >= 4) {
        $fullRowCount = (int)(floor(count($ytResults) / 4) * 4);
        if ($fullRowCount > 0) {
            $ytResults = array_slice($ytResults, 0, $fullRowCount);
        }
    }

    echo json_encode([
        'success' => true,
        'offset' => $offset,
        'limit' => $limit,
        'tracks' => $ytResults,
        'total' => count($ytResults),
        'has_more' => true
    ]);
    exit;
}

// -------------------------------------------------------------
// 3. Album Details & Tracklist Action
// -------------------------------------------------------------
if ($action === 'album_tracks') {
    $q = trim($_GET['query'] ?? $_POST['query'] ?? '');
    $tracks = AlbumCatalog::tracks($q);
    $limit = (int)($_GET['limit'] ?? $_POST['limit'] ?? 0);
    if ($limit > 0) $tracks = array_slice($tracks, 0, $limit);

    // Cache newly found tracks into MySQL
    if ($pdo && !empty($tracks)) {
        foreach ($tracks as &$yt) {
            $cachedId = cacheYouTubeTrack($pdo, $yt);
            if ($cachedId) {
                $yt['db_id'] = $cachedId;
            }
        }
        unset($yt);
    }

    echo json_encode([
        'success' => true,
        'query' => $q,
        'tracks' => $tracks,
        'total' => count($tracks)
    ]);
    exit;
}

// -------------------------------------------------------------
// 3.5 Album catalog and album search
// -------------------------------------------------------------
if ($action === 'more_albums') {
    $offset = max(0, (int)($_GET['offset'] ?? 0));
    $limit = min(40, max(1, (int)($_GET['limit'] ?? 12)));
    $q = mb_substr(trim($_GET['q'] ?? ''), 0, 160);
    $catalog = AlbumCatalog::search($q);
    $total = count($catalog);
    $albums = array_slice($catalog, $offset, $limit);
    echo json_encode([
        'success' => true,
        'is_personalized' => false,
        'offset' => $offset,
        'limit' => $limit,
        'albums' => $albums,
        'total' => $total,
        'has_more' => $offset + count($albums) < $total
    ], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

// 4. Add Track to Playlist
// -------------------------------------------------------------
if ($action === 'add_to_playlist') {
    $input = json_decode(file_get_contents('php://input'), true) ?: $_POST;
    $playlistId = intval($input['playlist_id'] ?? 0);
    $trackId = intval($input['track_id'] ?? 0);
    $youtubeId = trim($input['youtube_id'] ?? '');

    if ($pdo && $playlistId > 0) {
        // Resolve the selected recording even if a cached numeric id was sent.
        if ($youtubeId !== '') {
            $title = trim($input['title'] ?? 'YouTube Track');
            $artist = trim($input['artist'] ?? 'YouTube Music');
            $cover = trim($input['cover_url'] ?? '');
            $duration = intval($input['duration'] ?? 0);

            $trackId = cacheYouTubeTrack($pdo, [
                'youtube_id' => $youtubeId,
                'title' => $title,
                'artist' => $artist,
                'cover_url' => $cover,
                'duration' => $duration
            ]);
        }

        if ($trackId > 0) {
            $stmt = $pdo->prepare("INSERT IGNORE INTO playlist_tracks (playlist_id, track_id) VALUES (?, ?)");
            $stmt->execute([$playlistId, $trackId]);
            echo json_encode([
                'success' => true,
                'message' => 'Đã thêm bài hát vào playlist thành công!',
                'playlist_id' => $playlistId,
                'track_id' => $trackId
            ]);
            exit;
        }
    }

    echo json_encode(['success' => false, 'message' => 'Dữ liệu không hợp lệ!']);
    exit;
}

echo json_encode(['success' => false, 'message' => 'Hành động không hợp lệ!']);

