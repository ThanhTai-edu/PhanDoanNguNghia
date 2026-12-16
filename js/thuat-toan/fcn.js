// ===== FCN: thu nhỏ bằng pooling rồi phóng to (upsampling) để dự đoán từng điểm ảnh =====
dangKy({
  id: "fcn",
  name: "FCN: Pooling & Upsampling",
  group: "hocsau",
  short: "Mã hóa làm ảnh nhỏ lại, giải mã phóng to trở lại kích thước gốc để gán nhãn cho từng điểm ảnh.",
  tuKhoa: "fcn fully convolutional pooling max pool upsampling bilinear giai chap deconvolution encoder decoder",
  inputs: [
    { key: "hinh", label: "Bản đồ xác suất lớp \"đối tượng\" (8×8)", type: "select", options: ["Hình tròn", "Chữ L", "Đường chéo"] },
    { key: "gop", label: "Kiểu gộp (pooling)", type: "select", options: ["Cực đại (max)", "Trung bình (average)"] },
    { key: "up", label: "Cách phóng to", type: "select", options: ["Song tuyến (bilinear)", "Lân cận gần nhất"] },
    { key: "nguong", label: "Ngưỡng gán nhãn", type: "number", value: 0.7, min: 0.1, max: 0.9, step: 0.1 }
  ],
  deBai: v => `Cho bản đồ xác suất 8×8 (đã có từ các lớp tích chập). Bộ mã hóa dùng <b>pooling 2×2 kiểu ${v.gop}</b> để còn 4×4,
    bộ giải mã phóng to về 8×8 bằng <b>${v.up}</b>, rồi gán nhãn đối tượng khi xác suất ≥ ${v.nguong}. So sánh với nhãn thật để thấy biên bị thô.`,
  pseudo: [
    "// Bộ mã hóa: max pooling 2×2, stride 2",
    "P[i][j] = max (hoặc trung bình) X[2i..2i+1, 2j..2j+1]",
    "// Bộ giải mã: phóng to ×2",
    "U[y][x] = nội suy từ P tại (y/2, x/2)",
    "// Gán nhãn từng điểm ảnh",
    "nhãn[y][x] = 1 if U[y][x] ≥ ngưỡng else 0",
    "Độ chính xác = số điểm đúng / tổng số điểm"
  ],
  complexity: "Pooling O(H·W); upsampling O(H·W); FCN thật: phóng to ×32 (FCN-32s), ×16, ×8 với skip connection",

  run(v) {
    const n = 8;
    const that = Array.from({ length: n }, (_, y) => Array.from({ length: n }, (_, x) => {
      if (v.hinh === "Hình tròn") return Math.hypot(y - 3.5, x - 3.5) < 2.8 ? 1 : 0;
      if (v.hinh === "Chữ L") return (x >= 1 && x <= 2 && y >= 1 && y <= 6) || (y >= 5 && y <= 6 && x >= 1 && x <= 6) ? 1 : 0;
      return Math.abs(x - y) <= 1 ? 1 : 0;
    }));
    const rnd = taoRandom(11);
    const X = that.map(r => r.map(t => +(t ? 0.7 + rnd() * 0.3 : rnd() * 0.3).toFixed(2)));
    const P = Array.from({ length: 4 }, () => new Array(4).fill(null));
    const steps = [{ line: 0, X, P: P.map(r => r.slice()), log: "Bản đồ xác suất đầu vào 8×8 (ô đậm: xác suất cao)." }];
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
      const w = [X[2 * i][2 * j], X[2 * i][2 * j + 1], X[2 * i + 1][2 * j], X[2 * i + 1][2 * j + 1]];
      const laMax = v.gop.startsWith("Cực");
      P[i][j] = laMax ? Math.max(...w) : +(w.reduce((a, b) => a + b, 0) / 4).toFixed(2);
      steps.push({ line: 1, X, P: P.map(r => r.slice()), i, j, log: `P[${i}][${j}] = ${laMax ? "max" : "trung bình"}(${w.join(", ")}) = ${P[i][j]}` });
    }
    const U = Array.from({ length: n }, () => new Array(n).fill(null));
    const bil = v.up.startsWith("Song");
    const layP = (y, x) => P[Math.max(0, Math.min(3, y))][Math.max(0, Math.min(3, x))];
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        if (!bil) U[y][x] = P[y >> 1][x >> 1];
        else {
          const sy = (y + 0.5) / 2 - 0.5, sx = (x + 0.5) / 2 - 0.5;
          const y0 = Math.floor(sy), x0 = Math.floor(sx), dy = sy - y0, dx = sx - x0;
          U[y][x] = +((1 - dy) * ((1 - dx) * layP(y0, x0) + dx * layP(y0, x0 + 1)) +
            dy * ((1 - dx) * layP(y0 + 1, x0) + dx * layP(y0 + 1, x0 + 1))).toFixed(2);
        }
      }
      steps.push({ line: 3, X, P, U: U.map(r => r.slice()), hang: y, log: `Phóng to hàng ${y}: ${U[y].join(", ")}` });
    }
    const L = U.map(r => r.map(u => u >= +v.nguong ? 1 : 0));
    let dung = 0;
    L.forEach((r, y) => r.forEach((l, x) => { if (l === that[y][x]) dung++; }));
    steps.push({ line: 6, X, P, U, L, that, xong: true,
      log: `Gán nhãn với ngưỡng ${v.nguong}: đúng ${dung}/64 điểm, độ chính xác điểm ảnh = ${(dung / 64 * 100).toFixed(1)} %. Sai số tập trung ở biên – lý do FCN cần skip connection và DeepLab/U-Net cải tiến bộ giải mã.` });
    return { steps, data: {} };
  },

  draw(stage, s) {
    const nen = v => v === null || v === undefined ? "" : `rgba(62,230,193,${.06 + .75 * v})`;
    const to = (el, M) => el.querySelectorAll("td").forEach(td => {
      const v = M[td.dataset.r][td.dataset.c];
      if (!td.className) { td.style.background = nen(v); if (v > .55) td.style.color = "#04130f"; }
    });
    const x = bangLuoi(s.X, (r, c) => s.i !== undefined && s.U === undefined && r >> 1 === s.i && c >> 1 === s.j ? "hl" : "",
      v => v, "Đầu vào X (8×8)");
    to(x, s.X); stage.appendChild(x);
    const p = bangLuoi(s.P, (r, c) => r === s.i && c === s.j && !s.U ? "on" : "", v => v === null ? "" : v, "Sau pooling P (4×4)");
    to(p, s.P); stage.appendChild(p);
    if (s.U) {
      const u = bangLuoi(s.U, (r) => r === s.hang && !s.xong ? "hl" : "", v => v === null ? "" : v, "Sau phóng to U (8×8)");
      to(u, s.U); stage.appendChild(u);
    }
    if (s.L) {
      const lb = bangLuoi(s.L, (r, c) => "", v => v, "Nhãn dự đoán so với nhãn thật");
      lb.querySelectorAll("td").forEach(td => {
        const l = s.L[td.dataset.r][td.dataset.c], t = s.that[td.dataset.r][td.dataset.c];
        td.style.background = l === t ? (l ? "#3ee6c1" : "#1a2633") : (l ? "#ff5f56" : "#ffb547"); if (l || l !== t) td.style.color = "#04130f";
        td.title = l === t ? "đúng" : l ? "dương tính giả" : "âm tính giả";
      });
      stage.appendChild(lb);
      stage.appendChild(chuGiai([[[62, 230, 193], "đúng – đối tượng"], [[26, 38, 51], "đúng – nền"], [[255, 95, 86], "dự đoán thừa (FP)"], [[255, 181, 71], "bỏ sót (FN)"]]));
    }
  },

  theory: `
    <h3>Ý tưởng FCN (Long và cộng sự, 2015)</h3>
    <p>Fully Convolutional Network là mô hình đầu tiên huấn luyện <b>đầu-cuối</b> cho phân đoạn ngữ nghĩa. Mạng phân loại (VGG16)
    được biến thành mạng "toàn tích chập" bằng cách thay các lớp kết nối đầy đủ bằng tích chập 1×1, nên đầu ra là một
    <b>bản đồ điểm số</b> cho mỗi lớp thay vì một vector.</p>
    <h3>Mã hóa – giải mã</h3>
    <ul>
      <li><b>Mã hóa (encoder):</b> tích chập + pooling làm bản đồ nhỏ dần (÷32) nhưng giàu ngữ nghĩa.</li>
      <li><b>Giải mã (decoder):</b> phóng to (upsampling) – nội suy song tuyến hoặc <b>tích chập chuyển vị</b> có trọng số học được – về kích thước ảnh gốc.</li>
      <li><b>Skip connection:</b> FCN-16s, FCN-8s cộng thêm bản đồ từ lớp pool4, pool3 (độ phân giải cao hơn) để biên sắc nét hơn.</li>
    </ul>
    <div class="formula">Ŷ = softmax( Upsample×8( score_pool3 + Upsample×2( score_pool4 + Upsample×2(score_conv7) ) ) )
Hàm mất mát: cross-entropy trên từng điểm ảnh
L = −(1/N) Σ_i Σ_c y_ic · log ŷ_ic</div>
    <h3>Các cải tiến sau FCN</h3>
    <p><b>U-Net</b> nối đặc trưng mã hóa sang giải mã ở mọi tầng (dùng nhiều trong ảnh y tế). <b>SegNet</b> lưu chỉ số max pooling
    để "bỏ gộp". <b>DeepLab</b> dùng tích chập giãn nở và ASPP để giảm việc mất độ phân giải ngay từ đầu.</p>
    <div class="pc">
      <div><h4>Ưu điểm</h4><ul><li>Nhận ảnh kích thước bất kỳ</li><li>Huấn luyện đầu-cuối, dự đoán mọi điểm ảnh một lần</li><li>Tận dụng mạng huấn luyện sẵn</li></ul></div>
      <div><h4>Hạn chế</h4><ul><li>Biên thô do phóng to nhiều lần</li><li>Bỏ qua ngữ cảnh toàn cục, quan hệ giữa các nhãn</li></ul></div>
    </div>`
});
