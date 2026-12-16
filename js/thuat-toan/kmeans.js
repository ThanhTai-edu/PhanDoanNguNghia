// ===== Phân cụm K-means theo màu =====
dangKy({
  id: "kmeans",
  name: "Phân cụm K-means",
  group: "truyenthong",
  short: "Gom các điểm ảnh có màu gần nhau thành K cụm, lặp lại bước gán cụm và cập nhật tâm.",
  tuKhoa: "kmeans k-means phan cum clustering mau",
  dungAnh: true,
  inputs: [
    { key: "k", label: "Số cụm K", type: "number", value: 4, min: 2, max: 8, hint: "Từ 2 đến 8 cụm." },
    { key: "lapMax", label: "Số vòng lặp tối đa", type: "number", value: 10, min: 1, max: 30 },
    { key: "seed", label: "Hạt giống ngẫu nhiên", type: "number", value: 1, min: 1, max: 999,
      hint: "Đổi hạt giống để thấy K-means phụ thuộc vào cách chọn tâm ban đầu." }
  ],
  deBai: v => `Mỗi điểm ảnh là một vector màu (R, G, B). Chia các điểm ảnh thành <b>K = ${v.k}</b> cụm sao cho tổng bình phương
    khoảng cách từ mỗi điểm tới <b>tâm cụm</b> của nó nhỏ nhất. Dừng khi tâm không đổi hoặc sau ${v.lapMax} vòng.`,
  pseudo: [
    "Chọn ngẫu nhiên K điểm ảnh làm tâm c1..cK",
    "repeat:",
    "  // Bước gán (E-step)",
    "  với mỗi điểm x: nhãn(x) = argmin_j ‖x − cj‖²",
    "  // Bước cập nhật (M-step)",
    "  cj = trung bình các điểm có nhãn j",
    "until tâm thay đổi < ε hoặc đủ số vòng",
    "Tô màu mỗi điểm theo cụm của nó"
  ],
  complexity: "O(N · K · T) với N điểm ảnh, K cụm, T vòng lặp",

  kiemTra(v) {
    if (v.k < 2 || v.k > 8) return "K phải từ 2 đến 8.";
    if (v.lapMax < 1 || v.lapMax > 30) return "Số vòng lặp từ 1 đến 30.";
  },

  run(v, img) {
    const N = img.w * img.h, K = +v.k, X = new Float32Array(N * 3);
    for (let p = 0; p < N; p++) { X[p * 3] = img.data[p * 4]; X[p * 3 + 1] = img.data[p * 4 + 1]; X[p * 3 + 2] = img.data[p * 4 + 2]; }
    const rnd = taoRandom(+v.seed * 7919);
    let C = [];
    const daChon = new Set();
    while (C.length < K) {
      const p = Math.floor(rnd() * N);
      const key = `${X[p * 3]},${X[p * 3 + 1]},${X[p * 3 + 2]}`;
      if (daChon.has(key) && daChon.size < N) continue;
      daChon.add(key); C.push([X[p * 3], X[p * 3 + 1], X[p * 3 + 2]]);
    }
    const fmt = c => `(${c.map(x => Math.round(x)).join(", ")})`;
    const steps = [{ line: 0, C: C.map(c => c.slice()), nhan: null, log: `Chọn ${K} tâm ban đầu: ${C.map(fmt).join(" ")}` }];
    const nhan = new Uint8Array(N);
    for (let it = 1; it <= +v.lapMax; it++) {
      let sse = 0;
      for (let p = 0; p < N; p++) {
        let best = 0, bd = Infinity;
        for (let j = 0; j < K; j++) {
          const d = (X[p * 3] - C[j][0]) ** 2 + (X[p * 3 + 1] - C[j][1]) ** 2 + (X[p * 3 + 2] - C[j][2]) ** 2;
          if (d < bd) { bd = d; best = j; }
        }
        nhan[p] = best; sse += bd;
      }
      steps.push({ line: 3, it, C: C.map(c => c.slice()), nhan: nhan.slice(),
        log: `Vòng ${it} – gán: mỗi điểm vào tâm gần nhất. Tổng bình phương sai số SSE = ${(sse / 1e6).toFixed(2)}·10⁶` });
      const sum = Array.from({ length: K }, () => [0, 0, 0, 0]);
      for (let p = 0; p < N; p++) { const s = sum[nhan[p]]; s[0] += X[p * 3]; s[1] += X[p * 3 + 1]; s[2] += X[p * 3 + 2]; s[3]++; }
      let dich = 0;
      const C2 = C.map((c, j) => sum[j][3] ? [sum[j][0] / sum[j][3], sum[j][1] / sum[j][3], sum[j][2] / sum[j][3]] : c);
      C2.forEach((c, j) => { dich = Math.max(dich, Math.hypot(c[0] - C[j][0], c[1] - C[j][1], c[2] - C[j][2])); });
      C = C2;
      const dung = dich < 0.5;
      steps.push({ line: dung ? 6 : 5, it, C: C.map(c => c.slice()), nhan: nhan.slice(),
        log: `Vòng ${it} – cập nhật tâm: ${C.map(fmt).join(" ")}. Tâm dịch tối đa ${dich.toFixed(2)}` + (dung ? " < ε → hội tụ." : "") });
      if (dung) break;
    }
    const last = steps[steps.length - 1];
    steps.push({ line: 7, C: last.C, nhan: last.nhan, xong: true,
      log: `Hoàn tất: ${thongKeNhan(last.nhan, K).map(x => `cụm ${x.i + 1}: ${x.pt.toFixed(1)} %`).join(", ")}` });
    return { steps, data: { img, X } };
  },

  draw(stage, s, d) {
    const { img, X } = d;
    stage.appendChild(khung(canvasTuRGBA(img.data, img.w, img.h), "Ảnh gốc"));
    // Biểu đồ phân tán (R, G) của một số điểm ảnh, kèm vị trí tâm cụm
    const W = 220, cv = document.createElement("canvas");
    cv.width = W; cv.height = W;
    const c = cv.getContext("2d");
    c.fillStyle = "#0b1016"; c.fillRect(0, 0, W, W);
    const N = img.w * img.h, buoc = Math.max(1, Math.floor(N / 1500));
    for (let p = 0; p < N; p += buoc) {
      const mau = s.nhan ? MAU_CUM[s.nhan[p]] : [X[p * 3], X[p * 3 + 1], X[p * 3 + 2]];
      c.fillStyle = rgbCss(mau);
      c.fillRect(X[p * 3] / 255 * (W - 8) + 4, (1 - X[p * 3 + 1] / 255) * (W - 8) + 4, 2.5, 2.5);
    }
    s.C.forEach((ct, j) => {
      const x = ct[0] / 255 * (W - 8) + 4, y = (1 - ct[1] / 255) * (W - 8) + 4;
      c.fillStyle = rgbCss(MAU_CUM[j]); c.strokeStyle = "#fff"; c.lineWidth = 2;
      c.beginPath(); c.arc(x, y, 7, 0, 7); c.fill(); c.stroke();
      c.fillStyle = "#000"; c.font = "bold 10px sans-serif"; c.fillText(j + 1, x - 3, y + 3.5);
    });
    c.fillStyle = "#8396aa"; c.font = "10px sans-serif"; c.fillText("R →", W - 26, W - 3); c.fillText("↑ G", 3, 11);
    stage.appendChild(khung(cv, "Không gian màu (R, G) và tâm cụm"));
    if (s.nhan) {
      const meanCol = s.C.map(ct => ct.map(Math.round));
      stage.appendChild(khung(canvasTuNhan(s.nhan, img.w, img.h, MAU_CUM), "Nhãn cụm"));
      stage.appendChild(khung(canvasTuNhan(s.nhan, img.w, img.h, meanCol), "Tô bằng màu tâm cụm"));
      const tk = thongKeNhan(s.nhan, s.C.length);
      stage.appendChild(chuGiai(tk.map(x => [MAU_CUM[x.i], `cụm ${x.i + 1}: ${x.pt.toFixed(1)} %`])));
    } else {
      stage.appendChild(chuGiai(s.C.map((ct, j) => [ct.map(Math.round), `tâm ${j + 1}`])));
    }
  },

  theory: `
    <h3>Ý tưởng</h3>
    <p>K-means coi mỗi điểm ảnh là một điểm trong không gian đặc trưng (ở đây là màu R, G, B; có thể thêm tọa độ x, y hoặc dùng không gian Lab).
    Thuật toán tìm K tâm cụm sao cho mỗi điểm thuộc cụm có tâm gần nó nhất và tổng bình phương khoảng cách nhỏ nhất.</p>
    <h3>Hàm mục tiêu</h3>
    <div class="formula">J = Σ_{j=1..K} Σ_{x ∈ Cj} ‖x − μj‖²</div>
    <p>Mỗi vòng lặp gồm hai bước: <b>gán</b> (mỗi điểm về tâm gần nhất) và <b>cập nhật</b> (tâm = trung bình các điểm của cụm).
    J không bao giờ tăng nên thuật toán luôn hội tụ, nhưng có thể dừng ở cực tiểu địa phương; kết quả phụ thuộc vào tâm ban đầu
    (thử đổi "hạt giống" để thấy).</p>
    <h3>Vai trò trong phân đoạn ngữ nghĩa</h3>
    <p>K-means là phân đoạn <b>không giám sát</b>: nó tạo ra các vùng đồng nhất về màu nhưng <b>không biết nhãn ngữ nghĩa</b>
    (cụm 1 không có nghĩa là "trời" hay "người"). Đây là điểm khác biệt chính so với FCN, DeepLab – các mô hình học có giám sát
    gán đúng tên lớp cho từng điểm ảnh.</p>
    <div class="pc">
      <div><h4>Ưu điểm</h4><ul><li>Đơn giản, dễ cài đặt</li><li>Không cần dữ liệu gán nhãn</li><li>Chọn được số vùng K</li></ul></div>
      <div><h4>Nhược điểm</h4><ul><li>Phải chọn K trước</li><li>Nhạy với tâm khởi tạo và nhiễu</li><li>Không có ngữ nghĩa, bỏ qua quan hệ không gian</li></ul></div>
    </div>`
});
