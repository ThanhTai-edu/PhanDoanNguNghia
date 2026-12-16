// ===== Thông tin đồ án: sửa các dòng dưới đây cho đúng với bạn =====
const THONG_TIN_DO_AN = {
  deTai: "Nghiên cứu các thuật toán phân đoạn ngữ nghĩa cho ảnh số",
  hocPhan: "Đồ án cơ sở ngành",
  sinhVien: "[Họ và tên sinh viên]",
  mssv: "[MSSV]",
  lop: "[Lớp]",
  gvhd: "[Giảng viên hướng dẫn]",
  khoa: "Khoa Công nghệ Thông tin",
  truong: "Trường Đại học Nha Trang",
  nam: 2026,
  github: "https://github.com/ThanhTai-edu/PhanDoanNguNghia"
};

// Danh sách thuật toán: mỗi tệp trong js/thuat-toan/ gọi dangKy(...) để thêm vào
const ALGORITHMS = [];
function dangKy(algo) { ALGORITHMS.push(algo); }
