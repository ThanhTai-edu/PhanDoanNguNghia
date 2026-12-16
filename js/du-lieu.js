// ===== Nhóm thuật toán và hình minh họa trên thẻ =====
const GROUPS = [
  { id: "truyenthong", name: "Truyền thống", icon: "▤", mo: "Phân đoạn dựa trên ngưỡng, phân cụm và vùng – không cần huấn luyện." },
  { id: "hocsau", name: "Học sâu", icon: "⧉", mo: "Các khối xây dựng của mạng CNN phân đoạn và mô hình DeepLab chạy thật." },
  { id: "danhgia", name: "Đánh giá", icon: "◎", mo: "Các độ đo dùng để so sánh chất lượng mô hình phân đoạn." }
];

// Thứ tự hiển thị
const THU_TU = ["otsu", "kmeans", "phat-trien-vung", "tich-chap", "gian-no", "fcn", "deeplab", "iou"];
ALGORITHMS.sort((a, b) => THU_TU.indexOf(a.id) - THU_TU.indexOf(b.id));

// Các tính năng giới thiệu ở trang chủ và trang hướng dẫn
const TINH_NANG = [
  { ic: "▶", ten: "Mô phỏng từng bước", mo: "Mỗi thuật toán chạy theo từng bước, có nút lùi/tiến, tự chạy và chỉnh tốc độ." },
  { ic: "⌨", ten: "Mã giả tô sáng", mo: "Dòng mã giả tương ứng với bước hiện tại được tô sáng, kèm nhật ký giải thích." },
  { ic: "🖼", ten: "Dùng ảnh của bạn", mo: "Chọn ảnh mẫu hoặc tải ảnh từ máy; ảnh được xử lý ngay trên trình duyệt." },
  { ic: "🧠", ten: "Mô hình học sâu thật", mo: "DeepLab huấn luyện sẵn chạy bằng TensorFlow.js, gán tên lớp cho từng điểm ảnh." },
  { ic: "⚖", ten: "So sánh phương pháp", mo: "Chạy Otsu, K-means và DeepLab trên cùng một ảnh để so sánh kết quả và thời gian." },
  { ic: "📘", ten: "Lý thuyết đi kèm", mo: "Mỗi thuật toán có tab Lý thuyết: ý tưởng, công thức, ưu nhược điểm." }
];
