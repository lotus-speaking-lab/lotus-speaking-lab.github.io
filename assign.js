/* Lotus Speaking Lab – Giao bài có thời gian bắt đầu / kết thúc */
(function () {
  const css = document.createElement("style");
  css.textContent = `
  .gb{background:#fff;border-radius:18px;padding:14px;box-shadow:var(--sh);border-left:6px solid var(--gbc,#7c3aed);cursor:pointer}
  .gb .gt{font-family:var(--fd);font-size:17px;font-weight:800}
  .gb .gm{font-size:13px;color:var(--muted);margin:2px 0 8px}
  .gbp{display:inline-flex;align-items:center;gap:4px;border-radius:999px;padding:4px 10px;font-size:13px;font-weight:700;margin:0 6px 6px 0}
  .gb-open{background:#fff7ed;color:#c2410c}.gb-wait{background:#f1f5f9;color:#475569}.gb-end{background:#f5f3ff;color:#6d28d9}
  .gbok{background:#dcfce7;color:#166534}.gbno{background:#fee2e2;color:#991b1b}.gbtodo{background:#eef2ff;color:#3730a3}
  input[type=datetime-local],input[type=number]{width:100%;border:1.5px solid var(--line);background:#faf9ff;border-radius:13px;padding:10px 12px;font-size:16px}
  .tg{border:1.5px solid var(--line);background:#fff;border-radius:12px;padding:8px 12px;font-weight:700;cursor:pointer;margin:0 6px 6px 0}
  .tg.on{border-color:var(--g2);background:#f5f3ff;color:var(--g2)}
  .tbox{border:1.5px solid var(--line);border-radius:16px;padding:12px;display:flex;flex-direction:column;gap:8px}
  input[type=date]{width:100%;border:1.5px solid var(--line);background:#faf9ff;border-radius:13px;padding:10px 12px;font-size:16px}
  .gbbanner{background:linear-gradient(135deg,#fff7ed,#fdf2f8);border:1px solid #fed7aa;border-radius:16px;padding:12px 14px;margin-top:12px;font-size:14px}`;
  document.head.appendChild(css);

  const TEN = { read: "Read aloud", interview: "Interview", long: "Long turn" };
  const fmtT = ms => new Date(ms).toLocaleString("vi-VN", { hour: "2-digit", minute: "2-digit", weekday: "short", day: "2-digit", month: "2-digit" });
  function conLai(ms) {
    let s = Math.max(0, Math.floor(ms / 60000)); const d = Math.floor(s / 1440); s -= d * 1440; const h = Math.floor(s / 60), m = s % 60;
    return d ? `${d} ngày ${h} giờ` : h ? `${h} giờ ${m} phút` : `${m} phút`;
  }
  function trangThai(g, now) {
    if (now < g.batDau) return { k: "wait", t: "🔒 Mở lúc " + fmtT(g.batDau), c: "#94a3b8" };
    if (now <= g.ketThuc) return { k: "open", t: "⏳ Còn " + conLai(g.ketThuc - now) + " · hạn " + fmtT(g.ketThuc), c: "#f97316" };
    return { k: "end", t: "Đã kết thúc " + fmtT(g.ketThuc), c: "#7c3aed" };
  }
  const tenUnit = (u) => (S.units && S.units[u - 1] ? S.units[u - 1].t : "");

  /* ---------- Gọi máy chủ: giữ danh sách bài giao ---------- */
  const _api = api;
  api = async function (fn, ...args) {
    const d = await _api(fn, ...args);
    if (fn === "dangNhapHS" && d) S.baiGiao = d.baiGiao || [];
    if (fn === "chamBai") _api("baiGiaoHS", S.ma, S.pin).then(b => { S.baiGiao = b || []; }).catch(() => {});
    return d;
  };

  /* ---------- HỌC SINH: mục Bài thầy giao ---------- */
  function cardHS(g, now) {
    const st = trangThai(g, now);
    const chips = g.phans.map(p => {
      const r = (g.ketQua || {})[p] || {};
      if (r.khongLam) return `<span class="gbp gbno">${TEN[p]}: 0 · không làm</span>`;
      if (r.diem != null) return `<span class="gbp gbok">✔ ${TEN[p]}: ${so(r.diem)}</span>`;
      return `<span class="gbp gbtodo">${TEN[p]}: chưa làm</span>`;
    }).join("");
    return `<div class="gb" style="--gbc:${st.c}" data-u="${g.unit}" data-k="${st.k}">
      <div class="row" style="justify-content:space-between;flex-wrap:nowrap"><div class="gt">Unit ${g.unit} · ${esc(tenUnit(g.unit))}</div>${g.tb != null ? `<span class="sc" style="color:${color(g.tb)}">${so(g.tb)}</span>` : ""}</div>
      <div class="gm"><span class="gbp gb-${st.k}">${st.t}</span></div><div>${chips}</div></div>`;
  }
  const _hsHome = hsHome;
  hsHome = function () {
    _hsHome();
    if (S.baiGiao === undefined && S.ma) { S.baiGiao = []; _api("baiGiaoHS", S.ma, S.pin).then(b => { S.baiGiao = b || []; if (S.man === "home" && S.vai === "hs") hsHome(); }).catch(() => {}); return; }
    const list = S.baiGiao || []; if (!list.length) return;
    const now = Date.now();
    const dang = list.filter(g => now <= g.ketThuc), cu = list.filter(g => now > g.ketThuc).slice(-3).reverse();
    const hero = document.querySelector(".hero"); if (!hero) return;
    hero.insertAdjacentHTML("afterend", `<div class="sec"><h2>📌 Bài thầy giao</h2><span class="hint">${dang.length} bài đang/sắp mở</span></div>
      <div class="stack">${dang.map(g => cardHS(g, now)).join("") || `<p class="hint">Hiện chưa có bài nào đang mở.</p>`}
      ${cu.length ? `<div class="eyebrow" style="margin-top:6px">Đã kết thúc gần đây</div>` + cu.map(g => cardHS(g, now)).join("") : ""}</div>
      <p class="hint" style="margin-top:8px">Chỉ lượt nói <b>trong thời gian mở bài</b> mới được tính điểm. Hết hạn mà chưa làm = <b>0 điểm</b>.</p>`);
    document.querySelectorAll(".gb").forEach(c => c.onclick = () => {
      if (c.dataset.k === "wait") { toast("Bài này chưa mở."); return; }
      go("unit", { unit: +c.dataset.u - 1 });
    });
  };
  const _hsUnit = hsUnit;
  hsUnit = function () {
    _hsUnit();
    const now = Date.now();
    const gs = (S.baiGiao || []).filter(g => g.unit === S.unit + 1 && now <= g.ketThuc);
    if (!gs.length) return;
    const head = document.querySelector(".uhead"); if (!head) return;
    head.insertAdjacentHTML("afterend", gs.map(g => {
      const st = trangThai(g, now);
      return `<div class="gbbanner">📌 <b>Bài thầy giao:</b> ${g.phans.map(p => TEN[p]).join(", ")}<br>${st.t}<br><span class="hint">${st.k === "open" ? "Làm ngay bây giờ để được tính điểm." : "Bây giờ em vẫn luyện được, nhưng chưa tính điểm cho bài giao."}</span></div>`;
    }).join(""));
  };

  /* ---------- GIÁO VIÊN: thêm tab Giao bài ---------- */
  veGV = function () {
    clean(); setTop(`<button class="tb" id="tOut">Đăng xuất</button>`); $("tOut").onclick = dangXuat;
    const T = [["diem", "📊 Điểm"], ["giao", "📌 Giao bài"], ["lop", "🏫 Lớp"], ["cai", "⚙️ Cài đặt"]];
    $("app").innerHTML = `<div class="tabs">${T.map(([k, t]) => `<button data-t="${k}" class="${S.gvTab === k ? "on" : ""}">${t}</button>`).join("")}</div><div id="gv" style="margin-top:14px"></div>`;
    document.querySelectorAll(".tabs button").forEach(b => b.onclick = () => { S.gvTab = b.dataset.t; veGV(); });
    ({ diem: gvDiem, giao: gvGiao, lop: gvLop, cai: gvCai }[S.gvTab] || gvDiem)();
    if (!S.gv.cfg.coKey) $("gv").insertAdjacentHTML("afterbegin", `<div class="note" style="margin-bottom:12px">⚠️ Chưa có key Gemini – học sinh chưa được chấm. Vào tab <b>⚙️ Cài đặt</b> để thêm.</div>`);
  };

  const pad = n => String(n).padStart(2, "0");
  const toD = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const toH = d => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  const GIO = (() => { const a = []; for (let h = 0; h <= 23; h++) for (const m of [0, 30]) a.push(`${pad(h)}:${pad(m)}`); a.push("23:59"); return a; })();

  function gvGiao() {
    const g = $("gv"), L = S.gv.lops;
    if (!L.length) { g.insertAdjacentHTML("beforeend", `<div class="card"><p class="hint">Chưa có lớp nào. Vào tab 🏫 Lớp để tải danh sách trước.</p></div>`); return; }
    const st = new Date(); st.setMinutes(0, 0, 0); st.setHours(st.getHours() + 1);
    const en = new Date(st); en.setDate(en.getDate() + 7); en.setHours(21, 0, 0, 0);
    const chon = new Set([S.lop && L.some(l => l.lop === S.lop) ? S.lop : L[0].lop]);
    const phans = new Set(["read", "interview", "long"]);
    g.insertAdjacentHTML("beforeend", `<div class="card stack"><h2 style="font-size:22px">📌 Giao bài mới</h2>
      <div><div class="eyebrow" style="margin-bottom:6px">Lớp (chọn được nhiều lớp)</div><div id="gL">${L.map(l => `<button class="tg ${chon.has(l.lop) ? "on" : ""}" data-l="${esc(l.lop)}">${esc(l.lop)} <small class="hint">K${l.khoi}</small></button>`).join("")}</div></div>
      <label class="f">Unit<select id="gU"></select></label>
      <div><div class="eyebrow" style="margin-bottom:6px">Phần bài</div><div id="gP">${["read", "interview", "long"].map(p => `<button class="tg on" data-p="${p}">${PHAN[p].ic} ${TEN[p]}</button>`).join("")}</div></div>
      <div class="tbox"><div class="eyebrow">🟢 Mở bài</div>
        <div class="row"><label class="f grow">Ngày<input type="date" id="gSd" value="${toD(st)}"></label><label class="f grow">Giờ<select id="gSh">${GIO.map(h => `<option ${h === toH(st) ? "selected" : ""}>${h}</option>`).join("")}</select></label></div>
        <div><button class="tg" data-sn="now">Ngay bây giờ</button><button class="tg" data-sn="0">Hôm nay</button><button class="tg" data-sn="1">Ngày mai</button></div></div>
      <div class="tbox"><div class="eyebrow">🔴 Đóng bài (hạn nộp)</div>
        <div class="row"><label class="f grow">Ngày<input type="date" id="gEd" value="${toD(en)}"></label><label class="f grow">Giờ<select id="gEh">${GIO.map(h => `<option ${h === toH(en) ? "selected" : ""}>${h}</option>`).join("")}</select></label></div>
        <div><span class="hint">Sau ngày mở: </span>${[["1 ngày", 1], ["3 ngày", 3], ["1 tuần", 7], ["2 tuần", 14]].map(([t, d]) => `<button class="tg" data-d="${d}">${t}</button>`).join("")}</div></div>
      <div class="okbox" id="gSum"></div>
      <div class="note">Chỉ lượt nói <b>trong khoảng thời gian này</b> mới được tính. Làm nhiều lần lấy điểm cao nhất. <b>Hết hạn mà không làm = 0 điểm.</b></div>
      <button class="btn full" id="gGo">📌 Giao bài</button></div>
      <div class="sec"><h2>Bài đã giao</h2><button class="btn soft sm" id="gRf">↻ Tải lại</button></div><div id="gList"><div class="spin"></div></div>`);
    const veUnit = () => {
      const k = (L.find(l => chon.has(l.lop)) || L[0]).khoi;
      const cur = $("gU").value || "1";
      $("gU").innerHTML = S.gv.units[k].map((t, i) => `<option value="${i + 1}" ${String(i + 1) === cur ? "selected" : ""}>Unit ${i + 1} – ${esc(t)}</option>`).join("");
    };
    veUnit();
    document.querySelectorAll("#gL .tg").forEach(b => b.onclick = () => { const l = b.dataset.l; chon.has(l) ? chon.delete(l) : chon.add(l); b.classList.toggle("on", chon.has(l)); veUnit(); });
    document.querySelectorAll("#gP .tg").forEach(b => b.onclick = () => { const p = b.dataset.p; phans.has(p) ? phans.delete(p) : phans.add(p); b.classList.toggle("on", phans.has(p)); });
    const layS = () => new Date($("gSd").value + "T" + $("gSh").value), layE = () => new Date($("gEd").value + "T" + $("gEh").value);
    const datGio = (id, d) => { const sel = $(id); const h = toH(d); if (![...sel.options].some(o => o.value === h)) sel.insertAdjacentHTML("afterbegin", `<option>${h}</option>`); sel.value = h; };
    const tomTat = () => { const a = layS(), b = layE(); $("gSum").className = (isNaN(a) || isNaN(b) || b <= a) ? "err" : "okbox";
      $("gSum").innerHTML = (isNaN(a) || isNaN(b)) ? "Chọn đủ ngày và giờ." : b <= a ? "Giờ đóng phải sau giờ mở." : `Mở: <b>${fmtT(a)}</b><br>Đóng: <b>${fmtT(b)}</b> · học sinh có ${conLai(b - a)} để làm`; };
    ["gSd", "gSh", "gEd", "gEh"].forEach(id => $(id).onchange = tomTat);
    document.querySelectorAll("[data-sn]").forEach(b => b.onclick = () => {
      const d = new Date(); if (b.dataset.sn === "now") { $("gSd").value = toD(d); datGio("#gSh", d); }
      else { d.setDate(d.getDate() + +b.dataset.sn); $("gSd").value = toD(d); if (b.dataset.sn === "1") $("gSh").value = "07:00"; }
      tomTat(); });
    document.querySelectorAll("[data-d]").forEach(b => b.onclick = () => { const s = layS(); if (isNaN(s)) return; s.setDate(s.getDate() + +b.dataset.d); $("gEd").value = toD(s); $("gEh").value = "21:00"; tomTat(); });
    tomTat();
    $("gRf").onclick = () => taiDS();
    $("gGo").onclick = async () => {
      const bd = layS().getTime(), kt = layE().getTime();
      if (!chon.size) return toast("Chọn ít nhất 1 lớp");
      if (!phans.size) return toast("Chọn ít nhất 1 phần bài");
      if (!(kt > bd)) return toast("Thời gian kết thúc phải sau bắt đầu");
      dangCho("gGo", "Đang giao bài…");
      try {
        const ds = await api("giaoBai", S.mk, { lops: [...chon], unit: +$("gU").value, phans: ["read", "interview", "long"].filter(p => phans.has(p)), batDau: bd, ketThuc: kt });
        toast("✔ Đã giao bài cho " + [...chon].join(", ")); veList(ds);
      } catch (e) { toast(loi(e)); }
      const b = $("gGo"); if (b) { b.disabled = false; b.textContent = "📌 Giao bài"; }
    };
    taiDS();
  }
  async function taiDS() {
    const box = $("gList"); if (!box) return; box.innerHTML = `<div class="spin"></div>`;
    try { veList(await api("dsGiaoBai", S.mk)); } catch (e) { box.innerHTML = `<div class="err">${esc(loi(e))}</div>`; }
  }
  function veList(ds) {
    const box = $("gList"); if (!box) return; const now = Date.now();
    if (!ds.length) { box.innerHTML = `<p class="hint">Chưa giao bài nào.</p>`; return; }
    box.innerHTML = `<div class="stack">${ds.map(g => {
      const st = trangThai(g, now), k = (S.gv.lops.find(l => l.lop === g.lop) || {}).khoi;
      const tu = k && S.gv.units[k] ? S.gv.units[k][g.unit - 1] : "";
      return `<div class="card" style="border-left:6px solid ${st.c}"><div class="row" style="justify-content:space-between"><b style="font-family:var(--fd);font-size:17px">${esc(g.lop)} · Unit ${g.unit}${tu ? " – " + esc(tu) : ""}</b><span class="gbp gb-${st.k}" style="margin:0">${st.k === "open" ? "Đang mở" : st.k === "wait" ? "Sắp mở" : "Đã kết thúc"}</span></div>
        <div class="hint">${g.phans.map(p => TEN[p]).join(" · ")}</div>
        <div class="hint">${fmtT(g.batDau)} → ${fmtT(g.ketThuc)}</div>
        <div style="margin:6px 0"><b>${g.xong}/${g.siSo}</b> em đã làm đủ</div>
        <div class="row"><button class="btn sm" data-x="${esc(g.id)}">📊 Xem điểm</button><button class="btn red sm" data-del="${esc(g.id)}">🗑️ Xóa</button></div></div>`;
    }).join("")}</div>`;
    box.querySelectorAll("[data-x]").forEach(b => b.onclick = () => xemDiem(b.dataset.x));
    box.querySelectorAll("[data-del]").forEach(b => b.onclick = async () => {
      if (!confirm("Xóa bài giao này? (Điểm luyện của học sinh vẫn giữ trong Google Sheet)")) return;
      try { veList(await api("xoaGiaoBai", S.mk, b.dataset.del)); toast("Đã xóa"); } catch (e) { toast(loi(e)); }
    });
  }
  async function xemDiem(id) {
    const m = document.createElement("div"); m.className = "modal";
    m.innerHTML = `<div class="card"><div class="row" style="justify-content:space-between"><h2 style="font-size:21px" id="dT">Điểm bài giao</h2><button class="btn soft sm" id="dX">Đóng</button></div><div id="dB"><div class="spin"></div></div></div>`;
    document.body.appendChild(m); m.onclick = e => { if (e.target === m) m.remove(); }; m.querySelector("#dX").onclick = () => m.remove();
    try {
      const d = await api("diemGiaoBai", S.mk, id), g = d.bai, het = d.now > g.ketThuc;
      const k = (S.gv.lops.find(l => l.lop === g.lop) || {}).khoi, tu = k ? S.gv.units[k][g.unit - 1] : "";
      m.querySelector("#dT").textContent = `${g.lop} · Unit ${g.unit}${tu ? " – " + tu : ""}`;
      const cell = r => r.khongLam ? `<td class="num" style="color:#dc2626">0 ✗</td>` : r.diem != null ? `<td class="num" style="color:${color(r.diem)}">${so(r.diem)}</td>` : `<td class="num" style="color:#c4c1dc">–</td>`;
      m.querySelector("#dB").innerHTML = `<div class="hint" style="margin:4px 0 8px">${fmtT(g.batDau)} → ${fmtT(g.ketThuc)} · ${het ? "Đã kết thúc: ai không làm bị 0 điểm." : "Đang mở: “–” là chưa làm."}</div>
        <div class="tscroll"><table class="tbl"><thead><tr><th>#</th><th>Họ tên</th>${g.phans.map(p => `<th class="num">${TEN[p]}</th>`).join("")}<th class="num">TB</th></tr></thead><tbody>
        ${d.hs.map(h => `<tr><td>${h.stt}</td><td><b>${esc(h.ten)}</b><div class="hint">${esc(h.ma)}</div></td>${g.phans.map(p => cell(h.phan[p] || {})).join("")}<td class="num" style="color:${h.tb == null ? "#c4c1dc" : color(h.tb)}">${h.tb == null ? "–" : so(h.tb)}</td></tr>`).join("")}
        </tbody></table></div><button class="btn full" id="dCsv" style="margin-top:12px">⬇️ Xuất Excel</button>`;
      m.querySelector("#dCsv").onclick = () => {
        const q = s => `"${String(s ?? "").replace(/"/g, '""')}"`, num = v => v == null ? "" : String(v).replace(".", ",");
        const lines = [q(`Lotus Speaking Lab – ${g.lop} – Unit ${g.unit} ${tu} – ${fmtT(g.batDau)} → ${fmtT(g.ketThuc)}`),
          ["STT", "Mã", "Họ tên", ...g.phans.map(p => TEN[p]), "TB"].map(q).join(",")]
          .concat(d.hs.map(h => [h.stt, q(h.ma), q(h.ten), ...g.phans.map(p => num((h.phan[p] || {}).diem)), num(h.tb)].join(",")));
        const blob = new Blob(["﻿" + lines.join("\r\n")], { type: "text/csv;charset=utf-8" });
        const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `BaiGiao_${g.lop}_Unit${g.unit}.csv`; document.body.appendChild(a); a.click(); a.remove();
      };
    } catch (e) { m.querySelector("#dB").innerHTML = `<div class="err">${esc(loi(e))}</div>`; }
  }
})();
