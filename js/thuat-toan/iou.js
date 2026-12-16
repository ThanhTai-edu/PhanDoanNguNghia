// ===== Độ đo đánh giá: Pixel Accuracy, IoU, mIoU =====
const LOP_IOU = [
  { ten: "nền", mau: [34, 46, 60] },
  { ten: "người", mau: [255, 133, 102] },
  { ten: "ô tô", mau: [89, 154, 255] }
];

dangKy({
  id: "iou",
  name: "Độ đo IoU và mIoU",
  group: "danhgia",
  short: "Tính Pixel Accuracy, IoU từng lớp và mIoU giữa nhãn thật và nhãn dự đoán của mô hình.",
  tuKhoa: "iou miou pixel accuracy danh gia do do jaccard confusion ma tran nham lan",
  inputs: [
    { key: "nhieu", label: "Mức sai của dự đoán (%)", type: "number", value: 15, min: 0, max: 60,
      hint: "Tỉ lệ ô ở gần biên bị dự đoán sai (giả lập mô hình chưa hoàn hảo)." },
    { key: "seed", label: "Hạt giống ngẫu nhiên", type: "number", value: 5, min: 1, max: 999 }
  ],
  deBai: v => `Lưới 10×10 có 3 lớp: <b>nền</b>, <b>người</b>, <b>ô tô</b>. Bên trái là nhãn thật (ground truth), bên phải là dự đoán
    có khoảng ${v.nhieu}% ô biên bị sai. Tính <b>IoU</b> cho từng lớp, <b>mIoU</b> và <b>Pixel Accuracy</b>.`,
  pseudo: [
    "for mỗi lớp c:",
    "  TP = #{thật = c và dự đoán = c}   // giao",
    "  FP = #{thật ≠ c và dự đoán = c}",
    "  FN = #{thật = c và dự đoán ≠ c}",
    "  IoU_c = TP / (TP + FP + FN)      // giao / hợp",
    "mIoU = trung bình IoU_c các lớp",
    "PixelAcc = Σ TP_c / tổng số điểm"
  ],
  complexity: "O(N + C) với N điểm ảnh, C lớp (lập ma trận nhầm lẫn một lần)",

  kiemTra(v) { if (v.nhieu < 0 || v.nhieu > 60) return "Mức sai từ 0 đến 60 %."; },

  run(v) {
    const n = 10;
    const that = Array.from({ length: n }, (_, y) => Array.from({ length: n }, (_, x) => {
      if (x >= 1 && x <= 3 && y >= 1 && y <= 7) return 1;            // người
      if (x >= 5 && x <= 8 && y >= 5 && y <= 8) return 2;            // ô tô
      return 0;
    }));
    const rnd = taoRandom(+v.seed * 31);
    const bien = (y, x) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => {
      const yy = y + a, xx = x + b; return yy >= 0 && xx >= 0 && yy < n && xx < n && that[yy][xx] !== that[y][x];
    });
    const du = that.map((r, y) => r.map((t, x) => {
      if (bien(y, x) && rnd() * 100 < v.nhieu * 2.2) {
        const ke = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => that[y + a]?.[x + b]).filter(c => c !== undefined && c !== t);
        return ke.length ? ke[0] : t;
      }
      return t;
    }));
    const steps = [{ line: 0, that, du, log: "Nhãn thật và nhãn dự đoán. Ô viền đỏ ở bảng phải là ô dự đoán sai." }];
    const kq = [];
    LOP_IOU.forEach((L, c) => {
      let TP = 0, FP = 0, FN = 0;
      that.forEach((r, y) => r.forEach((t, x) => {
        const p = du[y][x];
        if (t === c && p === c) TP++; else if (p === c) FP++; else if (t === c) FN++;
      }));
      const iou = TP / (TP + FP + FN || 1);
      kq.push({ TP, FP, FN, iou });
      steps.push({ line: 4, that, du, c, kq: kq.slice(),
        log: `Lớp "${L.ten}": TP = ${TP}, FP = ${FP}, FN = ${FN} → IoU = ${TP}/(${TP}+${FP}+${FN}) = ${(iou * 100).toFixed(1)} %` });
    });
    const miou = kq.reduce((s, k) => s + k.iou, 0) / kq.length;
    steps.push({ line: 5, that, du, kq, miou, log: `mIoU = (${kq.map(k => (k.iou * 100).toFixed(1)).join(" + ")}) / 3 = ${(miou * 100).toFixed(1)} %` });
    const tp = kq.reduce((s, k) => s + k.TP, 0);
    steps.push({ line: 6, that, du, kq, miou, pa: tp / (n * n), xong: true,
      log: `Pixel Accuracy = ${tp}/${n * n} = ${(tp / n / n * 100).toFixed(1)} %. Lưu ý PA thường cao hơn mIoU vì lớp nền chiếm đa số.` });
    return { steps, data: {} };
  },

  draw(stage, s) {
    const ve = (M, cap, laDuDoan) => {
      const b = bangLuoi(M, () => "", () => "", cap);
      b.querySelectorAll("td").forEach(td => {
        const r = +td.dataset.r, c = +td.dataset.c, v = M[r][c];
        td.style.background = rgbCss(LOP_IOU[v].mau);
        td.style.width = td.style.height = "24px"; td.style.color = "#fff"; td.style.fontWeight = "700";
        if (laDuDoan && v !== s.that[r][c]) td.style.outline = "2px solid #ff5f56";
        if (s.c !== undefined && !s.miou) {
          const t = s.that[r][c] === s.c, p = s.du[r][c] === s.c;
          td.textContent = t && p ? "∩" : (t || p) ? "∪" : "";
          if (!t && !p) td.style.opacity = .35;
        }
      });
      return b;
    };
    stage.appendChild(ve(s.that, "Nhãn thật (ground truth)", false));
    stage.appendChild(ve(s.du, "Nhãn dự đoán", true));
    stage.appendChild(chuGiai(LOP_IOU.map(L => [L.mau, L.ten]).concat(s.c !== undefined && !s.miou ? [[[255, 255, 255], "∩ = giao (TP), ∪ = phần còn lại của hợp"]] : [])));
    if (s.kq) {
      const t = document.createElement("table");
      t.className = "stat-table";
      t.innerHTML = `<tr><th>Lớp</th><th>TP</th><th>FP</th><th>FN</th><th>IoU</th></tr>` +
        s.kq.map((k, c) => `<tr><td>${LOP_IOU[c].ten}</td><td>${k.TP}</td><td>${k.FP}</td><td>${k.FN}</td><td><b>${(k.iou * 100).toFixed(1)} %</b></td></tr>`).join("") +
        (s.miou !== undefined ? `<tr><th colspan="4">mIoU</th><th>${(s.miou * 100).toFixed(1)} %</th></tr>` : "") +
        (s.pa !== undefined ? `<tr><th colspan="4">Pixel Accuracy</th><th>${(s.pa * 100).toFixed(1)} %</th></tr>` : "");
      const w = document.createElement("div"); w.style.width = "100%"; w.appendChild(t);
      stage.appendChild(w);
    }
  },

  theory: `
    <h3>Vì sao cần nhiều độ đo?</h3>
    <p>Phân đoạn ngữ nghĩa dự đoán nhãn cho <b>từng điểm ảnh</b>, nên đánh giá cũng thực hiện trên từng điểm ảnh.
    Các bộ dữ liệu như PASCAL VOC, Cityscapes, ADE20K đều dùng <b>mIoU</b> làm độ đo chính.</p>
    <h3>Công thức</h3>
    <div class="formula">Pixel Accuracy = Σ_c TP_c / N
IoU_c = |A_c ∩ B_c| / |A_c ∪ B_c| = TP_c / (TP_c + FP_c + FN_c)
mIoU  = (1/C) · Σ_c IoU_c
Dice_c = 2·TP_c / (2·TP_c + FP_c + FN_c)</div>
    <p>A_c là tập điểm có nhãn thật c, B_c là tập điểm được dự đoán là c.</p>
    <h3>Nhận xét</h3>
    <ul>
      <li><b>Pixel Accuracy</b> dễ hiểu nhưng bị lớp chiếm diện tích lớn (thường là nền) chi phối.</li>
      <li><b>IoU</b> phạt cả dự đoán thừa (FP) lẫn bỏ sót (FN), công bằng hơn với lớp nhỏ.</li>
      <li><b>mIoU</b> lấy trung bình đều các lớp nên lớp hiếm có trọng số như lớp phổ biến.</li>
    </ul>
    <p>Tham khảo kết quả công bố trên PASCAL VOC 2012 (tập test): FCN-8s ≈ 62,2 % mIoU, DeepLabv3 ≈ 85,7 %, DeepLabv3+ ≈ 87,8 %
    (các bản dùng thêm dữ liệu huấn luyện).</p>`
});
