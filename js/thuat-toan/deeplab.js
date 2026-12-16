// ===== DeepLab chạy thật trên trình duyệt bằng TensorFlow.js =====
const TFJS_URL = "https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@4.22.0/dist/tf.min.js";
const DEEPLAB_URL = "https://cdn.jsdelivr.net/npm/@tensorflow-models/deeplab@0.2.2/dist/deeplab.min.js";

const TEN_VOC = ["nền", "máy bay", "xe đạp", "chim", "thuyền", "chai", "xe buýt", "ô tô", "mèo", "ghế", "bò",
  "bàn ăn", "chó", "ngựa", "xe máy", "người", "chậu cây", "cừu", "ghế sofa", "tàu hỏa", "màn hình/TV"];

const BO_DU_LIEU = {
  "PASCAL VOC (21 lớp đồ vật, người, động vật)": "pascal",
  "Cityscapes (19 lớp cảnh đường phố)": "cityscapes",
  "ADE20K (150 lớp cảnh trong nhà/ngoài trời)": "ade20k"
};

const _moHinh = {};
function taiScript(src) {
  return new Promise((ok, loi) => {
    if (document.querySelector(`script[src="${src}"]`)) return ok();
    const s = document.createElement("script");
    s.src = src; s.onload = ok; s.onerror = () => loi(new Error("Không tải được " + src));
    document.head.appendChild(s);
  });
}

async function taiDeepLab(base, baoTienDo) {
  if (_moHinh[base]) return _moHinh[base];
  baoTienDo("Đang tải thư viện TensorFlow.js…", 10);
  await taiScript(TFJS_URL);
  await taiScript(DEEPLAB_URL);
  baoTienDo(`Đang tải trọng số DeepLab (${base}, khoảng 2–3 MB)…`, 40);
  await tf.ready();
  _moHinh[base] = await deeplab.load({ base, quantizationBytes: 2 });
  baoTienDo("Đã tải xong mô hình.", 100);
  return _moHinh[base];
}

dangKy({
  id: "deeplab",
  name: "DeepLab (chạy mô hình thật)",
  group: "hocsau",
  short: "Chạy mô hình DeepLab huấn luyện sẵn ngay trên trình duyệt, gán tên lớp cho từng điểm ảnh của ảnh bạn tải lên.",
  tuKhoa: "deeplab deeplabv3 tensorflow tfjs mo hinh that hoc sau pascal voc cityscapes ade20k nguoi meo cho",
  dungAnh: true,
  maxW: 513,
  batDong: true,
  inputs: [
    { key: "base", label: "Bộ dữ liệu huấn luyện", type: "select", options: Object.keys(BO_DU_LIEU),
      hint: "Ảnh có người, chó, mèo, xe… hợp với PASCAL VOC; ảnh đường phố hợp với Cityscapes." },
    { key: "alpha", label: "Độ đậm của mặt nạ khi chồng", type: "number", value: 0.55, min: 0.1, max: 0.9, step: 0.05 }
  ],
  deBai: v => `Dùng mô hình <b>DeepLab</b> (MobileNetV2 + ASPP) huấn luyện sẵn trên <b>${v.base}</b> để dự đoán nhãn cho từng điểm ảnh.
    Lần đầu cần Internet để tải mô hình. Hãy tải lên ảnh thật có người, động vật hoặc xe cộ để thấy rõ khả năng "hiểu" ngữ nghĩa.`,
  pseudo: [
    "Tải mô hình DeepLab đã huấn luyện",
    "Tiền xử lý: thu ảnh về cạnh dài 513, chuẩn hóa",
    "Encoder (MobileNetV2 + tích chập giãn nở) → đặc trưng",
    "ASPP: ghép ngữ cảnh đa tỉ lệ",
    "Decoder + argmax theo lớp → bản đồ nhãn H×W",
    "Tô màu theo bảng màu lớp, chồng lên ảnh gốc",
    "Thống kê tỉ lệ diện tích mỗi lớp"
  ],
  complexity: "Vài trăm triệu phép nhân mỗi ảnh; trên trình duyệt (WebGL) thường 0,2–2 giây tùy máy",

  async run(v, img, baoTienDo) {
    const base = BO_DU_LIEU[v.base];
    const t0 = performance.now();
    const model = await taiDeepLab(base, baoTienDo);
    const tTai = performance.now() - t0;
    const cv = canvasTuRGBA(img.data, img.w, img.h);
    const t1 = performance.now();
    const map = model.predict(cv);
    const [h, w] = map.shape;
    const nhan = Uint8Array.from(await map.data());
    map.dispose();
    const tSuy = performance.now() - t1;
    const nhanTen = base === "pascal" ? TEN_VOC : deeplab.getLabels(base);
    const bangMau = deeplab.getColormap(base);
    // Ảnh đã thu về kích thước đầu vào của mô hình, để chồng mặt nạ
    const nho = document.createElement("canvas");
    nho.width = w; nho.height = h;
    nho.getContext("2d").drawImage(cv, 0, 0, w, h);
    const anhNho = nho.getContext("2d").getImageData(0, 0, w, h).data;
    const tk = thongKeNhan(nhan, nhanTen.length);
    const data = { img, w, h, nhan, anhNho, bangMau, nhanTen, tk, alpha: +v.alpha, tSuy, backend: tf.getBackend() };
    const steps = [
      { line: 0, giai: 0, log: `Mô hình sẵn sàng sau ${(tTai / 1000).toFixed(2)} giây (backend: ${tf.getBackend()}).` },
      { line: 1, giai: 1, log: `Ảnh ${img.w}×${img.h} được thu về ${w}×${h} (cạnh dài 513) làm đầu vào.` },
      { line: 4, giai: 2, log: `Suy luận xong trong ${(tSuy / 1000).toFixed(2)} giây: bản đồ nhãn ${w}×${h}.` },
      { line: 5, giai: 3, log: `Tô màu và chồng mặt nạ lên ảnh (độ đậm ${v.alpha}).` },
      { line: 6, giai: 4, xong: true, log: `Phát hiện ${tk.length} lớp: ` + tk.slice(0, 6).map(x => `${nhanTen[x.i]} ${x.pt.toFixed(1)} %`).join(", ") }
    ];
    return { steps, data };
  },

  draw(stage, s, d) {
    stage.appendChild(khung(canvasTuRGBA(d.img.data, d.img.w, d.img.h, Math.min(1, 300 / d.img.w)), "Ảnh gốc"));
    if (s.giai >= 1) stage.appendChild(khung(canvasTuRGBA(d.anhNho, d.w, d.h, Math.min(1, 300 / d.w)), `Đầu vào mô hình ${d.w}×${d.h}`));
    if (s.giai >= 2) stage.appendChild(khung(canvasTuNhan(d.nhan, d.w, d.h, d.bangMau, Math.min(1, 300 / d.w)), "Bản đồ nhãn"));
    if (s.giai >= 3) stage.appendChild(khung(canvasTuNhan(d.nhan, d.w, d.h, d.bangMau, Math.min(1, 300 / d.w), d.anhNho, d.alpha), "Ảnh chồng mặt nạ"));
    if (s.giai >= 2) stage.appendChild(chuGiai(d.tk.map(x => [d.bangMau[x.i], d.nhanTen[x.i]])));
    if (s.giai >= 4) {
      const t = document.createElement("table");
      t.className = "stat-table";
      t.innerHTML = `<tr><th>Lớp</th><th>Tỉ lệ diện tích</th></tr>` +
        d.tk.map(x => `<tr><td><i style="display:inline-block;width:10px;height:10px;background:${rgbCss(d.bangMau[x.i])};margin-right:6px"></i>${d.nhanTen[x.i]}</td><td>${x.pt.toFixed(2)} %</td></tr>`).join("") +
        `<tr><th>Thời gian suy luận</th><th>${(d.tSuy / 1000).toFixed(2)} giây (${d.backend})</th></tr>`;
      const w = document.createElement("div"); w.style.width = "100%"; w.appendChild(t);
      stage.appendChild(w);
    }
  },

  theory: `
    <h3>Họ mô hình DeepLab (Google)</h3>
    <ul>
      <li><b>DeepLab v1 (2015):</b> VGG16 + tích chập giãn nở + CRF kết nối đầy đủ để làm mịn biên.</li>
      <li><b>DeepLab v2 (2017):</b> ResNet-101, giới thiệu <b>ASPP</b> để nắm bắt đối tượng ở nhiều tỉ lệ.</li>
      <li><b>DeepLab v3 (2017):</b> cải tiến ASPP (thêm image pooling, batch norm), bỏ CRF.</li>
      <li><b>DeepLab v3+ (2018):</b> thêm bộ giải mã đơn giản, dùng tích chập tách được theo chiều sâu (Xception / MobileNetV2).</li>
    </ul>
    <h3>Mô hình chạy trên trang này</h3>
    <p>Trang dùng thư viện <b>TensorFlow.js</b> và gói <code>@tensorflow-models/deeplab</code>: DeepLab v3 với xương sống
    <b>MobileNetV2</b>, trọng số lượng tử hóa 2 byte (mô hình nhỏ, chạy được trên trình duyệt bằng WebGL). Ảnh không gửi đi đâu cả,
    toàn bộ tính toán diễn ra trên máy của bạn.</p>
    <h3>Quy trình suy luận</h3>
    <div class="formula">ảnh → resize (cạnh dài 513) → encoder (MobileNetV2, output stride 8/16)
     → ASPP {1×1, atrous r=6,12,18, image pooling} → decoder
     → logits H×W×C → argmax_c → bản đồ nhãn H×W</div>
    <h3>So sánh với chương trình Python</h3>
    <p>Trong repo còn có <code>seg_app.py</code> (Python, PyTorch + Gradio) chạy FCN-ResNet50, DeepLabV3-ResNet50, DeepLabV3-MobileNetV3,
    LR-ASPP-MobileNetV3 và K-means trên máy tính – mô hình lớn hơn và chính xác hơn bản trên trình duyệt.</p>`
});
