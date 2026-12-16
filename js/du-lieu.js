// ===== Nhóm thuật toán và hình minh họa trên thẻ =====
const GROUPS = [
  { id: "truyenthong", name: "Truyền thống", icon: "▤", mo: "Phân đoạn dựa trên ngưỡng, phân cụm và vùng – không cần huấn luyện." },
  { id: "hocsau", name: "Học sâu", icon: "⧉", mo: "Các khối xây dựng của mạng CNN phân đoạn và mô hình DeepLab chạy thật." },
  { id: "danhgia", name: "Đánh giá", icon: "◎", mo: "Các độ đo dùng để so sánh chất lượng mô hình phân đoạn." }
];

// Thứ tự hiển thị
const THU_TU = ["otsu", "kmeans", "phat-trien-vung", "tich-chap", "gian-no", "fcn", "deeplab", "iou"];
ALGORITHMS.sort((a, b) => THU_TU.indexOf(a.id) - THU_TU.indexOf(b.id));

// Hình minh họa (SVG) cho thẻ ở trang chủ
const HINH_THE = {
  otsu: { nen: "#3b4a6b", svg: `
    <rect x="30" y="110" width="12" height="20" fill="#9fb3d6"/><rect x="44" y="80" width="12" height="50" fill="#9fb3d6"/>
    <rect x="58" y="60" width="12" height="70" fill="#9fb3d6"/><rect x="72" y="95" width="12" height="35" fill="#9fb3d6"/>
    <rect x="114" y="100" width="12" height="30" fill="#f0b429"/><rect x="128" y="55" width="12" height="75" fill="#f0b429"/>
    <rect x="142" y="40" width="12" height="90" fill="#f0b429"/><rect x="156" y="85" width="12" height="45" fill="#f0b429"/>
    <line x1="100" y1="25" x2="100" y2="135" stroke="#fff" stroke-width="3" stroke-dasharray="6 4"/>
    <text x="92" y="20" fill="#fff" font-size="13" font-weight="700">t*</text>` },
  kmeans: { nen: "#5b4b7a", svg: `
    ${[[50, 50], [62, 62], [45, 70], [70, 45]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="#ff8fa3"/>`).join("")}
    ${[[140, 50], [150, 65], [130, 62], [155, 45]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="#ffd666"/>`).join("")}
    ${[[95, 110], [110, 118], [85, 122], [100, 128]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="#7fd1ff"/>`).join("")}
    <circle cx="57" cy="57" r="9" fill="none" stroke="#fff" stroke-width="3"/><circle cx="144" cy="56" r="9" fill="none" stroke="#fff" stroke-width="3"/>
    <circle cx="98" cy="120" r="9" fill="none" stroke="#fff" stroke-width="3"/>` },
  "phat-trien-vung": { nen: "#2f6b5b", svg: `
    ${Array.from({ length: 7 }, (_, r) => Array.from({ length: 9 }, (_, c) => {
      const d = Math.abs(r - 3) + Math.abs(c - 4);
      const f = d === 0 ? "#ff4d4f" : d <= 1 ? "#ffd666" : d <= 2 ? "#95de64" : d <= 3 ? "#5cdbd3" : "rgba(255,255,255,.15)";
      return `<rect x="${37 + c * 14}" y="${30 + r * 14}" width="12" height="12" rx="2" fill="${f}"/>`;
    }).join("")).join("")}` },
  "tich-chap": { nen: "#7a5a3b", svg: `
    ${Array.from({ length: 5 }, (_, r) => Array.from({ length: 5 }, (_, c) =>
      `<rect x="${25 + c * 16}" y="${40 + r * 16}" width="14" height="14" fill="${r < 3 && c < 3 ? "#ffd666" : "rgba(255,255,255,.25)"}"/>`).join("")).join("")}
    <path d="M110 80 L130 80" stroke="#fff" stroke-width="3"/><path d="M126 74 L134 80 L126 86" fill="none" stroke="#fff" stroke-width="3"/>
    ${Array.from({ length: 3 }, (_, r) => Array.from({ length: 3 }, (_, c) =>
      `<rect x="${140 + c * 16}" y="${56 + r * 16}" width="14" height="14" fill="${r + c === 0 ? "#ff7a45" : "rgba(255,255,255,.4)"}"/>`).join("")).join("")}` },
  "gian-no": { nen: "#3b6b8a", svg: `
    ${Array.from({ length: 9 }, (_, r) => Array.from({ length: 9 }, (_, c) => {
      const lay = r % 3 === 1 && c % 3 === 1;
      return `<rect x="${55 + c * 11}" y="${32 + r * 11}" width="9" height="9" fill="${r === 4 && c === 4 ? "#ff7a45" : lay ? "#ffd666" : "rgba(255,255,255,.2)"}"/>`;
    }).join("")).join("")}
    <circle cx="104.5" cy="80.5" r="48" fill="none" stroke="#fff" stroke-dasharray="4 4"/>` },
  fcn: { nen: "#4a5a7a", svg: `
    <polygon points="20,35 60,50 60,110 20,125" fill="#91caff"/><polygon points="64,52 92,62 92,98 64,108" fill="#69b1ff"/>
    <polygon points="96,64 112,70 112,90 96,96" fill="#4096ff"/>
    <polygon points="116,62 144,52 144,108 116,98" fill="#ffd666"/><polygon points="148,50 186,35 186,125 148,110" fill="#ffc53d"/>
    <text x="22" y="145" fill="#fff" font-size="11">encoder</text><text x="138" y="145" fill="#fff" font-size="11">decoder</text>` },
  deeplab: { nen: "#2b3f63", svg: `
    <rect x="25" y="30" width="70" height="100" rx="6" fill="#89a7d6"/>
    <circle cx="60" cy="58" r="13" fill="#ffd8bf"/><rect x="44" y="73" width="32" height="45" rx="10" fill="#ffd8bf"/>
    <path d="M100 80 L118 80" stroke="#fff" stroke-width="3"/><path d="M114 74 L122 80 L114 86" fill="none" stroke="#fff" stroke-width="3"/>
    <rect x="125" y="30" width="70" height="100" rx="6" fill="#1d2433"/>
    <circle cx="160" cy="58" r="13" fill="#c0a080"/><rect x="144" y="73" width="32" height="45" rx="10" fill="#c0a080"/>
    <text x="139" y="145" fill="#fff" font-size="11">người 34%</text>` },
  iou: { nen: "#6b3b5b", svg: `
    <rect x="40" y="40" width="80" height="70" fill="rgba(255,133,102,.7)"/><rect x="85" y="60" width="80" height="70" fill="rgba(89,154,255,.7)"/>
    <rect x="85" y="60" width="35" height="50" fill="#ffd666"/>
    <text x="90" y="90" fill="#000" font-size="13" font-weight="700">∩</text>
    <text x="50" y="148" fill="#fff" font-size="12">IoU = giao / hợp</text>` }
};

// Các tính năng giới thiệu ở trang chủ và trang hướng dẫn
const TINH_NANG = [
  { ic: "▶", ten: "Mô phỏng từng bước", mo: "Mỗi thuật toán chạy theo từng bước, có nút lùi/tiến, tự chạy và chỉnh tốc độ." },
  { ic: "⌨", ten: "Mã giả tô sáng", mo: "Dòng mã giả tương ứng với bước hiện tại được tô sáng, kèm nhật ký giải thích." },
  { ic: "🖼", ten: "Dùng ảnh của bạn", mo: "Chọn ảnh mẫu hoặc tải ảnh từ máy; ảnh được xử lý ngay trên trình duyệt." },
  { ic: "🧠", ten: "Mô hình học sâu thật", mo: "DeepLab huấn luyện sẵn chạy bằng TensorFlow.js, gán tên lớp cho từng điểm ảnh." },
  { ic: "⚖", ten: "So sánh phương pháp", mo: "Chạy Otsu, K-means và DeepLab trên cùng một ảnh để so sánh kết quả và thời gian." },
  { ic: "📘", ten: "Lý thuyết đi kèm", mo: "Mỗi thuật toán có tab Lý thuyết: ý tưởng, công thức, ưu nhược điểm." }
];
