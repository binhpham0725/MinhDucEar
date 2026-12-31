// Run with node --test tests/playback.test.cjs. No browser, network or service credentials.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '../assets/js/player.js'), 'utf8');
const recording = mark => ({
  id: 42, title: 'Test', artist: mark, source_type: 'youtube', youtube_id: mark.repeat(11)
});

function setup(fetch) {
  const host = { replaceChildren() {} };
  const audio = { pause() {}, src: '' };
  const pending = new Set();
  const sandbox = {
    URL, URLSearchParams, AbortController, window: {}, location: { origin: 'https://example.test' },
    document: {
      readyState: 'loading', baseURI: 'https://example.test/player/',
      addEventListener() {}, createElement() { return {}; },
      getElementById: id => id === 'real-audio-player' ? audio : host
    },
    fetch, clearInterval() {},
    setTimeout(fn) { pending.add(fn); return fn; },
    clearTimeout(fn) { pending.delete(fn); }
  };
  sandbox.YT = sandbox.window.YT = {
    PlayerState: { PLAYING: 1, PAUSED: 2, BUFFERING: 3, ENDED: 0 },
    Player: class {
      constructor(el, options) {
        this.events = options.events;
        this.id = options.videoId;
        this.plays = 0;
      }
      ready() { this.events.onReady({ target: this }); }
      emit(data) { this.state = data; this.events.onStateChange({ target: this, data }); }
      error(data) { this.events.onError({ target: this, data }); }
      getPlayerState() { return this.state; }
      getVideoData() { return { video_id: this.id }; }
      getDuration() { return 170; }
      playVideo() { this.plays++; }
      destroy() { this.destroyed = true; }
      setVolume() {}
      pauseVideo() {}
      unMute() {}
    }
  };
  const Engine = vm.runInNewContext(source + '\nMinhDucAudioEngine', sandbox);
  class Player extends Engine {
    init() {
      this.appSettings = { audioQuality: 'original', autoNext: true, playbackRate: 1 };
      this.history = [];
      this.pending = pending;
    }
    initFirebase() {}
    startTimer() {}
    updateTimelineUI() {}
    updateUI() {}
    refreshVisibleLyrics() {}
    renderLyrics(lines) { this.lines = lines; }
    showPlaybackIssue(message) { this.issue = message; }
    recordHistory(track) { this.history.push(track.artist); }
    async fetchRelatedRadioTracks() { return []; }
  }
  return new Player();
}

test('late callbacks and a reused database id cannot switch the recording', () => {
  const player = setup();
  player.playTrackDirect(recording('A'));
  const old = player.ytPlayer;
  player.playTrackDirect(recording('a'));
  const active = player.ytPlayer;
  old.ready();
  old.emit(1);
  assert.equal(old.plays, 0);
  assert.equal(player.isPlaying, false);
  assert.deepEqual(player.history, []);
  active.ready();
  active.emit(1);
  old.error(150);
  old.emit(0);
  assert.equal(player.currentTrack.artist, 'a');
  assert.equal(player.tracks[player.currentTrackIndex], player.currentTrack);
  assert.equal(player.duration, 170);
  assert.equal(player.isPlaying, true);
  assert.deepEqual(player.history, ['a']);
});

test('a cancelled load or a rejected embed cannot play another video', () => {
  const player = setup();
  player.playTrackDirect(recording('C'));
  player.pause();
  player.ytPlayer.ready();
  assert.equal(player.ytPlayer.plays, 0);
  player.play();
  player.ytPlayer.error(150);
  assert.equal(player.currentTrack.youtube_id, 'CCCCCCCCCCC');
  assert.equal(player.playback.wantsPlay, false);
  assert.equal(player.pending.size, 0);
  assert.deepEqual(player.history, []);
  player.play();
  player.ytPlayer.ready();
  player.ytPlayer.id = 'DDDDDDDDDDD';
  player.ytPlayer.emit(1);
  assert.equal(player.isPlaying, false);
  assert.deepEqual(player.history, []);
});

test('a pending radio request cannot advance a subsequent selection', async () => {
  const player = setup();
  player.playTrackDirect(recording('A'));
  let finish;
  player.currentRadioPromise = new Promise(resolve => { finish = resolve; });
  const advance = player.next();
  player.playTrackDirect(recording('B'));
  finish([]);
  await advance;
  assert.equal(player.currentTrack.artist, 'B');
});

test('late and misidentified lyric responses are ignored', async () => {
  const queue = [];
  const player = setup((url, { signal }) => new Promise(resolve => {
    queue.push({ url, signal, respond: data => resolve({ ok: true, json: async () => data }) });
  }));
  const a = player.loadTrackLyrics(recording('A'));
  const b = player.loadTrackLyrics({ ...recording('B'), duration: 170 });
  assert.equal(queue[0].signal.aborted, true);
  assert.match(queue[1].url, /youtube_id=BBBBBBBBBBB/);
  assert.match(queue[1].url, /duration=170/);
  queue[1].respond({ success: true, lyrics: '[00:01] B', youtube_id: 'BBBBBBBBBBB' });
  await b;
  queue[0].respond({ success: true, lyrics: '[00:01] A' });
  await a;
  assert.equal(player.lines[0].text, 'B');
  const c = player.loadTrackLyrics(recording('C'));
  queue[2].respond({ success: true, lyrics: '[00:01] B', youtube_id: 'BBBBBBBBBBB' });
  await c;
  assert.equal(player.lines.length, 0);
});

test('bitrate only applies to server files and preserves direct stream URLs', () => {
  const player = setup();
  player.appSettings.audioQuality = '128';
  assert.equal(player.audioStreamUrl({ id: 8 }), 'https://example.test/player/api/endpoints/stream.php?id=8&quality=128');
  const direct = 'https://media.example.test/audio.mp3?v=5';
  assert.equal(player.audioStreamUrl({ id: 8, audio_url: direct }), direct);
  assert.equal(player.audioStreamUrl({ id: 'yt_wrong_id' }), '');
});
