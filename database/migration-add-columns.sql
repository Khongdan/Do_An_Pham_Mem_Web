/* ============================================================
   MIGRATION: Thêm cột "status" (Users) và "video_url" (Movies)
   ============================================================
   Dùng file này NẾU bạn đã tạo MovieHubDB từ trước và không muốn
   chạy lại toàn bộ database.sql (vì sẽ mất dữ liệu đã có).

   Nếu bạn tạo database mới hoàn toàn bằng database.sql (đã cập nhật),
   thì KHÔNG cần chạy file này vì các cột đã có sẵn.
   ============================================================ */

USE MovieHubDB;
GO

IF NOT EXISTS (
    SELECT 1 FROM sys.columns
    WHERE object_id = OBJECT_ID('Users') AND name = 'status'
)
BEGIN
    ALTER TABLE Users ADD status NVARCHAR(20) NOT NULL DEFAULT 'active';
    PRINT N'Đã thêm cột status vào bảng Users.';
END
ELSE
BEGIN
    PRINT N'Cột status (Users) đã tồn tại, không cần thêm.';
END
GO

IF NOT EXISTS (
    SELECT 1 FROM sys.columns
    WHERE object_id = OBJECT_ID('Movies') AND name = 'video_url'
)
BEGIN
    ALTER TABLE Movies ADD video_url NVARCHAR(255) NULL;
    PRINT N'Đã thêm cột video_url vào bảng Movies.';
END
ELSE
BEGIN
    PRINT N'Cột video_url (Movies) đã tồn tại, không cần thêm.';
END
GO

-- Nới rộng title/original_title/country để tránh lỗi
-- "String or binary data would be truncated" khi nhập nội dung dài
ALTER TABLE Movies ALTER COLUMN title NVARCHAR(300) NOT NULL;
ALTER TABLE Movies ALTER COLUMN original_title NVARCHAR(300) NULL;
ALTER TABLE Movies ALTER COLUMN country NVARCHAR(150) NULL;
PRINT N'Đã nới rộng cột title/original_title/country trong bảng Movies.';
GO
