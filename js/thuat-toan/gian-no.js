// ===== Tích chập giãn nở (Atrous / Dilated convolution) và ASPP của DeepLab =====
dangKy({
  id: "gian-no",
  name: "Tích chập giãn nở & ASPP",
  group: "hocsau",
  short: "Chèn khoảng trống vào bộ lọc để nhìn rộng hơn mà không thêm tham số – ý tưởng chính của DeepLab.",
  tuKhoa: "atrous dilated gian no aspp deeplab truong nhin receptive field rate",
  inputs: [
    { key: "rates", label: "Các tỉ lệ giãn r", type: "select", options: ["1, 2, 4", "1, 2, 3", "1, 3, 6"] },
    { key: "co", label: "Kích thước lưới hiển thị", type: "select", options: ["19", "15", "23"] }
  ],
  deBai: v => `Một bộ lọc 3×3 với tỉ lệ giãn <b>r</b> lấy mẫu các điểm cách nhau r ô, nên phủ vùng (2r+1)×(2r+1) nhưng vẫn chỉ có 9 trọng số.
    Xem lần lượt r = ${v.rates}, sau đó <b>chồng</b> các lớp để thấy trường nhìn tăng, và <b>ghép song song</b> như khối ASPP.`,
  pseudo: [
    "// Tích chập giãn nở với tỉ lệ r",
    "y[i] = Σ_k x[i + r·k] · w[k],  k ∈ {−1, 0, 1}²",
    "Trường nhìn 1 lớp = (2r + 1) × (2r + 1)",
    "// Chồng L lớp giãn nở nối tiếp",
    "RF = 1 + 2·(r1 + r2 + … + rL)",
    "// ASPP: các nhánh song song rồi ghép kênh",
    "F = concat(conv1×1, atrous(r1), atrous(r2), atrous(r3), pool)"
  ],
  complexity: "Cùng số phép nhân như tích chập 3×3 thường: 9 trọng số mỗi kênh, bất kể r",

  run(v) {
    const R = v.rates.split(",").map(Number), n = +v.co, c = (n - 1) / 2;
    const steps = [];
    const dsDiem = r => { const s = []; for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) s.push([c + a * r, c + b * r]); return s; };
    for (const r of R) {
      steps.push({ line: 2, n, c, mode: "mot", r, diem: dsDiem(r),
        log: `r = ${r}: 9 điểm lấy mẫu cách nhau ${r} ô, phủ vùng ${2 * r + 1}×${2 * r + 1}, số trọng số vẫn là 9.` });
    }
    // Chồng các lớp: trường nhìn là tập các ô ảnh hưởng tới điểm trung tâm
    let tap = new Set([`${c},${c}`]);
    let tong = 0;
    const cacLop = [];
    for (let L = R.length - 1; L >= 0; L--) {
      const r = R[L], moi = new Set();
      for (const key of tap) {
        const [y, x] = key.split(",").map(Number);
        for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) moi.add(`${y + a * r},${x + b * r}`);
      }
      tap = moi; tong += r;
      cacLop.push(r);
      steps.push({ line: 4, n, c, mode: "chong", tap: new Set(tap), lop: cacLop.slice(),
        log: `Chồng ${cacLop.length} lớp (r = ${cacLop.slice().reverse().join(" → ")}): trường nhìn ${1 + 2 * tong}×${1 + 2 * tong}` +
          ` = 1 + 2·(${cacLop.join(" + ")}). Tích chập thường 3×3 chồng ${cacLop.length} lớp chỉ được ${1 + 2 * cacLop.length}×${1 + 2 * cacLop.length}.` });
    }
    steps.push({ line: 6, n, c, mode: "aspp", R, nhom: R.map(dsDiem),
      log: `ASPP: ${R.length} nhánh giãn nở song song (r = ${R.join(", ")}) nhìn cùng một điểm ở nhiều tỉ lệ, rồi ghép lại → nhận diện được cả vật nhỏ và vật lớn.` });
    return { steps, data: {} };
  },

  draw(stage, s) {
    const n = s.n, mt = Array.from({ length: n }, () => new Array(n).fill(""));
    const MAU = ["#ffd666", "#91caff", "#ffadd2", "#b7eb8f"];
    const wrap = bangLuoi(mt, () => "", () => "", "");
    const tds = wrap.querySelectorAll("td");
    tds.forEach(td => { td.style.width = td.style.height = (n > 19 ? 14 : 18) + "px"; });
    const o = (y, x) => (y >= 0 && x >= 0 && y < n && x < n) ? tds[y * n + x] : null;
    if (s.mode === "mot") {
      for (const [y, x] of s.diem) { const td = o(y, x); if (td) { td.style.background = MAU[0]; td.style.color = "#04130f"; td.textContent = "w"; } }
      for (let y = s.c - s.r; y <= s.c + s.r; y++) for (let x = s.c - s.r; x <= s.c + s.r; x++) {
        const td = o(y, x); if (td && !td.textContent) td.style.background = "rgba(255,181,71,.15)";
      }
    } else if (s.mode === "chong") {
      for (const key of s.tap) { const [y, x] = key.split(",").map(Number); const td = o(y, x); if (td) td.style.background = MAU[1]; }
    } else {
      s.nhom.forEach((ds, k) => ds.forEach(([y, x]) => {
        const td = o(y, x); if (td) { td.style.background = MAU[k]; td.style.color = "#04130f"; td.textContent = k + 1; td.style.fontSize = "10px"; }
      }));
    }
    const tam = o(s.c, s.c);
    tam.style.background = "#e8590c"; tam.style.color = "#fff"; tam.textContent = "●";
    stage.appendChild(wrap);
    const cap = document.createElement("div");
    cap.className = "grid-cap";
    cap.textContent = s.mode === "mot" ? `Bộ lọc 3×3, r = ${s.r} (ô vàng nhạt: vùng phủ)` :
      s.mode === "chong" ? "Trường nhìn của điểm trung tâm (ô xanh)" : "Ba nhánh ASPP song song (số = nhánh)";
    wrap.appendChild(cap);
    if (s.mode === "aspp") stage.appendChild(chuGiai(s.R.map((r, k) => [MAU[k].match(/\w\w/g).map(h => parseInt(h, 16)), `nhánh ${k + 1}: r = ${r}`])));
  },

  theory: `
    <h3>Vấn đề</h3>
    <p>Mạng phân loại (VGG, ResNet) dùng pooling và stride để giảm kích thước 32 lần. Điều này giúp nhìn được ngữ cảnh rộng
    nhưng làm <b>mất chi tiết không gian</b> – rất bất lợi cho phân đoạn, vốn cần nhãn đúng tới từng điểm ảnh.</p>
    <h3>Tích chập giãn nở</h3>
    <p>DeepLab bỏ bớt pooling ở các khối cuối và thay bằng tích chập giãn nở: bộ lọc 3×3 được "giãn" với khoảng cách r giữa các phần tử.
    Trường nhìn tăng lên (2r+1)×(2r+1) mà <b>không tăng tham số</b> và <b>không giảm độ phân giải</b>.</p>
    <div class="formula">y[i] = Σ_k x[i + r·k] · w[k]
r = 1  →  tích chập thường</div>
    <h3>ASPP – Atrous Spatial Pyramid Pooling</h3>
    <p>Đối tượng trong ảnh có nhiều kích thước. DeepLabv3 đặt song song: một tích chập 1×1, ba tích chập giãn nở 3×3 với r = 6, 12, 18
    và một nhánh gộp toàn ảnh (image pooling). Kết quả được ghép kênh rồi qua tích chập 1×1 để ra bản đồ lớp.
    DeepLabv3+ thêm bộ giải mã (decoder) đơn giản để làm sắc nét đường biên.</p>
    <div class="pc">
      <div><h4>Ưu điểm</h4><ul><li>Giữ độ phân giải bản đồ đặc trưng</li><li>Ngữ cảnh đa tỉ lệ với ASPP</li><li>Không tăng số tham số</li></ul></div>
      <div><h4>Hạn chế</h4><ul><li>Bản đồ lớn → tốn bộ nhớ, tính toán</li><li>r quá lớn gây hiệu ứng "lưới" (gridding)</li></ul></div>
    </div>`
});
