<!DOCTYPE html>
<html class="dark" lang="vi">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
<base href="<?= basename(dirname($_SERVER['SCRIPT_NAME'])) === 'pages' ? '../' : './' ?>">
<title>MinhDucEar · Nghe nhạc</title>
<script>
  (function() {
    try {
      var urlP = new URLSearchParams(window.location.search);
      var saved = urlP.get('theme') || localStorage.getItem('minhduc_theme');
      if (saved === 'light') {
        document.documentElement.classList.remove('dark');
        document.documentElement.classList.add('light');
      } else {
        document.documentElement.classList.remove('light');
        document.documentElement.classList.add('dark');
      }
    } catch(e) {}
    function syncAppHeight() {
      var h = (window.visualViewport && window.visualViewport.height) || window.innerHeight;
      if (h > 0) document.documentElement.style.setProperty('--app-height', Math.floor(h) + 'px');
    }
    syncAppHeight();
    window.addEventListener('resize', syncAppHeight, { passive: true });
    window.addEventListener('orientationchange', syncAppHeight, { passive: true });
    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', syncAppHeight, { passive: true });
      window.visualViewport.addEventListener('scroll', syncAppHeight, { passive: true });
    }
  })();
</script>

  <script>
    window.__GOOGLE_CLIENT_ID__ = '682003556218-uinu1m45sorg1r7hqtchpv33l6c8l6vl.apps.googleusercontent.com';
    window.__FIREBASE_CONFIG__ = {
      apiKey: "AIzaSyA_dQjex_0sZj4h2rZl4Fb0Gk_aumJ-c0",
      authDomain: "minhducear-f055d.firebaseapp.com",
      projectId: "minhducear-f055d",
      storageBucket: "minhducear-f055d.firebasestorage.app",
      messagingSenderId: "682003556218",
      appId: "1:682003556218:web:a66ed9671fdfd3921fed7e",
      measurementId: "G-DJ1M200QYC"
    };
  </script>
  <!-- Google Identity Services (Sign-In & Cloud Sync) -->
  <script src="https://accounts.google.com/gsi/client" async defer></script>
  <!-- YouTube IFrame API -->
  <script src="https://www.youtube.com/iframe_api"></script>
  <!-- Bootstrap 5.3.3 CSS -->
  <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css" rel="stylesheet">
<link href="https://fonts.googleapis.com" rel="preconnect">
<link crossorigin href="https://fonts.gstatic.com" rel="preconnect">
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&amp;family=JetBrains+Mono:wght@400;500;600&amp;display=swap" rel="stylesheet">
<script src="https://cdn.tailwindcss.com"></script><script id="tailwind-config">tailwind.config = {
  darkMode: "class",
  theme: {
    extend: {
      "colors": {
        "on-secondary": "#00363c",
        "on-tertiary-fixed": "#3d0026",
        "on-tertiary-fixed-variant": "#85145a",
        "surface-container": "#201f22",
        "surface-dim": "#131316",
        "on-error": "#690005",
        "primary-fixed": "#e8ddff",
        "surface-container-lowest": "#0e0e10",
        "on-secondary-fixed": "#001f23",
        "on-surface": "#e5e1e5",
        "secondary": "#54d8e8",
        "on-tertiary": "#620040",
        "primary-container": "#a78bfa",
        "on-primary": "#381385",
        "surface-container-highest": "#353437",
        "on-surface-variant": "#cac4d4",
        "secondary-fixed": "#91f1ff",
        "surface-container-high": "#2a2a2c",
        "secondary-container": "#02aebe",
        "surface-variant": "#353437",
        "primary": "#cebdff",
        "inverse-primary": "#674bb5",
        "surface-bright": "#39393b",
        "tertiary": "#ffafd3",
        "on-secondary-fixed-variant": "#004f57",
        "surface-container-low": "#1c1b1e",
        "on-primary-fixed-variant": "#4f319c",
        "tertiary-container": "#f170b4",
        "on-primary-container": "#3c1989",
        "tertiary-fixed": "#ffd8e7",
        "on-secondary-container": "#003b42",
        "surface-tint": "#cebdff",
        "primary-fixed-dim": "#cebdff",
        "on-background": "#e5e1e5",
        "on-error-container": "#ffdad6",
        "inverse-surface": "#e5e1e5",
        "surface": "#131316",
        "error": "#ffb4ab",
        "inverse-on-surface": "#313033",
        "outline-variant": "#494552",
        "secondary-fixed-dim": "#54d8e8",
        "on-primary-fixed": "#21005e",
        "tertiary-fixed-dim": "#ffafd3",
        "outline": "#948e9d",
        "error-container": "#93000a",
        "background": "#131316",
        "on-tertiary-container": "#6a0045"
      },
      "borderRadius": {
        "DEFAULT": "0.25rem",
        "lg": "0.5rem",
        "xl": "0.75rem",
        "full": "9999px"
      },
      "spacing": {
        "space-xl": "2.5rem",
        "space-md": "1rem",
        "margin-mobile": "1rem",
        "gutter": "1.5rem",
        "margin": "2rem",
        "gutter-mobile": "0.75rem",
        "space-lg": "1.5rem",
        "space-xs": "0.25rem",
        "space-sm": "0.5rem"
      },
      "fontFamily": {
        "code-spec-lg": ["JetBrains Mono"],
        "code-spec-sm": ["JetBrains Mono"],
        "display-xl-mobile": ["Inter"],
        "headline-lg-mobile": ["Inter"],
        "title-sm": ["Inter"],
        "body-md": ["Inter"],
        "title-md": ["Inter"],
        "label-caps": ["JetBrains Mono"],
        "headline-md": ["Inter"],
        "body-sm": ["Inter"],
        "display-xl": ["Inter"],
        "headline-lg": ["Inter"],
        "body-lg": ["Inter"]
      },
      "fontSize": {
        "code-spec-lg": ["13px", {"lineHeight": "18px", "letterSpacing": "0.04em", "fontWeight": "600"}],
        "code-spec-sm": ["11px", {"lineHeight": "16px", "letterSpacing": "0.06em", "fontWeight": "500"}],
        "display-xl-mobile": ["32px", {"lineHeight": "38px", "letterSpacing": "-0.02em", "fontWeight": "800"}],
        "headline-lg-mobile": ["24px", {"lineHeight": "32px", "letterSpacing": "-0.01em", "fontWeight": "700"}],
        "title-sm": ["15px", {"lineHeight": "22px", "letterSpacing": "-0.005em", "fontWeight": "600"}],
        "body-md": ["14px", {"lineHeight": "22px", "letterSpacing": "0em", "fontWeight": "400"}],
        "title-md": ["18px", {"lineHeight": "26px", "letterSpacing": "-0.01em", "fontWeight": "600"}],
        "label-caps": ["10px", {"lineHeight": "14px", "letterSpacing": "0.12em", "fontWeight": "700"}],
        "headline-md": ["24px", {"lineHeight": "32px", "letterSpacing": "-0.015em", "fontWeight": "600"}],
        "body-sm": ["12px", {"lineHeight": "18px", "letterSpacing": "0.01em", "fontWeight": "400"}],
        "display-xl": ["56px", {"lineHeight": "64px", "letterSpacing": "-0.03em", "fontWeight": "800"}],
        "headline-lg": ["36px", {"lineHeight": "44px", "letterSpacing": "-0.02em", "fontWeight": "700"}],
        "body-lg": ["16px", {"lineHeight": "26px", "letterSpacing": "0em", "fontWeight": "400"}]
      }
    }
  }
}</script>
<link rel="stylesheet" href="assets/css/player.css?v=5.7.0">
</head>
<body class="relative overflow-hidden flex flex-col">
<header class="app-bar">
  <div class="brand-group">
    <button type="button" id="btn-mobile-nav-toggle" class="icon-action" aria-label="Mở menu" title="Mở menu" data-bs-toggle="offcanvas" data-bs-target="#mobile-nav-offcanvas" aria-controls="mobile-nav-offcanvas"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 5.5h18M3 12h18M3 18.5h18"/></svg></button>
    <button type="button" id="header-brand-logo" class="wordmark" aria-label="MinhDucEar, về trang chủ"><svg aria-hidden="true" width="32" height="32" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M3 14v4m6-10v16M15 4v24m6-19v14m6-10v6"/></svg>MinhDucEar</button>
  </div>
  <div class="app-search" role="search">
    <button type="button" id="global-search-btn" class="icon-action" aria-label="Tìm kiếm" title="Tìm kiếm"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="10.5" cy="10.5" r="7"/><path d="m16 16 5 5"/></svg></button>
    <input id="global-search-input" aria-controls="search-quick-dropdown" type="search" placeholder="Tìm bài hát, nghệ sĩ, album" aria-label="Tìm bài hát, nghệ sĩ, album" aria-keyshortcuts="Control+k Meta+k" autocomplete="off">
    <kbd>Ctrl K</kbd>
    <div id="search-quick-dropdown" class="hidden custom-scroll"></div>
  </div>
  <div class="app-tools">
    <span class="listening-time" title="Tổng thời gian nghe"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 14v-2a9 9 0 0 1 18 0v2M3 14a2 2 0 0 1 2-2h2v8H5a2 2 0 0 1-2-2zm18 0a2 2 0 0 0-2-2h-2v8h2a2 2 0 0 0 2-2z"/></svg><span id="header-listening-hours">0 phút</span></span>
    <button type="button" id="btn-mobile-search-toggle" class="icon-action" aria-label="Tìm kiếm" title="Tìm kiếm"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="10.5" cy="10.5" r="7"/><path d="m16 16 5 5"/></svg></button>
    <button type="button" id="btn-theme-toggle" class="icon-action" aria-label="Đổi giao diện" title="Đổi giao diện"><svg id="theme-icon-moon" aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M20.5 14A9 9 0 0 1 10 3.5 9 9 0 1 0 20.5 14Z"/></svg><svg id="theme-icon-sun" class="hidden" aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/></svg></button>
    <button type="button" id="btn-header-settings" class="icon-action" aria-label="Cài đặt nhanh" title="Cài đặt nhanh" aria-haspopup="dialog" aria-controls="modal-app-settings"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="m10 2-.7 2.5-2.1 1.2-2.5-.6-2 3.5 1.8 1.9v3L2.7 15.4l2 3.5 2.5-.6 2.1 1.2.7 2.5h4l.7-2.5 2.1-1.2 2.5.6 2-3.5-1.8-1.9v-3l1.8-1.9-2-3.5-2.5.6-2.1-1.2L14 2z"/><circle cx="12" cy="12" r="3.5"/></svg><span id="settings-sleep-dot" class="hidden"></span></button>
  </div>
</header>

<div class="offcanvas offcanvas-start library" tabindex="-1" id="mobile-nav-offcanvas" aria-labelledby="mobileNavLabel">
  <div class="library-mobile-head">
    <div class="wordmark" id="mobileNavLabel"><svg aria-hidden="true" width="32" height="32" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M3 14v4m6-10v16M15 4v24m6-19v14m6-10v6"/></svg>MinhDucEar</div>
    <button type="button" class="icon-action" data-bs-dismiss="offcanvas" aria-label="Đóng menu"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="m5 5 14 14M5 19 19 5"/></svg></button>
  </div>
  <div class="library-groups custom-scroll">
      <nav aria-label="Điều hướng chính">
        <button type="button" class="mobile-nav-item" data-view="home" aria-current="page"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10 12 3l9 7v9a2 2 0 0 1-2 2h-5v-7h-4v7H5a2 2 0 0 1-2-2z"/></svg>Trang chủ</button>
        <button type="button" class="mobile-nav-item" data-view="explore"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9.5"/><path d="m16 8-2.5 5.5L8 16l2.5-5.5z"/></svg>Khám phá</button>
        <button type="button" class="mobile-nav-item" data-view="search"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="10.5" cy="10.5" r="7"/><path d="m16 16 5 5"/></svg>Tìm kiếm</button>
      </nav>
      <nav aria-label="Thư viện">
        <div class="library-heading">Thư viện</div>
        <button type="button" class="mobile-nav-item" data-view="favorites"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M20.5 5.7C18 2.9 14 3.5 12 6.5 10 3.5 6 2.9 3.5 5.7.6 9.2 2.6 14 12 21c9.4-7 11.4-11.8 8.5-15.3Z"/></svg>Yêu thích</button>
        <button type="button" class="mobile-nav-item" data-view="history"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11a9 9 0 1 1 2.4 7M3 5v6h6m3-4v5l3 2"/></svg>Lịch sử nghe</button>
        <button type="button" class="mobile-nav-item" data-view="albums"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9.5"/><circle cx="12" cy="12" r="2.5"/><path d="M6 12a6 6 0 0 1 6-6m6 6a6 6 0 0 1-6 6"/></svg>Album</button>
      </nav>
      <section>
        <div class="library-heading">Playlist
          <div>
            <button type="button" id="btn-mobile-playlist-add" class="icon-action" aria-label="Tạo playlist" title="Tạo playlist"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12h16M12 4v16"/></svg></button>
          </div>
        </div>
        <nav id="mobile-sidebar-playlists" aria-label="Playlist của bạn"></nav>
      </section>
    </div>
  <button type="button" id="mobile-sidebar-user-profile-btn" class="profile-link"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4.5 21a7.5 6 0 0 1 15 0"/></svg>Tài khoản <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="m9 5 7 7-7 7"/></svg></button>
</div>

<div class="flex-1 flex overflow-hidden relative z-10">
  <aside class="library library-desktop" aria-label="Menu nghe nhạc">
    <div class="library-groups custom-scroll">
      <nav aria-label="Điều hướng chính">
        <button type="button" class="sidebar-nav-item" id="nav-btn-home" data-view="home" aria-current="page"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10 12 3l9 7v9a2 2 0 0 1-2 2h-5v-7h-4v7H5a2 2 0 0 1-2-2z"/></svg>Trang chủ</button>
        <button type="button" class="sidebar-nav-item" id="sidebar-nav-explore" data-view="explore"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9.5"/><path d="m16 8-2.5 5.5L8 16l2.5-5.5z"/></svg>Khám phá</button>
        <button type="button" class="sidebar-nav-item" id="sidebar-nav-search" data-view="search"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="10.5" cy="10.5" r="7"/><path d="m16 16 5 5"/></svg>Tìm kiếm</button>
      </nav>
      <nav aria-label="Thư viện">
        <div class="library-heading">Thư viện</div>
        <button type="button" class="sidebar-nav-item" id="sidebar-nav-favorites" data-view="favorites"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M20.5 5.7C18 2.9 14 3.5 12 6.5 10 3.5 6 2.9 3.5 5.7.6 9.2 2.6 14 12 21c9.4-7 11.4-11.8 8.5-15.3Z"/></svg>Yêu thích</button>
        <button type="button" class="sidebar-nav-item" id="sidebar-nav-history" data-view="history"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11a9 9 0 1 1 2.4 7M3 5v6h6m3-4v5l3 2"/></svg>Lịch sử nghe</button>
        <button type="button" class="sidebar-nav-item" id="sidebar-nav-albums" data-view="albums"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9.5"/><circle cx="12" cy="12" r="2.5"/><path d="M6 12a6 6 0 0 1 6-6m6 6a6 6 0 0 1-6 6"/></svg>Album</button>
      </nav>
      <section>
        <div class="library-heading">Playlist
          <span id="playlist-edit-mode-badge" class="hidden">Đang sửa</span>
          <div>
            <button type="button" id="btn-playlist-add" class="icon-action" aria-label="Tạo playlist" title="Tạo playlist"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12h16M12 4v16"/></svg></button>
            <button type="button" id="btn-playlist-manage" class="icon-action" aria-label="Sửa playlist" title="Sửa playlist" aria-pressed="false"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="m15 5 4 4M4 16 17 3a2.83 2.83 0 0 1 4 4L8 20l-5 1z"/></svg></button>
          </div>
        </div>
        <nav id="sidebar-playlists-container" aria-label="Playlist của bạn"></nav>
      </section>
    </div>
    <button type="button" id="sidebar-user-profile-btn" class="profile-link">
      <span class="profile-avatar">
        <img id="sidebar-avatar-img" class="hidden" alt="">
        <svg id="sidebar-avatar-svg" aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4.5 21a7.5 6 0 0 1 15 0"/></svg>
      </span>
      <span class="profile-name">
        <span id="sidebar-display-name">Khách</span>
        <span id="sidebar-display-role">Đăng nhập</span>
      </span>
      <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="m9 5 7 7-7 7"/></svg>
    </button>
  </aside>

  <div id="view-home" class="flex-1 flex overflow-hidden min-w-0">
    <main class="home-main custom-scroll">
      <div class="home-content">
        <div class="home-heading">
          <h1>Nhạc hôm nay</h1>
          <button id="btn-open-taste-modal" type="button" aria-haspopup="dialog" aria-controls="modal-music-taste"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h3m5 0h8M4 17h8m5 0h3"/><circle cx="9.5" cy="7" r="2.5"/><circle cx="14.5" cy="17" r="2.5"/></svg>Gu âm nhạc</button>
        </div>
        <div class="mood-strip">
          <button type="button" id="mood-prev" class="icon-action" aria-label="Cuộn về trước" title="Cuộn về trước" hidden><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="m15 5-7 7 7 7"/></svg></button>
          <div id="home-mood-chips" role="group" aria-label="Lọc nhạc theo tâm trạng">
            <button type="button" class="home-mood-chip" data-mood="all" aria-pressed="true">Tất cả</button>
            <button type="button" class="home-mood-chip" data-mood="supermix" aria-pressed="false">My Supermix</button>
            <button type="button" class="home-mood-chip" data-mood="chill" aria-pressed="false">Thư giãn</button>
            <button type="button" class="home-mood-chip" data-mood="energy" aria-pressed="false">Năng lượng</button>
            <button type="button" class="home-mood-chip" data-mood="mood" aria-pressed="false">Tâm trạng</button>
            <button type="button" class="home-mood-chip" data-mood="focus" aria-pressed="false">Tập trung</button>
            <button type="button" class="home-mood-chip" data-mood="vpop" aria-pressed="false">Thịnh hành</button>
            <button type="button" class="home-mood-chip" data-mood="retro" aria-pressed="false">Hoài niệm</button>
            <button type="button" class="home-mood-chip" data-mood="audiophile" aria-pressed="false">Audiophile</button>
          </div>
          <button type="button" id="mood-next" class="icon-action" aria-label="Cuộn tiếp" title="Cuộn tiếp" hidden><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="m9 5 7 7-7 7"/></svg></button>
        </div>

        <section id="hero-section-banner" aria-label="Album nổi bật">
          <button type="button" id="hero-cover-container" aria-label="Xem chi tiết album">
            <span class="record" aria-hidden="true"></span>
            <span class="sleeve">
              <img id="hero-track-cover" alt="" fetchpriority="high" src="https://i.ytimg.com/vi/OUSf0CGTaQE/hqdefault.jpg">
            </span>
          </button>
          <div class="album-intro">
            <div class="album-meta">
              <span>Album nổi bật</span>
              <div id="hero-album-indicators" hidden>
                <button type="button" id="hero-rotate" class="icon-action" aria-label="Tự chuyển album" title="Tự chuyển album" aria-pressed="false">
                  <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M16 3l4 4-4 4M20 7H8a5 5 0 0 0-5 5m5 9-4-4 4-4m-4 4h12a5 5 0 0 0 5-5"/>
                  </svg>
                </button>
                <button type="button" id="hero-prev" class="icon-action" aria-label="Album trước" title="Album trước"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="m15 5-7 7 7 7"/></svg></button>
                <span id="hero-position"></span>
                <button type="button" id="hero-next" class="icon-action" aria-label="Album tiếp theo" title="Album tiếp theo"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="m9 5 7 7-7 7"/></svg></button>
              </div>
            </div>
            <h2><button type="button" id="hero-track-title" data-query="Vu Tru Co Bay Phuong My Chi">Vũ Trụ Cò Bay (Deluxe Edition)</button></h2>
            <p id="hero-track-artist">Phương Mỹ Chi · DTAP · Resonance Records</p>
          </div>
          <div class="album-actions">
            <button type="button" id="hero-play-btn">
              <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><polygon fill="currentColor" points="4,2 14,8 4,14"/></svg>
              <span id="hero-play-text">Phát ngay</span>
            </button>
            <button type="button" id="hero-save-album-btn" aria-pressed="false">
              <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12h16M12 4v16"/></svg><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="m4 12 5 5L20 6"/></svg><span id="hero-save-text">Lưu album</span>
            </button>
          </div>
        </section>

        <section id="home-made-for-you-section" aria-labelledby="home-made-for-you-title">
          <div class="home-heading">
            <h2 id="home-made-for-you-title">Gợi ý cho bạn</h2>
            <button type="button" id="btn-home-see-more-explore">Xem thêm <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="m9 5 7 7-7 7"/></svg></button>
          </div>
          <div id="home-made-for-you-grid" aria-live="polite" aria-busy="true">
            <div class="feed-message">Đang tải bài hát…</div>
          </div>
        </section>
      </div>
    </main>
<aside id="app-right-sidebar" class="custom-scroll" aria-label="Hoạt động nghe nhạc">
  <div id="sidebar-normal-content">
    <section aria-labelledby="rail-week-heading">
      <div class="rail-heading">
        <h2 id="rail-week-heading">Tuần này</h2>
        <span id="sidebar-week-range"></span>
      </div>
      <div id="sidebar-stat-weekly-hours">0 phút</div>
      <p id="sidebar-stat-daily-avg">Trung bình 0 phút mỗi ngày</p>
      <div id="sidebar-weekly-barchart" role="group" aria-label="Thời gian nghe theo ngày">
        <div id="chart-col-1" class="rail-day" role="img"><span></span>T2</div>
        <div id="chart-col-2" class="rail-day" role="img"><span></span>T3</div>
        <div id="chart-col-3" class="rail-day" role="img"><span></span>T4</div>
        <div id="chart-col-4" class="rail-day" role="img"><span></span>T5</div>
        <div id="chart-col-5" class="rail-day" role="img"><span></span>T6</div>
        <div id="chart-col-6" class="rail-day" role="img"><span></span>T7</div>
        <div id="chart-col-7" class="rail-day" role="img"><span></span>CN</div>
      </div>
    </section>
    <section aria-labelledby="rail-ranking-heading">
      <div class="rail-heading">
        <h2 id="rail-ranking-heading">Nghe nhiều nhất</h2>
        <span id="rail-ranking-period">Phiên này</span>
      </div>
      <div id="sidebar-top-tracks-list" class="rail-list">Chưa có bài hát nào được phát</div>
    </section>
    <section aria-labelledby="rail-recent-heading">
      <div class="rail-heading">
        <h2 id="rail-recent-heading">Vừa nghe</h2>
        <span id="sidebar-recent-count"></span>
      </div>
      <div id="sidebar-recent-tracks-list" class="rail-list">Chưa có lịch sử nghe</div>
    </section>
  </div>

  <div id="sidebar-media-player" class="hidden">
    <div class="rail-heading">
      <h2>Trình phát</h2>
      <button type="button" id="btn-close-right-player" title="Trở về thống kê" aria-label="Trở về thống kê">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>
      </button>
    </div>
    <div id="right-player-media-card">
      <div id="right-player-cover-container">
        <img id="right-player-cover" alt="" class="hidden">
        <div id="right-player-placeholder"></div>
        <button type="button" id="right-player-cover-play-btn" title="Phát hoặc tạm dừng" aria-label="Phát hoặc tạm dừng">
          <svg id="right-player-cover-play-icon" width="20" height="20" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true"><polygon points="6,4 20,12 6,20"></polygon></svg>
        </button>
      </div>
      <div class="rail-heading">
        <div class="rail-track">
          <h3 id="right-player-title">Chưa chọn bài hát</h3>
          <p id="right-player-artist">MinhDucEar</p>
        </div>
        <button type="button" id="right-player-download-btn" title="Tải bài hát" aria-label="Tải bài hát">
          <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M4 16v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2M8 11l4 4 4-4m-4 4V4"/>
          </svg>
        </button>
        <button type="button" id="right-player-fav-btn" title="Thêm hoặc bỏ yêu thích" aria-label="Thêm hoặc bỏ yêu thích">
          <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M12 21 3.8 12.8a5.6 5.6 0 0 1 7.9-7.9l.3.4.3-.4a5.6 5.6 0 0 1 7.9 7.9Z"/>
          </svg>
        </button>
      </div>
      <div id="right-player-progressbar" title="Tua nhạc">
        <div id="right-player-buffer"></div>
        <div id="right-player-progress"></div>
      </div>
      <div class="rail-heading">
        <span id="right-player-curtime">00:00</span>
        <span id="right-player-duration">00:00</span>
      </div>
    </div>
    <section class="rail-lyrics" aria-labelledby="rail-lyrics-heading">
      <h2 id="rail-lyrics-heading">Lời bài hát</h2>
      <div id="right-player-lyrics-container" class="lyrics-list custom-scroll">Chọn một bài hát để xem lời</div>
    </section>
  </div>
</aside>
</div>

<!-- Search -->
<main id="view-search" class="home-main custom-scroll hidden" aria-labelledby="search-title">
  <div class="home-content">
    <div class="home-heading">
      <h1 id="search-title">Tìm kiếm</h1>
      <button type="button" id="btn-search-back-home">
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12H4m7-7-7 7 7 7"/></svg>
        Trang chủ
      </button>
    </div>
    <form class="search-field" role="search" aria-label="Tìm trên YouTube Music">
      <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="7"/><path d="m16 16 5 5"/></svg>
      <input id="view-search-input" type="search" placeholder="Bài hát, nghệ sĩ, album" aria-label="Tìm bài hát, nghệ sĩ, album" aria-controls="search-results-grid" aria-keyshortcuts="Control+k Meta+k" autocomplete="off">
      <button type="submit" id="btn-view-search-submit">Tìm</button>
    </form>
    <div class="mood-strip">
      <button type="button" id="search-prev" class="icon-action" aria-label="Cuộn về trước" title="Cuộn về trước" hidden><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="m15 5-7 7 7 7"/></svg></button>
      <div id="search-category-pills" role="group" aria-label="Lọc kết quả theo chủ đề">
        <button type="button" class="search-filter-pill home-mood-chip" data-category="all" aria-pressed="true">Tất cả</button>
        <button type="button" class="search-filter-pill home-mood-chip" data-category="supermix" aria-pressed="false">My Supermix</button>
        <button type="button" class="search-filter-pill home-mood-chip" data-category="chill" aria-pressed="false">Thư giãn</button>
        <button type="button" class="search-filter-pill home-mood-chip" data-category="energy" aria-pressed="false">Năng lượng</button>
        <button type="button" class="search-filter-pill home-mood-chip" data-category="mood" aria-pressed="false">Tâm trạng</button>
        <button type="button" class="search-filter-pill home-mood-chip" data-category="focus" aria-pressed="false">Tập trung</button>
        <button type="button" class="search-filter-pill home-mood-chip" data-category="vpop" aria-pressed="false">Thịnh hành</button>
        <button type="button" class="search-filter-pill home-mood-chip" data-category="retro" aria-pressed="false">Hoài niệm</button>
        <button type="button" class="search-filter-pill home-mood-chip" data-category="audiophile" aria-pressed="false">Audiophile</button>
      </div>
      <button type="button" id="search-next" class="icon-action" aria-label="Cuộn tiếp" title="Cuộn tiếp" hidden><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="m9 5 7 7-7 7"/></svg></button>
    </div>

    <div class="home-heading" id="search-status-label" role="status">
      <h2 id="search-query-text">Gợi ý từ YouTube Music</h2>
      <span id="search-count-badge"></span>
    </div>
    <div id="search-results-grid"></div>
    <div id="search-scroll-sentinel">
      <span id="search-sentinel-spinner" class="hidden" role="status">Đang tải thêm bài hát…</span>
      <button type="button" id="btn-search-load-more" class="hidden">Xem thêm bài hát</button>
    </div>
  </div>
</main>

<!-- Account -->
<div id="view-account" class="flex-1 flex flex-col overflow-y-auto custom-scroll min-w-0 hidden">
  <div class="account-wrap">
    <button type="button" id="btn-account-back-home" class="account-back">
      <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5m7-7-7 7 7 7"/></svg>
      Về trang chủ
    </button>
    <div class="account-panel">
      <div id="inpage-account-alert" class="auth-alert hidden" role="status"></div>

    <!-- 1. VIEW WHEN LOGGED IN -->
    <div id="inpage-logged-in-view" class="space-y-5 hidden">
      <!-- Header -->
      <div class="flex items-center justify-between pb-4 border-b border-white/10">
        <div class="flex items-center gap-3">
          <div class="w-10 h-10 rounded-lg bg-primary-container flex items-center justify-center text-on-primary font-bold shadow-md">
            <svg class="w-5 h-5" fill="currentColor" viewBox="0 0 16 16">
              <path d="M8 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6zm2-3a2 2 0 1 1-4 0 2 2 0 0 1 4 0zm4 8c0 1-1 1-1 1H3s-1 0-1-1 1-4 6-4 6 3 6 4zm-1-.004c-.001-.246-.154-.986-.832-1.664C11.516 10.68 10.289 10 8 10c-2.29 0-3.516.68-4.168 1.332-.678.678-.83 1.418-.832 1.664h10z"/>
            </svg>
          </div>
          <div>
            <h2 class="font-pixel text-xs sm:text-sm text-primary">Tài khoản</h2>
            <p class="font-silkscreen text-[8px] sm:text-[9px] text-gray-400">MINHDUCEAR ACCOUNT &amp; ĐỒNG BỘ YOUTUBE MUSIC</p>
          </div>
        </div>

        <button type="button" id="inpage-btn-logout" class="py-1.5 px-3 rounded-lg bg-red-950/40 text-red-400 border border-red-800/40 text-xs font-silkscreen hover:bg-red-900/50 transition-colors flex items-center gap-1.5 pixel-btn">
          <svg class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"/>
          </svg>
          <span>ĐĂNG XUẤT</span>
        </button>
      </div>

      <!-- Profile Overview Card -->
      <div class="flex items-center gap-4 p-4 bg-surface-container-high/60 border border-white/10 rounded-xl relative overflow-hidden">
        <div class="w-16 h-16 rounded-xl bg-primary/20 border-2 border-primary flex items-center justify-center overflow-hidden shrink-0 relative shadow-md">
          <img alt="" id="inpage-avatar-preview" src="assets/images/avatar.svg" class="w-full h-full object-cover">
        </div>
        <div class="flex-1 min-w-0">
          <div class="flex items-center gap-2">
            <h3 id="inpage-display-name-text" class="text-sm sm:text-base text-white truncate">Minh Đức (Google)</h3>
            <span id="inpage-role-badge" class="font-silkscreen text-[8px] bg-primary/20 text-primary border border-primary/40 px-2 py-0.5 rounded">AUDIOPHILE</span>
          </div>
          <p id="inpage-email-text" class="text-xs text-gray-400 truncate font-mono mt-0.5">minhduc.audiophile@gmail.com</p>
          <div id="inpage-google-pill" class="inline-flex items-center gap-1.5 mt-1.5 font-silkscreen text-[8px] text-secondary">
            <span class="w-1.5 h-1.5 rounded-full bg-secondary"></span>
            <span id="inpage-google-badge-text">GOOGLE SYNCED</span>
          </div>
        </div>
      </div>

      <!-- Music Sync Stats -->
      <div class="grid grid-cols-3 gap-3 text-center">
        <div class="p-3 bg-black/40 border border-white/10 rounded-xl">
          <div class="font-pixel text-sm text-primary" id="inpage-stat-favs">0</div>
          <div class="font-silkscreen text-[8px] text-gray-400 mt-1">YÊU THÍCH</div>
        </div>
        <div class="p-3 bg-black/40 border border-white/10 rounded-xl">
          <div class="font-pixel text-sm text-secondary" id="inpage-stat-playlists">0</div>
          <div class="font-silkscreen text-[8px] text-gray-400 mt-1">PLAYLISTS</div>
        </div>
        <div class="p-3 bg-black/40 border border-white/10 rounded-xl">
          <div class="font-pixel text-sm text-tertiary" id="inpage-stat-tracks">0</div>
          <div class="font-silkscreen text-[8px] text-gray-400 mt-1">ĐÃ ĐỒNG BỘ</div>
        </div>
      </div>

      <!-- Tab Navigation -->
      <div class="grid grid-cols-3 gap-1.5 bg-black/50 p-1.5 rounded-xl border border-white/10 font-silkscreen text-[9px] text-center">
        <button type="button" id="inpage-tab-info" class="py-2 rounded-lg bg-primary-container text-on-primary font-bold transition-all shadow-sm">
          ĐỔI THÔNG TIN
        </button>
        <button type="button" id="inpage-tab-google" class="py-2 rounded-lg text-gray-400 hover:text-white transition-all">
          GOOGLE &amp; YOUTUBE
        </button>
        <button type="button" id="inpage-tab-password" class="py-2 rounded-lg text-gray-400 hover:text-white transition-all">
          ĐỔI MẬT KHẨU
        </button>
      </div>

      <!-- Tab 1: Đổi thông tin -->
      <form id="inpage-pane-info" class="space-y-4">
        <div>
          <label class="block font-silkscreen text-[8px] text-gray-400 mb-1">TÊN HIỂN THỊ (DISPLAY NAME)</label>
          <input id="inpage-input-display-name" type="text" class="w-full bg-black/60 border border-white/15 rounded-lg px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-primary font-mono transition-colors">
        </div>
        <div>
          <label class="block font-silkscreen text-[8px] text-gray-400 mb-1">EMAIL LIÊN HỆ</label>
          <input id="inpage-input-email" type="email" class="w-full bg-black/60 border border-white/15 rounded-lg px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-primary font-mono transition-colors">
        </div>
        <div>
          <label class="block font-silkscreen text-[8px] text-gray-400 mb-1">URL ẢNH ĐẠI DIỆN (AVATAR URL)</label>
          <input id="inpage-input-avatar-url" type="text" placeholder="https://..." class="w-full bg-black/60 border border-white/15 rounded-lg px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-primary font-mono transition-colors">
        </div>
        <button type="submit" class="w-full py-2.5 rounded-lg bg-primary-container text-on-primary font-bold text-xs pixel-btn pixel-border-sm hover:brightness-110 tracking-wider">
          LƯU THAY ĐỔI
        </button>
      </form>

      <!-- Tab 2: Google & YouTube -->
      <div id="inpage-pane-google" class="space-y-4 hidden">
        <div id="inpage-google-connected-box" class="p-4 bg-secondary/10 border border-secondary/40 rounded-xl space-y-3">
          <div class="flex items-center justify-between">
            <div class="flex items-center gap-2">
              <svg class="w-5 h-5" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
              </svg>
              <span class="font-bold text-xs text-white">Tài khoản Google liên kết</span>
            </div>
            <span class="font-silkscreen text-[7px] text-secondary bg-secondary/20 border border-secondary/40 px-2 py-0.5 rounded">CONNECTED</span>
          </div>
          <p id="inpage-linked-google-email" class="text-xs text-gray-300 font-mono">Đã liên kết</p>
          <div class="text-[10px] text-gray-400 flex items-center justify-between pt-1 border-t border-white/10 font-silkscreen">
            <span>Đồng bộ gần nhất:</span>
            <span id="inpage-sync-last-time" class="text-white font-mono">Vừa xong</span>
          </div>
          <div class="flex gap-2 pt-1">
            <button type="button" id="inpage-btn-sync-youtube-now" class="flex-1 py-2.5 bg-secondary-container text-on-secondary font-bold text-xs rounded-lg hover:brightness-110 flex items-center justify-center gap-2 pixel-btn shadow-md">
              <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/>
              </svg>
              <span>Đồng bộ hóa nhạc với YouTube</span>
            </button>
            <button type="button" id="inpage-btn-unlink-google" class="py-2.5 px-3.5 bg-red-950/40 text-red-400 border border-red-800/40 rounded-lg text-xs font-silkscreen hover:bg-red-900/50 transition-colors">
              Hủy liên kết
            </button>
          </div>
        </div>

        <div id="inpage-google-unlinked-box" class="p-4 bg-black/40 border border-white/10 rounded-xl space-y-3 hidden">
          <p class="text-xs text-gray-300 leading-relaxed">
            Tài khoản MinhDucEar của bạn hiện chưa liên kết Google. Nhấn nút bên dưới để liên kết và tự động đồng bộ hóa danh sách phát, bài hát yêu thích với YouTube Music.
          </p>
          <button type="button" id="inpage-btn-link-google-now" class="w-full py-2.5 px-4 bg-[#1e1e28] hover:bg-[#282836] border border-secondary/60 text-white rounded-lg text-xs font-bold flex items-center justify-center gap-2.5 transition-all pixel-btn">
            <svg class="w-4 h-4" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
            </svg>
            <span>Liên kết tài khoản Google &amp; Đồng bộ ngay</span>
          </button>
        </div>
      </div>

      <!-- Tab 3: Đổi mật khẩu -->
      <form id="inpage-pane-password" class="space-y-4 hidden">
        <div>
          <label class="block font-silkscreen text-[8px] text-gray-400 mb-1">MẬT KHẨU HIỆN TẠI</label>
          <input id="inpage-pwd-old" type="password" placeholder="Nhập mật khẩu hiện tại..." class="w-full bg-black/60 border border-white/15 rounded-lg px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-primary font-mono transition-colors">
        </div>
        <div>
          <label class="block font-silkscreen text-[8px] text-gray-400 mb-1">MẬT KHẨU MỚI (Tối thiểu 6 ký tự)</label>
          <input id="inpage-pwd-new" type="password" placeholder="Nhập mật khẩu mới..." class="w-full bg-black/60 border border-white/15 rounded-lg px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-primary font-mono transition-colors">
        </div>
        <div>
          <label class="block font-silkscreen text-[8px] text-gray-400 mb-1">XÁC NHẬN MẬT KHẨU MỚI</label>
          <input id="inpage-pwd-confirm" type="password" placeholder="Nhập lại mật khẩu mới..." class="w-full bg-black/60 border border-white/15 rounded-lg px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-primary font-mono transition-colors">
        </div>
        <button type="submit" class="w-full py-2.5 rounded-lg bg-primary-container text-on-primary font-bold text-xs pixel-btn pixel-border-sm hover:brightness-110 tracking-wider">
          XÁC NHẬN ĐỔI MẬT KHẨU
        </button>
      </form>
    </div>

    <div id="inpage-logged-out-view">
      <header class="auth-heading">
        <span class="record" aria-hidden="true"></span>
        <div>
          <h1>Tài khoản MinhDucEar</h1>
          <p>Lưu bài hát và danh sách phát</p>
        </div>
      </header>
      <button type="button" id="inpage-btn-google-login" class="auth-google" aria-haspopup="dialog" aria-controls="google-signin-modal">
        <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24">
          <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
          <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
          <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
          <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
        </svg>
        Tiếp tục với Google
      </button>

      <div class="auth-divider">hoặc</div>
      <div class="auth-tabs" role="tablist" aria-label="Tài khoản MinhDucEar">
        <button type="button" role="tab" id="inpage-auth-tab-login" aria-selected="true" aria-controls="inpage-form-login">Đăng nhập</button>
        <button type="button" role="tab" id="inpage-auth-tab-register" aria-selected="false" aria-controls="inpage-form-register" tabindex="-1">Đăng ký</button>
      </div>
      <form id="inpage-form-login" class="auth-form" role="tabpanel" aria-labelledby="inpage-auth-tab-login">
        <div>
          <label for="inpage-login-username">Tên đăng nhập hoặc email</label>
          <input id="inpage-login-username" type="text" autocomplete="username" autocapitalize="none" spellcheck="false" required>
        </div>
        <div>
          <label for="inpage-login-password">Mật khẩu</label>
          <input id="inpage-login-password" type="password" autocomplete="current-password" required>
        </div>
        <button type="submit" class="auth-submit">Đăng nhập</button>
      </form>

      <form id="inpage-form-register" class="auth-form hidden" role="tabpanel" aria-labelledby="inpage-auth-tab-register">
        <div>
          <label for="inpage-reg-username">Tên đăng nhập</label>
          <input id="inpage-reg-username" type="text" autocomplete="username" autocapitalize="none" spellcheck="false" required>
        </div>
        <div>
          <label for="inpage-reg-display-name">Tên hiển thị</label>
          <input id="inpage-reg-display-name" type="text" autocomplete="nickname" required>
        </div>
        <div>
          <label for="inpage-reg-email">Email</label>
          <input id="inpage-reg-email" type="email" autocomplete="email" required>
        </div>
        <div>
          <label for="inpage-reg-password">Mật khẩu <span>Ít nhất 6 ký tự</span></label>
          <input id="inpage-reg-password" type="password" autocomplete="new-password" minlength="6" required>
        </div>
        <button type="submit" class="auth-submit">Tạo tài khoản</button>
      </form>
    </div>
    </div>
  </div>
</div>

<!-- ============================================================= -->
<!-- VIEW: KHÁM PHÁ / EXPLORE (Trending, Genres, Artists)           -->
<!-- ============================================================= -->
<div id="view-explore" class="flex-1 flex flex-col p-4 md:p-6 overflow-y-auto custom-scroll hidden bg-surface-dim/30 backdrop-blur-sm min-w-0">
  <!-- Header -->
  <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 pb-4 mb-5 border-b border-white/10 shrink-0 w-full">
    <div class="flex items-center gap-3 min-w-0">
      <div class="w-9 h-9 rounded-lg bg-secondary/20 text-secondary border border-secondary/40 flex items-center justify-center pixel-border-sm shrink-0">
        <svg class="w-5 h-5 pixel-icon" fill="none" viewBox="0 0 16 16"><rect fill="currentColor" height="2" width="8" x="4" y="1"></rect><rect fill="currentColor" height="2" width="12" x="2" y="3"></rect><rect fill="currentColor" height="6" width="14" x="1" y="5"></rect><rect fill="currentColor" height="2" width="12" x="2" y="11"></rect><rect fill="currentColor" height="2" width="8" x="4" y="13"></rect><rect fill="#131316" height="8" width="2" x="7" y="4"></rect><rect fill="#131316" height="2" width="8" x="4" y="7"></rect></svg>
      </div>
      <div class="min-w-0">
        <h2 class="font-pixel text-sm md:text-base text-secondary">Khám phá</h2>
        <p class="font-silkscreen text-[9px] text-gray-400 mt-0.5 truncate">Xu hướng YouTube Music, Thể loại nổi bật & Nghệ sĩ thịnh hành</p>
      </div>
    </div>
    <div class="flex items-center gap-2 shrink-0">
      <button type="button" id="btn-explore-refresh" class="px-3 py-1.5 rounded-lg bg-surface-container-high hover:bg-surface-container-highest text-secondary text-xs font-silkscreen pixel-btn flex items-center gap-1.5 cursor-pointer">
        <svg class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
        <span>LÀM MỚI</span>
      </button>
    </div>
  </div>

  <!-- Featured Categories Banner Grid -->
  <div class="mb-6 shrink-0">
    <div class="flex items-center gap-2 mb-3">
      <span class="w-2 h-2 bg-secondary animate-pulse"></span>
      <h3 class="font-silkscreen text-xs text-secondary">Bảng xếp hạng và xu hướng</h3>
    </div>
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
      <!-- Card 1: V-Pop -->
      <div class="explore-trend-card p-3 rounded-xl bg-gradient-to-br from-purple-900/40 to-black/80 border border-purple-500/30 hover:border-purple-400 hover:scale-[1.02] transition-all cursor-pointer group shadow-lg" data-explore-query="vpop thịnh hành việt nam 2026">
        <div class="flex items-center justify-between mb-2">
          <span class="font-pixel text-[8px] px-2 py-0.5 rounded bg-purple-500/20 text-purple-300 border border-purple-500/40">TOP TRENDING</span>
          <span class="w-6 h-6 rounded-full bg-purple-500 text-black flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">▶</span>
        </div>
        <h4 class="font-bold text-sm text-white group-hover:text-secondary transition-colors">V-POP HOT 50</h4>
        <p class="font-silkscreen text-[9px] text-gray-400 mt-1">Sơn Tùng, Đen, Vũ, Soobin, Wren Evans</p>
      </div>

      <!-- Card 2: Lofi Chill -->
      <div class="explore-trend-card p-3 rounded-xl bg-gradient-to-br from-cyan-900/40 to-black/80 border border-cyan-500/30 hover:border-cyan-400 hover:scale-[1.02] transition-all cursor-pointer group shadow-lg" data-explore-query="lofi hip hop chill beats lofi girl">
        <div class="flex items-center justify-between mb-2">
          <span class="font-pixel text-[8px] px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-500/40">CHILL BEATS</span>
          <span class="w-6 h-6 rounded-full bg-secondary text-black flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">▶</span>
        </div>
        <h4 class="font-bold text-sm text-white group-hover:text-secondary transition-colors">LO-FI STUDY CHILL</h4>
        <p class="font-silkscreen text-[9px] text-gray-400 mt-1">Giai điệu êm dịu, tập trung học tập & thư giãn</p>
      </div>

      <!-- Card 3: Cyberpunk Synthwave -->
      <div class="explore-trend-card p-3 rounded-xl bg-gradient-to-br from-pink-900/40 to-black/80 border border-pink-500/30 hover:border-pink-400 hover:scale-[1.02] transition-all cursor-pointer group shadow-lg" data-explore-query="cyberpunk synthwave retro wave music">
        <div class="flex items-center justify-between mb-2">
          <span class="font-pixel text-[8px] px-2 py-0.5 rounded bg-pink-500/20 text-pink-300 border border-pink-500/40">CYBER WAVE</span>
          <span class="w-6 h-6 rounded-full bg-tertiary text-black flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">▶</span>
        </div>
        <h4 class="font-bold text-sm text-white group-hover:text-secondary transition-colors">SYNTHWAVE CYBER</h4>
        <p class="font-silkscreen text-[9px] text-gray-400 mt-1">Giai điệu Neon tương lai 80s Cyberpunk</p>
      </div>

      <!-- Card 4: Anime Hi-Res -->
      <div class="explore-trend-card p-3 rounded-xl bg-gradient-to-br from-emerald-900/40 to-black/80 border border-emerald-500/30 hover:border-emerald-400 hover:scale-[1.02] transition-all cursor-pointer group shadow-lg" data-explore-query="anime ost hi-res epic soundtrack">
        <div class="flex items-center justify-between mb-2">
          <span class="font-pixel text-[8px] px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">HI-RES AUDIO</span>
          <span class="w-6 h-6 rounded-full bg-emerald-400 text-black flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">▶</span>
        </div>
        <h4 class="font-bold text-sm text-white group-hover:text-secondary transition-colors">ANIME & GAMING OST</h4>
        <p class="font-silkscreen text-[9px] text-gray-400 mt-1">Radwimps, Hiroyuki Sawano, Ghibli, Genshin</p>
      </div>
    </div>
  </div>

  <!-- Featured Artists -->
  <div class="mb-6 shrink-0">
    <div class="flex items-center gap-2 mb-3">
      <span class="w-2 h-2 bg-primary animate-pulse"></span>
      <h3 class="font-silkscreen text-xs text-primary">Nghệ sĩ nổi bật</h3>
    </div>
    <div class="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
      <button type="button" class="explore-artist-btn flex flex-col items-center p-2.5 rounded-xl bg-black/40 hover:bg-black/70 border border-white/10 hover:border-secondary/50 transition-all cursor-pointer group" data-artist="Sơn Tùng M-TP">
        <div class="w-12 h-12 rounded-full overflow-hidden mb-1.5 border border-secondary/40 group-hover:scale-105 transition-transform bg-black">
          <img loading="lazy" alt="" src="https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=120&auto=format&fit=crop&q=60" class="w-full h-full object-cover">
        </div>
        <span class="text-xs font-bold text-white group-hover:text-secondary truncate w-full text-center">Sơn Tùng</span>
        <span class="font-silkscreen text-[7px] text-gray-400">V-Pop King</span>
      </button>

      <button type="button" class="explore-artist-btn flex flex-col items-center p-2.5 rounded-xl bg-black/40 hover:bg-black/70 border border-white/10 hover:border-secondary/50 transition-all cursor-pointer group" data-artist="Đen Vâu">
        <div class="w-12 h-12 rounded-full overflow-hidden mb-1.5 border border-secondary/40 group-hover:scale-105 transition-transform bg-black">
          <img loading="lazy" alt="" src="https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=120&auto=format&fit=crop&q=60" class="w-full h-full object-cover">
        </div>
        <span class="text-xs font-bold text-white group-hover:text-secondary truncate w-full text-center">Đen Vâu</span>
        <span class="font-silkscreen text-[7px] text-gray-400">Rap / Acoustic</span>
      </button>

      <button type="button" class="explore-artist-btn flex flex-col items-center p-2.5 rounded-xl bg-black/40 hover:bg-black/70 border border-white/10 hover:border-secondary/50 transition-all cursor-pointer group" data-artist="Vũ.">
        <div class="w-12 h-12 rounded-full overflow-hidden mb-1.5 border border-secondary/40 group-hover:scale-105 transition-transform bg-black">
          <img loading="lazy" alt="" src="https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=120&auto=format&fit=crop&q=60" class="w-full h-full object-cover">
        </div>
        <span class="text-xs font-bold text-white group-hover:text-secondary truncate w-full text-center">Vũ.</span>
        <span class="font-silkscreen text-[7px] text-gray-400">Indie Pop</span>
      </button>

      <button type="button" class="explore-artist-btn flex flex-col items-center p-2.5 rounded-xl bg-black/40 hover:bg-black/70 border border-white/10 hover:border-secondary/50 transition-all cursor-pointer group" data-artist="Lofi Girl">
        <div class="w-12 h-12 rounded-full overflow-hidden mb-1.5 border border-secondary/40 group-hover:scale-105 transition-transform bg-black">
          <img loading="lazy" alt="" src="https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=120&auto=format&fit=crop&q=60" class="w-full h-full object-cover">
        </div>
        <span class="text-xs font-bold text-white group-hover:text-secondary truncate w-full text-center">Lofi Girl</span>
        <span class="font-silkscreen text-[7px] text-gray-400">Study Beats</span>
      </button>

      <button type="button" class="explore-artist-btn flex flex-col items-center p-2.5 rounded-xl bg-black/40 hover:bg-black/70 border border-white/10 hover:border-secondary/50 transition-all cursor-pointer group" data-artist="Hiroyuki Sawano">
        <div class="w-12 h-12 rounded-full overflow-hidden mb-1.5 border border-secondary/40 group-hover:scale-105 transition-transform bg-black">
          <img loading="lazy" alt="" src="https://images.unsplash.com/photo-1507838153414-b4b713384a76?w=120&auto=format&fit=crop&q=60" class="w-full h-full object-cover">
        </div>
        <span class="text-xs font-bold text-white group-hover:text-secondary truncate w-full text-center">H. Sawano</span>
        <span class="font-silkscreen text-[7px] text-gray-400">Epic OST</span>
      </button>

      <button type="button" class="explore-artist-btn flex flex-col items-center p-2.5 rounded-xl bg-black/40 hover:bg-black/70 border border-white/10 hover:border-secondary/50 transition-all cursor-pointer group" data-artist="Soobin Hoàng Sơn">
        <div class="w-12 h-12 rounded-full overflow-hidden mb-1.5 border border-secondary/40 group-hover:scale-105 transition-transform bg-black">
          <img loading="lazy" alt="" src="https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=120&auto=format&fit=crop&q=60" class="w-full h-full object-cover">
        </div>
        <span class="text-xs font-bold text-white group-hover:text-secondary truncate w-full text-center">Soobin</span>
        <span class="font-silkscreen text-[7px] text-gray-400">R&B / Soul</span>
      </button>
    </div>
  </div>

  <!-- Discovery Real YouTube Tracks Grid -->
  <div class="flex-1 min-w-0">
    <div class="flex items-center justify-between mb-3">
      <div class="flex items-center gap-2">
        <span class="w-2 h-2 bg-tertiary"></span>
        <h3 class="font-silkscreen text-xs text-tertiary" id="explore-section-title">Gợi ý hôm nay</h3>
      </div>
      <span class="font-pixel text-[8px] bg-surface-container-high px-2 py-0.5 rounded text-secondary border border-secondary/30" id="explore-count-badge">12 BÀI HÁT</span>
    </div>
    <div id="explore-tracks-grid" class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
      <!-- Loaded dynamically via JS -->
        </div>
    <!-- Explore Infinite Scroll Indicator -->
    <div id="explore-scroll-sentinel" class="py-5 text-center hidden">
      <div class="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-black/40 border border-tertiary/30 text-xs font-silkscreen text-tertiary">
        <div class="w-3.5 h-3.5 rounded-full border-2 border-tertiary border-t-transparent animate-spin"></div>
        <span>Đang tải thêm các bản nhạc đề xuất tiếp theo...</span>
      </div>
    </div>
  </div>
</div>

<!-- ============================================================= -->
<!-- VIEW: YÊU THÍCH / FAVORITES                                     -->
<!-- ============================================================= -->
<div id="view-favorites" class="flex-1 flex flex-col p-4 md:p-6 overflow-y-auto custom-scroll hidden bg-surface-dim/30 backdrop-blur-sm min-w-0">
  <!-- Header -->
  <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 pb-4 mb-5 border-b border-white/10 shrink-0 w-full">
    <div class="flex items-center gap-3 min-w-0">
      <div class="w-9 h-9 rounded-lg bg-pink-500/20 text-pink-400 border border-pink-500/40 flex items-center justify-center pixel-border-sm shrink-0">
        <svg class="w-5 h-5 pixel-icon" fill="none" viewBox="0 0 16 16"><rect fill="currentColor" height="3" width="4" x="2" y="2"></rect><rect fill="currentColor" height="3" width="4" x="10" y="2"></rect><rect fill="currentColor" height="4" width="14" x="1" y="4"></rect><rect fill="currentColor" height="3" width="10" x="3" y="8"></rect><rect fill="currentColor" height="2" width="6" x="5" y="11"></rect><rect fill="currentColor" height="2" width="2" x="7" y="13"></rect></svg>
      </div>
      <div class="min-w-0">
        <div class="flex items-center gap-2 flex-wrap">
          <h2 id="fav-view-title" class="font-pixel text-sm md:text-base text-pink-400">Yêu thích</h2>
          <span id="fav-count-badge" class="font-pixel text-[8px] px-2 py-0.5 rounded bg-pink-500/20 text-pink-300 border border-pink-500/40 shrink-0">0 BÀI HÁT</span>
        </div>
        <p id="fav-view-desc" class="font-silkscreen text-[9px] text-gray-400 mt-0.5 truncate">Kho lưu trữ những bài hát bạn đã đánh dấu trái tim yêu thích</p>
      </div>
    </div>
    <div class="flex items-center gap-2 flex-wrap w-full sm:w-auto justify-start sm:justify-end shrink-0">
      <button type="button" id="btn-fav-play-all" class="px-3.5 py-1.5 rounded-lg bg-pink-600 hover:bg-pink-700 text-white font-bold text-xs pixel-btn flex items-center gap-1.5 cursor-pointer shadow-[0_0_12px_rgba(236,72,153,0.4)]">
        <span>▶ PHÁT TẤT CẢ</span>
      </button>
      <button type="button" id="btn-fav-refresh" class="px-2.5 py-1.5 rounded-lg bg-surface-container-high hover:bg-surface-container-highest text-gray-300 text-xs font-silkscreen pixel-btn cursor-pointer">
        LÀM MỚI
      </button>
      <!-- Nút gạt chuyển đổi giữa Bài hát yêu thích và Album yêu thích -->
      <div id="fav-type-toggle" class="p-1 rounded-xl bg-surface-container-low/90 border border-white/10 flex items-center gap-1 shadow-inner">
        <button type="button" id="btn-fav-tab-songs" class="px-3 py-1.5 rounded-lg font-pixel text-[9px] uppercase tracking-wider transition-all cursor-pointer flex items-center gap-1.5 bg-pink-600 text-white shadow-[0_0_10px_rgba(236,72,153,0.4)] font-bold">
          <svg class="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24"><path d="M12 3v10.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V7h4V3h-6z"/></svg>
          <span>BÀI HÁT</span>
        </button>
        <button type="button" id="btn-fav-tab-albums" class="px-3 py-1.5 rounded-lg font-pixel text-[9px] uppercase tracking-wider transition-all cursor-pointer flex items-center gap-1.5 text-gray-400 hover:text-white hover:bg-white/5 font-normal">
          <svg class="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 14.5c-2.49 0-4.5-2.01-4.5-4.5S9.51 7.5 12 7.5s4.5 2.01 4.5 4.5-2.01 4.5-4.5 4.5zm0-5.5c-.55 0-1 .45-1 1s.45 1 1 1 1-.45 1-1-.45-1-1-1z"/></svg>
          <span>ALBUM</span>
        </button>
      </div>
    </div>
  </div>

  <!-- Favorites List Container (Bài hát) -->
  <div id="fav-tracks-container" class="flex-1 space-y-2">
    <!-- Populated dynamically via JS -->
  </div>

  <!-- Favorite Albums Grid Container (Album) -->
  <div id="fav-albums-container" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 hidden">
    <!-- Populated dynamically via JS -->
  </div>
  <!-- Favorites Infinite Scroll Indicator -->
  <div id="favorites-scroll-sentinel" class="py-4 text-center hidden">
    <div class="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-black/40 border border-pink-500/30 text-xs font-silkscreen text-pink-400">
      <div class="w-3.5 h-3.5 rounded-full border-2 border-pink-500 border-t-transparent animate-spin"></div>
      <span id="favorites-sentinel-text">Đang tải thêm bài hát yêu thích...</span>
    </div>
  </div>
</div>

<!-- ============================================================= -->
<!-- VIEW: VỪA PHÁT / RECENTLY PLAYED                               -->
<!-- ============================================================= -->
<div id="view-history" class="flex-1 flex flex-col p-4 md:p-6 overflow-y-auto custom-scroll hidden bg-surface-dim/30 backdrop-blur-sm min-w-0">
  <!-- Header -->
  <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 pb-4 mb-5 border-b border-white/10 shrink-0 w-full">
    <div class="flex items-center gap-3 min-w-0">
      <div class="w-9 h-9 rounded-lg bg-secondary/20 text-secondary border border-secondary/40 flex items-center justify-center pixel-border-sm shrink-0">
        <svg class="w-5 h-5 pixel-icon" fill="none" viewBox="0 0 16 16"><rect fill="currentColor" height="2" width="8" x="4" y="1"></rect><rect fill="currentColor" height="2" width="12" x="2" y="3"></rect><rect fill="currentColor" height="6" width="14" x="1" y="5"></rect><rect fill="currentColor" height="2" width="12" x="2" y="11"></rect><rect fill="currentColor" height="2" width="8" x="4" y="13"></rect><rect fill="#131316" height="5" width="2" x="7" y="3"></rect><rect fill="#131316" height="2" width="4" x="8" y="7"></rect></svg>
      </div>
      <div class="min-w-0">
        <div class="flex items-center gap-2 flex-wrap">
          <h2 class="font-pixel text-sm md:text-base text-secondary">Lịch sử nghe</h2>
          <span id="history-count-badge" class="font-pixel text-[8px] px-2 py-0.5 rounded bg-secondary/20 text-secondary border border-secondary/40 shrink-0">0 BÀI HÁT</span>
        </div>
        <p class="font-silkscreen text-[9px] text-gray-400 mt-0.5 truncate">Nhật ký lịch sử các bản nhạc bạn vừa lắng nghe gần đây</p>
      </div>
    </div>
    <div class="flex items-center gap-2 flex-wrap w-full sm:w-auto justify-start sm:justify-end shrink-0">
      <button type="button" id="btn-history-play-all" class="px-3.5 py-1.5 rounded-lg bg-secondary text-black font-bold text-xs pixel-btn flex items-center gap-1.5 cursor-pointer shadow-[0_0_12px_rgba(84,216,232,0.4)]">
        <span>▶ PHÁT LẠI</span>
      </button>
      <button type="button" id="btn-history-clear" class="px-2.5 py-1.5 rounded-lg bg-red-600/30 hover:bg-red-600/50 text-red-300 text-xs font-silkscreen pixel-btn cursor-pointer">
        XÓA LỊCH SỬ
      </button>
    </div>
  </div>

  <!-- History List Container -->
  <div id="history-tracks-container" class="flex-1 space-y-2">
    <!-- Populated dynamically via JS -->
  </div>
  <!-- History Infinite Scroll Indicator -->
  <div id="history-scroll-sentinel" class="py-4 text-center hidden">
    <div class="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-black/40 border border-secondary/30 text-xs font-silkscreen text-secondary">
      <div class="w-3.5 h-3.5 rounded-full border-2 border-secondary border-t-transparent animate-spin"></div>
      <span id="history-sentinel-text">Đang tải thêm lịch sử phát nhạc...</span>
    </div>
  </div>
</div>

<!-- ============================================================= -->
<!-- VIEW: ALBUM / COLLECTIONS                                      -->
<!-- ============================================================= -->
<div id="view-albums" class="flex-1 flex flex-col p-4 md:p-6 overflow-y-auto custom-scroll hidden bg-surface-dim/30 backdrop-blur-sm min-w-0">
  <!-- Header -->
  <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 pb-4 mb-5 border-b border-white/10 shrink-0 w-full">
    <div class="flex items-center gap-3 min-w-0">
      <div class="w-9 h-9 rounded-lg bg-primary-container/30 text-primary border border-primary/50 flex items-center justify-center pixel-border-sm shrink-0">
        <svg class="w-5 h-5 pixel-icon" fill="none" viewBox="0 0 16 16"><rect fill="currentColor" height="2" width="10" x="3" y="1"></rect><rect fill="currentColor" height="10" width="14" x="1" y="3"></rect><rect fill="currentColor" height="2" width="10" x="3" y="13"></rect><rect fill="#131316" height="4" width="4" x="6" y="6"></rect><rect fill="#54d8e8" height="2" width="2" x="7" y="7"></rect></svg>
      </div>
      <div class="min-w-0">
        <div class="flex items-center gap-2 flex-wrap">
          <h2 class="font-pixel text-sm md:text-base text-primary">Album</h2>
          <span id="albums-view-badge" class="font-pixel text-[8px] px-2 py-0.5 rounded bg-primary-container/20 text-primary border border-primary/40 shrink-0">8 ALBUMS AUDIOPHILE</span>
        </div>
        <p id="albums-view-desc" class="font-silkscreen text-[9px] text-gray-400 mt-0.5 truncate">Tuyển tập Album âm thanh chuẩn FLAC, DSD & Master Audio đặc sắc</p>
      </div>
    </div>
  </div>

  <!-- Albums Grid -->
  <div id="albums-grid-container" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
    <!-- Album Card -->
    <div class="album-card group bg-[#15151e]/80 hover:bg-[#1c1c28] border border-white/10 hover:border-primary/60 rounded-xl p-3 flex flex-col justify-between transition-all duration-200 hover:-translate-y-1 hover:shadow-xl cursor-pointer" data-album-id="alb_1" data-album-title="Farewell of Voyager Star" data-album-artist="鸣潮先约电台 / Emi Evans" data-album-cover="https://lh3.googleusercontent.com/aida-public/AB6AXuCgjdnQliGTIf0xhiSBiil6TjgxEyH-8kQe5jsjqUJcIoqDI6clB-BoBSHKTbfVdIR_QTsOGyz6EzPiDzPj_xokHC5mihJPToNI7WdUEOmvosxtpGV05W9A53x_BSXqJgIyCcZS2dlJDSHzI27eD-giTKzPOcPzdRvcQs7YvtYYlUMOZfbvBy3B3T9-qON25NtTHDPx0gujBhT2ZEpMzW8xHAaM_pWS4G_tvbkMFVRS55WsCylqR_4EQQ" data-album-year="2026" data-album-badge="FLAC 192k 24-bit" data-album-tag="RESONANCE" data-album-query="Farewell of Voyager Star Emi Evans" data-album-desc="Tuyển tập nhạc phẩm đỉnh cao kết hợp giữa giao hưởng hiện đại và giai điệu huyền bí của Tarokiki & Emi Evans.">
      <div class="w-full aspect-square rounded-lg overflow-hidden relative mb-2.5 bg-black/60">
        <img loading="lazy" src="https://lh3.googleusercontent.com/aida-public/AB6AXuCgjdnQliGTIf0xhiSBiil6TjgxEyH-8kQe5jsjqUJcIoqDI6clB-BoBSHKTbfVdIR_QTsOGyz6EzPiDzPj_xokHC5mihJPToNI7WdUEOmvosxtpGV05W9A53x_BSXqJgIyCcZS2dlJDSHzI27eD-giTKzPOcPzdRvcQs7YvtYYlUMOZfbvBy3B3T9-qON25NtTHDPx0gujBhT2ZEpMzW8xHAaM_pWS4G_tvbkMFVRS55WsCylqR_4EQQ" alt="Farewell of Voyager Star" onerror="this.onerror=null; this.src='https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=400';" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300">
        <div class="absolute top-2 left-2 px-1.5 py-0.5 bg-black/90 font-mono text-[8px] font-semibold text-secondary border border-secondary/60 rounded">
          FLAC 192k 24-bit
        </div>
        <div class="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
          <button type="button" class="btn-album-play w-11 h-11 bg-primary text-on-primary flex items-center justify-center rounded-full shadow-lg transform group-hover:scale-110 transition-transform cursor-pointer" aria-label="Phát album" data-album-query="Farewell of Voyager Star Emi Evans">
            <svg class="w-5 h-5 ml-0.5" fill="currentColor" viewBox="0 0 24 24"><polygon points="6,4 20,12 6,20"></polygon></svg>
          </button>
        </div>
      </div>
      <div>
        <h4 class="text-sm font-bold text-white group-hover:text-primary transition-colors truncate">Farewell of Voyager Star</h4>
        <p class="text-xs text-gray-400 truncate mt-0.5">鸣潮先约电台 / Emi Evans</p>
        <div class="flex items-center justify-between pt-2 mt-2 border-t border-white/10 font-silkscreen text-[9px] text-outline">
          <span>2026 • 8 TRACKS</span>
          <span class="text-secondary">RESONANCE</span>
        </div>
      </div>
    </div>

    <!-- Album Card -->
    <div class="album-card group bg-[#15151e]/80 hover:bg-[#1c1c28] border border-white/10 hover:border-primary/60 rounded-xl p-3 flex flex-col justify-between transition-all duration-200 hover:-translate-y-1 hover:shadow-xl cursor-pointer" data-album-id="alb_2" data-album-title="Midnight Cyber Resonance" data-album-artist="Emily & Synthwave Orchestra" data-album-cover="https://lh3.googleusercontent.com/aida-public/AB6AXuBW7YpaBTLlX_unVrvCPKWyGgYjEWgRxvke5rASbhq_kp8bX3Ln5aFsSpEoEUyot0g6E4LbwGe49Oc_Sm0yv4n2A-FuzejDqMP7VcolTtBwSHrbIG079p8YdtQrAiOsTSc8xmFO--ctMJfLeDJCMdwx9mXh0VWbbGwI8ZhX7fP7CuWL5yY-bq3XprUZJx_ILW3pM3RhILmAlkjbRb03ywm-PoxBexYk89zDGYLPSugIcxRkWBLXrPnHAw" data-album-year="2025" data-album-badge="FLAC 96k 24-bit" data-album-tag="CYBERPUNK" data-album-query="Midnight Cyber Resonance Synthwave" data-album-desc="Không gian âm thanh Retrowave & Synthwave tràn ngập ánh đèn neon giữa đêm muộn.">
      <div class="w-full aspect-square rounded-lg overflow-hidden relative mb-2.5 bg-black/60">
        <img loading="lazy" src="https://lh3.googleusercontent.com/aida-public/AB6AXuBW7YpaBTLlX_unVrvCPKWyGgYjEWgRxvke5rASbhq_kp8bX3Ln5aFsSpEoEUyot0g6E4LbwGe49Oc_Sm0yv4n2A-FuzejDqMP7VcolTtBwSHrbIG079p8YdtQrAiOsTSc8xmFO--ctMJfLeDJCMdwx9mXh0VWbbGwI8ZhX7fP7CuWL5yY-bq3XprUZJx_ILW3pM3RhILmAlkjbRb03ywm-PoxBexYk89zDGYLPSugIcxRkWBLXrPnHAw" alt="Midnight Cyber Resonance" onerror="this.onerror=null; this.src='https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=400';" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300">
        <div class="absolute top-2 left-2 px-1.5 py-0.5 bg-black/90 font-mono text-[8px] font-semibold text-secondary border border-secondary/60 rounded">
          FLAC 96k 24-bit
        </div>
        <div class="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
          <button type="button" class="btn-album-play w-11 h-11 bg-primary text-on-primary flex items-center justify-center rounded-full shadow-lg transform group-hover:scale-110 transition-transform cursor-pointer" aria-label="Phát album" data-album-query="Midnight Cyber Resonance Synthwave">
            <svg class="w-5 h-5 ml-0.5" fill="currentColor" viewBox="0 0 24 24"><polygon points="6,4 20,12 6,20"></polygon></svg>
          </button>
        </div>
      </div>
      <div>
        <h4 class="text-sm font-bold text-white group-hover:text-primary transition-colors truncate">Midnight Cyber Resonance</h4>
        <p class="text-xs text-gray-400 truncate mt-0.5">Emily & Synthwave Orchestra</p>
        <div class="flex items-center justify-between pt-2 mt-2 border-t border-white/10 font-silkscreen text-[9px] text-outline">
          <span>2025 • 10 TRACKS</span>
          <span class="text-secondary">CYBERPUNK</span>
        </div>
      </div>
    </div>

    <!-- Album Card -->
    <div class="album-card group bg-[#15151e]/80 hover:bg-[#1c1c28] border border-white/10 hover:border-primary/60 rounded-xl p-3 flex flex-col justify-between transition-all duration-200 hover:-translate-y-1 hover:shadow-xl cursor-pointer" data-album-id="alb_3" data-album-title="Symphony No. 9 Aurora" data-album-artist="Hiroyuki Sawano" data-album-cover="https://lh3.googleusercontent.com/aida-public/AB6AXuANK028RCNQkaFbYpXj_3Wx2Sy92pt35RUqhOQsieW6qbi-d44bjuasKepQIxXNYjRzEzrR1Zn3UwojRhoH83Wa8_lq2gNMoX2McoK2lWS0v0JHk7XXH7xFY9gOCBIZr5t4Rv68_Y8Zg6AeUgCOYMZRDdc08mjOTcw_oFwqmqHVyT48SflkLemHhcu2HEqIkmxk2iRwUsoTt8CJS-Z72H2CoGLRDx0nufCuXmK1oCmdHMerHm_jaPXk5g" data-album-year="2024" data-album-badge="DSD 2.8MHz 1-bit" data-album-tag="DSD MASTER" data-album-query="Symphony No. 9 Aurora Hiroyuki Sawano" data-album-desc="Bản giao hưởng hùng tráng mang phong cách đặc trưng của Hiroyuki Sawano với dải động âm thanh cực đại.">
      <div class="w-full aspect-square rounded-lg overflow-hidden relative mb-2.5 bg-black/60">
        <img loading="lazy" src="https://lh3.googleusercontent.com/aida-public/AB6AXuANK028RCNQkaFbYpXj_3Wx2Sy92pt35RUqhOQsieW6qbi-d44bjuasKepQIxXNYjRzEzrR1Zn3UwojRhoH83Wa8_lq2gNMoX2McoK2lWS0v0JHk7XXH7xFY9gOCBIZr5t4Rv68_Y8Zg6AeUgCOYMZRDdc08mjOTcw_oFwqmqHVyT48SflkLemHhcu2HEqIkmxk2iRwUsoTt8CJS-Z72H2CoGLRDx0nufCuXmK1oCmdHMerHm_jaPXk5g" alt="Symphony No. 9 Aurora" onerror="this.onerror=null; this.src='https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=400';" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300">
        <div class="absolute top-2 left-2 px-1.5 py-0.5 bg-black/90 font-mono text-[8px] font-semibold text-secondary border border-secondary/60 rounded">
          DSD 2.8MHz 1-bit
        </div>
        <div class="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
          <button type="button" class="btn-album-play w-11 h-11 bg-primary text-on-primary flex items-center justify-center rounded-full shadow-lg transform group-hover:scale-110 transition-transform cursor-pointer" aria-label="Phát album" data-album-query="Symphony No. 9 Aurora Hiroyuki Sawano">
            <svg class="w-5 h-5 ml-0.5" fill="currentColor" viewBox="0 0 24 24"><polygon points="6,4 20,12 6,20"></polygon></svg>
          </button>
        </div>
      </div>
      <div>
        <h4 class="text-sm font-bold text-white group-hover:text-primary transition-colors truncate">Symphony No. 9 Aurora</h4>
        <p class="text-xs text-gray-400 truncate mt-0.5">Hiroyuki Sawano</p>
        <div class="flex items-center justify-between pt-2 mt-2 border-t border-white/10 font-silkscreen text-[9px] text-outline">
          <span>2024 • 12 TRACKS</span>
          <span class="text-secondary">DSD MASTER</span>
        </div>
      </div>
    </div>

    <!-- Album Card -->
    <div class="album-card group bg-[#15151e]/80 hover:bg-[#1c1c28] border border-white/10 hover:border-primary/60 rounded-xl p-3 flex flex-col justify-between transition-all duration-200 hover:-translate-y-1 hover:shadow-xl cursor-pointer" data-album-id="alb_4" data-album-title="Subsurface Protocol" data-album-artist="Mineradio Acoustic" data-album-cover="https://lh3.googleusercontent.com/aida-public/AB6AXuCw56xdATpUuXj8D44rlW0EgCsJqad104kUI3Asz8xp0YGFKa9sihkOU0xXW_z2Hhb5bxG0H8ZBZRZ8GXg2ylkNOZWYHh34yfClNXZTwj2jpVPxtnP-c26EkLvRjHv9fT_hjYGQj5WXaLzjCdsgSutjiXBSPKVEvEqfTcTWU36Vj7kIuMLn82fodmKNjk7ia2gCjC2wVmZCQ8CbkHkXP1yyvD_HqCeUi4dBckigJdHg_9O5FVcg-R-63Q" data-album-year="2025" data-album-badge="SUB-20Hz HI-RES" data-album-tag="SUB-BASS" data-album-query="Subsurface Protocol Mineradio Acoustic" data-album-desc="Trải nghiệm dải trầm sâu thẳm xuống dưới 20Hz được tinh chỉnh chuẩn phòng thu chuyên nghiệp.">
      <div class="w-full aspect-square rounded-lg overflow-hidden relative mb-2.5 bg-black/60">
        <img loading="lazy" src="https://lh3.googleusercontent.com/aida-public/AB6AXuCw56xdATpUuXj8D44rlW0EgCsJqad104kUI3Asz8xp0YGFKa9sihkOU0xXW_z2Hhb5bxG0H8ZBZRZ8GXg2ylkNOZWYHh34yfClNXZTwj2jpVPxtnP-c26EkLvRjHv9fT_hjYGQj5WXaLzjCdsgSutjiXBSPKVEvEqfTcTWU36Vj7kIuMLn82fodmKNjk7ia2gCjC2wVmZCQ8CbkHkXP1yyvD_HqCeUi4dBckigJdHg_9O5FVcg-R-63Q" alt="Subsurface Protocol" onerror="this.onerror=null; this.src='https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=400';" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300">
        <div class="absolute top-2 left-2 px-1.5 py-0.5 bg-black/90 font-mono text-[8px] font-semibold text-secondary border border-secondary/60 rounded">
          SUB-20Hz HI-RES
        </div>
        <div class="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
          <button type="button" class="btn-album-play w-11 h-11 bg-primary text-on-primary flex items-center justify-center rounded-full shadow-lg transform group-hover:scale-110 transition-transform cursor-pointer" aria-label="Phát album" data-album-query="Subsurface Protocol Mineradio Acoustic">
            <svg class="w-5 h-5 ml-0.5" fill="currentColor" viewBox="0 0 24 24"><polygon points="6,4 20,12 6,20"></polygon></svg>
          </button>
        </div>
      </div>
      <div>
        <h4 class="text-sm font-bold text-white group-hover:text-primary transition-colors truncate">Subsurface Protocol</h4>
        <p class="text-xs text-gray-400 truncate mt-0.5">Mineradio Acoustic</p>
        <div class="flex items-center justify-between pt-2 mt-2 border-t border-white/10 font-silkscreen text-[9px] text-outline">
          <span>2025 • 6 TRACKS</span>
          <span class="text-secondary">SUB-BASS</span>
        </div>
      </div>
    </div>

    <!-- Album Card -->
    <div class="album-card group bg-[#15151e]/80 hover:bg-[#1c1c28] border border-white/10 hover:border-primary/60 rounded-xl p-3 flex flex-col justify-between transition-all duration-200 hover:-translate-y-1 hover:shadow-xl cursor-pointer" data-album-id="alb_5" data-album-title="Chúng Ta Của Hiện Tại (Deluxe)" data-album-artist="Sơn Tùng M-TP" data-album-cover="https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=400&auto=format&fit=crop&q=80" data-album-year="2026" data-album-badge="V-POP MASTER" data-album-tag="M-TP DELUXE" data-album-query="Chung Ta Cua Hien Tai Son Tung M-TP" data-album-desc="Album phòng thu đầy cảm xúc của Sơn Tùng M-TP kết hợp âm thanh Pop & R&B tinh tế.">
      <div class="w-full aspect-square rounded-lg overflow-hidden relative mb-2.5 bg-black/60">
        <img loading="lazy" src="https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=400&auto=format&fit=crop&q=80" alt="Chúng Ta Của Hiện Tại (Deluxe)" onerror="this.onerror=null; this.src='https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=400';" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300">
        <div class="absolute top-2 left-2 px-1.5 py-0.5 bg-black/90 font-mono text-[8px] font-semibold text-secondary border border-secondary/60 rounded">
          V-POP MASTER
        </div>
        <div class="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
          <button type="button" class="btn-album-play w-11 h-11 bg-primary text-on-primary flex items-center justify-center rounded-full shadow-lg transform group-hover:scale-110 transition-transform cursor-pointer" aria-label="Phát album" data-album-query="Chung Ta Cua Hien Tai Son Tung M-TP">
            <svg class="w-5 h-5 ml-0.5" fill="currentColor" viewBox="0 0 24 24"><polygon points="6,4 20,12 6,20"></polygon></svg>
          </button>
        </div>
      </div>
      <div>
        <h4 class="text-sm font-bold text-white group-hover:text-primary transition-colors truncate">Chúng Ta Của Hiện Tại (Deluxe)</h4>
        <p class="text-xs text-gray-400 truncate mt-0.5">Sơn Tùng M-TP</p>
        <div class="flex items-center justify-between pt-2 mt-2 border-t border-white/10 font-silkscreen text-[9px] text-outline">
          <span>2026 • 8 TRACKS</span>
          <span class="text-secondary">M-TP DELUXE</span>
        </div>
      </div>
    </div>

    <!-- Album Card -->
    <div class="album-card group bg-[#15151e]/80 hover:bg-[#1c1c28] border border-white/10 hover:border-primary/60 rounded-xl p-3 flex flex-col justify-between transition-all duration-200 hover:-translate-y-1 hover:shadow-xl cursor-pointer" data-album-id="alb_6" data-album-title="2 A.M Study Session" data-album-artist="Lofi Girl Records" data-album-cover="https://images.unsplash.com/photo-1501386761578-eac5c94b800a?w=400&auto=format&fit=crop&q=80" data-album-year="2025" data-album-badge="VINYL LO-FI" data-album-tag="CHILLEDCOW" data-album-query="2 AM Study Session Lofi Girl" data-album-desc="Giai điệu thư giãn nhẹ nhàng giúp nâng cao tập trung và xoa dịu tâm trí giữa đêm khuya.">
      <div class="w-full aspect-square rounded-lg overflow-hidden relative mb-2.5 bg-black/60">
        <img loading="lazy" src="https://images.unsplash.com/photo-1501386761578-eac5c94b800a?w=400&auto=format&fit=crop&q=80" alt="2 A.M Study Session" onerror="this.onerror=null; this.src='https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=400';" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300">
        <div class="absolute top-2 left-2 px-1.5 py-0.5 bg-black/90 font-mono text-[8px] font-semibold text-secondary border border-secondary/60 rounded">
          VINYL LO-FI
        </div>
        <div class="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
          <button type="button" class="btn-album-play w-11 h-11 bg-primary text-on-primary flex items-center justify-center rounded-full shadow-lg transform group-hover:scale-110 transition-transform cursor-pointer" aria-label="Phát album" data-album-query="2 AM Study Session Lofi Girl">
            <svg class="w-5 h-5 ml-0.5" fill="currentColor" viewBox="0 0 24 24"><polygon points="6,4 20,12 6,20"></polygon></svg>
          </button>
        </div>
      </div>
      <div>
        <h4 class="text-sm font-bold text-white group-hover:text-primary transition-colors truncate">2 A.M Study Session</h4>
        <p class="text-xs text-gray-400 truncate mt-0.5">Lofi Girl Records</p>
        <div class="flex items-center justify-between pt-2 mt-2 border-t border-white/10 font-silkscreen text-[9px] text-outline">
          <span>2025 • 14 TRACKS</span>
          <span class="text-secondary">CHILLEDCOW</span>
        </div>
      </div>
    </div>

    <!-- Album Card -->
    <div class="album-card group bg-[#15151e]/80 hover:bg-[#1c1c28] border border-white/10 hover:border-primary/60 rounded-xl p-3 flex flex-col justify-between transition-all duration-200 hover:-translate-y-1 hover:shadow-xl cursor-pointer" data-album-id="alb_7" data-album-title="Cyberpunk: Edgerunners Hits" data-album-artist="Rosa Walton & Various" data-album-cover="https://images.unsplash.com/photo-1508700115892-45ecd05ae2ad?w=400&auto=format&fit=crop&q=80" data-album-year="2024" data-album-badge="HI-RES 24/96" data-album-tag="EDGERUNNERS" data-album-query="Cyberpunk Edgerunners I Really Want to Stay At Your House" data-album-desc="Tuyển tập các ca khúc đình đám từ anime Cyberpunk Edgerunners với âm hưởng Synthpop mê hoặc.">
      <div class="w-full aspect-square rounded-lg overflow-hidden relative mb-2.5 bg-black/60">
        <img loading="lazy" src="https://images.unsplash.com/photo-1508700115892-45ecd05ae2ad?w=400&auto=format&fit=crop&q=80" alt="Cyberpunk: Edgerunners Hits" onerror="this.onerror=null; this.src='https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=400';" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300">
        <div class="absolute top-2 left-2 px-1.5 py-0.5 bg-black/90 font-mono text-[8px] font-semibold text-secondary border border-secondary/60 rounded">
          HI-RES 24/96
        </div>
        <div class="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
          <button type="button" class="btn-album-play w-11 h-11 bg-primary text-on-primary flex items-center justify-center rounded-full shadow-lg transform group-hover:scale-110 transition-transform cursor-pointer" aria-label="Phát album" data-album-query="Cyberpunk Edgerunners I Really Want to Stay At Your House">
            <svg class="w-5 h-5 ml-0.5" fill="currentColor" viewBox="0 0 24 24"><polygon points="6,4 20,12 6,20"></polygon></svg>
          </button>
        </div>
      </div>
      <div>
        <h4 class="text-sm font-bold text-white group-hover:text-primary transition-colors truncate">Cyberpunk: Edgerunners Hits</h4>
        <p class="text-xs text-gray-400 truncate mt-0.5">Rosa Walton & Various</p>
        <div class="flex items-center justify-between pt-2 mt-2 border-t border-white/10 font-silkscreen text-[9px] text-outline">
          <span>2024 • 10 TRACKS</span>
          <span class="text-secondary">EDGERUNNERS</span>
        </div>
      </div>
    </div>

    <!-- Album Card -->
    <div class="album-card group bg-[#15151e]/80 hover:bg-[#1c1c28] border border-white/10 hover:border-primary/60 rounded-xl p-3 flex flex-col justify-between transition-all duration-200 hover:-translate-y-1 hover:shadow-xl cursor-pointer" data-album-id="alb_8" data-album-title="Một Vạn Năm" data-album-artist="Vũ." data-album-cover="https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=400&auto=format&fit=crop&q=80" data-album-year="2024" data-album-badge="INDIE FLAC 96k" data-album-tag="VIET INDIE" data-album-query="Mot Van Nam Vu album" data-album-desc="Album phòng thu thứ 2 của Hoàng tử Indie Vũ. với chất giọng trầm ấm đặc trưng.">
      <div class="w-full aspect-square rounded-lg overflow-hidden relative mb-2.5 bg-black/60">
        <img loading="lazy" src="https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=400&auto=format&fit=crop&q=80" alt="Một Vạn Năm" onerror="this.onerror=null; this.src='https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=400';" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300">
        <div class="absolute top-2 left-2 px-1.5 py-0.5 bg-black/90 font-mono text-[8px] font-semibold text-secondary border border-secondary/60 rounded">
          INDIE FLAC 96k
        </div>
        <div class="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
          <button type="button" class="btn-album-play w-11 h-11 bg-primary text-on-primary flex items-center justify-center rounded-full shadow-lg transform group-hover:scale-110 transition-transform cursor-pointer" aria-label="Phát album" data-album-query="Mot Van Nam Vu album">
            <svg class="w-5 h-5 ml-0.5" fill="currentColor" viewBox="0 0 24 24"><polygon points="6,4 20,12 6,20"></polygon></svg>
          </button>
        </div>
      </div>
      <div>
        <h4 class="text-sm font-bold text-white group-hover:text-primary transition-colors truncate">Một Vạn Năm</h4>
        <p class="text-xs text-gray-400 truncate mt-0.5">Vũ.</p>
        <div class="flex items-center justify-between pt-2 mt-2 border-t border-white/10 font-silkscreen text-[9px] text-outline">
          <span>2024 • 9 TRACKS</span>
          <span class="text-secondary">VIET INDIE</span>
        </div>
      </div>
    </div>
  </div>
  <!-- Albums Infinite Scroll Indicator -->
  <div id="albums-scroll-sentinel" class="py-5 text-center hidden">
    <div class="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-black/40 border border-primary/40 text-xs font-silkscreen text-primary">
      <div class="w-3.5 h-3.5 rounded-full border-2 border-primary border-t-transparent animate-spin"></div>
      <span id="albums-sentinel-text">Đang tải thêm album Audiophile...</span>
    </div>
  </div>
</div>

<!-- ============================================================= -->
<!-- VIEW: CHI TIẾT ALBUM / ALBUM DETAIL                           -->
<!-- ============================================================= -->
<div id="view-album-detail" class="flex-1 flex flex-col p-4 md:p-6 overflow-y-auto custom-scroll hidden bg-surface-dim/30 backdrop-blur-sm min-w-0">
  <!-- Back Button & Breadcrumbs Navigation -->
  <div class="flex items-center justify-between gap-2 flex-wrap pb-4 mb-4 border-b border-white/10 shrink-0 w-full">
    <button type="button" id="btn-album-detail-back" class="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-surface-container-high hover:bg-surface-container-highest text-primary hover:text-white font-pixel text-xs pixel-btn cursor-pointer transition-colors shrink-0">
      <span id="album-detail-back-text">← QUAY LẠI</span>
    </button>
    <div class="flex items-center gap-2 flex-wrap shrink-0">
      <span id="album-detail-breadcrumb-cat" class="font-silkscreen text-[9px] text-gray-400">DANH MỤC ALBUM</span>
      <span class="text-gray-600 text-xs">/</span>
      <span id="album-detail-breadcrumb" class="font-pixel text-[9px] text-primary truncate max-w-[200px]">FAREWELL OF VOYAGER STAR</span>
    </div>
  </div>

  <!-- Album Hero Banner -->
  <div class="flex flex-col md:flex-row gap-6 p-6 rounded-2xl bg-gradient-to-br from-[#1b172a]/90 via-[#13131b]/90 to-[#0e0e13]/90 border border-primary/30 shadow-[0_0_30px_rgba(167,139,250,0.15)] mb-6 relative overflow-hidden shrink-0">
    <!-- Cyberpunk Decorative Glow Accents -->
    <div class="absolute -top-12 -right-12 w-48 h-48 rounded-full bg-primary/10 blur-3xl pointer-events-none"></div>
    <div class="absolute -bottom-12 -left-12 w-48 h-48 rounded-full bg-secondary/10 blur-3xl pointer-events-none"></div>

    <!-- Album Cover Art -->
    <div class="w-44 h-44 sm:w-52 sm:h-52 rounded-xl overflow-hidden relative shrink-0 border-2 border-primary/40 shadow-[0_0_20px_rgba(0,0,0,0.8)] self-center md:self-start group">
      <img loading="lazy" id="album-detail-cover" src="https://lh3.googleusercontent.com/aida-public/AB6AXuCgjdnQliGTIf0xhiSBiil6TjgxEyH-8kQe5jsjqUJcIoqDI6clB-BoBSHKTbfVdIR_QTsOGyz6EzPiDzPj_xokHC5mihJPToNI7WdUEOmvosxtpGV05W9A53x_BSXqJgIyCcZS2dlJDSHzI27eD-giTKzPOcPzdRvcQs7YvtYYlUMOZfbvBy3B3T9-qON25NtTHDPx0gujBhT2ZEpMzW8xHAaM_pWS4G_tvbkMFVRS55WsCylqR_4EQQ" alt="Album Cover" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500">
      <div class="absolute top-2 left-2 px-2 py-0.5 bg-black/90 font-mono text-[9px] font-bold text-secondary border border-secondary/60 rounded">
        <span id="album-detail-format">HQ AUDIO</span>
      </div>
      <div class="absolute bottom-2 right-2 px-2 py-0.5 bg-black/90 font-pixel text-[8px] text-pink-400 border border-pink-500/40 rounded">
        <span id="album-detail-tag">RESONANCE</span>
      </div>
    </div>

    <!-- Album Metadata & Action Buttons -->
    <div class="flex-1 flex flex-col justify-between min-w-0">
      <div>
        <div class="flex items-center gap-2 mb-1.5 flex-wrap">
          <span id="album-detail-category-badge" class="font-pixel text-[8px] px-2 py-0.5 rounded bg-primary-container/30 text-primary border border-primary/40 uppercase">ALBUM CHÍNH THỨC</span>
          <span id="album-detail-year" class="font-silkscreen text-[9px] text-gray-400">2026</span>
          <span class="text-gray-600 text-[9px]">•</span>
          <span id="album-detail-track-count" class="font-silkscreen text-[9px] text-secondary">8 TRACKS</span>
        </div>
        <h1 id="album-detail-title" class="font-pixel text-lg sm:text-2xl text-white   mb-2 leading-tight">Farewell of Voyager Star</h1>
        <p id="album-detail-artist" class="text-xs sm:text-sm font-semibold text-primary mb-3">鸣潮先约电台 / Emi Evans</p>
        <p id="album-detail-desc" class="font-silkscreen text-[10px] sm:text-xs text-gray-300 leading-relaxed max-w-2xl">
          Tuyển tập nhạc phẩm đỉnh cao kết hợp giữa giao hưởng hiện đại và giai điệu huyền bí của Tarokiki &amp; Emi Evans.
        </p>
      </div>

      <!-- Action Buttons: Phát Album & Yêu Thích Album -->
      <div class="flex items-center gap-3 pt-5 mt-4 border-t border-white/10 flex-wrap">
        <!-- Nút phát album -->
        <button type="button" id="btn-album-detail-play" class="px-5 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-on-primary font-bold text-xs font-pixel pixel-btn flex items-center gap-2 shadow-[0_0_18px_rgba(167,139,250,0.5)] cursor-pointer transition-all hover:scale-105 active:scale-95">
          <svg class="w-4 h-4 fill-current" viewBox="0 0 24 24"><polygon points="6,4 20,12 6,20"></polygon></svg>
          <span id="album-detail-play-text">PHÁT TOÀN BỘ ALBUM</span>
        </button>

        <!-- Nút yêu thích album -->
        <button type="button" id="btn-album-detail-fav" class="px-4 py-2.5 rounded-xl bg-surface-container-high hover:bg-surface-container-highest text-pink-400 border border-pink-500/40 font-pixel text-xs pixel-btn flex items-center gap-2 cursor-pointer transition-all hover:border-pink-400">
          <span id="album-detail-fav-icon">♥</span>
          <span id="album-detail-fav-text">YÊU THÍCH ALBUM</span>
        </button>
      </div>
    </div>
  </div>

  <!-- Album Tracklist Header -->
  <div class="flex items-center justify-between pb-3 mb-3 border-b border-white/10 shrink-0">
    <div class="flex items-center gap-2">
      <h3 id="album-detail-section-title" class="font-pixel text-xs sm:text-sm text-secondary">Bài hát trong album</h3>
      <span class="font-pixel text-[8px] px-2 py-0.5 rounded bg-secondary/20 text-secondary border border-secondary/40">HQ AUDIO</span>
    </div>
    <span class="font-silkscreen text-[9px] text-gray-400 hidden sm:inline-block">Nhấn vào từng bài để thưởng thức</span>
  </div>

  <!-- Album Tracklist Container -->
  <div id="album-detail-tracks-list" class="space-y-2 mb-6 pb-6 shrink-0">
    <!-- Populated dynamically via JS -->
  </div>
</div>

</div><!-- Close main views wrapper -->

<!-- ============================================================= -->
<!-- GLOBAL BOTTOM PLAYER FOOTER BAR                               -->
<!-- ============================================================= -->
<div class="player-dock">
<footer id="app-player-footer" aria-label="Trình phát nhạc">
  <button type="button" id="footer-track-info-container" title="Mở trình phát và lời bài hát">
    <span id="footer-vinyl-container" aria-hidden="true">
      <span id="footer-vinyl" class="animate-spin-slow vinyl-paused">
        <img id="footer-vinyl-img" alt="" hidden>
      </span>
    </span>
    <span id="footer-track-info-wrap" aria-live="polite" aria-atomic="true">
      <span id="footer-track-title">Chưa chọn bài hát</span>
      <span id="footer-track-artist"></span>
    </span>
  </button>

  <div class="mini-controls">
    <button type="button" id="mobile-mini-download-btn" title="Tải bài hát" aria-label="Tải bài hát">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12m-5-5 5 5 5-5M4 15v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4"/></svg>
    </button>
    <button type="button" id="mobile-mini-fav-btn" title="Yêu thích" aria-label="Yêu thích" aria-pressed="false">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21 3.8 13A5.7 5.7 0 0 1 12 5.1 5.7 5.7 0 0 1 20.2 13Z"/></svg>
    </button>
    <button type="button" id="mobile-mini-play-btn" class="play-toggle" title="Phát" aria-label="Phát">
      <svg id="mobile-mini-play-icon" viewBox="0 0 24 24" aria-hidden="true"><path class="play-symbol" d="M7 4v16l13-8Z"/><path class="pause-symbol" d="M6 5h3v14H6zm9 0h3v14h-3z"/></svg>
    </button>
    <button type="button" id="mobile-mini-next-btn" title="Bài tiếp theo" aria-label="Bài tiếp theo">
      <svg class="skip-symbol" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5v14l11-7Zm14 0v14"/></svg>
    </button>
    <button type="button" id="mobile-mini-lyrics-btn" title="Lời bài hát" aria-controls="floating-lyrics-panel" aria-label="Lời bài hát" aria-pressed="false">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16M4 11h16M4 17h6M18 18v-4l3-1"/><circle cx="16" cy="18" r="2"/></svg>
      <span id="mobile-mini-lyrics-dot" class="lyrics-dot hidden" aria-hidden="true"></span>
    </button>
  </div>

  <div class="playback-controls">
    <div class="playback-actions">
      <button type="button" id="btn-favorite" title="Yêu thích" aria-label="Yêu thích" aria-pressed="false">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21 3.8 13A5.7 5.7 0 0 1 12 5.1 5.7 5.7 0 0 1 20.2 13Z"/></svg>
      </button>
      <button type="button" id="btn-footer-download" title="Tải bài hát" aria-label="Tải bài hát">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12m-5-5 5 5 5-5M4 15v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4"/></svg>
      </button>
      <button type="button" id="btn-shuffle" title="Phát ngẫu nhiên" aria-label="Phát ngẫu nhiên" aria-pressed="false">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h2c2.4 0 3.6 1.6 5 3.6M3 18h2c6 0 8-12 13-12h3m-3-3 3 3-3 3m-4.5 5.5C15 16.7 16.4 18 18 18h3m-3-3 3 3-3 3"/></svg>
      </button>
      <button type="button" id="btn-prev" title="Bài trước" aria-label="Bài trước">
        <svg class="skip-symbol" viewBox="0 0 24 24" aria-hidden="true"><path d="M19 5v14L8 12ZM5 5v14"/></svg>
      </button>
      <button type="button" id="btn-master-play" class="play-toggle" title="Phát" aria-label="Phát">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path class="play-symbol" d="M7 4v16l13-8Z"/><path class="pause-symbol" d="M6 5h3v14H6zm9 0h3v14h-3z"/></svg>
      </button>
      <button type="button" id="btn-next" title="Bài tiếp theo" aria-label="Bài tiếp theo">
        <svg class="skip-symbol" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5v14l11-7Zm14 0v14"/></svg>
      </button>
      <button type="button" id="btn-repeat" title="Lặp lại" aria-label="Lặp lại" aria-pressed="false">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 2 3 3-3 3m3-3H7a4 4 0 0 0-4 4v3m6 10-3-3 3-3m-3 3h11a4 4 0 0 0 4-4v-3"/></svg>
      </button>
      <button type="button" id="btn-footer-add-to-playlist" title="Thêm vào danh sách phát" aria-label="Thêm vào danh sách phát">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5h13M3 11h10M3 17h6m8-4v8m-4-4h8"/></svg>
      </button>
      <button type="button" id="btn-footer-lyrics" title="Lời bài hát" aria-controls="floating-lyrics-panel" aria-label="Lời bài hát" aria-pressed="false">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16M4 11h16M4 17h6M18 18v-4l3-1"/><circle cx="16" cy="18" r="2"/></svg>
        <span id="lyrics-indicator-dot" class="lyrics-dot hidden" aria-hidden="true"></span>
      </button>
    </div>

    <div class="playback-timeline">
      <span id="player-current-time">00:00</span>
      <div id="player-seekbar" class="playback-slider">
        <span id="player-seek-buffer"></span>
        <span id="player-seek-progress"></span>
        <span id="player-seek-thumb"></span>
        <input type="range" min="0" max="0" value="0" aria-label="Tua bài hát" disabled>
      </div>
      <span id="player-total-time">00:00</span>
    </div>
  </div>

  <div class="playback-tools">
    <span id="footer-badge-wrap" hidden>
      <span id="footer-track-badge"></span><span id="footer-track-quality"></span>
    </span>
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9v6h4l5 4V5L7 9Zm13 0a4 4 0 0 1 0 6m3-9a8 8 0 0 1 0 12"/></svg>
    <div id="player-volume-bar" class="playback-slider">
      <span id="volume-bar-inner"></span>
      <input type="range" min="0" max="100" value="75" aria-label="Âm lượng">
    </div>
    <button type="button" id="btn-fullscreen-toggle" title="Toàn màn hình (F)" aria-label="Toàn màn hình" aria-keyshortcuts="F">
      <svg id="fullscreen-icon-expand" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5"/></svg>
      <svg id="fullscreen-icon-compress" class="hidden" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h5V4m6 0v5h5m0 6h-5v5m-6 0v-5H4"/></svg>
    </button>
  </div>
</footer>
  <section id="floating-lyrics-panel" aria-label="Lời bài hát" hidden>
    <div class="lyrics-bar">
      <button type="button" id="btn-expand-lyrics" aria-controls="floating-lyrics-list" aria-expanded="false" disabled>
        <svg class="lyrics-wave" aria-hidden="true" width="24" height="24" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round">
          <path d="M3 14v4m6-10v16M15 4v24m6-19v14m6-10v6"/>
        </svg>
        <span id="floating-lyrics-single-line" class="custom-scroll" dir="auto">Chọn một bài hát để xem lời</span>
        <span class="lyrics-label">Lời bài hát</span>
        <svg class="lyrics-chevron" aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"><path d="m6 15 6-6 6 6"/></svg>
      </button>
      <button type="button" class="icon-action" id="btn-close-floating-lyrics" title="Đóng lời bài hát" aria-label="Đóng lời bài hát">
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="m6 6 12 12M6 18 18 6"/></svg>
      </button>
    </div>
    <div id="floating-lyrics-list" class="lyrics-list custom-scroll" hidden></div>
  </section>
</div>

<!-- Expanded player on phones and narrow windows -->
<div class="offcanvas offcanvas-bottom" tabindex="-1" id="mobile-player-offcanvas" aria-labelledby="mobilePlayerTitle">
  <div class="offcanvas-header">
    <h2 id="mobilePlayerTitle">Trình phát</h2>
    <button type="button" class="icon-action" data-bs-dismiss="offcanvas" aria-label="Thu gọn trình phát">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 9 7 7 7-7"/></svg>
    </button>
  </div>
  <div class="offcanvas-body custom-scroll">
    <div class="drawer-track">
      <div class="drawer-art">
        <img id="mobile-drawer-cover" alt="" class="hidden">
        <img id="mobile-drawer-placeholder" src="assets/images/record.svg" alt="">
      </div>
      <div class="drawer-meta">
        <h3 id="mobile-drawer-title">Chưa chọn bài hát</h3>
        <p id="mobile-drawer-artist">MinhDucEar</p>
        <span id="mobile-drawer-badge"></span>
      </div>
      <button type="button" id="mobile-drawer-fav-btn" class="icon-action" title="Yêu thích" aria-label="Yêu thích" aria-pressed="false">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21 3.8 13A5.7 5.7 0 0 1 12 5.1 5.7 5.7 0 0 1 20.2 13Z"/></svg>
      </button>
    </div>
    <div class="drawer-time">
      <span id="mobile-drawer-cur-time">00:00</span>
      <div id="mobile-drawer-seekbar" class="playback-slider">
        <span id="mobile-drawer-seek-buffer"></span>
        <span id="mobile-drawer-seek-progress"></span>
        <input type="range" min="0" max="0" step="1" value="0" aria-label="Tua bài hát" disabled>
      </div>
      <span id="mobile-drawer-total-time">00:00</span>
    </div>
    <div class="drawer-actions">
      <button type="button" id="mobile-drawer-shuffle-btn" class="icon-action" title="Phát ngẫu nhiên" aria-label="Phát ngẫu nhiên" aria-pressed="false">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h2c2.4 0 3.6 1.6 5 3.6M3 18h2c6 0 8-12 13-12h3m-3-3 3 3-3 3m-4.5 5.5C15 16.7 16.4 18 18 18h3m-3-3 3 3-3 3"/></svg>
      </button>
      <button type="button" id="mobile-drawer-prev-btn" class="icon-action" title="Bài trước" aria-label="Bài trước">
        <svg class="skip-symbol" viewBox="0 0 24 24" aria-hidden="true"><path d="M19 5v14L8 12ZM5 5v14"/></svg>
      </button>
      <button type="button" id="mobile-drawer-play-btn" class="icon-action" title="Phát" aria-label="Phát">
        <svg id="mobile-drawer-play-icon" width="20" height="20" fill="currentColor" viewBox="0 0 16 16" aria-hidden="true"><polygon points="4,2 14,8 4,14"/></svg>
      </button>
      <button type="button" id="mobile-drawer-next-btn" class="icon-action" title="Bài tiếp theo" aria-label="Bài tiếp theo">
        <svg class="skip-symbol" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5v14l11-7Zm14 0v14"/></svg>
      </button>
      <button type="button" id="mobile-drawer-download-btn" class="icon-action" title="Tải bài hát" aria-label="Tải bài hát">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12m-5-5 5 5 5-5M4 15v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4"/></svg>
      </button>
    </div>
    <section class="drawer-lyrics" aria-labelledby="drawer-lyrics-heading">
      <h2 id="drawer-lyrics-heading">Lời bài hát</h2>
      <div id="mobile-drawer-lyrics-container" class="lyrics-list custom-scroll">Chọn một bài hát để xem lời</div>
    </section>
  </div>
</div>

<script defer src="assets/js/auth-tabs.js"></script>
<script src="assets/js/player.js?v=5.7.0"></script>
  <!-- YouTube Audio Engine & HTML5 Audio (Positioned off-screen so it never occludes footer UI) -->
  <div id="yt-player-container" style="position:fixed;left:-9999px;top:-9999px;width:1px;height:1px;opacity:0.001;pointer-events:none;z-index:-1;overflow:hidden">
    <div id="yt-player"></div>
  </div>
  <audio id="real-audio-player" preload="auto"></audio>

<!-- Google sign-in and library sync -->
<dialog id="google-signin-modal" class="auth-dialog custom-scroll" aria-labelledby="google-signin-heading" aria-describedby="google-signin-description">
  <div class="auth-dialog-content">
    <div class="auth-dialog-title">
      <h2 id="google-signin-heading">Kết nối Google</h2>
      <button type="button" id="btn-close-google-modal" class="icon-action" aria-label="Đóng">
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="m6 6 12 12M18 6 6 18"/></svg>
      </button>
    </div>
    <p id="google-signin-description">Đăng nhập bằng Google để đồng bộ thư viện và danh sách phát từ YouTube Music</p>
    <div id="google-modal-alert" class="auth-alert hidden" role="status"></div>
    <div id="google-gsi-button-slot">
      <button type="button" id="btn-firebase-google-auth" class="auth-google" autofocus>
        <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24">
          <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
          <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
          <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
          <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
        </svg>
        Đăng nhập bằng Google
      </button>
    </div>
    <div class="auth-divider">hoặc nhập email</div>
    <form id="form-real-google-login" class="auth-form">
      <div>
        <label for="input-real-google-email">Email Google</label>
        <input id="input-real-google-email" type="email" autocomplete="email" required>
      </div>
      <div>
        <label for="input-real-google-name">Tên hiển thị <span>Không bắt buộc</span></label>
        <input id="input-real-google-name" type="text" autocomplete="nickname">
      </div>
      <button type="submit" class="auth-submit">Tiếp tục bằng email</button>
    </form>
  </div>
</dialog>

<!-- ========================================== -->
<!-- PLAYLIST MANAGEMENT MODALS -->
<!-- ========================================== -->

<!-- MODAL: Tạo playlist -->
<div id="modal-playlist-create" role="dialog" aria-modal="true" aria-label="Tạo playlist mới" class="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md hidden p-4">
  <div class="w-full max-w-md bg-[#14141d] rounded-2xl pixel-border p-6 shadow-[0_24px_60px_rgba(0,0,0,0.75),0_0_24px_rgba(84,216,232,0.18)] relative text-on-surface">
    <!-- Header -->
    <div class="flex items-center justify-between pb-3 border-b border-white/10 mb-4">
      <div class="flex items-center gap-2">
        <div class="w-7 h-7 rounded bg-secondary/20 text-secondary border border-secondary/40 flex items-center justify-center font-bold">
          <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
            <path stroke-linecap="round" stroke-linejoin="round" d="M12 4v16m8-8H4" />
          </svg>
        </div>
        <h3 class="font-cyber-vi text-sm  text-secondary">Tạo playlist</h3>
      </div>
      <button type="button" id="btn-close-playlist-create" class="w-8 h-8 flex items-center justify-center text-gray-400 hover:text-white hover:bg-white/10 rounded-lg transition-colors cursor-pointer" aria-label="Đóng">✕</button>
    </div>

    <!-- Alert -->
    <div id="alert-playlist-create" class="hidden mb-3 p-2.5 rounded-lg text-xs font-cyber-vi border"></div>

    <!-- Form -->
    <form id="form-playlist-create" class="space-y-3.5">
      <div>
        <label for="input-create-pl-name" class="block font-cyber-vi text-[11px] font-semibold text-on-surface-variant mb-1">TÊN PLAYLIST *</label>
        <input id="input-create-pl-name" type="text" placeholder="Nhập tên playlist..." required class="w-full bg-black/60 border border-white/15 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-secondary font-mono">
      </div>
      <div>
        <label for="input-create-pl-desc" class="block font-cyber-vi text-[11px] font-semibold text-on-surface-variant mb-1">MÔ TẢ (TÙY CHỌN)</label>
        <textarea id="input-create-pl-desc" rows="2" placeholder="Ghi chú về playlist này..." class="w-full bg-black/60 border border-white/15 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-secondary font-mono resize-none"></textarea>
      </div>
      <div>
        <label for="input-create-pl-cover" class="block font-cyber-vi text-[11px] font-semibold text-on-surface-variant mb-1">URL ẢNH BÌA (TÙY CHỌN)</label>
        <input id="input-create-pl-cover" type="text" placeholder="https://..." class="w-full bg-black/60 border border-white/15 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-secondary font-mono">
      </div>

      <div class="flex gap-2 pt-2">
        <button type="button" id="btn-cancel-playlist-create" class="flex-1 py-2 rounded-lg bg-surface-container-high hover:bg-surface-container text-gray-300 hover:text-white text-xs font-silkscreen transition-colors cursor-pointer">
          Hủy
        </button>
        <button type="submit" class="flex-1 py-2 rounded-lg bg-secondary-container text-on-secondary font-bold text-xs pixel-btn pixel-border-sm hover:brightness-110 tracking-wider cursor-pointer">
          TẠO PLAYLIST
        </button>
      </div>
    </form>
  </div>
</div>

<!-- MODAL: SỬA PLAYLIST -->
<div id="modal-playlist-edit" role="dialog" aria-modal="true" aria-label="Chỉnh sửa playlist" class="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md hidden p-4">
  <div class="w-full max-w-md bg-[#14141d] rounded-2xl pixel-border p-6 shadow-[0_24px_60px_rgba(0,0,0,0.75),0_0_24px_rgba(167,139,250,0.18)] relative text-on-surface">
    <!-- Header -->
    <div class="flex items-center justify-between pb-3 border-b border-white/10 mb-4">
      <div class="flex items-center gap-2">
        <div class="w-7 h-7 rounded bg-primary/20 text-primary border border-primary/40 flex items-center justify-center font-bold">
          <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
            <path stroke-linecap="round" stroke-linejoin="round" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
          </svg>
        </div>
        <h3 class="font-cyber-vi text-sm  text-primary">Sửa playlist</h3>
      </div>
      <button type="button" id="btn-close-playlist-edit" class="w-8 h-8 flex items-center justify-center text-gray-400 hover:text-white hover:bg-white/10 rounded-lg transition-colors cursor-pointer" aria-label="Đóng">✕</button>
    </div>

    <!-- Alert -->
    <div id="alert-playlist-edit" class="hidden mb-3 p-2.5 rounded-lg text-xs font-cyber-vi border"></div>

    <!-- Form -->
    <form id="form-playlist-edit" class="space-y-3.5">
      <input id="input-edit-pl-id" type="hidden">
      <div>
        <label for="input-edit-pl-name" class="block font-cyber-vi text-[11px] font-semibold text-on-surface-variant mb-1">TÊN PLAYLIST *</label>
        <input id="input-edit-pl-name" type="text" required class="w-full bg-black/60 border border-white/15 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-primary font-mono">
      </div>
      <div>
        <label for="input-edit-pl-desc" class="block font-cyber-vi text-[11px] font-semibold text-on-surface-variant mb-1">MÔ TẢ</label>
        <textarea id="input-edit-pl-desc" rows="2" class="w-full bg-black/60 border border-white/15 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-primary font-mono resize-none"></textarea>
      </div>
      <div>
        <label for="input-edit-pl-cover" class="block font-cyber-vi text-[11px] font-semibold text-on-surface-variant mb-1">URL ẢNH BÌA</label>
        <input id="input-edit-pl-cover" type="text" class="w-full bg-black/60 border border-white/15 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-primary font-mono">
      </div>

      <div class="flex gap-2 pt-2">
        <button type="button" id="btn-cancel-playlist-edit" class="flex-1 py-2 rounded-lg bg-surface-container-high hover:bg-surface-container text-gray-300 hover:text-white text-xs font-silkscreen transition-colors cursor-pointer">
          Hủy
        </button>
        <button type="submit" class="flex-1 py-2 rounded-lg bg-primary-container text-on-primary font-bold text-xs pixel-btn pixel-border-sm hover:brightness-110 tracking-wider cursor-pointer">
          LƯU THAY ĐỔI
        </button>
      </div>
    </form>
  </div>
</div>

<!-- MODAL: XÁC NHẬN XÓA PLAYLIST -->
<div id="modal-playlist-delete-confirm" role="dialog" aria-modal="true" aria-label="Xác nhận xóa playlist" class="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md hidden p-4">
  <div class="w-full max-w-sm bg-[#14141d] rounded-2xl pixel-border p-6 shadow-[0_24px_60px_rgba(0,0,0,0.75),0_0_24px_rgba(239,68,68,0.18)] relative text-on-surface text-center">
    <div class="w-12 h-12 rounded-full bg-red-950/60 border border-red-500/50 mx-auto flex items-center justify-center mb-3 text-red-400 shadow-md">
      <svg class="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
        <path stroke-linecap="round" stroke-linejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
      </svg>
    </div>

    <h3 class="font-pixel text-xs sm:text-sm text-red-400  mb-2">Xóa playlist?</h3>
    <p class="text-xs text-gray-300 leading-relaxed mb-1">
      Bạn có chắc chắn muốn xóa playlist:
    </p>
    <p id="delete-confirm-pl-name" class="font-bold text-sm text-white bg-black/40 py-1.5 px-3 rounded-lg border border-white/10 mb-3 truncate font-mono">
      [Tên Playlist]
    </p>
    <p class="font-silkscreen text-[8px] text-gray-400 mb-5">
      Thao tác này sẽ xóa playlist và toàn bộ liên kết bài hát bên trong!
    </p>

    <div class="flex gap-2.5">
      <button type="button" id="btn-cancel-playlist-delete" class="flex-1 py-2 rounded-lg bg-surface-container-high hover:bg-surface-container text-gray-300 hover:text-white text-xs font-silkscreen transition-colors cursor-pointer">
        Hủy
      </button>
      <button type="button" id="btn-confirm-playlist-delete" class="flex-1 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white font-bold text-xs pixel-btn pixel-border-sm tracking-wider shadow-md cursor-pointer">
        XÓA PLAYLIST
      </button>
    </div>
  </div>
</div>

<!-- MODAL: THÊM BÀI HÁT VÀO PLAYLIST -->
<div id="modal-add-to-playlist" role="dialog" aria-modal="true" aria-label="Thêm bài hát vào playlist" class="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md hidden p-4">
  <div class="w-full max-w-sm bg-[#14141d] rounded-2xl pixel-border p-6 shadow-[0_24px_60px_rgba(0,0,0,0.75),0_0_24px_rgba(84,216,232,0.18)] relative text-on-surface">
    <div class="flex items-center justify-between pb-3 border-b border-white/10 mb-4">
      <div class="flex items-center gap-2">
        <div class="w-7 h-7 rounded bg-secondary/20 text-secondary border border-secondary/40 flex items-center justify-center font-bold">
          <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5"><path stroke-linecap="round" stroke-linejoin="round" d="M12 4v16m8-8H4"/></svg>
        </div>
        <h3 class="font-cyber-vi text-sm  text-secondary">Thêm vào playlist</h3>
      </div>
      <button type="button" id="btn-close-add-to-pl" class="w-8 h-8 flex items-center justify-center text-gray-400 hover:text-white hover:bg-white/10 rounded-lg transition-colors cursor-pointer" aria-label="Đóng">✕</button>
    </div>

    <!-- Song preview -->
    <div class="flex items-center gap-3 p-2 bg-black/40 rounded-lg border border-white/10 mb-4">
      <img id="add-to-pl-thumb" src="" alt="Ảnh bìa bài hát" class="w-10 h-10 rounded object-cover">
      <div class="min-w-0 flex-1">
        <h4 id="add-to-pl-title" class="font-bold text-xs text-white truncate">[Tên bài hát]</h4>
        <p id="add-to-pl-artist" class="text-[10px] text-gray-400 truncate">[Nghệ sĩ]</p>
      </div>
    </div>

    <div class="flex items-center justify-between mb-2">
      <p class="font-silkscreen text-[9px] text-gray-300">CHỌN PLAYLIST ĐỂ LƯU:</p>
      <button type="button" id="btn-quick-create-pl-from-modal" class="text-[9px] font-silkscreen text-secondary hover:text-white flex items-center gap-1 transition-colors cursor-pointer px-1.5 py-0.5 rounded bg-secondary/10 border border-secondary/30 hover:bg-secondary/20">
        <span>+ TẠO MỚI</span>
      </button>
    </div>
    <div id="add-to-pl-list" class="max-h-48 overflow-y-auto space-y-1.5 custom-scroll mb-4 pr-1">
      <!-- Dynamic Playlist options rendered by JS -->
    </div>

    <div class="flex justify-end">
      <button type="button" id="btn-cancel-add-to-pl" class="px-4 py-1.5 rounded-lg bg-surface-container-high hover:bg-surface-container text-gray-300 text-xs font-silkscreen transition-colors cursor-pointer">
        ĐÓNG
      </button>
    </div>
  </div>
</div>

<!-- MODAL: TÙY CHỈNH GU ÂM NHẠC TÀI KHOẢN GOOGLE -->
<div id="modal-music-taste" role="dialog" aria-modal="true" aria-label="Gu âm nhạc theo tài khoản" class="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md hidden p-4">
  <div class="preference-panel">
    <div class="preference-heading">
      <h3>Gu âm nhạc</h3>
      <button type="button" id="btn-close-taste-modal" class="icon-action" aria-label="Đóng">
        <svg width="18" height="18" aria-hidden="true" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.7" stroke-linecap="round"><path d="m5 5 14 14M5 19 19 5"/></svg>
      </button>
    </div>

    <!-- Alert -->
    <div id="alert-taste-msg" class="hidden p-2.5 rounded-lg text-xs font-cyber-vi border"></div>

    <!-- Auto-Sync Music-Only Taste from Google/YouTube Account -->
    <div class="p-3.5 rounded-xl bg-black/50 border border-secondary/35 flex flex-col gap-2.5">
      <div class="flex items-start justify-between gap-2.5">
        <div class="min-w-0">
          <div class="flex items-center gap-1.5">
            <svg class="w-4 h-4 text-secondary shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2z"/></svg>
            <span class="font-cyber-vi text-xs font-bold text-secondary">Kết nối YouTube</span>
          </div>
          <p class="text-[11px] text-on-surface-variant font-sans mt-0.5 leading-snug">Dùng các bài hát đã thích và kênh nghệ sĩ bạn theo dõi để gợi ý nhạc.</p>
        </div>
      </div>
      <div class="flex flex-wrap items-center justify-between gap-2">
        <span id="yt-taste-sync-status" class="font-mono text-[10px] text-outline truncate">Đang dùng lịch sử nghe</span>
        <button type="button" id="btn-sync-youtube-taste" class="px-3 py-1.5 min-h-[30px] rounded-lg bg-secondary/15 hover:bg-secondary/25 text-secondary border border-secondary/45 font-cyber-vi text-[11px] font-bold tracking-wider transition-colors cursor-pointer flex items-center gap-1.5 shrink-0">
          <svg class="w-3.5 h-3.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.2"><path stroke-linecap="round" stroke-linejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/></svg>
          <span>Đồng bộ YouTube</span>
        </button>
      </div>
    </div>

    <!-- Taste Genre Options -->
    <div class="flex flex-col gap-2">
      <label class="font-cyber-vi text-[11px] font-bold text-[#a78bfa] tracking-wider">Thể loại thường nghe</label>
      <div id="taste-genre-pills" class="flex flex-wrap gap-2">
        <button type="button" data-val="lofi" class="taste-chip px-3 py-1.5 rounded-full text-xs font-cyber-vi font-medium border border-white/20 text-gray-300 hover:border-secondary transition-colors cursor-pointer">Lo-Fi Beats</button>
        <button type="button" data-val="synthwave" class="taste-chip px-3 py-1.5 rounded-full text-xs font-cyber-vi font-medium border border-white/20 text-gray-300 hover:border-secondary transition-colors cursor-pointer">Synthwave &amp; Retro</button>
        <button type="button" data-val="chillhop" class="taste-chip px-3 py-1.5 rounded-full text-xs font-cyber-vi font-medium border border-white/20 text-gray-300 hover:border-secondary transition-colors cursor-pointer">Chillhop &amp; Cafe</button>
        <button type="button" data-val="ballad" class="taste-chip px-3 py-1.5 rounded-full text-xs font-cyber-vi font-medium border border-white/20 text-gray-300 hover:border-secondary transition-colors cursor-pointer">Ballad &amp; Tâm trạng</button>
        <button type="button" data-val="acoustic" class="taste-chip px-3 py-1.5 rounded-full text-xs font-cyber-vi font-medium border border-white/20 text-gray-300 hover:border-secondary transition-colors cursor-pointer">Acoustic &amp; Indie</button>
        <button type="button" data-val="anime" class="taste-chip px-3 py-1.5 rounded-full text-xs font-cyber-vi font-medium border border-white/20 text-gray-300 hover:border-secondary transition-colors cursor-pointer">Anime OST &amp; J-Pop</button>
        <button type="button" data-val="vpop" class="taste-chip px-3 py-1.5 rounded-full text-xs font-cyber-vi font-medium border border-white/20 text-gray-300 hover:border-secondary transition-colors cursor-pointer">V-Pop Thịnh hành</button>
        <button type="button" data-val="edm" class="taste-chip px-3 py-1.5 rounded-full text-xs font-cyber-vi font-medium border border-white/20 text-gray-300 hover:border-secondary transition-colors cursor-pointer">EDM &amp; Workout</button>
        <button type="button" data-val="jazz" class="taste-chip px-3 py-1.5 rounded-full text-xs font-cyber-vi font-medium border border-white/20 text-gray-300 hover:border-secondary transition-colors cursor-pointer">Smooth Jazz</button>
        <button type="button" data-val="usuk" class="taste-chip px-3 py-1.5 rounded-full text-xs font-cyber-vi font-medium border border-white/20 text-gray-300 hover:border-secondary transition-colors cursor-pointer">US-UK Hits</button>
      </div>
    </div>

    <!-- Favorite Artists / Keywords -->
    <div class="flex flex-col gap-1.5">
      <label for="input-taste-artists" class="font-cyber-vi text-[11px] font-bold text-[#a78bfa] tracking-wider">Nghệ sĩ hoặc từ khóa yêu thích</label>
      <input id="input-taste-artists" type="text" placeholder="Vũ, Đen, J-Pop" class="w-full bg-black/60 border border-white/15 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-secondary font-mono">
      <span class="text-[11px] text-on-surface-variant font-sans">Ngăn cách các tên bằng dấu phẩy</span>
    </div>

    <!-- Actions -->
    <div class="flex items-center justify-end gap-3 pt-2 border-t border-white/10">
      <button type="button" id="btn-cancel-taste" class="px-4 py-2 rounded-lg bg-surface-container-high hover:bg-surface-container text-on-surface-variant hover:text-on-surface text-xs font-cyber-vi font-semibold transition-colors cursor-pointer">
        Hủy
      </button>
      <button type="button" id="btn-save-taste-submit" class="px-5 py-2 rounded-lg bg-secondary text-black font-bold text-xs font-cyber-vi pixel-btn pixel-border-sm hover:brightness-110 tracking-wider shadow-[0_0_15px_rgba(84,216,232,0.3)] cursor-pointer flex items-center gap-2">
        Lưu thay đổi
      </button>
    </div>
  </div>
</div>
<!-- MODAL: TẢI BÀI HÁT TRỰC TIẾP (VEVIOZ DOWNLOADER API) -->
<div id="modal-vevioz-download" role="dialog" aria-modal="true" aria-label="Tải bài hát MP3 qua Vevioz" class="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md hidden p-4">
  <div class="w-full max-w-md bg-[#14141d] rounded-2xl pixel-border p-5 shadow-[0_24px_60px_rgba(0,0,0,0.75),0_0_24px_rgba(84,216,232,0.2)] relative text-on-surface flex flex-col gap-3">
    <!-- Header -->
    <div class="flex items-center justify-between pb-2.5 border-b border-white/10">
      <div class="flex items-center gap-2">
        <div class="w-8 h-8 rounded bg-secondary/20 text-secondary border border-secondary/40 flex items-center justify-center shrink-0">
          <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"/></svg>
        </div>
        <div>
          <h3 class="font-cyber-vi text-xs text-secondary">VEVIOZ AUDIO DOWNLOADER</h3>
          <p class="text-[11px] text-on-surface-variant font-sans">Tải nhạc trực tiếp vào máy qua API api.vevioz.com</p>
        </div>
      </div>
      <button type="button" id="btn-close-vevioz-modal" class="w-8 h-8 flex items-center justify-center text-gray-400 hover:text-white hover:bg-white/10 rounded-lg transition-colors cursor-pointer text-base" aria-label="Đóng">✕</button>
    </div>

    <!-- Song Preview -->
    <div class="flex items-center gap-3 p-2.5 bg-black/50 rounded-xl border border-white/10">
      <img id="vevioz-track-thumb" src="" alt="Ảnh bìa bài hát" class="w-12 h-12 rounded-lg object-cover border border-white/10 shadow shrink-0">
      <div class="min-w-0 flex-1">
        <h4 id="vevioz-track-title" class="font-bold text-xs text-white truncate">[Tên bài hát]</h4>
        <p id="vevioz-track-artist" class="text-[10px] text-gray-400 truncate">[Nghệ sĩ]</p>
        <span class="inline-block mt-0.5 text-[9px] font-silkscreen px-1.5 py-0.5 rounded bg-secondary/15 text-secondary border border-secondary/30 font-bold">API VEVIOZ HQ MP3 320KBPS</span>
      </div>
    </div>

    <!-- Vevioz Iframe Container -->
    <div class="relative w-full rounded-xl overflow-hidden border border-white/10 bg-black/60 min-h-[360px] flex items-center justify-center">
      <div id="vevioz-loading-spinner" class="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[#0c0c12]/90 z-10">
        <div class="w-7 h-7 rounded-full border-2 border-secondary border-t-transparent animate-spin"></div>
        <span class="font-silkscreen text-[10px] text-gray-300">Đang nạp API Vevioz Downloader...</span>
      </div>
      <iframe
        id="vevioz-api-frame"
        src="about:blank"
        title="Vevioz Downloader"
        loading="lazy"
        referrerpolicy="strict-origin-when-cross-origin"
        allow="clipboard-write"
        sandbox="allow-scripts allow-forms allow-downloads allow-same-origin allow-popups allow-popups-to-escape-sandbox"
        style="width:100%;height:380px;border:0;">
      </iframe>
    </div>

    <!-- Footer Note -->
    <div class="flex items-center justify-between pt-1">
      <span class="text-[9px] text-gray-500 font-silkscreen">Ấn nút chuyển đổi để tải thẳng về hàng đợi tải</span>
      <button type="button" id="btn-cancel-vevioz" class="px-3 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-gray-400 text-[10px] font-silkscreen transition-colors cursor-pointer">
        ĐÓNG
      </button>
    </div>
  </div>
</div>

<!-- MODAL: Cài đặt nhanh HỆ THỐNG (APP SETTINGS) -->
<div id="modal-app-settings" role="dialog" aria-modal="true" aria-label="Cài đặt hệ thống" class="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md hidden p-4">
  <div class="preference-panel">
    <div class="preference-heading">
      <h3>Cài đặt nhanh</h3>
      <button type="button" id="btn-close-app-settings" class="icon-action" aria-label="Đóng">
        <svg width="18" height="18" aria-hidden="true" stroke="currentColor" viewBox="0 0 24 24" stroke-width="1.7" stroke-linecap="round"><path d="m5 5 14 14M5 19 19 5"/></svg>
      </button>
    </div>

    <!-- 1. Giao diện (Dark / Light) -->
    <div class="flex items-center justify-between gap-3 p-3 rounded-xl bg-black/40 border border-white/10">
      <div class="min-w-0">
        <div class="font-cyber-vi text-xs font-bold text-on-surface">Giao diện</div>
        <div class="text-[11px] text-on-surface-variant">Chọn màu nền</div>
      </div>
      <div class="flex items-center gap-1.5 shrink-0" role="group" aria-label="Chọn giao diện">
        <button type="button" data-setting-theme="dark" class="settings-seg-btn settings-theme-btn is-active px-2.5 py-1.5 min-h-[30px] rounded-lg text-[11px] font-cyber-vi font-bold border border-secondary bg-secondary text-black transition-colors cursor-pointer">Tối</button>
        <button type="button" data-setting-theme="light" class="settings-seg-btn settings-theme-btn px-2.5 py-1.5 min-h-[30px] rounded-lg text-[11px] font-cyber-vi font-semibold border border-white/15 bg-surface-container-high text-on-surface-variant hover:text-on-surface transition-colors cursor-pointer">Sáng</button>
      </div>
    </div>

    <!-- 2. Âm lượng (Volume Slider) -->
    <div class="flex flex-col gap-2 p-3 rounded-xl bg-black/40 border border-white/10">
      <div class="flex items-center justify-between">
        <label for="settings-volume-slider" class="font-cyber-vi text-xs font-bold text-on-surface">Âm lượng</label>
        <span id="settings-volume-value" class="font-mono text-xs font-bold text-secondary">75%</span>
      </div>
      <input id="settings-volume-slider" type="range" min="0" max="100" step="1" value="75" class="w-full h-2 accent-[#54d8e8] cursor-pointer" aria-label="Điều chỉnh âm lượng phát">
    </div>

    <!-- 3. Tốc độ phát (Playback Speed) -->
    <div class="flex flex-col gap-2 p-3 rounded-xl bg-black/40 border border-white/10">
      <div class="flex items-center justify-between">
        <span class="font-cyber-vi text-xs font-bold text-on-surface">Tốc độ phát</span>
        <span id="settings-speed-value" class="font-mono text-[11px] font-semibold text-primary">1.0×</span>
      </div>
      <div class="grid grid-cols-4 gap-1.5" role="group" aria-label="Chọn tốc độ phát">
        <button type="button" data-setting-speed="0.75" class="settings-seg-btn settings-speed-btn py-1.5 min-h-[30px] rounded-lg text-[11px] font-mono font-semibold border border-white/15 bg-surface-container-high text-on-surface-variant hover:text-on-surface transition-colors cursor-pointer">0.75×</button>
        <button type="button" data-setting-speed="1" class="settings-seg-btn settings-speed-btn is-active py-1.5 min-h-[30px] rounded-lg text-[11px] font-mono font-bold border border-secondary bg-secondary text-black transition-colors cursor-pointer">1×</button>
        <button type="button" data-setting-speed="1.25" class="settings-seg-btn settings-speed-btn py-1.5 min-h-[30px] rounded-lg text-[11px] font-mono font-semibold border border-white/15 bg-surface-container-high text-on-surface-variant hover:text-on-surface transition-colors cursor-pointer">1.25×</button>
        <button type="button" data-setting-speed="1.5" class="settings-seg-btn settings-speed-btn py-1.5 min-h-[30px] rounded-lg text-[11px] font-mono font-semibold border border-white/15 bg-surface-container-high text-on-surface-variant hover:text-on-surface transition-colors cursor-pointer">1.5×</button>
      </div>
    </div>

    <!-- 4. Hẹn giờ tắt nhạc (Sleep Timer) -->
    <div class="flex flex-col gap-2 p-3 rounded-xl bg-black/40 border border-white/10">
      <div class="flex items-center justify-between">
        <span class="font-cyber-vi text-xs font-bold text-on-surface">Hẹn giờ tắt nhạc</span>
        <span id="settings-sleep-status" class="font-mono text-[11px] font-semibold text-outline">Đang tắt</span>
      </div>
      <div class="grid grid-cols-4 gap-1.5" role="group" aria-label="Chọn thời gian hẹn giờ tắt nhạc">
        <button type="button" data-setting-sleep="0" class="settings-seg-btn settings-sleep-btn is-active py-1.5 min-h-[30px] rounded-lg text-[11px] font-cyber-vi font-bold border border-secondary bg-secondary text-black transition-colors cursor-pointer">Tắt</button>
        <button type="button" data-setting-sleep="15" class="settings-seg-btn settings-sleep-btn py-1.5 min-h-[30px] rounded-lg text-[11px] font-mono font-semibold border border-white/15 bg-surface-container-high text-on-surface-variant hover:text-on-surface transition-colors cursor-pointer">15p</button>
        <button type="button" data-setting-sleep="30" class="settings-seg-btn settings-sleep-btn py-1.5 min-h-[30px] rounded-lg text-[11px] font-mono font-semibold border border-white/15 bg-surface-container-high text-on-surface-variant hover:text-on-surface transition-colors cursor-pointer">30p</button>
        <button type="button" data-setting-sleep="60" class="settings-seg-btn settings-sleep-btn py-1.5 min-h-[30px] rounded-lg text-[11px] font-mono font-semibold border border-white/15 bg-surface-container-high text-on-surface-variant hover:text-on-surface transition-colors cursor-pointer">60p</button>
      </div>
    </div>

    <!-- 5 & 6. Toggles: Auto-Next & Reduce Motion -->
    <div class="flex flex-col divide-y divide-white/10 rounded-xl bg-black/40 border border-white/10 px-3">
      <div class="flex items-center justify-between gap-3 py-2.5">
        <div class="min-w-0">
          <div class="font-cyber-vi text-xs font-bold text-on-surface">Tự động chuyển bài</div>
          <div class="text-[11px] text-on-surface-variant">Phát bài tiếp theo khi kết thúc bài hiện tại</div>
        </div>
        <button type="button" id="toggle-setting-autonext" role="switch" aria-checked="true" aria-label="Tự động chuyển bài" class="settings-toggle-track"></button>
      </div>
      <div class="flex items-center justify-between gap-3 py-2.5">
        <div class="min-w-0">
          <div class="font-cyber-vi text-xs font-bold text-on-surface">Giảm chuyển động</div>
          <div class="text-[11px] text-on-surface-variant">Dừng hiệu ứng xoay đĩa và sóng âm</div>
        </div>
        <button type="button" id="toggle-setting-reducemotion" role="switch" aria-checked="false" aria-label="Giảm hiệu ứng động" class="settings-toggle-track"></button>
      </div>
    </div>

    <!-- Compact Shortcuts Strip -->
    <div class="flex flex-wrap items-center justify-between gap-1.5 px-2.5 py-2 rounded-lg bg-surface-container-high/50 border border-outline-variant/30 text-[10px] text-on-surface-variant font-mono">
      <span><kbd class="px-1.5 py-0.5 rounded bg-white/10 border border-white/15 text-on-surface">Space</kbd> Phát/Dừng</span>
      <span><kbd class="px-1.5 py-0.5 rounded bg-white/10 border border-white/15 text-on-surface">Ctrl+K</kbd> Tìm kiếm</span>
      <span><kbd class="px-1.5 py-0.5 rounded bg-white/10 border border-white/15 text-on-surface">Alt+T</kbd> Đổi nền</span>
    </div>

    <!-- Footer Actions -->
    <div class="flex items-center justify-between gap-2 pt-2 border-t border-white/10">
      <button type="button" id="btn-reset-app-settings" class="px-3 py-1.5 min-h-[32px] rounded-lg bg-surface-container-high hover:bg-surface-container text-on-surface-variant hover:text-on-surface text-[11px] font-cyber-vi font-semibold transition-colors cursor-pointer">
        Đặt lại mặc định
      </button>
      <button type="button" id="btn-done-app-settings" class="px-4 py-1.5 min-h-[32px] rounded-lg bg-secondary text-black font-bold text-[11px] font-cyber-vi pixel-btn pixel-border-sm hover:brightness-110 tracking-wider cursor-pointer">
        Xong
      </button>
    </div>
  </div>
</div>

  <script type="module" src="scripts/index.js"></script>
  <!-- Bootstrap 5.3.3 Bundle JS -->
  <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/js/bootstrap.bundle.min.js"></script>
</body>
</html>
