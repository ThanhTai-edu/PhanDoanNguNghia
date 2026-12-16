// ===== Phép tích chập 2D (nền tảng của CNN, FCN, DeepLab) =====
const NHAN_TICH_CHAP = {
  "Sobel X – biên dọc": [[-1, 0, 1], [-2, 0, 2], [-1, 0, 1]],
  "Sobel Y – biên ngang": [[-1, -2, -1], [0, 0, 0], [1, 2, 1]],
  "Làm sắc nét": [[0, -1, 0], [-1, 5, -1], [0, -1, 0]],
  "Trung bình (làm mờ, ×9)": [[1, 1, 1], [1, 1, 1], [1, 1, 1]]
};

function maTranMau(loai, n, seed = 3) {
  const rnd = taoRandom(seed);
  return Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c) => {
    if (loai === "Biên dọc") return c < n / 2 ? 1 : 8;
    if (loai === "Hình vuông") return r >= 2 && r < n - 2 && c >= 2 && c < n - 2 ? 9 : 1;
    return Math.floor(rnd() * 10);
  }));
}

dangKy({
  id: "tich-chap",
  name: "Tích chập 2D (Convolution)",
  group: "hocsau",
  short: "Trượt một bộ lọc 3×3 trên ảnh, nhân từng phần tử rồi cộng lại – phép toán cốt lõi của mạng CNN.",
  tuKhoa: "tich chap convolution cnn kernel bo loc sobel stride padding relu",
  inputs: [
    { key: "mau", label: "Ảnh đầu vào (7×7)", type: "select", options: ["Biên dọc", "Hình vuông", "Ngẫu nhiên"] },
    { key: "nhan", label: "Bộ lọc (kernel)", type: "select", options: Object.keys(NHAN_TICH_CHAP) },
    { key: "stride", label: "Bước trượt (stride)", type: "select", options: ["1", "2"] },
    { key: "pad", label: "Đệm (padding)", type: "select", options: ["0", "1"],
      hint: "padding = 1 thêm viền số 0 để đầu ra giữ kích thước." },
    { key: "relu", label: "Áp dụng ReLU sau tích chập", type: "select", options: ["Có", "Không"] }
  ],
  deBai: v => {
    const n = 7 + 2 * v.pad, o = Math.floor((n - 3) / v.stride) + 1;
    return `Tính bản đồ đặc trưng khi tích chập ảnh 7×7 với bộ lọc <b>${v.nhan}</b>, stride = ${v.stride}, padding = ${v.pad}.
      Kích thước đầu ra: ⌊(7 + 2·${v.pad} − 3) / ${v.stride}⌋ + 1 = <b>${o}×${o}</b>.`;
  },
  pseudo: [
    "Thêm padding P quanh ảnh X",
    "for i = 0 .. H_out−1:",
    "  for j = 0 .. W_out−1:",
    "    cửa sổ = X[i·S .. i·S+2, j·S .. j·S+2]",
    "    Y[i][j] = Σ cửa sổ ⊙ K  (+ b)",
    "Y = ReLU(Y) = max(0, Y)"
  ],
  complexity: "O(H_out · W_out · k²) cho một kênh; CNN thật nhân thêm số kênh vào × số kênh ra",

  run(v) {
    const S = +v.stride, P = +v.pad, K = NHAN_TICH_CHAP[v.nhan], chia = v.nhan.startsWith("Trung bình") ? 9 : 1;
    const X0 = maTranMau(v.mau, 7);
    const n = 7 + 2 * P;
    const X = Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c) =>
      r < P || c < P || r >= n - P || c >= n - P ? 0 : X0[r - P][c - P]));
    const o = Math.floor((n - 3) / S) + 1;
    const Y = Array.from({ length: o }, () => new Array(o).fill(null));
    const steps = [{ line: 0, X, Y: Y.map(r => r.slice()), log: `Ảnh sau padding: ${n}×${n}. Đầu ra ${o}×${o}.` }];
    for (let i = 0; i < o; i++) for (let j = 0; j < o; j++) {
      let s = 0; const ct = [];
      for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) {
        const x = X[i * S + a][j * S + b], k = K[a][b];
        s += x * k; if (k !== 0) ct.push(`${x}·${k}`);
      }
      Y[i][j] = +(s / chia).toFixed(2);
      steps.push({ line: 4, X, Y: Y.map(r => r.slice()), i, j, S,
        log: `Y[${i}][${j}] = ${ct.join(" + ").replace(/\+ -/g, "− ")}${chia > 1 ? " , chia 9" : ""} = ${Y[i][j]}` });
    }
    if (v.relu === "Có") {
      const R = Y.map(r => r.map(x => Math.max(0, x)));
      const am = Y.flat().filter(x => x < 0).length;
      steps.push({ line: 5, X, Y: R, relu: true, log: `ReLU: ${am} giá trị âm được đưa về 0.` });
    }
    return { steps, data: { K, S } };
  },

  draw(stage, s, d) {
    const trong = (r, c) => s.i !== undefined && r >= s.i * d.S && r < s.i * d.S + 3 && c >= s.j * d.S && c < s.j * d.S + 3;
    stage.appendChild(bangLuoi(s.X, (r, c) => trong(r, c) ? "hl" : "", v => v, "Ảnh đầu vào X (vùng vàng: cửa sổ đang xét)"));
    stage.appendChild(bangLuoi(d.K, () => "hl2", v => v, "Bộ lọc K (3×3)"));
    const mx = Math.max(1, ...s.Y.flat().filter(v => v !== null).map(Math.abs));
    const out = bangLuoi(s.Y, (r, c) => r === s.i && c === s.j ? "on" : "", v => v === null ? "" : v,
      s.relu ? "Bản đồ đặc trưng sau ReLU" : "Bản đồ đặc trưng Y");
    out.querySelectorAll("td").forEach(td => {
      const v = s.Y[td.dataset.r][td.dataset.c];
      if (v !== null && !td.classList.contains("on"))
        td.style.background = v >= 0 ? `rgba(62,230,193,${.08 + .6 * v / mx})` : `rgba(255,95,162,${.08 + .6 * -v / mx})`;
      if (v !== null && Math.abs(v) / mx > .6) td.style.color = "#04130f";
    });
    stage.appendChild(out);
  },

  theory: `
    <h3>Ý tưởng</h3>
    <p>Tích chập trượt một bộ lọc nhỏ K (ví dụ 3×3) trên ảnh. Tại mỗi vị trí, nhân từng phần tử của cửa sổ ảnh với K rồi cộng lại
    để được một giá trị của <b>bản đồ đặc trưng</b>. Bộ lọc khác nhau phát hiện đặc trưng khác nhau: biên dọc, biên ngang, góc...
    Trong mạng CNN, các giá trị của K <b>được học</b> từ dữ liệu thay vì chọn tay.</p>
    <h3>Công thức</h3>
    <div class="formula">Y[i, j] = Σ_{a,b} X[i·S + a, j·S + b] · K[a, b] + b
H_out = ⌊(H + 2P − k) / S⌋ + 1
ReLU(z) = max(0, z)</div>
    <h3>Vai trò trong phân đoạn ngữ nghĩa</h3>
    <p>Mọi mô hình phân đoạn hiện đại (FCN, U-Net, DeepLab) đều là chồng nhiều lớp tích chập. Các lớp đầu học đặc trưng
    mức thấp (biên, màu), các lớp sâu học đặc trưng ngữ nghĩa (bánh xe, khuôn mặt). FCN thay các lớp kết nối đầy đủ bằng tích chập
    để đầu ra vẫn là một <b>bản đồ</b> chứ không phải một nhãn duy nhất.</p>
    <div class="pc">
      <div><h4>Ưu điểm</h4><ul><li>Chia sẻ trọng số → ít tham số</li><li>Bất biến với tịnh tiến</li><li>Khai thác cấu trúc không gian cục bộ</li></ul></div>
      <div><h4>Hạn chế</h4><ul><li>Trường nhìn của một lớp nhỏ (k×k)</li><li>Cần nhiều lớp / pooling để nhìn được ngữ cảnh rộng</li></ul></div>
    </div>`
});
