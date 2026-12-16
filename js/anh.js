// ===== Ảnh mẫu, chuyển đổi ảnh và bảng màu dùng chung =====

// Bảng màu chuẩn PASCAL VOC (sinh theo bit của chỉ số lớp)
const BANG_MAU = (() => {
  const pal = [];
  for (let i = 0; i < 256; i++) {
    let c = i, r = 0, g = 0, b = 0;
    for (let j = 0; j < 8; j++) {
      r |= ((c >> 0) & 1) << (7 - j);
      g |= ((c >> 1) & 1) << (7 - j);
      b |= ((c >> 2) & 1) << (7 - j);
      c >>= 3;
    }
    pal.push([r, g, b]);
  }
  return pal;
})();

// Màu tươi cho các cụm / vùng (dễ phân biệt hơn bảng VOC)
const MAU_CUM = [
  [230, 25, 75], [60, 180, 75], [255, 200, 25], [0, 130, 200], [245, 130, 48],
  [145, 30, 180], [70, 240, 240], [240, 50, 230], [210, 245, 60], [0, 128, 128]
];

const rgbCss = c => `rgb(${c[0]},${c[1]},${c[2]})`;

// Sinh số ngẫu nhiên có hạt giống (để ảnh mẫu luôn giống nhau)
function taoRandom(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

// Thêm nhiễu nhẹ để ảnh trông tự nhiên và thuật toán có việc để làm
function themNhieu(ctx, w, h, muc, seed) {
  const rnd = taoRandom(seed);
  const d = ctx.getImageData(0, 0, w, h);
  for (let i = 0; i < d.data.length; i += 4) {
    const n = (rnd() - 0.5) * muc;
    d.data[i] += n; d.data[i + 1] += n; d.data[i + 2] += n;
  }
  ctx.putImageData(d, 0, 0);
}

// Ba ảnh mẫu được vẽ bằng canvas (không cần tải ảnh từ Internet)
const ANH_MAU = [
  {
    id: "phong-canh", ten: "Phong cảnh",
    ve(c, w, h) {
      const g = c.createLinearGradient(0, 0, 0, h * 0.6);
      g.addColorStop(0, "#5aa9e6"); g.addColorStop(1, "#bfe3ff");
      c.fillStyle = g; c.fillRect(0, 0, w, h);
      c.fillStyle = "#ffd23f"; c.beginPath(); c.arc(w * 0.8, h * 0.2, h * 0.1, 0, 7); c.fill();
      c.fillStyle = "#6c7a89"; c.beginPath(); c.moveTo(0, h * 0.62);
      c.lineTo(w * 0.25, h * 0.3); c.lineTo(w * 0.5, h * 0.6); c.lineTo(w * 0.7, h * 0.38); c.lineTo(w, h * 0.62); c.fill();
      c.fillStyle = "#4caf50"; c.fillRect(0, h * 0.6, w, h * 0.4);
      c.fillStyle = "#7b4a2a"; c.fillRect(w * 0.16, h * 0.55, w * 0.04, h * 0.2);
      c.fillStyle = "#2e7d32"; c.beginPath(); c.arc(w * 0.18, h * 0.5, h * 0.11, 0, 7); c.fill();
      c.fillStyle = "#e8d5b7"; c.fillRect(w * 0.55, h * 0.58, w * 0.22, h * 0.2);
      c.fillStyle = "#c0392b"; c.beginPath(); c.moveTo(w * 0.53, h * 0.59); c.lineTo(w * 0.66, h * 0.45); c.lineTo(w * 0.79, h * 0.59); c.fill();
      c.fillStyle = "#8d6e63"; c.fillRect(w * 0.63, h * 0.67, w * 0.05, h * 0.11);
    }
  },
  {
    id: "te-bao", ten: "Tế bào",
    ve(c, w, h) {
      c.fillStyle = "#2b2140"; c.fillRect(0, 0, w, h);
      const rnd = taoRandom(7);
      for (let i = 0; i < 14; i++) {
        const x = rnd() * w, y = rnd() * h, r = 8 + rnd() * 18;
        const g = c.createRadialGradient(x, y, 1, x, y, r);
        g.addColorStop(0, "#f8c8ff"); g.addColorStop(0.7, "#d07ae0"); g.addColorStop(1, "#7b3f99");
        c.fillStyle = g; c.beginPath(); c.ellipse(x, y, r, r * (0.7 + rnd() * 0.3), rnd() * 3, 0, 7); c.fill();
      }
    }
  },
  {
    id: "do-vat", ten: "Đồ vật",
    ve(c, w, h) {
      c.fillStyle = "#efe7da"; c.fillRect(0, 0, w, h * 0.55);
      c.fillStyle = "#a47148"; c.fillRect(0, h * 0.55, w, h * 0.45);
      c.fillStyle = "#1e88e5"; c.fillRect(w * 0.1, h * 0.3, w * 0.18, h * 0.38);
      c.fillStyle = "#43a047"; c.beginPath(); c.arc(w * 0.47, h * 0.55, h * 0.16, 0, 7); c.fill();
      c.fillStyle = "#fdd835"; c.beginPath(); c.moveTo(w * 0.65, h * 0.72); c.lineTo(w * 0.77, h * 0.3); c.lineTo(w * 0.9, h * 0.72); c.fill();
      c.fillStyle = "#e53935"; c.fillRect(w * 0.32, h * 0.12, w * 0.3, h * 0.12);
    }
  }
];

// Tạo canvas ảnh mẫu kích thước w×h
function veAnhMau(mau, w = 240, h = 160) {
  const cv = document.createElement("canvas");
  cv.width = w; cv.height = h;
  const c = cv.getContext("2d");
  mau.ve(c, w, h);
  themNhieu(c, w, h, 22, w + h);
  return cv;
}

// Lấy dữ liệu điểm ảnh từ canvas/ảnh, thu nhỏ để chiều rộng ≤ maxW
function layAnh(nguon, maxW = 240) {
  const sw = nguon.naturalWidth || nguon.width, sh = nguon.naturalHeight || nguon.height;
  const k = Math.min(1, maxW / sw);
  const w = Math.max(1, Math.round(sw * k)), h = Math.max(1, Math.round(sh * k));
  const cv = document.createElement("canvas");
  cv.width = w; cv.height = h;
  const c = cv.getContext("2d");
  c.drawImage(nguon, 0, 0, w, h);
  const d = c.getImageData(0, 0, w, h);
  return { w, h, data: d.data };
}

// Ảnh xám (0..255) theo công thức độ sáng ITU-R BT.601
function anhXam(img) {
  const g = new Uint8Array(img.w * img.h);
  for (let i = 0, p = 0; p < g.length; i += 4, p++)
    g[p] = Math.round(0.299 * img.data[i] + 0.587 * img.data[i + 1] + 0.114 * img.data[i + 2]);
  return g;
}

// Vẽ ảnh RGBA ra canvas mới, phóng to theo tỉ lệ scale
function canvasTuRGBA(data, w, h, scale = 1) {
  const cv = document.createElement("canvas");
  cv.width = w; cv.height = h;
  const c = cv.getContext("2d");
  const d = c.createImageData(w, h);
  d.data.set(data);
  c.putImageData(d, 0, 0);
  cv.style.width = w * scale + "px";
  return cv;
}

// Vẽ bản đồ nhãn với bảng màu cho trước
function canvasTuNhan(nhan, w, h, bangMau, scale = 1, nen = null, alpha = 1) {
  const out = new Uint8ClampedArray(w * h * 4);
  for (let p = 0; p < nhan.length; p++) {
    const m = bangMau[nhan[p]] || [0, 0, 0];
    const i = p * 4;
    if (nen) {
      out[i] = alpha * m[0] + (1 - alpha) * nen[i];
      out[i + 1] = alpha * m[1] + (1 - alpha) * nen[i + 1];
      out[i + 2] = alpha * m[2] + (1 - alpha) * nen[i + 2];
    } else { out[i] = m[0]; out[i + 1] = m[1]; out[i + 2] = m[2]; }
    out[i + 3] = 255;
  }
  return canvasTuRGBA(out, w, h, scale);
}

// Bọc canvas trong khung có chú thích
function khung(cv, chuThich) {
  const d = document.createElement("div");
  d.className = "view";
  d.appendChild(cv);
  if (chuThich) {
    const c = document.createElement("div");
    c.className = "cap"; c.textContent = chuThich;
    d.appendChild(c);
  }
  return d;
}

// Chú thích màu
function chuGiai(ds) {
  const d = document.createElement("div");
  d.className = "legend";
  d.innerHTML = ds.map(([mau, ten]) => `<span><i style="background:${rgbCss(mau)}"></i>${ten}</span>`).join("");
  return d;
}

// Bảng HTML cho ma trận số, tô sáng các ô theo hàm lop(r, c)
function bangLuoi(mt, lop = () => "", dinhDang = v => v, chuThich = "") {
  const wrap = document.createElement("div");
  const rows = mt.map((hang, r) => `<tr>${hang.map((v, c) =>
    `<td class="${lop(r, c) || ""}" data-r="${r}" data-c="${c}">${dinhDang(v, r, c)}</td>`).join("")}</tr>`).join("");
  wrap.innerHTML = `<table class="grid-tbl">${rows}</table>` + (chuThich ? `<div class="grid-cap">${chuThich}</div>` : "");
  return wrap;
}

// Tỉ lệ diện tích từng nhãn
function thongKeNhan(nhan, soNhan) {
  const dem = new Array(soNhan).fill(0);
  for (const v of nhan) dem[v]++;
  return dem.map((c, i) => ({ i, c, pt: c / nhan.length * 100 })).filter(x => x.c > 0).sort((a, b) => b.c - a.c);
}
