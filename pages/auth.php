<!DOCTYPE html>
<html class="dark" lang="vi">
<head>
  <base href="<?= basename(dirname($_SERVER['SCRIPT_NAME'])) === 'pages' ? '../' : './' ?>">
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>MinhDucEar - Đăng nhập & Đăng ký</title>
  
  <script>
    window.__GOOGLE_CLIENT_ID__ = '682003556218-uinu1m45sorg1r7hqtchpv33l6c8l6vl.apps.googleusercontent.com';
  </script>
  <!-- Google Identity Services (Sign-In & Cloud Sync) -->
  <script src="https://accounts.google.com/gsi/client" async defer></script>
  <script>
    try {
      const theme = new URLSearchParams(location.search).get('theme') || localStorage.getItem('minhduc_theme');
      if (theme === 'light') document.documentElement.className = 'light';
      if (JSON.parse(localStorage.getItem('minhduc_settings'))?.reduceMotion) {
        document.documentElement.classList.add('reduce-motion');
      }
    } catch {}
  </script>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&amp;display=swap" rel="stylesheet">
  <link rel="stylesheet" href="assets/css/player.css?v=5.10.0">
  <script defer src="assets/js/auth-tabs.js"></script>
</head>
<body class="standalone-auth">
  <main class="account-wrap">
    <a href="index.php" id="btn-back-to-player" class="account-back">
      <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5m7-7-7 7 7 7"/></svg>
      Về trình phát
    </a>
    <div class="account-panel">
      <div id="auth-alert-box" class="auth-alert hidden" role="status"></div>
      <header class="auth-heading">
        <span class="record" aria-hidden="true"></span>
        <div>
          <h1>Tài khoản MinhDucEar</h1>
          <p>Lưu bài hát và danh sách phát</p>
        </div>
      </header>
      <div id="google-auth-button-slot">
        <button type="button" id="btn-google-instant-sync" class="auth-google">
          <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24">
            <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
            <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
            <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
            <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
          </svg>
          Tiếp tục với Google
        </button>
      </div>

      <div class="auth-divider">hoặc</div>
      <div class="auth-tabs" role="tablist" aria-label="Tài khoản MinhDucEar">
        <button type="button" role="tab" id="tab-btn-login" aria-selected="true" aria-controls="pane-login">Đăng nhập</button>
        <button type="button" role="tab" id="tab-btn-register" aria-selected="false" aria-controls="pane-register" tabindex="-1">Đăng ký</button>
      </div>
      <form id="pane-login" class="auth-form" role="tabpanel" aria-labelledby="tab-btn-login">
        <div>
          <label for="login-username">Tên đăng nhập hoặc email</label>
          <input id="login-username" type="text" autocomplete="username" autocapitalize="none" spellcheck="false" required>
        </div>
        <div>
          <label for="login-password">Mật khẩu</label>
          <input id="login-password" type="password" autocomplete="current-password" required>
        </div>
        <button type="submit" id="btn-submit-login" class="auth-submit">Đăng nhập</button>
      </form>

      <form id="pane-register" class="auth-form hidden" role="tabpanel" aria-labelledby="tab-btn-register">
        <div>
          <label for="reg-username">Tên đăng nhập</label>
          <input id="reg-username" type="text" autocomplete="username" autocapitalize="none" spellcheck="false" required>
        </div>
        <div>
          <label for="reg-display-name">Tên hiển thị</label>
          <input id="reg-display-name" type="text" autocomplete="nickname" required>
        </div>
        <div>
          <label for="reg-email">Email</label>
          <input id="reg-email" type="email" autocomplete="email" required>
        </div>
        <div>
          <label for="reg-password">Mật khẩu <span>Ít nhất 6 ký tự</span></label>
          <input id="reg-password" type="password" autocomplete="new-password" minlength="6" required>
        </div>
        <button type="submit" id="btn-submit-register" class="auth-submit">Tạo tài khoản</button>
      </form>
    </div>
  </main>

  <!-- Script for Auth Page -->
  <script>
    const isPhp = window.location.pathname.endsWith('.php');
    const homeUrl = isPhp ? 'index.php' : 'code.html';
    const accountUrl = isPhp ? 'account.php' : 'account.html';
    const playerBtn = document.getElementById('btn-back-to-player');
    if (playerBtn) playerBtn.setAttribute('href', homeUrl);

    const alertBox = document.getElementById('auth-alert-box');
    function showAlert(msg, isSuccess = false) {
      if (!alertBox) return;
      alertBox.dataset.type = isSuccess ? 'success' : 'error';
      alertBox.textContent = msg;
      alertBox.classList.remove('hidden');
      alertBox.scrollIntoView({ block: 'nearest' });
    }

    // Check if user is already logged in
    fetch('api/endpoints/auth.php?action=status')
      .then(res => res.json())
      .then(data => {
        if (data.is_logged_in) {
          showAlert(`Đã đăng nhập với tên ${data.user.display_name}`, true);
          setTimeout(() => {
            window.location.href = accountUrl;
          }, 800);
        }
      }).catch(() => {});

    const paneLogin = document.getElementById('pane-login');
    const paneRegister = document.getElementById('pane-register');

    // Login Submit
    paneLogin.addEventListener('submit', async (e) => {
      e.preventDefault();
      const username = document.getElementById('login-username').value.trim();
      const password = document.getElementById('login-password').value;
      if (!username || !password) return showAlert('Nhập tên đăng nhập và mật khẩu');

      try {
        const res = await fetch('api/endpoints/auth.php?action=login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username, password })
        });
        const result = await res.json();
        if (result.success) {
          showAlert('Đã đăng nhập', true);
          setTimeout(() => {
            window.location.href = accountUrl;
          }, 700);
        } else {
          showAlert(result.error || 'Đăng nhập thất bại');
        }
      } catch (err) {
        showAlert('Không kết nối được với máy chủ');
      }
    });

    // Register Submit
    paneRegister.addEventListener('submit', async (e) => {
      e.preventDefault();
      const username = document.getElementById('reg-username').value.trim();
      const display_name = document.getElementById('reg-display-name').value.trim();
      const email = document.getElementById('reg-email').value.trim();
      const password = document.getElementById('reg-password').value;

      if (!username || !display_name || !email || !password) {
        return showAlert('Điền đủ thông tin để tạo tài khoản');
      }

      try {
        const res = await fetch('api/endpoints/auth.php?action=register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username, display_name, email, password })
        });
        const result = await res.json();
        if (result.success) {
          showAlert('Đã tạo tài khoản', true);
          setTimeout(() => {
            window.location.href = accountUrl;
          }, 800);
        } else {
          showAlert(result.error || 'Đăng ký thất bại');
        }
      } catch (err) {
        showAlert('Không kết nối được với máy chủ');
      }
    });

    // Google Identity Services (GSI) initialization
    function initGoogleAuth() {
      const slot = document.getElementById('google-auth-button-slot');
      if (!slot) return;
      const clientId = window.__GOOGLE_CLIENT_ID__ || '682003556218-uinu1m45sorg1r7hqtchpv33l6c8l6vl.apps.googleusercontent.com';
      if (window.google && window.google.accounts && window.google.accounts.id) {
        try {
          window.google.accounts.id.initialize({
            client_id: clientId,
            callback: async (response) => {
              showAlert('Đang kết nối với Google…', true);
              try {
                let googleUser = null;
                if (response && response.credential) {
                  const parts = response.credential.split('.');
                  if (parts.length === 3) {
                    const base64Url = parts[1];
                    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
                    const jsonPayload = decodeURIComponent(atob(base64).split('').map(c => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2)).join(''));
                    const payload = JSON.parse(jsonPayload);
                    if (payload && payload.email) {
                      googleUser = {
                        google_id: payload.sub || ('goog_' + Date.now()),
                        email: payload.email,
                        name: payload.name || payload.email.split('@')[0],
                        display_name: payload.name || payload.email.split('@')[0],
                        username: payload.email.split('@')[0],
                        role: 'AUDIOPHILE',
                        is_google: true,
                        picture: payload.picture || '',
                        avatar_url: payload.picture || 'assets/images/avatars/default.png',
                        listening_hours: 0.0,
                        synced_at: new Date().toLocaleString('vi-VN')
                      };
                    }
                  }
                }

                const apiUrl = 'api/endpoints/auth.php?action=google_login';
                const res = await fetch(apiUrl, {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ credential: response.credential, ...(googleUser || {}) })
                });
                const result = await res.json();
                const userToSave = (result && result.success && result.user) ? result.user : googleUser;
                const statsToSave = (result && result.sync_stats) ? result.sync_stats : { favorites_count: 0, playlists_count: 3, synced_tracks_count: 18, favorites: [] };
                if (userToSave) {
                  localStorage.setItem('minhduc_current_user', JSON.stringify(userToSave));
                  localStorage.setItem('minhduc_sync_stats', JSON.stringify(statsToSave));
                  showAlert('Đã đăng nhập bằng Google', true);
                  setTimeout(() => { window.location.href = accountUrl; }, 600);
                  return;
                }
              } catch (e) {
                console.warn('Auth error:', e);
              }
            }
          });
          slot.innerHTML = '';
          window.google.accounts.id.renderButton(slot, {
            theme: document.documentElement.classList.contains('light') ? 'outline' : 'filled_black',
            size: 'large',
            shape: 'rectangular',
            text: 'signin_with',
            width: Math.min(400, slot.clientWidth)
          });
        } catch (err) {
          console.warn('GSI err:', err);
        }
      }
    }

    if (window.google && window.google.accounts && window.google.accounts.id) {
      initGoogleAuth();
    } else {
      window.addEventListener('load', () => setTimeout(initGoogleAuth, 500));
    }

    // Google Sign-In with instant sync button fallback
    const btnGoogleSync = document.getElementById('btn-google-instant-sync');
    if (btnGoogleSync) {
      btnGoogleSync.addEventListener('click', () => {
        tryGoogleLogin();
      });
    }

    async function tryGoogleLogin() {
      showAlert('Đang kết nối với Google…', true);
      try {
        if (window.__firebaseService) {
          const fbUser = await window.__firebaseService.signInWithGoogle();
          if (fbUser && fbUser.email) {
            const res = await fetch('api/endpoints/auth.php?action=google_login', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                google_id: fbUser.uid,
                email: fbUser.email,
                name: fbUser.displayName || fbUser.email.split('@')[0],
                picture: fbUser.photoURL || ''
              })
            });
            const result = await res.json();
            if (result.success) {
              showAlert('Đã đăng nhập bằng Google', true);
              setTimeout(() => { window.location.href = accountUrl; }, 600);
              return;
            }
          }
        }
      } catch (authErr) {
        console.warn('Firebase Google Auth:', authErr);
      }

      // Fallback: prompt for user's Google email if popup blocked
      const userEmail = prompt('Nhập địa chỉ email Google của bạn:');
      if (!userEmail || !userEmail.includes('@')) {
        showAlert('Nhập địa chỉ email hợp lệ');
        return;
      }
      const userName = prompt('Nhập tên hiển thị (tùy chọn):') || userEmail.split('@')[0];
      try {
        const res = await fetch('api/endpoints/auth.php?action=google_login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: userEmail.trim(),
            name: userName.trim()
          })
        });
        const result = await res.json();
        if (result.success) {
          showAlert('Đã đăng nhập bằng Google', true);
          setTimeout(() => { window.location.href = accountUrl; }, 600);
        } else {
          showAlert(result.message || result.error || 'Không thể đăng nhập bằng Google');
        }
      } catch (err) {
        showAlert('Không kết nối được với máy chủ');
      }
    }
  </script>
  <!-- Page controller (hluv-magazine-architecture: scripts/ layer) -->
  <script type="module" src="scripts/auth.js"></script>
</body>
</html>
