/* ==========================================================================
   DekN Admin Web Portal Prototype (A-01 to A-07, Desktop Wide 1280px+)
   Neutral terminology: "พาร์ทเนอร์" everywhere
   ========================================================================== */

(function () {
  const H = window.DEKN_HELPERS;
  const D = window.DEKN_DATA;

  const MENU = [
    { id: "A-01", label: "อนุมัติพาร์ทเนอร์" },
    { id: "A-02", label: "รายการถอน" },
    { id: "A-03", label: "ข้อร้องเรียน" },
    { id: "A-04", label: "รีวิว" },
    { id: "A-05", label: "รายงานลูกค้าและพาร์ทเนอร์" },
    { id: "A-06", label: "เหรียญค้างทั้งระบบ" },
    { id: "A-07", label: "ตั้งค่าโปรโมชั่น" }
  ];

  const state = {
    tab: "A-01",
    demoState: "normal", // normal | empty | loading | error
    queue: JSON.parse(JSON.stringify(D.adminQueuePartners)),
    withdrawals: JSON.parse(JSON.stringify(D.adminWithdrawals)),
    complaints: JSON.parse(JSON.stringify(D.adminComplaints)),
    reviews: JSON.parse(JSON.stringify(D.adminReviews)),
    users: JSON.parse(JSON.stringify(D.adminUsers)),
    escrowJobs: JSON.parse(JSON.stringify(D.adminEscrowJobs)),
    promos: JSON.parse(JSON.stringify(D.adminPromos)),
    systemTotals: {
      topupCoins: 148500,
      bonusCoinsUnexpired: 12400
    },
    userFilter: "ทั้งหมด",
    reviewFilter: "ทั้งหมด",
    modal: null,
    modalData: {}
  };

  window.setDemoState = function (st) { state.demoState = st; render(); };

  window.adminActions = {
    go(id) { state.tab = id; state.modal = null; render(); },
    setDemoState(st) { state.demoState = st; render(); },
    openKycModal(id) { state.modal = "kyc"; state.modalData = { id }; render(); },
    approveKyc(id) {
      const item = state.queue.find((x) => x.id === id);
      if (item) { item.status = "approved"; item.rejectReason = ""; }
      state.modal = null;
      H.showToast(`อนุมัติพาร์ทเนอร์ ${item ? item.name : id} เรียบร้อยแล้ว`);
      render();
    },
    rejectKyc(id) {
      const reason = (document.getElementById("kycRejectReason")?.value || "").trim() || "ภาพบัตรประชาชนไม่ชัดเจน กรุณาถ่ายใหม่";
      const item = state.queue.find((x) => x.id === id);
      if (item) { item.status = "rejected"; item.rejectReason = reason; }
      state.modal = null;
      H.showToast(`ปฏิเสธคำขอ ${id} พร้อมส่งเหตุผลแล้ว`);
      render();
    },
    openSlipAttach(id) { state.modal = "slip"; state.modalData = { id }; render(); },
    approveWithdraw(id) {
      const w = state.withdrawals.find((x) => x.id === id);
      if (!w) return;
      if (!w.eligible) { H.showToast("ยังไม่ครบ 24 ชม. ไม่สามารถอนุมัติโอนได้"); return; }
      const ref = (document.getElementById("adminSlipRef")?.value || "").trim() || ("SLP-25691225-" + Math.floor(1000 + Math.random() * 8999));
      w.status = "paid";
      w.slipRef = ref;
      state.modal = null;
      H.showToast(`อนุมัติและแนบสลิป ${ref} ให้ ${w.partner} แล้ว`);
      render();
    },
    rejectWithdraw(id) {
      const w = state.withdrawals.find((x) => x.id === id);
      if (w) { w.status = "rejected"; }
      H.showToast(`ปฏิเสธคำขอถอน ${id} แล้ว`);
      render();
    },
    resolveComplaint(id, decision) {
      const c = state.complaints.find((x) => x.id === id);
      if (c) { c.status = "resolved"; c.resolution = decision; }
      H.showToast(`ปิดเคส ${id}: ${decision}`);
      render();
    },
    toggleReviewVisibility(id) {
      const r = state.reviews.find((x) => x.id === id);
      if (r) r.hidden = !r.hidden;
      H.showToast(r && r.hidden ? "ซ่อนรีวิวจากหน้าสาธารณะแล้ว" : "แสดงรีวิวอีกครั้งแล้ว");
      render();
    },
    setReviewFilter(f) { state.reviewFilter = f; render(); },
    setUserFilter(f) { state.userFilter = f; render(); },
    togglePromo(id) {
      const p = state.promos.find((x) => x.id === id);
      if (p) p.active = !p.active;
      render();
    },
    addPromo() {
      const title = (document.getElementById("promoTitle")?.value || "").trim();
      const bonus = Number(document.getElementById("promoBonus")?.value || 0);
      const minTopup = Number(document.getElementById("promoMin")?.value || 0);
      const days = Number(document.getElementById("promoDays")?.value || 30);
      if (!title || bonus <= 0) { H.showToast("กรุณาระบุชื่อโปรโมชั่นและจำนวนเหรียญโบนัส"); return; }
      state.promos.unshift({
        id: "PRM-" + Math.floor(10 + Math.random() * 89),
        title,
        bonusCoins: bonus,
        minTopup,
        expireDays: days,
        active: true
      });
      H.showToast("บันทึกโปรโมชั่นเหรียญโบนัสแล้ว");
      render();
    },
    closeModal() { state.modal = null; render(); }
  };

  function pendingCounts() {
    return {
      "A-01": state.queue.filter((x) => x.status === "pending").length,
      "A-02": state.withdrawals.filter((x) => x.status === "pending").length,
      "A-03": state.complaints.filter((x) => x.status === "open").length,
      "A-04": state.reviews.filter((x) => x.stars <= 2 && !x.hidden).length
    };
  }

  function renderMain() {
    if (state.demoState === "loading") {
      return `<div class="kpi-grid">${[1,2,3,4].map(() => `<div class="kpi-card"><div class="skeleton" style="height:12px;width:55%;"></div><div class="skeleton" style="height:28px;width:45%;margin-top:10px;"></div></div>`).join("")}</div>${H.loadingSkeleton(3)}`;
    }
    if (state.demoState === "error") {
      return H.errorState("โหลดข้อมูลฝั่งแอดมินไม่สำเร็จ", "เกิดข้อผิดพลาดในการเชื่อมต่อฐานข้อมูลจำลอง กรุณาลองอีกครั้ง", "ลองใหม่อีกครั้ง", "adminActions.setDemoState('normal')");
    }
    if (state.demoState === "empty") {
      return H.emptyState("ไม่มีรายการที่ต้องดำเนินการ", "ไม่พบข้อมูลในหมวดหมู่นี้ขณะนี้", "กลับไปแสดงข้อมูลตัวอย่าง", "adminActions.setDemoState('normal')");
    }

    switch (state.tab) {
      case "A-01": return viewKyc();
      case "A-02": return viewWithdrawals();
      case "A-03": return viewComplaints();
      case "A-04": return viewReviews();
      case "A-05": return viewUsers();
      case "A-06": return viewEscrow();
      case "A-07": return viewPromos();
      default: return viewKyc();
    }
  }

  function viewKyc() {
    const pending = state.queue.filter((x) => x.status === "pending").length;
    const approved = state.queue.filter((x) => x.status === "approved").length;
    return `
      <div class="kpi-grid">
        <div class="kpi-card"><div class="kpi-label">รอตรวจสอบ</div><div class="kpi-val" style="color:var(--accent-text);">${pending}</div></div>
        <div class="kpi-card"><div class="kpi-label">อนุมัติแล้ว</div><div class="kpi-val" style="color:var(--success);">${approved}</div></div>
        <div class="kpi-card"><div class="kpi-label">เกณฑ์อายุ</div><div class="kpi-val">20+ ปี</div></div>
        <div class="kpi-card"><div class="kpi-label">การตรวจบังคับ</div><div class="kpi-val" style="font-size:18px;">บัตร + ใบหน้าขยับ</div></div>
      </div>
      <div class="table-wrap">
        <table class="data-table">
          <thead><tr><th>รหัส</th><th>ชื่อพาร์ทเนอร์</th><th>อายุ</th><th>เขตประจำการ</th><th>บัตรประชาชน</th><th>สแกนใบหน้าแบบขยับ</th><th>สถานะ</th><th>จัดการ</th></tr></thead>
          <tbody>
            ${state.queue.map((q) => `<tr>
              <td class="tabular fw-600">${q.id}</td>
              <td>${q.name}<div class="text-xs text-muted">${q.submittedAt}</div></td>
              <td class="tabular">${q.age} ปี</td>
              <td>${q.zone}</td>
              <td><span class="badge ${q.idStatus === "ชัด" ? "badge-success" : "badge-warn"}">${q.idStatus}</span></td>
              <td>${q.faceLiveness}</td>
              <td>${q.status === "pending" ? `<span class="badge badge-warn">รออนุมัติ</span>` : q.status === "approved" ? `<span class="badge badge-success">อนุมัติแล้ว</span>` : `<span class="badge badge-danger">ปฏิเสธ</span><div class="text-xs text-muted">${q.rejectReason}</div>`}</td>
              <td><button class="btn btn-outline btn-sm" onclick="adminActions.openKycModal('${q.id}')">ตรวจเอกสาร</button></td>
            </tr>`).join("")}
          </tbody>
        </table>
      </div>`;
  }

  function viewWithdrawals() {
    const eligibleTotal = state.withdrawals.filter((w) => w.status === "pending" && w.eligible).reduce((s, w) => s + w.coins, 0);
    return `
      <div class="kpi-grid">
        <div class="kpi-card"><div class="kpi-label">รออนุมัติ (ครบ 24 ชม.)</div><div class="kpi-val" style="color:var(--primary);">${H.fmtCoins(eligibleTotal)} เหรียญ</div></div>
        <div class="kpi-card"><div class="kpi-label">รายการรอครบ 24 ชม.</div><div class="kpi-val" style="color:var(--accent-text);">${state.withdrawals.filter((w) => !w.eligible).length}</div></div>
        <div class="kpi-card"><div class="kpi-label">โอนแล้ว</div><div class="kpi-val" style="color:var(--success);">${state.withdrawals.filter((w) => w.status === "paid").length}</div></div>
        <div class="kpi-card"><div class="kpi-label">รอบการโอน</div><div class="kpi-val" style="font-size:18px;">ทุกวัน 16:00 น.</div></div>
      </div>
      <div class="table-wrap">
        <table class="data-table">
          <thead><tr><th>รหัส</th><th>พาร์ทเนอร์</th><th>จำนวนเหรียญ</th><th>รอบโอน</th><th>เงื่อนไข 24 ชม.</th><th>บัญชีปลายทาง</th><th>สถานะ / สลิป</th><th>จัดการ</th></tr></thead>
          <tbody>
            ${state.withdrawals.map((w) => `<tr>
              <td class="tabular fw-600">${w.id}</td>
              <td>${w.partner}</td>
              <td class="tabular fw-700">${H.fmtCoins(w.coins)}</td>
              <td>${w.round}</td>
              <td><span class="badge ${w.eligible ? "badge-success" : "badge-warn"}">${w.unlockedAt}</span></td>
              <td>${w.bank}</td>
              <td>
                ${w.status === "paid" ? `<span class="badge badge-success">โอนแล้ว</span><div class="text-xs text-muted tabular">${w.slipRef}</div>`
                  : w.status === "pending" ? `<span class="badge badge-warn">รออนุมัติ</span>`
                  : w.status === "locked" ? `<span class="badge badge-neutral">ยังไม่ครบ 24 ชม.</span>`
                  : `<span class="badge badge-danger">ปฏิเสธ</span>`}
              </td>
              <td>
                ${w.status === "pending" ? `<div class="flex gap-6">
                  <button class="btn btn-primary btn-sm" onclick="adminActions.openSlipAttach('${w.id}')">อนุมัติ/แนบสลิป</button>
                  <button class="btn btn-danger-outline btn-sm" onclick="adminActions.rejectWithdraw('${w.id}')">ปฏิเสธ</button>
                </div>` : `<span class="text-xs text-muted">-</span>`}
              </td>
            </tr>`).join("")}
          </tbody>
        </table>
      </div>`;
  }

  function viewComplaints() {
    return `
      <div class="table-wrap">
        <table class="data-table">
          <thead><tr><th>รหัสเคส</th><th>ประเภท</th><th>งาน</th><th>ผู้แจ้ง / คู่กรณี</th><th>หลักฐานและรายละเอียด</th><th>สถานะ</th><th>ดำเนินการ</th></tr></thead>
          <tbody>
            ${state.complaints.map((c) => `<tr class="${c.severity === "high" && c.status === "open" ? "alert-row" : ""}">
              <td class="tabular fw-600">${c.id}</td>
              <td><span class="badge ${c.severity === "high" ? "badge-danger" : c.severity === "medium" ? "badge-warn" : "badge-info"}">${c.type}</span></td>
              <td class="tabular">${c.jobId}</td>
              <td><div>ผู้แจ้ง: <strong>${c.reporter}</strong></div><div class="text-xs text-muted">คู่กรณี: ${c.target}</div></td>
              <td style="max-width:300px;"><div class="text-xs fw-600">${c.evidence}</div><div class="text-xs text-muted">${c.detail}</div></td>
              <td>${c.status === "open" ? `<span class="badge badge-warn">รอตรวจสอบ</span>` : `<span class="badge badge-success">จัดการแล้ว</span><div class="text-xs text-muted">${c.resolution}</div>`}</td>
              <td>
                ${c.status === "open" ? `<div class="flex flex-col gap-6">
                  <button class="btn btn-primary btn-sm" onclick="adminActions.resolveComplaint('${c.id}','คืนลูกค้าเต็มจำนวน')">คืนลูกค้าเต็ม</button>
                  <button class="btn btn-outline btn-sm" onclick="adminActions.resolveComplaint('${c.id}','จ่ายตามกติกา/เวลาจริง')">จ่ายตามกติกา</button>
                </div>` : `<span class="text-xs text-muted">เรียบร้อย</span>`}
              </td>
            </tr>`).join("")}
          </tbody>
        </table>
      </div>`;
  }

  function viewReviews() {
    const lowCount = state.reviews.filter((r) => r.stars <= 2).length;
    const filtered = state.reviews.filter((r) => state.reviewFilter === "1-2" ? r.stars <= 2 : true);
    return `
      ${lowCount > 0 ? `<div class="card danger-card flex justify-between items-center">
        <div>
          <div class="fw-700" style="color:var(--danger);">แจ้งเตือน: พบรีวิว 1–2 ดาวจำนวน ${lowCount} รายการ</div>
          <div class="text-xs" style="color:#7F1D1D;">กรุณาตรวจสอบข้อความและซ่อนรีวิวหากพบข้อมูลติดต่อหรือเนื้อหาไม่สุภาพ</div>
        </div>
        <button class="btn btn-danger-outline btn-sm" onclick="adminActions.setReviewFilter('${state.reviewFilter === "1-2" ? "ทั้งหมด" : "1-2"}')">${state.reviewFilter === "1-2" ? "แสดงทั้งหมด" : "กรองเฉพาะ 1–2 ดาว"}</button>
      </div>` : ""}
      <div class="table-wrap">
        <table class="data-table">
          <thead><tr><th>รหัส</th><th>คะแนน</th><th>ผู้รีวิว → ผู้ได้รับ</th><th>คอมเมนต์ (ปิดบังข้อมูลติดต่อแล้ว)</th><th>สถานะการแสดง</th><th>จัดการ</th></tr></thead>
          <tbody>
            ${filtered.map((r) => `<tr class="${r.stars <= 2 ? "alert-row" : ""}">
              <td class="tabular fw-600">${r.id}<div class="text-xs text-muted">${r.jobId}</div></td>
              <td><span class="badge ${r.stars <= 2 ? "badge-danger" : "badge-coin"} tabular">${r.stars}★</span></td>
              <td><div>${r.from}</div><div class="text-xs text-muted">→ ${r.to}</div></td>
              <td style="max-width:340px;">${r.comment}<div class="text-xs text-muted">${r.date}</div></td>
              <td><span class="badge ${r.hidden ? "badge-neutral" : "badge-success"}">${r.hidden ? "ซ่อนอยู่" : "แสดงปกติ"}</span></td>
              <td><button class="btn btn-outline btn-sm" onclick="adminActions.toggleReviewVisibility('${r.id}')">${r.hidden ? "แสดงรีวิว" : "ซ่อนรีวิว"}</button></td>
            </tr>`).join("")}
          </tbody>
        </table>
      </div>`;
  }

  function viewUsers() {
    const list = state.users.filter((u) => state.userFilter === "ทั้งหมด" ? true : u.role === state.userFilter);
    return `
      <div class="flex justify-between items-center mb-12">
        <div class="flex gap-6">
          ${["ทั้งหมด", "ลูกค้า", "พาร์ทเนอร์"].map((f) => `<button class="ctrl-btn ${state.userFilter === f ? "active" : ""}" onclick="adminActions.setUserFilter('${f}')">${f}</button>`).join("")}
        </div>
        <span class="text-xs text-muted">ระบบไม่แสดงเบอร์โทรศัพท์หรือ LINE เพื่อความเป็นส่วนตัวตาม PDPA</span>
      </div>
      <div class="table-wrap">
        <table class="data-table">
          <thead><tr><th>รหัส</th><th>ประเภท</th><th>ชื่อผู้ใช้</th><th>สถานะบัญชี</th><th>จำนวนงาน</th><th>ชม./เดือน</th><th>คะแนนถูกตัด</th><th>หมายเหตุ</th></tr></thead>
          <tbody>
            ${list.map((u) => `<tr>
              <td class="tabular fw-600">${u.id}</td>
              <td><span class="badge ${u.role === "พาร์ทเนอร์" ? "badge-primary" : "badge-neutral"}">${u.role}</span></td>
              <td class="fw-600">${u.name}</td>
              <td><span class="badge ${u.deleted ? "badge-neutral" : u.penaltyPts < 0 ? "badge-danger" : "badge-success"}">${u.status}</span></td>
              <td class="tabular">${u.jobs}</td>
              <td class="tabular">${u.monthlyHours} ชม.</td>
              <td class="tabular" style="color:${u.penaltyPts < 0 ? "var(--danger)" : "var(--text-secondary)"};">${u.penaltyPts}</td>
              <td class="text-xs text-muted">${u.note}</td>
            </tr>`).join("")}
          </tbody>
        </table>
      </div>`;
  }

  function viewEscrow() {
    const totalEscrow = state.escrowJobs.reduce((s, j) => s + j.baseCoins + j.travelCoins, 0);
    return `
      <div class="kpi-grid">
        <div class="kpi-card"><div class="kpi-label">เหรียญค้างพักไว้ทั้งระบบ (Escrow)</div><div class="kpi-val" style="color:var(--primary);">${H.fmtCoins(totalEscrow)}</div></div>
        <div class="kpi-card"><div class="kpi-label">เหรียญเติมคงค้าง (ถอนคืนไม่ได้)</div><div class="kpi-val">${H.fmtCoins(state.systemTotals.topupCoins)}</div></div>
        <div class="kpi-card"><div class="kpi-label">เหรียญโบนัสยังไม่หมดอายุ</div><div class="kpi-val" style="color:var(--accent-text);">${H.fmtCoins(state.systemTotals.bonusCoinsUnexpired)}</div></div>
        <div class="kpi-card"><div class="kpi-label">งานที่พักเหรียญอยู่</div><div class="kpi-val">${state.escrowJobs.length} รายการ</div></div>
      </div>
      <div class="table-wrap">
        <table class="data-table">
          <thead><tr><th>รหัสงาน</th><th>ลูกค้า</th><th>พาร์ทเนอร์</th><th>ค่าจ้างฐาน</th><th>ค่าเดินทาง</th><th>รวมเหรียญที่พัก</th><th>สถานะ</th><th>เริ่มพักตั้งแต่</th></tr></thead>
          <tbody>
            ${state.escrowJobs.map((j) => `<tr>
              <td class="tabular fw-600">${j.jobId}</td>
              <td>${j.customer}</td>
              <td>${j.partner}</td>
              <td class="tabular">${H.fmtCoins(j.baseCoins)}</td>
              <td class="tabular">${H.fmtCoins(j.travelCoins)}</td>
              <td class="tabular fw-700" style="color:var(--primary);">${H.fmtCoins(j.baseCoins + j.travelCoins)}</td>
              <td><span class="badge badge-info">${j.status}</span></td>
              <td class="text-xs text-muted">${j.since}</td>
            </tr>`).join("")}
          </tbody>
        </table>
      </div>`;
  }

  function viewPromos() {
    return `
      <div class="card mb-12">
        <div class="card-title">สร้างโปรโมชั่นเหรียญโบนัส (แสดงแยกและมีวันหมดอายุในกระเป๋าลูกค้า)</div>
        <div class="grid-3 mt-12" style="grid-template-columns:2fr 1fr 1fr 1fr;">
          <div class="field mb-0"><label>ชื่อโปรโมชั่น</label><input id="promoTitle" class="input" placeholder="เช่น โบนัสเติมครบ 1,500"/></div>
          <div class="field mb-0"><label>เหรียญโบนัส</label><input id="promoBonus" type="number" class="input tabular" value="150"/></div>
          <div class="field mb-0"><label>ยอดเติมขั้นต่ำ</label><input id="promoMin" type="number" class="input tabular" value="1500"/></div>
          <div class="field mb-0"><label>อายุ (วัน)</label><input id="promoDays" type="number" class="input tabular" value="30"/></div>
        </div>
        <button class="btn btn-primary btn-sm mt-12" onclick="adminActions.addPromo()">+ บันทึกโปรโมชั่น</button>
      </div>
      <div class="table-wrap">
        <table class="data-table">
          <thead><tr><th>รหัส</th><th>ชื่อโปรโมชั่น</th><th>โบนัสที่ให้</th><th>เติมขั้นต่ำ</th><th>วันหมดอายุ</th><th>สถานะ</th><th>เปิด/ปิด</th></tr></thead>
          <tbody>
            ${state.promos.map((p) => `<tr>
              <td class="tabular fw-600">${p.id}</td>
              <td class="fw-600">${p.title}</td>
              <td><span class="badge badge-coin tabular">+${H.fmtCoins(p.bonusCoins)} เหรียญ</span></td>
              <td class="tabular">${H.fmtCoins(p.minTopup)} เหรียญ</td>
              <td class="tabular">${p.expireDays} วันหลังได้รับ</td>
              <td><span class="badge ${p.active ? "badge-success" : "badge-neutral"}">${p.active ? "เปิดใช้งาน" : "ปิดชั่วคราว"}</span></td>
              <td><button class="btn btn-outline btn-sm" onclick="adminActions.togglePromo('${p.id}')">${p.active ? "ปิด" : "เปิด"}</button></td>
            </tr>`).join("")}
          </tbody>
        </table>
      </div>`;
  }

  function renderModal() {
    if (!state.modal) return "";
    if (state.modal === "kyc") {
      const q = state.queue.find((x) => x.id === state.modalData.id);
      if (!q) return "";
      return `<div class="modal-backdrop desktop-modal"><div class="modal-sheet">
        <div class="modal-head"><h3>ตรวจเอกสารสมัครพาร์ทเนอร์ (${q.name})</h3><button class="icon-btn" onclick="adminActions.closeModal()">×</button></div>
        <div class="grid-2 mb-12">
          <div class="id-preview-box"><div class="fw-700 mb-6">รูปบัตรประชาชน (จำลอง)</div><span class="badge ${q.idStatus === "ชัด" ? "badge-success" : "badge-warn"}">ความชัด: ${q.idStatus}</span></div>
          <div class="id-preview-box"><div class="fw-700 mb-6">สแกนใบหน้าแบบขยับ</div><span class="badge badge-success">${q.faceLiveness}</span></div>
        </div>
        <div class="field"><label>เหตุผล (กรณีปฏิเสธ)</label><input id="kycRejectReason" class="input" placeholder="เช่น ภาพบัตรประชาชนไม่ชัด กรุณาถ่ายใหม่" value="${q.rejectReason}"/></div>
        <div class="flex gap-8">
          <button class="btn btn-danger-outline" style="flex:1;" onclick="adminActions.rejectKyc('${q.id}')">ปฏิเสธคำขอ</button>
          <button class="btn btn-primary" style="flex:1;" onclick="adminActions.approveKyc('${q.id}')">อนุมัติพาร์ทเนอร์</button>
        </div>
      </div></div>`;
    }
    if (state.modal === "slip") {
      const w = state.withdrawals.find((x) => x.id === state.modalData.id);
      if (!w) return "";
      return `<div class="modal-backdrop desktop-modal"><div class="modal-sheet">
        <div class="modal-head"><h3>อนุมัติและแนบสลิปโอนเงิน (${w.id})</h3><button class="icon-btn" onclick="adminActions.closeModal()">×</button></div>
        <div class="card highlight mb-12">
          <div class="kv-row"><span>พาร์ทเนอร์</span><strong>${w.partner}</strong></div>
          <div class="kv-row"><span>ยอดโอน</span><strong class="tabular">${H.fmtCoins(w.coins)} เหรียญ</strong></div>
          <div class="kv-row"><span>บัญชีปลายทาง</span><strong>${w.bank}</strong></div>
        </div>
        <div class="field"><label>แนบไฟล์สลิปโอนเงิน</label><input type="file" accept="image/*" class="input"/></div>
        <div class="field"><label>เลขอ้างอิงสลิป (จำลอง)</label><input id="adminSlipRef" class="input tabular" placeholder="SLP-25691225-XXXX"/></div>
        <div class="flex gap-8">
          <button class="btn btn-outline" style="flex:1;" onclick="adminActions.closeModal()">ยกเลิก</button>
          <button class="btn btn-primary" style="flex:1;" onclick="adminActions.approveWithdraw('${w.id}')">ยืนยันโอนเงินและบันทึกสลิป</button>
        </div>
      </div></div>`;
    }
    return "";
  }

  function render() {
    const counts = pendingCounts();
    const activeItem = MENU.find((m) => m.id === state.tab) || MENU[0];
    document.getElementById("adminApp").innerHTML = `
      <div class="admin-shell">
        <aside class="admin-sidebar">
          <div class="admin-logo">
            <div class="brand-mark">DN</div>
            <div>
              <div class="fw-700" style="font-size:15px;">DekN Admin</div>
              <div class="text-xs text-muted">แผงควบคุมระบบกลาง</div>
            </div>
          </div>
          ${MENU.map((m) => `
            <button class="admin-nav-btn ${state.tab === m.id ? "active" : ""}" onclick="adminActions.go('${m.id}')">
              <span>${m.id} · ${m.label}</span>
              ${counts[m.id] ? `<span class="badge ${m.id === "A-04" ? "badge-danger" : "badge-coin"} tabular">${counts[m.id]}</span>` : ""}
            </button>
          `).join("")}
          <div class="ctrl-group" style="margin-top:auto;">
            <span class="ctrl-label">สลับสถานะทดสอบ (UI States)</span>
            <div class="ctrl-row">
              <button class="ctrl-btn ${state.demoState === "normal" ? "active" : ""}" onclick="adminActions.setDemoState('normal')">ปกติ</button>
              <button class="ctrl-btn ${state.demoState === "empty" ? "active" : ""}" onclick="adminActions.setDemoState('empty')">ว่าง</button>
              <button class="ctrl-btn ${state.demoState === "loading" ? "active" : ""}" onclick="adminActions.setDemoState('loading')">โหลด</button>
              <button class="ctrl-btn danger ${state.demoState === "error" ? "active" : ""}" onclick="adminActions.setDemoState('error')">ผิดพลาด</button>
            </div>
            <div class="ctrl-links">
              <a href="index.html">เมนูรวม</a>
              <a href="dekn-customer-prototype.html">ลูกค้า</a>
              <a href="dekn-partner-prototype.html">พาร์ทเนอร์</a>
            </div>
          </div>
        </aside>
        <main class="admin-main">
          <header class="admin-topbar">
            <div>
              <h1>${activeItem.id} · ${activeItem.label}</h1>
              <div class="text-xs text-muted">งานนั่งดื่ม/เอนเตอร์เทนเท่านั้น · ไม่มีบริการทางเพศ · อายุ 20 ปีขึ้นไป · ไม่แสดงเบอร์โทรหรือ LINE</div>
            </div>
            <span class="badge badge-primary">อัตรา: 375 เหรียญ/ชม./คน · ส่วนแบ่ง 80/20 (40+ ชม. → 82/18)</span>
          </header>
          <section class="admin-content">${renderMain()}</section>
        </main>
      </div>
      ${renderModal()}
    `;
  }

  render();
})();
