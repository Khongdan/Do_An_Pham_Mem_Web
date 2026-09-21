<?php
/**
 * api/admin/dashboard.php
 * Chịu trách nhiệm: tổng hợp số liệu thống kê cho Admin Dashboard.
 * - Tổng phim, tổng user, tổng lượt xem, tổng comment, tổng rating
 * - 5 phim mới nhất, 5 phim phổ biến nhất, 5 user mới nhất
 */

require_once 'guard.php';

try {
    $stats = [];

    $stats['total_movies']   = (int)$conn->query("SELECT COUNT(*) AS c FROM Movies")->fetch()['c'];
    $stats['total_users']    = (int)$conn->query("SELECT COUNT(*) AS c FROM Users")->fetch()['c'];
    $stats['total_views']    = (int)$conn->query("SELECT ISNULL(SUM(views),0) AS c FROM Movies")->fetch()['c'];
    $stats['total_comments'] = (int)$conn->query("SELECT COUNT(*) AS c FROM Comments")->fetch()['c'];
    $stats['total_ratings']  = (int)$conn->query("SELECT COUNT(*) AS c FROM Ratings")->fetch()['c'];

    $newestMovies = $conn->query("
        SELECT TOP 5 movie_id, title, poster, release_year, created_at
        FROM Movies ORDER BY created_at DESC
    ")->fetchAll(PDO::FETCH_ASSOC);

    $popularMovies = $conn->query("
        SELECT TOP 5 movie_id, title, poster, views
        FROM Movies ORDER BY views DESC
    ")->fetchAll(PDO::FETCH_ASSOC);

    $newestUsers = $conn->query("
        SELECT TOP 5 user_id, username, email, avatar, created_at
        FROM Users ORDER BY created_at DESC
    ")->fetchAll(PDO::FETCH_ASSOC);

    sendJSON([
        "success" => true,
        "data" => [
            "stats"          => $stats,
            "newest_movies"  => $newestMovies,
            "popular_movies" => $popularMovies,
            "newest_users"   => $newestUsers
        ]
    ]);
} catch (PDOException $e) {
    sendJSON(["success" => false, "message" => "Lỗi truy vấn: " . $e->getMessage()], 500);
}
