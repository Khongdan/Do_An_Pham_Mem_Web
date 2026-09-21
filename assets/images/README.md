# Thư mục chứa hình ảnh

## Cấu trúc

```
assets/images/
├── posters/     -> Poster phim (tỉ lệ dọc 2:3, vd 400x600px) - dùng cho Movie Card
├── banners/     -> Banner phim (tỉ lệ ngang 16:9 hoặc rộng hơn, vd 1600x700px) - dùng cho Hero Banner & trang chi tiết
├── avatars/     -> Ảnh đại diện người dùng (vuông, vd 200x200px)
├── people/      -> Ảnh đạo diễn & diễn viên (vuông hoặc chân dung, vd 300x300px)
│
├── poster-placeholder.jpg  -> Ảnh thay thế khi phim chưa có poster
├── avatar-default.png      -> Avatar mặc định khi user chưa có avatar
└── person-default.png      -> Ảnh mặc định cho đạo diễn/diễn viên chưa có ảnh
```

## Cách đặt tên gợi ý (để dễ quản lý)

- Poster: `posters/movie-{movie_id}.jpg`
- Banner: `banners/movie-{movie_id}.jpg`
- Avatar: `avatars/user-{user_id}.jpg`
- Người (đạo diễn/diễn viên): `people/actor-{actor_id}.jpg` hoặc `people/director-{director_id}.jpg`

## Yêu cầu định dạng

- Định dạng: `.jpg`, `.png`, hoặc `.webp`
- Dung lượng: nên dưới 2MB/ảnh để trang tải nhanh

Admin có thể upload trực tiếp qua các trang quản lý trong `admin/` (phim, diễn viên, đạo diễn),
hệ thống sẽ tự lưu vào đúng thư mục con tương ứng.
