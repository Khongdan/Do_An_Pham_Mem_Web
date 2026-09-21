# Thư mục chứa video

Đây là nơi lưu file video thật cho website. Admin có thể upload trực tiếp qua
trang `admin/movies.html` (phim lẻ) hoặc `admin/episodes.html` (tập phim bộ),
hoặc copy file thủ công vào đúng thư mục rồi nhập đường dẫn vào form.

## Cấu trúc

```
assets/videos/
├── movies/          -> Video cho PHIM LẺ (type = 'movie')
│   └── movie-1.mp4  -> Tên file gợi ý: movie-{movie_id}.mp4
│
├── series/          -> Video cho PHIM BỘ (type = 'series'), tách theo từng phim
│   └── 10/           -> Thư mục con đặt theo movie_id
│       ├── ep-1.mp4
│       ├── ep-2.mp4
│       └── ep-3.mp4
│
└── demo.mp4          -> Video demo dùng khi phim chưa có video thật
```

## Yêu cầu định dạng

- Định dạng: `.mp4` (khuyến nghị, tương thích tốt nhất với thẻ `<video>`)
- Codec: H.264 (video) + AAC (audio)
- Hệ thống cho phép upload qua trình duyệt tới 4GB/file (đã cấu hình sẵn trong `.htaccess` ở thư mục gốc)

### Với video rất lớn (từ ~500MB trở lên, đặc biệt file nhiều GB)

Upload qua trình duyệt với file quá lớn dễ bị gián đoạn giữa chừng (mất mạng, treo tab, timeout).
Cách ổn định hơn: **copy file trực tiếp vào đúng thư mục này bằng Windows Explorer**, sau đó vào
trang Admin và **gõ tay đường dẫn tương đối** vào ô "Video URL" thay vì bấm nút chọn file để upload.
Xem chi tiết ở `README.md` (mục 6) tại thư mục gốc project.

## Lưu ý bản quyền

Đây là đồ án sinh viên - CHỈ dùng video demo, video tự quay, hoặc video public domain/Creative Commons.
KHÔNG upload phim có bản quyền để tránh vi phạm.
