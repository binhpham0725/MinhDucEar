# MinhDucEar

Nghe nhạc từ YouTube hoặc thư viện cá nhân. Với bài có lời đồng bộ, bấm vào câu bạn muốn nghe lại.

![MinhDucEar đang phát nhạc với lời một dòng ngay trên thanh phát và thống kê tuần ở bên phải](screen.png)

## Chạy với XAMPP

Dùng PHP 8.0 trở lên với `curl`, `mbstring`, `openssl` và `pdo_mysql`. Bật `allow_url_fopen` để tải lời từ LRCLIB.

Mở PowerShell trên Windows. Nếu đã có mã nguồn, bỏ qua dòng `git clone`.

```powershell
git clone https://github.com/binhpham0725/MinhDucEar.git C:\xampp\htdocs\MinhDucEar
Set-Location C:\xampp\htdocs\MinhDucEar
C:\xampp\php\php.exe -S 127.0.0.1:8762 -t .
```

Mở [127.0.0.1:8762](http://127.0.0.1:8762/). Nếu trang `/` báo 404, chạy lại lệnh PHP từ thư mục chứa [index.php](index.php).

Nếu đã bật Apache, bạn có thể bỏ qua lệnh PHP và mở [localhost/MinhDucEar/](http://localhost/MinhDucEar/).

### Lưu thư viện vào MySQL

Bật **MySQL** trong XAMPP. Nhập [database.sql](database.sql) một lần qua [phpMyAdmin](http://localhost/phpmyadmin/) hoặc chạy lệnh sau trong cửa sổ PowerShell mới.

```powershell
C:\xampp\mysql\bin\mysql.exe -u root -p -e "source C:/xampp/htdocs/MinhDucEar/database.sql"
```

Tệp SQL tạo cơ sở dữ liệu `minhduc_ear`. Nếu bạn đã đổi tài khoản hoặc cổng MySQL, cập nhật [config/database.php](config/database.php).

## Nghe nhạc

- Nhấn <kbd>Ctrl</kbd> + <kbd>K</kbd> hoặc <kbd>⌘</kbd> + <kbd>K</kbd> để tìm bài hát, nghệ sĩ hoặc album.
- Bấm **Lời bài hát** để hiện một dòng ngay trên thanh phát. Bấm vào dòng đó để xem toàn bộ lời.
- Vào **Thư viện** để nghe lại bài gần đây và xem album đã lưu. Chọn **Tạo playlist** để gom các bài yêu thích.

### Chất lượng nhạc

Trong **Cài đặt nhanh → Chất lượng nhạc**, chọn **128 kbps**, **256 kbps** hoặc **Bản gốc**. Trình duyệt ghi nhớ lựa chọn này.

| Nguồn phát | Chất lượng |
| --- | --- |
| Tệp trong MySQL | Mặc định là bản gốc. Máy chủ chỉ chuyển sang MP3 khi bản chuyển đổi nhỏ hơn. |
| YouTube | YouTube tự điều chỉnh. Nếu video bị chặn phát nhúng, chọn **Mở YouTube** hoặc **Bài tiếp**. |
| Liên kết trực tiếp | Giữ nguyên chất lượng của nguồn. |

Để [chuyển đổi tệp](api/endpoints/stream.php), thêm `ffmpeg` và `ffprobe` vào `PATH` hoặc đặt `FFMPEG_PATH` và `FFPROBE_PATH` trỏ tới từng tệp thực thi. Nếu thiếu một trong hai công cụ, máy chủ sẽ phát bản gốc.

## Sửa giao diện và kiểm thử

Chỉnh [mẫu trang](pages/index.php), [CSS](assets/css/player.css) hoặc [mã trình phát](assets/js/player.js). Từ thư mục dự án, dùng Python 3 và Node.js để tạo lại bản tĩnh và kiểm tra trình phát.

```powershell
python scripts/build_html.py
node --test tests/playback.test.cjs
```

Lệnh đầu cập nhật `index.html`, `code.html` và `scripts/player.js`. Các bài kiểm thử dùng dữ liệu mô phỏng để kiểm tra đổi bài, tải lời và chọn nguồn phát.

## Vercel và Firebase

[vercel.json](vercel.json) chuyển yêu cầu đến các [hàm JavaScript](api/). Bản Vercel chưa hỗ trợ phát tệp từ MySQL qua `stream.php`.

> **Trước khi triển khai**, hãy giới hạn quyền truy cập trong [firestore.rules](firestore.rules). Quy tắc hiện tại cho phép bất kỳ ai đọc và ghi dữ liệu người dùng, kể cả lịch sử nghe và playlist.

1. Đặt `FIREBASE_PROJECT_ID` và `FIREBASE_API_KEY` trên Vercel.
2. Cập nhật `__FIREBASE_CONFIG__` và `__GOOGLE_CLIENT_ID__` trong [pages/index.php](pages/index.php), [auth.html](auth.html) và [account.html](account.html). Dùng cùng mã ứng dụng Google trong [pages/auth.php](pages/auth.php).
3. Chạy lại `python scripts/build_html.py` và đưa các tệp vừa tạo vào bản triển khai.

© 2026 [binhpham0725](https://github.com/binhpham0725)
