/* ============================================================
   MOVIEHUB DATABASE
   SQL Server - database.sql
   ============================================================ */

IF DB_ID('MovieHubDB') IS NOT NULL
BEGIN
    ALTER DATABASE MovieHubDB SET SINGLE_USER WITH ROLLBACK IMMEDIATE;
    DROP DATABASE MovieHubDB;
END
GO

CREATE DATABASE MovieHubDB;
GO

USE MovieHubDB;
GO

/* ============================================================
   1. BẢNG USERS
   ============================================================ */
CREATE TABLE Users (
    user_id       INT IDENTITY(1,1) PRIMARY KEY,
    username      NVARCHAR(50)  NOT NULL UNIQUE,
    email         NVARCHAR(100) NOT NULL UNIQUE,
    password_hash NVARCHAR(255) NOT NULL,
    avatar        NVARCHAR(255) DEFAULT 'assets/images/avatar-default.png',
    role          NVARCHAR(20)  NOT NULL DEFAULT 'user', -- 'user' hoặc 'admin'
    status        NVARCHAR(20)  NOT NULL DEFAULT 'active', -- 'active' hoặc 'banned'
    created_at    DATETIME      NOT NULL DEFAULT GETDATE()
);
GO

/* ============================================================
   2. BẢNG GENRES (Thể loại)
   ============================================================ */
CREATE TABLE Genres (
    genre_id   INT IDENTITY(1,1) PRIMARY KEY,
    genre_name NVARCHAR(50) NOT NULL UNIQUE
);
GO

/* ============================================================
   3. BẢNG DIRECTORS (Đạo diễn)
   ============================================================ */
CREATE TABLE Directors (
    director_id   INT IDENTITY(1,1) PRIMARY KEY,
    director_name NVARCHAR(100) NOT NULL,
    photo         NVARCHAR(255) DEFAULT 'assets/images/person-default.png'
);
GO

/* ============================================================
   4. BẢNG ACTORS (Diễn viên)
   ============================================================ */
CREATE TABLE Actors (
    actor_id   INT IDENTITY(1,1) PRIMARY KEY,
    actor_name NVARCHAR(100) NOT NULL,
    photo      NVARCHAR(255) DEFAULT 'assets/images/person-default.png'
);
GO

/* ============================================================
   5. BẢNG MOVIES
   ============================================================ */
CREATE TABLE Movies (
    movie_id       INT IDENTITY(1,1) PRIMARY KEY,
    title          NVARCHAR(300) NOT NULL,
    original_title NVARCHAR(300) NULL,
    description    NVARCHAR(MAX) NULL,
    release_year   INT NOT NULL,
    country        NVARCHAR(150) NULL,
    duration       INT NULL,                       -- phút
    poster         NVARCHAR(255) NULL,
    banner         NVARCHAR(255) NULL,
    trailer_url    NVARCHAR(255) NULL,
    video_url      NVARCHAR(255) NULL,              -- video phim lẻ (chỉ dùng khi type = 'movie')
    type           NVARCHAR(20) NOT NULL DEFAULT 'movie', -- 'movie' hoặc 'series'
    status         NVARCHAR(20) NOT NULL DEFAULT 'active',
    views          INT NOT NULL DEFAULT 0,
    director_id    INT NULL,
    created_at     DATETIME NOT NULL DEFAULT GETDATE(),
    CONSTRAINT FK_Movies_Directors FOREIGN KEY (director_id)
        REFERENCES Directors(director_id) ON DELETE SET NULL
);
GO

/* ============================================================
   6. BẢNG MOVIEGENRES (N-N Movies <-> Genres)
   ============================================================ */
CREATE TABLE MovieGenres (
    movie_id INT NOT NULL,
    genre_id INT NOT NULL,
    CONSTRAINT PK_MovieGenres PRIMARY KEY (movie_id, genre_id),
    CONSTRAINT FK_MovieGenres_Movies FOREIGN KEY (movie_id)
        REFERENCES Movies(movie_id) ON DELETE CASCADE,
    CONSTRAINT FK_MovieGenres_Genres FOREIGN KEY (genre_id)
        REFERENCES Genres(genre_id) ON DELETE CASCADE
);
GO

/* ============================================================
   7. BẢNG MOVIEACTORS (N-N Movies <-> Actors)
   ============================================================ */
CREATE TABLE MovieActors (
    movie_id INT NOT NULL,
    actor_id INT NOT NULL,
    CONSTRAINT PK_MovieActors PRIMARY KEY (movie_id, actor_id),
    CONSTRAINT FK_MovieActors_Movies FOREIGN KEY (movie_id)
        REFERENCES Movies(movie_id) ON DELETE CASCADE,
    CONSTRAINT FK_MovieActors_Actors FOREIGN KEY (actor_id)
        REFERENCES Actors(actor_id) ON DELETE CASCADE
);
GO

/* ============================================================
   8. BẢNG EPISODES (Tập phim - dùng cho type = 'series')
   ============================================================ */
CREATE TABLE Episodes (
    episode_id     INT IDENTITY(1,1) PRIMARY KEY,
    movie_id       INT NOT NULL,
    episode_number INT NOT NULL,
    episode_title  NVARCHAR(200) NULL,
    video_url      NVARCHAR(255) NOT NULL,
    duration       INT NULL,
    CONSTRAINT FK_Episodes_Movies FOREIGN KEY (movie_id)
        REFERENCES Movies(movie_id) ON DELETE CASCADE
);
GO

/* ============================================================
   9. BẢNG RATINGS (Mỗi user chỉ rating 1 phim 1 lần)
   ============================================================ */
CREATE TABLE Ratings (
    rating_id  INT IDENTITY(1,1) PRIMARY KEY,
    user_id    INT NOT NULL,
    movie_id   INT NOT NULL,
    stars      TINYINT NOT NULL CHECK (stars BETWEEN 1 AND 5),
    created_at DATETIME NOT NULL DEFAULT GETDATE(),
    CONSTRAINT FK_Ratings_Users FOREIGN KEY (user_id)
        REFERENCES Users(user_id) ON DELETE CASCADE,
    CONSTRAINT FK_Ratings_Movies FOREIGN KEY (movie_id)
        REFERENCES Movies(movie_id) ON DELETE CASCADE,
    CONSTRAINT UQ_Ratings_User_Movie UNIQUE (user_id, movie_id)
);
GO

/* ============================================================
   10. BẢNG COMMENTS
   ============================================================ */
CREATE TABLE Comments (
    comment_id INT IDENTITY(1,1) PRIMARY KEY,
    user_id    INT NOT NULL,
    movie_id   INT NOT NULL,
    content    NVARCHAR(1000) NOT NULL,
    created_at DATETIME NOT NULL DEFAULT GETDATE(),
    CONSTRAINT FK_Comments_Users FOREIGN KEY (user_id)
        REFERENCES Users(user_id) ON DELETE CASCADE,
    CONSTRAINT FK_Comments_Movies FOREIGN KEY (movie_id)
        REFERENCES Movies(movie_id) ON DELETE CASCADE
);
GO

/* ============================================================
   11. BẢNG FAVORITES
   ============================================================ */
CREATE TABLE Favorites (
    favorite_id INT IDENTITY(1,1) PRIMARY KEY,
    user_id     INT NOT NULL,
    movie_id    INT NOT NULL,
    created_at  DATETIME NOT NULL DEFAULT GETDATE(),
    CONSTRAINT FK_Favorites_Users FOREIGN KEY (user_id)
        REFERENCES Users(user_id) ON DELETE CASCADE,
    CONSTRAINT FK_Favorites_Movies FOREIGN KEY (movie_id)
        REFERENCES Movies(movie_id) ON DELETE CASCADE,
    CONSTRAINT UQ_Favorites_User_Movie UNIQUE (user_id, movie_id)
);
GO

/* ============================================================
   12. BẢNG WATCHHISTORY
   ============================================================ */
CREATE TABLE WatchHistory (
    history_id INT IDENTITY(1,1) PRIMARY KEY,
    user_id    INT NOT NULL,
    movie_id   INT NOT NULL,
    episode_id INT NULL,
    watched_at DATETIME NOT NULL DEFAULT GETDATE(),
    CONSTRAINT FK_WatchHistory_Users FOREIGN KEY (user_id)
        REFERENCES Users(user_id) ON DELETE CASCADE,
    CONSTRAINT FK_WatchHistory_Movies FOREIGN KEY (movie_id)
        REFERENCES Movies(movie_id) ON DELETE CASCADE
);
GO

/* ============================================================
   DỮ LIỆU MẪU
   ============================================================ */

-- Users (mật khẩu demo cho TẤT CẢ tài khoản: "123456")
-- Hash bên dưới là hash BCRYPT THẬT đã được tạo và kiểm tra hợp lệ với password_verify() của PHP.
-- Nếu sau này bạn vẫn không đăng nhập được (ví dụ do copy/paste làm lệch ký tự),
-- hãy dùng công cụ database/reset-password.php đi kèm để tự sinh hash mới, đảm bảo luôn đúng.
INSERT INTO Users (username, email, password_hash, role) VALUES
(N'admin',      N'admin@moviehub.com', '$2y$10$Fv/OxzZ260YT/6A/UzSH5OkbMOmIFGjsAW5F41bWQc6e0MclC8ZMe', 'admin'),
(N'nguyenvana', N'vana@gmail.com',     '$2y$10$Fv/OxzZ260YT/6A/UzSH5OkbMOmIFGjsAW5F41bWQc6e0MclC8ZMe', 'user'),
(N'tranthib',   N'thib@gmail.com',     '$2y$10$Fv/OxzZ260YT/6A/UzSH5OkbMOmIFGjsAW5F41bWQc6e0MclC8ZMe', 'user'),
(N'levanc',     N'vanc@gmail.com',     '$2y$10$Fv/OxzZ260YT/6A/UzSH5OkbMOmIFGjsAW5F41bWQc6e0MclC8ZMe', 'user'),
(N'phamthid',   N'thid@gmail.com',     '$2y$10$Fv/OxzZ260YT/6A/UzSH5OkbMOmIFGjsAW5F41bWQc6e0MclC8ZMe', 'user');
GO

-- Genres
INSERT INTO Genres (genre_name) VALUES
(N'Hành Động'), (N'Tình Cảm'), (N'Hài Hước'), (N'Kinh Dị'), (N'Viễn Tưởng'),
(N'Hoạt Hình'), (N'Tâm Lý'), (N'Phiêu Lưu'), (N'Chính Kịch'), (N'Hình Sự');
GO

-- Directors
INSERT INTO Directors (director_name) VALUES
(N'Nguyễn Quang Dũng'), (N'Victor Vu'), (N'James Cameron'),
(N'Christopher Nolan'), (N'Denis Villeneuve');
GO

-- Actors
INSERT INTO Actors (actor_name) VALUES
(N'Trấn Thành'), (N'Ninh Dương Lan Ngọc'), (N'Thái Hòa'),
(N'Kaity Nguyễn'), (N'Song Luân'), (N'Leonardo DiCaprio'),
(N'Tom Hardy'), (N'Zendaya'), (N'Timothée Chalamet'), (N'Emma Stone');
GO

-- Movies (dữ liệu demo, poster/banner dùng ảnh placeholder)
INSERT INTO Movies (title, original_title, description, release_year, country, duration, poster, banner, trailer_url, type, status, views, director_id) VALUES
(N'Hành Trình Vô Định', N'Endless Journey', N'Một câu chuyện về hành trình vượt qua thử thách của những con người dũng cảm giữa vùng đất khắc nghiệt.', 2023, N'Việt Nam', 118, 'assets/images/poster1.jpg', 'assets/images/banner1.jpg', 'https://www.youtube.com/embed/dQw4w9WgXcQ', 'movie', 'active', 15420, 1),
(N'Vũ Trụ Song Song', N'Parallel Universe', N'Nhà khoa học phát hiện ra cánh cửa dẫn đến vũ trụ song song với những hiểm nguy khôn lường.', 2024, N'Mỹ', 132, 'assets/images/poster2.jpg', 'assets/images/banner2.jpg', 'https://www.youtube.com/embed/dQw4w9WgXcQ', 'movie', 'active', 28900, 4),
(N'Cát Bụi Thời Gian', N'Sands of Time', N'Câu chuyện tình yêu xuyên suốt ba thập kỷ giữa những biến động của lịch sử.', 2022, N'Việt Nam', 105, 'assets/images/poster3.jpg', 'assets/images/banner3.jpg', 'https://www.youtube.com/embed/dQw4w9WgXcQ', 'movie', 'active', 9800, 2),
(N'Đại Dương Xanh Thẳm', N'Deep Blue Ocean', N'Cuộc phiêu lưu kỳ thú dưới lòng đại dương để tìm kiếm kho báu huyền thoại.', 2023, N'Mỹ', 140, 'assets/images/poster4.jpg', 'assets/images/banner4.jpg', 'https://www.youtube.com/embed/dQw4w9WgXcQ', 'movie', 'active', 45210, 3),
(N'Bóng Tối Thành Phố', N'City of Shadows', N'Một thám tử phải phá án ly kỳ trong thành phố đầy tội phạm và bí mật đen tối.', 2021, N'Hàn Quốc', 115, 'assets/images/poster5.jpg', 'assets/images/banner5.jpg', 'https://www.youtube.com/embed/dQw4w9WgXcQ', 'movie', 'active', 18700, 5),
(N'Nụ Cười Mùa Hạ', N'Summer Smile', N'Bộ phim hài hước, ấm áp về tuổi trẻ và những giấc mơ mùa hè.', 2023, N'Việt Nam', 98, 'assets/images/poster6.jpg', 'assets/images/banner6.jpg', 'https://www.youtube.com/embed/dQw4w9WgXcQ', 'movie', 'active', 7600, 1),
(N'Chiến Binh Cuối Cùng', N'The Last Warrior', N'Trận chiến sinh tồn của người chiến binh cuối cùng bảo vệ vùng đất quê hương.', 2024, N'Mỹ', 150, 'assets/images/poster7.jpg', 'assets/images/banner7.jpg', 'https://www.youtube.com/embed/dQw4w9WgXcQ', 'movie', 'active', 52300, 3),
(N'Giấc Mơ Hoa', N'Flower Dream', N'Câu chuyện cảm động về ước mơ của một cô gái trẻ theo đuổi đam mê hội họa.', 2022, N'Việt Nam', 102, 'assets/images/poster8.jpg', 'assets/images/banner8.jpg', 'https://www.youtube.com/embed/dQw4w9WgXcQ', 'movie', 'active', 6200, 2),
(N'Hồn Ma Căn Gác Trọ', N'The Attic Ghost', N'Câu chuyện kinh dị rùng rợn xoay quanh căn gác trọ bị ám bởi hồn ma bí ẩn.', 2023, N'Thái Lan', 96, 'assets/images/poster9.jpg', 'assets/images/banner9.jpg', 'https://www.youtube.com/embed/dQw4w9WgXcQ', 'movie', 'active', 33400, 5),
(N'Ngân Hà Lạc Lối', N'Lost Galaxy', N'Phi hành đoàn lạc vào thiên hà xa lạ và phải tìm cách quay trở về Trái Đất.', 2024, N'Mỹ', 145, 'assets/images/poster10.jpg', 'assets/images/banner10.jpg', 'https://www.youtube.com/embed/dQw4w9WgXcQ', 'series', 'active', 61000, 4),
(N'Trường Học Kỳ Lạ', N'Strange School', N'Bộ phim hoạt hình vui nhộn xoay quanh những học sinh với năng lực đặc biệt.', 2023, N'Nhật Bản', 24, 'assets/images/poster11.jpg', 'assets/images/banner11.jpg', 'https://www.youtube.com/embed/dQw4w9WgXcQ', 'series', 'active', 22100, 1),
(N'Con Đường Phía Trước', N'The Road Ahead', N'Hành trình trưởng thành của một chàng trai trẻ đi tìm ý nghĩa cuộc sống.', 2021, N'Việt Nam', 110, 'assets/images/poster12.jpg', 'assets/images/banner12.jpg', 'https://www.youtube.com/embed/dQw4w9WgXcQ', 'movie', 'active', 4300, 2),
(N'Đế Chế Sụp Đổ', N'Fallen Empire', N'Câu chuyện sử thi về sự trỗi dậy và sụp đổ của một đế chế hùng mạnh.', 2024, N'Mỹ', 165, 'assets/images/poster13.jpg', 'assets/images/banner13.jpg', 'https://www.youtube.com/embed/dQw4w9WgXcQ', 'movie', 'active', 71200, 4),
(N'Mưa Trên Phố Cổ', N'Rain on Old Street', N'Câu chuyện tình cảm nhẹ nhàng giữa những con phố cổ kính mùa mưa.', 2022, N'Việt Nam', 100, 'assets/images/poster14.jpg', 'assets/images/banner14.jpg', 'https://www.youtube.com/embed/dQw4w9WgXcQ', 'movie', 'active', 8900, 1),
(N'Kẻ Săn Mồi Bóng Đêm', N'Night Hunter', N'Cuộc đối đầu nghẹt thở giữa cảnh sát và kẻ sát nhân hàng loạt bí ẩn.', 2023, N'Hàn Quốc', 122, 'assets/images/poster15.jpg', 'assets/images/banner15.jpg', 'https://www.youtube.com/embed/dQw4w9WgXcQ', 'movie', 'active', 39500, 5),
(N'Hành Tinh Băng Giá', N'Frozen Planet', N'Đội thám hiểm khoa học đối mặt hiểm nguy trên hành tinh băng giá xa xôi.', 2024, N'Mỹ', 128, 'assets/images/poster16.jpg', 'assets/images/banner16.jpg', 'https://www.youtube.com/embed/dQw4w9WgXcQ', 'movie', 'active', 26700, 3),
(N'Tuổi Trẻ Rực Rỡ', N'Brilliant Youth', N'Những khoảnh khắc thanh xuân đáng nhớ của nhóm bạn thân từ thời trung học.', 2022, N'Việt Nam', 108, 'assets/images/poster17.jpg', 'assets/images/banner17.jpg', 'https://www.youtube.com/embed/dQw4w9WgXcQ', 'movie', 'active', 12300, 2),
(N'Bí Mật Ngôi Làng', N'Village Secret', N'Một nhà báo trẻ khám phá bí mật rùng rợn ẩn giấu trong ngôi làng nhỏ.', 2023, N'Thái Lan', 105, 'assets/images/poster18.jpg', 'assets/images/banner18.jpg', 'https://www.youtube.com/embed/dQw4w9WgXcQ', 'movie', 'active', 19800, 5);
GO

-- MovieGenres
INSERT INTO MovieGenres (movie_id, genre_id) VALUES
(1,1),(1,8),(2,5),(2,9),(3,2),(3,9),(4,8),(4,5),(5,10),(5,7),
(6,3),(6,2),(7,1),(7,8),(8,2),(8,9),(9,4),(9,7),(10,5),(10,8),
(11,6),(11,3),(12,9),(12,2),(13,1),(13,5),(14,2),(14,9),(15,10),(15,4),
(16,5),(16,8),(17,9),(17,2),(18,4),(18,10);
GO

-- MovieActors
INSERT INTO MovieActors (movie_id, actor_id) VALUES
(1,1),(1,4),(2,6),(2,7),(3,2),(3,5),(4,7),(4,8),(5,9),(5,10),
(6,1),(6,3),(7,6),(7,7),(8,4),(8,2),(9,5),(9,3),(10,8),(10,9);
GO

-- Episodes (cho 2 phim series: movie_id 10 và 11)
INSERT INTO Episodes (movie_id, episode_number, episode_title, video_url, duration) VALUES
(10, 1, N'Khởi Đầu', 'assets/videos/demo.mp4', 42),
(10, 2, N'Lạc Lối', 'assets/videos/demo.mp4', 45),
(10, 3, N'Hy Vọng', 'assets/videos/demo.mp4', 40),
(11, 1, N'Ngày Đầu Nhập Học', 'assets/videos/demo.mp4', 24),
(11, 2, N'Năng Lực Bí Ẩn', 'assets/videos/demo.mp4', 24),
(11, 3, N'Thử Thách Lớn', 'assets/videos/demo.mp4', 24);
GO

-- Ratings
INSERT INTO Ratings (user_id, movie_id, stars) VALUES
(2,1,5),(3,1,4),(4,2,5),(2,2,4),(3,3,3),(4,4,5),(2,4,5),
(3,5,4),(4,6,4),(2,7,5),(3,7,5),(4,8,3),(2,9,4),(3,10,5);
GO

-- Comments
INSERT INTO Comments (user_id, movie_id, content) VALUES
(2,1,N'Phim hay quá, diễn xuất rất tự nhiên!'),
(3,1,N'Cốt truyện cuốn hút, xem một mạch không dứt ra được.'),
(4,2,N'Kỹ xảo hoành tráng, đáng đồng tiền bát gạo.'),
(2,4,N'Một trong những phim phiêu lưu hay nhất mình từng xem.'),
(3,7,N'Cảnh chiến đấu quá đỉnh, xem muốn nín thở.'),
(4,9,N'Phim kinh dị này ám ảnh thật sự, không nên xem một mình.');
GO

-- Favorites
INSERT INTO Favorites (user_id, movie_id) VALUES
(2,1),(2,4),(2,7),(3,1),(3,5),(4,2),(4,9),(4,13);
GO

-- WatchHistory
INSERT INTO WatchHistory (user_id, movie_id, episode_id) VALUES
(2,1,NULL),(2,10,1),(2,10,2),(3,4,NULL),(3,9,NULL),(4,7,NULL),(4,11,4);
GO

PRINT N'MovieHubDB đã được tạo và nạp dữ liệu mẫu thành công.';
GO
