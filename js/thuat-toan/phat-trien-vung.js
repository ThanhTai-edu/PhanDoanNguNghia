// ===== Phát triển vùng (Region growing) =====
dangKy({
  id: "phat-trien-vung",
  name: "Phát triển vùng",
  group: "truyenthong",
  short: "Bắt đầu từ một điểm gốc, lan dần sang các điểm lân cận có màu gần giống vùng hiện tại.",
  tuKhoa: "phat trien vung region growing diem goc seed bfs loang",
  dungAnh: true,
  maxW: 80,          // ảnh nhỏ để thấy rõ từng lớp lan
  chonDiem: true,    // bấm vào ảnh gốc để chọn điểm gốc
  inputs: [
    { key: "x", label: "Điểm gốc: X (% chiều rộng)", type: "number", value: 50, min: 0, max: 100,
      hint: "Mẹo: bấm trực tiếp lên ảnh gốc ở khung bên phải để chọn điểm gốc." },
    { key: "y", label: "Điểm gốc: Y (% chiều cao)", type: "number", value: 80, min: 0, max: 100 },
    { key: "T", label: "Ngưỡng sai khác màu T", type: "number", value: 40, min: 1, max: 200,
      hint: "T nhỏ: vùng chặt, dễ dừng sớm. T lớn: vùng dễ tràn sang đối tượng khác." },
    { key: "lanCan", label: "Lân cận", type: "select", options: ["4 điểm", "8 điểm"] }
  ],
  deBai: v => `Từ điểm gốc (${v.x}%, ${v.y}%), thêm dần các điểm lân cận ${v.lanCan} vào vùng nếu
    khoảng cách màu tới <b>màu trung bình của vùng</b> không vượt quá <b>T = ${v.T}</b>. Mỗi bước là một "lớp sóng" lan ra.`,
  pseudo: [
    "R = {gốc};  hàng đợi Q = [gốc]",
    "while Q không rỗng:",
    "  lấy các điểm p của lớp hiện tại khỏi Q",
    "  với mỗi lân cận q của p chưa xét:",
    "    if ‖I(q) − μR‖ ≤ T:",
    "      R = R ∪ {q};  đưa q vào Q",
    "  cập nhật μR = màu trung bình của R",
    "Trả về vùng R"
  ],
  complexity: "O(N) – mỗi điểm ảnh được xét tối đa một lần",

  kiemTra(v) {
    if (v.x < 0 || v.x > 100 || v.y < 0 || v.y > 100) return "Tọa độ điểm gốc phải trong khoảng 0–100 %.";
    if (v.T <= 0) return "Ngưỡng T phải lớn hơn 0.";
  },

  run(v, img) {
    const { w, h, data } = img, N = w * h, T = +v.T;
    const sx = Math.min(w - 1, Math.round(v.x / 100 * (w - 1))), sy = Math.min(h - 1, Math.round(v.y / 100 * (h - 1)));
    const lop = new Int16Array(N).fill(-1);   // lớp sóng mà điểm được thêm (−1: chưa thuộc vùng)
    const daXet = new Uint8Array(N);
    const goc = sy * w + sx;
    lop[goc] = 0; daXet[goc] = 1;
    let sum = [data[goc * 4], data[goc * 4 + 1], data[goc * 4 + 2]], n = 1;
    const mu = () => sum.map(x => x / n);
    const ke = v.lanCan.startsWith("8")
      ? [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]
      : [[1, 0], [-1, 0], [0, 1], [0, -1]];
    const steps = [{ line: 0, lop: lop.slice(), song: 0, sx, sy, mu: mu(),
      log: `Điểm gốc (${sx}, ${sy}) trên ảnh ${w}×${h}, màu (${mu().map(Math.round).join(", ")}).` }];
    let front = [goc], song = 0;
    while (front.length) {
      song++;
      const m = mu(), next = [];
      let tuChoi = 0;
      for (const p of front) {
        const x = p % w, y = (p / w) | 0;
        for (const [dx, dy] of ke) {
          const nx = x + dx, ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
          const q = ny * w + nx;
          if (daXet[q]) continue;
          const dist = Math.hypot(data[q * 4] - m[0], data[q * 4 + 1] - m[1], data[q * 4 + 2] - m[2]);
          if (dist <= T) {
            daXet[q] = 1; lop[q] = song; next.push(q);
            sum[0] += data[q * 4]; sum[1] += data[q * 4 + 1]; sum[2] += data[q * 4 + 2]; n++;
          } else tuChoi++;
        }
      }
      if (!next.length) break;
      front = next;
      steps.push({ line: 6, lop: lop.slice(), song, sx, sy, mu: mu(),
        log: `Lớp ${song}: thêm ${next.length} điểm, loại ${tuChoi} điểm khác màu. Vùng có ${n} điểm (${(n / N * 100).toFixed(1)} %).` });
    }
    steps.push({ line: 7, lop: lop.slice(), song, sx, sy, mu: mu(), xong: true,
      log: `Dừng sau ${song} lớp: vùng gồm ${n} điểm ảnh, chiếm ${(n / N * 100).toFixed(1)} % ảnh.` });
    return { steps, data: { img } };
  },

  draw(stage, s, d) {
    const { img } = d, { w, h, data } = img, scale = Math.min(3, 260 / w);
    const goc = canvasTuRGBA(data, w, h, scale);
    goc.classList.add("pick");
    goc.style.cursor = "crosshair";
    stage.appendChild(khung(goc, "Ảnh gốc (bấm để chọn điểm gốc)"));
    const out = new Uint8ClampedArray(w * h * 4);
    const maxL = Math.max(1, s.song);
    for (let p = 0; p < w * h; p++) {
      const i = p * 4, L = s.lop[p];
      if (L >= 0) {
        const t = L / maxL;  // lớp mới: vàng, lớp cũ: xanh
        const moi = L === s.song && !s.xong;
        out[i] = moi ? 255 : 40 + 60 * t; out[i + 1] = moi ? 200 : 110 + 80 * t; out[i + 2] = moi ? 40 : 220 - 60 * t;
      } else {
        out[i] = data[i] * .45; out[i + 1] = data[i + 1] * .45; out[i + 2] = data[i + 2] * .45;
      }
      out[i + 3] = 255;
    }
    const p0 = (s.sy * w + s.sx) * 4;
    out.set([255, 0, 0, 255], p0);
    stage.appendChild(khung(canvasTuRGBA(out, w, h, scale), s.xong ? "Vùng kết quả" : `Vùng sau lớp ${s.song} (vàng: vừa thêm)`));
    stage.appendChild(chuGiai([[[255, 0, 0], "điểm gốc"], [[255, 200, 40], "lớp vừa thêm"], [[70, 150, 200], "đã thuộc vùng"],
      [s.mu.map(Math.round), "màu trung bình vùng μR"]]));
  },

  theory: `
    <h3>Ý tưởng</h3>
    <p>Phát triển vùng là phương pháp phân đoạn <b>dựa trên vùng</b>: chọn một hoặc nhiều <b>điểm gốc</b>, sau đó lần lượt
    gộp các điểm lân cận thỏa <b>tiêu chí đồng nhất</b> (ở đây: khoảng cách màu tới trung bình vùng ≤ T). Quá trình giống
    thuật toán loang BFS trên đồ thị lưới điểm ảnh.</p>
    <h3>Tiêu chí đồng nhất</h3>
    <div class="formula">q được thêm vào R  ⇔  ‖I(q) − μR‖₂ ≤ T,   μR = (1/|R|) Σ_{p∈R} I(p)</div>
    <h3>Vai trò trong phân đoạn ngữ nghĩa</h3>
    <p>Phương pháp tận dụng <b>tính liên thông không gian</b> mà phân ngưỡng và K-means bỏ qua. Tuy vậy vùng tìm được vẫn
    không có tên lớp; muốn gán ngữ nghĩa cần một bộ phân loại hoặc người dùng chỉ định. Ý tưởng "lan theo điểm tương đồng"
    còn xuất hiện trong các bước hậu xử lý như CRF của DeepLab v1/v2.</p>
    <div class="pc">
      <div><h4>Ưu điểm</h4><ul><li>Vùng liên thông, biên rõ khi đối tượng đồng nhất</li><li>Đơn giản, chạy nhanh O(N)</li></ul></div>
      <div><h4>Nhược điểm</h4><ul><li>Phụ thuộc điểm gốc và ngưỡng T</li><li>Dễ "tràn" qua biên mờ, nhạy nhiễu</li><li>Không có ngữ nghĩa</li></ul></div>
    </div>`
});
