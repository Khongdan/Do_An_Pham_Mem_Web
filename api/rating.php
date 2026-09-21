<?php
/**
 * api/rating.php
 * Chịu trách nhiệm: INSERT hoặc UPDATE đánh giá (1-5 sao) của user cho 1 phim.
 * Một user chỉ được rating 1 phim 1 lần -> dùng MERGE / kiểm tra tồn tại trước.
 *
 * POST { movie_id, stars }
 * GET  ?movie_id=xx   -> lấy rating trung bình + rating của user hiện tại (nếu có)
 */

require_once 'db.php';
startSecureSession();

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    $movieId = isset($_GET['movie_id']) ? (int)$_GET['movie_id'] : 0;
    if ($movieId <= 0) sendJSON(["success" => false, "message" => "Thiếu movie_id"], 400);

    $stmt = $conn->prepare("
        SELECT ISNULL(AVG(CAST(stars AS FLOAT)), 0) AS avg_rating, COUNT(*) AS total
        FROM Ratings WHERE movie_id = :movie_id
    ");
    $stmt->bindValue(':movie_id', $movieId, PDO::PARAM_INT);
    $stmt->execute();
    $result = $stmt->fetch(PDO::FETCH_ASSOC);

    $userStars = null;
    if (isset($_SESSION['user_id'])) {
        $stmt2 = $conn->prepare("SELECT stars FROM Ratings WHERE movie_id = :movie_id AND user_id = :user_id");
        $stmt2->bindValue(':movie_id', $movieId, PDO::PARAM_INT);
        $stmt2->bindValue(':user_id', $_SESSION['user_id'], PDO::PARAM_INT);
        $stmt2->execute();
        $row = $stmt2->fetch(PDO::FETCH_ASSOC);
        $userStars = $row ? (int)$row['stars'] : null;
    }

    sendJSON([
        "success" => true,
        "data" => [
            "average"   => round((float)$result['avg_rating'], 1),
            "total"     => (int)$result['total'],
            "userStars" => $userStars
        ]
    ]);
}

if ($method === 'POST') {
    if (!isset($_SESSION['user_id'])) {
        sendJSON(["success" => false, "message" => "Bạn cần đăng nhập để đánh giá"], 401);
    }

    $input = json_decode(file_get_contents('php://input'), true);
    $movieId = isset($input['movie_id']) ? (int)$input['movie_id'] : 0;
    $stars   = isset($input['stars']) ? (int)$input['stars'] : 0;

    if ($movieId <= 0 || $stars < 1 || $stars > 5) {
        sendJSON(["success" => false, "message" => "Dữ liệu đánh giá không hợp lệ"], 400);
    }

    // Kiểm tra đã rating chưa -> UPDATE, chưa có -> INSERT
    $check = $conn->prepare("SELECT rating_id FROM Ratings WHERE user_id = :user_id AND movie_id = :movie_id");
    $check->bindValue(':user_id', $_SESSION['user_id'], PDO::PARAM_INT);
    $check->bindValue(':movie_id', $movieId, PDO::PARAM_INT);
    $check->execute();
    $existing = $check->fetch(PDO::FETCH_ASSOC);

    if ($existing) {
        $stmt = $conn->prepare("UPDATE Ratings SET stars = :stars WHERE rating_id = :id");
        $stmt->bindValue(':stars', $stars, PDO::PARAM_INT);
        $stmt->bindValue(':id', $existing['rating_id'], PDO::PARAM_INT);
        $stmt->execute();
    } else {
        $stmt = $conn->prepare("INSERT INTO Ratings (user_id, movie_id, stars) VALUES (:user_id, :movie_id, :stars)");
        $stmt->bindValue(':user_id', $_SESSION['user_id'], PDO::PARAM_INT);
        $stmt->bindValue(':movie_id', $movieId, PDO::PARAM_INT);
        $stmt->bindValue(':stars', $stars, PDO::PARAM_INT);
        $stmt->execute();
    }

    sendJSON(["success" => true, "message" => "Đã lưu đánh giá"]);
}

sendJSON(["success" => false, "message" => "Phương thức không được hỗ trợ"], 405);
