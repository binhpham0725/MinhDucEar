<?php
/** Serve a single uploaded track. Never substitute a different recording. */
require_once __DIR__ . '/../../config/database.php';

function audioTool(string $tool): string
{
    $configured = getenv(strtoupper($tool) . '_PATH');
    if ($configured) return $configured;
    return $tool;
}

// Use file descriptors and an argument array. A malformed upload cannot supply a URL or shell syntax.
function runAudioTool(array $args, $in, $out, int $seconds): bool
{
    rewind($in);
    $null = PHP_OS_FAMILY === 'Windows' ? 'NUL' : '/dev/null';
    $process = @proc_open($args, [$in, $out, ['file', $null, 'a']], $pipes, null, null, ['bypass_shell' => true]);
    if (!is_resource($process)) return false;
    $deadline = microtime(true) + $seconds;
    do {
        $status = proc_get_status($process);
        if (!$status['running']) {
            proc_close($process);
            return $status['exitcode'] === 0;
        }
        usleep(25000);
    } while (microtime(true) < $deadline);
    proc_terminate($process, 9);
    proc_close($process);
    return false;
}

function downsampleTrack(string $source, string $digest, int $kbps): ?string
{
    if (!function_exists('proc_open') || strlen($source) > 100 * 1024 * 1024) return null;
    $dir = sys_get_temp_dir() . '/minhducear-audio-' . substr(sha1(__DIR__), 0, 12);
    if (!is_dir($dir) && !@mkdir($dir, 0700) && !is_dir($dir)) return null;
    $cache = "$dir/v1-$digest-$kbps.mp3";
    // An empty cache entry means the original was already at or below the requested bitrate.
    if (is_file($cache)) return @file_get_contents($cache) ?: null;
    foreach (glob("$dir/v*.mp3") ?: [] as $old) {
        if (filemtime($old) < time() - 86400) @unlink($old);
    }

    $input = @tmpfile();
    $info = @tmpfile();
    if (!$input || !$info || fwrite($input, $source) !== strlen($source)) return null;
    $args = ['-v', 'error', '-protocol_whitelist', 'pipe', '-i', 'pipe:0'];
    $probe = [audioTool('ffprobe'), ...$args, '-select_streams', 'a:0', '-show_entries',
        'stream=codec_name,bit_rate,sample_rate', '-of', 'json'];
    if (!runAudioTool($probe, $input, $info, 3)) return null;
    rewind($info);
    $stream = json_decode(stream_get_contents($info), true)['streams'][0] ?? [];
    $codec = $stream['codec_name'] ?? '';
    $lossless = in_array($codec, ['flac', 'alac', 'wavpack'], true) || str_starts_with($codec, 'pcm_');
    if ((!$lossless && (int)($stream['bit_rate'] ?? 0) <= $kbps * 1000)
        || ($stream['sample_rate'] ?? 0) < 32000) {
        @touch($cache);
        return null;
    }

    $tmp = @tempnam($dir, 'encoding-');
    if (!$tmp) return null;
    try {
        $out = @fopen($tmp, 'wb');
        if (!$out) return null;
        $encode = [audioTool('ffmpeg'), '-nostdin', '-xerror', ...$args, '-map', '0:a:0',
            '-map_metadata', '-1', '-c:a', 'libmp3lame', '-b:a', $kbps . 'k', '-f', 'mp3', 'pipe:1'];
        $ok = runAudioTool($encode, $input, $out, 12);
        fclose($out);
        if (!$ok || !filesize($tmp) || filesize($tmp) >= strlen($source)) return null;
        $bytes = file_get_contents($tmp);
        @rename($tmp, $cache);
        return $bytes ?: null;
    } finally {
        if (is_resource($out)) fclose($out);
        if (is_file($tmp)) @unlink($tmp);
    }
}

$id = filter_var($_GET['id'] ?? '', FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
if (!$id) {
    http_response_code(404);
    exit;
}

$pdo = Database::getInstance()->getConnection();
if (!$pdo) {
    http_response_code(500);
    exit;
}
$stmt = $pdo->prepare('SELECT audio_blob, audio_mime FROM tracks WHERE id = ?');
$stmt->execute([$id]);
$track = $stmt->fetch();
if (empty($track['audio_blob'])) {
    http_response_code(404);
    exit;
}

$content = $track['audio_blob'];
$mime = $track['audio_mime'] ?: 'audio/mpeg';
unset($track, $stmt);
$digest = hash('sha256', $content);
$requested = $_GET['quality'] ?? 'original';
$quality = 'original';
if (in_array($requested, ['128', '256'], true)) {
    try {
        $mp3 = downsampleTrack($content, $digest, (int)$requested);
        if ($mp3 !== null) {
            $quality = $requested;
            $content = $mp3;
            $mime = 'audio/mpeg';
            $digest = hash('sha256', $content);
        }
    } catch (Throwable $error) {
        error_log('Audio conversion unavailable: ' . $error->getMessage());
    }
}

$size = strlen($content);
$etag = '"' . $digest . '"';
header('Content-Type: ' . (preg_match('~^audio/[a-z0-9.+_-]+$~iD', $mime) ? $mime : 'audio/mpeg'));
header('X-Audio-Quality: ' . $quality);
header('Accept-Ranges: bytes');
header('Cache-Control: private, no-cache');
header('ETag: ' . $etag);
if (($_SERVER['HTTP_IF_NONE_MATCH'] ?? '') === $etag) {
    http_response_code(304);
    exit;
}

$start = 0;
$end = $size - 1;
$range = $_SERVER['HTTP_RANGE'] ?? '';
if ($range && ($_SERVER['HTTP_IF_RANGE'] ?? $etag) === $etag) {
    if (!preg_match('/^bytes=(\d*)-(\d*)$/iD', trim($range), $match) || ($match[1] === '' && $match[2] === '')) {
        $start = $size;
    } elseif ($match[1] === '') {
        $start = max(0, $size - (int)$match[2]);
    } else {
        $start = (int)$match[1];
        if ($match[2] !== '') $end = min($end, (int)$match[2]);
    }
    if ($start > $end) {
        http_response_code(416);
        header("Content-Range: bytes */$size");
        header('Content-Length: 0');
        exit;
    }
    http_response_code(206);
    header("Content-Range: bytes $start-$end/$size");
}

header('Content-Length: ' . ($end - $start + 1));
if ($_SERVER['REQUEST_METHOD'] === 'HEAD') exit;
if ($start === 0 && $end === $size - 1) {
    echo $content;
} else {
    for ($offset = $start; $offset <= $end; $offset += 1048576) {
        echo substr($content, $offset, min(1048576, $end - $offset + 1));
    }
}
