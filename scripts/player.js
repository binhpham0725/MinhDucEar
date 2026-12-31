/**
 * Helper: Format seconds into MM:SS format
 */
function gmdate_min_sec(seconds) {
  if (!seconds || isNaN(seconds) || seconds <= 0) return '–';
  const total = Math.floor(seconds);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = Math.floor(total % 60);
  if (h > 0) {
    return `${h}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  }
  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
}

/**
 * MinhDucEar Pro - Player Engine
 * Real Music Playback (YouTube Music & Database Audio Streams)
 * Interactive Cyberpunk Vinyl & EQ Animation, Google Sign-In & Cloud Sync
 */

class MinhDucAudioEngine {
  constructor() {
    this.isPlaying = false;
    this.volume = 0.8;
    this.currentTrack = null;
    this.currentTrackIndex = -1;
    this.displayedTrackId = null;
    this.currentTime = 0;
    this.duration = 0;
    this.lastRenderedIntSec = -1;
    this.lastRenderedTotalSec = -1;
    this.timerInterval = null;
    this.audioEl = document.getElementById('real-audio-player');
    this.navigationId = 0;
    this.playback = null;
    this.ytPlayer = null;
    this.ytReady = false;
    this.currentSource = 'youtube'; // 'youtube' | 'audio'
    this.isSeeking = false;
    this.lastAudibleVolume = 0.75;
    try {
      this.currentUser = JSON.parse(localStorage.getItem('minhduc_current_user') || 'null');
      this.syncStats = JSON.parse(localStorage.getItem('minhduc_sync_stats') || 'null');
    } catch (e) {
      this.currentUser = null;
      this.syncStats = null;
    }
    this.isPlaylistEditMode = false;
    this.currentPlaylists = [];
    this.pendingDeletePlaylist = null;
    this.currentSearchCategory = "all";
    this.searchQuery = "";
    this.searchResults = [];
    this.pendingAddToPlaylistTrack = null;
    this.featuredAlbums = [];
    this.featuredAlbumIndex = 0;
    this.albumCatalog = [];
    this.albumOffset = 0;
    this.featuredRequest = 0;
    this.isShuffle = false;
    this.repeatMode = 'off'; // 'off' | 'all' | 'one'
    this.smartRadioQueue = [];
    this.sessionPlayedIds = [];
    this.isFetchingRadio = false;
    this.activeRadioSourceId = null;
    this.currentRadioPromise = null;
    this.queue = null;
    this.queueIndex = -1;

    // Lyrics shared by the floating panel, mobile drawer and sidebar
    this.isFloatingLyricsOpen = false;
    this.showFullLyrics = false;
    this.currentLyrics = [];
    this.currentLyricsTrackKey = null;
    this.lyricsRequest = null;
    this.lyricsFailed = false;
    this.activeLyricIndex = -1;

    // Live listening statistics tracking
    this.liveListeningSeconds = 0;
    this.pendingSyncSeconds = 0;
    this.initialLifetimeSeconds = 0;
    this.initialWeeklySeconds = 0;
    this.weeklyDaySeconds = Array(7).fill(0);
    this.sessionTracks = new Map();
    this.weeklyTopTracks = [];
    this.lastActiveTrack = null;
    this.activeFavTab = 'songs'; // 'songs' | 'albums'
    this.isRightMediaPlayerOpen = false;

    this.tracks = [];
    this.currentView = 'home';

    window.audioEngine = this;
    window.player = this;
    window.minhDucPlayer = this;

    this.init();
    this.initFirebase();
  }

  init() {
    // 1. Purge legacy global keys that leaked history & favorites between accounts
    try {
      localStorage.removeItem('minhduc_recent_history');
      localStorage.removeItem('minhduc_local_favorites');
      localStorage.removeItem('minhduc_fav_albums');
    } catch (e) {}

    this.initTheme();
    this.initAppSettings();
    this.initListeningWaves();
    this.initYouTube();
    this.initAudioElement();
    this.bindControls();
    this.bindSearch();
    this.bindSidebarNavigation();
    this.bindAuth();
    if (typeof this.bindPlaylistActions === 'function') this.bindPlaylistActions();
    if (typeof this.checkAuthStatus === 'function') this.checkAuthStatus();
    this.bindHeroEvents();
    this.bindHomeMoodChips();
    this.bindMusicTasteModal();
    this.initVeviozBridge();
    this.loadFeaturedAlbums();
    if (typeof this.loadAlbumsView === 'function') this.loadAlbumsView(true);
    this.loadInitialFeed();
    this.consumePendingYouTubeOAuthSync();
    this.loadWeeklyStats();
    this.renderSidebarRecentTracks();
    this.updateUI();

    // Flush pending listening time on window unload or hidden visibility
    window.addEventListener('beforeunload', () => {
      if (this.pendingSyncSeconds > 0) {
        this.flushListeningTime(true);
      }
    });
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden' && this.pendingSyncSeconds > 0) {
        this.flushListeningTime(true);
      }
    });
  }

  // Theme Management (Dark / Light Mode)
  initTheme() {
    const urlParams = new URLSearchParams(window.location.search);
    const savedTheme = urlParams.get('theme') || localStorage.getItem('minhduc_theme') || 'dark';
    this.applyTheme(savedTheme);

    const toggleBtn = document.getElementById('btn-theme-toggle');
    if (toggleBtn) {
      toggleBtn.addEventListener('click', (e) => {
        e.preventDefault();
        const isCurrentLight = document.documentElement.classList.contains('light');
        const nextTheme = isCurrentLight ? 'dark' : 'light';
        this.applyTheme(nextTheme);

        // Visual feedback micro-animation
        toggleBtn.classList.add('scale-95');
        setTimeout(() => toggleBtn.classList.remove('scale-95'), 150);
      });
    }

    // Support any elements with data-action="toggle-theme"
    document.querySelectorAll('[data-action="toggle-theme"]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        const isCurrentLight = document.documentElement.classList.contains('light');
        this.applyTheme(isCurrentLight ? 'dark' : 'light');
      });
    });

    // Keyboard shortcut: Alt + T or Ctrl + Shift + D
    document.addEventListener('keydown', (e) => {
      if ((e.altKey && (e.key === 't' || e.key === 'T')) || ((e.ctrlKey || e.metaKey) && e.shiftKey && (e.key === 'd' || e.key === 'D'))) {
        e.preventDefault();
        const isCurrentLight = document.documentElement.classList.contains('light');
        this.applyTheme(isCurrentLight ? 'dark' : 'light');
      }
    });
  }

  applyTheme(theme) {
    const isLight = (theme === 'light');
    if (isLight) {
      document.documentElement.classList.remove('dark');
      document.documentElement.classList.add('light');
    } else {
      document.documentElement.classList.remove('light');
      document.documentElement.classList.add('dark');
    }

    try {
      localStorage.setItem('minhduc_theme', isLight ? 'light' : 'dark');
    } catch (e) {}
    if (typeof this.syncSettingsThemeButtons === 'function') {
      this.syncSettingsThemeButtons(isLight ? 'light' : 'dark');
    }

    // Update header toggle icons
    const iconMoon = document.getElementById('theme-icon-moon');
    const iconSun = document.getElementById('theme-icon-sun');
    if (iconMoon && iconSun) {
      if (isLight) {
        iconMoon.classList.add('hidden');
        iconSun.classList.remove('hidden');
      } else {
        iconMoon.classList.remove('hidden');
        iconSun.classList.add('hidden');
      }
    }

    // Update button title & aria
    const toggleBtn = document.getElementById('btn-theme-toggle');
    if (toggleBtn) {
      toggleBtn.setAttribute('title', isLight ? 'Chế độ Sáng đang bật (Bấm để chuyển sang Tối)' : 'Chế độ Tối đang bật (Bấm để chuyển sang Sáng)');
      toggleBtn.setAttribute('aria-label', isLight ? 'Chuyển sang nền tối' : 'Chuyển sang nền sáng');
    }

    // Also update any mood button if present
    const moodIconMoon = document.getElementById('mood-icon-moon');
    const moodIconSun = document.getElementById('mood-icon-sun');
    const moodText = document.getElementById('mood-text');
    if (moodIconMoon && moodIconSun) {
      if (isLight) {
        moodIconMoon.classList.add('hidden');
        moodIconSun.classList.remove('hidden');
        if (moodText) moodText.textContent = 'Ngày mới';
      } else {
        moodIconMoon.classList.remove('hidden');
        moodIconSun.classList.add('hidden');
        if (moodText) moodText.textContent = 'Đêm muộn';
      }
    }

    window.dispatchEvent(new CustomEvent('themeChanged', { detail: { theme: isLight ? 'light' : 'dark' } }));
  }

  resolveApiUrl(path) {
    if (path.startsWith('http://') || path.startsWith('https://')) return path;
    if (window.location.port === '5500' || window.location.protocol === 'file:') {
      return 'http://localhost/MinhDucEar/' + path.replace(/^\//, '');
    }
    return path;
  }

  async safeFetchJson(url, options = {}) {
    const fullUrl = this.resolveApiUrl(url);
    try {
      const res = await fetch(fullUrl, options);
      if (!res.ok) {
        if (fullUrl !== url) {
          try {
            const resFb = await fetch(url, options);
            if (!resFb.ok) return null;
            const textFb = await resFb.text();
            return textFb ? JSON.parse(textFb) : null;
          } catch (e2) {
            return null;
          }
        }
        return null;
      }
      const text = await res.text();
      return text ? JSON.parse(text) : null;
    } catch (err) {
      if (fullUrl !== url) {
        try {
          const resFb = await fetch(url, options);
          if (!resFb.ok) return null;
          const textFb = await resFb.text();
          return textFb ? JSON.parse(textFb) : null;
        } catch (e3) {
          return null;
        }
      }
      return null;
    }
  }

  // Bind every callback to one selection and one player. In particular a late
  // ready/error event must not start a previously selected recording.
  initYouTube() {
    window.onYouTubeIframeAPIReady = () => {
      if (this.playback?.wantsPlay && this.currentSource === 'youtube') this.startYouTube(this.playback);
    };
    document.getElementById('btn-playback-retry')?.addEventListener('click', () => this.play());
    document.getElementById('btn-playback-next')?.addEventListener('click', () => this.next());
    document.getElementById('btn-playback-dismiss')?.addEventListener('click', () => this.showPlaybackIssue());
  }

  destroyYouTube() {
    const old = this.ytPlayer;
    this.ytPlayer = null;
    this.ytReady = false;
    try { old?.destroy(); } catch {}
    const host = document.getElementById('yt-player-container');
    host.replaceChildren();
    host.hidden = true;
  }

  startYouTube(session) {
    const id = session.track.youtube_id;
    if (!/^[\w-]{11}$/.test(id)) return this.failPlayback(session, 2);
    if (!window.YT?.Player) {
      if (!this.youtubeScript) {
        const script = this.youtubeScript = document.createElement('script');
        script.src = 'https://www.youtube.com/iframe_api';
        script.onerror = () => {
          if (script !== this.youtubeScript) return;
          this.youtubeScript = null;
          if (this.currentSource === 'youtube') this.failPlayback(this.playback, 'network');
        };
        document.head.appendChild(script);
      }
      return;
    }
    if (this.ytPlayer) {
      if (this.ytReady) this.ytPlayer.playVideo();
      return;
    }

    const host = document.getElementById('yt-player-container');
    const mount = document.createElement('div');
    host.replaceChildren(mount);
    host.hidden = false;
    const active = event => session === this.playback && event.target === this.ytPlayer;
    const matches = event => active(event) && event.target.getVideoData()?.video_id === id;
    this.ytPlayer = new YT.Player(mount, {
      height: '100%', width: '100%', videoId: id,
      playerVars: { origin: location.origin, playsinline: 1, controls: 1, rel: 0 },
      events: {
        onReady: event => {
          if (!active(event)) return;
          this.ytReady = true;
          event.target.setVolume(Math.round(this.volume * 100));
          if (this.volume) event.target.unMute();
          if (session.wantsPlay) {
            if (this.currentTime > 0) event.target.seekTo(this.currentTime, true);
            event.target.playVideo();
          }
        },
        onStateChange: event => {
          if (!active(event) || event.target.getPlayerState() !== event.data) return;
          const state = YT.PlayerState;
          if (event.data === state.PLAYING) {
            if (!matches(event)) return this.failPlayback(session, 'mismatch');
            session.wantsPlay = true; // The embedded controls can also resume playback.
            this.setMediaDuration(event.target.getDuration());
            event.target.setPlaybackRate?.(this.appSettings.playbackRate);
            this.confirmPlaying(session);
          } else if (matches(event)) {
            if (event.data === state.BUFFERING && session.wantsPlay) this.waitForPlayback(session);
            if (event.data === state.PAUSED && session.wantsPlay && session.confirmed) this.pause();
            if (event.data === state.ENDED && session.wantsPlay && session.confirmed) this.onTrackEnded();
          }
        },
        onAutoplayBlocked: event => {
          if (active(event) && session.wantsPlay) this.failPlayback(session, 'blocked');
        },
        onError: event => {
          if (active(event)) this.failPlayback(session, event.data);
        }
      }
    });
  }

  showPlaybackIssue(reason = '') {
    const bar = document.getElementById('playback-issue');
    bar.hidden = !reason;
    if (!reason) return;
    const link = bar.querySelector('a');
    const id = this.currentTrack?.youtube_id;
    link.hidden = this.currentSource !== 'youtube' || !/^[\w-]{11}$/.test(id);
    if (!link.hidden) link.href = 'https://www.youtube.com/watch?v=' + id;
    bar.querySelector('[role="status"]').textContent = reason;
  }

  failPlayback(session, code) {
    if (session !== this.playback || !session.wantsPlay) return;
    const retry = (code === 5 || code === 'network' || code === 'timeout') && !session.retried;
    if (this.currentSource === 'youtube') {
      if (code !== 'blocked') this.destroyYouTube();
      if (!window.YT?.Player && this.youtubeScript) {
        this.youtubeScript.remove();
        this.youtubeScript = null;
      }
    } else if (code !== 'blocked') {
      this.resetAudio();
    }
    if (retry) {
      session.retried = true;
      this.waitForPlayback(session);
      session.retryTimer = setTimeout(() => {
        if (session === this.playback && session.wantsPlay) this.play();
      }, 450);
      return;
    }
    session.blocked = code === 'blocked';
    this.pause();
    const reasons = {
      2: 'Mã video không hợp lệ.',
      100: 'Video đã bị gỡ hoặc đặt ở chế độ riêng tư.',
      101: 'Chủ sở hữu chỉ cho phép phát trên YouTube.',
      150: 'Chủ sở hữu chỉ cho phép phát trên YouTube.',
      153: 'YouTube không nhận diện được trang phát.',
      blocked: 'Trình duyệt đã chặn tự phát. Nhấn Phát để tiếp tục.',
      mismatch: 'Đã dừng vì nguồn phát không khớp với bài đã chọn.',
      network: 'Không kết nối được với nguồn phát.',
      timeout: 'Nguồn phát phản hồi quá lâu.',
      missing: 'Bài này chưa có nguồn phát.'
    };
    this.showPlaybackIssue(reasons[code] || 'Không thể phát bản thu này.');
  }

  waitForPlayback(session) {
    this.isPlaying = false;
    this.stopTimer();
    clearTimeout(session.watchdog);
    session.watchdog = setTimeout(() => this.failPlayback(session, 'timeout'), 18000);
    this.updateUI();
  }

  confirmPlaying(session) {
    clearTimeout(session.watchdog);
    clearTimeout(session.retryTimer);
    this.showPlaybackIssue();
    this.isPlaying = true;
    session.retried = false;
    session.blocked = false;
    if (!session.confirmed) {
      session.confirmed = true;
      const { track } = session;
      const id = track.youtube_id;
      if (id) this.sessionPlayedIds = [id, ...this.sessionPlayedIds.filter(x => x !== id)].slice(0, 40);
      this.recordHistory(track);
      if (!this.currentRadioPromise && !this.smartRadioQueue.length && !this.queue) {
        this.activeRadioSourceId = id || track.id;
        this.currentRadioPromise = this.fetchRelatedRadioTracks(track);
      }
    }
    this.startTimer();
    this.updateUI();
  }

  setMediaDuration(value) {
    if (!Number.isFinite(value) || value <= 0) return;
    const duration = Math.round(value);
    if (this.currentTrack.duration !== duration) {
      this.currentTrack.duration = duration;
      this.duration = duration;
      this.refreshVisibleLyrics();
      this.updateTimelineUI();
    }
  }

  initAudioElement() {
    const audio = this.audioEl;
    audio.volume = this.volume;
    audio.preload = 'metadata';
    const active = () => this.audioEl === audio && this.currentSource === 'audio' && !!audio.src;
    audio.addEventListener('loadedmetadata', () => {
      if (!active()) return;
      this.setMediaDuration(audio.duration);
      this.readStreamQuality(this.playback, audio.src);
      if (this.currentTime > 0) audio.currentTime = this.currentTime;
      audio.playbackRate = this.appSettings.playbackRate;
    });
    audio.addEventListener('playing', () => {
      if (active() && !audio.paused && this.playback.wantsPlay) this.confirmPlaying(this.playback);
    });
    audio.addEventListener('waiting', () => {
      if (active() && this.playback.wantsPlay) this.waitForPlayback(this.playback);
    });
    audio.addEventListener('pause', () => {
      if (active() && audio.paused && !audio.ended && !audio.error && this.playback.wantsPlay) this.pause();
    });
    audio.addEventListener('ended', () => {
      if (active() && audio.ended && this.playback.wantsPlay) this.onTrackEnded();
    });
    audio.addEventListener('error', () => {
      if (active()) this.failPlayback(this.playback, audio.error?.code === 2 ? 'network' : 'audio');
    });
  }

  resetAudio() {
    const old = this.audioEl;
    if (!old.src) return;
    this.audioEl = document.createElement('audio');
    this.audioEl.id = old.id;
    old.pause();
    old.removeAttribute('src');
    old.load();
    old.replaceWith(this.audioEl);
    this.initAudioElement();
  }

  audioStreamUrl(track) {
    const id = track.db_id || track.id;
    const direct = track.audio_url?.trim();
    const endpoint = new URL('api/endpoints/stream.php', document.baseURI);
    if (direct) {
      let url;
      try { url = new URL(direct, document.baseURI); } catch { return ''; }
      if (!['http:', 'https:', 'blob:'].includes(url.protocol)) return '';
      if (url.origin !== endpoint.origin || url.pathname !== endpoint.pathname) return url.href;
    }
    if (!/^[1-9]\d*$/.test(id)) return '';
    endpoint.searchParams.set('id', id);
    endpoint.searchParams.set('quality', this.appSettings.audioQuality);
    return endpoint.href;
  }

  startAudio(session) {
    const audio = this.audioEl;
    const url = this.audioStreamUrl(session.track);
    if (!url) return this.failPlayback(session, 'missing');
    if (audio.src !== url) {
      audio.src = url;
    }
    const attempt = ++session.attempt;
    audio.play().catch(error => {
      if (audio !== this.audioEl || attempt !== session.attempt) return;
      this.failPlayback(session, error.name === 'NotAllowedError' ? 'blocked' : 'audio');
    });
  }

  async readStreamQuality(session, url) {
    const endpoint = new URL('api/endpoints/stream.php', document.baseURI);
    if (!url.startsWith(endpoint.href + '?')) return;
    const audio = this.audioEl;
    // The server can keep the original when it is smaller than the requested rendition.
    if (this.appSettings.audioQuality === 'original') {
      session.quality = 'original';
    } else {
      try {
        const response = await fetch(url, { method: 'HEAD' });
        if (audio !== this.audioEl || session !== this.playback || !response.ok) return;
        session.quality = response.headers.get('X-Audio-Quality');
      } catch { return; }
    }
    this.updateUI();
  }

  setAudioQuality(quality) {
    if (!['original', '128', '256'].includes(quality)) return;
    this.appSettings.audioQuality = quality;
    this.saveAppSettings();
    this.syncSettingsModalUI();
    const session = this.playback;
    if (this.currentSource !== 'audio' || !this.audioEl.src || this.audioEl.src === this.audioStreamUrl(session.track)) return;
    const resume = session.wantsPlay;
    if (this.audioEl.readyState) this.currentTime = this.audioEl.currentTime;
    this.pause();
    this.resetAudio();
    session.quality = null;
    if (resume) this.play();
    else this.updateUI();
  }

  togglePlay() {
    if (this.playback?.wantsPlay) this.pause();
    else this.play();
  }

  play() {
    const session = this.playback;
    if (!session) return this.playTrack(0);
    this.showPlaybackIssue();
    ++this.navigationId;
    if (!session.wantsPlay) session.retried = false;
    session.wantsPlay = true;
    this.waitForPlayback(session);
    try {
      if (this.currentSource === 'youtube') this.startYouTube(session);
      else this.startAudio(session);
    } catch (error) {
      console.warn('Playback unavailable', error);
      this.failPlayback(session, 'network');
    }
  }

  pause() {
    const session = this.playback;
    ++this.navigationId;
    this.albumPlaybackRequest = null;
    if (session) {
      session.wantsPlay = false;
      session.attempt++;
      clearTimeout(session.watchdog);
      clearTimeout(session.retryTimer);
    }
    this.isPlaying = false;
    this.stopTimer();
    if (this.pendingSyncSeconds > 0) this.flushListeningTime();
    if (this.ytReady) {
      // A queued playVideo can finish after a cancel during buffering.
      if (!session?.confirmed && !session?.blocked) this.destroyYouTube();
      else this.ytPlayer.pauseVideo();
    }
    if (this.currentSource === 'audio' && this.audioEl.readyState) this.currentTime = this.audioEl.currentTime;
    this.audioEl.pause();
    this.updateUI();
  }

  videoId(track) {
    const id = String(track.id || '');
    if (['database','stream','firebase'].includes(track.source_type)) return '';
    if (track.audio_url && track.source_type !== 'youtube') return '';
    return String(track.youtube_id || (id.startsWith('yt_') ? id.slice(3) : '')).trim();
  }

  trackKey(track) {
    const video = this.videoId(track);
    if (video) return 'yt_' + video;
    return 'audio_' + (track.audio_url || track.db_id || track.id || JSON.stringify([track.title, track.artist]));
  }

  loadTrack(track, autoPlay = true) {
    this.selectTrack(track, autoPlay, true);
  }

  playTrack(index, resetRadio = true) {
    this.selectTrack(this.tracks[index], true, resetRadio);
  }

  playTrackDirect(track, resetRadio = true) {
    this.selectTrack(track, true, resetRadio);
  }

  selectTrack(item, autoPlay, resetRadio) {
    if (!item) return;
    this.pause();
    this.destroyYouTube();
    this.resetAudio();
    this.showPlaybackIssue();
    if (this.queue && this.queue[this.queueIndex] !== item) {
      this.queue = null;
      this.queueIndex = -1;
    }

    const video = this.videoId(item);
    const cover = item.cover_url || item.cover || (video ? `https://i.ytimg.com/vi/${video}/hqdefault.jpg` : '');
    const track = {
      ...item,
      id: item.id || (video ? 'yt_' + video : item.db_id || item.audio_url),
      db_id: /^\d+$/.test(item.db_id) ? item.db_id : undefined,
      source_type: video ? 'youtube' : item.source_type || (item.audio_url ? 'stream' : 'database'),
      youtube_id: video,
      duration: Math.max(0, Number(item.duration) || 0),
      cover, cover_url: cover
    };
    const key = this.trackKey(track);
    let index = this.tracks.findIndex(t => this.trackKey(t) === key);
    if (index < 0) {
      this.tracks.unshift(track);
      index = 0;
    } else this.tracks[index] = track;
    this.currentTrackIndex = index;
    this.currentTrack = this.lastActiveTrack = track;
    this.currentSource = video || (track.source_type === 'youtube' && !track.audio_url) ? 'youtube' : 'audio';
    this.playback = { track, wantsPlay: false, confirmed: false, attempt: 0 };
    this.currentTime = 0;
    this.duration = track.duration;
    this.lastRenderedIntSec = this.lastRenderedTotalSec = -1;
    this.currentRadioPromise = null;
    if (resetRadio) {
      this.smartRadioQueue = [];
      this.activeRadioSourceId = null;
    }
    if (autoPlay) this.play();
    else this.updateUI();
  }

  // Smart Radio Recommendations (70% Current Track YTM Automix + 30% Google Account Music Taste + Anti-Repeat)
  async fetchRelatedRadioTracks(track, isNewSource = true) {
    const session = this.playback;
    if (!track || (!track.title && !track.artist)) return [];
    const artist = (track.artist || '').trim();
    const title = (track.title || '').trim();
    const ytId = track.youtube_id || (typeof track.id === 'string' && track.id.startsWith('yt_') ? track.id.substring(3) : '');
    const trackKey = ytId || track.id || title;

    try {
      const vector = this.buildUserTasteVector();
      const excludeSet = new Set([...(this.sessionPlayedIds || [])]);
      if (ytId) excludeSet.add(ytId);
      if (!isNewSource && Array.isArray(this.smartRadioQueue)) {
        this.smartRadioQueue.forEach(q => { if (q.youtube_id) excludeSet.add(q.youtube_id); });
      }
      const params = new URLSearchParams({
        action: 'related_tracks',
        artist,
        title,
        youtube_id: ytId,
        limit: '12'
      });
      if (excludeSet.size > 0) params.set('exclude', Array.from(excludeSet).slice(0, 30).join(','));
      if (vector.seed_ids.length > 0) params.set('seed_ids', vector.seed_ids.slice(0, 8).join(','));
      if (vector.taste_artists.length > 0) params.set('taste_artists', vector.taste_artists.slice(0, 8).join(','));
      if (vector.taste_source) params.set('taste_source', vector.taste_source);

      const res = await fetch(`api/endpoints/tracks.php?${params.toString()}`);
      const data = await res.json();
      if (this.playback !== session) return [];
      if (data && data.success && Array.isArray(data.tracks) && data.tracks.length > 0) {
        const freshTracks = data.tracks.filter(t => {
          const tYt = t.youtube_id || (typeof t.id === 'string' && t.id.startsWith('yt_') ? t.id.substring(3) : '');
          return tYt && tYt !== ytId && !excludeSet.has(tYt) && t.title !== title;
        }).map(t => ({
          id: t.id || ('yt_' + t.youtube_id),
          db_id: t.db_id,
          title: t.title,
          artist: t.artist || artist || 'YouTube Music',
          album: t.album || 'YouTube Music Radio',
          duration: t.duration || 0,
          format: t.format || (t.youtube_id ? 'YouTube' : 'Audio'),
          cover_url: t.cover_url || ('https://i.ytimg.com/vi/' + t.youtube_id + '/hqdefault.jpg'),
          cover: t.cover_url || ('https://i.ytimg.com/vi/' + t.youtube_id + '/hqdefault.jpg'),
          source_type: 'youtube',
          youtube_id: t.youtube_id,
          badge: t.badge || 'SMART RADIO',
          tag: t.tag || 'ĐỒNG ĐIỆU'
        }));

        if (isNewSource) {
          if (this.activeRadioSourceId === trackKey) {
            this.smartRadioQueue = freshTracks;
          }
        } else {
          const existingIds = new Set(this.smartRadioQueue.map(q => q.youtube_id || q.id));
          freshTracks.forEach(ft => {
            const ftId = ft.youtube_id || ft.id;
            if (!existingIds.has(ftId)) {
              this.smartRadioQueue.push(ft);
              existingIds.add(ftId);
            }
          });
        }
        return freshTracks;
      }
    } catch (err) {
      console.warn('[SmartRadio] Lỗi nạp radio:', err);
    }
    return [];
  }

  onTrackEnded() {
    const pendingQueue = this.queue && this.queueIndex + 1 < this.queue.length;
    const atEnd = this.currentTrackIndex === this.tracks.length - 1 && !pendingQueue && !this.smartRadioQueue.length;
    this.pause();
    this.seek(0);
    if (this.repeatMode === 'one') this.play();
    else if (this.appSettings.autoNext && (this.repeatMode === 'all' || this.isShuffle || !atEnd)) this.next();
  }

  async next() {
    const navigation = ++this.navigationId;
    this.albumPlaybackRequest = null;
    // 1. Explicit Album / Playlist / Favorites / History queue
    if (this.queue && Array.isArray(this.queue) && this.queue.length > 0) {
      if (this.queueIndex + 1 < this.queue.length) {
        this.queueIndex++;
        const nextTrack = this.queue[this.queueIndex];
        this.playTrackDirect(nextTrack, true);
        return;
      } else {
        // Reached end of current album or playlist queue!
        // Transition seamlessly to Smart Radio based on the last track
        this.queue = null;
        this.queueIndex = -1;
      }
    }

    // 2. Smart Radio Queue: Wait for in-flight fetch OR trigger on-demand Songs-Only Radio for current song
    const activeTrackForRadio = this.currentTrack || (this.tracks ? this.tracks[this.currentTrackIndex] : null);
    if ((!this.smartRadioQueue || this.smartRadioQueue.length === 0) && !this.currentRadioPromise && activeTrackForRadio) {
      const tKey = activeTrackForRadio.youtube_id || activeTrackForRadio.id || activeTrackForRadio.title;
      this.activeRadioSourceId = tKey;
      this.currentRadioPromise = this.fetchRelatedRadioTracks(activeTrackForRadio, true);
    }
    if ((!this.smartRadioQueue || this.smartRadioQueue.length === 0) && this.currentRadioPromise) {
      try {
        await Promise.race([
          this.currentRadioPromise,
          new Promise(resolve => setTimeout(resolve, 2500))
        ]);
      } catch (e) {}
    }

    if (navigation !== this.navigationId) return;
    // 3. Play next song from Smart Radio Queue
    if (this.smartRadioQueue && this.smartRadioQueue.length > 0) {
      const nextRadioTrack = this.smartRadioQueue.shift();
      this.playTrackDirect(nextRadioTrack, false);
      if (this.smartRadioQueue.length <= 2) {
        this.currentRadioPromise = this.fetchRelatedRadioTracks(this.currentTrack, false);
      }
      return;
    }

    // 4. Fallback when radio is unavailable:
    // Match current artist or genre
    const currentTrack = this.currentTrack || (this.tracks ? this.tracks[this.currentTrackIndex] : null);
    if (this.tracks && this.tracks.length > 1 && currentTrack) {
      const curArtist = (currentTrack.artist || '').toLowerCase().trim();
      if (curArtist && curArtist !== 'youtube music' && curArtist !== 'nghệ sĩ') {
        const matchIdx = this.tracks.findIndex((t, idx) => {
          if (idx === this.currentTrackIndex) return false;
          const a = (t.artist || '').toLowerCase().trim();
          return a && (a.includes(curArtist) || curArtist.includes(a));
        });
        if (matchIdx !== -1) {
          this.playTrack(matchIdx, true);
          return;
        }
      }
      // Pick a random non-current track rather than fixed index 1
      let randomIdx = this.currentTrackIndex;
      for (let attempt = 0; attempt < 5; attempt++) {
        randomIdx = Math.floor(Math.random() * this.tracks.length);
        if (randomIdx !== this.currentTrackIndex) break;
      }
      this.playTrack(randomIdx, true);
      return;
    }

    if (this.tracks && this.tracks.length > 0) {
      const nextIdx = (this.currentTrackIndex + 1) % this.tracks.length;
      this.playTrack(nextIdx, true);
    }
  }

  prev() {
    if (this.currentTime > 3) {
      this.seek(0);
      return;
    }
    // If playing an album or playlist queue, step back
    if (this.queue && Array.isArray(this.queue) && this.queue.length > 0 && this.queueIndex > 0) {
      this.queueIndex--;
      this.playTrackDirect(this.queue[this.queueIndex], true);
      return;
    }
    // Otherwise fallback
    if (!this.tracks || this.tracks.length === 0) return;
    const prevIdx = (this.currentTrackIndex - 1 + this.tracks.length) % this.tracks.length;
    this.playTrack(prevIdx, true);
  }

  seek(fraction) {
    if (this.duration > 0) this.seekToSeconds(this.duration * fraction);
  }

  seekToSeconds(seconds) {
    if (!this.currentTrack || !Number.isFinite(seconds)) return;
    ++this.navigationId;
    this.currentTime = Math.max(0, Math.min(this.duration || seconds, seconds));
    this.lastRenderedIntSec = -1;
    if (this.currentSource === 'youtube' && this.ytReady &&
        this.ytPlayer.getVideoData()?.video_id === this.currentTrack.youtube_id) {
      this.ytPlayer.seekTo(this.currentTime, true);
      if (!this.playback.wantsPlay) this.ytPlayer.pauseVideo();
    } else if (this.currentSource === 'audio' && this.audioEl.readyState) {
      this.audioEl.currentTime = this.currentTime;
    }
    this.updateTimelineUI();
  }

  renderVolume(pct) {
    const fill = document.getElementById('volume-bar-inner');
    const control = document.querySelector('#player-volume-bar input');
    const mute = document.getElementById('btn-volume-mute');
    if (mute) {
      mute.setAttribute('aria-pressed', String(pct === 0));
      mute.title = pct === 0 ? 'Bật tiếng' : 'Tắt tiếng';
      mute.setAttribute('aria-label', mute.title);
    }
    if (fill) fill.style.width = `${pct}%`;
    if (control) {
      control.value = String(pct);
      control.setAttribute('aria-valuetext', `${pct}%`);
    }
  }

  setVolume(fraction) {
    if (!Number.isFinite(fraction)) return;
    const pct = Math.round(Math.max(0, Math.min(1, fraction)) * 100);
    this.volume = pct / 100;
    if (pct) this.lastAudibleVolume = this.volume;
    if (this.ytReady && this.ytPlayer?.setVolume) {
      this.ytPlayer.setVolume(pct);
      if (pct && this.ytPlayer.isMuted?.()) this.ytPlayer.unMute();
    }
    if (this.audioEl) {
      this.audioEl.volume = this.volume;
      if (pct) this.audioEl.muted = false;
    }
    this.renderVolume(pct);
    const slider = document.getElementById('settings-volume-slider');
    const valLabel = document.getElementById('settings-volume-value');
    if (slider && Number(slider.value) !== pct) slider.value = String(pct);
    if (valLabel) valLabel.textContent = `${pct}%`;
    if (this.appSettings) {
      this.appSettings.volume = pct;
      this.appSettings.lastAudibleVolume = this.lastAudibleVolume;
      this.saveAppSettings();
    }
  }

  // 5. Timer & Progress Synchronization (Safe 250ms Polling & Subsecond Precision)
  startTimer() {
    this.stopTimer();
    let lastStatsTickTime = Date.now();

    this.timerInterval = setInterval(() => {
      if (!this.isPlaying || this.isSeeking) return;
      const yt = this.currentSource === 'youtube';
      if (yt && (!this.ytReady || this.ytPlayer.getVideoData()?.video_id !== this.currentTrack.youtube_id)) {
        this.failPlayback(this.playback, 'mismatch');
        return;
      }
      const isPlayingAudio = yt ? this.ytPlayer.getPlayerState() === YT.PlayerState.PLAYING : !this.audioEl.paused;
      if (isPlayingAudio) {
        const now = yt ? this.ytPlayer.getCurrentTime() : this.audioEl.currentTime;
        if (Number.isFinite(now)) this.currentTime = now;
        if (!this.duration) this.setMediaDuration(yt ? this.ytPlayer.getDuration() : this.audioEl.duration);
        this.updateTimelineUI();
      }

      // Tick live listening time statistics honestly once every second (1000ms)
      if (isPlayingAudio) {
        const now = Date.now();
        if (now - lastStatsTickTime >= 1000) {
          this.tickListeningTime();
          lastStatsTickTime = now;
        }
      } else {
        lastStatsTickTime = Date.now();
      }
    }, 250);
  }

  stopTimer() {
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }
  }

  // Real-time listening statistics ticking
  tickListeningTime() {
    this.liveListeningSeconds++;
    this.pendingSyncSeconds++;

    const currentTrack = this.currentTrack || (this.tracks ? this.tracks[this.currentTrackIndex] : null);
    if (currentTrack) {
      this.lastActiveTrack = currentTrack;
    }

    this.renderListeningStats();
    if (currentTrack && !this.weeklyTopTracks.length) {
      const key = currentTrack.youtube_id || currentTrack.id || currentTrack.title;
      const item = this.sessionTracks.get(key) || { track: currentTrack, seconds: 0 };
      item.seconds++;
      this.sessionTracks.set(key, item);
      this.renderTopTracks();
    }

    if (this.pendingSyncSeconds >= 10) {
      this.flushListeningTime();
    }
  }

  formatListeningTime(value) {
    const seconds = Math.max(0, Math.floor(value) || 0);
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor(seconds / 60) % 60;
    if (hours) return minutes ? `${hours} giờ ${minutes} phút` : `${hours} giờ`;
    if (minutes) return `${minutes} phút`;
    return seconds ? `${seconds} giây` : '0 phút';
  }

  renderListeningStats() {
    const lifetime = this.initialLifetimeSeconds + this.liveListeningSeconds;
    const weekly = this.initialWeeklySeconds + this.liveListeningSeconds;
    const setText = (id, text) => {
      const el = document.getElementById(id);
      if (el && el.textContent !== text) el.textContent = text;
    };
    setText('header-listening-hours', this.formatListeningTime(lifetime));
    setText('sidebar-stat-weekly-hours', this.formatListeningTime(weekly));
    setText('sidebar-stat-daily-avg', `Trung bình ${this.formatListeningTime(weekly / 7)} mỗi ngày`);

    const monday = new Date();
    const today = (monday.getDay() + 6) % 7;
    monday.setDate(monday.getDate() - today);
    const sunday = new Date(monday);
    sunday.setDate(sunday.getDate() + 6);
    const shortDate = d => `${d.getDate()}/${d.getMonth() + 1}`;
    setText('sidebar-week-range', `${shortDate(monday)} – ${shortDate(sunday)}`);

    const days = this.weeklyDaySeconds.slice();
    days[today] += this.liveListeningSeconds;
    const maximum = Math.max(60, ...days);
    days.forEach((seconds, i) => {
      const col = document.getElementById(`chart-col-${i + 1}`);
      if (!col) return;
      const name = i === 6 ? 'Chủ nhật' : `Thứ ${i + 2}`;
      const label = `${name}, ${this.formatListeningTime(seconds)}`;
      col.title = label;
      col.setAttribute('aria-label', label);
      if (i === today) col.setAttribute('aria-current', 'date');
      else col.removeAttribute('aria-current');
      col.style.setProperty('--bar-height', `${seconds * 100 / maximum}%`);
    });
  }

  // Flush accumulated listening seconds to MySQL
  async flushListeningTime(isBeacon = false) {
    if (this.pendingSyncSeconds <= 0) return;
    const owner = this.statsUser;
    const durationToFlush = this.pendingSyncSeconds;
    const track = this.lastActiveTrack || this.currentTrack || (this.tracks ? this.tracks[this.currentTrackIndex] : null);
    if (!track) return;

    this.pendingSyncSeconds = 0;

    const payload = {
      user_id: this.currentUser ? this.currentUser.id : null,
      track_id: track.id || 0,
      youtube_id: track.youtube_id || '',
      title: track.title || '',
      artist: track.artist || '',
      duration: durationToFlush
    };

    const endpoint = 'api/endpoints/stats.php?action=record_listen';

    if (isBeacon && navigator.sendBeacon) {
      const blob = new Blob([JSON.stringify(payload)], { type: 'application/json' });
      navigator.sendBeacon(endpoint, blob);
      return;
    }

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const resData = await res.json();
      if (!resData || !resData.success) {
        if (this.statsUser === owner) this.pendingSyncSeconds += durationToFlush;
      }
    } catch (err) {
      console.warn('Flush listening time error:', err);
      if (this.statsUser === owner) this.pendingSyncSeconds += durationToFlush;
    }
  }

  formatTime(seconds, forceHours = false) {
    if (!seconds || isNaN(seconds) || seconds <= 0) {
      return forceHours ? '0:00:00' : '00:00';
    }
    const total = Math.floor(seconds);
    const h = Math.floor(total / 3600);
    const m = Math.floor((total % 3600) / 60);
    const s = Math.floor(total % 60);
    if (h > 0 || forceHours) {
      return `${h}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
    }
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  }

  // 6. UI Updates (Visual Vinyl, Timeline, Buttons, Cover Art, EQ)
  updateTimelineUI() {
    const curTimeEl = document.getElementById('player-current-time');
    const totTimeEl = document.getElementById('player-total-time');
    const seekProgEl = document.getElementById('player-seek-progress');
    const seekThumbEl = document.getElementById('player-seek-thumb');
    const seekBufferEl = document.getElementById('player-seek-buffer');
    const seekControls = document.querySelectorAll('#player-seekbar input, #mobile-drawer-seekbar input');

    if (!this.currentTrack) {
      for (const seekControl of seekControls) {
        seekControl.disabled = true;
        seekControl.value = '0';
        seekControl.removeAttribute('aria-valuetext');
      }
      this.lastRenderedIntSec = -1;
      this.lastRenderedTotalSec = -1;
      if (curTimeEl) curTimeEl.textContent = '00:00';
      if (totTimeEl) totTimeEl.textContent = '00:00';
      if (seekProgEl) seekProgEl.style.width = '0%';
      if (seekThumbEl) seekThumbEl.style.left = '0%';
      if (seekBufferEl) seekBufferEl.style.width = '0%';

      const rightCurTime = document.getElementById('right-player-curtime');
      const rightDuration = document.getElementById('right-player-duration');
      const rightProgress = document.getElementById('right-player-progress');
      const rightBufferEl = document.getElementById('right-player-buffer');
      if (rightCurTime) rightCurTime.textContent = '00:00';
      if (rightDuration) rightDuration.textContent = '00:00';
      if (rightProgress) rightProgress.style.width = '0%';
      if (rightBufferEl) rightBufferEl.style.width = '0%';

      const mobCurTime = document.getElementById('mobile-drawer-cur-time');
      const mobTotalTime = document.getElementById('mobile-drawer-total-time');
      const mobProgress = document.getElementById('mobile-drawer-seek-progress');
      const mobBufferEl = document.getElementById('mobile-drawer-seek-buffer');
      if (mobCurTime) mobCurTime.textContent = '00:00';
      if (mobTotalTime) mobTotalTime.textContent = '00:00';
      if (mobProgress) mobProgress.style.width = '0%';
      if (mobBufferEl) mobBufferEl.style.width = '0%';
      return;
    }

    const totalSecs = (this.duration && this.duration > 0) ? this.duration : (this.currentTrack.duration || 0);
    const curSecs = Math.max(0, Math.min(totalSecs, this.currentTime || 0));
    const pct = totalSecs > 0 ? Math.max(0, Math.min(100, (curSecs / totalSecs) * 100)) : 0;

    const currentIntSec = Math.floor(curSecs);
    const totalIntSec = Math.floor(totalSecs);

    // Only update text time labels when integer second has changed to avoid DOM churn
    if (this.lastRenderedIntSec !== currentIntSec || this.lastRenderedTotalSec !== totalIntSec) {
      this.lastRenderedIntSec = currentIntSec;
      this.lastRenderedTotalSec = totalIntSec;

      const formattedCur = this.formatTime(currentIntSec, currentIntSec >= 3600);
      const formattedTot = this.formatTime(totalIntSec);

      if (curTimeEl) curTimeEl.textContent = formattedCur;
      if (totTimeEl) totTimeEl.textContent = formattedTot;
      for (const seekControl of seekControls) {
        seekControl.disabled = false;
        seekControl.max = String(totalIntSec);
        seekControl.value = String(currentIntSec);
        seekControl.setAttribute('aria-valuetext', `${formattedCur} / ${formattedTot}`);
      }

      const rightCurTime = document.getElementById('right-player-curtime');
      const rightDuration = document.getElementById('right-player-duration');
      if (rightCurTime) rightCurTime.textContent = formattedCur;
      if (rightDuration) rightDuration.textContent = formattedTot;

      const mobCurTime = document.getElementById('mobile-drawer-cur-time');
      const mobTotalTime = document.getElementById('mobile-drawer-total-time');
      if (mobCurTime) mobCurTime.textContent = formattedCur;
      if (mobTotalTime) mobTotalTime.textContent = formattedTot;
    }

    // Calculate buffered percentage for visual preloaded buffer indicator
    let bufferedPct = 0;
    if (this.currentSource === 'youtube' && this.ytPlayer && typeof this.ytPlayer.getVideoLoadedFraction === 'function') {
      try {
        bufferedPct = Math.min(100, Math.max(0, (this.ytPlayer.getVideoLoadedFraction() || 0) * 100));
      } catch (e) {}
    } else if (this.currentSource === 'audio' && this.audioEl) {
      try {
        if (this.audioEl.buffered && this.audioEl.buffered.length > 0 && totalSecs > 0) {
          bufferedPct = Math.min(100, Math.max(0, (this.audioEl.buffered.end(this.audioEl.buffered.length - 1) / totalSecs) * 100));
        }
      } catch (e) {}
    }
    bufferedPct = Math.max(pct, bufferedPct);

    // Seekbars update smoothly with subsecond resolution (at 250ms)
    if (seekBufferEl) seekBufferEl.style.width = `${bufferedPct}%`;
    if (seekProgEl) seekProgEl.style.width = `${pct}%`;
    if (seekThumbEl) seekThumbEl.style.left = `${pct}%`;

    const rightBufferEl = document.getElementById('right-player-buffer');
    if (rightBufferEl) rightBufferEl.style.width = `${bufferedPct}%`;
    const rightProgress = document.getElementById('right-player-progress');
    if (rightProgress) {
      rightProgress.style.width = `${pct}%`;
    }

    const mobBufferEl = document.getElementById('mobile-drawer-seek-buffer');
    if (mobBufferEl) mobBufferEl.style.width = `${bufferedPct}%`;
    const mobProgress = document.getElementById('mobile-drawer-seek-progress');
    if (mobProgress) {
      mobProgress.style.width = `${pct}%`;
    }

    this.syncLyrics(curSecs);
  }


  updateUI() {
    const track = this.currentTrack;
    const playing = Boolean(track && this.isPlaying);
    const title = document.getElementById('footer-track-title');
    const artist = document.getElementById('footer-track-artist');
    const albumArt = document.getElementById('footer-vinyl-img');
    const vinyl = document.getElementById('footer-vinyl');
    const badgeWrap = document.getElementById('footer-badge-wrap');
    const source = document.getElementById('footer-track-badge');
    const quality = document.getElementById('footer-track-quality');
    if (this.displayedTrack !== track) {
      this.displayedTrack = track;
      this.displayedTrackId = track && this.trackKey(track);
      for (const button of document.querySelectorAll('[data-track-id]:is(.track-play, .row-play)')) {
        this.syncCurrentCard(button);
      }
      if (title) title.textContent = track?.title || 'Chưa chọn bài hát';
      if (artist) artist.textContent = track?.artist || '';
      if (albumArt) {
        const cover = track?.cover || track?.cover_url || (track?.youtube_id ? `https://i.ytimg.com/vi/${track.youtube_id}/hqdefault.jpg` : '');
        albumArt.hidden = !cover;
        if (cover) albumArt.src = cover;
        else albumArt.removeAttribute('src');
      }
    }
    const waveState = !track ? 'idle' : playing ? 'playing' : 'paused';
    if (waveState !== this.waveState) {
      this.waveState = waveState;
      this.refreshWaves?.();
    }
    vinyl?.classList.toggle('vinyl-running', playing);
    vinyl?.classList.toggle('vinyl-paused', !playing);
    if (badgeWrap) badgeWrap.hidden = !track;
    if (source) source.textContent = this.currentSource === 'youtube' ? 'YouTube' : 'Audio';
    const rate = this.playback?.quality;
    const label = ['128', '256'].includes(rate) ? rate + ' kbps' : rate === 'original' ? 'Bản gốc' : track?.codec;
    if (quality) quality.textContent = this.currentSource === 'audio' && label ? ' · ' + label : '';
    const loading = !playing && !!this.playback?.wantsPlay;

    for (const button of document.querySelectorAll('#app-player-footer .play-toggle')) {
      button.dataset.playing = String(playing || loading);
      button.setAttribute('aria-busy', String(loading));
      button.title = loading ? 'Dừng tải' : playing ? 'Tạm dừng' : 'Phát';
      button.setAttribute('aria-label', button.title);
    }
    this.refreshVisibleLyrics();
    this.updateFeaturedPlayButton();
    this.updateTimelineUI();
    this.updateControllerFavoriteUI();
    this.updateRightMediaPlayer();
    this.updateMobilePlayerUI();
  }

  showToast(msg, type = 'info') {
    let toast = document.getElementById('minhduc-global-toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'minhduc-global-toast';
      toast.setAttribute('role', 'status');
      document.body.appendChild(toast);
    }
    toast.dataset.type = type;
    toast.textContent = msg;
    toast.hidden = false;
    clearTimeout(this._toastTimeout);
    this._toastTimeout = setTimeout(() => { toast.hidden = true; }, 2800);
  }

  isTrackFavorite(track) {
    if (!track || (!track.title && !track.youtube_id)) return false;
    const trId = track.db_id || track.id || '';
    const ytId = track.youtube_id || (typeof trId === 'string' && trId.startsWith('yt_') && trId.length > 3 ? trId.substring(3) : '');
    const title = (track.title || '').trim().toLowerCase();
    if (!ytId && (!title || title === 'bài hát')) return false;

    // 1. Check syncStats if available
    if (this.currentUser && this.syncStats && Array.isArray(this.syncStats.favorites)) {
      if (track.db_id && this.syncStats.favorites.includes(Number(track.db_id))) return true;
      if (typeof trId === 'number' && this.syncStats.favorites.includes(trId)) return true;
    }

    const recording = this.trackKey(track);
    const matches = f => f && this.trackKey(f) === recording;
    if (this.currentFavoritesList?.some(matches)) return true;
    try {
      const localFavs = JSON.parse(localStorage.getItem(this.getFavoritesStorageKey()) || '[]');
      return Array.isArray(localFavs) && localFavs.some(matches);
    } catch { return false; }
  }

  updateControllerFavoriteUI() {
    const btnFav = document.getElementById('btn-favorite');
    const mobMiniFav = document.getElementById('mobile-mini-fav-btn');
    const mobDrawerFav = document.getElementById('mobile-drawer-fav-btn');
    const track = this.currentTrack;
    const isFav = track ? this.isTrackFavorite(track) : false;

    const railFav = document.getElementById('right-player-fav-btn');
    [btnFav, mobMiniFav, mobDrawerFav, railFav].forEach(button => {
      if (!button) return;
      button.setAttribute('aria-pressed', String(isFav));
      button.title = isFav ? 'Bỏ yêu thích' : 'Thêm vào yêu thích';
    });
  }

  async toggleCurrentTrackFavorite() {
    const track = this.currentTrack;
    if (!track) {
      this.showToast('Hãy chọn một bài hát', 'info');
      return;
    }
    const btnFav = document.getElementById('btn-favorite');
    await this.toggleFavorite(track, btnFav);
    this.updateControllerFavoriteUI();
  }


  // -------------------------------------------------------------
  // Quick App Settings Modal (#btn-header-settings -> #modal-app-settings)
  // -------------------------------------------------------------
   // Two slow waves follow the playback state.
  initListeningWaves() {
    const layer = document.querySelector('.listening-waves');
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!layer || !ctx) return;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let frame = 0, phase = 0, lastTime = 0;
    let width = 0, height = 0, ink;
    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1;
      const compact = width < 620;
      const bands = compact ? 1 : 2;
      const lines = compact ? 15 : 22;
      const span = Math.min(height, 940);
      for (let band = 0; band < bands; band++) {
        const time = phase * (band ? -.72 : 1);
        const middle = band ? height * .78 : Math.min(height * .36, 305);
        const amp = span * (band ? .12 : compact ? .11 : .16);
        for (let i = 0; i < lines; i++) {
          const offset = i / (lines - 1) - .5;
          ctx.globalAlpha = (band ? .13 : .25) * (1 - Math.abs(offset) * .86);
          ctx.beginPath();
          for (let x = 0; x <= width + 6; x += 6) {
            const u = x / width;
            const wave = Math.sin(u * 7.5 + time + offset * 2.5) * .84
                       + Math.sin(u * 13 - time * .67 - offset * 1.4) * .28
                       + Math.cos(u * 4 + time * .49) * offset;
            ctx.lineTo(x, middle + amp * wave);
          }
          ctx.stroke();
        }
      }
    };
    const tick = now => {
      const playing = this.isPlaying;
      const elapsed = now - lastTime;
      if (elapsed >= 1000 / (playing ? 24 : 15)) {
        phase += Math.min(elapsed, 100) * (playing ? .00048 : .00016);
        lastTime = now;
        draw();
      }
      frame = requestAnimationFrame(tick);
    };
    const refresh = () => {
      cancelAnimationFrame(frame);
      if (document.hidden || this.prefersReducedMotion || this.appSettings.showWaves === false) {
        canvas.remove();
        return;
      }
      width = layer.clientWidth;
      height = layer.clientHeight;
      if (!width || !height) return;
      if (!canvas.isConnected) layer.appendChild(canvas);
      const scale = Math.min(devicePixelRatio, 1.5, 2000 / width);
      canvas.width = Math.round(width * scale);
      canvas.height = Math.round(height * scale);
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      const style = getComputedStyle(layer);
      ink = ctx.createLinearGradient(0, 0, width, 0);
      ink.addColorStop(0, style.getPropertyValue('--wave-edge'));
      ink.addColorStop(.28, style.color);
      ink.addColorStop(.76, style.color);
      ink.addColorStop(1, style.getPropertyValue('--wave-edge'));
      draw();
      if (this.isPlaying || !this.currentTrack) {
        lastTime = performance.now();
        frame = requestAnimationFrame(tick);
      }
    };
    new ResizeObserver(refresh).observe(layer);
    new MutationObserver(refresh).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    document.addEventListener('visibilitychange', refresh);
    reduced.addEventListener('change', refresh);
    this.refreshWaves = refresh;
  }

  initAppSettings() {
    const defaults = {
      volume: 75,
      playbackRate: 1,
      audioQuality: 'original',
      autoNext: true,
      showWaves: true,
      reduceMotion: false
    };
    let saved = {};
    try {
      saved = JSON.parse(localStorage.getItem('minhduc_settings') || '{}') || {};
    } catch (e) {
      saved = {};
    }
    this.appSettings = Object.assign({}, defaults, saved);
    if (!['128', '256', 'original'].includes(this.appSettings.audioQuality)) this.appSettings.audioQuality = 'original';
    for (const button of document.querySelectorAll('[data-setting-quality]')) {
      button.addEventListener('click', () => this.setAudioQuality(button.dataset.settingQuality));
    }
    this._sleepTimerInterval = null;
    this._sleepTimerEndsAt = null;

    // Apply persisted initial values
    const savedVolume = Number(this.appSettings.volume);
    this.volume = Number.isFinite(savedVolume) ? Math.max(0, Math.min(1, savedVolume / 100)) : 0.75;
    this.renderVolume(Math.round(this.volume * 100));
    this.applyReduceMotion(Boolean(this.appSettings.reduceMotion), true);

    const openBtn = document.getElementById('btn-header-settings');
    const modal = document.getElementById('modal-app-settings');
    const closeBtn = document.getElementById('btn-close-app-settings');
    const doneBtn = document.getElementById('btn-done-app-settings');
    const resetBtn = document.getElementById('btn-reset-app-settings');

    const openModal = () => {
      if (!modal) return;
      this.syncSettingsModalUI();
      modal.classList.remove('hidden');
      modal.querySelector('.preference-panel').scrollTop = 0;
      closeBtn.focus();
    };
    const closeModal = () => {
      if (modal) modal.classList.add('hidden');
      openBtn?.focus();
    };

    if (openBtn) openBtn.addEventListener('click', openModal);
    if (closeBtn) closeBtn.addEventListener('click', closeModal);
    if (doneBtn) doneBtn.addEventListener('click', closeModal);
    if (modal) {
      modal.addEventListener('click', (e) => {
        if (e.target === modal) closeModal();
      });
    }

    // 1. Theme buttons
    document.querySelectorAll('.settings-theme-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const theme = btn.getAttribute('data-setting-theme') || 'dark';
        this.applyTheme(theme);
        this.showToast(theme === 'light' ? 'Đã chuyển sang giao diện Sáng' : 'Đã chuyển sang giao diện Tối', 'info');
      });
    });

    // Both ranges use the same playback state and persisted volume.
    const previous = Number(this.appSettings.lastAudibleVolume);
    if (previous > 0 && previous <= 1) this.lastAudibleVolume = previous;
    if (this.volume > 0) this.lastAudibleVolume = this.volume;
    for (const slider of document.querySelectorAll('#player-volume-bar input, #settings-volume-slider')) {
      slider.addEventListener('input', () => this.setVolume(slider.valueAsNumber / 100));
    }
    document.getElementById('btn-volume-mute')?.addEventListener('click', () => {
      this.setVolume(this.volume > 0 ? 0 : this.lastAudibleVolume);
    });

    // 3. Playback speed buttons
    document.querySelectorAll('.settings-speed-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const rate = parseFloat(btn.getAttribute('data-setting-speed') || '1') || 1;
        this.applyPlaybackRate(rate, false);
      });
    });

    // 4. Sleep timer buttons
    document.querySelectorAll('.settings-sleep-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const mins = parseInt(btn.getAttribute('data-setting-sleep') || '0', 10) || 0;
        this.setSleepTimer(mins);
      });
    });

    // 5. Auto-Next toggle
    const autoNextBtn = document.getElementById('toggle-setting-autonext');
    if (autoNextBtn) {
      autoNextBtn.addEventListener('click', () => {
        this.appSettings.autoNext = !this.appSettings.autoNext;
        this.saveAppSettings();
        this.syncSettingsModalUI();
        this.showToast(this.appSettings.autoNext ? 'Đã bật Tự động chuyển bài' : 'Đã tắt Tự động chuyển bài', 'info');
      });
    }

    document.getElementById('toggle-setting-waves')?.addEventListener('click', () => {
      this.appSettings.showWaves = !this.appSettings.showWaves;
      this.saveAppSettings();
      this.syncSettingsModalUI();
    });

    // 6. Reduce Motion toggle
    const motionBtn = document.getElementById('toggle-setting-reducemotion');
    if (motionBtn) {
      motionBtn.addEventListener('click', () => {
        this.applyReduceMotion(!this.appSettings.reduceMotion, false);
      });
    }

    // 7. Reset defaults
    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        this.appSettings = Object.assign({}, defaults);
        this.saveAppSettings();
        this.setVolume(0.75);
        this.setAudioQuality('original');
        this.applyPlaybackRate(1, true);
        this.setSleepTimer(0, true);
        this.applyReduceMotion(false, true);
        this.applyTheme('dark');
        this.syncSettingsModalUI();
        this.showToast('Đã đặt lại cài đặt mặc định', 'success');
      });
    }

    this.syncSettingsModalUI();
  }

  saveAppSettings() {
    try {
      localStorage.setItem('minhduc_settings', JSON.stringify(this.appSettings || {}));
    } catch (e) {}
  }

  syncSettingsThemeButtons(theme) {
    document.querySelectorAll('.settings-theme-btn').forEach(btn => {
      const active = btn.getAttribute('data-setting-theme') === theme;
      btn.setAttribute('aria-pressed', String(active));
      btn.classList.toggle('is-active', active);
      btn.classList.toggle('bg-secondary', active);
      btn.classList.toggle('text-black', active);
      btn.classList.toggle('border-secondary', active);
      btn.classList.toggle('font-bold', active);
      btn.classList.toggle('bg-surface-container-high', !active);
      btn.classList.toggle('text-on-surface-variant', !active);
      btn.classList.toggle('border-white/15', !active);
    });
  }

  applyPlaybackRate(rate, silent = false) {
    const validRate = [0.75, 1, 1.25, 1.5].includes(rate) ? rate : 1;
    if (this.appSettings) {
      this.appSettings.playbackRate = validRate;
      this.saveAppSettings();
    }
    try {
      if (this.ytPlayer && this.ytReady && typeof this.ytPlayer.setPlaybackRate === 'function') {
        this.ytPlayer.setPlaybackRate(validRate);
      }
      if (this.audioEl) {
        this.audioEl.playbackRate = validRate;
      }
    } catch (e) {}
    this.syncSettingsModalUI();
    if (!silent) {
      this.showToast(`Tốc độ phát: ${validRate}×`, 'info');
    }
  }

  get prefersReducedMotion() {
    return this.appSettings?.reduceMotion || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  applyReduceMotion(enabled, silent = false) {
    if (this.appSettings) {
      this.appSettings.reduceMotion = Boolean(enabled);
      this.saveAppSettings();
    }
    document.documentElement.classList.toggle('reduce-motion', Boolean(enabled));
    this.syncSettingsModalUI();
    if (!silent) {
      this.showToast(enabled ? 'Đã bật giảm chuyển động' : 'Đang dùng cài đặt chuyển động của thiết bị', 'info');
    }
  }

  setSleepTimer(minutes, silent = false) {
    if (this._sleepTimerInterval) {
      clearInterval(this._sleepTimerInterval);
      this._sleepTimerInterval = null;
    }
    this._sleepTimerEndsAt = null;
    this._sleepTimerMinutes = minutes || 0;

    const statusEl = document.getElementById('settings-sleep-status');
    const dotEl = document.getElementById('settings-sleep-dot');

    if (!minutes || minutes <= 0) {
      if (statusEl) {
        statusEl.textContent = 'Đang tắt';
        statusEl.className = 'font-mono text-[11px] font-semibold text-outline';
      }
      if (dotEl) dotEl.classList.add('hidden');
      this.syncSettingsModalUI();
      if (!silent) this.showToast('Đã tắt hẹn giờ tắt nhạc', 'info');
      return;
    }

    this._sleepTimerEndsAt = Date.now() + minutes * 60 * 1000;
    if (dotEl) dotEl.classList.remove('hidden');

    const updateCountdown = () => {
      const remainingMs = this._sleepTimerEndsAt - Date.now();
      if (remainingMs <= 0) {
        this.setSleepTimer(0, true);
        this.pause();
        this.showToast('Hết giờ hẹn — Đã tự động tạm dừng phát nhạc', 'info');
        return;
      }
      const totalSecs = Math.ceil(remainingMs / 1000);
      const minsLeft = Math.floor(totalSecs / 60);
      const secsLeft = totalSecs % 60;
      if (statusEl) {
        statusEl.textContent = `Còn ${String(minsLeft).padStart(2, '0')}:${String(secsLeft).padStart(2, '0')}`;
        statusEl.className = 'font-mono text-[11px] font-bold text-secondary';
      }
    };

    updateCountdown();
    this._sleepTimerInterval = setInterval(updateCountdown, 1000);
    this.syncSettingsModalUI();
    if (!silent) this.showToast(`Đã hẹn giờ tắt nhạc sau ${minutes} phút`, 'success');
  }

  syncSettingsModalUI() {
    for (const button of document.querySelectorAll('[data-setting-quality]')) {
      const active = button.dataset.settingQuality === this.appSettings.audioQuality;
      button.setAttribute('aria-pressed', String(active));
      button.classList.toggle('is-active', active);
    }
    const isLight = document.documentElement.classList.contains('light');
    this.syncSettingsThemeButtons(isLight ? 'light' : 'dark');

    const pct = Math.round((this.volume ?? 0.75) * 100);
    const slider = document.getElementById('settings-volume-slider');
    const valLabel = document.getElementById('settings-volume-value');
    if (slider) slider.value = String(pct);
    if (valLabel) valLabel.textContent = `${pct}%`;

    const rate = (this.appSettings && this.appSettings.playbackRate) || 1;
    const speedLabel = document.getElementById('settings-speed-value');
    if (speedLabel) speedLabel.textContent = `${Number(rate).toFixed(rate % 1 === 0 ? 1 : 2)}×`;
    document.querySelectorAll('.settings-speed-btn').forEach(btn => {
      const active = parseFloat(btn.getAttribute('data-setting-speed')) === rate;
      btn.setAttribute('aria-pressed', String(active));
      btn.classList.toggle('is-active', active);
      btn.classList.toggle('bg-secondary', active);
      btn.classList.toggle('text-black', active);
      btn.classList.toggle('border-secondary', active);
      btn.classList.toggle('font-bold', active);
      btn.classList.toggle('bg-surface-container-high', !active);
      btn.classList.toggle('text-on-surface-variant', !active);
      btn.classList.toggle('border-white/15', !active);
    });

    const sleepMins = this._sleepTimerMinutes || 0;
    document.querySelectorAll('.settings-sleep-btn').forEach(btn => {
      const active = parseInt(btn.getAttribute('data-setting-sleep') || '0', 10) === sleepMins;
      btn.setAttribute('aria-pressed', String(active));
      btn.classList.toggle('is-active', active);
      btn.classList.toggle('bg-secondary', active);
      btn.classList.toggle('text-black', active);
      btn.classList.toggle('border-secondary', active);
      btn.classList.toggle('font-bold', active);
      btn.classList.toggle('bg-surface-container-high', !active);
      btn.classList.toggle('text-on-surface-variant', !active);
      btn.classList.toggle('border-white/15', !active);
    });

    const autoNextBtn = document.getElementById('toggle-setting-autonext');
    if (autoNextBtn) autoNextBtn.setAttribute('aria-checked', String(this.appSettings?.autoNext !== false));

    const motionBtn = document.getElementById('toggle-setting-reducemotion');
    if (motionBtn) motionBtn.setAttribute('aria-checked', String(Boolean(this.appSettings?.reduceMotion)));

    const showWaves = this.appSettings?.showWaves !== false;
    document.documentElement.classList.toggle('hide-waves', !showWaves);
    document.getElementById('toggle-setting-waves')?.setAttribute('aria-checked', String(showWaves));
  }

  // -------------------------------------------------------------
  // Vevioz Downloader Integration & Direct Audio Pipeline
  // (https://api.vevioz.com/) - 1-Click Browser Download Queue
  // -------------------------------------------------------------
  initVeviozBridge() {
    if (this._hasVeviozBridgeInit) return;
    this._hasVeviozBridgeInit = true;

    // Listen to official Vevioz Downloader postMessage API
    window.addEventListener('message', (event) => {
      if (event.origin !== 'https://api.vevioz.com') return;

      const frame = document.getElementById('vevioz-api-frame');
      if (!frame) return;

      // Handle dynamic resize from Vevioz embed
      if (event.data?.type === 'vevioz-api-resize' && Number.isFinite(event.data.height)) {
        frame.style.height = `${Math.min(600, Math.max(320, event.data.height))}px`;
        const spinner = document.getElementById('vevioz-loading-spinner');
        if (spinner) spinner.style.display = 'none';
      }

      // Handle capabilities handshake
      if (event.data?.type === 'vevioz-api-capabilities-request') {
        event.source.postMessage({
          type: 'vevioz-api-capabilities',
          sandbox: frame.hasAttribute('sandbox') ? Array.from(frame.sandbox) : null
        }, event.origin);
      }

      // Handle download event - file enters browser download queue directly without opening any new tab!
      if (event.data?.type === 'vevioz-api-download' && typeof event.data.url === 'string') {
        try {
          const download = new URL(event.data.url, 'https://api.vevioz.com');
          if (download.origin === 'https://api.vevioz.com' && download.pathname.startsWith('/api/v1/files/')) {
            const cleanName = this._veviozCurrentFilename || 'MinhDucEar_Track.mp3';
            
            // 1. Direct anchor download into browser queue
            const a = document.createElement('a');
            a.style.display = 'none';
            a.href = download.href;
            a.setAttribute('download', cleanName);
            document.body.appendChild(a);
            a.click();
            setTimeout(() => {
              if (a.parentNode) document.body.removeChild(a);
            }, 5000);

            // 2. Hidden iframe backup to ensure triggering in all browser policies
            const dlFrame = document.createElement('iframe');
            dlFrame.style.display = 'none';
            dlFrame.src = download.href;
            document.body.appendChild(dlFrame);
            setTimeout(() => {
              if (dlFrame.parentNode) document.body.removeChild(dlFrame);
            }, 60000);

            this.showToast(`✅ Đã đưa "${cleanName}" vào hàng đợi tải của trình duyệt!`, 'success');
            setTimeout(() => this.closeVeviozModal(), 1800);
          }
        } catch (e) {
          console.warn('Vevioz download event parse error:', e);
        }
      }
    });

    // Close buttons binding
    const btnClose = document.getElementById('btn-close-vevioz-modal');
    if (btnClose) btnClose.addEventListener('click', () => this.closeVeviozModal());

    const btnCancel = document.getElementById('btn-cancel-vevioz');
    if (btnCancel) btnCancel.addEventListener('click', () => this.closeVeviozModal());

    const modal = document.getElementById('modal-vevioz-download');
    if (modal) {
      modal.addEventListener('click', (e) => {
        if (e.target === modal) this.closeVeviozModal();
      });
    }
  }

  openVeviozModal(track) {
    if (!track) return;
    this.initVeviozBridge();

    this._currentVeviozTrack = track;
    const title = track.title || 'Bài hát';
    const artist = track.artist || 'MinhDucEar';
    const trackId = track.db_id || track.id || '';
    const ytId = track.youtube_id || (typeof trackId === 'string' && trackId.startsWith('yt_') ? trackId.substring(3) : '');
    const cleanFilename = `${artist} - ${title}.mp3`.replace(/[\\\/:\*\?"<>\|]/g, '');
    this._veviozCurrentFilename = cleanFilename;

    const modal = document.getElementById('modal-vevioz-download');
    const thumbEl = document.getElementById('vevioz-track-thumb');
    const titleEl = document.getElementById('vevioz-track-title');
    const artistEl = document.getElementById('vevioz-track-artist');
    const frame = document.getElementById('vevioz-api-frame');
    const spinner = document.getElementById('vevioz-loading-spinner');

    if (thumbEl) {
      thumbEl.src = track.cover_url || track.cover || (ytId ? `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg` : 'assets/images/default-cover.jpg');
    }
    if (titleEl) titleEl.textContent = title;
    if (artistEl) artistEl.textContent = artist;

    if (spinner) spinner.style.display = 'flex';

    if (frame && ytId) {
      frame.onload = () => {
        if (spinner) spinner.style.display = 'none';
      };
      // Vevioz Official API single MP3 embed with dark theme
      frame.src = `https://api.vevioz.com/${encodeURIComponent(ytId)}?mode=single&format=mp3&theme=dark`;
    }

    if (modal) {
      modal.classList.remove('hidden');
    }
  }

  closeVeviozModal() {
    const modal = document.getElementById('modal-vevioz-download');
    if (modal) modal.classList.add('hidden');
    const frame = document.getElementById('vevioz-api-frame');
    if (frame) frame.src = 'about:blank';
  }

  // Direct song download handler (MP3 HQ / Database audio)
  async downloadTrack(track = null, btnElement = null) {
    const targetTrack = track || this.currentTrack;
    if (!targetTrack) {
      this.showToast('Vui lòng chọn hoặc phát một bài hát để tải về!', 'info');
      return;
    }

    const title = targetTrack.title || 'Bài hát';
    const artist = targetTrack.artist || 'MinhDucEar';
    const trackId = targetTrack.db_id || targetTrack.id || '';
    const ytId = targetTrack.youtube_id || (typeof trackId === 'string' && trackId.startsWith('yt_') ? trackId.substring(3) : '');
    const cleanFilename = `${artist} - ${title}.mp3`.replace(/[\\\/:\*\?"<>\|]/g, '');

    // 0. If direct audio file URL is available (e.g. database upload), download immediately
    if (targetTrack.audio_url && typeof targetTrack.audio_url === 'string' && targetTrack.audio_url.match(/\.(mp3|m4a|wav|ogg)($|\?)/i)) {
      const a = document.createElement('a');
      a.style.display = 'none';
      a.href = targetTrack.audio_url;
      a.setAttribute('download', cleanFilename);
      document.body.appendChild(a);
      a.click();
      setTimeout(() => { if (a.parentNode) document.body.removeChild(a); }, 3000);
      this.showToast(`✅ Đã đưa "${cleanFilename}" vào hàng đợi tải trình duyệt!`, 'success');
      return;
    }

    this._downloadingMap = this._downloadingMap || new Set();
    const downloadKey = ytId || trackId || title;
    if (this._downloadingMap.has(downloadKey)) {
      this.showToast(`Đang trong tiến trình chuẩn bị file "${title}". Xin chờ trong giây lát...`, 'info');
      return;
    }
    this._downloadingMap.add(downloadKey);

    let originalHtml = '';
    if (btnElement) {
      originalHtml = btnElement.innerHTML;
      btnElement.disabled = true;
      btnElement.innerHTML = `
        <svg class="w-4 h-4 animate-spin text-[#54d8e8] inline-block pointer-events-none" fill="none" viewBox="0 0 24 24">
          <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
          <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
        </svg>
      `;
    }

    const isLocalhost = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';

    try {
      if (isLocalhost) {
        this.showToast(`📥 Đang nén file MP3 bài hát "${title}"...`, 'info');
        // Localhost: Use native XAMPP yt-dlp + ffmpeg backend
        const apiBase = 'api/endpoints/';
        const params = new URLSearchParams({
          action: 'prepare',
          title: title,
          artist: artist
        });
        if (ytId) params.append('youtube_id', ytId);
        if (trackId && typeof trackId === 'number') params.append('id', trackId);

        const res = await fetch(`${apiBase}download.php?${params.toString()}`, { credentials: 'include' });
        const data = await res.json();

        if (data && data.success && data.download_url) {
          let finalUrl = data.download_url;
          if (!finalUrl.startsWith('http') && !finalUrl.startsWith('/')) {
            finalUrl = apiBase + finalUrl.replace(/^api\/endpoints\//, '');
          }
          // Direct anchor download to browser queue
          const a = document.createElement('a');
          a.style.display = 'none';
          a.href = finalUrl;
          a.setAttribute('download', data.filename || cleanFilename);
          document.body.appendChild(a);
          a.click();
          setTimeout(() => { if (a.parentNode) document.body.removeChild(a); }, 3000);
          this.showToast(`✅ Đã đưa "${cleanFilename}" vào hàng đợi tải của trình duyệt!`, 'success');
          return;
        }
      }

      // On Vercel or cloud deployment:
      if (ytId) {
        // Open Vevioz Downloader modal directly on the page
        this.openVeviozModal(targetTrack);
        this.showToast(`📥 Đang nạp Vevioz HQ MP3 Downloader cho "${title}"...`, 'info');
      } else {
        throw new Error('Bài hát không có mã YouTube ID để tải.');
      }
    } catch (err) {
      console.warn('Download error, opening Vevioz modal:', err);
      if (ytId) {
        this.openVeviozModal(targetTrack);
      } else {
        this.showToast(`Không thể tải bài hát lúc này: ${err.message}`, 'error');
      }
    } finally {
      this._downloadingMap.delete(downloadKey);
      if (btnElement) {
        btnElement.disabled = false;
        btnElement.innerHTML = originalHtml;
      }
    }
  }

  bindControls() {
    // Master play button
    const btnPlay = document.getElementById('btn-master-play');
    if (btnPlay) btnPlay.addEventListener('click', () => this.togglePlay());

    // Next / Prev buttons
    const btnNext = document.getElementById('btn-next');
    if (btnNext) btnNext.addEventListener('click', () => this.next());

    const btnPrev = document.getElementById('btn-prev');
    if (btnPrev) btnPrev.addEventListener('click', () => this.prev());

    // Bottom bar & mobile favorite buttons

    // Direct audio download buttons
    const downloadButtons = [
      document.getElementById('btn-footer-download'),
      document.getElementById('right-player-download-btn'),
      document.getElementById('mobile-drawer-download-btn'),
      document.getElementById('mobile-mini-download-btn')
    ];
    downloadButtons.forEach(btn => {
      if (btn && !btn._hasDownloadBound) {
        btn._hasDownloadBound = true;
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          this.downloadTrack(this.currentTrack, btn);
        });
      }
    });

    const favButtons = [
      document.getElementById('btn-favorite'),
      document.getElementById('mobile-mini-fav-btn'),
      document.getElementById('mobile-drawer-fav-btn')
    ];
    favButtons.forEach(btn => {
      if (btn && !btn._hasFavBound) {
        btn._hasFavBound = true;
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          this.toggleCurrentTrackFavorite();
        });
      }
    });

    const albumArt = document.getElementById('footer-vinyl-img');
    albumArt?.addEventListener('error', () => { albumArt.hidden = true; });

    // Use the drawer at all widths where the right player is hidden.
    const footerTrackInfo = document.getElementById('footer-track-info-container');
    if (footerTrackInfo) {
      footerTrackInfo.addEventListener('click', () => {
        if (window.innerWidth < 1280 && window.bootstrap) {
          const offcanvasEl = document.getElementById('mobile-player-offcanvas');
          if (offcanvasEl) {
            bootstrap.Offcanvas.getOrCreateInstance(offcanvasEl).show();
            return;
          }
        }
        this.toggleRightMediaPlayer();
      });
    }

    // Right media player controls
    const btnCloseRightPlayer = document.getElementById('btn-close-right-player');
    if (btnCloseRightPlayer) {
      btnCloseRightPlayer.addEventListener('click', (e) => {
        e.stopPropagation();
        this.toggleRightMediaPlayer(false);
      });
    }

    const rightCoverPlayBtn = document.getElementById('right-player-cover-play-btn');
    if (rightCoverPlayBtn) {
      rightCoverPlayBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.togglePlay();
      });
    }

    const rightFavBtn = document.getElementById('right-player-fav-btn');
    if (rightFavBtn) {
      rightFavBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.toggleCurrentTrackFavorite();
      });
    }

    const rightProgressbar = document.getElementById('right-player-progressbar');
    if (rightProgressbar) {
      rightProgressbar.addEventListener('click', (e) => {
        const rect = rightProgressbar.getBoundingClientRect();
        const frac = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
        this.seek(frac);
      });
    }

    for (const seekbar of document.querySelectorAll('#player-seekbar input, #mobile-drawer-seekbar input')) {
      seekbar.addEventListener('input', () => {
        this.isSeeking = true;
        this.currentTime = seekbar.valueAsNumber;
        this.updateTimelineUI();
      });
      seekbar.addEventListener('change', () => {
        this.isSeeking = false;
        if (this.currentTrack && Number(seekbar.max) > 0) this.seek(seekbar.valueAsNumber / (this.duration || this.currentTrack.duration || Number(seekbar.max)));
      });
      for (const event of ['pointercancel', 'pointerup', 'blur']) {
        seekbar.addEventListener(event, () => { this.isSeeking = false; });
      }
    }

    const shuffleButtons = document.querySelectorAll('#btn-shuffle, #mobile-drawer-shuffle-btn');
    shuffleButtons.forEach(button => {
      button.addEventListener('click', () => {
        this.isShuffle = !this.isShuffle;
        shuffleButtons.forEach(control => control.setAttribute('aria-pressed', String(this.isShuffle)));
        this.showToast(this.isShuffle ? 'Bật phát ngẫu nhiên' : 'Tắt phát ngẫu nhiên');
      });
    });

    const btnRepeat = document.getElementById('btn-repeat');
    if (btnRepeat) {
      btnRepeat.addEventListener('click', () => {
        const modes = { off: 'all', all: 'one', one: 'off' };
        const labels = { off: 'Tắt lặp lại', all: 'Lặp lại danh sách', one: 'Lặp lại bài hát hiện tại' };
        this.repeatMode = modes[this.repeatMode];
        btnRepeat.dataset.mode = this.repeatMode;
        btnRepeat.title = labels[this.repeatMode];
        btnRepeat.setAttribute('aria-label', btnRepeat.title);
        btnRepeat.setAttribute('aria-pressed', String(this.repeatMode !== 'off'));
        this.showToast(btnRepeat.title);
      });
    }

    // Add to playlist button in footer
    const btnFooterAddPl = document.getElementById('btn-footer-add-to-playlist');
    if (btnFooterAddPl) {
      btnFooterAddPl.addEventListener('click', () => {
        const cur = this.currentTrack;
        if (cur) {
          this.openAddToPlaylistModal(cur);
        } else {
          this.showToast('Không có bài hát nào đang phát!');
        }
      });
    }

    // Floating Synced Lyrics toggle button
    document.querySelectorAll('[aria-controls="floating-lyrics-panel"]').forEach(button => {
      button.addEventListener('click', e => {
        this.toggleFloatingLyrics(!this.isFloatingLyricsOpen, e.detail === 0);
      });
    });

    document.getElementById('btn-close-floating-lyrics').addEventListener('click', () => this.toggleFloatingLyrics(false));
    document.getElementById('btn-retry-lyrics').addEventListener('click', () => {
      document.getElementById('btn-close-floating-lyrics').focus({ preventScroll: true });
      this.loadTrackLyrics(this.currentTrack, true);
    });
    const expand = document.getElementById('btn-expand-lyrics');
    expand.addEventListener('click', () => this.setLyricsExpanded(expand.getAttribute('aria-expanded') !== 'true'));
    document.querySelectorAll('#floating-lyrics-panel, .player-dock').forEach(surface => {
      surface.addEventListener('keydown', e => {
        if (e.key !== 'Escape' || !this.isFloatingLyricsOpen) return;
        e.stopPropagation();
        this.toggleFloatingLyrics(false);
      });
    });
    document.querySelectorAll('.lyrics-list').forEach(list => {
      list.addEventListener('click', e => {
        const line = e.target.closest('button[data-time]');
        if (line) this.seekToSeconds(Number(line.dataset.time));
      });
    });

    // Fullscreen toggle (Like pressing F11)
    const btnFullscreen = document.getElementById('btn-fullscreen-toggle');
    if (btnFullscreen) {
      const toggleFullscreen = () => {
        if (!document.fullscreenElement &&
            !document.webkitFullscreenElement &&
            !document.mozFullScreenElement &&
            !document.msFullscreenElement) {
          const docEl = document.documentElement;
          if (docEl.requestFullscreen) {
            docEl.requestFullscreen().catch(err => console.log('Fullscreen error:', err));
          } else if (docEl.webkitRequestFullscreen) {
            docEl.webkitRequestFullscreen();
          } else if (docEl.mozRequestFullScreen) {
            docEl.mozRequestFullScreen();
          } else if (docEl.msRequestFullscreen) {
            docEl.msRequestFullscreen();
          }
        } else {
          if (document.exitFullscreen) {
            document.exitFullscreen().catch(err => console.log('Exit fullscreen error:', err));
          } else if (document.webkitExitFullscreen) {
            document.webkitExitFullscreen();
          } else if (document.mozCancelFullScreen) {
            document.mozCancelFullScreen();
          } else if (document.msExitFullscreen) {
            document.msExitFullscreen();
          }
        }
      };

      btnFullscreen.addEventListener('click', toggleFullscreen);

      const updateFullscreenUI = () => {
        const isFs = !!(document.fullscreenElement || document.webkitFullscreenElement || document.mozFullScreenElement || document.msFullscreenElement);
        const iconExpand = document.getElementById('fullscreen-icon-expand');
        const iconCompress = document.getElementById('fullscreen-icon-compress');
        btnFullscreen.title = isFs ? 'Thoát toàn màn hình (Esc)' : 'Toàn màn hình (F)';
        btnFullscreen.setAttribute('aria-label', isFs ? 'Thoát toàn màn hình' : 'Toàn màn hình');
        if (iconExpand && iconCompress) {
          if (isFs) {
            iconExpand.classList.add('hidden');
            iconCompress.classList.remove('hidden');
          } else {
            iconExpand.classList.remove('hidden');
            iconCompress.classList.add('hidden');
          }
        }
      };

      document.addEventListener('fullscreenchange', updateFullscreenUI);
      document.addEventListener('webkitfullscreenchange', updateFullscreenUI);
      document.addEventListener('mozfullscreenchange', updateFullscreenUI);
      document.addEventListener('MSFullscreenChange', updateFullscreenUI);

      // Keyboard shortcut 'f' or 'F' to toggle fullscreen (when not typing in an input)
      document.addEventListener('keydown', (e) => {
        const activeTag = document.activeElement ? document.activeElement.tagName.toLowerCase() : '';
        if (activeTag === 'input' || activeTag === 'textarea' || (document.activeElement && document.activeElement.isContentEditable)) {
          return;
        }
        if (!e.ctrlKey && !e.metaKey && !e.altKey && (e.key === 'f' || e.key === 'F')) {
          e.preventDefault();
          toggleFullscreen();
        }
      });
    }

    // Theme Toggle persistence
    const themeBtn = document.getElementById('btn-theme-toggle');
    if (themeBtn) {
      themeBtn.addEventListener('click', () => {
        setTimeout(() => this.updateUI(), 50);
      });
    }
  }

  // Header suggestions and the full search view share one query.
  bindSearch() {
    const globalInput = document.getElementById('global-search-input');
    const dropdown = document.getElementById('search-quick-dropdown');
    const viewInput = document.getElementById('view-search-input');
    const mobileSearch = document.getElementById('btn-mobile-search-toggle');
    let quickDebounce, quickRequest;

    const closeSuggestions = () => {
      clearTimeout(quickDebounce);
      quickRequest?.abort();
      dropdown.classList.add('hidden');
    };
    const openResults = () => {
      closeSuggestions();
      this.openSearch(globalInput.value);
      viewInput.focus();
    };
    const showNote = text => {
      const note = document.createElement('p');
      note.className = 'search-note';
      note.setAttribute('role', 'status');
      note.textContent = text;
      dropdown.replaceChildren(note);
      dropdown.classList.remove('hidden');
    };
    globalInput.addEventListener('input', () => {
      closeSuggestions();
      const q = globalInput.value.trim();
      if (!q) return;
      quickDebounce = setTimeout(async () => {
        const request = quickRequest = new AbortController();
        showNote('Đang tìm trên YouTube Music…');
        try {
          const res = await fetch(`api/endpoints/tracks.php?action=search&q=${encodeURIComponent(q)}&limit=6`, { signal: request.signal });
          const data = await res.json();
          if (request.signal.aborted) return;
          if (!res.ok || !data.success) throw new Error('Search failed');
          dropdown.replaceChildren();
          if (!data.tracks?.length) showNote('Không tìm thấy bài hát phù hợp');
          dropdown.scrollTop = 0;
          for (const track of data.tracks || []) {
            const row = document.createElement('button');
            row.type = 'button';
            row.className = 'search-option';
            row.innerHTML = `
              <img alt="">
              <span><strong></strong><small></small></span>
              <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M6 3v18l15-9z"/></svg>`;
            const img = row.querySelector('img');
            const fallback = 'assets/images/record.svg';
            img.onerror = () => { img.onerror = null; img.src = fallback; };
            img.src = track.cover_url || track.cover || (track.youtube_id ? `https://i.ytimg.com/vi/${track.youtube_id}/hqdefault.jpg` : fallback);
            const title = track.title || 'Bài hát';
            const artist = track.artist || 'YouTube Music';
            row.querySelector('strong').textContent = title;
            row.querySelector('small').textContent = artist;
            row.setAttribute('aria-label', `Phát ${title}, ${artist}`);
            row.addEventListener('click', () => {
              closeSuggestions();
              this.playTrackDirect(track);
            });
            dropdown.appendChild(row);
          }
          const seeAll = document.createElement('button');
          seeAll.type = 'button';
          seeAll.className = 'search-all';
          seeAll.textContent = 'Xem tất cả kết quả';
          seeAll.addEventListener('click', openResults);
          dropdown.appendChild(seeAll);
        } catch (err) {
          if (!request.signal.aborted) showNote('Không tải được gợi ý tìm kiếm');
        }
      }, 300);
    });

    document.getElementById('global-search-btn').addEventListener('click', openResults);
    globalInput.addEventListener('keydown', event => {
      if (event.key === 'Enter' && !event.isComposing) openResults();
    });
    const headerSearch = globalInput.closest('.app-search');
    headerSearch.addEventListener('keydown', event => {
      if (dropdown.classList.contains('hidden') || event.isComposing) return;
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        const options = [globalInput, ...dropdown.querySelectorAll('button')];
        const index = options.indexOf(event.target);
        if (index < 0 || options.length === 1) return;
        event.preventDefault();
        const step = event.key === 'ArrowDown' ? 1 : -1;
        options[(index + step + options.length) % options.length].focus();
      } else if (event.key === 'Escape') {
        event.preventDefault();
        closeSuggestions();
        globalInput.focus();
      }
    });
    document.addEventListener('click', event => {
      if (!headerSearch.contains(event.target)) closeSuggestions();
    });
    headerSearch.addEventListener('focusout', event => {
      if (event.relatedTarget && !headerSearch.contains(event.relatedTarget)) closeSuggestions();
    });
    document.addEventListener('keydown', event => {
      if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== 'k') return;
      event.preventDefault();
      if (!viewInput.offsetWidth && !globalInput.offsetWidth) mobileSearch.click();
      const input = viewInput.offsetWidth ? viewInput : globalInput;
      input.focus();
      input.select();
    });

    const submit = (category = this.currentSearchCategory) => {
      this.performSearch(viewInput.value.trim(), category);
    };
    viewInput.addEventListener('input', () => {
      this.searchAlbumRequest?.abort();
      clearTimeout(this.viewSearchDebounce);
      this.viewSearchDebounce = setTimeout(submit, 350);
    });
    viewInput.form.addEventListener('submit', event => {
      event.preventDefault();
      submit();
    });
    document.getElementById('btn-search-back-home').addEventListener('click', () => this.switchView('home'));
    mobileSearch.addEventListener('click', () => {
      this.switchView('search');
      viewInput.focus();
    });
    const filters = document.getElementById('search-category-pills');
    this.bindFilterScroll(filters);
    filters.addEventListener('click', event => {
      const pill = event.target.closest('[data-category]');
      if (pill) submit(pill.dataset.category);
    });

    // Add to playlist modal events
    this.bindAddToPlaylistModal();
    const drawer = document.getElementById('mobile-player-offcanvas');
    drawer?.addEventListener('show.bs.offcanvas', () => {
      document.getElementById('floating-lyrics-panel').hidden = true;
      this.loadTrackLyrics(this.currentTrack, true);
      this.updateMobilePlayerUI();
    });
    drawer?.addEventListener('shown.bs.offcanvas', () => this.syncLyrics(this.currentTime, true));
    drawer?.addEventListener('hidden.bs.offcanvas', () => {
      document.getElementById('floating-lyrics-panel').hidden = !this.isFloatingLyricsOpen;
      this.syncLyrics(this.currentTime, true);
    });

    // E. Mobile Navigation & Dock Events
    document.querySelectorAll('.mobile-dock-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const view = btn.getAttribute('data-view');
        if (view) this.switchView(view);
      });
    });

    document.querySelectorAll('.mobile-nav-item').forEach(item => {
      item.addEventListener('click', () => {
        const view = item.getAttribute('data-view');
        if (view) {
          this.switchView(view);
          const offcanvasEl = document.getElementById('mobile-nav-offcanvas');
          if (offcanvasEl && window.bootstrap) {
            bootstrap.Offcanvas.getInstance(offcanvasEl)?.hide();
          }
        }
      });
    });

    const mobileUserBtn = document.getElementById('mobile-sidebar-user-profile-btn');
    if (mobileUserBtn) {
      mobileUserBtn.addEventListener('click', () => {
        this.switchView('account');
        const offcanvasEl = document.getElementById('mobile-nav-offcanvas');
        if (offcanvasEl && window.bootstrap) {
          bootstrap.Offcanvas.getInstance(offcanvasEl)?.hide();
        }
      });
    }

    // F. Mobile Bottom Bar Quick Controls
    const mobileMiniPlay = document.getElementById('mobile-mini-play-btn');
    if (mobileMiniPlay) mobileMiniPlay.addEventListener('click', () => this.togglePlay());

    const mobileMiniNext = document.getElementById('mobile-mini-next-btn');
    if (mobileMiniNext) mobileMiniNext.addEventListener('click', () => this.next());


    // Mobile player drawer
    document.getElementById('mobile-drawer-cover').addEventListener('error', e => {
      e.target.classList.add('hidden');
      document.getElementById('mobile-drawer-placeholder').classList.remove('hidden');
    });
    const mobPlayBtn = document.getElementById('mobile-drawer-play-btn');
    if (mobPlayBtn) mobPlayBtn.addEventListener('click', () => this.togglePlay());

    const mobPrevBtn = document.getElementById('mobile-drawer-prev-btn');
    if (mobPrevBtn) mobPrevBtn.addEventListener('click', () => this.prev());

    const mobNextBtn = document.getElementById('mobile-drawer-next-btn');
    if (mobNextBtn) mobNextBtn.addEventListener('click', () => this.next());


  }

  openSearch(query, category = 'all') {
    const term = query.trim();
    document.getElementById('view-search-input').value = term;
    this.currentSearchCategory = category;
    this.switchView('search');
    // switchView already loads the selected category for an empty query.
    if (term) return this.performSearch(term, category);
  }

  async searchAlbums(query) {
    const shelf = document.getElementById('search-albums');
    const grid = document.getElementById('search-album-grid');
    this.searchAlbumRequest?.abort();
    shelf.hidden = true;
    grid.replaceChildren();
    if (!query) return;

    const request = this.searchAlbumRequest = new AbortController();
    const params = new URLSearchParams({ action: 'more_albums', q: query, limit: 4, offset: 0 });
    const timer = setTimeout(() => request.abort(), 12000);
    try {
      const res = await fetch(`api/endpoints/tracks.php?${params}`, { signal: request.signal });
      const data = await res.json();
      if (request.signal.aborted || !res.ok || !data.success || !data.albums?.length) return;
      grid.replaceChildren(...data.albums.slice(0, 4).map(album => this.createAlbumCard(album)));
      shelf.hidden = false;
    } catch (error) {
      // Album lookup is optional. Song results remain usable if it fails.
      if (!request.signal.aborted) console.warn('Album search failed', error);
    } finally {
      clearTimeout(timer);
    }
  }

  loadMoreSearchResults() {
    if (this.isSearchLoading || this.noMoreSearchResults || this.viewSearchDebounce) return;
    return this.performSearch(this.searchQuery, this.currentSearchCategory, true);
  }

  async performSearch(query = '', category = 'all', append = false) {
    const grid = document.getElementById('search-results-grid');
    const count = document.getElementById('search-count-badge');
    const spinner = document.getElementById('search-sentinel-spinner');
    const more = document.getElementById('btn-search-load-more');
    const size = 8;
    const offset = append ? this.searchOffset : 0;
    const params = new URLSearchParams({ action: 'search', q: query, category, limit: size, offset });
    const showStatus = (text, action, onClick) => {
      const note = document.createElement('div');
      note.className = 'feed-message';
      note.setAttribute('role', 'status');
      note.textContent = text;
      if (action) {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = action;
        button.addEventListener('click', onClick);
        note.appendChild(button);
      }
      grid.replaceChildren(note);
    };

    // A late response or pagination timeout must not change a newer search.
    clearTimeout(this.viewSearchDebounce);
    this.viewSearchDebounce = null;
    this.searchRequest?.abort();
    const request = this.searchRequest = new AbortController();
    this.isSearchLoading = true;
    this.noMoreSearchResults = false;
    more.classList.add('hidden');
    spinner.classList.toggle('hidden', !append);
    if (append) {
      params.set('exclude', [...this.searchSeenIds].slice(-40).join(','));
    } else {
      this.searchQuery = query;
      this.currentSearchCategory = category;
      this.searchResults = [];
      this.searchSeenIds = new Set();
      document.getElementById('view-search').scrollTop = 0;
      document.getElementById('global-search-input').value = query;
      const heading = document.getElementById('search-query-text');
      for (const pill of document.querySelectorAll('#search-category-pills [data-category]')) {
        const active = pill.dataset.category === category;
        pill.setAttribute('aria-pressed', String(active));
        if (active) {
          heading.textContent = query ? 'Bài hát' : (category === 'all' ? 'Gợi ý từ YouTube Music' : pill.textContent);
          pill.scrollIntoView({ block: 'nearest', inline: 'nearest' });
        }
      }
      count.textContent = '';
      showStatus('Đang tìm trên YouTube Music…');
    }

    const timeout = setTimeout(() => request.abort(), append ? 8000 : 20000);
    try {
      const pending = fetch(`api/endpoints/tracks.php?${params}`, { signal: request.signal });
      if (!append) this.searchAlbums(category === 'all' ? query : '');
      const res = await pending;
      const data = await res.json();
      if (request !== this.searchRequest) return;
      if (!res.ok || !data.success || !Array.isArray(data.tracks)) throw new Error('Search failed');

      const tracks = data.tracks.filter(track => {
        const id = track.youtube_id || track.id;
        if (id && this.searchSeenIds.has(id)) return false;
        if (id) this.searchSeenIds.add(id);
        return true;
      });
      this.searchOffset = offset + data.tracks.length;
      this.searchResults.push(...tracks);
      this.noMoreSearchResults = !tracks.length || data.has_more === false;
      count.textContent = `${this.searchResults.length} bài hát`;
      if (!this.searchResults.length) {
        showStatus('Không tìm thấy bài hát phù hợp', 'Xem nhạc thịnh hành', () => {
          document.getElementById('view-search-input').value = '';
          this.performSearch('', 'vpop');
        });
      } else {
        if (!append) grid.replaceChildren();
        for (const track of tracks) {
          const card = this.createYtMusicCard(track, true);
          const album = track.album?.trim();
          if (album && album !== 'YouTube Music' && album.toLowerCase() !== track.title?.toLowerCase()) {
            const credits = card.querySelector('.track-artist');
            credits.textContent += ` · ${album}`;
            credits.title = credits.textContent;
          }
          const duration = card.querySelector('.track-duration');
          if (duration) card.querySelector('.track-play').after(duration);
          grid.appendChild(card);
        }
      }
      more.textContent = 'Xem thêm bài hát';
    } catch (err) {
      if (request !== this.searchRequest) return;
      if (append) {
        more.textContent = 'Tải lại các bài tiếp theo';
      } else {
        this.noMoreSearchResults = true;
        showStatus('Không tải được kết quả tìm kiếm', 'Thử lại', () => this.performSearch(query, category));
      }
    } finally {
      clearTimeout(timeout);
      if (request === this.searchRequest) {
        this.isSearchLoading = false;
        spinner.classList.add('hidden');
        more.classList.toggle('hidden', this.noMoreSearchResults);
      }
    }
  }

  // Modal: Add to Playlist logic
  bindAddToPlaylistModal() {
    const modal = document.getElementById('modal-add-to-playlist');
    const closeBtn = document.getElementById('btn-close-add-to-pl');
    const cancelBtn = document.getElementById('btn-cancel-add-to-pl');
    const quickCreateBtn = document.getElementById('btn-quick-create-pl-from-modal');

    const closeModal = () => {
      if (modal) modal.classList.add('hidden');
      this.pendingAddToPlaylistTrack = null;
    };

    if (closeBtn) closeBtn.addEventListener('click', closeModal);
    if (cancelBtn) cancelBtn.addEventListener('click', closeModal);

    if (quickCreateBtn) {
      quickCreateBtn.addEventListener('click', () => {
        this.pendingTrackForNewPlaylist = this.pendingAddToPlaylistTrack;
        if (modal) modal.classList.add('hidden');
        const btnAdd = document.getElementById('btn-playlist-add');
        if (btnAdd) {
          btnAdd.click();
        } else {
          const modalCreate = document.getElementById('modal-playlist-create');
          if (modalCreate) {
            document.getElementById('input-create-pl-name').value = '';
            document.getElementById('input-create-pl-desc').value = '';
            document.getElementById('input-create-pl-cover').value = '';
            this.clearModalAlert('alert-playlist-create');
            modalCreate.classList.remove('hidden');
            setTimeout(() => document.getElementById('input-create-pl-name')?.focus(), 50);
          }
        }
      });
    }
  }

  // The compact bar, side panel and mobile drawer share a single lyric timeline.
  toggleFloatingLyrics(open = !this.isFloatingLyricsOpen, focusPanel = false) {
    const panel = document.getElementById('floating-lyrics-panel');
    const buttons = document.querySelectorAll('[aria-controls="floating-lyrics-panel"]');
    this.isFloatingLyricsOpen = open;
    if (!open && panel.contains(document.activeElement)) {
      [...buttons].find(button => button.offsetWidth)?.focus({ preventScroll: true });
    }
    panel.hidden = !open;
    buttons.forEach(button => {
      button.setAttribute('aria-pressed', String(open));
      button.querySelector('.lyrics-dot')?.classList.toggle('hidden', !open);
    });
    if (open) this.loadTrackLyrics(this.currentTrack, true);
    this.setLyricsExpanded(false);
    if (open && focusPanel) {
      panel.querySelector('button:enabled:not([hidden])')?.focus({ preventScroll: true });
    }
  }

  setLyricsExpanded(expand) {
    // Remember the requested mode even if the text is still loading.
    this.showFullLyrics = expand;
    const toggle = document.getElementById('btn-expand-lyrics');
    const list = document.getElementById('floating-lyrics-list');
    const expanded = expand && !toggle.disabled;
    list.hidden = !expanded;
    toggle.setAttribute('aria-expanded', String(expanded));
    toggle.title = toggle.disabled ? '' : expanded ? 'Thu gọn lời bài hát' : 'Xem toàn bộ lời bài hát';
    this.syncLyrics(this.currentTime, true);
  }

  refreshVisibleLyrics() {
    const drawer = document.getElementById('mobile-player-offcanvas');
    if (this.isFloatingLyricsOpen || this.isRightMediaPlayerOpen || drawer?.matches('.show, .showing')) {
      this.loadTrackLyrics(this.currentTrack);
    } else if (this.currentLyricsTrackKey && this.lyricsTrack !== this.currentTrack) {
      this.loadTrackLyrics(null);
    }
  }

  async loadTrackLyrics(track, retry = false) {
    this.lyricsTrack = track;
    const duration = Math.round(Number(track?.duration) || 0);
    const key = track && JSON.stringify([this.trackKey(track), track.title, track.artist, duration]);
    if (key === this.currentLyricsTrackKey && !(retry && this.lyricsFailed)) return;
    this.lyricsRequest?.abort();
    this.currentLyricsTrackKey = key;
    this.lyricsFailed = false;
    if (!track) {
      this.renderLyrics([], 'Chọn một bài hát để xem lời');
      return;
    }

    this.renderLyrics([], 'Đang tải lời bài hát…');
    const request = new AbortController();
    this.lyricsRequest = request;
    const params = new URLSearchParams({
      id: track.db_id || (track.audio_url === track.id ? 0 : track.id) || 0,
      youtube_id: track.youtube_id || '',
      title: track.title || '',
      artist: track.artist || '',
      duration
    });

    try {
      const response = await fetch(`api/endpoints/lyrics.php?${params}`, { signal: request.signal });
      if (!response.ok) throw new Error('Lyrics unavailable');
      const data = await response.json();
      if (request.signal.aborted) return;

      const matches = (!data?.youtube_id || data.youtube_id === track.youtube_id) &&
        (!data?.title || data.title === track.title?.trim()) &&
        (!data?.artist || data.artist === track.artist?.trim()) &&
        (!duration || !data?.duration || Math.abs(data.duration - duration) <= 3);
      const raw = matches && data?.success && typeof data.lyrics === 'string' ? data.lyrics.trim() : '';
      const lines = this.parseLrcString(raw);
      // Older database records also store the title alone at 00:00 on a miss.
      const titleOnly = lines.length === 1 && lines[0].time === 0 &&
        [track.title, data.title].some(title => title?.trim() === lines[0].text);
      const filler = lines.some(({ text }) => text.includes('Âm thanh mở đầu') || text.includes('MinhDucEar - Trải nghiệm'));
      if (!raw || data.source === 'single_title' || titleOnly || filler) {
        this.renderLyrics([], 'Bài hát này chưa có lời');
      } else if (lines.length) {
        this.renderLyrics(lines);
      } else {
        const paragraphs = raw.split('\n').map(s => s.trim()).filter(Boolean);
        this.renderLyrics(paragraphs.map(text => ({ text })), 'Xem lời bài hát');
      }
    } catch (error) {
      if (request.signal.aborted) return;
      this.lyricsFailed = true;
      this.renderLyrics([], 'Không tải được lời bài hát');
    }
  }

  renderLyrics(lines, message = 'Nhạc dạo') {
    this.currentLyrics = lines;
    this.activeLyricIndex = -1;
    const toggle = document.getElementById('btn-expand-lyrics');
    toggle.disabled = !lines.length;
    const synced = Number.isFinite(lines[0]?.time);
    document.getElementById('floating-lyrics-single-line').textContent = synced ? message : lines[0]?.text || message;
    toggle.querySelector('.lyrics-label').textContent = this.currentTrack?.title || 'Lời bài hát';
    document.getElementById('btn-retry-lyrics').hidden = !this.lyricsFailed;
    const content = document.createDocumentFragment();
    for (const { time, text } of lines) {
      const line = document.createElement(synced ? 'button' : 'p');
      if (synced) {
        line.type = 'button';
        line.dataset.time = time;
        line.dataset.stamp = time ? gmdate_min_sec(time) : '00:00';
        line.title = 'Tua đến ' + line.dataset.stamp;
      }
      line.className = 'right-lyric-line';
      line.dir = 'auto';
      line.textContent = text;
      content.append(line);
    }
    for (const list of document.querySelectorAll('.lyrics-list')) {
      if (lines.length) list.replaceChildren(content.cloneNode(true));
      else list.textContent = message;
      list.scrollTop = 0;
    }
    this.setLyricsExpanded(this.showFullLyrics);
  }

  syncLyrics(seconds, recenter = false) {
    if (!Number.isFinite(this.currentLyrics[0]?.time)) return;
    // Keep the existing 350 ms lead so the text appears just before the vocal.
    const now = (Number(seconds) || 0) + 0.35;
    const index = this.currentLyrics.findLastIndex(line => line.time <= now);
    if (!recenter && index === this.activeLyricIndex) return;
    this.activeLyricIndex = index;
    const caption = document.getElementById('floating-lyrics-single-line');
    const instant = recenter || this.prefersReducedMotion;
    const text = this.currentLyrics[index]?.text || 'Nhạc dạo';
    if (caption.textContent !== text) {
      // A new line can enter immediately, without queuing delayed text updates on seek.
      if (!instant && this.isFloatingLyricsOpen && caption.offsetWidth) {
        const line = document.createElement('span');
        line.textContent = text;
        caption.replaceChildren(line);
      } else {
        caption.textContent = text;
      }
      caption.scrollTop = 0;
    }
    for (const list of document.querySelectorAll('.lyrics-list')) {
      list.querySelector('[aria-current]')?.removeAttribute('aria-current');
      const active = list.children[index];
      active?.setAttribute('aria-current', 'true');
      if (!list.clientHeight) continue;
      const top = active ? active.offsetTop - (list.clientHeight - active.offsetHeight) / 2 : 0;
      list.scrollTo({ top, behavior: instant ? 'auto' : 'smooth' });
    }
  }


  parseLrcString(lrcString) {
    if (!lrcString) return [];
    const lines = [];

    // Check for global [offset:+/-xxx] in milliseconds
    let fileOffset = 0;
    const offsetMatch = lrcString.match(/\[offset:\s*([+-]?\d+)\]/i);
    if (offsetMatch) {
      fileOffset = parseInt(offsetMatch[1], 10) / 1000;
    }

    const rawLines = lrcString.split('\n');
    const timeTagRegex = /\[(\d{1,2}):(\d{1,2}(?:\.\d{1,3})?)\]/g;

    for (const rawLine of rawLines) {
      const trimmed = rawLine.trim();
      if (!trimmed) continue;

      const matches = [...trimmed.matchAll(timeTagRegex)];
      if (matches.length > 0) {
        const text = trimmed.replace(timeTagRegex, '').trim();
        if (text) {
          for (const m of matches) {
            const min = parseInt(m[1], 10);
            const sec = parseFloat(m[2]);
            const time = Math.max(0, min * 60 + sec + fileOffset);
            lines.push({ time, text });
          }
        }
      }
    }

    return lines.sort((a, b) => a.time - b.time);
  }

  // =========================================================================
  // RIGHT SIDEBAR MEDIA PLAYER CONTROLLER (Cover Art, Song Info, Synced Lyrics)
  // =========================================================================
  toggleRightMediaPlayer(forceOpen = null) {
    if (forceOpen !== null) {
      this.isRightMediaPlayerOpen = forceOpen;
    } else {
      this.isRightMediaPlayerOpen = !this.isRightMediaPlayerOpen;
    }

    const normalContent = document.getElementById('sidebar-normal-content');
    const mediaPlayer = document.getElementById('sidebar-media-player');

    // If opening, ensure user is on 'home' view where the right sidebar lives
    if (this.isRightMediaPlayerOpen) {
      const homeView = document.getElementById('view-home');
      if (homeView && homeView.classList.contains('hidden')) {
        this.switchView('home');
      }
    }

    if (normalContent && mediaPlayer) {
      if (this.isRightMediaPlayerOpen) {
        normalContent.classList.add('hidden');
        mediaPlayer.classList.remove('hidden');
        mediaPlayer.classList.add('flex');
        this.updateRightMediaPlayer();
        this.loadTrackLyrics(this.currentTrack, true);
        this.syncLyrics(this.currentTime, true);
      } else {
        mediaPlayer.classList.add('hidden');
        mediaPlayer.classList.remove('flex');
        normalContent.classList.remove('hidden');
      }
    }
  }

  updateRightMediaPlayer() {
    const mediaPlayer = document.getElementById('sidebar-media-player');
    if (!mediaPlayer || mediaPlayer.classList.contains('hidden')) return;

    const track = this.currentTrack;
    const coverImg = document.getElementById('right-player-cover');
    const placeholderEl = document.getElementById('right-player-placeholder');
    const gradientEl = document.getElementById('right-player-cover-gradient');
    const miniVinyl = document.getElementById('right-player-mini-vinyl');
    const titleEl = document.getElementById('right-player-title');
    const artistEl = document.getElementById('right-player-artist');
    const badgeEl = document.getElementById('right-player-badge');
    const favBtn = document.getElementById('right-player-fav-btn');
    const playIcon = document.getElementById('right-player-cover-play-icon');

    if (!track) {
      if (coverImg) {
        coverImg.src = '';
        coverImg.classList.add('hidden');
      }
      if (placeholderEl) placeholderEl.classList.remove('hidden');
      if (gradientEl) gradientEl.classList.add('hidden');
      if (miniVinyl) miniVinyl.classList.add('hidden');
      if (titleEl) {
        titleEl.textContent = 'Chưa chọn bài hát';
        titleEl.title = 'Chưa phát bài hát';
      }
      if (artistEl) artistEl.textContent = 'MinhDucEar';
      if (badgeEl) badgeEl.textContent = '';
      if (favBtn) {
        favBtn.classList.remove('text-red-500');
        favBtn.classList.add('text-tertiary');
      }
      if (playIcon) {
        playIcon.innerHTML = `<polygon points="6,4 20,12 6,20" fill="currentColor"></polygon>`;
      }
      return;
    }

    if (placeholderEl) placeholderEl.classList.add('hidden');
    if (miniVinyl) miniVinyl.classList.remove('hidden');
    if (gradientEl) gradientEl.classList.remove('hidden');
    if (coverImg) coverImg.classList.remove('hidden');

    const coverUrl = track.cover || track.cover_url || (track.youtube_id ? `https://i.ytimg.com/vi/${track.youtube_id}/hqdefault.jpg` : 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=400');
    const badgeText = this.currentSource === 'youtube' ? 'YouTube' : (track.codec || 'Audio');

    if (coverImg && coverUrl && coverImg.src !== coverUrl) {
      coverImg.src = coverUrl;
    }
    if (titleEl) {
      titleEl.textContent = track.title || 'Đang phát bài hát';
      titleEl.title = track.title || '';
    }
    if (artistEl) {
      artistEl.textContent = track.artist || 'MinhDuc Audio';
    }
    if (badgeEl) {
      badgeEl.textContent = badgeText;
    }

    if (favBtn) {
      const isFav = this.isTrackFavorite(track);
      favBtn.classList.toggle('text-red-500', isFav);
      favBtn.classList.toggle('text-tertiary', !isFav);
    }

    if (playIcon) {
      if (this.isPlaying) {
        playIcon.innerHTML = `<rect x="6" y="4" width="4" height="16" fill="currentColor"></rect><rect x="14" y="4" width="4" height="16" fill="currentColor"></rect>`;
      } else {
        playIcon.innerHTML = `<polygon points="6,4 20,12 6,20" fill="currentColor"></polygon>`;
      }
    }

  }

  updateMobilePlayerUI() {
    const track = this.currentTrack;
    const cover = document.getElementById('mobile-drawer-cover');
    const placeholder = document.getElementById('mobile-drawer-placeholder');
    const src = track?.cover || track?.cover_url || (track?.youtube_id ? `https://i.ytimg.com/vi/${track.youtube_id}/hqdefault.jpg` : '');
    if (src !== (cover.getAttribute('src') || '')) {
      cover.classList.toggle('hidden', !src);
      placeholder.classList.toggle('hidden', !!src);
      if (src) cover.src = src;
      else cover.removeAttribute('src');
    }
    document.getElementById('mobile-drawer-title').textContent = track?.title || 'Chưa chọn bài hát';
    document.getElementById('mobile-drawer-artist').textContent = track?.artist || 'MinhDucEar';
    document.getElementById('mobile-drawer-badge').textContent = !track ? '' : this.currentSource === 'youtube' ? 'YouTube' : (track.codec || 'Audio');
    const playing = track && this.isPlaying;
    const play = document.getElementById('mobile-drawer-play-btn');
    play.title = playing ? 'Tạm dừng' : 'Phát';
    play.setAttribute('aria-label', play.title);
    document.getElementById('mobile-drawer-play-icon').innerHTML = playing
      ? '<path d="M3 2h3v12H3zm7 0h3v12h-3z"/>'
      : '<polygon points="4,2 14,8 4,14"/>';
  }

  openAddToPlaylistModal(track) {

    const modal = document.getElementById('modal-add-to-playlist');
    const thumb = document.getElementById('add-to-pl-thumb');
    const title = document.getElementById('add-to-pl-title');
    const artist = document.getElementById('add-to-pl-artist');
    const list = document.getElementById('add-to-pl-list');

    if (!modal || !list) return;

    this.pendingAddToPlaylistTrack = track;
    if (thumb) thumb.src = track.cover_url || ('https://i.ytimg.com/vi/' + track.youtube_id + '/hqdefault.jpg');
    if (title) title.textContent = track.title || 'YouTube Track';
    if (artist) artist.textContent = track.artist || 'YouTube Music';

    list.innerHTML = '';

    if (!this.currentPlaylists || this.currentPlaylists.length === 0) {
      list.innerHTML = `
        <div class="p-4 text-center text-xs font-silkscreen text-gray-400 flex flex-col items-center gap-2.5">
          <span>BẠN CHƯA CÓ PLAYLIST NÀO.</span>
          <button type="button" class="btn-create-pl-from-empty px-3 py-1.5 rounded-lg bg-secondary text-[#131316] font-bold text-[11px] hover:bg-secondary/90 transition-colors cursor-pointer shadow-md flex items-center gap-1">
            <span>+ TẠO PLAYLIST MỚI</span>
          </button>
        </div>
      `;
      const btnCreateEmpty = list.querySelector('.btn-create-pl-from-empty');
      if (btnCreateEmpty) {
        btnCreateEmpty.addEventListener('click', () => {
          this.pendingTrackForNewPlaylist = this.pendingAddToPlaylistTrack;
          modal.classList.add('hidden');
          const btnAdd = document.getElementById('btn-playlist-add');
          if (btnAdd) {
            btnAdd.click();
          } else {
            const modalCreate = document.getElementById('modal-playlist-create');
            if (modalCreate) {
              document.getElementById('input-create-pl-name').value = '';
              document.getElementById('input-create-pl-desc').value = '';
              document.getElementById('input-create-pl-cover').value = '';
              this.clearModalAlert('alert-playlist-create');
              modalCreate.classList.remove('hidden');
              setTimeout(() => document.getElementById('input-create-pl-name')?.focus(), 50);
            }
          }
        });
      }
    } else {
      this.currentPlaylists.forEach(pl => {
        const item = document.createElement('div');
        item.className = 'flex items-center justify-between p-2 rounded-lg bg-surface-container-high hover:bg-surface-container-highest cursor-pointer border border-outline-variant/30 text-xs transition-colors group';
        item.innerHTML = `
          <span class="font-bold text-on-surface group-hover:text-secondary transition-colors truncate">${this.escapeHtml(pl.name)}</span>
          <span class="font-silkscreen text-[8px] text-gray-400 shrink-0">${pl.total_tracks || 0} bài</span>
        `;
        item.addEventListener('click', async () => {
          try {
            const res = await fetch('api/endpoints/tracks.php?action=add_to_playlist', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                playlist_id: pl.id,
                track_id: track.db_id || track.id,
                youtube_id: track.youtube_id,
                title: track.title,
                artist: track.artist,
                cover_url: track.cover_url,
                duration: track.duration
              })
            });
            const result = await res.json();
            if (result.success) {
              modal.classList.add('hidden');
              this.loadSidebarPlaylists();
              this.showInpageAlert(`Đã thêm vào playlist "${pl.name}" thành công!`, 'success');
            } else {
              alert(result.message || 'Lỗi thêm bài hát!');
            }
          } catch (err) {
            alert('Lỗi kết nối máy chủ!');
          }
        });
        list.appendChild(item);
      });
    }

    modal.classList.remove('hidden');
  }


  // =========================================================================
  // SIDEBAR NAVIGATION & VIEWS CONTROLLER (Trang chủ, Khám phá, Tìm kiếm, Yêu thích, Vừa phát, Album)
  // =========================================================================

  // Helper: Format relative time for recently played history
  getRelativeTime(timestamp) {
    if (!timestamp) return 'Gần đây';
    const diff = Math.floor((Date.now() - timestamp) / 1000);
    if (diff < 60) return 'Vừa xong';
    if (diff < 3600) return `${Math.floor(diff / 60)} phút trước`;
    if (diff < 86400) return `${Math.floor(diff / 3600)} giờ trước`;
    return new Date(timestamp).toLocaleDateString('vi-VN');
  }

  getCloudUid() {
    if (!this.currentUser) {
      try {
        const saved = localStorage.getItem('minhduc_current_user');
        if (saved) this.currentUser = JSON.parse(saved);
      } catch(e) {}
    }
    if (!this.currentUser) return null;
    // Canonical cloud user ID: Always lowercase clean email first
    if (this.currentUser.email) {
      return this.currentUser.email.toLowerCase().trim().replace(/[^a-z0-9]/g, '_');
    }
    if (this.currentUser.google_id) {
      return 'goog_' + String(this.currentUser.google_id).toLowerCase().trim().replace(/[^a-z0-9]/g, '_');
    }
    if (this.currentUser.uid) {
      return String(this.currentUser.uid).trim().replace(/[\/\.]/g, '_');
    }
    if (this.currentUser.id) {
      return 'user_' + String(this.currentUser.id);
    }
    return null;
  }

  getHistoryStorageKey() {
    const cloudUid = this.getCloudUid();
    if (cloudUid) {
      const emailKey = `minhduc_history_user_${cloudUid}`;
      if (this.currentUser?.id) {
        const oldKey = `minhduc_history_user_${this.currentUser.id}`;
        if (oldKey !== emailKey && localStorage.getItem(oldKey) && !localStorage.getItem(emailKey)) {
          try {
            localStorage.setItem(emailKey, localStorage.getItem(oldKey));
            localStorage.removeItem(oldKey);
          } catch(e){}
        }
      }
      // Migrate guest history into logged in user's history
      const guestKey = 'minhduc_history_guest';
      const guestData = localStorage.getItem(guestKey);
      if (guestData) {
        try {
          const guestTracks = JSON.parse(guestData) || [];
          if (Array.isArray(guestTracks) && guestTracks.length > 0) {
            let currentHistory = JSON.parse(localStorage.getItem(emailKey) || '[]');
            guestTracks.forEach(gt => {
              const exists = currentHistory.some(ch => (gt.youtube_id && ch.youtube_id === gt.youtube_id) || (gt.title && ch.title === gt.title));
              if (!exists) currentHistory.push(gt);
            });
            currentHistory.sort((a, b) => Number(b.playedAt || b.played_at || 0) - Number(a.playedAt || a.played_at || 0));
            if (currentHistory.length > 60) currentHistory = currentHistory.slice(0, 60);
            localStorage.setItem(emailKey, JSON.stringify(currentHistory));
            localStorage.removeItem(guestKey);
          }
        } catch(e){}
      }
      return emailKey;
    }
    return 'minhduc_history_guest';
  }

  getFavoritesStorageKey() {
    const cloudUid = this.getCloudUid();
    if (cloudUid) {
      const emailKey = `minhduc_favs_user_${cloudUid}`;
      if (this.currentUser?.id) {
        const oldKey = `minhduc_favs_user_${this.currentUser.id}`;
        if (oldKey !== emailKey && localStorage.getItem(oldKey) && !localStorage.getItem(emailKey)) {
          try {
            localStorage.setItem(emailKey, localStorage.getItem(oldKey));
            localStorage.removeItem(oldKey);
          } catch(e){}
        }
      }
      // Migrate guest favorites
      const guestKey = 'minhduc_favs_guest';
      const guestData = localStorage.getItem(guestKey);
      if (guestData) {
        try {
          const guestFavs = JSON.parse(guestData) || [];
          if (Array.isArray(guestFavs) && guestFavs.length > 0) {
            let currentFavs = JSON.parse(localStorage.getItem(emailKey) || '[]');
            guestFavs.forEach(gf => {
              const exists = currentFavs.some(cf => (gf.youtube_id && cf.youtube_id === gf.youtube_id) || (gf.title && cf.title === gf.title));
              if (!exists) currentFavs.push(gf);
            });
            localStorage.setItem(emailKey, JSON.stringify(currentFavs));
            localStorage.removeItem(guestKey);
          }
        } catch(e){}
      }
      return emailKey;
    }
    return 'minhduc_favs_guest';
  }

  getFavoriteAlbumsStorageKey() {
    const cloudUid = this.getCloudUid();
    if (cloudUid) {
      const emailKey = `minhduc_fav_albums_user_${cloudUid}`;
      if (this.currentUser?.id) {
        const oldKey = `minhduc_fav_albums_user_${this.currentUser.id}`;
        if (oldKey !== emailKey && localStorage.getItem(oldKey) && !localStorage.getItem(emailKey)) {
          try {
            localStorage.setItem(emailKey, localStorage.getItem(oldKey));
            localStorage.removeItem(oldKey);
          } catch(e){}
        }
      }
      return emailKey;
    }
    return 'minhduc_fav_albums_guest';
  }

  getFavoriteAlbums() {
    try {
      const key = this.getFavoriteAlbumsStorageKey();
      let albums = JSON.parse(localStorage.getItem(key) || 'null');
      if (albums === null) {
        albums = [];
        localStorage.setItem(key, JSON.stringify(albums));
      }
      return Array.isArray(albums) ? albums : [];
    } catch (e) {
      return [];
    }
  }

  isAlbumFavorited(album) {
    return !!album && this.getFavoriteAlbums().some(item => this.albumKey(item) === this.albumKey(album));
  }

  // Record track to recently played history
  recordHistory(track) {
    if (!track || (!track.title && !track.youtube_id)) return;
    try {
      const key = this.getHistoryStorageKey();
      let history = JSON.parse(localStorage.getItem(key) || '[]');
      const recording = this.trackKey(track);
      history = history.filter(item => item && this.trackKey(item) !== recording);
      // Add to front
      history.unshift({
        source_type: track.source_type,
        audio_url: track.audio_url,
        id: track.id || ('yt_' + (track.youtube_id || Math.random().toString(36).substr(2, 9))),
        db_id: track.db_id,
        title: track.title,
        artist: track.artist || 'Nghệ sĩ',
        album: track.album || 'YouTube Music',
        duration: track.duration || 0,
        format: track.format || (track.youtube_id ? 'YouTube' : 'Audio'),
        cover_url: track.cover_url || track.cover || ('https://i.ytimg.com/vi/' + track.youtube_id + '/hqdefault.jpg'),
        youtube_id: track.youtube_id,
        played_at: Date.now(),
        playedAt: Date.now()
      });
      // Keep up to 60 tracks
      if (history.length > 60) history = history.slice(0, 60);
      localStorage.setItem(key, JSON.stringify(history));

      // Refresh sidebar recent history
      this.renderSidebarRecentTracks();

      // If user is logged in, record to MySQL database & Firebase Cloud for this specific user
      const cloudUid = this.getCloudUid();
      const uidParam = cloudUid || (this.currentUser ? (this.currentUser.id || this.currentUser.email || this.currentUser.uid || this.currentUser.google_id) : null);
      if (uidParam) {
        // Prevent duplicate history_record requests on rapid clicks (within 2.5 seconds)
        const now = Date.now();
        const trIdKey = track.youtube_id || track.db_id || track.id || track.title;
        if (this._lastRecordedTrKey === trIdKey && (now - (this._lastRecordedTime || 0)) < 2500) {
          return;
        }
        this._lastRecordedTrKey = trIdKey;
        this._lastRecordedTime = now;
        const ytId = track.youtube_id || (typeof track.id === 'string' && track.id.startsWith('yt_') && track.id.length > 3 ? track.id.substring(3) : '');
        const trId = track.db_id || track.id || '';
        const title = (track.title || '').trim();
        const artist = (track.artist || 'Nghệ sĩ').trim();
        const cover = track.cover_url || track.cover || (ytId ? `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg` : '');
        const duration = track.duration || 0;

        if (!ytId && (!title || title === 'Bài hát')) return;

        const queryParams = new URLSearchParams({
          action: 'history_record',
          source_type: track.source_type || '',
          user_id: String(uidParam),
          track_id: String(trId || ''),
          youtube_id: String(ytId || ''),
          title: String(title || ''),
          artist: String(artist || ''),
          cover_url: String(cover || ''),
          duration: String(duration || 0)
        }).toString();

        fetch(`api/endpoints/tracks.php?${queryParams}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({
            user_id: uidParam,
            track_id: trId,
            youtube_id: ytId,
            source_type: track.source_type,
            audio_url: track.audio_url,
            title: title,
            artist: artist,
            cover_url: cover,
            duration: duration
          })
        }).then(res => res.json()).then(res => {
          if (res && res.success && res.track_id && res.track_id !== 'yt_') {
            track.db_id = res.track_id;
          }
        }).catch(() => {});

        // Cloud Firestore Sync (cross-device)
        if (window.__firebaseService && cloudUid) {
          try {
            window.__firebaseService.recordHistory(cloudUid, {
              id: track.db_id || track.id || ('yt_' + track.youtube_id),
              youtube_id: track.youtube_id || '',
              source_type: track.source_type || (track.audio_url ? 'stream' : track.youtube_id ? 'youtube' : 'database'),
              audio_url: track.audio_url || '',
              title: track.title || '',
              artist: track.artist || 'Nghệ sĩ',
              cover_url: track.cover_url || track.cover || '',
              duration: track.duration || 0,
              format: track.format || (track.youtube_id ? 'YouTube' : 'Audio')
            });
          } catch(e) {}
        }
      }
    } catch (e) {
      console.warn('Could not save history to localStorage', e);
    }
  }

  // Bind all 6 sidebar navigation buttons + brand logo
  bindSidebarNavigation() {
    const brandLogo = document.getElementById('header-brand-logo');
    if (brandLogo) {
      const goHome = (e) => {
        if (e) e.preventDefault();
        this.switchView('home');
        const mainEl = document.querySelector('main');
        if (mainEl) mainEl.scrollTo({ top: 0, behavior: this.prefersReducedMotion ? 'auto' : 'smooth' });
      };
      brandLogo.addEventListener('click', goHome);
    }

    const navHome = document.getElementById('nav-btn-home');
    const navExplore = document.getElementById('sidebar-nav-explore');
    const navSearch = document.getElementById('sidebar-nav-search');
    const navFavorites = document.getElementById('sidebar-nav-favorites');
    const navHistory = document.getElementById('sidebar-nav-history');
    const navAlbums = document.getElementById('sidebar-nav-albums');

    if (navHome) {
      navHome.addEventListener('click', (e) => {
        e.preventDefault();
        this.switchView('home');
      });
    }

    if (navExplore) {
      navExplore.addEventListener('click', (e) => {
        e.preventDefault();
        this.switchView('explore');
      });
    }

    // Home "ĐỀ XUẤT CHO BẠN" Header -> "xem thêm" button opens Explore
    const btnSeeMoreExplore = document.getElementById('btn-home-see-more-explore');
    if (btnSeeMoreExplore) {
      btnSeeMoreExplore.addEventListener('click', (e) => {
        e.preventDefault();
        this.switchView('explore');
      });
    }

    if (navSearch) {
      navSearch.addEventListener('click', (e) => {
        e.preventDefault();
        this.switchView('search');
        const viewInput = document.getElementById('view-search-input');
        if (viewInput) viewInput.focus();
      });
    }

    if (navFavorites) {
      navFavorites.addEventListener('click', (e) => {
        e.preventDefault();
        this.switchView('favorites');
      });
    }

    if (navHistory) {
      navHistory.addEventListener('click', (e) => {
        e.preventDefault();
        this.switchView('history');
      });
    }

    if (navAlbums) {
      navAlbums.addEventListener('click', (e) => {
        e.preventDefault();
        this.switchView('albums');
      });
    }

    // Bind In-page buttons for Explore View
    const exploreRefresh = document.getElementById('btn-explore-refresh');
    if (exploreRefresh) {
      exploreRefresh.addEventListener('click', () => this.loadExploreView(true));
    }

    // Bind trending cards in Explore View
    document.querySelectorAll('.explore-trend-card').forEach(card => {
      card.addEventListener('click', () => {
        const query = card.getAttribute('data-explore-query') || '';
        if (query) {
          document.getElementById('view-search-input').value = query;
          this.switchView('search');
          this.performSearch(query, 'all');
        }
      });
    });

    // Bind artist buttons in Explore View
    document.querySelectorAll('.explore-artist-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const artist = btn.getAttribute('data-artist') || '';
        if (artist) {
          document.getElementById('view-search-input').value = artist;
          this.switchView('search');
          this.performSearch(artist, 'all');
        }
      });
    });

    // Bind Favorites actions & Toggle Switch (Bài hát vs Album)
    const btnFavTabSongs = document.getElementById('btn-fav-tab-songs');
    if (btnFavTabSongs) {
      btnFavTabSongs.addEventListener('click', () => this.switchFavoriteTab('songs'));
    }
    const btnFavTabAlbums = document.getElementById('btn-fav-tab-albums');
    if (btnFavTabAlbums) {
      btnFavTabAlbums.addEventListener('click', () => this.switchFavoriteTab('albums'));
    }

    const btnFavPlayAll = document.getElementById('btn-fav-play-all');
    if (btnFavPlayAll) {
      btnFavPlayAll.addEventListener('click', () => this.playAllFavorites());
    }
    const btnFavRefresh = document.getElementById('btn-fav-refresh');
    if (btnFavRefresh) {
      btnFavRefresh.addEventListener('click', () => {
        if (this.activeFavTab === 'albums') {
          this.loadFavoriteAlbums();
        } else {
          this.loadFavoritesView(true);
        }
      });
    }

    // Bind History actions
    const btnHistPlayAll = document.getElementById('btn-history-play-all');
    if (btnHistPlayAll) {
      btnHistPlayAll.addEventListener('click', () => this.playAllHistory());
    }
    const btnHistClear = document.getElementById('btn-history-clear');
    if (btnHistClear) {
      btnHistClear.addEventListener('click', () => this.clearHistory());
    }

    document.getElementById('btn-saved-albums').addEventListener('click', () => {
      this.switchView('favorites');
      this.switchFavoriteTab('albums');
    });
    document.getElementById('btn-more-albums').addEventListener('click', () => this.loadMoreAlbums());

    // Manual Load More Button for Search View
    const btnSearchLoadMore = document.getElementById('btn-search-load-more');
    if (btnSearchLoadMore) {
      btnSearchLoadMore.addEventListener('click', (e) => {
        e.preventDefault();
        this.loadMoreSearchResults();
      });
    }

    // Dual-trigger Infinite Scroll on Search View: Scroll Event + IntersectionObserver
    const viewSearchEl = document.getElementById('view-search');
    if (viewSearchEl) {
      viewSearchEl.addEventListener('scroll', () => {
        if (this.isSearchLoading || this.noMoreSearchResults) return;
        if (viewSearchEl.scrollTop + viewSearchEl.clientHeight >= viewSearchEl.scrollHeight - 350) {
          this.loadMoreSearchResults();
        }
      });

      const searchSentinel = document.getElementById('search-scroll-sentinel');
      if (searchSentinel && 'IntersectionObserver' in window) {
        const searchObserver = new IntersectionObserver((entries) => {
          entries.forEach(entry => {
            if (entry.isIntersecting && !this.isSearchLoading && !this.noMoreSearchResults && !viewSearchEl.classList.contains('hidden')) {
              this.loadMoreSearchResults();
            }
          });
        }, { root: viewSearchEl, rootMargin: '250px', threshold: 0.1 });
        searchObserver.observe(searchSentinel);
      }
    }

    // Dual-trigger Infinite Scroll on Explore View: Scroll Event + IntersectionObserver
    const viewExploreEl = document.getElementById('view-explore');
    if (viewExploreEl) {
      viewExploreEl.addEventListener('scroll', () => {
        if (this.isExploreLoading || this.noMoreExploreResults) return;
        if (viewExploreEl.scrollTop + viewExploreEl.clientHeight >= viewExploreEl.scrollHeight - 350) {
          this.loadMoreExploreResults();
        }
      });

      const exploreSentinel = document.getElementById('explore-scroll-sentinel');
      if (exploreSentinel && 'IntersectionObserver' in window) {
        const exploreObserver = new IntersectionObserver((entries) => {
          entries.forEach(entry => {
            if (entry.isIntersecting && !this.isExploreLoading && !this.noMoreExploreResults && !viewExploreEl.classList.contains('hidden')) {
              this.loadMoreExploreResults();
            }
          });
        }, { root: viewExploreEl, rootMargin: '250px', threshold: 0.1 });
        exploreObserver.observe(exploreSentinel);
      }
    }

    // Infinite Scroll on Favorites View
    const viewFavoritesEl = document.getElementById('view-favorites');
    if (viewFavoritesEl) {
      viewFavoritesEl.addEventListener('scroll', () => {
        if (this.isFavLoading || this.noMoreFavs) return;
        if (viewFavoritesEl.scrollTop + viewFavoritesEl.clientHeight >= viewFavoritesEl.scrollHeight - 350) {
          this.loadMoreFavorites();
        }
      });
    }

    // Infinite Scroll on History View
    const viewHistoryEl = document.getElementById('view-history');
    if (viewHistoryEl) {
      viewHistoryEl.addEventListener('scroll', () => {
        if (this.isHistoryLoading || this.noMoreHistory) return;
        if (viewHistoryEl.scrollTop + viewHistoryEl.clientHeight >= viewHistoryEl.scrollHeight - 350) {
          this.loadMoreHistory();
        }
      });
    }

    // Infinite Scroll on Albums View
    const viewAlbumsEl = document.getElementById('view-albums');
    if (viewAlbumsEl) {
      viewAlbumsEl.addEventListener('scroll', () => {
        if (this.isAlbumLoading || this.noMoreAlbums) return;
        if (viewAlbumsEl.scrollTop + viewAlbumsEl.clientHeight >= viewAlbumsEl.scrollHeight - 350) {
          this.loadMoreAlbums();
        }
      });
    }

  }

  // Central SPA View Switcher
  switchView(viewName) {
    const views = {
      home: document.getElementById('view-home'),
      explore: document.getElementById('view-explore'),
      search: document.getElementById('view-search'),
      favorites: document.getElementById('view-favorites'),
      history: document.getElementById('view-history'),
      albums: document.getElementById('view-albums'),
      album_detail: document.getElementById('view-album-detail'),
      account: document.getElementById('view-account')
    };

    // 1. Hide all views
    Object.values(views).forEach(v => {
      if (v) v.classList.add('hidden');
    });

    if (viewName !== 'album_detail') {
      this.previousView = this.currentView || 'home';
      this.isShowingPlaylistDetail = false;
      if (typeof this.highlightActiveSidebarPlaylist === 'function') {
        this.highlightActiveSidebarPlaylist(null);
      }
    }
    this.currentView = viewName;

    // Update mobile dock buttons active state
    document.querySelectorAll('.mobile-dock-btn').forEach(btn => {
      const v = btn.getAttribute('data-view');
      if (v === viewName) {
        btn.classList.add('text-secondary', 'font-bold', 'active');
        btn.classList.remove('text-gray-400');
      } else if (v) {
        btn.classList.remove('text-secondary', 'font-bold', 'active');
        btn.classList.add('text-gray-400');
      }
    });


    const active = viewName === 'album_detail' ? (this.isShowingPlaylistDetail ? null : 'albums') : viewName;
    document.querySelectorAll('.library [data-view]').forEach(item => {
      if (item.dataset.view === active) item.setAttribute('aria-current', 'page');
      else item.removeAttribute('aria-current');
    });

    // 4. Show selected view and load its data
    if (views[viewName]) {
      views[viewName].classList.remove('hidden');
    }

    if (viewName === 'home') {
      // Home view active
    } else if (viewName === 'explore') {
      this.loadExploreView();
    } else if (viewName === 'search') {
      const searchInput = document.getElementById('view-search-input');
      if (searchInput && !searchInput.value) {
        this.performSearch('', this.currentSearchCategory || 'all');
      }
    } else if (viewName === 'favorites') {
      this.loadFavoritesView();
    } else if (viewName === 'history') {
      this.loadHistoryView();
    } else if (viewName === 'albums') {
      this.loadAlbumsView();
    } else if (viewName === 'account') {
      this.clearInpageAlert();
      this.renderInpageAccountView();
    }
  }

  // -------------------------------------------------------------
  // VIEW LOGIC: KHÁM PHÁ (EXPLORE - 12 tracks initially + Fast Infinite Scroll)
  // -------------------------------------------------------------
  async loadExploreView(force = false) {
    const container = document.getElementById('explore-tracks-grid');
    const badge = document.getElementById('explore-count-badge');
    const sentinel = document.getElementById('explore-scroll-sentinel');
    if (!container) return;

    if (!force && container.children.length > 3) return; // Already loaded

    this.exploreOffset = 0;
    this.isExploreLoading = true;
    this.noMoreExploreResults = false;
    this.exploreTracksList = [];
    this.exploreSeenIds = new Set();

    if (sentinel) sentinel.classList.add('hidden');

    container.innerHTML = `
      <div class="col-span-full py-12 flex flex-col items-center justify-center gap-3">
        <div class="w-8 h-8 rounded-full border-2 border-secondary border-t-transparent animate-spin"></div>
        <span class="font-silkscreen text-xs text-gray-400">Đang tải 12 bản nhạc đề xuất YouTube...</span>
      </div>
    `;

    try {
      const res = await fetch('api/endpoints/tracks.php?action=explore&limit=12&offset=0');
      const data = await res.json();
      this.isExploreLoading = false;

      if (data.success && data.tracks && data.tracks.length > 0) {
        this.exploreTracksList = data.tracks;
        data.tracks.forEach(t => {
          const tid = t.youtube_id || t.id;
          if (tid) this.exploreSeenIds.add(tid);
        });
        if (badge) badge.textContent = `${data.tracks.length} bài hát`;
        container.innerHTML = '';
        this.renderExploreCards(data.tracks, false);
      } else {
        container.innerHTML = '<div class="col-span-full py-12 text-center text-xs font-silkscreen text-gray-400">Không tải được nhạc khám phá. Hãy thử làm mới.</div>';
      }
    } catch (e) {
      this.isExploreLoading = false;
      container.innerHTML = '<div class="col-span-full py-12 text-center text-xs font-silkscreen text-red-400">Lỗi kết nối máy chủ!</div>';
    }
  }

  // Infinite Scroll: Fast load next 12 explore tracks on scroll
  async loadMoreExploreResults() {
    if (this.isExploreLoading || this.noMoreExploreResults) return;
    this.isExploreLoading = true;

    // Safety timeout: reset flag after 8s so user is never locked out
    const timeoutId = setTimeout(() => {
      if (this.isExploreLoading) {
        this.isExploreLoading = false;
        const s = document.getElementById('explore-scroll-sentinel');
        if (s) s.classList.add('hidden');
      }
    }, 8000);

    const sentinel = document.getElementById('explore-scroll-sentinel');
    const badge = document.getElementById('explore-count-badge');
    if (sentinel) sentinel.classList.remove('hidden');

    this.exploreOffset += 12;
    const excludeList = Array.from(this.exploreSeenIds || []).slice(-40).join(',');

    try {
      const res = await fetch(`api/endpoints/tracks.php?action=explore&limit=12&offset=${this.exploreOffset}&exclude=${encodeURIComponent(excludeList)}`);
      const data = await res.json();

      clearTimeout(timeoutId);
      this.isExploreLoading = false;
      if (sentinel) sentinel.classList.add('hidden');

      if (data.success && data.tracks && data.tracks.length > 0) {
        // Strict 2-layer deduplication against exploreSeenIds
        const uniqueTracks = data.tracks.filter(t => {
          const tid = t.youtube_id || t.id;
          if (!tid || (this.exploreSeenIds && this.exploreSeenIds.has(tid))) return false;
          if (this.exploreSeenIds) this.exploreSeenIds.add(tid);
          return true;
        });

        if (uniqueTracks.length > 0) {
          this.exploreTracksList = (this.exploreTracksList || []).concat(uniqueTracks);
          if (badge) badge.textContent = `${this.exploreTracksList.length} bài hát`;
          this.renderExploreCards(uniqueTracks, true);
        }
      }
    } catch (e) {
      clearTimeout(timeoutId);
      this.isExploreLoading = false;
      if (sentinel) sentinel.classList.add('hidden');
    }
  }

  // Render cards for explore view
  renderExploreCards(tracks, append = false) {
    const container = document.getElementById('explore-tracks-grid');
    if (!container) return;
    if (!append) container.innerHTML = '';

    tracks.forEach(track => {
      const tid = track.youtube_id || track.id;
      if (tid && this.exploreSeenIds) this.exploreSeenIds.add(tid);
      container.appendChild(this.createYtMusicCard(track, true));
    });
  }

  // -------------------------------------------------------------
  // VIEW LOGIC: YÊU THÍCH (FAVORITES - SONGS & ALBUMS TOGGLE)
  // -------------------------------------------------------------
  switchFavoriteTab(tab = 'songs') {
    this.activeFavTab = tab;
    const btnSongs = document.getElementById('btn-fav-tab-songs');
    const btnAlbums = document.getElementById('btn-fav-tab-albums');
    const titleEl = document.getElementById('fav-view-title');
    const descEl = document.getElementById('fav-view-desc');
    const tracksContainer = document.getElementById('fav-tracks-container');
    const albumsContainer = document.getElementById('fav-albums-container');
    const playAllBtn = document.getElementById('btn-fav-play-all');
    const sentinel = document.getElementById('favorites-scroll-sentinel');

    if (tab === 'albums') {
      if (btnAlbums) {
        btnAlbums.className = 'px-3 py-1.5 rounded-lg font-pixel text-[9px] uppercase tracking-wider transition-colors cursor-pointer flex items-center gap-1.5 bg-pink-600 text-white shadow-[0_0_10px_rgba(236,72,153,0.4)] font-bold';
      }
      if (btnSongs) {
        btnSongs.className = 'px-3 py-1.5 rounded-lg font-pixel text-[9px] uppercase tracking-wider transition-colors cursor-pointer flex items-center gap-1.5 text-gray-400 hover:text-white hover:bg-white/5 font-normal';
      }

      if (titleEl) titleEl.textContent = 'Album yêu thích';
      if (descEl) descEl.textContent = 'Kho lưu trữ những Album bạn đã đánh dấu trái tim yêu thích';

      if (playAllBtn) playAllBtn.classList.add('hidden');
      if (tracksContainer) tracksContainer.classList.add('hidden');
      if (sentinel) sentinel.classList.add('hidden');
      if (albumsContainer) albumsContainer.classList.remove('hidden');

      this.loadFavoriteAlbums();
    } else {
      if (btnSongs) {
        btnSongs.className = 'px-3 py-1.5 rounded-lg font-pixel text-[9px] uppercase tracking-wider transition-colors cursor-pointer flex items-center gap-1.5 bg-pink-600 text-white shadow-[0_0_10px_rgba(236,72,153,0.4)] font-bold';
      }
      if (btnAlbums) {
        btnAlbums.className = 'px-3 py-1.5 rounded-lg font-pixel text-[9px] uppercase tracking-wider transition-colors cursor-pointer flex items-center gap-1.5 text-gray-400 hover:text-white hover:bg-white/5 font-normal';
      }

      if (titleEl) titleEl.textContent = 'Yêu thích';
      if (descEl) descEl.textContent = 'Kho lưu trữ những bài hát bạn đã đánh dấu trái tim yêu thích';

      if (playAllBtn) playAllBtn.classList.remove('hidden');
      if (albumsContainer) albumsContainer.classList.add('hidden');
      if (tracksContainer) tracksContainer.classList.remove('hidden');

      this.loadFavoritesView(true);
    }
  }

  // Load and render favorite albums
  async loadFavoriteAlbums() {
    const key = this.getFavoriteAlbumsStorageKey();
    const albums = this.getFavoriteAlbums();
    this.renderSavedAlbums(albums);
    if (!this.currentUser?.id) return;
    try {
      const res = await fetch(`api/endpoints/playlists.php?action=favorite_albums_list&user_id=${encodeURIComponent(this.currentUser.id)}`);
      const data = await res.json();
      if (!data?.success || !Array.isArray(data.albums) || key !== this.getFavoriteAlbumsStorageKey()) return;
      const saved = this.getFavoriteAlbums();
      const known = new Set(saved.map(a => this.albumKey(a)));
      for (const item of data.albums) {
        const album = item.title ? item : this.albumCatalog.find(a => a.id === item.id);
        if (album && !known.has(this.albumKey(album))) {
          known.add(this.albumKey(album));
          saved.push(album);
        }
      }
      localStorage.setItem(key, JSON.stringify(saved));
      this.renderSavedAlbums(saved);
    } catch {
      // Local bookmarks remain usable if the remote library is unavailable.
    }
  }

  renderSavedAlbums(albums) {
    const grid = document.getElementById('fav-albums-container');
    if (this.activeFavTab !== 'albums') return;
    document.getElementById('fav-count-badge').textContent = `${albums.length} album`;
    grid.replaceChildren(...albums.map(album => this.createAlbumCard(album)));
    if (!albums.length) {
      grid.innerHTML = '<div class="feed-message">Chưa lưu album nào. <button type="button">Khám phá album</button></div>';
      grid.querySelector('button').onclick = () => this.switchView('albums');
    }
  }

  async loadFavoritesView(force = false) {
    if (this.activeFavTab === 'albums') {
      return this.loadFavoriteAlbums();
    }
    const container = document.getElementById('fav-tracks-container');
    const albumsContainer = document.getElementById('fav-albums-container');
    const playAllBtn = document.getElementById('btn-fav-play-all');
    const titleEl = document.getElementById('fav-view-title');
    const descEl = document.getElementById('fav-view-desc');
    const badge = document.getElementById('fav-count-badge');
    const sentinel = document.getElementById('favorites-scroll-sentinel');

    if (albumsContainer) albumsContainer.classList.add('hidden');
    if (container) container.classList.remove('hidden');
    if (playAllBtn) playAllBtn.classList.remove('hidden');
    if (titleEl) titleEl.textContent = 'Yêu thích';
    if (descEl) descEl.textContent = 'Kho lưu trữ những bài hát bạn đã đánh dấu trái tim yêu thích';

    if (!container) return;

    this.favOffset = 0;
    this.favLimit = 10;
    this.isFavLoading = false;
    this.noMoreFavs = false;
    if (sentinel) sentinel.classList.add('hidden');

    container.innerHTML = `
      <div class="py-12 flex flex-col items-center justify-center gap-3">
        <div class="w-8 h-8 rounded-full border-2 border-pink-500 border-t-transparent animate-spin"></div>
        <span class="font-silkscreen text-xs text-gray-400">Đang tải danh sách bài hát yêu thích...</span>
      </div>
    `;

    let favList = [];
    const cloudUid = this.getCloudUid();
    try {
      const uidParam = cloudUid || this.currentUser?.id || this.currentUser?.email || '';
      const userParam = uidParam ? `&user_id=${encodeURIComponent(uidParam)}` : '';
      const res = await fetch(`api/endpoints/playlists.php?action=favorites_list&limit=${this.favLimit}&offset=0${userParam}`, {
        credentials: 'include'
      });
      const data = await res.json();
      if (data.success && Array.isArray(data.favorites)) {
        favList = data.favorites;
        if (data.has_more === false) {
          this.noMoreFavs = true;
        }
      }
    } catch (e) {}

    // Cloud Firestore favorites sync across mobile/desktop
    if (window.__firebaseService && cloudUid) {
      try {
        const fbFavs = await window.__firebaseService.getFavorites(cloudUid);
        if (Array.isArray(fbFavs) && fbFavs.length > 0) {
          const seenFb = new Set(favList.map(f => this.trackKey(f)));
          fbFavs.forEach(ff => {
            if (!seenFb.has(this.trackKey(ff))) {
              favList.push(ff);
              seenFb.add(this.trackKey(ff));
            }
          });
        }
      } catch (fbErr) {
        console.warn('[CloudSync] Firebase getFavorites notice:', fbErr);
      }
    }

    // Filter out corrupted/dummy placeholder tracks
    favList = favList.filter(f => f && f.title && f.title !== 'Bài hát' && (f.youtube_id || (f.id && f.id !== 'yt_')));

    // Synchronize with local storage favorites
    const favKey = this.getFavoritesStorageKey();
    let localFavs = JSON.parse(localStorage.getItem(favKey) || '[]');
    localFavs = localFavs.filter(f => f && f.title && f.title !== 'Bài hát' && (f.youtube_id || (f.id && f.id !== 'yt_')));

    const seen = new Set(favList.map(f => this.trackKey(f)));
    localFavs.forEach(lf => {
      if (!seen.has(this.trackKey(lf))) {
        favList.push(lf);
        seen.add(this.trackKey(lf));
      }
    });

    // Consolidate and sort strictly DESC by favorited date (newest first)
    favList.sort((a, b) => {
      const timeA = Number(a.favoritedAt || (a.favorited_at ? new Date(a.favorited_at).getTime() : 0) || a.added_at || a.timestamp || 0);
      const timeB = Number(b.favoritedAt || (b.favorited_at ? new Date(b.favorited_at).getTime() : 0) || b.added_at || b.timestamp || 0);
      return timeB - timeA;
    });

    try {
      localStorage.setItem(favKey, JSON.stringify(favList));
    } catch (e) {}

    this.currentFavoritesList = favList;
    if (badge) badge.textContent = `${favList.length} BÀI HÁT`;

    if (favList.length === 0) {
      container.innerHTML = `
        <div class="py-16 text-center flex flex-col items-center justify-center gap-3 bg-black/20 rounded-2xl border border-white/5 p-6">
          <div class="w-16 h-16 rounded-full bg-pink-500/10 text-pink-400 border border-pink-500/30 flex items-center justify-center text-2xl">
            ♥
          </div>
          <h4 class="font-pixel text-xs text-white uppercase tracking-wide mt-2">CHƯA CÓ BÀI HÁT YÊU THÍCH</h4>
          <p class="font-silkscreen text-[9px] text-gray-400 max-w-sm leading-relaxed">
            Hãy nhấn vào biểu tượng trái tim [♥] khi nghe nhạc từ Trang chủ hoặc Tìm kiếm để lưu các bản nhạc tuyệt vời vào đây!
          </p>
          <button type="button" class="mt-2 px-4 py-2 rounded-lg bg-pink-600 hover:bg-pink-700 text-white font-bold text-xs pixel-btn cursor-pointer" onclick="minhDucPlayer.switchView('explore')">
            KHÁM PHÁ NHẠC NGAY →
          </button>
        </div>
      `;
      return;
    }

    container.innerHTML = '';
    this.renderFavoritesBatch(favList, false);
  }

  // Render a batch of favorites rows
  renderFavoritesBatch(tracks, append = false) {
    const container = document.getElementById('fav-tracks-container');
    if (!container) return;

    tracks.forEach((track, idx) => {
      const displayIdx = append ? (container.children.length + 1) : (idx + 1);
      const row = document.createElement('div');
      row.className = 'fav-track-row flex items-center justify-between p-3 rounded-xl bg-[#15151e]/80 hover:bg-[#1c1c28] border border-white/10 hover:border-pink-500/50 transition-colors cursor-pointer group select-none shadow';
      const cover = track.cover_url || track.cover || ('https://i.ytimg.com/vi/' + track.youtube_id + '/hqdefault.jpg');
      const duration = track.duration_str || (track.duration ? gmdate_min_sec(track.duration) : '–');

      row.innerHTML = `
        <div class="flex items-center gap-3 min-w-0 flex-1">
          <span class="font-pixel text-[9px] text-gray-500 w-5 text-center shrink-0">${displayIdx}</span>
          <img src="${cover}" class="w-11 h-11 rounded-lg object-cover border border-white/10 shrink-0">
          <div class="min-w-0 flex-1">
            <h4 class="text-xs sm:text-sm font-bold text-white group-hover:text-pink-400 transition-colors truncate">${this.escapeHtml(track.title)}</h4>
            <p class="text-[10px] text-gray-400 truncate mt-0.5">${this.escapeHtml(track.artist || 'Nghệ sĩ')}</p>
          </div>
        </div>
        <div class="flex items-center gap-3 shrink-0 ml-3">
          <span class="font-mono text-[9px] text-pink-400 bg-pink-400/10 px-2 py-0.5 rounded border border-pink-400/30 hidden sm:inline-block">${track.format || 'FLAC 96k'}</span>
          <span class="font-mono text-[10px] text-gray-400 hidden sm:inline-block">${duration}</span>
          <!-- Download button -->
          <button type="button" class="btn-fav-item-download w-8 h-8 rounded-full bg-white/5 hover:bg-white/10 text-gray-400 hover:text-[#54d8e8] flex items-center justify-center transition-colors cursor-pointer" title="Tải bài hát này về máy (MP3)">
            <svg class="w-3.5 h-3.5 pointer-events-none" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"/></svg>
          </button>
          <!-- Play button -->
          <button type="button" class="btn-fav-item-play w-8 h-8 rounded-full bg-pink-500/20 hover:bg-pink-500 text-pink-300 hover:text-black flex items-center justify-center transition-colors cursor-pointer" title="Phát bài này">
            ▶
          </button>
          <!-- Dedicated Unfavorite button: removes track immediately -->
          <button type="button" class="btn-fav-item-remove p-2 text-pink-500 hover:text-gray-400 transition-colors cursor-pointer" title="Xóa khỏi danh sách yêu thích">
            ♥
          </button>
        </div>
      `;

      row.addEventListener('click', (e) => {
        if (e.target.closest('.btn-fav-item-remove') || e.target.closest('.btn-fav-item-download')) return;
        this.playTrackDirect(track);
      });

      const dlBtn = row.querySelector('.btn-fav-item-download');
      if (dlBtn) {
        dlBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          this.downloadTrack(track, dlBtn);
        });
      }

      const removeBtn = row.querySelector('.btn-fav-item-remove');
      if (removeBtn) {
        removeBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          this.removeFavoriteTrack(track, row);
        });
      }

      container.appendChild(row);
    });
  }

  // Remove track from favorites permanently & animate out
  async removeFavoriteTrack(track, rowElement) {
    if (!track) return;
    const trId = track.db_id || track.id || '';
    const ytId = track.youtube_id || (typeof trId === 'string' && trId.startsWith('yt_') ? trId.substring(3) : '');
    const title = track.title || '';
    const cloudUid = this.getCloudUid();
    const uidParam = cloudUid || this.currentUser?.id || this.currentUser?.email || '';

    // 1. Clean from LocalStorage immediately
    try {
      const favKey = this.getFavoritesStorageKey();
      let localFavs = JSON.parse(localStorage.getItem(favKey) || '[]');
      const isMatch = f => this.trackKey(f) === this.trackKey(track);
      localFavs = localFavs.filter(f => !isMatch(f));
      localStorage.setItem(favKey, JSON.stringify(localFavs));
      if (this.currentUser?.id) {
        localStorage.removeItem(`minhduc_favs_user_${this.currentUser.id}`);
      }
    } catch (e) {}

    // 2. Remove from internal state and update counter badge
    if (Array.isArray(this.currentFavoritesList)) {
      this.currentFavoritesList = this.currentFavoritesList.filter(f => this.trackKey(f) !== this.trackKey(track));
      const badge = document.getElementById('fav-count-badge');
      if (badge) badge.textContent = `${this.currentFavoritesList.length} BÀI HÁT`;
    }
    if (this.syncStats && Array.isArray(this.syncStats.favorites) && track.db_id) {
      this.syncStats.favorites = this.syncStats.favorites.filter(id => id !== Number(track.db_id));
    }
    this.updateControllerFavoriteUI();

    // 3. Only fade the removed row, leaving its neighbors in place until removal.
    if (rowElement) {
      const finish = () => {
        rowElement.remove();
        const container = document.getElementById('fav-tracks-container');
        if (container && !this.currentFavoritesList?.length) this.loadFavoritesView(true);
      };
      if (this.prefersReducedMotion) {
        finish();
      } else {
        rowElement.style.pointerEvents = 'none';
        rowElement.style.transition = 'opacity 160ms var(--ease)';
        rowElement.style.opacity = '0';
        setTimeout(finish, 160);
      }
    }

    // 4. Delete from Cloud Firestore via Client SDK
    if (window.__firebaseService && cloudUid) {
      try {
        if (typeof window.__firebaseService.removeFavorite === 'function') {
          await window.__firebaseService.removeFavorite(cloudUid, track);
        } else if (typeof window.__firebaseService.toggleFavorite === 'function') {
          await window.__firebaseService.toggleFavorite(cloudUid, track);
        }
      } catch (fbErr) {
        console.warn('[CloudSync] Firebase removeFavorite error:', fbErr);
      }
    }

    // 5. Send explicit deletion request to server (PHP MySQL / Vercel API)
    try {
      const apiUrl = `api/endpoints/playlists.php?action=favorite_remove&user_id=${encodeURIComponent(uidParam)}&track_id=${encodeURIComponent(trId)}&youtube_id=${encodeURIComponent(ytId)}&title=${encodeURIComponent(title)}`;
      await fetch(apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          user_id: uidParam,
          track_id: trId,
          youtube_id: ytId,
          title: title
        })
      });
    } catch (err) {}
  }

  // Infinite Scroll: Load more favorites
  async loadMoreFavorites() {
    if (this.isFavLoading || this.noMoreFavs) return;
    this.isFavLoading = true;
    const sentinel = document.getElementById('favorites-scroll-sentinel');
    if (sentinel) sentinel.classList.remove('hidden');

    this.favOffset += this.favLimit;

    try {
      const userParam = (this.currentUser && this.currentUser.id) ? `&user_id=${this.currentUser.id}` : '';
      const res = await fetch(`api/endpoints/playlists.php?action=favorites_list&limit=${this.favLimit}&offset=${this.favOffset}${userParam}`);
      const data = await res.json();
      this.isFavLoading = false;
      if (sentinel) sentinel.classList.add('hidden');

      if (data.success && Array.isArray(data.favorites) && data.favorites.length > 0) {
        this.renderFavoritesBatch(data.favorites, true);
        if (data.has_more === false) {
          this.noMoreFavs = true;
        }
      } else {
        this.noMoreFavs = true;
      }
    } catch (err) {
      this.isFavLoading = false;
      if (sentinel) sentinel.classList.add('hidden');
    }
  }

  // Play entire favorites queue
  playAllFavorites() {
    if (!this.currentFavoritesList || this.currentFavoritesList.length === 0) {
      alert('Danh sách yêu thích trống!');
      return;
    }
    this.queue = [...this.currentFavoritesList];
    this.queueIndex = 0;
    this.playTrackDirect(this.queue[0]);
  }
  // -------------------------------------------------------------
  // VIEW LOGIC: VỪA PHÁT (RECENTLY PLAYED HISTORY)
  // -------------------------------------------------------------
  async loadHistoryView() {
    const container = document.getElementById('history-tracks-container');
    const badge = document.getElementById('history-count-badge');
    const sentinel = document.getElementById('history-scroll-sentinel');
    if (!container) return;

    this.historyOffset = 0;
    this.historyLimit = 10;
    this.isHistoryLoading = false;
    this.noMoreHistory = false;
    if (sentinel) sentinel.classList.add('hidden');

    const key = this.getHistoryStorageKey();
    let history = [];
    try {
      history = JSON.parse(localStorage.getItem(key) || '[]');
    } catch (e) {}
    // Filter dummy or corrupted tracks
    history = history.filter(h => h && h.title && h.title !== 'Bài hát' && (h.youtube_id || (h.id && h.id !== 'yt_')));

    // If logged in, also fetch server history from MySQL / Vercel AND Firebase Cloud
    const cloudUid = this.getCloudUid();
    if (this.currentUser || cloudUid) {
      const uidParam = cloudUid || this.currentUser?.id || this.currentUser?.email || '';
      try {
        const res = await fetch(`api/endpoints/tracks.php?action=history_list&limit=50&user_id=${encodeURIComponent(uidParam)}`, {
          credentials: 'include'
        });
        const d = await res.json();
        if (d.success && Array.isArray(d.history) && d.history.length > 0) {
          const dbHistory = d.history
            .filter(t => t && t.title && t.title !== 'Bài hát' && (t.youtube_id || (t.id && t.id !== 'yt_')))
            .map(t => ({
              id: t.id || ('yt_' + t.youtube_id),
              db_id: t.id,
              source_type: t.source_type,
              audio_url: t.audio_url,
              title: t.title,
              artist: t.artist || 'Nghệ sĩ',
              album: t.album || 'YouTube Music',
              duration: t.duration || 0,
              format: t.format || (t.youtube_id ? 'YouTube' : 'Audio'),
              cover_url: t.cover_url || ('https://i.ytimg.com/vi/' + t.youtube_id + '/hqdefault.jpg'),
              youtube_id: t.youtube_id,
              playedAt: t.playedAt || Date.now()
            }));
          // Merge local unpushed with db
          const seen = new Set();
          const merged = [];
          [...history, ...dbHistory].forEach(item => {
            const id = this.trackKey(item);
            if (id && !seen.has(id)) {
              seen.add(id);
              merged.push(item);
            }
          });
          history = merged;
          localStorage.setItem(key, JSON.stringify(history));
        }
      } catch (err) {
        console.warn('Could not fetch server history:', err);
      }

      // Cloud Firestore fetch
      if (window.__firebaseService && cloudUid) {
        try {
          const fbHistory = await window.__firebaseService.getHistory(cloudUid, 50);
          if (Array.isArray(fbHistory) && fbHistory.length > 0) {
            const seen = new Set(history.map(h => this.trackKey(h)));
            fbHistory.forEach(item => {
              const tr = item.track || item;
              if (tr && tr.title && tr.title !== 'Bài hát' && (tr.youtube_id || tr.id)) {
                const keyId = this.trackKey(tr);
                if (!seen.has(keyId)) {
                  seen.add(keyId);
                  history.push({
                    id: tr.id || ('yt_' + tr.youtube_id),
                    youtube_id: tr.youtube_id,
                    source_type: tr.source_type,
                    audio_url: tr.audio_url,
                    db_id: tr.db_id,
                    title: tr.title,
                    artist: tr.artist || 'Nghệ sĩ',
                    cover_url: tr.cover_url || ('https://i.ytimg.com/vi/' + tr.youtube_id + '/hqdefault.jpg'),
                    duration: tr.duration || 0,
                    format: tr.format || (tr.youtube_id ? 'YouTube' : 'Audio'),
                    playedAt: item.playedAt?.toMillis ? item.playedAt.toMillis() : (item.playedAt || Date.now())
                  });
                }
              }
            });
            localStorage.setItem(key, JSON.stringify(history));
          }
        } catch(fbErr) {}
      }
    }

    // Sort strictly DESC by played date (newest first)
    history.sort((a, b) => {
      const timeA = Number(a.playedAt || a.played_at || (a.played_at ? new Date(a.played_at).getTime() : 0) || 0);
      const timeB = Number(b.playedAt || b.played_at || (b.played_at ? new Date(b.played_at).getTime() : 0) || 0);
      return timeB - timeA;
    });

    try {
      localStorage.setItem(key, JSON.stringify(history));
    } catch (e) {}

    this.allHistoryList = history;
    this.currentHistoryList = history;
    if (badge) badge.textContent = `${history.length} BÀI HÁT`;

    if (history.length === 0) {
      container.innerHTML = `
        <div class="py-16 text-center flex flex-col items-center justify-center gap-3 bg-black/20 rounded-2xl border border-white/5 p-6">
          <div class="w-16 h-16 rounded-full bg-secondary/10 text-secondary border border-secondary/30 flex items-center justify-center text-2xl">
            🕒
          </div>
          <h4 class="font-pixel text-xs text-white uppercase tracking-wide mt-2">CHƯA CÓ LỊCH SỬ PHÁT NHẠC</h4>
          <p class="font-silkscreen text-[9px] text-gray-400 max-w-sm leading-relaxed">
            Các bài hát bạn thưởng thức sẽ tự động được ghi nhận tại đây kèm mốc thời gian chi tiết!
          </p>
          <button type="button" class="mt-2 px-4 py-2 rounded-lg bg-secondary text-black font-bold text-xs pixel-btn cursor-pointer" onclick="minhDucPlayer.switchView('home')">
            NGHE NHẠC NGAY →
          </button>
        </div>
      `;
      return;
    }

    container.innerHTML = '';
    const initialBatch = history.slice(0, this.historyLimit);
    this.renderHistoryBatch(initialBatch, false);
    if (initialBatch.length >= history.length) {
      this.noMoreHistory = true;
    }
  }

  // Render a batch of history rows
  renderHistoryBatch(tracks, append = false) {
    const container = document.getElementById('history-tracks-container');
    if (!container) return;

    tracks.forEach((track, idx) => {
      const displayIdx = append ? (container.children.length + 1) : (idx + 1);
      const row = document.createElement('div');
      row.className = 'history-track-row flex items-center justify-between p-3 rounded-xl bg-[#15151e]/80 hover:bg-[#1c1c28] border border-white/10 hover:border-secondary/50 transition-colors cursor-pointer group select-none shadow';
      const cover = track.cover_url || track.cover || ('https://i.ytimg.com/vi/' + track.youtube_id + '/hqdefault.jpg');
      const timeAgo = this.getRelativeTime(track.playedAt);

      row.innerHTML = `
        <div class="flex items-center gap-3 min-w-0 flex-1">
          <span class="font-pixel text-[9px] text-gray-500 w-5 text-center shrink-0">${displayIdx}</span>
          <img src="${cover}" class="w-11 h-11 rounded-lg object-cover border border-white/10 shrink-0">
          <div class="min-w-0 flex-1">
            <h4 class="text-xs sm:text-sm font-bold text-white group-hover:text-secondary transition-colors truncate">${this.escapeHtml(track.title)}</h4>
            <div class="flex items-center gap-2 mt-0.5">
              <p class="text-[10px] text-gray-400 truncate">${this.escapeHtml(track.artist || 'Nghệ sĩ')}</p>
              <span class="font-silkscreen text-[8px] text-outline">• ${timeAgo}</span>
            </div>
          </div>
        </div>
        <div class="flex items-center gap-2 shrink-0 ml-3">
          <span class="font-mono text-[9px] text-secondary bg-secondary/10 px-2 py-0.5 rounded border border-secondary/30 hidden sm:inline-block">${track.format || (track.youtube_id ? 'YouTube' : 'Audio')}</span>
          <button type="button" class="btn-hist-download w-8 h-8 rounded-full bg-white/5 hover:bg-white/10 text-gray-400 hover:text-[#54d8e8] flex items-center justify-center transition-colors cursor-pointer" title="Tải bài hát này về máy (MP3)">
            <svg class="w-3.5 h-3.5 pointer-events-none" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"/></svg>
          </button>
          <button type="button" class="btn-hist-play w-8 h-8 rounded-full bg-secondary/20 hover:bg-secondary text-secondary hover:text-black flex items-center justify-center transition-colors cursor-pointer" title="Phát lại">
            ▶
          </button>
        </div>
      `;

      const dlBtn = row.querySelector('.btn-hist-download');
      if (dlBtn) {
        dlBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          this.downloadTrack(track, dlBtn);
        });
      }

      row.addEventListener('click', (e) => {
        if (e.target.closest('.btn-hist-download')) return;
        this.playTrackDirect(track);
      });

      container.appendChild(row);
    });
  }

  // Infinite Scroll: Load next batch of history
  loadMoreHistory() {
    if (this.isHistoryLoading || this.noMoreHistory) return;
    if (!this.allHistoryList || this.allHistoryList.length <= this.historyLimit) return;

    this.isHistoryLoading = true;
    const sentinel = document.getElementById('history-scroll-sentinel');
    if (sentinel) sentinel.classList.remove('hidden');

    this.historyOffset += this.historyLimit;
    const nextBatch = this.allHistoryList.slice(this.historyOffset, this.historyOffset + this.historyLimit);

    setTimeout(() => {
      this.isHistoryLoading = false;
      if (sentinel) sentinel.classList.add('hidden');

      if (nextBatch.length > 0) {
        this.renderHistoryBatch(nextBatch, true);
        if (this.historyOffset + nextBatch.length >= this.allHistoryList.length) {
          this.noMoreHistory = true;
        }
      } else {
        this.noMoreHistory = true;
      }
    }, 200);
  }

  // Play all history queue
  playAllHistory() {
    if (!this.currentHistoryList || this.currentHistoryList.length === 0) {
      alert('Lịch sử phát nhạc trống!');
      return;
    }
    this.queue = [...this.currentHistoryList];
    this.queueIndex = 0;
    this.playTrackDirect(this.queue[0]);
  }

  // Clear listening history
  async clearHistory() {
    if (!confirm('Bạn có chắc chắn muốn xóa toàn bộ lịch sử nghe nhạc không?')) return;

    const key = this.getHistoryStorageKey();
    localStorage.removeItem(key);
    localStorage.setItem(key, '[]');
    if (this.currentUser?.id) {
      localStorage.removeItem(`minhduc_history_user_${this.currentUser.id}`);
      localStorage.setItem(`minhduc_history_user_${this.currentUser.id}`, '[]');
    }
    localStorage.removeItem('minhduc_history_guest');
    localStorage.removeItem('minhduc_recent_history');
    this.allHistoryList = [];
    this.currentHistoryList = [];

    const cloudUid = this.getCloudUid();
    const uidParam = cloudUid || this.currentUser?.id || this.currentUser?.email || '';

    // 1. Delete from Cloud Firestore
    if (window.__firebaseService && cloudUid) {
      try {
        if (typeof window.__firebaseService.clearHistory === 'function') {
          await window.__firebaseService.clearHistory(cloudUid);
        }
      } catch (e) {
        console.warn('[Firebase] clearHistory client error:', e);
      }
    }

    // 2. Delete from Backend (PHP MySQL / Vercel API)
    try {
      const apiUrl = `api/endpoints/tracks.php?action=history_clear&user_id=${encodeURIComponent(uidParam)}`;
      await fetch(apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ user_id: uidParam })
      });
    } catch (e) {}

    // 3. Render empty history state directly
    const container = document.getElementById('history-tracks-container');
    const badge = document.getElementById('history-count-badge');
    if (badge) badge.textContent = '0 BÀI HÁT';
    if (container) {
      container.innerHTML = `
        <div class="py-16 text-center flex flex-col items-center justify-center gap-3 bg-black/20 rounded-2xl border border-white/5 p-6">
          <div class="w-16 h-16 rounded-full bg-secondary/10 text-secondary border border-secondary/30 flex items-center justify-center text-2xl">
            🕒
          </div>
          <h4 class="font-pixel text-xs text-white uppercase tracking-wide mt-2">CHƯA CÓ LỊCH SỬ PHÁT NHẠC</h4>
          <p class="font-silkscreen text-[9px] text-gray-400 max-w-sm leading-relaxed">
            Các bài hát bạn thưởng thức sẽ tự động được ghi nhận tại đây kèm mốc thời gian chi tiết!
          </p>
          <button type="button" class="mt-2 px-4 py-2 rounded-lg bg-secondary text-black font-bold text-xs pixel-btn cursor-pointer" onclick="minhDucPlayer.switchView('home')">
            NGHE NHẠC NGAY →
          </button>
        </div>
      `;
    }
    if (typeof this.showToast === 'function') {
      this.showToast('Đã xóa toàn bộ lịch sử nghe nhạc!', 'success');
    }
  }
  // -------------------------------------------------------------
  // VIEW LOGIC: ALBUMS & ALBUM DETAIL
  // -------------------------------------------------------------
  loadAlbumsView(force = false) {
    if (!force && this.albumCatalog?.length) return;
    if (force) {
      this.albumRequest?.abort();
      this.albumCatalog = [];
      this.albumOffset = 0;
      this.noMoreAlbums = false;
      this.isAlbumLoading = false;
      document.getElementById('albums-grid-container').replaceChildren();
    }
    return this.loadMoreAlbums();
  }

  async loadMoreAlbums() {
    if (this.isAlbumLoading || this.noMoreAlbums) return;
    const grid = document.getElementById('albums-grid-container');
    const status = document.getElementById('albums-sentinel-text');
    const more = document.getElementById('btn-more-albums');
    this.isAlbumLoading = true;
    const request = this.albumRequest = new AbortController();
    const timer = setTimeout(() => request.abort(), 15000);
    grid.setAttribute('aria-busy', 'true');
    more.hidden = true;
    status.textContent = 'Đang tải album…';
    try {
      const params = new URLSearchParams({action: 'more_albums', offset: this.albumOffset, limit: 12});
      const res = await fetch(`api/endpoints/tracks.php?${params}`, { signal: request.signal });
      const data = res.ok && await res.json();
      if (this.albumRequest !== request) return;
      if (!data?.success || !Array.isArray(data.albums)) throw new Error('Album catalog unavailable');
      const known = new Set(this.albumCatalog.map(a => a.query));
      this.albumOffset += data.albums.length;
      for (const album of data.albums) {
        if (!album?.title || !album.query || known.has(album.query)) continue;
        known.add(album.query);
        this.albumCatalog.push(album);
        grid.appendChild(this.createAlbumCard(album));
      }
      this.noMoreAlbums = !data.has_more || !data.albums.length;
      status.textContent = this.albumCatalog.length ? '' : 'Chưa có album';
      more.textContent = 'Xem thêm album';
      more.hidden = this.noMoreAlbums;
      this.renderHomeAlbums();
    } catch (error) {
      if (this.albumRequest !== request) return;
      status.textContent = 'Không tải được album.';
      more.hidden = false;
      more.textContent = 'Thử lại';
    } finally {
      clearTimeout(timer);
      if (this.albumRequest === request) {
        this.isAlbumLoading = false;
        grid.setAttribute('aria-busy', 'false');
      }
    }
  }

  createAlbumCard(album) {
    const card = document.createElement('article');
    card.className = 'album-card';
    card.innerHTML = `
      <button type="button" class="album-open">
        <span class="album-art"><img alt="" loading="lazy"></span>
        <span class="album-name"></span>
        <span class="album-artist"></span>
      </button>
      <button type="button" class="btn-album-play">
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 16 16" fill="currentColor"><path d="M4 2v12l10-6Z"/></svg>
      </button>
      <button type="button" class="icon-action album-save">
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.7" fill="none" stroke-linejoin="round"><path d="M5 4h14v17l-7-5-7 5Z"/></svg>
      </button>`;
    const open = card.querySelector('.album-open');
    const play = card.querySelector('.btn-album-play');
    const save = card.querySelector('.album-save');
    const label = [album.title, album.artist].filter(Boolean).join(' · ');
    this.setAlbumCover(card.querySelector('img'), album);
    card.querySelector('.album-name').textContent = album.title;
    card.querySelector('.album-artist').textContent = [album.artist, album.year].filter(Boolean).join(' · ');
    open.title = label;
    open.addEventListener('click', () => this.openAlbumDetail(album));
    play.setAttribute('aria-label', `Phát ${label}`);
    play.addEventListener('click', () => this.playAlbumDirect(album.query || label));
    save.dataset.albumKey = this.albumKey(album);
    save.setAttribute('aria-label', `Lưu album ${album.title}`);
    save.setAttribute('aria-pressed', String(this.isAlbumFavorited(album)));
    save.addEventListener('click', () => this.toggleAlbumFavorite(album));
    return card;
  }

  setAlbumCover(image, album, thumbnail = '') {
    const cover = String(album.cover || album.cover_url || '');
    const sources = [];
    if (cover && !cover.includes('/aida-public/')) {
      sources.push(cover);
      // Retry a smaller size of the same sleeve before using a video thumbnail.
      if (/^https:\/\/(yt3|lh3)\.googleusercontent\.com\//i.test(cover)) {
        const small = cover.replace(/=w\d+-h\d+/, '=w360-h360');
        if (small !== cover) sources.push(small);
      }
    }
    if (thumbnail && thumbnail !== cover) sources.push(thumbnail);
    sources.push('assets/images/record.svg');
    const next = () => {
      image.onerror = sources.length > 1 ? next : null;
      image.src = sources.shift();
    };
    next();
  }

  async getAlbumTracks(query) {
    const params = new URLSearchParams({ action: 'album_tracks', query });
    const res = await fetch(`api/endpoints/tracks.php?${params}`);
    const data = res.ok && await res.json();
    if (!data?.success || !Array.isArray(data.tracks)) throw new Error('Album unavailable');
    return data.tracks.map(track => ({ ...track, albumQuery: query }));
  }

  startCollection(tracks, index = 0) {
    if (!tracks[index]) return;
    this.queue = tracks.slice();
    this.queueIndex = index;
    this.playTrackDirect(this.queue[index]);
  }

  async openAlbumDetail(album) {
    if (!album) return;
    const request = this.collectionRequest = {};
    const origin = this.currentView === 'album_detail' ? this.previousView : this.currentView;
    const opener = document.activeElement;
    this.currentAlbum = album;
    this.currentPlaylistDetail = null;
    this.isShowingPlaylistDetail = false;
    this.currentAlbumTracks = [];
    this.switchView('album_detail');
    this.previousView = origin || 'home';
    this.highlightActiveSidebarPlaylist(null);

    const list = document.getElementById('album-detail-tracks-list');
    const play = document.getElementById('btn-album-detail-play');
    const save = document.getElementById('btn-album-detail-fav');
    const back = document.getElementById('btn-album-detail-back');
    const count = document.getElementById('album-detail-track-count');
    this.setAlbumCover(document.getElementById('album-detail-cover'), album);
    document.getElementById('album-detail-title').textContent = album.title;
    document.getElementById('album-detail-artist').textContent = album.artist || '';
    document.getElementById('album-detail-desc').textContent = '';
    document.getElementById('album-detail-year').textContent = album.year || '';
    document.getElementById('album-detail-category-badge').textContent = 'Album';
    document.getElementById('view-album-detail').scrollTop = 0;
    count.textContent = '';
    save.style.display = '';
    this.updateAlbumFavoriteUI(album);
    save.onclick = () => this.toggleAlbumFavorite(album);
    back.onclick = () => {
      this.switchView(origin || 'home');
      if (opener?.isConnected) opener.focus({ preventScroll: true });
    };
    play.disabled = true;
    play.onclick = () => this.startCollection(this.currentAlbumTracks);
    list.textContent = 'Đang tải bài hát…';
    try {
      const query = album.query || [album.title, album.artist].filter(Boolean).join(' ');
      const tracks = await this.getAlbumTracks(query);
      if (this.collectionRequest !== request) return;
      this.currentAlbumTracks = tracks;
      if (!tracks.length) {
        list.textContent = 'Chưa có danh sách bài hát cho album này.';
        return;
      }
      count.textContent = `${tracks.length} bài hát`;
      play.disabled = false;
      this.renderAlbumTracklist(tracks);
    } catch (error) {
      if (this.collectionRequest !== request) return;
      list.textContent = 'Không tải được bài hát. ';
      const retry = document.createElement('button');
      retry.type = 'button';
      retry.textContent = 'Thử lại';
      retry.onclick = () => this.openAlbumDetail(album);
      list.appendChild(retry);
    }
  }

  // Open Dedicated Playlist Page (Bung ra giao diện chi tiết playlist giống như album)
  async openPlaylistDetail(playlist) {
    if (!playlist) return;
    const request = this.collectionRequest = {};
    if (this.currentView !== 'album_detail') this.previousView = this.currentView;
    this.currentAlbumTracks = [];
    this.currentPlaylistDetail = playlist;
    this.currentAlbum = null;
    this.isShowingPlaylistDetail = true;
    this.switchView('album_detail');

    // Highlight active playlist item in sidebar
    if (typeof this.highlightActiveSidebarPlaylist === 'function') {
      this.highlightActiveSidebarPlaylist(playlist.id);
    }

    // Populate metadata
    const coverEl = document.getElementById('album-detail-cover');
    const titleEl = document.getElementById('album-detail-title');
    const artistEl = document.getElementById('album-detail-artist');
    const descEl = document.getElementById('album-detail-desc');
    const yearEl = document.getElementById('album-detail-year');
    const countEl = document.getElementById('album-detail-track-count');
    const categoryBadge = document.getElementById('album-detail-category-badge');
    const tracklistEl = document.getElementById('album-detail-tracks-list');
    const favBtn = document.getElementById('btn-album-detail-fav');
    const backBtn = document.getElementById('btn-album-detail-back');
    const playAlbumBtn = document.getElementById('btn-album-detail-play');

    const plName = playlist.name || playlist.title || 'Playlist';
    this.setAlbumCover(coverEl, playlist);
    titleEl.textContent = plName;
    artistEl.textContent = playlist.is_curated ? 'YouTube Music' : '';
    descEl.textContent = playlist.description || '';
    yearEl.textContent = '';
    countEl.textContent = '';
    categoryBadge.textContent = 'Playlist';
    favBtn.style.display = 'none';
    playAlbumBtn.disabled = true;

    // Scroll view to top
    const viewContainer = document.getElementById('view-album-detail');
    if (viewContainer) viewContainer.scrollTop = 0;

    // Back button
    if (backBtn) {
      backBtn.onclick = () => this.switchView(this.previousView || 'home');
    }

    playAlbumBtn.onclick = () => this.startCollection(this.currentAlbumTracks);
    tracklistEl.textContent = 'Đang tải bài hát…';

    // Fetch tracks for this playlist
    try {
      const apiUrl = `api/endpoints/playlists.php?action=playlist_tracks&id=${playlist.id}`;
      let tracks = [];
      try {
        const res = await fetch(apiUrl);
        const data = await res.json();
        if (data && data.success && Array.isArray(data.tracks) && data.tracks.length > 0) {
          tracks = data.tracks;
        }
      } catch (fetchErr) {}

      // Fallback for Vercel / serverless environment
      if (tracks.length === 0) {
        try {
          const fbUrl = `api/tracks?action=album_tracks&query=${encodeURIComponent(plName)}`;
          const fbRes = await fetch(fbUrl);
          const fbData = await fbRes.json();
          if (fbData && fbData.success && Array.isArray(fbData.tracks) && fbData.tracks.length > 0) {
            tracks = fbData.tracks;
          }
        } catch (e2) {}
      }

      if (this.collectionRequest !== request) return;
      if (tracks.length > 0) {
        playAlbumBtn.disabled = false;
        this.currentAlbumTracks = tracks;
        countEl.textContent = `${tracks.length} bài hát`;
        this.renderAlbumTracklist(tracks);
      } else {
        tracklistEl.textContent = 'Chưa có bài hát trong playlist này.';
      }
    } catch (err) {
      if (this.collectionRequest === request) tracklistEl.textContent = 'Không tải được playlist.';
    }
  }

  highlightActiveSidebarPlaylist(activeId) {
    const links = document.querySelectorAll('.library [data-playlist-id]');
    links.forEach(link => {
      const pId = link.getAttribute('data-playlist-id');
      if (activeId !== null && activeId !== undefined && String(pId) === String(activeId)) {
        link.setAttribute('aria-current', 'page');
      } else {
        link.removeAttribute('aria-current');
      }
    });
  }

  // Render tracklist inside album/playlist detail view
  // A compact pick on Home, or a numbered album/playlist row with actions.
  createSongRow(track, play, number = null) {
    const row = document.createElement('div');
    row.className = number == null ? 'song-row' : 'song-row album-track-row';
    row.innerHTML = `
      <button type="button" class="row-play">
        <span class="row-cover"><img alt="" loading="lazy">
          <svg width="18" height="18" viewBox="0 0 16 16" aria-hidden="true" fill="currentColor"><path d="M4 2v12l10-6Z"/></svg>
        </span>
        <span class="row-copy"><strong></strong><span></span></span>
        <span class="row-time"></span>
      </button>`;
    const button = row.querySelector('.row-play');
    button.dataset.trackId = this.trackKey(track);
    this.syncCurrentCard(button);
    button.setAttribute('aria-label', `Phát ${track.title}, ${track.artist || ''}`);
    button.addEventListener('click', play);
    if (number != null && !this.isShowingPlaylistDetail) {
      row.classList.add('song-numbered');
      row.querySelector('.row-cover').remove();
    } else {
      const cover = track.cover_url || track.cover || (track.youtube_id && `https://i.ytimg.com/vi/${track.youtube_id}/hqdefault.jpg`);
      this.setAlbumCover(row.querySelector('img'), { cover });
    }
    row.querySelector('strong').textContent = track.title;
    row.querySelector('.row-copy span').textContent = track.artist || '';
    row.querySelector('.row-time').textContent = track.duration_str || (Number(track.duration) > 0 ? gmdate_min_sec(track.duration) : '');
    if (number == null) return row;
    const index = document.createElement('span');
    index.className = 'row-number';
    index.textContent = number;
    button.prepend(index);
    row.insertAdjacentHTML('beforeend', `
      <button type="button" class="icon-action btn-album-track-fav" aria-label="Yêu thích">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" aria-hidden="true"><path d="M20.5 5.7C18 2.9 14 3.5 12 6.5 10 3.5 6 2.9 3.5 5.7.6 9.2 2.6 14 12 21c9.4-7 11.4-11.8 8.5-15.3Z"/></svg>
      </button>
      <button type="button" class="icon-action btn-album-track-download" aria-label="Tải bài hát">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3m-12-5 4 4 4-4M12 15V3"/></svg>
      </button>`);
    const save = row.querySelector('.btn-album-track-fav');
    const download = row.querySelector('.btn-album-track-download');
    save.setAttribute('aria-pressed', String(this.isTrackFavorite(track)));
    save.onclick = async () => save.setAttribute('aria-pressed', String(await this.toggleFavorite(track, save)));
    download.onclick = () => this.downloadTrack(track, download);
    return row;
  }

  renderAlbumTracklist(tracks) {
    document.getElementById('album-detail-tracks-list').replaceChildren(...tracks.map((track, index) =>
      this.createSongRow(track, () => this.startCollection(tracks, index), index + 1)));
  }

  albumKey(album) {
    return [album.title, album.artist].map(value => (value || '').trim().toLowerCase()).join('|');
  }

  toggleAlbumFavorite(album) {
    if (!album) return;
    const key = this.albumKey(album);
    const favorites = this.getFavoriteAlbums();
    const index = favorites.findIndex(item => this.albumKey(item) === key);
    const saved = index === -1;
    if (saved) favorites.unshift(album);
    else favorites.splice(index, 1);
    try {
      localStorage.setItem(this.getFavoriteAlbumsStorageKey(), JSON.stringify(favorites));
    } catch {
      this.showToast('Không lưu được thay đổi trên thiết bị này.', 'error');
      return;
    }
    if (this.currentUser?.id) {
      fetch('api/endpoints/playlists.php?action=album_favorite_toggle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user_id: this.currentUser.id, album_id: album.id || 0, title: album.title,
          artist: album.artist, cover: album.cover || album.cover_url || '',
          year: album.year || '', badge: album.badge || ''
        })
      }).catch(() => {});
    }
    for (const button of document.querySelectorAll('.album-save')) {
      if (button.dataset.albumKey === key) button.setAttribute('aria-pressed', String(saved));
    }
    if (this.currentAlbum) this.updateAlbumFavoriteUI(this.currentAlbum);
    this.updateFeaturedSaveButton();
    if (this.currentView === 'favorites' && !saved) {
      this.renderSavedAlbums(favorites);
    }
    this.showToast(saved ? 'Đã lưu album' : 'Đã bỏ lưu album');
  }

  updateAlbumFavoriteUI(album) {
    const saved = this.isAlbumFavorited(album);
    document.getElementById('btn-album-detail-fav').setAttribute('aria-pressed', String(saved));
    document.getElementById('album-detail-fav-text').textContent = saved ? 'Đã lưu' : 'Lưu album';
  }

  async playAlbumDirect(query) {
    if (!query) return;
    const request = this.albumPlaybackRequest = {};
    try {
      const tracks = await this.getAlbumTracks(query);
      if (this.albumPlaybackRequest !== request) return;
      if (tracks.length) this.startCollection(tracks);
      else this.showToast('Chưa có bài hát trong album này.');
    } catch {
      if (this.albumPlaybackRequest === request) this.showToast('Không tải được album.', 'error');
    }
  }

  // Toggle favorite helper for cards & rows (MySQL + LocalStorage Sync)
  async toggleFavorite(track, btn) {
    if (!track || (!track.title && !track.youtube_id)) return false;
    const trId = track.db_id || track.id || '';
    const ytId = track.youtube_id || (typeof trId === 'string' && trId.startsWith('yt_') && trId.length > 3 ? trId.substring(3) : '');
    const title = (track.title || '').trim();
    const artist = (track.artist || 'Nghệ sĩ').trim();
    const coverUrl = track.cover_url || track.cover || (ytId ? `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg` : '');
    const duration = track.duration || 0;

    // Reject dummy/corrupted tracks
    if (!ytId && (!title || title === 'Bài hát')) {
      return false;
    }

    let isFavResult = false;
    let apiSuccess = false;

    // 1. If logged in, sync with MySQL / Vercel database & Firebase Cloud
    const cloudUid = this.getCloudUid();
    if (this.currentUser || cloudUid) {
      const uidParam = cloudUid || this.currentUser?.id || this.currentUser?.email || '';
      try {
        const queryParams = new URLSearchParams({
          action: 'favorite_toggle',
          user_id: String(uidParam),
          track_id: String(trId || ''),
          youtube_id: String(ytId || ''),
          title: String(title || ''),
          artist: String(artist || ''),
          cover_url: String(coverUrl || ''),
          duration: String(duration || 0)
        }).toString();

        const res = await fetch(`api/endpoints/playlists.php?${queryParams}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({
            user_id: uidParam,
            track_id: trId,
            youtube_id: ytId,
            source_type: track.source_type || (track.audio_url ? 'stream' : track.youtube_id ? 'youtube' : 'database'),
            audio_url: track.audio_url || '',
            title: title,
            artist: artist,
            cover_url: coverUrl,
            duration: duration
          })
        });
        const result = await res.json();
        if (result && result.success) {
          isFavResult = result.is_favorite;
          apiSuccess = true;
          if (result.track_id && result.track_id !== 'yt_') {
            track.db_id = result.track_id;
          }
          if (this.syncStats && Array.isArray(this.syncStats.favorites) && track.db_id) {
            if (isFavResult) {
              if (!this.syncStats.favorites.includes(Number(track.db_id))) {
                this.syncStats.favorites.push(Number(track.db_id));
              }
            } else {
              this.syncStats.favorites = this.syncStats.favorites.filter(id => id !== Number(track.db_id));
            }
          }
        }
      } catch (err) {}

      // 1.1 Cloud Firestore sync (real-time cross-device)
      if (window.__firebaseService && cloudUid) {
        try {
          const fbRes = await window.__firebaseService.toggleFavorite(cloudUid, {
            id: track.db_id || trId || ('yt_' + ytId),
            db_id: track.db_id,
            youtube_id: ytId,
            source_type: track.source_type || (track.audio_url ? 'stream' : track.youtube_id ? 'youtube' : 'database'),
            audio_url: track.audio_url || '',
            title: title,
            artist: artist,
            cover_url: coverUrl,
            duration: duration,
            format: track.format || (track.youtube_id ? 'YouTube' : 'Audio'),
            favorited_at: new Date().toISOString(),
            favoritedAt: Date.now()
          });
          if (fbRes && typeof fbRes.isFavorite === 'boolean') {
            isFavResult = fbRes.isFavorite;
            apiSuccess = true;
          }
        } catch (fbErr) {
          console.warn('[CloudSync] Firebase favorite notice:', fbErr);
        }
      }
    }

    // 2. Synchronize with LocalStorage for current user / guest & Purge corrupted tracks
    const favKey = this.getFavoritesStorageKey();
    try {
      let localFavs = JSON.parse(localStorage.getItem(favKey) || '[]');
      // Clean corrupted tracks
      localFavs = localFavs.filter(f => f && f.title && f.title !== 'Bài hát' && (f.youtube_id || (f.id && f.id !== 'yt_')));

      const existsIdx = localFavs.findIndex(f => this.trackKey(f) === this.trackKey(track));
      const validTrackId = (track.db_id && track.db_id !== 'yt_') ? track.db_id : (trId && trId !== 'yt_' ? trId : ('yt_' + ytId));

      if (apiSuccess) {
        if (isFavResult) {
          if (existsIdx === -1) {
            localFavs.unshift({
              id: validTrackId,
              db_id: track.db_id,
              youtube_id: ytId,
              source_type: track.source_type || (track.audio_url ? 'stream' : track.youtube_id ? 'youtube' : 'database'),
              audio_url: track.audio_url || '',
              title: title,
              artist: artist,
              cover_url: coverUrl,
              duration: duration,
              format: track.format || (track.youtube_id ? 'YouTube' : 'Audio'),
              favorited_at: new Date().toISOString(),
              favoritedAt: Date.now()
            });
          }
        } else {
          if (existsIdx > -1) {
            localFavs.splice(existsIdx, 1);
          }
        }
      } else {
        // Guest mode or offline: local toggle
        if (existsIdx > -1) {
          localFavs.splice(existsIdx, 1);
          isFavResult = false;
        } else {
          localFavs.unshift({
            id: validTrackId,
            db_id: track.db_id,
            youtube_id: ytId,
            source_type: track.source_type || (track.audio_url ? 'stream' : track.youtube_id ? 'youtube' : 'database'),
            audio_url: track.audio_url || '',
            title: title,
            artist: artist,
            cover_url: coverUrl,
            duration: duration,
            format: track.format || (track.youtube_id ? 'YouTube' : 'Audio'),
            favorited_at: new Date().toISOString(),
            favoritedAt: Date.now()
          });
          isFavResult = true;
        }
      }
      localStorage.setItem(favKey, JSON.stringify(localFavs));
      this.currentFavoritesList = localFavs;
    } catch (e) {}

    // 3. Update button appearance if it's a row/card heart
    if (btn && btn.id !== 'btn-favorite' && btn.id !== 'mobile-mini-fav-btn' && btn.id !== 'mobile-drawer-fav-btn') {
      btn.classList.toggle('text-red-500', isFavResult);
      btn.classList.toggle('text-pink-500', isFavResult);
      btn.classList.toggle('text-gray-400', !isFavResult);
    }

    // 4. Update all footer player controller favorite buttons (desktop + mobile mini + mobile drawer)
    this.updateControllerFavoriteUI();

    // 5. User feedback
    this.showToast(isFavResult ? 'Đã thêm vào Yêu thích' : 'Đã xóa khỏi danh sách yêu thích');

    // 6. If favorites view is currently open, refresh it
    const viewFav = document.getElementById('view-favorites');
    if (viewFav && !viewFav.classList.contains('hidden')) {
      this.loadFavoritesView(true);
    }

    return isFavResult;
  }


  showAuthMessage(id, msg, type) {
    const box = document.getElementById(id);
    if (!box) return;
    box.dataset.type = type;
    box.textContent = msg;
    box.classList.remove('hidden');
    box.scrollIntoView({ block: 'nearest' });
  }

  showInpageAlert(msg, type = 'error') {
    this.showAuthMessage('inpage-account-alert', msg, type);
  }

  clearInpageAlert() {
    document.getElementById('inpage-account-alert')?.classList.add('hidden');
  }

  showGoogleModalAlert(msg, type = 'error') {
    this.showAuthMessage('google-modal-alert', msg, type);
  }

  renderInpageAccountView() {
    const loggedInView = document.getElementById('inpage-logged-in-view');
    const loggedOutView = document.getElementById('inpage-logged-out-view');
    if (!loggedInView || !loggedOutView) return;

    if (this.currentUser) {
      loggedInView.classList.remove('hidden');
      loggedOutView.classList.add('hidden');

      // Overview Header
      const nameEl = document.getElementById('inpage-display-name-text');
      const roleEl = document.getElementById('inpage-role-badge');
      const emailEl = document.getElementById('inpage-email-text');
      const avatarEl = document.getElementById('inpage-avatar-preview');
      const googlePill = document.getElementById('inpage-google-pill');

      if (nameEl) nameEl.textContent = this.currentUser.display_name || this.currentUser.username;
      if (roleEl) roleEl.textContent = this.currentUser.role || 'Tài khoản';
      if (emailEl) emailEl.textContent = this.currentUser.email || 'Chưa cập nhật email';
      if (avatarEl) avatarEl.src = this.currentUser.google_picture || this.currentUser.avatar_url || 'assets/images/avatar.svg';

      // Inputs
      const inputName = document.getElementById('inpage-input-display-name');
      const inputEmail = document.getElementById('inpage-input-email');
      const inputAvatar = document.getElementById('inpage-input-avatar-url');
      if (inputName) inputName.value = this.currentUser.display_name || '';
      if (inputEmail) inputEmail.value = this.currentUser.email || '';
      if (inputAvatar) inputAvatar.value = this.currentUser.avatar_url || '';

      // Google Box
      const boxConnected = document.getElementById('inpage-google-connected-box');
      const boxUnlinked = document.getElementById('inpage-google-unlinked-box');
      const linkedEmail = document.getElementById('inpage-linked-google-email');
      const syncTime = document.getElementById('inpage-sync-last-time');

      if (this.currentUser.google_id) {
        if (googlePill) googlePill.classList.remove('hidden');
        if (boxConnected) boxConnected.classList.remove('hidden');
        if (boxUnlinked) boxUnlinked.classList.add('hidden');
        if (linkedEmail) linkedEmail.textContent = this.currentUser.email || 'Tài khoản Google đã kết nối';
        if (syncTime) syncTime.textContent = this.currentUser.synced_at || 'Vừa xong';
      } else {
        if (googlePill) googlePill.classList.add('hidden');
        if (boxConnected) boxConnected.classList.add('hidden');
        if (boxUnlinked) boxUnlinked.classList.remove('hidden');
      }

      // Live Stats from Database
      if (this.syncStats) {
        const f = document.getElementById('inpage-stat-favs');
        const p = document.getElementById('inpage-stat-playlists');
        const t = document.getElementById('inpage-stat-tracks');
        if (f) f.textContent = this.syncStats.favorites_count || 0;
        if (p) p.textContent = this.syncStats.playlists_count || 0;
        if (t) t.textContent = this.syncStats.synced_tracks_count || 0;
      }
    } else {
      loggedInView.classList.add('hidden');
      loggedOutView.classList.remove('hidden');
    }
  }

// --- DYNAMIC PLAYLISTS & CRUD MANAGEMENT ---
  bindPlaylistActions() {
    // 1. Button Thêm Playlist (+) Desktop & Mobile
    const btnAdd = document.getElementById('btn-playlist-add');
    const btnMobileAdd = document.getElementById('btn-mobile-playlist-add');
    const modalCreate = document.getElementById('modal-playlist-create');
    const btnCloseCreate = document.getElementById('btn-close-playlist-create');
    const btnCancelCreate = document.getElementById('btn-cancel-playlist-create');
    const formCreate = document.getElementById('form-playlist-create');

    const openCreateModal = () => {
      document.getElementById('input-create-pl-name').value = '';
      document.getElementById('input-create-pl-desc').value = '';
      document.getElementById('input-create-pl-cover').value = '';
      this.clearModalAlert('alert-playlist-create');
      if (modalCreate) modalCreate.classList.remove('hidden');
      setTimeout(() => document.getElementById('input-create-pl-name')?.focus(), 50);
    };

    if (btnAdd && modalCreate) {
      btnAdd.addEventListener('click', openCreateModal);
    }
    if (btnMobileAdd && modalCreate) {
      btnMobileAdd.addEventListener('click', () => {
        const offcanvasEl = document.getElementById('mobile-nav-offcanvas');
        if (offcanvasEl && window.bootstrap) {
          const inst = bootstrap.Offcanvas.getInstance(offcanvasEl);
          if (inst) inst.hide();
        }
        openCreateModal();
      });
    }

    const closeCreateModal = () => {
      if (modalCreate) modalCreate.classList.add('hidden');
    };
    if (btnCloseCreate) btnCloseCreate.addEventListener('click', closeCreateModal);
    if (btnCancelCreate) btnCancelCreate.addEventListener('click', closeCreateModal);

    if (formCreate) {
      formCreate.addEventListener('submit', async (e) => {
        e.preventDefault();
        const name = document.getElementById('input-create-pl-name')?.value.trim();
        const description = document.getElementById('input-create-pl-desc')?.value.trim();
        const cover_url = document.getElementById('input-create-pl-cover')?.value.trim();

        if (!name) {
          return this.showModalAlert('alert-playlist-create', 'Vui lòng nhập tên playlist!');
        }

        const cloudUid = (typeof this.getCloudUid === 'function') ? this.getCloudUid() : null;
        const uidParam = cloudUid || this.currentUser?.id || this.currentUser?.email || '';

        // Prepare local playlist object for immediate optimistic display
        const tempId = 'pl_' + Date.now();
        const newLocalPl = {
          id: tempId,
          uuid: tempId,
          name: name,
          description: description || '',
          cover_url: cover_url || 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=300',
          total_tracks: 0,
          tracks_count: 0,
          created_at: new Date().toISOString(),
          is_public: 1
        };

        // Save to localStorage immediately so guests & offline users never lose it
        try {
          const localList = JSON.parse(localStorage.getItem('minhduc_local_playlists') || '[]');
          localList.unshift(newLocalPl);
          localStorage.setItem('minhduc_local_playlists', JSON.stringify(localList));
        } catch (e) {}

        let createdServerId = null;

        try {
          const apiUrl = 'api/endpoints/playlists.php?action=playlist_create';
          const res = await fetch(apiUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              name,
              description,
              cover_url,
              user_id: uidParam,
              owner_uid: cloudUid || uidParam
            })
          });
          const result = await res.json();
          if (result && result.success) {
            createdServerId = result.id;
            newLocalPl.id = result.id;
            newLocalPl.uuid = result.uuid || result.id;
            try {
              const localList = JSON.parse(localStorage.getItem('minhduc_local_playlists') || '[]');
              if (localList.length > 0 && localList[0].name === name) {
                localList[0].id = result.id;
                localList[0].uuid = result.uuid || result.id;
                localStorage.setItem('minhduc_local_playlists', JSON.stringify(localList));
              }
            } catch (e) {}
          }
        } catch (err) {
          console.warn('[Playlist Create] Server sync failed, retained in local storage:', err);
        }

        // Sync to Firebase if available
        if (window.__firebaseService && cloudUid) {
          try {
            await window.__firebaseService.createPlaylist(cloudUid, {
              name,
              description,
              coverUrl: cover_url || '',
              tracks: []
            });
          } catch (e) {}
        }

        // If this playlist was triggered from "Add to Playlist" modal with a pending track:
        if (this.pendingTrackForNewPlaylist) {
          const tr = this.pendingTrackForNewPlaylist;
          this.pendingTrackForNewPlaylist = null;
          const targetPlId = createdServerId || tempId;
          try {
            await fetch('api/endpoints/tracks.php?action=add_to_playlist', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                playlist_id: targetPlId,
                track_id: tr.db_id || tr.id,
                youtube_id: tr.youtube_id,
                source_type: tr.source_type,
                audio_url: tr.audio_url,
                title: tr.title,
                artist: tr.artist,
                cover_url: tr.cover_url,
                duration: tr.duration
              })
            });
          } catch (e) {}
        }

        closeCreateModal();
        await this.loadSidebarPlaylists();
        if (typeof this.showToast === 'function') {
          this.showToast(`Đã tạo playlist "${name}" thành công!`, 'success');
        } else {
          this.showInpageAlert('Tạo playlist mới thành công!', 'success');
        }
      });
    }

    // 2. Button Quản lý / Sửa Playlist (✏️)
    const btnManage = document.getElementById('btn-playlist-manage');
    const editBadge = document.getElementById('playlist-edit-mode-badge');

    if (btnManage) {
      btnManage.addEventListener('click', () => {
        this.isPlaylistEditMode = !this.isPlaylistEditMode;

        btnManage.setAttribute('aria-pressed', String(this.isPlaylistEditMode));
        btnManage.title = this.isPlaylistEditMode ? 'Hoàn tất' : 'Sửa playlist';
        if (editBadge) editBadge.classList.toggle('hidden', !this.isPlaylistEditMode);
        this.renderSidebarPlaylists();
      });
    }

    // 3. Modal Sửa Playlist
    const modalEdit = document.getElementById('modal-playlist-edit');
    const btnCloseEdit = document.getElementById('btn-close-playlist-edit');
    const btnCancelEdit = document.getElementById('btn-cancel-playlist-edit');
    const formEdit = document.getElementById('form-playlist-edit');

    const closeEditModal = () => {
      if (modalEdit) modalEdit.classList.add('hidden');
    };
    if (btnCloseEdit) btnCloseEdit.addEventListener('click', closeEditModal);
    if (btnCancelEdit) btnCancelEdit.addEventListener('click', closeEditModal);

    if (formEdit) {
      formEdit.addEventListener('submit', async (e) => {
        e.preventDefault();
        const id = document.getElementById('input-edit-pl-id')?.value;
        const name = document.getElementById('input-edit-pl-name')?.value.trim();
        const description = document.getElementById('input-edit-pl-desc')?.value.trim();
        const cover_url = document.getElementById('input-edit-pl-cover')?.value.trim();

        if (!name) {
          return this.showModalAlert('alert-playlist-edit', 'Tên playlist không được để trống!');
        }

        try {
          const apiUrl = 'api/endpoints/playlists.php?action=playlist_update';
          const res = await fetch(apiUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id, name, description, cover_url })
          });
          const result = await res.json();
          if (result && result.success) {
            closeEditModal();
            this.loadSidebarPlaylists();
            if (typeof this.showToast === 'function') {
              this.showToast(`Đã cập nhật playlist "${name}" thành công!`, 'success');
            } else {
              this.showInpageAlert('Cập nhật playlist thành công!', 'success');
            }
          } else {
            this.showModalAlert('alert-playlist-edit', (result && result.message) || 'Lỗi cập nhật!');
          }
        } catch (err) {
          this.showModalAlert('alert-playlist-edit', 'Lỗi kết nối máy chủ!');
        }
      });
    }

    // 4. Modal Xác nhận Xóa Playlist
    const modalDelete = document.getElementById('modal-playlist-delete-confirm');
    const btnCancelDelete = document.getElementById('btn-cancel-playlist-delete');
    const btnConfirmDelete = document.getElementById('btn-confirm-playlist-delete');

    const closeDeleteModal = () => {
      if (modalDelete) modalDelete.classList.add('hidden');
      this.pendingDeletePlaylist = null;
    };
    if (btnCancelDelete) btnCancelDelete.addEventListener('click', closeDeleteModal);

    if (btnConfirmDelete) {
      btnConfirmDelete.addEventListener('click', async () => {
        if (!this.pendingDeletePlaylist) return;
        const pl = this.pendingDeletePlaylist;
        const plId = pl.id;
        const plName = pl.name || 'Playlist';
        const cloudUid = this.getCloudUid();
        const uidParam = cloudUid || this.currentUser?.id || this.currentUser?.email || '';

        // 1. Clean from LocalStorage immediately
        try {
          let localPlaylists = JSON.parse(localStorage.getItem('minhduc_local_playlists') || '[]');
          localPlaylists = localPlaylists.filter(p => String(p.id) !== String(plId) && p.name !== plName);
          localStorage.setItem('minhduc_local_playlists', JSON.stringify(localPlaylists));
        } catch(e) {}

        // 2. Delete from Firebase Client SDK
        if (window.__firebaseService) {
          try {
            if (typeof window.__firebaseService.deletePlaylist === 'function') {
              await window.__firebaseService.deletePlaylist(cloudUid, plId, plName);
            }
          } catch (fbErr) {
            console.warn('[Firebase] deletePlaylist error:', fbErr);
          }
        }

        // 3. Delete from Backend (PHP MySQL / Vercel API)
        try {
          const apiUrl = `api/endpoints/playlists.php?action=playlist_delete&user_id=${encodeURIComponent(uidParam)}&id=${encodeURIComponent(plId)}&name=${encodeURIComponent(plName)}`;
          await fetch(apiUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({ id: plId, uuid: pl.uuid || pl.id, name: plName, user_id: uidParam })
          });
        } catch (err) {}

        // 4. Update UI immediately
        closeDeleteModal();
        this.currentPlaylists = (this.currentPlaylists || []).filter(p => String(p.id) !== String(plId) && p.name !== plName);
        this.renderSidebarPlaylists();
        if (typeof this.showToast === 'function') {
          this.showToast(`Đã xóa playlist "${plName}" thành công!`, 'success');
        } else {
          this.showInpageAlert(`Đã xóa playlist "${plName}" thành công!`, 'success');
        }
      });
    }
  }

  showModalAlert(elemId, msg, type = 'error') {
    const box = document.getElementById(elemId);
    if (!box) return;
    box.className = type === 'success'
      ? 'mb-3 p-2.5 rounded-lg text-xs font-silkscreen border bg-emerald-950/70 text-emerald-300 border-emerald-800/80 shadow-md'
      : 'mb-3 p-2.5 rounded-lg text-xs font-silkscreen border bg-red-950/70 text-red-300 border-red-800/80 shadow-md';
    box.textContent = msg;
    box.classList.remove('hidden');
  }

  clearModalAlert(elemId) {
    const box = document.getElementById(elemId);
    if (box) box.classList.add('hidden');
  }

  async loadSidebarPlaylists() {
    try {
      const isGuest = !this.currentUser || this.currentUser.role === 'GUEST' || this.currentUser.is_guest;
      let serverPlaylists = [];

      const cloudUid = this.getCloudUid();
      const uidParam = cloudUid || this.currentUser?.id || this.currentUser?.email || '';
      if (!isGuest && (this.currentUser || cloudUid)) {
        const apiUrl = `api/endpoints/playlists.php?action=playlists_list&user_id=${encodeURIComponent(uidParam)}`;
        try {
          const res = await fetch(apiUrl);
          const data = await res.json();
          if (data && data.success && Array.isArray(data.playlists) && data.playlists.length > 0) {
            serverPlaylists = data.playlists;
          }
        } catch(e) {}

        if (serverPlaylists.length === 0 && window.__firebaseService && cloudUid) {
          try {
            const fbPlaylists = await window.__firebaseService.getUserPlaylists(cloudUid);
            if (fbPlaylists && fbPlaylists.length > 0) {
              serverPlaylists = fbPlaylists;
            }
          } catch(e) {}
        }
      }

      // Guest or fallback local playlists
      let localPlaylists = [];
      try {
        localPlaylists = JSON.parse(localStorage.getItem('minhduc_local_playlists') || '[]');
      } catch(e) {}

      const existingNames = new Set(serverPlaylists.map(p => (p.name || '').toLowerCase()));
      const filteredLocal = localPlaylists.filter(lp => !existingNames.has((lp.name || '').toLowerCase()));

      this.currentPlaylists = isGuest ? filteredLocal : [...filteredLocal, ...serverPlaylists];
      this.renderSidebarPlaylists();
    } catch (err) {
      console.warn('Error loading playlists:', err);
    }
  }

  renderSidebarPlaylists() {
    const desktopContainer = document.getElementById('sidebar-playlists-container');
    const mobileContainer = document.getElementById('mobile-sidebar-playlists');
    const containers = [
      { el: desktopContainer, isMobile: false },
      { el: mobileContainer, isMobile: true }
    ].filter(c => c.el !== null);

    if (containers.length === 0) return;

    containers.forEach(({ el: container, isMobile }) => {
      container.innerHTML = '';

      if (!this.currentPlaylists || this.currentPlaylists.length === 0) {
        const empty = document.createElement('div');
        empty.className = 'sidebar-empty-playlist';
        empty.innerHTML = `
          <button type="button" class="btn-sidebar-create-empty">
            <svg aria-hidden="true" width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.7" stroke-linecap="round">
              <path d="M3 5h15M3 11h10M3 17h6m4 0h8m-4-4v8"/>
            </svg>
            Tạo playlist
          </button>
        `;
        const btnFirst = empty.querySelector('.btn-sidebar-create-empty');
        if (btnFirst) {
          btnFirst.addEventListener('click', () => {
            if (isMobile) {
              const offcanvasEl = document.getElementById('mobile-nav-offcanvas');
              if (offcanvasEl && window.bootstrap) {
                const inst = bootstrap.Offcanvas.getInstance(offcanvasEl);
                if (inst) inst.hide();
              }
            }
            const btnAdd = document.getElementById('btn-playlist-add');
            if (btnAdd) {
              btnAdd.click();
            } else {
              const btnMobileAdd = document.getElementById('btn-mobile-playlist-add');
              if (btnMobileAdd) btnMobileAdd.click();
            }
          });
        }
        container.appendChild(empty);
        return;
      }

      this.currentPlaylists.forEach((pl) => {
        if (!this.isPlaylistEditMode) {
          // Normal View: Click to expand playlist detail view (Bung ra chi tiết playlist)
          const item = document.createElement('button');
          item.type = 'button';
          item.className = 'playlist-link';
          item.setAttribute('data-playlist-id', pl.id);
          if (this.isShowingPlaylistDetail && this.currentPlaylistDetail && String(this.currentPlaylistDetail.id) === String(pl.id)) {
            item.setAttribute('aria-current', 'page');
          }
          item.title = pl.description ? `${pl.name} - ${pl.description}` : pl.name;
          item.innerHTML = `
            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.7" stroke-linecap="round">
              <path d="M3 5h12M3 11h9M3 17h5m10 0V6l3 1"/>
              <ellipse cx="15" cy="17" rx="3" ry="2.5"/>
            </svg>
            <span class="truncate">${this.escapeHtml(pl.name)}</span>
            <span>${Number(pl.total_tracks) || 0}</span>
          `;
          item.addEventListener('click', () => {
            if (isMobile) {
              const offcanvasEl = document.getElementById('mobile-nav-offcanvas');
              if (offcanvasEl && window.bootstrap) {
                const inst = bootstrap.Offcanvas.getInstance(offcanvasEl);
                if (inst) inst.hide();
              }
            }
            this.openPlaylistDetail(pl);
          });
          container.appendChild(item);
        } else {
          // Edit Mode: Shows Edit and Delete Buttons
          const item = document.createElement('div');
          item.className = 'flex items-center justify-between px-2 py-1.5 rounded-lg bg-surface-container-high/50 border border-outline-variant/30 text-[12px] group gap-1 transition-colors';
          
          const isCurated = !!pl.is_curated;
          item.innerHTML = `
            <span class="truncate font-medium text-on-surface flex-1 text-[11px]" title="${this.escapeHtml(pl.name)}">
              ${this.escapeHtml(pl.name)}
            </span>
            <div class="flex items-center gap-1 shrink-0">
              ${isCurated ? `
                <span class="text-[8px] font-mono px-1.5 py-0.5 rounded bg-secondary/10 text-secondary border border-secondary/30">MẶC ĐỊNH</span>
              ` : `
                <!-- Nút sửa -->
                <button type="button" class="btn-pl-edit w-5 h-5 flex items-center justify-center rounded bg-primary/20 hover:bg-primary/40 text-primary border border-primary/40 transition-colors cursor-pointer" title="Chỉnh sửa playlist này">
                  <svg class="w-3 h-3 pointer-events-none" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                  </svg>
                </button>
                <!-- Nút xóa -->
                <button type="button" class="btn-pl-delete w-5 h-5 flex items-center justify-center rounded bg-red-950/50 hover:bg-red-900 text-red-400 border border-red-800/50 transition-colors cursor-pointer" title="Xóa playlist này">
                  <svg class="w-3 h-3 pointer-events-none" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                </button>
              `}
            </div>
          `;

          if (!isCurated) {
            // Bind Sửa
            const editBtn = item.querySelector('.btn-pl-edit');
            if (editBtn) {
              editBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                if (isMobile) {
                  const offcanvasEl = document.getElementById('mobile-nav-offcanvas');
                  if (offcanvasEl && window.bootstrap) {
                    const inst = bootstrap.Offcanvas.getInstance(offcanvasEl);
                    if (inst) inst.hide();
                  }
                }
                this.openEditPlaylistModal(pl);
              });
            }

            // Bind Xóa
            const delBtn = item.querySelector('.btn-pl-delete');
            if (delBtn) {
              delBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                if (isMobile) {
                  const offcanvasEl = document.getElementById('mobile-nav-offcanvas');
                  if (offcanvasEl && window.bootstrap) {
                    const inst = bootstrap.Offcanvas.getInstance(offcanvasEl);
                    if (inst) inst.hide();
                  }
                }
                this.openDeletePlaylistModal(pl);
              });
            }
          }

          container.appendChild(item);
        }
      });
    });
  }

  openEditPlaylistModal(pl) {
    const offcanvasEl = document.getElementById('mobile-nav-offcanvas');
    if (offcanvasEl && window.bootstrap) {
      const inst = bootstrap.Offcanvas.getInstance(offcanvasEl);
      if (inst) inst.hide();
    }
    const modal = document.getElementById('modal-playlist-edit');
    if (!modal) return;
    document.getElementById('input-edit-pl-id').value = pl.id;
    document.getElementById('input-edit-pl-name').value = pl.name || '';
    document.getElementById('input-edit-pl-desc').value = pl.description || '';
    document.getElementById('input-edit-pl-cover').value = pl.cover_url || '';
    this.clearModalAlert('alert-playlist-edit');
    modal.classList.remove('hidden');
    document.getElementById('input-edit-pl-name').focus();
  }

  openDeletePlaylistModal(pl) {
    const offcanvasEl = document.getElementById('mobile-nav-offcanvas');
    if (offcanvasEl && window.bootstrap) {
      const inst = bootstrap.Offcanvas.getInstance(offcanvasEl);
      if (inst) inst.hide();
    }
    const modal = document.getElementById('modal-playlist-delete-confirm');
    if (!modal) return;
    this.pendingDeletePlaylist = pl;
    const nameEl = document.getElementById('delete-confirm-pl-name');
    if (nameEl) nameEl.textContent = pl.name;
    modal.classList.remove('hidden');
  }

  escapeHtml(str) {
    if (!str) return '';
    return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#039;');
  }

  async playPlaylistTracks(playlistId, playlistName) {
    const request = this.albumPlaybackRequest = {};
    try {
      const apiUrl = `api/endpoints/playlists.php?action=playlist_tracks&id=${playlistId}`;
      let tracks = [];
      try {
        const res = await fetch(apiUrl);
        const data = await res.json();
        if (data && data.success && Array.isArray(data.tracks) && data.tracks.length > 0) {
          tracks = data.tracks;
        }
      } catch (e) {}

      // Fallback for Vercel / serverless environment
      if (tracks.length === 0) {
        try {
          const fbUrl = `api/tracks?action=album_tracks&query=${encodeURIComponent(playlistName)}`;
          const fbRes = await fetch(fbUrl);
          const fbData = await fbRes.json();
          if (fbData && fbData.success && Array.isArray(fbData.tracks) && fbData.tracks.length > 0) {
            tracks = fbData.tracks;
          }
        } catch (e2) {}
      }

      if (this.albumPlaybackRequest !== request) return;
      if (tracks.length > 0) {
        this.queue = tracks;
        this.queueIndex = 0;
        this.loadTrack(this.queue[0], true);
        this.switchView('home');
        if (typeof this.showToast === 'function') {
          this.showToast(`▶ Đang phát "${playlistName}" (${tracks.length} bài hát)`, 'success');
        }
      } else {
        if (typeof this.showToast === 'function') {
          this.showToast(`Playlist "${playlistName}" hiện chưa có bài hát nào!`, 'info');
        }
      }
    } catch (err) {
      console.warn('Error playing playlist:', err);
    }
  }

  async playFavorites() {
    const request = this.albumPlaybackRequest = {};
    try {
      const userParam = (this.currentUser && this.currentUser.id) ? `?action=favorites_list&user_id=${this.currentUser.id}` : '?action=favorites_list';
      const res = await fetch(`api/endpoints/playlists.php${userParam}`);
      const data = await res.json();
      if (data.success && data.favorites && data.favorites.length > 0) {
        if (this.albumPlaybackRequest !== request) return;
        this.queue = data.favorites;
        this.queueIndex = 0;
        this.loadTrack(this.queue[0], true);
        this.switchView('home');
      }
    } catch (err) {
      console.log('Error playing favorites:', err);
    }
  }

  // 9. Auth, Real Google Login & YouTube Music Sync
  bindAuth() {
    const sidebarProfileBtn = document.getElementById('sidebar-user-profile-btn');
    const headerProfileBtn = document.getElementById('header-user-profile-btn');
    const btnBackHome = document.getElementById('btn-account-back-home');
    const navHome = document.getElementById('nav-btn-home');
    const navFavorites = document.getElementById('sidebar-nav-favorites');

    const googleModal = document.getElementById('google-signin-modal');
    const btnCloseGoogleModal = document.getElementById('btn-close-google-modal');
    const formRealGoogle = document.getElementById('form-real-google-login');

    const openAccountView = () => this.switchView('account');
    const openHomeView = () => this.switchView('home');

    if (sidebarProfileBtn) sidebarProfileBtn.addEventListener('click', openAccountView);
    if (headerProfileBtn) headerProfileBtn.addEventListener('click', openAccountView);
    if (btnBackHome) btnBackHome.addEventListener('click', openHomeView);
    // Navigation is handled uniformly by bindSidebarNavigation()

    // --- Google Modal Dialog Controls ---
    const openGoogleModal = () => {
      if (googleModal) {
        const alertEl = document.getElementById('google-modal-alert');
        if (alertEl) alertEl.classList.add('hidden');
        googleModal.showModal();
        this.initGoogleGsi();
      }
    };

    const closeGoogleModal = () => {
      googleModal?.close();
    };

    if (btnCloseGoogleModal) btnCloseGoogleModal.addEventListener('click', closeGoogleModal);
    if (googleModal) {
      googleModal.addEventListener('click', (e) => {
        if (e.target === googleModal) closeGoogleModal();
      });
    }

    // Trigger Google Modal Dialog when clicking "Đăng nhập với Google"
    const btnInpageGoogleLogin = document.getElementById('inpage-btn-google-login');
    if (btnInpageGoogleLogin) {
      btnInpageGoogleLogin.addEventListener('click', openGoogleModal);
    }

    const btnInpageLinkGoogle = document.getElementById('inpage-btn-link-google-now');
    if (btnInpageLinkGoogle) {
      btnInpageLinkGoogle.addEventListener('click', openGoogleModal);
    }

    const btnFirebaseGoogleAuth = document.getElementById('btn-firebase-google-auth');
    if (btnFirebaseGoogleAuth) {
      btnFirebaseGoogleAuth.addEventListener('click', async () => {
        await this.startUnifiedGoogleLoginWithYouTubeSync();
      });
    }

    this.initGoogleGsi();

    // --- Submit Real Google Account Form ---
    if (formRealGoogle) {
      formRealGoogle.addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = document.getElementById('input-real-google-email')?.value.trim();
        const name = document.getElementById('input-real-google-name')?.value.trim();
        if (!email || !email.includes('@')) {
          this.showGoogleModalAlert('Nhập địa chỉ email Google hợp lệ');
          return;
        }
        await this.performGoogleLogin(email, name);
      });
    }

    // --- Tab Switching in In-Page Logged-In View ---
    const tabInfo = document.getElementById('inpage-tab-info');
    const tabGoogle = document.getElementById('inpage-tab-google');
    const tabPassword = document.getElementById('inpage-tab-password');

    const paneInfo = document.getElementById('inpage-pane-info');
    const paneGoogle = document.getElementById('inpage-pane-google');
    const panePassword = document.getElementById('inpage-pane-password');

    if (tabInfo && tabGoogle && tabPassword && paneInfo && paneGoogle && panePassword) {
      tabInfo.addEventListener('click', () => {
        tabInfo.className = 'py-2 rounded-lg bg-primary-container text-on-primary font-bold transition-colors shadow-sm';
        tabGoogle.className = 'py-2 rounded-lg text-gray-400 hover:text-white transition-colors';
        tabPassword.className = 'py-2 rounded-lg text-gray-400 hover:text-white transition-colors';
        paneInfo.classList.remove('hidden');
        paneGoogle.classList.add('hidden');
        panePassword.classList.add('hidden');
        this.clearInpageAlert();
      });

      tabGoogle.addEventListener('click', () => {
        tabGoogle.className = 'py-2 rounded-lg bg-secondary-container text-on-secondary font-bold transition-colors shadow-sm';
        tabInfo.className = 'py-2 rounded-lg text-gray-400 hover:text-white transition-colors';
        tabPassword.className = 'py-2 rounded-lg text-gray-400 hover:text-white transition-colors';
        paneGoogle.classList.remove('hidden');
        paneInfo.classList.add('hidden');
        panePassword.classList.add('hidden');
        this.clearInpageAlert();
      });

      tabPassword.addEventListener('click', () => {
        tabPassword.className = 'py-2 rounded-lg bg-primary-container text-on-primary font-bold transition-colors shadow-sm';
        tabInfo.className = 'py-2 rounded-lg text-gray-400 hover:text-white transition-colors';
        tabGoogle.className = 'py-2 rounded-lg text-gray-400 hover:text-white transition-colors';
        panePassword.classList.remove('hidden');
        paneInfo.classList.add('hidden');
        paneGoogle.classList.add('hidden');
        this.clearInpageAlert();
      });
    }

    // --- Form 1: Save Profile Info ---
    if (paneInfo) {
      paneInfo.addEventListener('submit', async (e) => {
        e.preventDefault();
        const display_name = document.getElementById('inpage-input-display-name')?.value.trim();
        const email = document.getElementById('inpage-input-email')?.value.trim();
        const avatar_url = document.getElementById('inpage-input-avatar-url')?.value.trim();

        if (!display_name) return this.showInpageAlert('Tên hiển thị không được để trống!');

        try {
          const res = await fetch('api/endpoints/auth.php?action=update_profile', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ display_name, email, avatar_url })
          });
          const result = await res.json();
          if (result.success) {
            this.currentUser = result.user;
            this.updateSidebarProfileUI();
            this.renderInpageAccountView();
            this.showInpageAlert('Cập nhật thông tin tài khoản thành công!', 'success');
          } else {
            this.showInpageAlert(result.message || 'Cập nhật thất bại!');
          }
        } catch (err) {
          this.showInpageAlert('Lỗi kết nối máy chủ!');
        }
      });
    }

    // --- Real YouTube Music Synchronization ---
    const btnSyncYouTube = document.getElementById('inpage-btn-sync-youtube-now');
    if (btnSyncYouTube) {
      btnSyncYouTube.addEventListener('click', async () => {
        this.showInpageAlert('Đang kết nối YouTube Music và đồng bộ hóa thư viện âm nhạc thật...', 'success');
        try {
          const res = await fetch('api/endpoints/auth.php?action=sync_youtube', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' }
          });
          const result = await res.json();
          if (result.success) {
            this.syncStats = result.sync_stats;
            if (this.currentUser) this.currentUser.synced_at = result.synced_at;
            this.renderInpageAccountView();
            this.loadSidebarPlaylists();
            this.showInpageAlert(result.message, 'success');
          } else {
            this.showInpageAlert(result.message || 'Đồng bộ thất bại!');
          }
        } catch (err) {
          this.showInpageAlert('Lỗi khi đồng bộ hóa YouTube Music!');
        }
      });
    }

    const btnUnlinkGoogle = document.getElementById('inpage-btn-unlink-google');
    if (btnUnlinkGoogle) {
      btnUnlinkGoogle.addEventListener('click', async () => {
        if (!confirm('Bạn có chắc chắn muốn hủy liên kết tài khoản Google?')) return;
        try {
          const res = await fetch('api/endpoints/auth.php?action=unlink_google', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' }
          });
          const result = await res.json();
          if (result.success) {
            this.currentUser = result.user;
            this.updateSidebarProfileUI();
            this.renderInpageAccountView();
            this.showInpageAlert('Đã hủy liên kết Google!', 'success');
          } else {
            this.showInpageAlert(result.message || 'Hủy liên kết thất bại!');
          }
        } catch (err) {
          this.showInpageAlert('Lỗi kết nối máy chủ!');
        }
      });
    }

    // --- Button Sync YouTube Music Now ---
    const btnSyncYt = document.getElementById('inpage-btn-sync-youtube-now');
    if (btnSyncYt) {
      btnSyncYt.addEventListener('click', async () => {
        btnSyncYt.disabled = true;
        btnSyncYt.classList.add('opacity-50');
        this.showInpageAlert('Đang làm mới & đồng bộ thư viện nhạc YouTube vào tài khoản Google...', 'success');
        try {
          const res = await fetch('api/endpoints/auth.php?action=sync_youtube', { method: 'POST' });
          const result = await res.json();
          if (result.success) {
            this.syncStats = result.sync_stats;
            const syncTime = document.getElementById('inpage-sync-last-time');
            if (syncTime) syncTime.textContent = result.synced_at || 'Vừa xong';
            this.renderInpageAccountView();
            this.loadSidebarPlaylists();
            this.loadFeaturedAlbums();
            if (typeof this.loadAlbumsView === 'function') this.loadAlbumsView(true);
            this.loadInitialFeed();
            this.showInpageAlert(result.message || 'Đã đồng bộ hóa kho nhạc Google thành công!', 'success');
          } else {
            this.showInpageAlert(result.message || 'Đồng bộ thất bại!');
          }
        } catch (e) {
          this.showInpageAlert('Lỗi kết nối máy chủ khi đồng bộ!');
        } finally {
          btnSyncYt.disabled = false;
          btnSyncYt.classList.remove('opacity-50');
        }
      });
    }

    // --- Form 3: Change Password ---
    if (panePassword) {
      panePassword.addEventListener('submit', async (e) => {
        e.preventDefault();
        const old_password = document.getElementById('inpage-pwd-old')?.value;
        const new_password = document.getElementById('inpage-pwd-new')?.value;
        const confirm_password = document.getElementById('inpage-pwd-confirm')?.value;

        if (!new_password || new_password.length < 6) {
          return this.showInpageAlert('Mật khẩu mới phải có tối thiểu 6 ký tự!');
        }
        if (new_password !== confirm_password) {
          return this.showInpageAlert('Mật khẩu xác nhận không khớp!');
        }

        try {
          const res = await fetch('api/endpoints/auth.php?action=change_password', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ old_password, new_password })
          });
          const result = await res.json();
          if (result.success) {
            document.getElementById('inpage-pwd-old').value = '';
            document.getElementById('inpage-pwd-new').value = '';
            document.getElementById('inpage-pwd-confirm').value = '';
            this.showInpageAlert('Đổi mật khẩu thành công! Hãy ghi nhớ mật khẩu mới của bạn.', 'success');
          } else {
            this.showInpageAlert(result.message || 'Đổi mật khẩu thất bại!');
          }
        } catch (err) {
          this.showInpageAlert('Lỗi khi đổi mật khẩu!');
        }
      });
    }

    // --- Logout Action ---
    const btnLogout = document.getElementById('inpage-btn-logout');
    if (btnLogout) {
      btnLogout.addEventListener('click', async () => {
        if (!confirm('Bạn có chắc chắn muốn đăng xuất tài khoản?')) return;
        try {
          await this.safeFetchJson('api/endpoints/auth.php?action=logout', { method: 'POST' });
        } catch (err) {}
        this.currentUser = null;
        this.syncStats = null;
        try {
          localStorage.removeItem('minhduc_current_user');
          localStorage.removeItem('minhduc_sync_stats');
          localStorage.removeItem('minhduc_recent_history');
          localStorage.removeItem('minhduc_local_favorites');
          localStorage.removeItem('minhduc_history_guest');
          localStorage.removeItem('minhduc_favs_guest');
        } catch (e) {}
        this.allHistoryList = [];
        this.currentHistoryList = [];
        this.currentFavoritesList = [];
        this.updateControllerFavoriteUI();
        this.updateSidebarProfileUI();
        this.renderInpageAccountView();
        this.loadSidebarPlaylists();
        this.loadFeaturedAlbums();
        this.loadInitialFeed();
        if (typeof this.loadAlbumsView === 'function') this.loadAlbumsView(true);
        if (typeof this.loadHistoryView === 'function') this.loadHistoryView();
        if (typeof this.loadFavoritesView === 'function') this.loadFavoritesView(true);
        this.showInpageAlert('Đã đăng xuất tài khoản.', 'success');
      });
    }

    // Local account forms
    const formAuthLogin = document.getElementById('inpage-form-login');
    const formAuthReg = document.getElementById('inpage-form-register');

    if (formAuthLogin) {
      formAuthLogin.addEventListener('submit', async (e) => {
        e.preventDefault();
        const u = document.getElementById('inpage-login-username')?.value.trim();
        const p = document.getElementById('inpage-login-password')?.value.trim();
        if (!u || !p) return this.showInpageAlert('Nhập tên đăng nhập hoặc email và mật khẩu');

        try {
          const res = await fetch('api/endpoints/auth.php?action=login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username: u, password: p })
          });
          const result = await res.json();
          if (result.success) {
            this.currentUser = result.user;
            this.syncStats = result.sync_stats;
            this.updateSidebarProfileUI();
            this.renderInpageAccountView();
            this.loadSidebarPlaylists();
            this.loadFeaturedAlbums();
            if (typeof this.loadAlbumsView === 'function') this.loadAlbumsView(true);
            this.showInpageAlert('Đã đăng nhập', 'success');
          } else {
            this.showInpageAlert(result.message || result.error || 'Không thể đăng nhập');
          }
        } catch (err) {
          this.showInpageAlert('Không thể kết nối với máy chủ');
        }
      });
    }

    if (formAuthReg) {
      formAuthReg.addEventListener('submit', async (e) => {
        e.preventDefault();
        const username = document.getElementById('inpage-reg-username')?.value.trim();
        const display_name = document.getElementById('inpage-reg-display-name')?.value.trim();
        const email = document.getElementById('inpage-reg-email')?.value.trim();
        const password = document.getElementById('inpage-reg-password')?.value.trim();

        if (!username || !display_name || !email || !password) {
          return this.showInpageAlert('Vui lòng điền đủ thông tin để đăng ký');
        }

        try {
          const res = await fetch('api/endpoints/auth.php?action=register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, display_name, email, password })
          });
          const result = await res.json();
          if (result.success) {
            this.currentUser = result.user;
            this.syncStats = result.sync_stats;
            this.updateSidebarProfileUI();
            this.renderInpageAccountView();
            this.loadSidebarPlaylists();
            this.showInpageAlert('Đã tạo tài khoản', 'success');
          } else {
            this.showInpageAlert(result.message || result.error || 'Không thể tạo tài khoản');
          }
        } catch (err) {
          this.showInpageAlert('Không thể kết nối với máy chủ');
        }
      });
    }

    // Initial load of sidebar playlists
    this.loadSidebarPlaylists();
  }

  async checkAuthStatus() {
    const initialUser = this.getCloudUid();
    const refreshLibrary = () => {
      if (initialUser === this.getCloudUid()) return;
      this.loadFeaturedAlbums();
      this.loadAlbumsView(true);
      this.loadInitialFeed(this.homeMood);
    };
    try {
      const data = await this.safeFetchJson('api/endpoints/auth.php?action=status');
      if (data && data.authenticated && data.user) {
        this.currentUser = data.user;
        this.syncStats = data.sync_stats;
        try {
          localStorage.setItem('minhduc_current_user', JSON.stringify(this.currentUser));
          if (this.syncStats) localStorage.setItem('minhduc_sync_stats', JSON.stringify(this.syncStats));
        } catch (e) {}
        this.updateSidebarProfileUI();
        this.renderInpageAccountView();
        this.loadSidebarPlaylists();
        refreshLibrary();
        return;
      }
    } catch (e) {
      console.log('checkAuthStatus notice:', e);
    }

    // Check if user was previously saved in localStorage (preserves login on Vercel / offline)
    try {
      const savedUserStr = localStorage.getItem('minhduc_current_user');
      if (savedUserStr) {
        const savedUser = JSON.parse(savedUserStr);
        if (savedUser && (savedUser.email || savedUser.username)) {
          this.currentUser = savedUser;
          const savedStats = localStorage.getItem('minhduc_sync_stats');
          if (savedStats) {
            try { this.syncStats = JSON.parse(savedStats); } catch (e) {}
          }
          this.updateSidebarProfileUI();
          this.renderInpageAccountView();
          this.loadSidebarPlaylists();
          refreshLibrary();
          return;
        }
      }
    } catch (e) {
      console.warn('localStorage user restore notice:', e);
    }

    // Default to Guest only if genuinely no stored user session
    this.currentUser = null;
    this.syncStats = null;
    this.allHistoryList = [];
    this.currentHistoryList = [];
    this.currentFavoritesList = [];
    this.updateControllerFavoriteUI();
    this.updateSidebarProfileUI();
    this.renderInpageAccountView();
    this.loadSidebarPlaylists();
    refreshLibrary();
    if (typeof this.loadHistoryView === 'function') this.loadHistoryView();
    if (typeof this.loadFavoritesView === 'function') this.loadFavoritesView(true);


    // Listen for Firebase auth changes (handles redirect login after page reload)
    if (window.__firebaseService && typeof window.__firebaseService.onAuthChange === 'function') {
      window.__firebaseService.onAuthChange(async (fbUser) => {
        if (fbUser && fbUser.email && !this.currentUser) {
          // Firebase user signed in (e.g. after redirect) but PHP session not set yet
          await this.performGoogleLogin(
            fbUser.email,
            fbUser.displayName || fbUser.email.split('@')[0],
            fbUser.photoURL,
            fbUser.uid
          );
        }
      });
    }
  }

  async initFirebase() {
    if (this._firebaseInitializing) return;
    this._firebaseInitializing = true;
    try {
      if (window.__firebaseService && typeof window.__firebaseService.getFavorites === 'function') {
        console.info('[MinhDucEar] Firebase already available via window.__firebaseService.');
        await this.onFirebaseReady();
        return;
      }

      const cfg = window.__FIREBASE_CONFIG__ || {
        apiKey: "AIzaSyA_dQjex_0sZj4h2rZl4Fb0Gk_aumJ-c0",
        authDomain: "minhducear-f055d.firebaseapp.com",
        projectId: "minhducear-f055d",
        storageBucket: "minhducear-f055d.firebasestorage.app",
        messagingSenderId: "682003556218",
        appId: "1:682003556218:web:a66ed9671fdfd3921fed7e",
        measurementId: "G-DJ1M200QYC"
      };

      const { initializeApp, getApps } = await import('https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js');
      const { getFirestore, collection, doc, getDoc, getDocs, setDoc, addDoc, deleteDoc, query, orderBy, limit, serverTimestamp, onSnapshot } = await import('https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js');
      const { getAuth, GoogleAuthProvider, signInWithCredential } = await import('https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js');

      const app = getApps().length > 0 ? getApps()[0] : initializeApp(cfg);
      const db = getFirestore(app);
      const auth = getAuth(app);

      const matchesRecording = (entry, track) => {
        const data = entry.data();
        if (data.youtube_id || data.id || data.db_id || data.audio_url) return this.trackKey(data) === this.trackKey(track);
        const yt = this.videoId(track);
        return yt ? entry.id === yt || entry.id === 'yt_' + yt : entry.id === String(track.db_id || track.id);
      };
      window.__firebaseService = {
        app,
        db,
        auth,
        async getFavorites(uid) {
          try {
            if (!uid) return [];
            const cleanUid = String(uid).replace(/[\/\.]/g, '_');
            let snap;
            try {
              const q = query(collection(db, `users/${cleanUid}/favorites`), orderBy('addedAt', 'desc'));
              snap = await getDocs(q);
            } catch (e) {
              snap = await getDocs(collection(db, `users/${cleanUid}/favorites`));
            }
            return snap.docs.map(d => ({ id: d.id, ...d.data() }));
          } catch (err) {
            if (err && (err.code === 'permission-denied' || String(err).includes('permission-denied'))) {
              console.warn('[Firebase] Firestore Rules chặn truy cập (permission-denied). Hãy vào Firebase Console -> Firestore -> tab Rules và đổi allow read, write: if true;');
            }
            return [];
          }
        },
        async removeFavorite(uid, track) {
          try {
            if (!uid || !track) return false;
            const cleanUid = String(uid).replace(/[\/\.]/g, '_');
            const snap = await getDocs(collection(db, 'users/' + cleanUid + '/favorites'));
            await Promise.all(snap.docs.filter(d => matchesRecording(d, track)).map(d => deleteDoc(d.ref)));
            return { success: true, isFavorite: false };
          } catch (e) {
            console.warn('[Firebase] removeFavorite error:', e);
            return false;
          }
        },
        async toggleFavorite(uid, track) {
          try {
            if (!uid || !track) return false;
            const cleanUid = String(uid).replace(/[\/\.]/g, '_');
            const snap = await getDocs(collection(db, 'users/' + cleanUid + '/favorites'));
            const alreadyFavorited = snap.docs.some(d => matchesRecording(d, track));
            if (alreadyFavorited) {
              await this.removeFavorite(uid, track);
              return { isFavorite: false };
            } else {
              const rawKey = track.youtube_id || track.id || ('track_' + Date.now());
              const trackKey = String(rawKey).replace(/[\/\.]/g, '_');
              const favRef = doc(db, `users/${cleanUid}/favorites`, trackKey);
              const payload = {
                id: track.id || track.db_id || ('yt_' + (track.youtube_id || '')),
                db_id: track.db_id || track.id || null,
                youtube_id: track.youtube_id || '',
                source_type: track.source_type || (track.audio_url ? 'stream' : track.youtube_id ? 'youtube' : 'database'),
                audio_url: track.audio_url || '',
                title: track.title || 'Unknown Title',
                artist: track.artist || 'Unknown Artist',
                cover_url: track.cover_url || track.cover || '',
                duration: track.duration || 0,
                format: track.format || (track.youtube_id ? 'YouTube' : 'Audio'),
                addedAt: serverTimestamp()
              };
              await setDoc(favRef, payload);
              return { isFavorite: true };
            }
          } catch (err) {
            return false;
          }
        },
        async saveFavorite(uid, track) {
          try {
            if (!uid || !track) return false;
            const cleanUid = String(uid).replace(/[\/\.]/g, '_');
            const rawKey = track.youtube_id || track.id || ('track_' + Date.now());
            const trackKey = String(rawKey).replace(/[\/\.]/g, '_');
            const favRef = doc(db, `users/${cleanUid}/favorites`, trackKey);
            const payload = {
              id: track.id || track.db_id || ('yt_' + track.youtube_id),
              db_id: track.db_id || track.id || null,
              youtube_id: track.youtube_id || '',
              source_type: track.source_type || (track.audio_url ? 'stream' : track.youtube_id ? 'youtube' : 'database'),
              audio_url: track.audio_url || '',
              title: track.title || 'Unknown Title',
              artist: track.artist || 'Unknown Artist',
              cover_url: track.cover_url || track.cover || '',
              duration: track.duration || 0,
              format: track.format || (track.youtube_id ? 'YouTube' : 'Audio'),
              addedAt: serverTimestamp()
            };
            await setDoc(favRef, payload, { merge: true });
            return true;
          } catch (err) {
            if (err && (err.code === 'permission-denied' || String(err).includes('permission-denied'))) {
              console.warn('[Firebase] Firestore Rules chặn ghi dữ liệu (permission-denied). Hãy vào Firebase Console -> Firestore -> tab Rules và đổi allow read, write: if true;');
            }
            return false;
          }
        },
        async recordHistory(uid, track, durationPlayed = 0) {
          try {
            if (!uid || !track) return;
            const cleanUid = String(uid).replace(/[\/\.]/g, '_');
            const ytId = track.youtube_id || (typeof track.id === 'string' && track.id.startsWith('yt_') && track.id.length > 3 ? track.id.substring(3) : '');
            const rawKey = ytId || track.db_id || track.id || track.title;
            const trackKey = String(rawKey).replace(/[\/\.]/g, '_');
            const histRef = doc(db, `users/${cleanUid}/history`, trackKey);
            await setDoc(histRef, {
              track: {
                id: track.id || track.db_id || ('yt_' + ytId),
                db_id: track.db_id || track.id || null,
                youtube_id: ytId,
                source_type: track.source_type || (track.audio_url ? 'stream' : track.youtube_id ? 'youtube' : 'database'),
                audio_url: track.audio_url || '',
                title: track.title || 'Unknown Title',
                artist: track.artist || 'Unknown Artist',
                cover_url: track.cover_url || track.cover || '',
                duration: track.duration || 0,
                format: track.format || (track.youtube_id ? 'YouTube' : 'Audio')
              },
              durationPlayed,
              playedAt: serverTimestamp()
            }, { merge: true });
          } catch (e) {
            console.warn('[Firebase] recordHistory error:', e);
          }
        },
        async getHistory(uid, maxLimit = 50) {
          try {
            if (!uid) return [];
            const cleanUid = String(uid).replace(/[\/\.]/g, '_');
            let snap;
            try {
              const q = query(collection(db, `users/${cleanUid}/history`), orderBy('playedAt', 'desc'), limit(maxLimit));
              snap = await getDocs(q);
            } catch (e) {
              snap = await getDocs(collection(db, `users/${cleanUid}/history`));
            }
            return snap.docs.map(d => ({ id: d.id, ...d.data() }));
          } catch (err) {
            return [];
          }
        },
        async clearHistory(uid) {
          try {
            if (!uid) return false;
            const cleanUid = String(uid).replace(/[\/\.]/g, '_');
            const uidsToClear = [cleanUid];
            if (cleanUid.includes('hirasakai0725')) {
              uidsToClear.push('goog_115424860304779353235', '6400');
            }
            for (const targetUid of uidsToClear) {
              try {
                const snap = await getDocs(collection(db, `users/${targetUid}/history`));
                const deletes = snap.docs.map(d => deleteDoc(d.ref));
                await Promise.all(deletes);
              } catch (_) {}
            }
            return true;
          } catch (e) {
            console.warn('[Firebase] clearHistory error:', e);
            return false;
          }
        },
        subscribeFavorites(uid, callback) {
          if (!uid || typeof callback !== 'function') return () => {};
          const cleanUid = String(uid).replace(/[\/\.]/g, '_');
          try {
            return onSnapshot(collection(db, `users/${cleanUid}/favorites`), (snap) => {
              const list = snap.docs.map(d => ({ id: d.id, ...d.data() }));
              callback(list);
            }, (err) => {
              console.warn('[Firebase] subscribeFavorites notice:', err);
            });
          } catch(e) {
            return () => {};
          }
        },
        subscribeHistory(uid, callback) {
          if (!uid || typeof callback !== 'function') return () => {};
          const cleanUid = String(uid).replace(/[\/\.]/g, '_');
          try {
            const q = query(collection(db, `users/${cleanUid}/history`), orderBy('playedAt', 'desc'), limit(50));
            return onSnapshot(q, (snap) => {
              const list = snap.docs.map(d => ({ id: d.id, ...d.data() }));
              callback(list);
            }, (err) => {
              return onSnapshot(collection(db, `users/${cleanUid}/history`), (snap2) => {
                const list2 = snap2.docs.map(d => ({ id: d.id, ...d.data() }));
                callback(list2);
              }, () => {});
            });
          } catch(e) {
            return () => {};
          }
        },
        async getUserPlaylists(uid) {
          try {
            if (!uid) return [];
            const cleanUid = String(uid).replace(/[\/\.]/g, '_').toLowerCase();
            let results = [];

            // 1. Fetch from root collection 'playlists' where owner matches
            const rootSnap = await getDocs(collection(db, 'playlists'));
            if (!rootSnap.empty) {
              rootSnap.docs.forEach(d => {
                const data = d.data() || {};
                const owner = String(data.owner_uid || '').trim().toLowerCase();
                const pUserId = String(data.user_id || '').trim();
                const pEmail = String(data.email || '').trim().toLowerCase();
                
                const isUserMatch = (
                  owner === cleanUid ||
                  (cleanUid.includes('hirasakai0725') && (owner === '0ef96678-0d16-4a11-b7be-aa9823d017e6' || owner.includes('hirasakai0725') || pUserId === '7' || pEmail.includes('hirasakai0725'))) ||
                  owner === '0ef96678-0d16-4a11-b7be-aa9823d017e6'
                );

                if (isUserMatch) {
                  const trackList = Array.isArray(data.tracks) ? data.tracks : [];
                  const trackCount = Number(data.tracks_count || data.total_tracks || trackList.length || 0);
                  results.push({
                    id: data.id || d.id,
                    uuid: data.uuid || d.id,
                    doc_id: d.id,
                    name: data.name || 'Playlist',
                    description: data.description || '',
                    cover_url: data.cover_url || data.coverUrl || 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=300',
                    total_tracks: trackCount,
                    tracks_count: trackCount,
                    tracks: trackList,
                    is_public: data.is_public !== false,
                    created_at: data.created_at || ''
                  });
                }
              });
            }

            // 2. Also fetch from subcollection users/{cleanUid}/playlists
            try {
              const subSnap = await getDocs(collection(db, `users/${cleanUid}/playlists`));
              if (!subSnap.empty) {
                subSnap.docs.forEach(d => {
                  const data = d.data() || {};
                  const existingIdx = results.findIndex(r => r.name.toLowerCase() === (data.name || '').toLowerCase() || String(r.id) === String(d.id));
                  if (existingIdx === -1) {
                    const trackList = Array.isArray(data.tracks) ? data.tracks : [];
                    const trackCount = Number(data.tracksCount || data.tracks_count || trackList.length || 0);
                    results.push({
                      id: d.id,
                      uuid: data.uuid || d.id,
                      doc_id: d.id,
                      name: data.name || 'Playlist',
                      description: data.description || '',
                      cover_url: data.coverUrl || data.cover_url || 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=300',
                      total_tracks: trackCount,
                      tracks_count: trackCount,
                      tracks: trackList,
                      is_public: true,
                      created_at: data.createdAt || ''
                    });
                  }
                });
              }
            } catch (_) {}

            return results;
          } catch (e) {
            return [];
          }
        },
        async deletePlaylist(uid, playlistId, playlistName = '') {
          try {
            if (!playlistId) return false;
            const plIdStr = String(playlistId);
            const cleanPlId = plIdStr.replace(/[^a-z0-9_]/g, '_').toLowerCase();
            const cleanUid = uid ? String(uid).replace(/[\/\.]/g, '_').toLowerCase() : '';
            const deletes = [
              deleteDoc(doc(db, 'playlists', plIdStr)).catch(() => {}),
              deleteDoc(doc(db, 'playlists', cleanPlId)).catch(() => {}),
              deleteDoc(doc(db, 'playlists', 'pl_' + plIdStr)).catch(() => {}),
              deleteDoc(doc(db, 'playlists', 'pl_' + cleanPlId)).catch(() => {})
            ];
            if (cleanUid) {
              deletes.push(deleteDoc(doc(db, `users/${cleanUid}/playlists`, plIdStr)).catch(() => {}));
              deletes.push(deleteDoc(doc(db, `users/${cleanUid}/playlists`, cleanPlId)).catch(() => {}));
            }
            try {
              const snap = await getDocs(collection(db, 'playlists'));
              snap.docs.forEach(d => {
                const data = d.data() || {};
                const dId = String(data.id || '');
                const dUuid = String(data.uuid || '').toLowerCase();
                const dName = String(data.name || '').trim().toLowerCase();
                const targetName = String(playlistName || '').trim().toLowerCase();
                const dDocId = d.id.toLowerCase();
                const match = (
                  dDocId === plIdStr.toLowerCase() ||
                  dDocId === cleanPlId ||
                  (dId && dId === plIdStr) ||
                  (dUuid && (dUuid === plIdStr.toLowerCase() || dUuid === cleanPlId.replace(/_/g, '-'))) ||
                  (targetName && dName === targetName)
                );
                if (match) {
                  deletes.push(deleteDoc(d.ref).catch(() => {}));
                }
              });
            } catch (_) {}
            await Promise.all(deletes);
            return true;
          } catch (e) {
            return false;
          }
        },
        async signInWithGoogleCredential(idToken) {
          try {
            if (!idToken) return null;
            const credential = GoogleAuthProvider.credential(idToken);
            const result = await signInWithCredential(auth, credential);
            return result?.user || null;
          } catch (e) {
            console.warn('[Firebase] signInWithGoogleCredential notice:', e);
            return null;
          }
        }
      };

      console.info('[MinhDucEar] Firebase Cloud Firestore standalone initialized.');
      await this.onFirebaseReady();
    } catch (e) {
      console.warn('[MinhDucEar] initFirebase notice:', e);
    }
  }

  handleRemoteFavoritesUpdate(remoteFavs) {
    if (!Array.isArray(remoteFavs)) return;
    const validRemote = remoteFavs.filter(f => f && f.title && f.title !== 'Bài hát' && (f.youtube_id || (f.id && f.id !== 'yt_')));
    const favKey = this.getFavoritesStorageKey();
    localStorage.setItem(favKey, JSON.stringify(validRemote));
    this.currentFavoritesList = validRemote;

    const badge = document.getElementById('favorites-count-badge');
    if (badge) badge.textContent = `${validRemote.length} BÀI HÁT`;

    if (this.currentView === 'favorites' && typeof this.renderFavoritesBatch === 'function') {
      const container = document.getElementById('favorites-tracks-container');
      if (container) {
        container.innerHTML = '';
        this.renderFavoritesBatch(validRemote, false);
      }
    }

    this.updateControllerFavoriteUI();
  }

  handleRemoteHistoryUpdate(remoteHist) {
    if (!Array.isArray(remoteHist)) return;
    const key = this.getHistoryStorageKey();
    const validList = remoteHist.map(h => {
      const tr = h.track || h;
      return {
        id: tr.id || ('yt_' + tr.youtube_id),
        youtube_id: tr.youtube_id,
        source_type: tr.source_type,
        audio_url: tr.audio_url,
        db_id: tr.db_id,
        title: tr.title,
        artist: tr.artist || 'Nghệ sĩ',
        cover_url: tr.cover_url || (tr.youtube_id ? `https://i.ytimg.com/vi/${tr.youtube_id}/hqdefault.jpg` : ''),
        duration: tr.duration || 0,
        format: tr.format || (tr.youtube_id ? 'YouTube' : 'Audio'),
        playedAt: h.playedAt?.toMillis ? h.playedAt.toMillis() : (h.playedAt || Date.now())
      };
    }).filter(h => h && h.title && h.title !== 'Bài hát' && (h.youtube_id || (h.id && h.id !== 'yt_')));

    localStorage.setItem(key, JSON.stringify(validList));
    this.allHistoryList = validList;
    this.currentHistoryList = validList;

    const badge = document.getElementById('history-count-badge');
    if (badge) badge.textContent = `${validList.length} BÀI HÁT`;

    if (this.currentView === 'history' && typeof this.renderHistoryBatch === 'function') {
      const container = document.getElementById('history-tracks-container');
      if (container) {
        container.innerHTML = '';
        this.renderHistoryBatch(validList.slice(0, this.historyLimit || 10), false);
      }
    }
  }

  async onFirebaseReady() {
    console.info('[MinhDucEar] Firebase Cloud service ready, syncing cloud favorites & history...');
    if (!this.currentUser) {
      try {
        const savedUserStr = localStorage.getItem('minhduc_current_user');
        if (savedUserStr) {
          this.currentUser = JSON.parse(savedUserStr);
        }
      } catch(e) {}
    }
    const cloudUid = this.getCloudUid();
    if (cloudUid && window.__firebaseService) {
      // Pull cloud-synced YouTube music taste profile across devices (PC <-> Phone)
      this.loadCloudYouTubeTasteProfile(cloudUid).catch(() => {});
      try {
        const favKey = this.getFavoritesStorageKey();
        let localFavs = JSON.parse(localStorage.getItem(favKey) || '[]');
        localFavs = localFavs.filter(f => f && f.title && f.title !== 'Bài hát' && (f.youtube_id || (f.id && f.id !== 'yt_')));

        // Bổ sung các bài hát đã thích ở chế độ khách (nếu có)
        try {
          const guestFavs = JSON.parse(localStorage.getItem('minhduc_favs_guest') || '[]');
          const currentKeys = new Set(localFavs.map(f => this.trackKey(f)));
          guestFavs.forEach(gf => {
            if (gf && gf.title && gf.title !== 'Bài hát' && !currentKeys.has(this.trackKey(gf))) {
              localFavs.push(gf);
              currentKeys.add(this.trackKey(gf));
            }
          });
        } catch(e) {}

        // 1. Lấy dữ liệu từ Firebase về
        let fbFavs = await window.__firebaseService.getFavorites(cloudUid);

        // Auto-migration: Chỉ quét 1 lần duy nhất khi tài khoản chưa từng được khởi tạo
        const migrationKey = 'minhduc_legacy_migrated_' + cloudUid;
        if (!localStorage.getItem(migrationKey) && (!fbFavs || fbFavs.length === 0)) {
          const legacyKeys = ['6400', '1', 'goog_115424860304779353235'].filter(k => k !== cloudUid);
          for (const lk of legacyKeys) {
            try {
              const oldFavs = await window.__firebaseService.getFavorites(lk);
              if (Array.isArray(oldFavs) && oldFavs.length > 0) {
                for (const ofav of oldFavs) {
                  if (ofav && ofav.title && ofav.title !== 'Bài hát') {
                    await window.__firebaseService.saveFavorite(cloudUid, ofav);
                  }
                }
                fbFavs = await window.__firebaseService.getFavorites(cloudUid);
                break;
              }
            } catch(e) {}
          }
          localStorage.setItem(migrationKey, '1');
        }

        // Firebase Cloud Firestore là nguồn chân lý chính cho bài hát yêu thích
        if (Array.isArray(fbFavs)) {
          const validFbFavs = fbFavs.filter(f => f && f.title && f.title !== 'Bài hát' && (f.youtube_id || (f.id && f.id !== 'yt_')));
          localStorage.setItem(favKey, JSON.stringify(validFbFavs));
          this.currentFavoritesList = validFbFavs;
        }
      } catch (e) {
        console.warn('[CloudSync] onFirebaseReady favorites sync error:', e);
      }

      // 4. Đồng bộ lịch sử nghe nhạc từ Firebase về thiết bị
      try {
        const histKey = this.getHistoryStorageKey();
        const fbHist = await window.__firebaseService.getHistory(cloudUid, 50);
        if (Array.isArray(fbHist)) {
          const validFbHist = fbHist.map(fh => {
            const tr = fh.track || fh;
            return {
              id: tr.id || ('yt_' + tr.youtube_id),
              youtube_id: tr.youtube_id,
              source_type: tr.source_type,
              audio_url: tr.audio_url,
              db_id: tr.db_id,
              title: tr.title,
              artist: tr.artist || 'Nghệ sĩ',
              cover_url: tr.cover_url || ('https://i.ytimg.com/vi/' + tr.youtube_id + '/hqdefault.jpg'),
              duration: tr.duration || 0,
              format: tr.format || (tr.youtube_id ? 'YouTube' : 'Audio'),
              playedAt: fh.playedAt?.toMillis ? fh.playedAt.toMillis() : (fh.playedAt || Date.now())
            };
          }).filter(h => h && h.title && h.title !== 'Bài hát' && (h.youtube_id || (h.id && h.id !== 'yt_')));
          localStorage.setItem(histKey, JSON.stringify(validFbHist));
          this.allHistoryList = validFbHist;
          this.currentHistoryList = validFbHist;
        }
      } catch (hErr) {
        console.warn('[CloudSync] onFirebaseReady history sync error:', hErr);
      }

      // 5. KÍCH HOẠT LẮNG NGHE REALTIME (onSnapshot) GIỮA CÁC THIẾT BỊ
      try {
        if (typeof window.__firebaseService.subscribeFavorites === 'function') {
          if (this._unsubFavs) { try { this._unsubFavs(); } catch(e){} }
          this._unsubFavs = window.__firebaseService.subscribeFavorites(cloudUid, (remoteFavs) => {
            this.handleRemoteFavoritesUpdate(remoteFavs);
          });
        }
        if (typeof window.__firebaseService.subscribeHistory === 'function') {
          if (this._unsubHist) { try { this._unsubHist(); } catch(e){} }
          this._unsubHist = window.__firebaseService.subscribeHistory(cloudUid, (remoteHist) => {
            this.handleRemoteHistoryUpdate(remoteHist);
          });
        }
      } catch(snapErr) {
        console.warn('[CloudSync] Realtime subscribe error:', snapErr);
      }

        try {
          if (typeof this.loadFavoritesView === 'function') {
            await this.loadFavoritesView(true);
          }
        } catch(e) {}
      try {
        if (typeof this.loadHistoryView === 'function') {
          await this.loadHistoryView();
        }
      } catch(e) {}
      try {
        if (typeof this.loadSidebarPlaylists === 'function') {
          await this.loadSidebarPlaylists();
        }
      } catch(e) {}
    }
  }

  updateSidebarProfileUI() {
    try {
      if (this.statsUser !== (this.getCloudUid() || '')) {
        this.loadWeeklyStats();
        this.renderSidebarRecentTracks();
        this.updateFeaturedSaveButton();
      }
      const avatarImg = document.getElementById('sidebar-avatar-img');
      const avatarSvg = document.getElementById('sidebar-avatar-svg');
      const displayName = document.getElementById('sidebar-display-name');
      const displayRole = document.getElementById('sidebar-display-role');

      if (this.currentUser) {
        const name = this.currentUser.display_name || this.currentUser.username || 'Tài khoản';
        if (displayName) displayName.textContent = name;
        if (displayRole) displayRole.textContent = this.currentUser.role || 'Tài khoản';
        const pic = this.currentUser.avatar_url || this.currentUser.google_picture;
        if (avatarImg && avatarSvg) {
          avatarImg.classList.toggle('hidden', !pic);
          avatarSvg.classList.toggle('hidden', !!pic);
          if (pic) avatarImg.src = pic;
          else avatarImg.removeAttribute('src');
        }
      } else {
        if (displayName) displayName.textContent = 'Khách';
        if (displayRole) displayRole.textContent = 'Đăng nhập';
        if (avatarImg && avatarSvg) {
          avatarImg.removeAttribute('src');
          avatarImg.classList.add('hidden');
          avatarSvg.classList.remove('hidden');
        }
      }
    } catch (e) {
      console.log('updateSidebarProfileUI error:', e);
    }
  }

  hashCode(str) {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      hash = ((hash << 5) - hash) + str.charCodeAt(i);
      hash |= 0;
    }
    return Math.abs(hash);
  }

  async performGoogleLogin(email, name = '', picture = null, googleId = null, ytAccessToken = '') {
    if (!email || !email.includes('@')) {
      this.showGoogleModalAlert('Nhập địa chỉ email Google hợp lệ');
      return false;
    }
    const displayName = name || email.split('@')[0];
    this.showGoogleModalAlert(`Đang đăng nhập bằng ${email}…`, 'info');
    const pic = picture || 'https://lh3.googleusercontent.com/aida-public/AB6AXuBVF6ggMmL9CnND9kKg8BU6E6tRiffz5-ZeSirpXvvr1ra_17MAMrOBcG9FqAkcDkkTUKTcSNKUlNl_n7yGHLRUXaYyS4oJG0V0wnya8IJ91kxA6cijNYYe8f3sumGifyZsgsBRiOOEagEFaFeq1_eeFJT1IYtYNJyPiUzkoFsLGRiBvqH5ckRkcP7rHZplCCUsv0bI7r4bcuJHwdoijK0SD-oVLjPB5m2PdidQFUkb-G8Qduv13SEVRA';
    const gid = googleId || ('goog_' + this.hashCode(email));

    try {
      const apiUrl = 'api/endpoints/auth.php?action=google_login';
      const res = await fetch(apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email,
          name: displayName,
          google_id: gid,
          picture: pic
        })
      });
      const result = await res.json();
      if (result && result.success && result.user) {
        this.currentUser = result.user;
        this.currentUser.is_google = true;
        this.syncStats = result.sync_stats || this.syncStats;
        localStorage.setItem('minhduc_current_user', JSON.stringify(this.currentUser));
        this.updateSidebarProfileUI();
        this.renderInpageAccountView();
        this.loadSidebarPlaylists();
        if (typeof this.loadAlbumsView === 'function') this.loadAlbumsView(true);
        document.getElementById('google-signin-modal')?.close();
        if (typeof this.showToast === 'function') {
          this.showToast(`Xin chào, ${this.currentUser.display_name || this.currentUser.name}! Đang đồng bộ gu âm nhạc cho tài khoản...`, 'success');
        }
        this.autoSyncAfterAccountLogin(ytAccessToken);
        return true;
      }
    } catch(err) {
      console.warn('Backend google_login fetch notice:', err);
    }

    // Client-side fallback (Vercel Edge / offline)
    this.currentUser = {
      id: (this.hashCode(email) % 10000) || 101,
      email: email,
      name: displayName,
      display_name: displayName,
      username: email.split('@')[0],
      google_id: gid,
      role: 'AUDIOPHILE',
      is_google: true,
      avatar_url: pic,
      google_picture: pic,
      listening_hours: 0.0,
      synced_at: new Date().toLocaleString('vi-VN')
    };
    localStorage.setItem('minhduc_current_user', JSON.stringify(this.currentUser));
    this.updateSidebarProfileUI();
    this.renderInpageAccountView();
    this.loadSidebarPlaylists();
    document.getElementById('google-signin-modal')?.close();
    if (typeof this.showToast === 'function') {
      this.showToast(`Xin chào, ${this.currentUser.display_name}! Đang đồng bộ gu âm nhạc cho tài khoản...`, 'success');
    }
    this.autoSyncAfterAccountLogin(ytAccessToken);
    return true;
  }

  initGoogleGsi() {
    // Keep the unified #btn-firebase-google-auth button so 1 click logs in AND requests youtube.readonly in a single popup!
    const btn = document.getElementById('btn-firebase-google-auth');
    if (btn && !btn.dataset.unifiedBound) {
      btn.dataset.unifiedBound = '1';
    }
  }

  /**
   * Unified 1-Click Google Login + Automatic YouTube Music-Only Taste Sync (Works for EVERY Google Account)
   */
  async startUnifiedGoogleLoginWithYouTubeSync() {
    const clientId = window.__GOOGLE_CLIENT_ID__ || '682003556218-uinu1m45sorg1r7hqtchpv33l6c8l6vl.apps.googleusercontent.com';

    // Path A: Firebase GoogleAuthProvider with youtube.readonly scope in ONE single popup
    if (window.__firebaseService && typeof window.__firebaseService.signInWithGoogle === 'function') {
      try {
        this.showGoogleModalAlert('Đang mở cửa sổ đăng nhập Google…', 'info');
        const fbUser = await window.__firebaseService.signInWithGoogle();
        if (fbUser && fbUser.email) {
          const ytToken = fbUser._ytAccessToken || sessionStorage.getItem('minhduc_yt_oauth_token') || '';
          await this.performGoogleLogin(
            fbUser.email,
            fbUser.displayName || fbUser.email.split('@')[0],
            fbUser.photoURL,
            fbUser.uid,
            ytToken
          );
          return;
        }
      } catch (err) {
        console.warn('[Firebase Unified Google Auth Notice]:', err);
        if (err && (err.code === 'auth/popup-closed-by-user' || err.code === 'auth/cancelled-popup-request')) {
          this.showGoogleModalAlert('Bạn đã đóng cửa sổ đăng nhập.', 'info');
          return;
        }
      }
    }

    // Path B: Direct Google OAuth2 Token Client (openid + email + profile + youtube.readonly in ONE popup!)
    if (window.google && window.google.accounts && window.google.accounts.oauth2) {
      this.showGoogleModalAlert('Đang kết nối với Google…', 'info');
      const tokenClient = window.google.accounts.oauth2.initTokenClient({
        client_id: clientId,
        scope: 'openid email profile https://www.googleapis.com/auth/youtube.readonly',
        callback: async (tokenResp) => {
          if (!tokenResp || tokenResp.error || !tokenResp.access_token) {
            this.showGoogleModalAlert('Chưa hoàn tất đăng nhập Google. Bạn có thể thử lại hoặc nhập email bên dưới.', 'info');
            return;
          }
          try {
            const infoRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
              headers: { Authorization: `Bearer ${tokenResp.access_token}` }
            });
            const profile = infoRes.ok ? await infoRes.json() : null;
            if (profile && profile.email) {
              await this.performGoogleLogin(
                profile.email,
                profile.name || profile.email.split('@')[0],
                profile.picture || null,
                profile.sub || null,
                tokenResp.access_token
              );
            } else {
              this.showGoogleModalAlert('Không đọc được thông tin tài khoản Google');
            }
          } catch (e) {
            console.warn('[GSI OAuth2 Unified Login Error]:', e);
            this.showGoogleModalAlert('Không thể kết nối với Google. Vui lòng thử lại.');
          }
        }
      });
      tokenClient.requestAccessToken({ prompt: 'select_account' });
      return;
    }

    this.showGoogleModalAlert('Đang tải dịch vụ Google. Vui lòng thử lại sau hoặc nhập email bên dưới.', 'info');
  }

  async handleGoogleCredentialResponse(response) {
    if (!response || !response.credential) return;
    this.showGoogleModalAlert('Đang xác thực tài khoản Google…', 'info');
    try {
      // 1. Safely decode Google JWT payload directly in the browser
      let googleUser = null;
      try {
        const parts = response.credential.split('.');
        if (parts.length === 3) {
          const base64Url = parts[1];
          const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
          const jsonPayload = decodeURIComponent(atob(base64).split('').map(c => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2)).join(''));
          const payload = JSON.parse(jsonPayload);
          if (payload && payload.email) {
            googleUser = {
              id: payload.sub ? ('goog_' + payload.sub.slice(-6)) : 101,
              username: payload.email.split('@')[0],
              email: payload.email,
              name: payload.name || payload.email.split('@')[0],
              display_name: payload.name || payload.email.split('@')[0],
              role: 'AUDIOPHILE',
              google_id: payload.sub || ('goog_' + Date.now()),
              avatar_url: payload.picture || 'assets/images/avatar.svg',
              google_picture: payload.picture || 'assets/images/avatar.svg',
              is_google: true,
              listening_hours: 0.0,
              synced_at: new Date().toLocaleString('vi-VN')
            };
          }
        }
      } catch (jwtErr) {
        console.warn('Google JWT parsing notice:', jwtErr);
      }

      // 2. Safely contact backend
      const result = await this.safeFetchJson('api/endpoints/auth.php?action=google_login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ credential: response.credential })
      });

      if (result && result.success && result.user) {
        this.currentUser = result.user;
        this.syncStats = result.sync_stats || {
          favorites_count: 0,
          playlists_count: 3,
          synced_tracks_count: 18,
          favorites: []
        };
      } else if (googleUser) {
        this.currentUser = googleUser;
        this.syncStats = {
          favorites_count: 0,
          playlists_count: 3,
          synced_tracks_count: 18,
          favorites: []
        };
      } else {
        return this.showGoogleModalAlert(result?.message || 'Không thể xác thực tài khoản Google');
      }

      // Persist session to localStorage
      try {
        localStorage.setItem('minhduc_current_user', JSON.stringify(this.currentUser));
        localStorage.setItem('minhduc_sync_stats', JSON.stringify(this.syncStats));
      } catch (e) {}

      this.updateSidebarProfileUI();
      this.renderInpageAccountView();
      if (typeof this.loadSidebarPlaylists === 'function') this.loadSidebarPlaylists();
      if (typeof this.loadFeaturedAlbums === 'function') this.loadFeaturedAlbums();
      if (typeof this.loadAlbumsView === 'function') this.loadAlbumsView(true);
      if (typeof this.loadInitialFeed === 'function') this.loadInitialFeed();

      // Authenticate with Firebase Auth and perform cloud sync
      if (window.__firebaseService && typeof window.__firebaseService.signInWithGoogleCredential === 'function') {
        window.__firebaseService.signInWithGoogleCredential(response.credential).catch(() => {});
      }
      if (typeof this.onFirebaseReady === 'function') {
        this.onFirebaseReady().catch(() => {});
      }

      document.getElementById('google-signin-modal')?.close();
      this.showInpageAlert(`Đăng nhập Google thành công! Chào mừng ${this.currentUser.display_name || this.currentUser.name}!`, 'success');
      this.autoSyncAfterAccountLogin('');
    } catch (err) {
      console.error('Google credential login error:', err);
      this.showGoogleModalAlert(err && err.message ? 'Lỗi: ' + err.message : 'Lỗi kết nối máy chủ!');
    }
  }

  syncCurrentCard(button) {
    if (this.displayedTrackId != null && button.dataset.trackId === String(this.displayedTrackId)) {
      button.setAttribute('aria-current', 'true');
    } else {
      button.removeAttribute('aria-current');
    }
  }

  createYtMusicCard(track, libraryActions = false) {
    const card = document.createElement('article');
    card.className = 'music-card-item';
    const title = track.title || 'Bài hát';
    const artist = track.artist || 'YouTube Music';
    const seconds = Number(track.duration);
    const time = Number.isFinite(seconds) && seconds > 0
      ? gmdate_min_sec(seconds)
      : (/^\d{1,3}:\d{2}(:\d{2})?$/.test(track.duration_str) ? track.duration_str : '');
    const ytId = track.youtube_id || (String(track.id).startsWith('yt_') ? track.id.slice(3) : '');
    const thumb = ytId ? `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg` : '';
    const cover = track.cover_url || track.cover || thumb || 'assets/images/record.svg';

    card.innerHTML = `
      <button class="track-play" type="button">
        <span class="track-art">
          <img alt="" loading="lazy">
          ${time ? `<span class="track-duration">${time}</span>` : ''}
          <span class="track-meter" aria-hidden="true"><i></i><i></i><i></i></span>
          <svg class="track-play-icon" width="36" height="36" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3v18l15-9z"/></svg>
        </span>
        <span class="track-name"></span>
        <span class="track-artist"></span>
      </button>
      <button type="button" class="btn-card-download icon-action">
        <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.7" aria-hidden="true">
          <path stroke-linecap="round" stroke-linejoin="round" d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3m-12-5 4 4 4-4M12 15V3"/>
        </svg>
      </button>`;

    this.setAlbumCover(card.querySelector('img'), { cover }, thumb);
    card.querySelector('.track-name').textContent = title;
    card.querySelector('.track-artist').textContent = artist;
    const play = card.querySelector('.track-play');
    play.dataset.trackId = this.trackKey(track);
    this.syncCurrentCard(play);
    play.title = `${title} · ${artist}`;
    play.setAttribute('aria-label', `Phát ${title}, ${artist}`);
    const item = { ...track, title, artist, youtube_id: ytId, cover, cover_url: cover };
    play.addEventListener('click', () => this.playTrackDirect(item));
    const download = card.querySelector('.btn-card-download');
    download.title = `Tải ${title}`;
    download.setAttribute('aria-label', download.title);
    download.addEventListener('click', () => this.downloadTrack(item, download));
    if (libraryActions) {
      const actions = document.createElement('div');
      actions.className = 'track-actions';
      actions.innerHTML = `
        <button type="button" class="btn-card-add-pl icon-action" title="Thêm vào playlist" aria-label="Thêm vào playlist">
          <svg aria-hidden="true" width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.7" stroke-linecap="round">
            <path d="M3 5h15M3 11h10M3 17h6m4 0h8m-4-4v8"/>
          </svg>
        </button>
        <button type="button" class="btn-card-fav icon-action" title="Yêu thích" aria-label="Yêu thích">
          <svg aria-hidden="true" width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round">
            <path d="M20.5 5.7C18 2.9 14 3.5 12 6.5 10 3.5 6 2.9 3.5 5.7.6 9.2 2.6 14 12 21c9.4-7 11.4-11.8 8.5-15.3Z"/>
          </svg>
        </button>`;
      actions.querySelector('.btn-card-add-pl').addEventListener('click', () => this.openAddToPlaylistModal(item));
      const fav = actions.querySelector('.btn-card-fav');
      fav.setAttribute('aria-pressed', String(this.isTrackFavorite(item)));
      fav.addEventListener('click', async () => {
        const saved = await this.toggleFavorite(item, fav);
        fav.setAttribute('aria-pressed', String(saved));
      });
      actions.prepend(download);
      card.appendChild(actions);
    }
    return card;
  }

  bindFilterScroll(strip) {
    const prev = strip.previousElementSibling;
    const next = strip.nextElementSibling;
    const syncArrows = () => {
      if (!strip.clientWidth) return;
      const hasOverflow = strip.scrollWidth > strip.parentElement.clientWidth + 8;
      prev.hidden = next.hidden = !hasOverflow;
      prev.disabled = strip.scrollLeft < 1;
      next.disabled = strip.scrollLeft + strip.clientWidth >= strip.scrollWidth - 1;
    };
    new ResizeObserver(syncArrows).observe(strip);
    document.fonts.ready.then(syncArrows);
    strip.addEventListener('scroll', syncArrows, { passive: true });
    prev.addEventListener('click', () => strip.scrollBy(-strip.clientWidth * 0.8, 0));
    next.addEventListener('click', () => strip.scrollBy(strip.clientWidth * 0.8, 0));
  }

  renderHomeAlbums() {
    const target = document.getElementById('home-album-grid');
    if (!target) return;
    const featured = new Set(this.featuredAlbums.map(album => album.query));
    const albums = this.albumCatalog.filter(album => !featured.has(album.query)).slice(0, 4);
    target.replaceChildren(...albums.map(album => this.createAlbumCard(album)));
    target.closest('section').hidden = !albums.length;
  }

  renderHomeShelves(data, lead) {
    // The feed may reuse the same video in several categories. Give it one place.
    const ids = new Set();
    const names = new Set();
    const pick = (source, count) => {
      const selected = [];
      for (const song of source || []) {
        if (!song?.title || !(song.id || song.youtube_id)) continue;
        if ((song.cover_url || song.cover || '').includes('aida-public/')) continue;
        const id = String(song.youtube_id || song.id).replace(/^yt_/, '');
        const name = [song.title, song.artist].join(' ').trim().toLowerCase();
        if (ids.has(id) || names.has(name)) continue;
        selected.push(song);
        ids.add(id);
        names.add(name);
        if (selected.length === count) break;
      }
      return selected;
    };
    const leadTracks = pick(lead, 8);
    const trending = pick(data.trending, 8);
    const similar = pick(data.similar_to?.tracks, 4);
    const quick = pick([...(data.quick_picks || []), ...(data.tracks || [])], 8);
    const render = (id, tracks, compact) => {
      const grid = document.getElementById(id);
      grid.closest('section').hidden = !tracks.length;
      grid.replaceChildren(...tracks.map((track, index) => compact
        ? this.createSongRow(track, () => this.startCollection(tracks, index))
        : this.createYtMusicCard(track)));
    };
    render('home-quick-grid', quick, true);
    render('home-trending-grid', trending, true);
    render('home-artist-grid', similar, false);
    const artist = data.similar_to?.artist || '';
    document.getElementById('home-artist-title').textContent = artist ? `Gợi ý từ ${artist}` : 'Khám phá thêm';
    document.getElementById('home-artist-more').onclick = () => this.openSearch(artist);
    document.getElementById('home-quick-play').onclick = () => this.startCollection(quick);
    return leadTracks;
  }

  // Some deployments only send the first shelf. Fill the rest from their
  // existing metadata endpoints without holding up the first screen.
  async completeHomeShelves(data, lead, request) {
    const load = async (action, category) => {
      const params = new URLSearchParams({ action, category, limit: 12 });
      try {
        const res = await fetch(`api/endpoints/tracks.php?${params}`, { signal: request.signal });
        const response = res.ok && await res.json();
        return response?.success ? response.tracks : [];
      } catch { return []; }
    };
    const [quick_picks, trending] = await Promise.all([load('search', 'chill'), load('explore', 'vpop')]);
    if (this.feedRequest === request) this.renderHomeShelves({ ...data, quick_picks, trending }, lead);
  }

  bindHomeMoodChips() {
    document.getElementById('home-album-more').onclick = () => this.switchView('albums');
    document.getElementById('home-trending-more').onclick = () => this.switchView('explore');
    const strip = document.getElementById('home-mood-chips');
    this.bindFilterScroll(strip);
    strip.addEventListener('click', event => {
      const chip = event.target.closest('[data-mood]');
      if (!chip) return;
      this.loadInitialFeed(chip.dataset.mood);
    });
  }

  async loadInitialFeed(moodCategory = 'all') {
    this.homeMood = moodCategory;
    const grid = document.getElementById('home-made-for-you-grid');
    const title = document.getElementById('home-made-for-you-title');
    for (const chip of document.querySelectorAll('#home-mood-chips [data-mood]')) {
      const selected = chip.dataset.mood === moodCategory;
      chip.setAttribute('aria-pressed', String(selected));
      if (selected) {
        title.textContent = moodCategory === 'all' ? 'Gợi ý cho bạn' : chip.textContent;
        if (chip.offsetWidth) chip.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      }
    }

    // A slow response for a previous mood must never replace the current selection.
    this.feedRequest?.abort();
    const request = this.feedRequest = new AbortController();
    const timeout = setTimeout(() => request.abort(), 20000);
    const showStatus = (message, retry = false) => {
      const status = document.createElement('div');
      status.className = 'feed-message';
      status.textContent = message;
      if (retry) {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = 'Thử lại';
        button.addEventListener('click', () => this.loadInitialFeed(moodCategory));
        status.appendChild(button);
      }
      grid.replaceChildren(status);
    };
    grid.setAttribute('aria-busy', 'true');
    showStatus('Đang tải bài hát…');
    try {
      const uid = this.getCloudUid() || this.currentUser?.id || this.currentUser?.email;
      const params = new URLSearchParams({ action: 'initial_feed', category: moodCategory });
      if (uid) params.set('user_id', uid);
      const personal = moodCategory === 'all' || moodCategory === 'supermix';
      if (personal) {
        const vector = this.buildUserTasteVector();
        for (const [key, limit] of [['seed_ids', 10], ['taste_artists', 10], ['taste_genres', 6]]) {
          if (vector[key].length) params.set(key, vector[key].slice(0, limit).join(','));
        }
        if (vector.taste_source) params.set('taste_source', vector.taste_source);
      }

      const res = await fetch(`api/endpoints/tracks.php?${params}`, {
        credentials: 'include', signal: request.signal
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (this.feedRequest !== request) return;
      if (!data?.success) throw new Error('Feed unavailable');

      if (data.featured_albums?.length) this.setFeaturedAlbums(data.featured_albums);
      const shelf = [data.made_for_you, data.tracks, data.quick_picks]
        .find(list => Array.isArray(list) && list.length);
      if (!shelf) {
        showStatus('Chưa có bài hát phù hợp', true);
        return;
      }
      if (personal || !this.tracks || this.tracks.length <= 4) {
        const tracks = data.tracks?.length ? data.tracks : shelf;
        this.tracks = tracks.map(t => {
          const cover = t.cover_url || t.cover || (t.youtube_id ? `https://i.ytimg.com/vi/${t.youtube_id}/hqdefault.jpg` : '');
          return {
            ...t, id: t.id || 'yt_' + t.youtube_id, db_id: t.db_id || t.id,
            album: t.album || 'YouTube Music', cover, cover_url: cover,
            source_type: t.source_type || (t.audio_url ? 'stream' : t.youtube_id ? 'youtube' : 'database')
          };
        });
        if (this.currentTrack) {
          const key = this.trackKey(this.currentTrack);
          let index = this.tracks.findIndex(t => this.trackKey(t) === key);
          if (index < 0) index = this.tracks.length;
          this.tracks[index] = this.currentTrack;
          this.currentTrackIndex = index;
          this.updateUI();
        }
      }
      const lead = this.renderHomeShelves(data, shelf);
      if (!lead.length) showStatus('Chưa có bài hát phù hợp', true);
      else grid.replaceChildren(...lead.map(track => this.createYtMusicCard(track)));
      if (!data.trending && !data.quick_picks) {
        grid.setAttribute('aria-busy', 'false');
        await this.completeHomeShelves(data, shelf, request);
        if (this.feedRequest !== request) return;
      }
      const profile = this.getYouTubeTasteProfile();
      if (moodCategory === 'all' && profile?.source === 'youtube_oauth' && profile.liked_music_count > 0) {
        title.textContent = 'Theo gu nhạc YouTube của bạn';
      }
    } catch (error) {
      if (this.feedRequest !== request) return;
      showStatus('Không tải được bài hát', true);
      console.warn('Load initial feed error:', error);
    } finally {
      clearTimeout(timeout);
      if (this.feedRequest === request) {
        this.feedRequest = null;
        grid.setAttribute('aria-busy', 'false');
      }
    }
  }

  async loadFeaturedAlbums() {
    const request = ++this.featuredRequest;
    try {
      const res = await fetch('api/endpoints/tracks.php?action=featured_albums');
      if (!res.ok) return;
      const data = await res.json();
      if (request === this.featuredRequest && data?.success) this.setFeaturedAlbums(data.albums);
    } catch (error) {
      console.warn('Featured albums load error:', error);
    }
  }

  setFeaturedAlbums(albums) {
    if (!Array.isArray(albums)) return;
    const usable = albums.filter(album => album?.title);
    if (!usable.length) return;
    this.featuredRequest++;
    const title = this.featuredAlbums[this.featuredAlbumIndex]?.title;
    this.featuredAlbums = usable;
    this.renderHomeAlbums();
    this.renderFeaturedAlbum(Math.max(0, usable.findIndex(album => album.title === title)));
  }

  renderFeaturedAlbum(index) {
    const count = this.featuredAlbums.length;
    const direction = Math.sign(index - this.featuredAlbumIndex);
    this.featuredAlbumIndex = (index + count) % count;
    const album = this.featuredAlbums[this.featuredAlbumIndex];
    const title = document.getElementById('hero-track-title');
    const artist = document.getElementById('hero-track-artist');
    const cover = document.getElementById('hero-track-cover');
    const changed = title.textContent !== album.title;
    title.textContent = title.title = album.title;
    artist.textContent = artist.title = album.artist || '';
    this.setAlbumCover(cover, album);
    document.getElementById('hero-cover-container').setAttribute('aria-label', `Xem album ${album.title}`);
    document.getElementById('hero-album-indicators').hidden = count < 2;
    document.getElementById('hero-position').textContent = `${this.featuredAlbumIndex + 1} / ${count}`;
    if (changed && direction && !this.prefersReducedMotion && title.animate) {
      const easing = getComputedStyle(title).getPropertyValue('--ease').trim() || 'ease-out';
      for (const element of [cover.parentElement, title, artist]) {
        element.animate([
          { opacity: .45, transform: `translateX(${direction * 8}px)` },
          { opacity: 1, transform: 'none' }
        ], { duration: 280, easing });
      }
    }
    this.updateFeaturedSaveButton();
    this.updateFeaturedPlayButton();
  }

  isCurrentFeaturedAlbum() {
    const album = this.featuredAlbums[this.featuredAlbumIndex];
    return !!(album && this.currentTrack?.albumQuery === (album.query || album.title));
  }

  updateFeaturedPlayButton() {
    const playing = this.isPlaying && this.isCurrentFeaturedAlbum();
    const heroLabel = document.getElementById('hero-play-text');
    const heroIcon = document.querySelector('#hero-play-btn svg');
    if (heroLabel && heroIcon) {
      heroLabel.textContent = playing ? 'Tạm dừng' : 'Phát ngay';
      heroIcon.innerHTML = playing
        ? '<path fill="currentColor" d="M3 2h3v12H3zM10 2h3v12h-3z"/>'
        : '<polygon fill="currentColor" points="4,2 14,8 4,14"/>';
    }
  }

  updateFeaturedSaveButton() {
    const album = this.featuredAlbums[this.featuredAlbumIndex];
    const saved = this.isAlbumFavorited(album);
    const button = document.getElementById('hero-save-album-btn');
    button.setAttribute('aria-pressed', String(saved));
    button.title = saved ? 'Bỏ lưu album' : 'Lưu album vào thư viện';
    document.getElementById('hero-save-text').textContent = saved ? 'Đã lưu' : 'Lưu album';
  }

  bindHeroEvents() {
    const current = () => this.featuredAlbums[this.featuredAlbumIndex];
    const title = document.getElementById('hero-track-title');
    const cover = document.getElementById('hero-track-cover');
    // The existing cover and album remain actionable before a feed is available.
    this.setFeaturedAlbums([{
      id: title.dataset.query,
      title: title.textContent,
      query: title.dataset.query,
      cover: cover.src,
      artist: document.getElementById('hero-track-artist').textContent
    }]);
    const banner = document.getElementById('hero-section-banner');
    const rotate = document.getElementById('hero-rotate');
    let timer;
    rotate.addEventListener('click', () => {
      const enabled = rotate.getAttribute('aria-pressed') !== 'true';
      rotate.setAttribute('aria-pressed', String(enabled));
      clearInterval(timer);
      if (!enabled) return;
      timer = setInterval(() => {
        if (document.hidden || this.featuredAlbums.length < 2 || !banner.offsetWidth) return;
        if (banner.matches(':hover') || (banner.contains(document.activeElement) && document.activeElement !== rotate)) return;
        this.renderFeaturedAlbum(this.featuredAlbumIndex + 1);
      }, 5000);
    });
    document.getElementById('hero-prev').addEventListener('click', () => this.renderFeaturedAlbum(this.featuredAlbumIndex - 1));
    document.getElementById('hero-next').addEventListener('click', () => this.renderFeaturedAlbum(this.featuredAlbumIndex + 1));
    document.getElementById('hero-play-btn').addEventListener('click', () => {
      if (this.isCurrentFeaturedAlbum()) this.togglePlay();
      else this.playAlbumDirect(current().query || current().title);
    });
    document.getElementById('hero-save-album-btn').addEventListener('click', () => this.toggleAlbumFavorite(current()));
    document.getElementById('hero-cover-container').addEventListener('click', () => this.openAlbumDetail(current()));
    title.addEventListener('click', () => this.openAlbumDetail(current()));
  }

  getUserId() {
    return this.currentUser?.id || 'guest';
  }

  // -------------------------------------------------------------
  // Google Account YouTube Music-Only Taste Sync & Hybrid Vector Engine
  // Strictly filters categoryId === "10" (Music), 45s-720s, zero vlogs/gaming
  // -------------------------------------------------------------
  getYouTubeTasteStorageKey() {
    const uid = (typeof this.getCloudUid === 'function' ? this.getCloudUid() : '') || this.currentUser?.email || this.currentUser?.id || 'guest';
    return 'minhduc_yt_taste_' + String(uid).toLowerCase().replace(/[^a-z0-9_]/g, '_');
  }

  getYouTubeTasteProfile() {
    try {
      const raw = localStorage.getItem(this.getYouTubeTasteStorageKey());
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  saveYouTubeTasteProfile(profile) {
    try {
      localStorage.setItem(this.getYouTubeTasteStorageKey(), JSON.stringify(profile));
    } catch (e) {}
    this.updateYouTubeTasteSyncStatusUI();
    // Persist taste profile to Cloud Firestore so this Google account keeps its synced taste on every device
    this.saveCloudYouTubeTasteProfile(profile).catch(() => {});
  }

  async saveCloudYouTubeTasteProfile(profile) {
    try {
      const uid = typeof this.getCloudUid === 'function' ? this.getCloudUid() : '';
      const cfg = window.__FIREBASE_CONFIG__;
      if (!uid || uid === 'guest' || !cfg || !cfg.projectId || !cfg.apiKey) return;
      const cleanUid = String(uid).toLowerCase().replace(/[^a-z0-9_]/g, '_');
      const url = `https://firestore.googleapis.com/v1/projects/${cfg.projectId}/databases/(default)/documents/users/${cleanUid}/preferences/yt_taste?key=${cfg.apiKey}`;
      const fields = {
        source: { stringValue: String(profile.source || 'youtube_oauth') },
        synced_at: { integerValue: String(profile.synced_at || Date.now()) },
        liked_music_count: { integerValue: String(profile.liked_music_count || 0) },
        seed_video_ids: { arrayValue: { values: (profile.seed_video_ids || []).map(id => ({ stringValue: String(id) })) } },
        top_artists: { arrayValue: { values: (profile.top_artists || []).map(a => ({ stringValue: String(a) })) } }
      };
      await fetch(url, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fields })
      });
    } catch (e) {}
  }

  async loadCloudYouTubeTasteProfile(uid) {
    try {
      const cfg = window.__FIREBASE_CONFIG__;
      if (!uid || uid === 'guest' || !cfg || !cfg.projectId || !cfg.apiKey) return null;
      const cleanUid = String(uid).toLowerCase().replace(/[^a-z0-9_]/g, '_');
      const url = `https://firestore.googleapis.com/v1/projects/${cfg.projectId}/databases/(default)/documents/users/${cleanUid}/preferences/yt_taste?key=${cfg.apiKey}`;
      const res = await fetch(url);
      if (!res.ok) return null;
      const doc = await res.json();
      if (!doc || !doc.fields) return null;
      const f = doc.fields;
      const remoteProfile = {
        source: f.source?.stringValue || 'youtube_oauth',
        synced_at: parseInt(f.synced_at?.integerValue || '0', 10) || Date.now(),
        liked_music_count: parseInt(f.liked_music_count?.integerValue || '0', 10) || 0,
        seed_video_ids: (f.seed_video_ids?.arrayValue?.values || []).map(v => v.stringValue).filter(Boolean),
        top_artists: (f.top_artists?.arrayValue?.values || []).map(v => v.stringValue).filter(Boolean)
      };
      const localP = this.getYouTubeTasteProfile();
      if (!localP || (remoteProfile.synced_at > (localP.synced_at || 0))) {
        localStorage.setItem(this.getYouTubeTasteStorageKey(), JSON.stringify(remoteProfile));
        this.updateYouTubeTasteSyncStatusUI();
        if (remoteProfile.seed_video_ids.length > 0 || remoteProfile.top_artists.length > 0) {
          this.loadInitialFeed('all');
        }
      }
      return remoteProfile;
    } catch (e) {
      return null;
    }
  }

  /**
   * Consumes a YouTube OAuth access token left in sessionStorage (e.g. from auth.html or mobile redirect)
   */
  async consumePendingYouTubeOAuthSync() {
    try {
      const pendingToken = sessionStorage.getItem('minhduc_yt_oauth_token');
      if (pendingToken) {
        sessionStorage.removeItem('minhduc_yt_oauth_token');
        await this.syncYouTubeMusicTasteWithAccessToken(pendingToken, true);
      }
    } catch (e) {}
  }

  /**
   * Automatic post-login hook for EVERY account:
   * 1) If OAuth accessToken was granted during Google sign-in -> immediately syncs YouTube Music-Only taste
   * 2) Loads Cloud Firestore favorites/history/taste for that account
   * 3) Immediately refreshes Home recommendations & Smart-Next Radio queue
   */
  async autoSyncAfterAccountLogin(ytAccessToken = '') {
    try {
      const token = ytAccessToken || sessionStorage.getItem('minhduc_yt_oauth_token') || '';
      if (token) {
        sessionStorage.removeItem('minhduc_yt_oauth_token');
        await this.syncYouTubeMusicTasteWithAccessToken(token, true);
        return;
      }

      // No YouTube token yet: pull Firestore cloud data (including any previously synced yt_taste) & refresh feed
      const uid = typeof this.getCloudUid === 'function' ? this.getCloudUid() : '';
      if (uid && uid !== 'guest') {
        await this.loadCloudYouTubeTasteProfile(uid);
      }
      if (typeof this.onFirebaseReady === 'function') {
        await this.onFirebaseReady().catch(() => {});
      }
      this.loadInitialFeed('all');
      if (this.currentTrack) {
        this.smartRadioQueue = [];
        this.currentRadioPromise = this.fetchRelatedRadioTracks(this.currentTrack, true);
      }
    } catch (e) {
      console.warn('[AutoSync Login Notice]:', e);
    }
  }

  /**
   * Core YouTube Data API v3 Music-Only Sync using a valid OAuth access_token.
   * Strictly filters categoryId === "10" (Music) + 45s-720s + non-music blocklist.
   */
  async syncYouTubeMusicTasteWithAccessToken(accessToken, silent = false) {
    if (!accessToken) return null;
    const headers = { Authorization: `Bearer ${accessToken}` };
    const seedIds = [];
    const seenSeed = new Set();
    const artistScore = new Map();

    const registerMusicVideo = (vid, weight = 5) => {
      if (!vid || !vid.id || !vid.snippet) return false;
      if (String(vid.snippet.categoryId) !== '10') return false;
      const dur = this.parseIso8601Duration(vid.contentDetails?.duration || '');
      const title = vid.snippet.title || '';
      const channel = vid.snippet.channelTitle || '';
      if (!this.isStrictMusicItem(title, channel, dur)) return false;

      if (!seenSeed.has(vid.id)) {
        seenSeed.add(vid.id);
        seedIds.push(vid.id);
      }
      const cleanArtist = this.cleanYouTubeArtistName(channel);
      if (cleanArtist && cleanArtist.length >= 2) {
        artistScore.set(cleanArtist, (artistScore.get(cleanArtist) || 0) + weight);
      }
      return true;
    };

    const likedRes = await fetch('https://www.googleapis.com/youtube/v3/videos?part=snippet,contentDetails&myRating=like&maxResults=50', { headers });
    if (!likedRes.ok) {
      const errJson = await likedRes.json().catch(() => ({}));
      const reason = errJson?.error?.message || `HTTP ${likedRes.status}`;
      if (!silent) throw new Error(`Không thể đọc YouTube Data API (${reason}).`);
      // Silent fallback to hybrid Firestore/local taste
      this.loadInitialFeed('all');
      return null;
    }

    const likedData = await likedRes.json();
    let musicCount = 0;
    (likedData.items || []).forEach(v => {
      if (registerMusicVideo(v, 5)) musicCount++;
    });

    // Scan up to 2 user playlists & verify categoryId === "10"
    try {
      const plRes = await fetch('https://www.googleapis.com/youtube/v3/playlists?part=snippet&mine=true&maxResults=10', { headers });
      if (plRes.ok) {
        const plData = await plRes.json();
        const playlists = (plData.items || []).slice(0, 2);
        const candidateIds = [];
        for (const pl of playlists) {
          const itemsRes = await fetch(`https://www.googleapis.com/youtube/v3/playlistItems?part=contentDetails&playlistId=${encodeURIComponent(pl.id)}&maxResults=25`, { headers });
          if (itemsRes.ok) {
            const itemsData = await itemsRes.json();
            (itemsData.items || []).forEach(it => {
              const vidId = it.contentDetails?.videoId;
              if (vidId && !seenSeed.has(vidId)) candidateIds.push(vidId);
            });
          }
        }
        if (candidateIds.length > 0) {
          const verifyRes = await fetch(`https://www.googleapis.com/youtube/v3/videos?part=snippet,contentDetails&id=${encodeURIComponent(candidateIds.slice(0, 40).join(','))}`, { headers });
          if (verifyRes.ok) {
            const verifyData = await verifyRes.json();
            (verifyData.items || []).forEach(v => {
              if (registerMusicVideo(v, 4)) musicCount++;
            });
          }
        }
      }
    } catch (_) {}

    // Scan subscribed Music / Official Artist / Topic channels
    try {
      const subRes = await fetch('https://www.googleapis.com/youtube/v3/subscriptions?part=snippet&mine=true&maxResults=50', { headers });
      if (subRes.ok) {
        const subData = await subRes.json();
        (subData.items || []).forEach(s => {
          const chTitle = s.snippet?.title || '';
          if (/(- Topic|VEVO|Music|Records|Entertainment|Official)/i.test(chTitle)) {
            const cleanCh = this.cleanYouTubeArtistName(chTitle);
            if (cleanCh && cleanCh.length >= 2) {
              artistScore.set(cleanCh, (artistScore.get(cleanCh) || 0) + 2.5);
            }
          }
        });
      }
    } catch (_) {}

    const topArtists = Array.from(artistScore.entries())
      .sort((a, b) => b[1] - a[1])
      .map(e => e[0])
      .slice(0, 12);

    const profile = {
      synced_at: Date.now(),
      source: 'youtube_oauth',
      seed_video_ids: seedIds.slice(0, 15),
      top_artists: topArtists,
      liked_music_count: musicCount
    };

    if (seedIds.length > 0 || topArtists.length > 0) {
      this.saveYouTubeTasteProfile(profile);
      const artistInput = document.getElementById('input-taste-artists');
      if (artistInput && topArtists.length > 0) {
        artistInput.value = topArtists.slice(0, 6).join(', ');
      }
      this.showToast(`Đã tự động đồng bộ ${musicCount} bài nhạc từ YouTube (${topArtists.slice(0, 3).join(', ') || 'Music'})!`, 'success');
    }

    // Immediately refresh Home & Smart-Next Radio with the synced taste!
    this.loadInitialFeed('all');
    if (this.currentTrack) {
      this.smartRadioQueue = [];
      this.currentRadioPromise = this.fetchRelatedRadioTracks(this.currentTrack, true);
    }
    return profile;
  }

  updateYouTubeTasteSyncStatusUI() {
    const el = document.getElementById('yt-taste-sync-status');
    if (!el) return;
    const p = this.getYouTubeTasteProfile();
    if (p && p.source === 'youtube_oauth' && (p.liked_music_count > 0 || (p.top_artists && p.top_artists.length > 0))) {
      const topPreview = (p.top_artists || []).slice(0, 3).join(', ');
      el.textContent = `Đã đồng bộ ${p.liked_music_count || p.seed_video_ids?.length || 0} bài nhạc · ${topPreview || 'YouTube Music'}`;
      el.className = 'font-mono text-[10px] font-bold text-secondary truncate';
    } else {
      const vec = this.buildUserTasteVector();
      if (vec.seed_ids.length > 0 || vec.taste_artists.length > 0) {
        el.textContent = 'Đang dùng lịch sử nghe và bài hát yêu thích';
      } else {
        el.textContent = 'Chưa đồng bộ YouTube';
      }
      el.className = 'font-mono text-[10px] text-outline truncate';
    }
  }

  parseIso8601Duration(iso = '') {
    const m = String(iso).match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
    if (!m) return 0;
    return (parseInt(m[1] || '0', 10) * 3600) + (parseInt(m[2] || '0', 10) * 60) + parseInt(m[3] || '0', 10);
  }

  cleanYouTubeArtistName(channelTitle = '') {
    return String(channelTitle || '')
      .replace(/\s*-\s*Topic$/i, '')
      .replace(/\s*Official(\s*Channel|\s*Music|\s*Artist)?$/i, '')
      .replace(/VEVO$/i, '')
      .trim();
  }

  isStrictMusicItem(title = '', channel = '', durationSec = 0) {
    if (durationSec < 45 || durationSec > 720) return false;
    const text = `${title} ${channel}`.toLowerCase();
    const blocked = [
      /\bgameplay\b/i, /\bgaming\b/i, /\blivestream\b/i, /\blive\s*stream\b/i,
      /\bvlog\b/i, /\breview\b/i, /\bpodcast\b/i, /\breaction\b/i,
      /\binterview\b/i, /\bphỏng\s*vấn\b/i, /\bhậu\s*trường\b/i, /\bbehind\s*the\s*scenes\b/i,
      /\btrailer\b/i, /\bphim\b/i, /\btập\s*\d+\b/i, /\btin\s*tức\b/i,
      /\bthời\s*sự\b/i, /\bunboxing\b/i, /\btutorial\b/i, /\baudiobook\b/i,
      /\bsách\s*nói\b/i, /\bthuyết\s*pháp\b/i, /\b#shorts\b/i
    ];
    return !blocked.some(rx => rx.test(text));
  }

  /**
   * Builds a unified weighted taste vector for the logged-in Google account:
   * Weight 5: YouTube OAuth Liked Music & Playlists (strictly categoryId === "10")
   * Weight 4: MinhDucEar Favorites
   * Weight 3: MinhDucEar Listening History
   * Weight 2: Manual Music Taste genres & custom artists
   */
  buildUserTasteVector() {
    const seedIds = [];
    const seenSeeds = new Set();
    const artistWeights = new Map();
    const genres = [];
    let tasteSource = '';

    const addSeed = (id) => {
      if (id && /^[a-zA-Z0-9_-]{8,15}$/.test(id) && !seenSeeds.has(id)) {
        seenSeeds.add(id);
        seedIds.push(id);
      }
    };
    const addArtist = (name, weight) => {
      const clean = this.cleanYouTubeArtistName(name);
      if (!clean || clean.length < 2 || /^(youtube music|nghệ sĩ|nghệ sĩ youtube|unknown artist|minhducear)$/i.test(clean)) return;
      artistWeights.set(clean, (artistWeights.get(clean) || 0) + weight);
    };

    // 1. YouTube OAuth Synced Music-Only Profile (Highest Weight)
    const ytProfile = this.getYouTubeTasteProfile();
    if (ytProfile && ytProfile.source === 'youtube_oauth') {
      tasteSource = 'youtube_oauth';
      (ytProfile.seed_video_ids || []).forEach(addSeed);
      (ytProfile.top_artists || []).forEach((a, i) => addArtist(a, Math.max(3, 8 - i * 0.4)));
    }

    // 2. MinhDucEar Favorites (Weight 4)
    try {
      const favKey = typeof this.getFavoritesStorageKey === 'function' ? this.getFavoritesStorageKey() : 'minhduc_local_favorites';
      const favs = (Array.isArray(this.currentFavoritesList) && this.currentFavoritesList.length > 0)
        ? this.currentFavoritesList
        : JSON.parse(localStorage.getItem(favKey) || '[]');
      (favs || []).slice(0, 12).forEach(f => {
        const yId = f.youtube_id || (typeof f.id === 'string' && f.id.startsWith('yt_') ? f.id.substring(3) : '');
        addSeed(yId);
        addArtist(f.artist, 4);
      });
    } catch (e) {}

    // 3. MinhDucEar Recent Listening History (Weight 3)
    try {
      const histKey = typeof this.getHistoryStorageKey === 'function' ? this.getHistoryStorageKey() : 'minhduc_recent_history';
      const hist = (Array.isArray(this.allHistoryList) && this.allHistoryList.length > 0)
        ? this.allHistoryList
        : JSON.parse(localStorage.getItem(histKey) || '[]');
      (hist || []).slice(0, 15).forEach(h => {
        const yId = h.youtube_id || (typeof h.id === 'string' && h.id.startsWith('yt_') ? h.id.substring(3) : '');
        addSeed(yId);
        addArtist(h.artist, 3);
      });
    } catch (e) {}

    // 4. Manual Music Taste Settings (Weight 2)
    try {
      const knownGenres = new Set(['lofi', 'synthwave', 'chillhop', 'ballad', 'acoustic', 'anime', 'vpop', 'edm', 'jazz', 'usuk', 'chill']);
      const rawTaste = (this.currentUser && this.currentUser.music_taste)
        || localStorage.getItem('minhduc_taste_' + (typeof this.getUserId === 'function' ? this.getUserId() : 'guest'))
        || '';
      rawTaste.split(',').map(s => s.trim()).filter(Boolean).forEach(item => {
        if (knownGenres.has(item.toLowerCase())) {
          genres.push(item.toLowerCase());
        } else {
          addArtist(item, 2.5);
        }
      });
    } catch (e) {}

    const sortedArtists = Array.from(artistWeights.entries())
      .sort((a, b) => b[1] - a[1])
      .map(entry => entry[0])
      .slice(0, 12);

    if (!tasteSource && (seedIds.length > 0 || sortedArtists.length > 0)) {
      tasteSource = 'hybrid_history';
    }

    return {
      seed_ids: seedIds.slice(0, 15),
      taste_artists: sortedArtists,
      taste_genres: [...new Set(genres)],
      taste_source: tasteSource
    };
  }

  /**
   * User-initiated YouTube OAuth Music-Only Taste Sync (scope: youtube.readonly)
   * Reads ONLY Music items (categoryId === "10") from Liked Videos, Music Playlists & Music Channels.
   */
  async syncYouTubeMusicTaste(btnEl = null) {
    const clientId = window.__GOOGLE_CLIENT_ID__ || '682003556218-uinu1m45sorg1r7hqtchpv33l6c8l6vl.apps.googleusercontent.com';
    const alertBox = document.getElementById('alert-taste-msg');

    const showNotice = (msg, isError = false) => {
      if (alertBox) {
        alertBox.className = isError
          ? 'p-2.5 rounded-lg text-xs font-cyber-vi border bg-red-500/15 border-red-500/40 text-red-300'
          : 'p-2.5 rounded-lg text-xs font-cyber-vi border bg-secondary/15 border-secondary/40 text-secondary';
        alertBox.textContent = msg;
        alertBox.classList.remove('hidden');
      }
      this.showToast(msg, isError ? 'error' : 'info');
    };

    if (!window.google || !window.google.accounts || !window.google.accounts.oauth2) {
      showNotice('Thư viện Google OAuth đang tải. Vui lòng thử lại sau vài giây!', true);
      return;
    }

    const origHtml = btnEl ? btnEl.innerHTML : '';
    const setBusy = (busy) => {
      if (!btnEl) return;
      btnEl.disabled = busy;
      btnEl.innerHTML = busy
        ? '<span class="w-3.5 h-3.5 border-2 border-secondary border-t-transparent animate-spin rounded-full"></span><span>ĐANG QUÉT NHẠC...</span>'
        : origHtml;
    };

    setBusy(true);
    try {
      const tokenClient = window.google.accounts.oauth2.initTokenClient({
        client_id: clientId,
        scope: 'https://www.googleapis.com/auth/youtube.readonly',
        callback: async (tokenResp) => {
          if (!tokenResp || tokenResp.error || !tokenResp.access_token) {
            setBusy(false);
            showNotice('Bạn chưa cấp quyền đọc nhạc YouTube. Hệ thống vẫn dùng chế độ Hybrid tự học từ lịch sử nghe.', true);
            return;
          }

          try {
            const headers = { Authorization: `Bearer ${tokenResp.access_token}` };
            const seedIds = [];
            const seenSeed = new Set();
            const artistScore = new Map();

            const registerMusicVideo = (vid, weight = 5) => {
              if (!vid || !vid.id || !vid.snippet) return false;
              // STRICT LAYER 1: Official YouTube Music category ONLY (categoryId === "10")
              if (String(vid.snippet.categoryId) !== '10') return false;
              const dur = this.parseIso8601Duration(vid.contentDetails?.duration || '');
              const title = vid.snippet.title || '';
              const channel = vid.snippet.channelTitle || '';
              // STRICT LAYER 2: Duration 45s-720s + non-music keyword filter
              if (!this.isStrictMusicItem(title, channel, dur)) return false;

              if (!seenSeed.has(vid.id)) {
                seenSeed.add(vid.id);
                seedIds.push(vid.id);
              }
              const cleanArtist = this.cleanYouTubeArtistName(channel);
              if (cleanArtist && cleanArtist.length >= 2) {
                artistScore.set(cleanArtist, (artistScore.get(cleanArtist) || 0) + weight);
              }
              return true;
            };

            // A) Fetch Liked Videos & filter strictly for categoryId === "10" (Music)
            const likedRes = await fetch('https://www.googleapis.com/youtube/v3/videos?part=snippet,contentDetails&myRating=like&maxResults=50', { headers });
            if (!likedRes.ok) {
              const errJson = await likedRes.json().catch(() => ({}));
              const reason = errJson?.error?.message || `HTTP ${likedRes.status}`;
              throw new Error(`Không thể đọc YouTube Data API (${reason}). Hãy đảm bảo YouTube Data API v3 đã được bật trong Google Cloud Console.`);
            }
            const likedData = await likedRes.json();
            let musicCount = 0;
            (likedData.items || []).forEach(v => {
              if (registerMusicVideo(v, 5)) musicCount++;
            });

            // B) Fetch user's Music Playlists (up to 2 playlists -> verify each item categoryId === "10")
            try {
              const plRes = await fetch('https://www.googleapis.com/youtube/v3/playlists?part=snippet&mine=true&maxResults=10', { headers });
              if (plRes.ok) {
                const plData = await plRes.json();
                const playlists = (plData.items || []).slice(0, 2);
                const candidateIds = [];
                for (const pl of playlists) {
                  const itemsRes = await fetch(`https://www.googleapis.com/youtube/v3/playlistItems?part=contentDetails&playlistId=${encodeURIComponent(pl.id)}&maxResults=25`, { headers });
                  if (itemsRes.ok) {
                    const itemsData = await itemsRes.json();
                    (itemsData.items || []).forEach(it => {
                      const vidId = it.contentDetails?.videoId;
                      if (vidId && !seenSeed.has(vidId)) candidateIds.push(vidId);
                    });
                  }
                }
                if (candidateIds.length > 0) {
                  const batchIds = candidateIds.slice(0, 40).join(',');
                  const verifyRes = await fetch(`https://www.googleapis.com/youtube/v3/videos?part=snippet,contentDetails&id=${encodeURIComponent(batchIds)}`, { headers });
                  if (verifyRes.ok) {
                    const verifyData = await verifyRes.json();
                    (verifyData.items || []).forEach(v => {
                      if (registerMusicVideo(v, 4)) musicCount++;
                    });
                  }
                }
              }
            } catch (_) {}

            // C) Fetch Subscribed Music Channels (- Topic / Official / VEVO / Music)
            try {
              const subRes = await fetch('https://www.googleapis.com/youtube/v3/subscriptions?part=snippet&mine=true&maxResults=50', { headers });
              if (subRes.ok) {
                const subData = await subRes.json();
                (subData.items || []).forEach(s => {
                  const chTitle = s.snippet?.title || '';
                  if (/(- Topic|VEVO|Music|Records|Entertainment|Official)/i.test(chTitle)) {
                    const cleanCh = this.cleanYouTubeArtistName(chTitle);
                    if (cleanCh && cleanCh.length >= 2) {
                      artistScore.set(cleanCh, (artistScore.get(cleanCh) || 0) + 2.5);
                    }
                  }
                });
              }
            } catch (_) {}

            const topArtists = Array.from(artistScore.entries())
              .sort((a, b) => b[1] - a[1])
              .map(e => e[0])
              .slice(0, 12);

            if (seedIds.length === 0 && topArtists.length === 0) {
              setBusy(false);
              showNotice('Tài khoản YouTube này chưa có bài nhạc nào được Thích (Music). Hãy chọn thêm thể loại/nghệ sĩ bên dưới!', true);
              return;
            }

            const profile = {
              synced_at: Date.now(),
              source: 'youtube_oauth',
              seed_video_ids: seedIds.slice(0, 15),
              top_artists: topArtists,
              liked_music_count: musicCount
            };
            this.saveYouTubeTasteProfile(profile);

            // Populate artists input so user can see what was detected
            const artistInput = document.getElementById('input-taste-artists');
            if (artistInput && topArtists.length > 0) {
              artistInput.value = topArtists.slice(0, 6).join(', ');
            }

            showNotice(`✅ Đã lọc & đồng bộ ${musicCount} bài nhạc thuần từ YouTube (${topArtists.slice(0, 4).join(', ')}). Đang cập nhật Trang chủ & Smart Radio...`, false);

            // Immediately refresh Home feed AND Smart-Next Radio Queue!
            this.loadInitialFeed('all');
            if (this.currentTrack) {
              this.smartRadioQueue = [];
              this.currentRadioPromise = this.fetchRelatedRadioTracks(this.currentTrack, true);
            }
          } catch (apiErr) {
            console.warn('[YouTube OAuth Sync Error]:', apiErr);
            showNotice(apiErr.message || 'Lỗi đồng bộ YouTube Data API.', true);
          } finally {
            setBusy(false);
          }
        }
      });

      tokenClient.requestAccessToken({ prompt: 'consent' });
    } catch (e) {
      setBusy(false);
      showNotice('Không thể khởi tạo cửa sổ cấp quyền Google OAuth.', true);
    }
  }

  // 14. Music Taste Modal (Tùy chỉnh gu âm nhạc tài khoản Google)
  bindMusicTasteModal() {
    const openBtn = document.getElementById('btn-open-taste-modal');
    const modal = document.getElementById('modal-music-taste');
    const closeBtn = document.getElementById('btn-close-taste-modal');
    const cancelBtn = document.getElementById('btn-cancel-taste');
    const saveBtn = document.getElementById('btn-save-taste-submit');
    const artistInput = document.getElementById('input-taste-artists');
    const genrePills = document.querySelectorAll('#taste-genre-pills .taste-chip');
    const alertBox = document.getElementById('alert-taste-msg');

    const closeModal = () => {
      if (modal) modal.classList.add('hidden');
      openBtn?.focus();
    };

    const ytSyncBtn = document.getElementById('btn-sync-youtube-taste');
    if (ytSyncBtn) {
      ytSyncBtn.addEventListener('click', () => this.syncYouTubeMusicTaste(ytSyncBtn));
    }

    if (openBtn) {
      openBtn.addEventListener('click', () => {
        if (!modal) return;
        modal.classList.remove('hidden');
        closeBtn.focus();
        if (alertBox) alertBox.classList.add('hidden');
        this.updateYouTubeTasteSyncStatusUI();

        // Prepopulate currently selected genres & artists
        let currentTasteStr = '';
        if (this.currentUser && this.currentUser.music_taste) {
          currentTasteStr = this.currentUser.music_taste;
        } else {
          currentTasteStr = localStorage.getItem('minhduc_taste_' + this.getUserId()) || 'lofi,synthwave,chill';
        }

        const tags = currentTasteStr.toLowerCase().split(',').map(s => s.trim());
        genrePills.forEach(pill => {
          const val = (pill.getAttribute('data-val') || '').toLowerCase();
          const isSelected = tags.some(t => t.includes(val) || val.includes(t));
          pill.setAttribute('aria-pressed', String(isSelected));
          pill.classList.toggle('bg-secondary', isSelected);
          pill.classList.toggle('text-black', isSelected);
          pill.classList.toggle('font-bold', isSelected);
          pill.classList.toggle('border-secondary', isSelected);
          pill.classList.toggle('text-gray-300', !isSelected);
          pill.classList.toggle('border-white/20', !isSelected);
        });

        // Prepopulate custom artists if stored
        if (artistInput) {
          const knownGenres = ['lofi', 'synthwave', 'chillhop', 'ballad', 'acoustic', 'anime', 'vpop', 'edm', 'jazz', 'usuk', 'chill'];
          const artists = tags.filter(t => !knownGenres.includes(t));
          artistInput.value = artists.join(', ');
        }
      });
    }

    if (closeBtn) closeBtn.addEventListener('click', closeModal);
    if (cancelBtn) cancelBtn.addEventListener('click', closeModal);
    if (modal) {
      modal.addEventListener('click', (e) => {
        if (e.target === modal) closeModal();
      });
    }

    // Global Escape key handler to dismiss any open modal (A11y)
    if (!this._hasGlobalEscModalHandler) {
      this._hasGlobalEscModalHandler = true;
      document.addEventListener('keydown', (e) => {
        if (e.key !== 'Escape') return;
        const modalIds = [
          'modal-app-settings',
          'modal-vevioz-download',
          'modal-music-taste',
          'modal-add-to-playlist',
          'modal-playlist-delete-confirm',
          'modal-playlist-edit',
          'modal-playlist-create'
        ];
        for (const id of modalIds) {
          const m = document.getElementById(id);
          if (m && !m.classList.contains('hidden')) {
            if (id === 'modal-vevioz-download') {
              this.closeVeviozModal();
            } else {
              m.classList.add('hidden');
              document.querySelector(`[aria-controls="${id}"]`)?.focus();
            }
            break;
          }
        }
      });
    }

    // Toggle genre selection
    genrePills.forEach(pill => {
      pill.addEventListener('click', () => {
        const isSelected = pill.classList.contains('bg-secondary');
        pill.setAttribute('aria-pressed', String(!isSelected));
        pill.classList.toggle('bg-secondary', !isSelected);
        pill.classList.toggle('text-black', !isSelected);
        pill.classList.toggle('font-bold', !isSelected);
        pill.classList.toggle('border-secondary', !isSelected);
        pill.classList.toggle('text-gray-300', isSelected);
        pill.classList.toggle('border-white/20', isSelected);
      });
    });

    // Submit save taste
    if (saveBtn) {
      saveBtn.addEventListener('click', async () => {
        const selectedGenres = [];
        document.querySelectorAll('#taste-genre-pills .taste-chip.bg-secondary').forEach(p => {
          const val = p.getAttribute('data-val');
          if (val) selectedGenres.push(val);
        });

        const artists = artistInput ? artistInput.value.trim() : '';
        const combined = [...selectedGenres];
        if (artists) combined.push(artists);
        const tasteStr = combined.join(', ');

        saveBtn.disabled = true;
        saveBtn.innerHTML = '<span class="w-3.5 h-3.5 border-2 border-black border-t-transparent animate-spin rounded-full"></span><span>Đang lưu...</span>';

        try {
          if (this.currentUser && this.currentUser.id) {
            const res = await fetch('api/endpoints/auth.php?action=save_taste', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                music_taste: selectedGenres.join(','),
                favorite_artists: artists
              })
            });
            const data = await res.json();
            if (data.success) {
              if (this.currentUser) this.currentUser.music_taste = tasteStr;
            }
          }

          localStorage.setItem('minhduc_taste_' + this.getUserId(), tasteStr);
          this.showToast('Đã lưu gu âm nhạc', 'success');

          // Refresh feed according to new personal taste
          this.loadInitialFeed('supermix');

          setTimeout(() => {
            closeModal();
            saveBtn.disabled = false;
            saveBtn.textContent = 'Lưu thay đổi';
          }, 400);
        } catch (e) {
          saveBtn.disabled = false;
          saveBtn.textContent = 'Lưu thay đổi';
          this.showToast('Lỗi lưu gu âm nhạc!', 'error');
        }
      });
    }
  }

  async loadWeeklyStats() {
    const uid = this.getCloudUid() || '';
    if (uid !== this.statsUser) {
      this.pendingSyncSeconds = 0;
      this.lastActiveTrack = null;
      this.statsUser = uid;
      this.initialLifetimeSeconds = this.initialWeeklySeconds = this.liveListeningSeconds = 0;
      this.weeklyDaySeconds.fill(0);
      this.weeklyTopTracks = [];
      this.sessionTracks.clear();
    }
    this.renderListeningStats();
    this.renderTopTracks();

    try {
      const url = `api/endpoints/stats.php?action=weekly_stats${uid ? '&user_id=' + encodeURIComponent(uid) : ''}`;
      const res = await fetch(url);
      const data = await res.json();
      if (!data?.success || this.statsUser !== uid) return;

      // Only the PHP week summary distinguishes account listening from seeded examples.
      if (!data.week_range || data.is_guest) return;
      const summary = data.summary || {};
      this.initialLifetimeSeconds = Number(summary.total_lifetime_seconds) || 0;
      this.initialWeeklySeconds = Number(summary.weekly_seconds) || 0;
      this.weeklyDaySeconds.fill(0);
      for (const day of data.seven_days_chart || []) {
        const i = Number(day.day_code) - 1;
        if (Number.isInteger(i) && i >= 0 && i < 7) {
          this.weeklyDaySeconds[i] = Math.max(0, Number(day.seconds) || 0);
        }
      }

      // An empty week can return catalogue-wide or all-time rankings.
      this.weeklyTopTracks = summary.weekly_tracks_count > 0 && Array.isArray(data.top_tracks)
        ? data.top_tracks.filter(t => t?.title && Number(t.plays_count) > 0).slice(0, 3)
        : [];
      this.renderListeningStats();
      this.renderTopTracks();
    } catch (err) {
      console.warn('Load weekly stats notice:', err);
    }
  }

  createRailTrack(track, meta, rank = 0) {
    const row = document.createElement('button');
    row.type = 'button';
    row.className = 'rail-row';
    const title = track.title || 'Bài hát';
    const artist = track.artist || 'YouTube Music';
    const cover = track.cover_url || track.cover || (track.youtube_id
      ? `https://i.ytimg.com/vi/${track.youtube_id}/hqdefault.jpg` : '');
    row.title = `${title} · ${artist}`;
    const lead = document.createElement('span');
    lead.setAttribute('aria-hidden', 'true');
    if (rank) {
      lead.className = 'rail-rank';
      lead.textContent = rank;
    } else {
      lead.className = 'rail-art';
      lead.textContent = title.slice(0, 1);
      if (cover) {
        const image = new Image();
        image.alt = '';
        image.loading = 'lazy';
        image.onerror = () => { lead.textContent = title.slice(0, 1); };
        image.src = cover;
        lead.replaceChildren(image);
      }
    }
    const info = document.createElement('span');
    info.className = 'rail-track';
    const name = document.createElement('span');
    name.textContent = title;
    const byline = document.createElement('span');
    byline.textContent = artist;
    info.append(name, byline);
    const detail = document.createElement('span');
    detail.textContent = meta;
    row.append(lead, info, detail);
    row.addEventListener('click', () => this.playTrackDirect({ ...track, cover_url: cover }));
    return row;
  }

  renderTopTracks() {
    const list = document.getElementById('sidebar-top-tracks-list');
    const period = document.getElementById('rail-ranking-period');
    if (!list) return;
    if (this.weeklyTopTracks.length) {
      if (period) period.textContent = 'Tuần này';
      list.replaceChildren(...this.weeklyTopTracks.map((track, i) =>
        this.createRailTrack(track, `${Number(track.plays_count).toLocaleString('vi-VN')} lượt`, i + 1)));
      return;
    }

    // Local history is deduplicated. Rank by actual listening time in this session.
    if (period) period.textContent = 'Phiên này';
    if (!this.sessionTracks.size) {
      list.textContent = 'Chưa có bài hát nào được phát';
      return;
    }
    const top = [...this.sessionTracks.values()].sort((a, b) => b.seconds - a.seconds).slice(0, 3);
    const rows = top.map((item, i) => {
      const time = this.formatListeningTime(item.seconds);
      if (!item.row) item.row = this.createRailTrack(item.track, time, i + 1);
      item.row.firstElementChild.textContent = i + 1;
      item.row.lastElementChild.textContent = time;
      return item.row;
    });
    if (rows.some((row, i) => list.children[i] !== row)) list.replaceChildren(...rows);
  }

  renderSidebarRecentTracks() {
    const list = document.getElementById('sidebar-recent-tracks-list');
    const count = document.getElementById('sidebar-recent-count');
    if (!list) return;
    if (count) count.textContent = '';
    list.textContent = 'Chưa có lịch sử nghe';
    try {
      const history = JSON.parse(localStorage.getItem(this.getHistoryStorageKey()) || '[]');
      if (!Array.isArray(history)) return;
      const timestamp = track => {
        const time = track.playedAt || track.played_at;
        return Number(time) || Date.parse(time) || 0;
      };
      const tracks = history.filter(t => t?.title || t?.youtube_id)
        .sort((a, b) => timestamp(b) - timestamp(a)).slice(0, 10);
      if (!tracks.length) return;
      if (count) count.textContent = `${tracks.length} bài`;
      list.replaceChildren(...tracks.map(track =>
        this.createRailTrack(track, this.getRelativeTime(timestamp(track)))));
    } catch (err) {
      list.textContent = 'Không đọc được lịch sử nghe';
    }
  }
}

// Global initialization
function initMinhDucPlayer() {
  if (!window.minhDucPlayer) {
    window.minhDucPlayer = new MinhDucAudioEngine();
    window.player = window.minhDucPlayer;
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initMinhDucPlayer);
} else {
  initMinhDucPlayer();
}
