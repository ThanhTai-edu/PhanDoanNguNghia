// ===== Điều hướng, giao diện và bộ phát mô phỏng =====
const app = document.getElementById("app");
const sidebar = document.getElementById("sidebar");
const layout = document.getElementById("layout");

const escapeHtml = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const boDau = s => s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase();
const tenNgan = a => a.name.split(/[:(]/)[0].trim();
const soChuong = gid => GROUPS.findIndex(g => g.id === gid) + 1;
const soMuc = a => `${soChuong(a.group)}.${ALGORITHMS.filter(x => x.group === a.group).indexOf(a) + 1}`;

// ---------- Ảnh đang chọn ----------
const ANH_MAU_CV = ANH_MAU.map(m => veAnhMau(m, 480, 320));
const anh = { nguon: ANH_MAU_CV[0], ten: ANH_MAU[0].ten };

// ---------- Menu ----------
function renderTopNav() {
  document.getElementById("topnav").innerHTML = `<a href="#/" data-g="bia">Trang bìa</a>` +
    GROUPS.map(g => {
      const dau = ALGORITHMS.find(a => a.group === g.id);
      return `<a href="#/algo/${dau.id}" data-g="${g.id}">Ch. ${soChuong(g.id)} · ${g.name}</a>`;
    }).join("") +
    `<a href="#/so-sanh" data-g="so-sanh">So sánh</a><a href="#/gioi-thieu" data-g="gioi-thieu">Giới thiệu</a>`;
}

function renderSidebar() {
  sidebar.innerHTML = `<div class="toc-title">Mục lục</div><a class="nav-home" href="#/">Trang bìa</a>` +
    GROUPS.map(g => `<div class="nav-group"><div class="nav-title"><span class="so">${soChuong(g.id)}</span>${g.name}</div>` +
      ALGORITHMS.filter(a => a.group === g.id).map(a => `<a class="nav-link" data-id="${a.id}" href="#/algo/${a.id}"><span class="so">${soMuc(a)}</span>${tenNgan(a)}</a>`).join("") +
      `</div>`).join("") +
    `<div class="nav-group"><div class="nav-title"><span class="so">∗</span>Phụ lục</div>
      <a class="nav-link" data-id="so-sanh" href="#/so-sanh"><span class="so">A</span>So sánh các phương pháp</a>
      <a class="nav-link" data-id="gioi-thieu" href="#/gioi-thieu"><span class="so">B</span>Giới thiệu đồ án</a>
      <a class="nav-link" data-id="huong-dan" href="#/huong-dan"><span class="so">C</span>Hướng dẫn sử dụng</a>
    </div>`;
}

function highlightNav(id) {
  sidebar.querySelectorAll(".nav-link").forEach(a => a.classList.toggle("active", a.dataset.id === id));
  const algo = ALGORITHMS.find(a => a.id === id);
  const g = algo ? algo.group : (id || "bia");
  document.querySelectorAll("#topnav a").forEach(a => a.classList.toggle("active", a.dataset.g === g));
}

// ---------- Bộ định tuyến ----------
function router() {
  dungTuChay();
  const hash = location.hash || "#/";
  const [, trang, id] = hash.split("/");
  sidebar.classList.remove("open");
  layout.classList.toggle("home", !trang);
  if (trang === "algo" && ALGORITHMS.some(a => a.id === id)) { renderAlgoPage(ALGORITHMS.find(a => a.id === id)); highlightNav(id); }
  else if (trang === "so-sanh") { renderSoSanh(); highlightNav("so-sanh"); }
  else if (trang === "gioi-thieu") { renderGioiThieu(); highlightNav("gioi-thieu"); }
  else if (trang === "huong-dan") { renderHuongDan(); highlightNav("huong-dan"); }
  else { renderHome(); highlightNav(""); }
  window.scrollTo(0, 0);
}

// ---------- Trang bìa ----------
function timKiem(text) {
  const q = boDau(text.trim());
  if (!q) return [];
  return ALGORITHMS.filter(a => boDau(a.name + " " + a.short + " " + (a.tuKhoa || "")).includes(q));
}

function renderHome() {
  const T = THONG_TIN_DO_AN;
  app.innerHTML = `
    <section class="cover">
      <div class="kicker">${T.hocPhan} · ${T.truong}</div>
      <h1>Phân đoạn ngữ nghĩa ảnh số</h1>
      <p class="lead">Một cuốn sách nhỏ có thể chạy được: đọc lý thuyết, rồi xem từng thuật toán làm việc trên ảnh, từng bước một.</p>
      <div class="meta">${T.sinhVien} · Hướng dẫn: ${T.gvhd} · ${T.nam}</div>
      <div class="ornament">❦ ❦ ❦</div>
    </section>
    <section class="abstract">
      <h2>Tóm tắt</h2>
      <p>Phân đoạn ngữ nghĩa là bài toán gán cho <em>mỗi điểm ảnh</em> một nhãn lớp như người, xe, bầu trời. Khác với phân loại ảnh
      (một nhãn cho cả ảnh) và phát hiện đối tượng (một khung bao cho mỗi vật), phân đoạn ngữ nghĩa cho biết chính xác vật nằm ở những điểm ảnh nào.</p>
      <p>Tài liệu đi từ các phương pháp truyền thống (ngưỡng, phân cụm, phát triển vùng), qua các khối xây dựng của mạng nơ-ron tích chập
      (tích chập, tích chập giãn nở, FCN) tới mô hình DeepLab chạy thật trên trình duyệt, và kết thúc bằng các độ đo đánh giá.</p>
      <div class="search-box">
        <span>Tra cứu:</span>
        <input id="searchInput" placeholder="otsu, k-means, deeplab, iou…" autocomplete="off">
        <div class="suggest hidden" id="suggest"></div>
      </div>
    </section>
    <section class="chapter-list">
      <h2>Mục lục</h2>
      ${GROUPS.map(g => `
        <div class="chapter">
          <div class="chapter-head"><span class="num">Chương ${soChuong(g.id)}</span><h3>${g.name}</h3></div>
          <p class="chapter-desc">${g.mo}</p>
          ${ALGORITHMS.filter(a => a.group === g.id).map(a => `
            <a class="toc-row" href="#/algo/${a.id}"><span class="so">${soMuc(a)}</span>
              <div><h4>${a.name}</h4><p>${a.short}</p></div><span class="go">đọc →</span></a>`).join("")}
        </div>`).join("")}
      <div class="chapter">
        <div class="chapter-head"><span class="num">Phụ lục</span><h3>Thực hành & thông tin</h3></div>
        <a class="toc-row" href="#/so-sanh"><span class="so">A</span><div><h4>So sánh các phương pháp</h4><p>Chạy Otsu, K-means và DeepLab trên cùng một ảnh.</p></div><span class="go">đọc →</span></a>
        <a class="toc-row" href="#/gioi-thieu"><span class="so">B</span><div><h4>Giới thiệu đồ án</h4><p>Mục tiêu, công nghệ, cấu trúc mã nguồn.</p></div><span class="go">đọc →</span></a>
        <a class="toc-row" href="#/huong-dan"><span class="so">C</span><div><h4>Hướng dẫn sử dụng</h4><p>Cách điều khiển mô phỏng và phím tắt.</p></div><span class="go">đọc →</span></a>
      </div>
    </section>
    <section class="howto">
      <h2>Cách đọc tài liệu này</h2>
      <ol>${TINH_NANG.map(f => `<li><b>${f.ten}.</b> ${f.mo}</li>`).join("")}</ol>
    </section>`;
  const inp = document.getElementById("searchInput"), sug = document.getElementById("suggest");
  inp.addEventListener("input", () => {
    const kq = timKiem(inp.value);
    sug.classList.toggle("hidden", !inp.value.trim());
    sug.innerHTML = kq.length ? kq.map(a => `<a href="#/algo/${a.id}">${soMuc(a)} ${a.name}<small>${a.short}</small></a>`).join("")
      : `<a>Không tìm thấy mục phù hợp</a>`;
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
    <label class="upload"><input type="file" accept="image/*" id="fileInput"><span>Tải ảnh từ máy…</span></label></div>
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
    <div class="crumb">Chương ${soChuong(g.id)} · ${g.name} · Mục ${soMuc(algo)}</div>
    <h1 class="page-title">${algo.name}</h1>
    <p class="page-desc">${algo.short}</p>
    <div class="tabs"><button class="tab on" data-t="sim">Mô phỏng</button><button class="tab" data-t="ly">Lý thuyết</button></div>
    <div id="tabSim">
      <div class="sim-grid">
        <div class="panel input-box">
          <h4>Dữ liệu đầu vào</h4>
          <div id="inputForm">${algo.dungAnh ? chonAnhHtml() : ""}${algo.inputs.map(renderInput).join("")}</div>
          <div class="actions">
            <button class="btn primary" id="btnStart">Bắt đầu mô phỏng</button>
            <button class="btn" id="btnReset">Làm lại</button>
          </div>
          <div id="loiNhap"></div>
          <p class="shortcut">Phím tắt: ← → lùi/tiến một bước, Space tự chạy.</p>
        </div>
        <div class="panel">
          <div class="problem" id="problem"></div>
          <div class="stage" id="stage"></div>
          <div class="controls">
            <button class="btn small" id="btnFirst" title="Về đầu">⇤</button>
            <button class="btn small" id="btnPrev" title="Lùi">←</button>
            <button class="btn small" id="btnPlay">Tự chạy</button>
            <button class="btn small" id="btnNext" title="Tiến">→</button>
            <button class="btn small" id="btnLast" title="Đến cuối">⇥</button>
            <span class="speed-lb">tốc độ</span><input type="range" id="speed" min="1" max="10" value="5">
            <span class="count" id="stepCount">Chưa bắt đầu</span>
          </div>
          <div class="sub-grid">
            <div><div class="box-title">Thuật toán ${soMuc(algo)} (mã giả)</div><div class="pseudo" id="pseudo"></div></div>
            <div><div class="box-title">Nhật ký các bước</div><div class="log" id="log"></div></div>
          </div>
          <p class="complexity">${algo.complexity}.</p>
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
    stage.appendChild(khung(cv, "Ảnh đầu vào – nhấn \"Bắt đầu mô phỏng\""));
    danhSoHinh(stage);
  } else {
    stage.innerHTML = `<p style="font-style:italic;color:var(--ink-soft)">Nhấn <b>Bắt đầu mô phỏng</b> để xem từng bước.</p>`;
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
  document.getElementById("log").innerHTML = sim.steps.slice(0, i + 1).map((x, k) => `<div>${k + 1}. ${escapeHtml(x.log)}</div>`).join("");
  const log = document.getElementById("log");
  log.scrollTop = log.scrollHeight;
  updateStepCount();
  if (i === sim.steps.length - 1) dungTuChay();
}

function danhSoHinh(stage) {
  stage.querySelectorAll(".view .cap, .grid-cap").forEach((c, k) => {
    if (c.textContent) c.innerHTML = `<b>Hình ${soMuc(sim.algo)}.${k + 1}.</b> ` + c.innerHTML;
  });
}

function highlightLine(n) {
  document.querySelectorAll("#pseudo div").forEach((d, k) => d.classList.toggle("on", k === n));
}

function updateStepCount() {
  const el = document.getElementById("stepCount");
  if (el) el.textContent = sim.steps.length ? `Bước ${sim.index + 1} / ${sim.steps.length}` : "Chưa bắt đầu";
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
    <div class="crumb">Phụ lục A</div>
    <h1 class="page-title">So sánh các phương pháp</h1>
    <p class="page-desc">Chạy các thuật toán trên cùng một ảnh và so sánh kết quả, thời gian xử lý.</p>
    <div class="sim-grid">
      <div class="panel input-box">
        <h4>Chọn ảnh</h4><div id="inputForm">${chonAnhHtml()}</div>
        <label style="display:flex;gap:8px;align-items:center;font-size:15px;margin-bottom:12px"><input type="checkbox" id="coDeepLab" checked> Chạy cả DeepLab (cần Internet ở lần đầu)</label>
        <button class="btn primary" id="btnCmp">Chạy so sánh</button>
        <div id="cmpMsg"></div>
      </div>
      <div class="panel">
        <div class="cmp-grid" id="cmpGrid"><p style="font-style:italic;color:var(--ink-soft)">Nhấn "Chạy so sánh" để bắt đầu.</p></div>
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
    const d = document.createElement("div"); d.className = "cap"; d.innerHTML = `<b>Hình A.${so}.</b> ${mo || ""}`; p.appendChild(d);
    grid.appendChild(p);
  };
  o(canvasTuRGBA(img.data, img.w, img.h), "Ảnh gốc", `${img.w}×${img.h}`);
  const doThoiGian = f => { const t = performance.now(); const r = f(); return [r, performance.now() - t]; };
  const algo = id => ALGORITHMS.find(a => a.id === id);

  const [r1, t1] = doThoiGian(() => algo("otsu").run({ buoc: "1" }, img));
  const s1 = r1.steps[r1.steps.length - 1];
  const n1 = Uint8Array.from(r1.data.gray, g => g > s1.tStar ? 1 : 0);
  o(canvasTuNhan(n1, img.w, img.h, [[42, 37, 33], [230, 196, 110]]), "Otsu", `t* = ${s1.tStar} · ${t1.toFixed(0)} ms`);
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
  document.getElementById("cmpTable").innerHTML = `<table class="stat-table" style="margin-top:26px"><caption style="font-style:italic;margin-bottom:6px">Bảng A.1. Tóm tắt kết quả</caption>
    <tr><th>Phương pháp</th><th>Loại</th><th>Kết quả</th><th>Thời gian</th></tr>
    ${dong.map(r => `<tr><td><b>${r[0]}</b></td><td>${r[1]}</td><td>${escapeHtml(r[2])}</td><td>${r[3].toFixed(0)} ms</td></tr>`).join("")}</table>
    <p style="font-size:15.5px;margin-top:14px">Otsu và K-means chỉ chia ảnh theo màu/độ sáng; DeepLab gán <b>tên lớp</b> cho từng điểm ảnh – đó là khác biệt giữa
    phân đoạn thông thường và phân đoạn <b>ngữ nghĩa</b>. Thời gian DeepLab không tính lần tải mô hình.</p>`;
  btn.disabled = false;
}

// ---------- Giới thiệu & hướng dẫn ----------
function renderGioiThieu() {
  sim.algo = null;
  const T = THONG_TIN_DO_AN;
  app.innerHTML = `
    <div class="crumb">Phụ lục B</div>
    <h1 class="page-title">Giới thiệu đồ án</h1>
    <p class="page-desc">${T.hocPhan} · ${T.khoa} · ${T.truong}</p>
    <div class="theory">
      <table class="info-table">
        <tr><td>Đề tài</td><td><b>${T.deTai}</b></td></tr>
        <tr><td>Sinh viên thực hiện</td><td>${T.sinhVien} – MSSV ${T.mssv} – Lớp ${T.lop}</td></tr>
        <tr><td>Giảng viên hướng dẫn</td><td>${T.gvhd}</td></tr>
        <tr><td>Năm thực hiện</td><td>${T.nam}</td></tr>
        <tr><td>Mã nguồn</td><td><a href="${T.github}" target="_blank" rel="noopener" style="color:var(--accent)">${T.github}</a></td></tr>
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
    <div class="crumb">Phụ lục C</div>
    <h1 class="page-title">Hướng dẫn sử dụng</h1>
    <p class="page-desc">Các bước để xem một thuật toán chạy.</p>
    <div class="theory">
      <ol>
        <li>Chọn một mục ở <b>Mục lục</b> bên phải (hoặc nút ☰ Mục lục trên điện thoại), thanh chương phía trên, hoặc gõ tên vào ô Tra cứu ở trang bìa.</li>
        <li>Ở khung <b>Dữ liệu đầu vào</b>: chọn ảnh mẫu hoặc tải ảnh từ máy, chỉnh tham số (số cụm K, ngưỡng T, bộ lọc…).</li>
        <li>Nhấn <b>Bắt đầu mô phỏng</b>. Dùng ← → để lùi/tiến từng bước, <b>Tự chạy</b> để xem liên tục, thanh <b>Tốc độ</b> để chỉnh nhanh chậm.</li>
        <li>Theo dõi dòng mã giả được tô sáng và phần <b>Nhật ký</b> giải thích từng bước.</li>
        <li>Mở tab <b>Lý thuyết</b> để đọc ý tưởng, công thức và ưu nhược điểm.</li>
        <li>Vào <b>So sánh</b> để chạy nhiều phương pháp trên cùng một ảnh.</li>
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
    <div class="colophon">
      <div class="orn">❦</div>
      <p><em>${T.deTai}</em></p>
      <p>${T.hocPhan} · ${T.khoa} · ${T.truong} · ${T.nam}</p>
      <p>Sinh viên thực hiện: ${T.sinhVien} (${T.mssv}, ${T.lop}) · Giảng viên hướng dẫn: ${T.gvhd}</p>
      <div class="links">
        <a href="#/">Trang bìa</a><a href="#/gioi-thieu">Giới thiệu đồ án</a><a href="#/huong-dan">Hướng dẫn sử dụng</a>
        <a href="${T.github}" target="_blank" rel="noopener">Mã nguồn trên GitHub</a>
      </div>
    </div>`;
}

document.getElementById("menuBtn").onclick = () => sidebar.classList.toggle("open");
renderTopNav();
renderSidebar();
veChanTrang();
window.addEventListener("hashchange", router);
router();
