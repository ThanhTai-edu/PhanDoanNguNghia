// ===== Phân ngưỡng Otsu =====
dangKy({
  id: "otsu",
  name: "Phân ngưỡng Otsu",
  group: "truyenthong",
  short: "Tự tìm ngưỡng xám tách ảnh thành nền và đối tượng sao cho hai lớp khác nhau nhiều nhất.",
  tuKhoa: "otsu nguong threshold histogram nhi phan",
  dungAnh: true,
  inputs: [
    { key: "buoc", label: "Bước quét ngưỡng t", type: "select", options: ["8", "4", "16", "1"],
      hint: "Bước 1 quét đủ 256 ngưỡng (nhiều bước); bước 8 xem nhanh hơn." }
  ],
  deBai: v => `Chuyển ảnh sang <b>ảnh xám</b>, lập <b>histogram</b>, sau đó thử từng ngưỡng <b>t</b> (bước ${v.buoc}) và chọn t làm
    <b>phương sai giữa hai lớp</b> σ²<sub>B</sub>(t) lớn nhất. Điểm ảnh ≤ t là lớp 0 (nền), &gt; t là lớp 1 (đối tượng).`,
  pseudo: [
    "Chuyển ảnh RGB sang ảnh xám",
    "Lập histogram h[0..255], p[i] = h[i] / N",
    "for t = 0 .. 255:",
    "  ω0 = Σ p[i] (i ≤ t);  ω1 = 1 − ω0",
    "  μ0, μ1 = trung bình xám của mỗi lớp",
    "  σ²B = ω0·ω1·(μ0 − μ1)²",
    "  if σ²B > tốt nhất: t* = t",
    "Gán nhãn: x ≤ t* → 0, x > t* → 1"
  ],
  complexity: "O(N + L²) với N điểm ảnh, L = 256 mức xám (có thể O(N + L) nhờ tổng tích lũy)",

  run(v, img) {
    const gray = anhXam(img), N = gray.length, buoc = +v.buoc;
    const h = new Array(256).fill(0);
    for (const g of gray) h[g]++;
    const p = h.map(x => x / N);
    const steps = [];
    steps.push({ line: 0, log: `Chuyển ảnh ${img.w}×${img.h} sang ảnh xám (${N} điểm ảnh).`, giai: "xam" });
    steps.push({ line: 1, log: `Lập histogram 256 mức xám.`, giai: "hist" });
    const sigma = new Array(256).fill(null);
    let tot = -1, tStar = 0;
    const tinh = t => {
      let w0 = 0, s0 = 0, s = 0;
      for (let i = 0; i < 256; i++) { s += i * p[i]; if (i <= t) { w0 += p[i]; s0 += i * p[i]; } }
      const w1 = 1 - w0;
      if (w0 < 1e-9 || w1 < 1e-9) return { w0, w1, m0: 0, m1: 0, sb: 0 };
      const m0 = s0 / w0, m1 = (s - s0) / w1;
      return { w0, w1, m0, m1, sb: Math.max(0, w0 * w1 * (m0 - m1) ** 2) };
    };
    const ds = [];
    for (let t = 0; t < 256; t += buoc) ds.push(t);
    if (ds[ds.length - 1] !== 255) ds.push(255);
    for (const t of ds) {
      const r = tinh(t);
      sigma[t] = r.sb;
      const moi = r.sb > tot;
      if (moi) { tot = r.sb; tStar = t; }
      steps.push({
        line: moi ? 6 : 5, giai: "quet", t, tStar, sigma: sigma.slice(),
        log: `t = ${t}: ω0 = ${r.w0.toFixed(3)}, μ0 = ${r.m0.toFixed(1)}, μ1 = ${r.m1.toFixed(1)}, σ²B = ${r.sb.toFixed(1)}` +
          (moi ? `  → tốt nhất mới, t* = ${t}` : "")
      });
    }
    let nen = 0;
    for (const g of gray) if (g <= tStar) nen++;
    steps.push({
      line: 7, giai: "xong", t: tStar, tStar, sigma: sigma.slice(),
      log: `Ngưỡng tối ưu t* = ${tStar}. Nền chiếm ${(nen / N * 100).toFixed(1)} %, đối tượng ${(100 - nen / N * 100).toFixed(1)} %.`
    });
    return { steps, data: { img, gray, h } };
  },

  draw(stage, s, d) {
    const { img, gray, h } = d;
    const gData = new Uint8ClampedArray(img.w * img.h * 4);
    gray.forEach((g, p) => { gData.set([g, g, g, 255], p * 4); });
    stage.appendChild(khung(canvasTuRGBA(img.data, img.w, img.h), "Ảnh gốc"));
    stage.appendChild(khung(canvasTuRGBA(gData, img.w, img.h), "Ảnh xám"));
    if (s.giai === "xam") return;

    // Histogram + đường σ²B
    const W = 300, H = 170, cv = document.createElement("canvas");
    cv.width = W; cv.height = H;
    const c = cv.getContext("2d");
    c.fillStyle = "#fff"; c.fillRect(0, 0, W, H);
    const mx = Math.max(...h);
    for (let i = 0; i < 256; i++) {
      const bh = h[i] / mx * (H - 20);
      c.fillStyle = s.t !== undefined && i <= s.t ? "#d8cbb0" : "#4a4038";
      c.fillRect(i * W / 256, H - 12 - bh, W / 256 + .4, bh);
    }
    if (s.sigma) {
      const mxs = Math.max(...s.sigma.filter(x => x !== null), 1e-9);
      c.strokeStyle = "#8c2f1c"; c.lineWidth = 2; c.beginPath();
      let dau = true;
      s.sigma.forEach((v, i) => {
        if (v === null) return;
        const x = i * W / 256, y = H - 12 - v / mxs * (H - 20);
        dau ? c.moveTo(x, y) : c.lineTo(x, y); dau = false;
      });
      c.stroke();
      const vach = (t, mau) => { c.strokeStyle = mau; c.lineWidth = 2; c.beginPath(); c.moveTo(t * W / 256, 0); c.lineTo(t * W / 256, H - 12); c.stroke(); };
      vach(s.t, "#c08a2b");
      vach(s.tStar, "#3f6e3a");
    }
    c.fillStyle = "#6d6257"; c.font = "10px sans-serif";
    c.fillText("0", 1, H - 1); c.fillText("255", W - 20, H - 1);
    cv.style.width = W + "px";
    const k = khung(cv, "Histogram (cột) · σ²B (đường đỏ) · t (vàng) · t* (lục)");
    stage.appendChild(k);
    if (s.giai === "hist") return;

    // Ảnh nhị phân với ngưỡng hiện tại
    const nhan = new Uint8Array(gray.length);
    gray.forEach((g, p) => { nhan[p] = g > s.t ? 1 : 0; });
    const mau = [[42, 37, 33], [230, 196, 110]];
    stage.appendChild(khung(canvasTuNhan(nhan, img.w, img.h, mau), s.giai === "xong" ? `Kết quả với t* = ${s.t}` : `Thử ngưỡng t = ${s.t}`));
    stage.appendChild(chuGiai([[mau[0], "Lớp 0: nền (x ≤ t)"], [mau[1], "Lớp 1: đối tượng (x > t)"]]));
  },

  theory: `
    <h3>Ý tưởng</h3>
    <p>Phương pháp Otsu (1979) coi ảnh xám gồm hai lớp điểm ảnh: nền và đối tượng. Một ngưỡng t chia histogram thành hai phần.
    Ngưỡng tốt là ngưỡng làm hai lớp <b>tách biệt nhất</b>, tức là <b>phương sai giữa hai lớp</b> lớn nhất
    (tương đương phương sai trong từng lớp nhỏ nhất).</p>
    <h3>Công thức</h3>
    <div class="formula">ω0(t) = Σ_{i≤t} p(i)          ω1(t) = 1 − ω0(t)
μ0(t) = Σ_{i≤t} i·p(i) / ω0     μ1(t) = Σ_{i>t} i·p(i) / ω1
σ²B(t) = ω0(t) · ω1(t) · [μ0(t) − μ1(t)]²
t* = argmax_t σ²B(t)</div>
    <h3>Vai trò trong phân đoạn ngữ nghĩa</h3>
    <p>Otsu là kỹ thuật phân đoạn <b>truyền thống</b> mức thấp: chỉ dựa vào cường độ sáng, không hiểu "đối tượng là gì".
    Nó thường dùng làm bước tiền xử lý hoặc mốc so sánh (baseline) với các mô hình học sâu.</p>
    <div class="pc">
      <div><h4>Ưu điểm</h4><ul><li>Rất nhanh, không cần huấn luyện</li><li>Tự động, không phải chọn ngưỡng tay</li><li>Hiệu quả khi histogram có hai đỉnh rõ</li></ul></div>
      <div><h4>Nhược điểm</h4><ul><li>Chỉ tách được 2 lớp (bản cơ bản)</li><li>Nhạy với nhiễu, ánh sáng không đều</li><li>Không có thông tin ngữ nghĩa</li></ul></div>
    </div>`
});
