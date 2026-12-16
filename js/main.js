// ===== Điều hướng, giao diện và bộ phát mô phỏng =====
const app = document.getElementById("app");
const sidebar = document.getElementById("sidebar");
const layout = document.getElementById("layout");

const escapeHtml = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const boDau = s => s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase();
const tenNgan = a => a.name.split(/[:(]/)[0].trim();
const soChuong = gid => GROUPS.findIndex(g => g.id === gid) + 1;
const soMuc = a => `${soChuong(a.group)}.${ALGORITHMS.filter(x => x.group === a.group).indexOf(a) + 1}`;
const maPX = a => "PX-" + String(ALGORITHMS.indexOf(a) + 1).padStart(2, "0");   // mã thí nghiệm
const MAU_MODULE = ["#3ee6c1", "#ffb547", "#ff5fa2"];

// ---------- Ảnh đang chọn ----------
const ANH_MAU_CV = ANH_MAU.map(m => veAnhMau(m, 480, 320));
const anh = { nguon: ANH_MAU_CV[0], ten: ANH_MAU[0].ten };

// ---------- Menu & khay thí nghiệm ----------
function renderTopNav() {
  document.getElementById("topnav").innerHTML = `
    <a href="#/" data-g="bia">Tổng quan</a>
    <a href="#/algo/${ALGORITHMS[0].id}" data-g="exp">Thí nghiệm</a>
    <a href="#/so-sanh" data-g="so-sanh">Đối chiếu</a>
    <a href="#/gioi-thieu" data-g="gioi-thieu">Hồ sơ dự án</a>
    <a href="#/huong-dan" data-g="huong-dan">Quy trình</a>`;
}

function renderSidebar() {
  sidebar.innerHTML = GROUPS.map((g, gi) =>
    (gi ? `<span class="sep"></span>` : "") +
    ALGORITHMS.filter(a => a.group === g.id).map(a =>
      `<a class="nav-link" data-id="${a.id}" href="#/algo/${a.id}"><span class="led" style="background:${MAU_MODULE[gi]};box-shadow:0 0 6px ${MAU_MODULE[gi]}"></span>${maPX(a)} <b>${tenNgan(a)}</b></a>`).join("")
  ).join("");
}

function highlightNav(id) {
  sidebar.querySelectorAll(".nav-link").forEach(a => {
    const on = a.dataset.id === id;
    a.classList.toggle("active", on);
    if (on) a.scrollIntoView({ block: "nearest", inline: "nearest" });
  });
  const algo = ALGORITHMS.find(a => a.id === id);
  const g = algo ? "exp" : (id || "bia");
  document.querySelectorAll("#topnav a").forEach(a => a.classList.toggle("active", a.dataset.g === g));
}

// ---------- Bộ định tuyến ----------
function router() {
  dungTuChay();
  const hash = location.hash || "#/";
  const [, trang, id] = hash.split("/");
  document.getElementById("topnav").classList.remove("open");
  layout.classList.toggle("home", !trang);
  if (trang === "algo" && ALGORITHMS.some(a => a.id === id)) { renderAlgoPage(ALGORITHMS.find(a => a.id === id)); highlightNav(id); }
  else if (trang === "so-sanh") { renderSoSanh(); highlightNav("so-sanh"); }
  else if (trang === "gioi-thieu") { renderGioiThieu(); highlightNav("gioi-thieu"); }
  else if (trang === "huong-dan") { renderHuongDan(); highlightNav("huong-dan"); }
  else { renderHome(); highlightNav(""); }
  window.scrollTo(0, 0);
}

// ---------- Tổng quan phòng lab ----------
function timKiem(text) {
  const q = boDau(text.trim());
  if (!q) return [];
  return ALGORITHMS.filter(a => boDau(a.name + " " + a.short + " " + (a.tuKhoa || "") + " " + maPX(a)).includes(q));
}

// Ảnh xem trước cho mỗi khay thí nghiệm (chạy nhanh thuật toán trên ảnh mẫu)
function anhXemTruoc(a) {
  const W = 96, H = 48;
  const img = layAnh(ANH_MAU_CV[a.id === "tich-chap" ? 2 : a.id === "otsu" ? 1 : 0], W);
  let out;
  if (a.id === "otsu") {
    const g = anhXam(img); const r = a.run({ buoc: "4" }, img); const t = r.steps[r.steps.length - 1].tStar;
    out = canvasTuNhan(Uint8Array.from(g, v => v > t ? 1 : 0), img.w, img.h, [[8, 12, 16], [62, 230, 193]]);
  } else if (a.id === "kmeans") {
    const r = a.run({ k: 4, lapMax: 8, seed: 1 }, img); const s = r.steps[r.steps.length - 1];
    out = canvasTuNhan(s.nhan, img.w, img.h, [[62, 230, 193], [255, 181, 71], [255, 95, 162], [46, 65, 86]]);
  } else if (a.id === "phat-trien-vung") {
    const r = a.run({ x: 50, y: 80, T: 40, lanCan: "4 điểm" }, img); const s = r.steps[r.steps.length - 1];
    const nhan = Uint8Array.from(s.lop, v => v >= 0 ? 1 : 0);
    out = canvasTuNhan(nhan, img.w, img.h, [[18, 25, 34], [255, 181, 71]], 1, img.data, .75);
  } else if (a.id === "tich-chap") {
    const g = anhXam(img), d = new Uint8ClampedArray(img.w * img.h * 4);
    for (let y = 1; y < img.h - 1; y++) for (let x = 1; x < img.w - 1; x++) {
      const p = y * img.w + x, gx = g[p + 1] - g[p - 1], gy = g[p + img.w] - g[p - img.w];
      const m = Math.min(255, Math.hypot(gx, gy) * 2.5);
      d.set([m * .25, m * .9, m * .76, 255], p * 4);
    }
    for (let i = 3; i < d.length; i += 4) d[i] = 255;
    out = canvasTuRGBA(d, img.w, img.h);
  } else if (a.id === "deeplab") {
    const g = anhXam(img), n = new Uint8Array(img.w * img.h);
    for (let p = 0; p < n.length; p++) { const y = (p / img.w) | 0; n[p] = y > img.h * .6 ? 2 : g[p] < 120 ? 1 : 0; }
    out = canvasTuNhan(n, img.w, img.h, [[20, 28, 38], [255, 95, 162], [62, 230, 193]], 1, img.data, .6);
  } else {
    // các thí nghiệm dạng lưới: vẽ mẫu điểm ảnh
    const d = new Uint8ClampedArray(W * H * 4);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      let c = [14, 20, 27];
      if (a.id === "gian-no") { const cx = x - 48, cy = y - 24; for (const r of [4, 9, 16]) if (Math.abs(cx) % r === 0 && Math.abs(cy) % r === 0 && Math.abs(cx) <= r && Math.abs(cy) <= r) c = r === 4 ? [62, 230, 193] : r === 9 ? [255, 181, 71] : [255, 95, 162]; }
      else if (a.id === "fcn") { const k = Math.abs(x - 48) < 8 ? 3 : Math.abs(x - 48) < 20 ? 6 : 12; const xx = Math.floor(x / k), yy = Math.floor(y / k); c = Math.hypot(xx * k - 48, yy * k - 24) < 16 ? [62, 230, 193] : [(xx + yy) % 2 ? 22 : 30, 34, 46]; }
      else if (a.id === "iou") { const A = x > 18 && x < 56 && y > 8 && y < 38, B = x > 40 && x < 78 && y > 12 && y < 42; c = A && B ? [255, 181, 71] : A ? [255, 95, 162] : B ? [62, 160, 230] : c; }
      d.set([...c, 255], (y * W + x) * 4);
    }
    out = canvasTuRGBA(d, W, H);
  }
  out.style.width = "";
  return out;
}

let _hoatHinh = 0;
function chayOQuanSat() {
  const cv = document.getElementById("scopeCv");
  if (!cv) return;
  const img = layAnh(ANH_MAU_CV[0], 120);
  const r = ALGORITHMS.find(a => a.id === "kmeans").run({ k: 5, lapMax: 10, seed: 2 }, img);
  const nhan = r.steps[r.steps.length - 1].nhan;
  const pal = [[62, 230, 193], [255, 181, 71], [255, 95, 162], [70, 130, 255], [46, 65, 86]];
  cv.width = img.w; cv.height = img.h;
  const c = cv.getContext("2d"), d = c.createImageData(img.w, img.h);
  const id = ++_hoatHinh;
  let x = 0, chieu = 1;
  const ve = () => {
    if (id !== _hoatHinh || !document.body.contains(cv)) return;
    for (let p = 0; p < nhan.length; p++) {
      const px = p % img.w, i = p * 4;
      const m = px < x ? pal[nhan[p]] : [img.data[i], img.data[i + 1], img.data[i + 2]];
      d.data[i] = m[0]; d.data[i + 1] = m[1]; d.data[i + 2] = m[2]; d.data[i + 3] = 255;
      if (Math.abs(px - x) < 1) { d.data[i] = 255; d.data[i + 1] = 255; d.data[i + 2] = 255; }
    }
    c.putImageData(d, 0, 0);
    const el = document.getElementById("scopeX");
    if (el) el.textContent = `QUÉT x = ${String(Math.round(x)).padStart(3, "0")} / ${img.w}`;
    x += chieu * .6;
    if (x > img.w + 20 || x < -20) chieu = -chieu;
    requestAnimationFrame(ve);
  };
  ve();
}

function renderHome() {
  const T = THONG_TIN_DO_AN;
  app.innerHTML = `
    <section class="lab-hero">
      <div>
        <div class="tagline"><span class="led blink"></span>${T.hocPhan} · ${T.truong}</div>
        <h1>Phòng thí nghiệm<br><span>phân đoạn điểm ảnh số</span></h1>
        <p class="lead">Đặt một bức ảnh lên bàn thí nghiệm, chọn thuật toán và quan sát từng điểm ảnh được gán nhãn – từ phân ngưỡng, phân cụm đến mạng nơ-ron DeepLab chạy ngay trên trình duyệt.</p>
        <div class="search-box">
          <span>tìm&gt;</span>
          <input id="searchInput" placeholder="otsu, k-means, deeplab, PX-07…" autocomplete="off">
          <div class="suggest hidden" id="suggest"></div>
        </div>
        <div class="readouts">
          <div class="readout"><b>${String(ALGORITHMS.length).padStart(2, "0")}</b><span>thí nghiệm</span></div>
          <div class="readout"><b>${String(GROUPS.length).padStart(2, "0")}</b><span>mô-đun</span></div>
          <div class="readout"><b>21</b><span>lớp VOC</span></div>
          <div class="readout"><b>0</b><span>cài đặt</span></div>
        </div>
      </div>
      <div class="scope">
        <span class="corner tl"></span><span class="corner tr"></span><span class="corner bl"></span><span class="corner br"></span>
        <div class="stage-head"><span>KÊNH 01 · K-MEANS K=5</span><span class="rec">● TRỰC TIẾP</span></div>
        <canvas id="scopeCv"></canvas>
        <div class="scope-bar"><span id="scopeX">QUÉT</span><span>trái: đã phân đoạn · phải: ảnh gốc</span></div>
      </div>
    </section>
    ${GROUPS.map((g, gi) => `
      <div class="sec-head"><span class="code">MÔ-ĐUN ${String(gi + 1).padStart(2, "0")}</span><h2>${g.name}</h2><p>${g.mo}</p></div>
      <div class="bench">${ALGORITHMS.filter(a => a.group === g.id).map(a => `
        <a class="slot" href="#/algo/${a.id}" data-id="${a.id}">
          <div class="slot-top"><span class="id">${maPX(a)}</span><span><span class="led" style="background:${MAU_MODULE[gi]};box-shadow:0 0 6px ${MAU_MODULE[gi]}"></span> SẴN SÀNG</span></div>
          <div class="thumb"></div>
          <h3>${a.name}</h3><p>${a.short}</p>
          <div class="mod">Mô-đun ${gi + 1} · ${g.name}</div>
        </a>`).join("")}</div>`).join("")}
    <div class="sec-head"><span class="code">QUY TRÌNH</span><h2>Làm một thí nghiệm</h2></div>
    <div class="protocol">
      <div><b>01</b><h4>Nạp mẫu</h4><p>Chọn ảnh mẫu hoặc tải ảnh của bạn lên bàn thí nghiệm.</p></div>
      <div><b>02</b><h4>Chỉnh thông số</h4><p>Đặt K, ngưỡng T, bộ lọc, tỉ lệ giãn… trên bảng điều khiển.</p></div>
      <div><b>03</b><h4>Chạy & quan sát</h4><p>Xem từng bước trên màn hình quan sát, mã giả được tô sáng.</p></div>
      <div><b>04</b><h4>Ghi nhận</h4><p>Đọc nhật ký thí nghiệm, đối chiếu các phương pháp và độ đo IoU.</p></div>
    </div>`;
  document.querySelectorAll(".slot").forEach(el => {
    try { const cv = anhXemTruoc(ALGORITHMS.find(a => a.id === el.dataset.id)); el.querySelector(".thumb").replaceWith(cv); }
    catch (e) { console.error(e); }
  });
  chayOQuanSat();
  const inp = document.getElementById("searchInput"), sug = document.getElementById("suggest");
  inp.addEventListener("input", () => {
    const kq = timKiem(inp.value);
    sug.classList.toggle("hidden", !inp.value.trim());
    sug.innerHTML = kq.length ? kq.map(a => `<a href="#/algo/${a.id}">${maPX(a)} · ${a.name}<small>${a.short}</small></a>`).join("")
      : `<a>Không tìm thấy thí nghiệm phù hợp</a>`;
  });
  inp.addEventListener("keydown", e => { if (e.key === "Enter") { const kq = timKiem(inp.value); if (kq[0]) location.hash = `#/algo/${kq[0].id}`; } });
}

// ---------- Trang thuật toán ----------
const sim = { algo: null, steps: [], data: null, index: -1, timer: null, dangChay: false };

function renderInput(inp) {
  const id = `in_${inp.key}`;
  let o;
  if (inp.type === "select") o = `<select id="${id}">${inp.options.map(x => `<option>${escapeHtml(x)}</option>`).join("")}</select>`;
  else o = `<input type="number" id="${id}" value="${inp.value}" ${inp.min !== undefined ? `min="${inp.min}"` : ""} ${inp.max !== undefined ? `max="${inp.max}"` : ""} step="${inp.step || 1}">`;
  return `<div class="field"><label for="${id}">${inp.label}</label>${o}${inp.hint ? `<div class="hint">${inp.hint}</div>` : ""}</div>`;
}

function chonAnhHtml() {
  return `<div class="field anh"><label>Ảnh đầu vào</label>
    <div class="img-pick" id="imgPick">
    <label class="upload"><input type="file" accept="image/*" id="fileInput"><span>⬆ Nạp ảnh từ máy</span></label></div>
    <div class="hint" id="anhTen">Đang dùng: ${escapeHtml(anh.ten)}</div></div>`;
}

function ganChonAnh(khiDoi) {
  const pick = document.getElementById("imgPick");
  ANH_MAU_CV.forEach((cv, i) => {
    const t = document.createElement("canvas");
    t.width = 120; t.height = 80; t.title = ANH_MAU[i].ten;
    t.getContext("2d").drawImage(cv, 0, 0, 120, 80);
    if (anh.nguon === cv) t.classList.add("on");
    t.onclick = () => {
      anh.nguon = cv; anh.ten = ANH_MAU[i].ten;
      pick.querySelectorAll("canvas").forEach(x => x.classList.toggle("on", x === t));
      document.getElementById("anhTen").textContent = "Đang dùng: " + anh.ten;
      khiDoi();
    };
    pick.insertBefore(t, pick.querySelector(".upload"));
  });
  document.getElementById("fileInput").onchange = e => {
    const f = e.target.files[0]; if (!f) return;
    const im = new Image();
    im.onload = () => {
      anh.nguon = im; anh.ten = f.name;
      pick.querySelectorAll("canvas").forEach(x => x.classList.remove("on"));
      document.getElementById("anhTen").textContent = "Đang dùng: " + f.name;
      khiDoi();
    };
    im.src = URL.createObjectURL(f);
  };
}

function renderAlgoPage(algo) {
  sim.algo = algo; sim.steps = []; sim.index = -1; sim.data = null;
  const g = GROUPS.find(x => x.id === algo.group);
  app.innerHTML = `
    <div class="exp-head">
      <div>
        <div class="crumb">${maPX(algo)} · Mô-đun ${soChuong(g.id)} · ${g.name}</div>
        <h1 class="page-title">${algo.name}</h1>
        <p class="page-desc">${algo.short}</p>
      </div>
      <div class="tabs"><button class="tab on" data-t="sim">Thí nghiệm</button><button class="tab" data-t="ly">Cơ sở lý thuyết</button></div>
    </div>
    <div id="tabSim">
      <div class="sim-grid">
        <div class="panel input-box">
          <span class="panel-label">Bảng điều khiển</span>
          <div id="inputForm">${algo.dungAnh ? chonAnhHtml() : ""}${algo.inputs.map(renderInput).join("")}</div>
          <div class="actions">
            <button class="btn primary" id="btnStart">▶ Chạy thí nghiệm</button>
            <button class="btn" id="btnReset">↺ Đặt lại</button>
          </div>
          <div id="loiNhap"></div>
          <p class="shortcut">PHÍM TẮT: ← → từng bước · SPACE tự chạy</p>
        </div>
        <div class="panel">
          <span class="panel-label">Màn hình quan sát</span>
          <div class="problem" id="problem"></div>
          <div class="stage-head"><span>${maPX(algo)} · KÊNH QUAN SÁT</span><span class="rec" id="recLed">○ CHỜ</span></div>
          <div class="stage" id="stage"></div>
          <div class="controls">
            <button class="btn small" id="btnFirst" title="Về đầu">⏮</button>
            <button class="btn small" id="btnPrev" title="Lùi">◀</button>
            <button class="btn small" id="btnPlay">Tự chạy</button>
            <button class="btn small" id="btnNext" title="Tiến">▶</button>
            <button class="btn small" id="btnLast" title="Đến cuối">⏭</button>
            <span class="speed-lb">tốc độ</span><input type="range" id="speed" min="1" max="10" value="5">
            <span class="count" id="stepCount">Chưa bắt đầu</span>
          </div>
          <div class="sub-grid">
            <div><div class="box-title"><span class="led"></span>Quy trình (mã giả)</div><div class="pseudo" id="pseudo"></div></div>
            <div><div class="box-title"><span class="led amber"></span>Nhật ký thí nghiệm</div><div class="log" id="log"></div></div>
          </div>
          <p class="complexity">${algo.complexity}</p>
        </div>
      </div>
    </div>
    <div id="tabLy" class="hidden"><div class="theory">${algo.theory}</div></div>`;
  document.querySelectorAll(".tab").forEach(t => t.onclick = () => {
    document.querySelectorAll(".tab").forEach(x => x.classList.toggle("on", x === t));
    document.getElementById("tabSim").classList.toggle("hidden", t.dataset.t !== "sim");
    document.getElementById("tabLy").classList.toggle("hidden", t.dataset.t !== "ly");
  });
  document.getElementById("pseudo").innerHTML = algo.pseudo.map(l => `<div>${escapeHtml(l)}</div>`).join("");
  if (algo.dungAnh) ganChonAnh(() => resetSimulation());
  document.getElementById("inputForm").addEventListener("change", () => resetSimulation());
  document.getElementById("btnStart").onclick = startSimulation;
  document.getElementById("btnReset").onclick = resetSimulation;
  document.getElementById("btnFirst").onclick = () => goToStep(0);
  document.getElementById("btnPrev").onclick = () => goToStep(sim.index - 1);
  document.getElementById("btnNext").onclick = () => goToStep(sim.index + 1);
  document.getElementById("btnLast").onclick = () => goToStep(sim.steps.length - 1);
  document.getElementById("btnPlay").onclick = toggleAutoPlay;
  document.getElementById("stage").addEventListener("click", e => {
    const cv = e.target.closest("canvas.pick");
    if (!cv || !sim.algo.chonDiem) return;
    const r = cv.getBoundingClientRect();
    document.getElementById("in_x").value = Math.round((e.clientX - r.left) / r.width * 100);
    document.getElementById("in_y").value = Math.round((e.clientY - r.top) / r.height * 100);
    startSimulation();
  });
  resetSimulation();
}

function readInputs() {
  const v = {};
  sim.algo.inputs.forEach(inp => {
    const el = document.getElementById(`in_${inp.key}`);
    v[inp.key] = inp.type === "number" ? Number(el.value) : el.value;
  });
  return v;
}

function kiemTraDuLieu(algo, v) {
  for (const inp of algo.inputs) {
    if (inp.type !== "number") continue;
    const x = v[inp.key];
    if (!Number.isFinite(x)) return `"${inp.label}" phải là một số.`;
    if (inp.min !== undefined && x < inp.min) return `"${inp.label}" phải ≥ ${inp.min}.`;
    if (inp.max !== undefined && x > inp.max) return `"${inp.label}" phải ≤ ${inp.max}.`;
  }
  return algo.kiemTra ? algo.kiemTra(v) : null;
}

function baoLoi(html, loai = "err") {
  document.getElementById("loiNhap").innerHTML = html ? `<div class="notice ${loai}">${html}</div>` : "";
}

function capNhatDeBai() {
  const v = readInputs();
  document.getElementById("problem").innerHTML = sim.algo.deBai(v);
}

function resetSimulation() {
  dungTuChay();
  sim.steps = []; sim.index = -1; sim.data = null;
  baoLoi("");
  capNhatDeBai();
  const stage = document.getElementById("stage");
  stage.innerHTML = "";
  if (sim.algo.dungAnh) {
    const img = layAnh(anh.nguon, Math.min(sim.algo.maxW || 240, 320));
    const cv = canvasTuRGBA(img.data, img.w, img.h, Math.min(1.25, 300 / img.w));
    if (sim.algo.chonDiem) { cv.classList.add("pick"); cv.style.cursor = "crosshair"; }
    stage.appendChild(khung(cv, "Mẫu đã nạp – nhấn \"Chạy thí nghiệm\""));
    danhSoHinh(stage);
  } else {
    stage.innerHTML = `<p class="mono" style="color:var(--dim);font-size:13px">Chưa có tín hiệu. Nhấn <b style="color:var(--cyan)">▶ Chạy thí nghiệm</b> để bắt đầu.</p>`;
  }
  document.getElementById("log").innerHTML = "";
  highlightLine(-1);
  updateStepCount();
}

async function startSimulation() {
  if (sim.dangChay) return;
  dungTuChay();
  const algo = sim.algo, v = readInputs();
  const loi = kiemTraDuLieu(algo, v);
  if (loi) { baoLoi(loi); return; }
  baoLoi("");
  capNhatDeBai();
  const img = algo.dungAnh ? layAnh(anh.nguon, algo.maxW || 240) : null;
  sim.dangChay = true;
  const btn = document.getElementById("btnStart");
  btn.disabled = true;
  try {
    if (algo.batDong) {
      document.getElementById("loiNhap").innerHTML = `<div class="notice" id="tienDo">Đang chuẩn bị…<div class="progress"><div></div></div></div>`;
      const bao = (chu, pt) => {
        const el = document.getElementById("tienDo");
        if (el) { el.firstChild.textContent = chu; el.querySelector(".progress > div").style.width = pt + "%"; }
      };
      const kq = await algo.run(v, img, bao);
      Object.assign(sim, kq);
      baoLoi("");
    } else {
      Object.assign(sim, algo.run(v, img));
    }
    if (sim.algo !== algo) return;  // người dùng đã chuyển trang
    sim.index = -1;
    document.getElementById("log").innerHTML = "";
    goToStep(0);
  } catch (e) {
    console.error(e);
    baoLoi(`Không chạy được: ${escapeHtml(e.message || e)}.<br>Hãy kiểm tra kết nối Internet (lần đầu cần tải mô hình) rồi thử lại.`);
  } finally {
    sim.dangChay = false;
    btn.disabled = false;
  }
}

function goToStep(i) {
  if (!sim.steps.length) return;
  i = Math.max(0, Math.min(sim.steps.length - 1, i));
  sim.index = i;
  const s = sim.steps[i];
  const stage = document.getElementById("stage");
  stage.innerHTML = "";
  sim.algo.draw(stage, s, sim.data);
  danhSoHinh(stage);
  highlightLine(s.line);
  document.getElementById("log").innerHTML = sim.steps.slice(0, i + 1).map((x, k) => `<div>[${String(k + 1).padStart(2, "0")}] ${escapeHtml(x.log)}</div>`).join("");
  const log = document.getElementById("log");
  log.scrollTop = log.scrollHeight;
  updateStepCount();
  if (i === sim.steps.length - 1) dungTuChay();
}

function danhSoHinh(stage) {
  stage.querySelectorAll(".view .cap, .grid-cap").forEach((c, k) => {
    if (c.textContent) c.innerHTML = `<b>[K${k + 1}]</b> ` + c.innerHTML;
  });
}

function highlightLine(n) {
  document.querySelectorAll("#pseudo div").forEach((d, k) => d.classList.toggle("on", k === n));
}

function capNhatDen() {
  const r = document.getElementById("recLed"); if (!r) return;
  r.textContent = !sim.steps.length ? "○ CHỜ" : sim.index >= sim.steps.length - 1 ? "■ HOÀN TẤT" : "● ĐANG GHI";
  r.style.color = !sim.steps.length ? "var(--dim)" : sim.index >= sim.steps.length - 1 ? "var(--cyan)" : "var(--red)";
}

function updateStepCount() {
  capNhatDen();
  const el = document.getElementById("stepCount");
  if (el) el.textContent = sim.steps.length ? `BƯỚC ${String(sim.index + 1).padStart(2, "0")}/${String(sim.steps.length).padStart(2, "0")}` : "CHƯA CHẠY";
}

function toggleAutoPlay() {
  if (sim.timer) { dungTuChay(); return; }
  if (!sim.steps.length) { startSimulation().then(() => { if (sim.steps.length) toggleAutoPlay(); }); return; }
  if (sim.index >= sim.steps.length - 1) goToStep(0);
  const chay = () => {
    goToStep(sim.index + 1);
    if (sim.index < sim.steps.length - 1) sim.timer = setTimeout(chay, 1100 - 100 * document.getElementById("speed").value);
    else dungTuChay();
  };
  document.getElementById("btnPlay").textContent = "Tạm dừng";
  sim.timer = setTimeout(chay, 200);
}

function dungTuChay() {
  clearTimeout(sim.timer); sim.timer = null;
  const b = document.getElementById("btnPlay");
  if (b) b.textContent = "Tự chạy";
}

document.addEventListener("keydown", e => {
  if (!document.getElementById("stage") || /INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) return;
  if (e.key === "ArrowRight") { e.preventDefault(); sim.steps.length ? goToStep(sim.index + 1) : startSimulation(); }
  else if (e.key === "ArrowLeft") { e.preventDefault(); goToStep(sim.index - 1); }
  else if (e.key === " ") { e.preventDefault(); toggleAutoPlay(); }
});

// ---------- So sánh các phương pháp ----------
function renderSoSanh() {
  sim.algo = null;
  app.innerHTML = `
    <div class="exp-head"><div>
      <div class="crumb">Đối chiếu · nhiều kênh</div>
      <h1 class="page-title">Đối chiếu các phương pháp</h1>
      <p class="page-desc">Chạy song song Otsu, K-means và DeepLab trên cùng một mẫu ảnh, so sánh kết quả và thời gian xử lý.</p>
    </div></div>
    <div class="sim-grid">
      <div class="panel input-box">
        <span class="panel-label">Mẫu</span>
        <div id="inputForm">${chonAnhHtml()}</div>
        <label style="display:flex;gap:8px;align-items:center;font-size:14px;margin-bottom:14px"><input type="checkbox" id="coDeepLab" checked> Bật kênh DeepLab (cần Internet lần đầu)</label>
        <button class="btn primary" id="btnCmp">▶ Chạy đối chiếu</button>
        <div id="cmpMsg"></div>
      </div>
      <div class="panel">
        <span class="panel-label">Kết quả các kênh</span>
        <div class="cmp-grid" id="cmpGrid"><p class="mono" style="color:var(--dim);font-size:13px">Chưa có tín hiệu.</p></div>
        <div id="cmpTable"></div>
      </div>
    </div>`;
  ganChonAnh(() => {});
  document.getElementById("btnCmp").onclick = chaySoSanh;
}

async function chaySoSanh() {
  const grid = document.getElementById("cmpGrid"), msg = document.getElementById("cmpMsg"), btn = document.getElementById("btnCmp");
  btn.disabled = true; grid.innerHTML = ""; msg.innerHTML = "";
  const img = layAnh(anh.nguon, 240), dong = [];
  const o = (cv, ten, mo) => {
    const p = document.createElement("figure"); p.className = "fig"; p.style.margin = "0";
    const so = grid.children.length + 1;
    p.innerHTML = `<h4>${ten}</h4>`; p.appendChild(cv);
    const d = document.createElement("div"); d.className = "cap"; d.innerHTML = `<b>[K${so}]</b> ${mo || ""}`; p.appendChild(d);
    grid.appendChild(p);
  };
  o(canvasTuRGBA(img.data, img.w, img.h), "Ảnh gốc", `${img.w}×${img.h}`);
  const doThoiGian = f => { const t = performance.now(); const r = f(); return [r, performance.now() - t]; };
  const algo = id => ALGORITHMS.find(a => a.id === id);

  const [r1, t1] = doThoiGian(() => algo("otsu").run({ buoc: "1" }, img));
  const s1 = r1.steps[r1.steps.length - 1];
  const n1 = Uint8Array.from(r1.data.gray, g => g > s1.tStar ? 1 : 0);
  o(canvasTuNhan(n1, img.w, img.h, [[8, 12, 16], [62, 230, 193]]), "Otsu", `t* = ${s1.tStar} · ${t1.toFixed(0)} ms`);
  dong.push(["Otsu", "Ngưỡng", "2 lớp sáng/tối", t1]);

  const [r2, t2] = doThoiGian(() => algo("kmeans").run({ k: 4, lapMax: 15, seed: 1 }, img));
  const s2 = r2.steps[r2.steps.length - 1];
  o(canvasTuNhan(s2.nhan, img.w, img.h, s2.C.map(c => c.map(Math.round))), "K-means (K = 4)", `${r2.steps.filter(s => s.line === 3).length} vòng · ${t2.toFixed(0)} ms`);
  dong.push(["K-means", "Phân cụm", "4 cụm màu, không có tên lớp", t2]);

  if (document.getElementById("coDeepLab").checked) {
    msg.innerHTML = `<div class="notice" id="tienDo">Đang tải DeepLab…<div class="progress"><div></div></div></div>`;
    try {
      const big = layAnh(anh.nguon, 513);
      const r3 = await algo("deeplab").run({ base: Object.keys(BO_DU_LIEU)[0], alpha: .55 }, big, (c, pt) => {
        const el = document.getElementById("tienDo");
        if (el) { el.firstChild.textContent = c; el.querySelector(".progress > div").style.width = pt + "%"; }
      });
      const d = r3.data;
      const cv = canvasTuNhan(d.nhan, d.w, d.h, d.bangMau, 1, d.anhNho, .6);
      cv.style.width = "240px";
      o(cv, "DeepLab (PASCAL VOC)", d.tk.slice(0, 4).map(x => `${d.nhanTen[x.i]} ${x.pt.toFixed(1)}%`).join(", ") + ` · ${d.tSuy.toFixed(0)} ms`);
      dong.push(["DeepLab", "Học sâu", d.tk.map(x => d.nhanTen[x.i]).join(", "), d.tSuy]);
      msg.innerHTML = "";
    } catch (e) {
      msg.innerHTML = `<div class="notice err">Không chạy được DeepLab: ${escapeHtml(e.message)}</div>`;
    }
  }
  document.getElementById("cmpTable").innerHTML = `<table class="stat-table" style="margin-top:26px"><caption>BẢNG TỔNG HỢP</caption>
    <tr><th>Phương pháp</th><th>Loại</th><th>Kết quả</th><th>Thời gian</th></tr>
    ${dong.map(r => `<tr><td><b>${r[0]}</b></td><td>${r[1]}</td><td>${escapeHtml(r[2])}</td><td>${r[3].toFixed(0)} ms</td></tr>`).join("")}</table>
    <p style="font-size:14px;margin-top:14px;color:var(--dim)">Otsu và K-means chỉ chia ảnh theo màu/độ sáng; DeepLab gán <b>tên lớp</b> cho từng điểm ảnh – đó là khác biệt giữa
    phân đoạn thông thường và phân đoạn <b>ngữ nghĩa</b>. Thời gian DeepLab không tính lần tải mô hình.</p>`;
  btn.disabled = false;
}

// ---------- Giới thiệu & hướng dẫn ----------
function renderGioiThieu() {
  sim.algo = null;
  const T = THONG_TIN_DO_AN;
  app.innerHTML = `
    <div class="crumb">Hồ sơ dự án</div>
    <h1 class="page-title">Giới thiệu đồ án</h1>
    <p class="page-desc">${T.hocPhan} · ${T.khoa} · ${T.truong}</p>
    <div class="theory">
      <table class="info-table">
        <tr><td>Đề tài</td><td><b>${T.deTai}</b></td></tr>
        <tr><td>Sinh viên thực hiện</td><td>${T.sinhVien} – MSSV ${T.mssv} – Lớp ${T.lop}</td></tr>
        <tr><td>Giảng viên hướng dẫn</td><td>${T.gvhd}</td></tr>
        <tr><td>Năm thực hiện</td><td>${T.nam}</td></tr>
        <tr><td>Mã nguồn</td><td><a href="${T.github}" target="_blank" rel="noopener" style="color:var(--cyan)">${T.github}</a></td></tr>
      </table>
      <h3>Mục tiêu</h3>
      <ul>
        <li>Tìm hiểu bài toán phân đoạn ngữ nghĩa: gán nhãn lớp cho từng điểm ảnh.</li>
        <li>Nghiên cứu các phương pháp truyền thống (ngưỡng Otsu, K-means, phát triển vùng) và học sâu (FCN, U-Net, DeepLab).</li>
        <li>Xây dựng ứng dụng mô phỏng trực quan từng bước và chạy thử mô hình huấn luyện sẵn.</li>
        <li>Đánh giá bằng các độ đo Pixel Accuracy, IoU, mIoU.</li>
      </ul>
      <h3>Công nghệ sử dụng</h3>
      <ul>
        <li><b>Trang web:</b> HTML, CSS, JavaScript thuần; TensorFlow.js + DeepLab; triển khai trên GitHub Pages.</li>
        <li><b>Chương trình Python</b> (<code>seg_app.py</code>): PyTorch, torchvision (FCN, DeepLabV3, LR-ASPP), scikit-learn, Gradio.</li>
      </ul>
      <h3>Cấu trúc mã nguồn</h3>
      <div class="formula">index.html               trang chính
css/style.css            giao diện
js/thong-tin.js          thông tin đồ án
js/anh.js                ảnh mẫu, xử lý ảnh, bảng màu
js/thuat-toan/*.js       mỗi tệp một thuật toán (chạy + vẽ + lý thuyết)
js/du-lieu.js            nhóm thuật toán, hình minh họa
js/main.js               điều hướng, bộ phát mô phỏng, trang so sánh
seg_app.py               chương trình Python (Gradio)</div>
    </div>`;
}

function renderHuongDan() {
  sim.algo = null;
  app.innerHTML = `
    <div class="crumb">Quy trình</div>
    <h1 class="page-title">Hướng dẫn sử dụng</h1>
    <p class="page-desc">Các bước để xem một thuật toán chạy.</p>
    <div class="theory">
      <ol>
        <li>Chọn một thí nghiệm (mã PX-01 … PX-08) trên <b>khay thí nghiệm</b> ngay dưới thanh tiêu đề, trên trang Tổng quan, hoặc gõ tên vào ô tìm kiếm.</li>
        <li>Ở <b>Bảng điều khiển</b>: chọn ảnh mẫu hoặc tải ảnh từ máy, chỉnh tham số (số cụm K, ngưỡng T, bộ lọc…).</li>
        <li>Nhấn <b>▶ Chạy thí nghiệm</b>. Dùng ← → để lùi/tiến từng bước, <b>Tự chạy</b> để xem liên tục, thanh <b>Tốc độ</b> để chỉnh nhanh chậm.</li>
        <li>Theo dõi <b>Màn hình quan sát</b>, dòng mã giả được tô sáng và <b>Nhật ký thí nghiệm</b> giải thích từng bước.</li>
        <li>Mở tab <b>Cơ sở lý thuyết</b> để đọc ý tưởng, công thức và ưu nhược điểm.</li>
        <li>Vào <b>Đối chiếu</b> để chạy nhiều phương pháp trên cùng một ảnh.</li>
      </ol>
      <h3>Phím tắt</h3>
      <ul><li><b>→</b> bước tiếp theo (hoặc bắt đầu), <b>←</b> lùi một bước, <b>Space</b> tự chạy / tạm dừng.</li></ul>
      <h3>Lưu ý</h3>
      <ul>
        <li>DeepLab cần Internet ở lần chạy đầu để tải TensorFlow.js và mô hình (vài MB).</li>
        <li>Ảnh bạn tải lên chỉ được xử lý trên trình duyệt, không gửi lên máy chủ.</li>
        <li>Với phát triển vùng, có thể bấm trực tiếp lên ảnh để chọn điểm gốc.</li>
      </ul>
    </div>`;
}

// ---------- Chân trang ----------
function veChanTrang() {
  const T = THONG_TIN_DO_AN;
  document.getElementById("siteFooter").innerHTML = `
    <div class="ft">
      <div><h4>Thẻ phòng lab</h4><div class="idcard">
        ĐỀ TÀI › <b>${T.deTai}</b><br>
        SINH VIÊN › <b>${T.sinhVien}</b> · ${T.mssv} · ${T.lop}<br>
        HƯỚNG DẪN › <b>${T.gvhd}</b><br>
        ĐƠN VỊ › ${T.khoa} · ${T.truong} · ${T.nam}</div></div>
      <div><h4>Thí nghiệm</h4>${ALGORITHMS.map(a => `<a href="#/algo/${a.id}">${maPX(a)} · ${tenNgan(a)}</a>`).join("")}</div>
      <div><h4>Phòng lab</h4>
        <a href="#/">Tổng quan</a><a href="#/so-sanh">Đối chiếu phương pháp</a><a href="#/gioi-thieu">Hồ sơ dự án</a>
        <a href="#/huong-dan">Quy trình sử dụng</a><a href="${T.github}" target="_blank" rel="noopener">Mã nguồn GitHub ↗</a></div>
    </div>`;
}

document.getElementById("menuBtn").onclick = () => document.getElementById("topnav").classList.toggle("open");
renderTopNav();
renderSidebar();
veChanTrang();
window.addEventListener("hashchange", router);
router();
