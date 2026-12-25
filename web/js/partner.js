/* ==========================================================================
   DekN Partner App Prototype (E-01 to E-10)
   Neutral terminology: "พาร์ทเนอร์" everywhere
   ========================================================================== */

(function () {
  const H = window.DEKN_HELPERS;
  const RATE = window.DEKN_RATE_PER_HOUR;

  const SCREENS = [
    { id: "E-01", label: "E-01 สมัคร+รออนุมัติ" },
    { id: "E-02", label: "E-02 เปิด/ปิดรับงาน" },
    { id: "E-03", label: "E-03 งานเด้ง" },
    { id: "E-04", label: "E-04 แชต" },
    { id: "E-05", label: "E-05 เดินทาง" },
    { id: "E-06", label: "E-06 กรอกรหัส" },
    { id: "E-07", label: "E-07 นับเวลา" },
    { id: "E-08", label: "E-08 รายได้" },
    { id: "E-09", label: "E-09 ถอนเงิน" },
    { id: "E-10", label: "E-10 ระดับส่วนแบ่ง" }
  ];

  const state = {
    screen: "E-02",
    demoState: "normal",
    kycStatus: "pending", // draft | pending | rejected | approved
    kycIdUploaded: true,
    kycFaceDone: true,
    online: true,
    zone: "สุขุมวิท–ทองหล่อ",
    monthlyHours: 36, // toggleable >=40 to preview 82/18 tier
    score: 100,
    sentJobs: [],
    inviteFriendName: "",
    pairOnly: false,
    auth: {
      otpSent: false,
      otp: "",
      age20: true,
      pdpa: true
    },
    agreement: {
      customerName: "คุณภัทร",
      hours: 2,
      travel: 150,
      customerConfirmed: true,
      partnerConfirmed: false
    },
    chats: [
      { from: "them", text: "สวัสดีครับ สะดวกมาทองหล่อ ซ.10 เวลา 19:30 น. ไหมครับ งานดินเนอร์ 2 ชม.", time: "10:12" },
      { from: "me", text: "สะดวกครับ ขอค่าเดินทาง 150 เหรียญนะครับ", time: "10:13" }
    ],
    tripStage: "ready", // ready | travelling | arrived | running | completed | noshow
    customerNoShow15m: false,
    pinInput: "",
    expectedPin: "4829",
    elapsedSec: 1840,
    totalSec: 7200,
    extendedNote: false,
    earnings: {
      readyToWithdraw: 2460,
      locked24h: 600,
      items: [
        { id: "JOB-898", date: "23 ธ.ค. 2569", customer: "คุณบอส", hours: 2, gross: 750, travel: 150, status: "พร้อมถอน", unlocked: true },
        { id: "JOB-895", date: "24 ธ.ค. 2569", customer: "คุณเมย์", hours: 2, gross: 750, travel: 150, status: "พร้อมถอน", unlocked: true },
        { id: "JOB-900", date: "25 ธ.ค. 2569", customer: "คุณภัทร", hours: 2, gross: 750, travel: 0, status: "รอครบ 24 ชม. (เหลือ 18 ชม.)", unlocked: false }
      ]
    },
    withdrawals: [
      { id: "WD-498", amount: 1200, round: "รอบ 16:00 น. (24 ธ.ค.)", status: "โอนแล้ว", ref: "SLP-25691224-8821" },
      { id: "WD-501", amount: 900, round: "รอบ 16:00 น. (25 ธ.ค.)", status: "รออนุมัติ", ref: "" }
    ],
    withdrawAmount: 1000,
    modal: null,
    modalData: {}
  };

  let timerHandle = null;
  function startTicking() {
    if (timerHandle) clearInterval(timerHandle);
    timerHandle = setInterval(() => {
      if (state.tripStage === "running") {
        state.elapsedSec += 1;
        if (state.elapsedSec >= state.totalSec) {
          finishShift(true);
        } else if (state.screen === "E-07") {
          render();
        }
      }
    }, 1000);
  }

  function finishShift(auto) {
    state.tripStage = "completed";
    const split = H.calcSplit(Math.round(state.totalSec / 3600) * RATE, state.monthlyHours);
    state.earnings.locked24h += split.partnerNet + state.agreement.travel;
    state.monthlyHours += Math.round(state.totalSec / 3600);
    H.showToast(auto ? "ระบบจบงานอัตโนมัติ — กรุณารีวิวลูกค้า" : "จบงานเรียบร้อย — กรุณารีวิวลูกค้า");
    state.modal = "review";
    state.modalData = { stars: 5 };
    render();
  }

  function go(id) {
    state.screen = id;
    state.modal = null;
    render();
  }

  window.setDemoState = function (st) {
    state.demoState = st;
    render();
  };

  window.partnerActions = {
    go,
    setDemoState(st) { state.demoState = st; render(); },
    setKycStatus(st) { state.kycStatus = st; render(); },
    toggleOnline(val) {
      state.online = val;
      H.showToast(val ? "เปิดรับงานแล้ว — จะแสดงงานเด้งในเขตของคุณ" : "ปิดรับงานชั่วคราว");
      render();
    },
    setMonthlyHours(h) { state.monthlyHours = h; render(); },
    sendOtp() {
      state.auth.otpSent = true;
      H.showToast("ส่งรหัส OTP จำลองแล้ว: 123456");
      render();
    },
    submitKyc() {
      if (!state.auth.age20 || !state.auth.pdpa) {
        H.showToast("กรุณายืนยันอายุ 20 ปีขึ้นไปและยอมรับ PDPA");
        return;
      }
      state.kycStatus = "pending";
      H.showToast("ส่งข้อมูลยืนยันตัวตนแล้ว รอแอดมินอนุมัติ");
      render();
    },
    simulateIdUpload() { state.kycIdUploaded = true; H.showToast("แนบภาพบัตรประชาชนแล้ว"); render(); },
    simulateFaceScan() { state.kycFaceDone = true; H.showToast("สแกนใบหน้าแบบขยับผ่านแล้ว (หันซ้าย–ขวา–กะพริบตา)"); render(); },
    openInviteModal(jobId) {
      state.modal = "invite";
      state.modalData = { jobId, selectedFriend: "เจน", pairOnly: state.pairOnly };
      render();
    },
    togglePairOnly(val) { state.modalData.pairOnly = val; state.pairOnly = val; },
    sendProfile(jobId, withPair) {
      if (!state.sentJobs.includes(jobId)) state.sentJobs.push(jobId);
      const friendNote = withPair && state.modalData.selectedFriend
        ? ` (ชวน ${state.modalData.selectedFriend}${state.modalData.pairOnly ? " · รับคู่เท่านั้น" : ""})`
        : "";
      state.modal = null;
      H.showToast(`ส่งโปรไฟล์เข้างาน ${jobId}${friendNote} แล้ว`);
      render();
    },
    sendChat() {
      const inp = document.getElementById("partnerChatInput");
      if (!inp || !inp.value.trim()) return;
      const res = H.sanitizeContact(inp.value.trim());
      state.chats.push({ from: "me", text: res.cleaned, time: "ตอนนี้" });
      if (res.blocked) {
        state.chats.push({ from: "sys", text: "ระบบซ่อนเบอร์โทร/LINE/@id เพื่อความปลอดภัย ห้ามแลกช่องทางติดต่อนอกแอป", time: "ตอนนี้" });
      }
      inp.value = "";
      render();
    },
    setTravel(val) { state.agreement.travel = Math.max(0, parseInt(val || "0", 10) || 0); render(); },
    confirmAgreement() {
      state.agreement.partnerConfirmed = true;
      H.showToast("ยืนยันข้อตกลงครบ 2 ฝั่งแล้ว ระบบพักเหรียญฝั่งลูกค้าเรียบร้อย");
      go("E-05");
    },
    setTripStage(st) {
      state.tripStage = st;
      state.customerNoShow15m = false;
      H.showToast(st === "travelling" ? "เริ่มออกเดินทาง — แชร์สถานะให้ลูกค้าแล้ว" : st === "arrived" ? "ถึงจุดนัดพบแล้ว รอรับรหัสเริ่มงานจากลูกค้า" : "อัปเดตสถานะแล้ว");
      render();
    },
    toggleNoShow() {
      state.customerNoShow15m = !state.customerNoShow15m;
      H.showToast(state.customerNoShow15m ? "เกิน 15 นาที — พาร์ทเนอร์ได้รับค่าเดินทางเต็มจำนวน" : "ยกเลิกจำลองลูกค้าหาย");
      render();
    },
    claimNoShow() {
      state.earnings.locked24h += state.agreement.travel;
      state.tripStage = "completed";
      H.showToast(`ปิดเคสลูกค้าหาย — ได้รับค่าเดินทางเต็ม ${H.fmtCoins(state.agreement.travel)} เหรียญ`);
      go("E-08");
    },
    openCancelModal() { state.modal = "cancel"; render(); },
    confirmCancel() {
      state.score = Math.max(0, state.score - 10);
      state.tripStage = "ready";
      state.modal = null;
      H.showToast("ยกเลิกงานแล้ว คืนเหรียญลูกค้าเต็มจำนวน และคะแนนของคุณ -10");
      go("E-02");
    },
    pressKey(k) {
      if (k === "C") state.pinInput = "";
      else if (k === "⌫") state.pinInput = state.pinInput.slice(0, -1);
      else if (state.pinInput.length < 4) state.pinInput += String(k);
      render();
    },
    verifyPin() {
      if (state.pinInput !== state.expectedPin) {
        H.showToast("รหัสเริ่มงานไม่ถูกต้อง (รหัสจำลอง: 4829)");
        state.pinInput = "";
        render();
        return;
      }
      state.tripStage = "running";
      state.elapsedSec = 60;
      state.pinInput = "";
      H.showToast("รหัสถูกต้อง — เริ่มนับเวลาการทำงาน");
      go("E-07");
    },
    simExtend() {
      state.totalSec += 3600;
      state.agreement.hours += 1;
      state.extendedNote = true;
      H.showToast("ลูกค้าขอต่อเวลา +1 ชั่วโมง (375 เหรียญ)");
      render();
    },
    openSosModal() { state.modal = "sos"; render(); },
    confirmSos() {
      const elapsedHrs = Math.max(0.25, state.elapsedSec / 3600);
      const gross = Math.round(elapsedHrs * RATE);
      const split = H.calcSplit(gross, state.monthlyHours);
      state.earnings.locked24h += split.partnerNet + state.agreement.travel;
      state.tripStage = "completed";
      state.modal = null;
      H.showToast(`หยุดงาน SOS แล้ว คิดรายได้ตามเวลาจริง ${H.fmtCoins(split.partnerNet + state.agreement.travel)} เหรียญ`);
      go("E-08");
    },
    finishShiftBtn() { finishShift(false); },
    setReviewStar(n) { state.modalData.stars = n; render(); },
    submitReview() {
      const s = state.modalData.stars || 5;
      state.modal = null;
      H.showToast(`ส่งรีวิวลูกค้า ${s} ดาวแล้ว`);
      go("E-08");
    },
    requestWithdraw() {
      const amt = Number(document.getElementById("wdAmount")?.value || state.withdrawAmount || 0);
      if (amt <= 0) { H.showToast("กรุณาระบุจำนวนเหรียญ"); return; }
      if (amt > state.earnings.readyToWithdraw) {
        state.demoState = "error";
        render();
        return;
      }
      state.earnings.readyToWithdraw -= amt;
      state.withdrawals.unshift({
        id: "WD-" + Math.floor(510 + Math.random() * 400),
        amount: amt,
        round: "รอบ 16:00 น. (25 ธ.ค.)",
        status: "รออนุมัติ",
        ref: ""
      });
      H.showToast(`ส่งคำขอถอน ${H.fmtCoins(amt)} เหรียญเข้าสู่รอบโอนแล้ว`);
      render();
    },
    openSlipModal(ref) { state.modal = "slip"; state.modalData = { ref }; render(); },
    openDeleteModal() { state.modal = "delete"; render(); },
    confirmDelete() { state.modal = null; state.kycStatus = "draft"; H.showToast("ส่งคำขอลบบัญชีตามสิทธิ์ PDPA แล้ว"); go("E-01"); },
    closeModal() { state.modal = null; render(); }
  };

  function titleMap() {
    const m = {
      "E-01": "สมัครพาร์ทเนอร์ / สถานะ",
      "E-02": "DekN พาร์ทเนอร์",
      "E-03": "งานเด้งในเขต",
      "E-04": "แชตและตกลงงาน",
      "E-05": "เดินทางไปจุดนัดพบ",
      "E-06": "กรอกรหัสเริ่มงาน",
      "E-07": "นับเวลาการทำงาน",
      "E-08": "รายได้",
      "E-09": "ถอนเงิน",
      "E-10": "ระดับส่วนแบ่ง"
    };
    return m[state.screen] || "DekN พาร์ทเนอร์";
  }

  function renderMain() {
    if (state.demoState === "loading") return H.loadingSkeleton(3);
    if (state.demoState === "error") {
      const msg = state.screen === "E-01"
        ? "ถ่ายภาพบัตรประชาชนไม่ชัดเจน กรุณาถ่ายใหม่ในที่แสงสว่างเพียงพอ"
        : state.screen === "E-09"
          ? "ยังไม่สามารถถอนยอดนี้ได้ (เกินเหรียญพร้อมถอนหรือยังไม่ครบ 24 ชม.)"
          : state.screen === "E-05"
            ? "โหลดแผนที่ไม่สำเร็จ กรุณาลองอีกครั้ง"
            : "เกิดข้อผิดพลาดในการโหลดข้อมูล กรุณาลองใหม่";
      return H.errorState("ไม่สามารถดำเนินการได้", msg, "ลองใหม่อีกครั้ง", "partnerActions.setDemoState('normal')");
    }

    switch (state.screen) {
      case "E-01": return viewKyc();
      case "E-02": return viewToggle();
      case "E-03": return viewJobs();
      case "E-04": return viewChat();
      case "E-05": return viewTravel();
      case "E-06": return viewPin();
      case "E-07": return viewTimer();
      case "E-08": return viewEarnings();
      case "E-09": return viewWithdraw();
      case "E-10": return viewTier();
      default: return viewToggle();
    }
  }

  function viewKyc() {
    const statusBadge = {
      draft: { cls: "badge-neutral", text: "ยังไม่ส่งข้อมูล" },
      pending: { cls: "badge-warn", text: "รออนุมัติจากแอดมิน" },
      rejected: { cls: "badge-danger", text: "ไม่ผ่าน — กรุณาถ่ายใหม่" },
      approved: { cls: "badge-success", text: "อนุมัติแล้ว · พร้อมรับงาน" }
    }[state.kycStatus];
    return `
      <div class="card flex justify-between items-center">
        <div>
          <div class="fw-700">สถานะการสมัครพาร์ทเนอร์</div>
          <div class="text-xs text-muted">ยืนยันอายุ 20+ · งานสุภาพไม่มีบริการทางเพศ</div>
        </div>
        <span class="badge ${statusBadge.cls}">${statusBadge.text}</span>
      </div>
      ${state.kycStatus === "rejected" ? `<div class="card danger-card"><div class="text-xs fw-700" style="color:var(--danger);">เหตุผล: ภาพบัตรประชาชนสะท้อนแสง กรุณาถ่ายบัตรและสแกนใบหน้าใหม่อีกครั้ง</div></div>` : ""}
      <div class="card">
        <div class="fw-700 text-sm mb-8">1. สมัครสมาชิก (Google หรือเบอร์โทร + OTP)</div>
        <button class="btn btn-outline btn-sm w-full mb-8" onclick="partnerActions.sendOtp()">ส่ง OTP จำลอง (123456)</button>
        <label class="checkbox-row mb-6"><input type="checkbox" checked/><span>อายุ <strong>20 ปีบริบูรณ์ขึ้นไป</strong></span></label>
        <label class="checkbox-row"><input type="checkbox" checked/><span>ยินยอมเงื่อนไข <strong>PDPA</strong> (ข้อมูลบัตรใช้ตรวจตัวตนเท่านั้น ไม่แสดงต่อลูกค้า)</span></label>
      </div>
      <div class="card">
        <div class="fw-700 text-sm mb-8">2. ถ่ายบัตรประชาชน + สแกนใบหน้าแบบขยับ</div>
        <div class="grid-2 mb-8">
          <div class="id-preview-box">
            <div class="fw-600 mb-6">บัตรประชาชน</div>
            <div class="badge ${state.kycIdUploaded ? "badge-success" : "badge-neutral"}">${state.kycIdUploaded ? "อัปโหลดแล้ว" : "ยังไม่ถ่าย"}</div>
            <button class="btn btn-outline btn-sm w-full mt-8" style="margin-top:8px;" onclick="partnerActions.simulateIdUpload()">ถ่ายใหม่</button>
          </div>
          <div class="id-preview-box">
            <div class="fw-600 mb-6">สแกนใบหน้าขยับ</div>
            <div class="badge ${state.kycFaceDone ? "badge-success" : "badge-neutral"}">${state.kycFaceDone ? "ผ่านครบ 3 ท่า" : "ยังไม่สแกน"}</div>
            <button class="btn btn-outline btn-sm w-full mt-8" style="margin-top:8px;" onclick="partnerActions.simulateFaceScan()">สแกนใหม่</button>
          </div>
        </div>
        <button class="btn btn-primary w-full" onclick="partnerActions.submitKyc()">ส่งข้อมูลให้แอดมินอนุมัติ</button>
      </div>
      <div class="card flex justify-between items-center">
        <span class="text-xs text-muted">ต้องการยกเลิกข้อมูลและบัญชี?</span>
        <button class="btn btn-danger-outline btn-sm" onclick="partnerActions.openDeleteModal()">ลบบัญชี</button>
      </div>`;
  }

  function viewToggle() {
    if (state.demoState === "empty") return H.emptyState("ยังไม่มีงานที่กำลังดำเนินการ", "เปิดสวิตช์รับงานเพื่อรับแจ้งเตือนงานใหม่ในเขตของคุณ", "ดูงานเด้ง", "partnerActions.go('E-03')");
    const split = H.calcSplit(RATE, state.monthlyHours);
    return `
      <div class="policy-banner">สำหรับผู้ใช้ <strong>20 ปีขึ้นไป</strong> · งานนั่งดื่ม/เอนเตอร์เทนเท่านั้น ไม่มีบริการทางเพศ</div>
      <div class="card ${state.online ? "highlight" : ""}">
        <div class="flex justify-between items-center">
          <div>
            <div class="fw-700" style="font-size:17px;">${state.online ? "เปิดรับงานอยู่" : "ปิดรับงานอยู่"}</div>
            <div class="text-xs text-muted">เขตประจำการ: ${state.zone}</div>
          </div>
          <label class="switch">
            <input type="checkbox" ${state.online ? "checked" : ""} onchange="partnerActions.toggleOnline(this.checked)"/>
            <span class="slider"></span>
          </label>
        </div>
        <div class="flex gap-8 mt-12">
          <button class="btn btn-primary btn-sm" style="flex:1;" onclick="partnerActions.go('E-03')">ดูงานเด้งในเขต</button>
          <button class="btn btn-outline btn-sm" style="flex:1;" onclick="partnerActions.go('E-05')">เดินทาง / งานปัจจุบัน</button>
        </div>
      </div>

      <div class="grid-2">
        <div class="card" style="cursor:pointer;" onclick="partnerActions.go('E-08')">
          <div class="text-xs text-muted">พร้อมถอน (ครบ 24 ชม.)</div>
          <div class="fw-700 tabular" style="font-size:22px;color:var(--primary);margin-top:4px;">${H.fmtCoins(state.earnings.readyToWithdraw)}</div>
          <div class="text-xs text-muted mt-6">รอปลดล็อก ${H.fmtCoins(state.earnings.locked24h)}</div>
        </div>
        <div class="card warning-card" style="cursor:pointer;" onclick="partnerActions.go('E-10')">
          <div class="text-xs" style="color:var(--accent-text);">ส่วนแบ่งปัจจุบัน</div>
          <div class="fw-700 tabular" style="font-size:22px;color:var(--accent-text);margin-top:4px;">${split.partnerPct}% / ${split.platformPct}%</div>
          <div class="text-xs mt-6" style="color:var(--accent-text);">สะสม ${state.monthlyHours}/40 ชม.</div>
        </div>
      </div>

      <div class="card flex justify-between items-center">
        <div>
          <div class="fw-600 text-sm">คะแนนความน่าเชื่อถือ</div>
          <div class="text-xs text-muted">หากยกเลิกงานหลังยืนยันจะถูกตัดคะแนน</div>
        </div>
        <span class="badge badge-success tabular" style="font-size:14px;">${state.score} คะแนน</span>
      </div>`;
  }

  function viewJobs() {
    if (!state.online) {
      return H.emptyState("คุณปิดรับงานอยู่", "เปิดสวิตช์รับงานเพื่อดูรายการงานเด้งในเขต " + state.zone, "ไปหน้าเปิดรับงาน", "partnerActions.go('E-02')");
    }
    if (state.demoState === "empty") {
      return H.emptyState("ยังไม่มีงานเด้งในเขตขณะนี้", "เมื่อลูกค้าในเขตเปิดงาน รายการจะเด้งขึ้นมาที่นี่ทันที", "รีเฟรช", "partnerActions.setDemoState('normal')");
    }
    return `
      <div class="policy-banner">ไม่แสดงเบอร์โทรหรือ LINE · สามารถชวนเพื่อนที่ยืนยันตัวตนแล้วและเลือก <strong>"รับคู่เท่านั้น"</strong> ได้</div>
      ${window.DEKN_DATA.incomingJobs.map((j) => {
        const sent = state.sentJobs.includes(j.id);
        const gross = j.hours * RATE;
        const split = H.calcSplit(gross, state.monthlyHours);
        return `<div class="card">
          <div class="flex justify-between items-center mb-6">
            <span class="badge badge-primary">${j.zone}</span>
            <span class="text-xs text-muted">${j.id}</span>
          </div>
          <div class="fw-700" style="font-size:15px;">${j.title}</div>
          <div class="text-xs text-muted mt-6">📍 ${j.venue} · 🕒 ${j.dateTime}</div>
          <div class="kv-row text-xs mt-6"><span>ต้องการพาร์ทเนอร์</span><strong>${j.needed} คน · ${j.hours} ชม.</strong></div>
          <div class="kv-row text-xs"><span>รายได้หลังหัก ${split.platformPct}% (ยังไม่รวมค่าเดินทาง)</span><strong class="tabular" style="color:var(--primary);">${H.fmtCoins(split.partnerNet)} เหรียญ</strong></div>
          <div class="text-xs text-muted mt-6">หมายเหตุ: ${j.note}</div>
          <div class="flex gap-8 mt-12">
            ${sent ? `<button class="btn btn-soft btn-sm" style="flex:1;" onclick="partnerActions.go('E-04')">ส่งแล้ว · ไปแชต</button>` : `
              <button class="btn btn-primary btn-sm" style="flex:1;" onclick="partnerActions.sendProfile('${j.id}', false)">ส่งโปรไฟล์ (เดี่ยว)</button>
              <button class="btn btn-outline btn-sm" style="flex:1;" onclick="partnerActions.openInviteModal('${j.id}')">ชวนเพื่อน/รับคู่</button>
            `}
          </div>
        </div>`;
      }).join("")}`;
  }

  function viewChat() {
    if (state.demoState === "empty") return H.emptyState("ยังไม่มีข้อความแชต", "ส่งโปรไฟล์ในหน้างานเด้งเพื่อเริ่มคุยกับลูกค้า", "ดูงานเด้ง", "partnerActions.go('E-03')");
    const a = state.agreement;
    const split = H.calcSplit(a.hours * RATE, state.monthlyHours);
    return `<div class="chat-wrap">
      <div class="policy-banner" style="margin:8px 12px 0;font-size:11.5px;">ห้ามส่งเบอร์โทรหรือ LINE ระบบปิดบังอัตโนมัติ · คุยตกลงค่าเดินทางเป็นเหรียญในนี้เท่านั้น</div>
      <div class="chat-messages">
        ${state.chats.map((m) => `<div class="msg-bubble ${m.from}"><div>${m.text}</div>${m.from !== "sys" ? `<span class="msg-time">${m.time}</span>` : ""}</div>`).join("")}
      </div>
      <div style="padding:10px 12px;background:#FFFFFF;border-top:1px solid var(--border);">
        <div class="flex justify-between items-center gap-8 mb-8">
          <div class="text-xs">ค่าเดินทาง (เหรียญ): <input type="number" class="input tabular" style="width:90px;padding:4px 8px;display:inline-block;" value="${a.travel}" onchange="partnerActions.setTravel(this.value)"/></div>
          <div class="text-xs text-right">รับสุทธิ: <strong class="tabular" style="color:var(--primary);">${H.fmtCoins(split.partnerNet + a.travel)}</strong></div>
        </div>
        <button class="btn btn-primary btn-sm w-full" onclick="partnerActions.confirmAgreement()">ยืนยันข้อตกลง (${a.hours} ชม. + เดินทาง ${H.fmtCoins(a.travel)})</button>
      </div>
      <div class="chat-input-bar">
        <input id="partnerChatInput" class="input" placeholder="พิมพ์ข้อความสุภาพ..." onkeydown="if(event.key==='Enter')partnerActions.sendChat()"/>
        <button class="btn btn-primary btn-sm" onclick="partnerActions.sendChat()">ส่ง</button>
      </div>
    </div>`;
  }

  function viewTravel() {
    if (state.demoState === "empty") return H.emptyState("ยังไม่มีงานที่ต้องเดินทาง", "เมื่อยืนยันข้อตกลงครบ 2 ฝั่งแล้วจะสามารถกดออกเดินทางได้ที่นี่", "ไปหน้าแชต", "partnerActions.go('E-04')");
    const mapProg = state.tripStage === "arrived" ? 1 : state.tripStage === "travelling" ? 0.55 : 0.08;
    return `
      <div class="card">
        <div class="flex justify-between items-center mb-8">
          <div>
            <div class="fw-700">${state.agreement.customerName} · ร้านทองหล่อ ซ.10</div>
            <div class="text-xs text-muted">${state.agreement.hours} ชม. · ค่าเดินทาง ${H.fmtCoins(state.agreement.travel)} เหรียญ</div>
          </div>
          <span class="badge ${state.tripStage === "arrived" ? "badge-primary" : state.tripStage === "travelling" ? "badge-info" : "badge-warn"}">
            ${state.tripStage === "arrived" ? "ถึงแล้ว" : state.tripStage === "travelling" ? "กำลังเดินทาง" : "รอยืนยันออกเดินทาง"}
          </span>
        </div>
        <div class="map-box">
          ${H.mapSvg(mapProg, "คุณ", "ทองหล่อ ซ.10")}
          <div class="map-overlay-chip">${state.customerNoShow15m ? "⚠ ลูกค้าหายเกิน 15 นาที" : state.tripStage === "arrived" ? "รอรับรหัสเริ่มงาน" : "เส้นทางจำลอง"}</div>
        </div>
        ${state.customerNoShow15m ? `
          <div class="card warning-card mb-8" style="padding:10px;">
            <div class="text-xs fw-700" style="color:var(--accent-text);">ลูกค้าไม่มาพบเกิน 15 นาที — พาร์ทเนอร์ได้รับค่าเดินทางเต็มจำนวน (${H.fmtCoins(state.agreement.travel)} เหรียญ)</div>
            <button class="btn btn-accent btn-sm w-full mt-8" style="margin-top:8px;" onclick="partnerActions.claimNoShow()">ปิดเคสและรับค่าเดินทางเต็ม</button>
          </div>` : ""}
        <div class="flex gap-8 mb-8">
          ${state.tripStage === "ready" ? `<button class="btn btn-primary w-full" onclick="partnerActions.setTripStage('travelling')">ออกเดินทาง</button>` : ""}
          ${state.tripStage === "travelling" ? `<button class="btn btn-primary w-full" onclick="partnerActions.setTripStage('arrived')">ถึงจุดนัดพบแล้ว</button>` : ""}
          ${state.tripStage === "arrived" ? `<button class="btn btn-primary w-full" onclick="partnerActions.go('E-06')">กรอกรหัสเริ่มงาน</button>` : ""}
        </div>
        <div class="flex gap-8">
          <button class="btn btn-outline btn-sm" style="flex:1;" onclick="partnerActions.toggleNoShow()">จำลองลูกค้าหาย 15 น.</button>
          <button class="btn btn-danger-outline btn-sm" style="flex:1;" onclick="partnerActions.openCancelModal()">ยกเลิกงาน</button>
        </div>
      </div>`;
  }

  function viewPin() {
    return `
      <div class="card text-center">
        <div class="fw-700" style="font-size:16px;">กรอกรหัสเริ่มงานจากลูกค้า</div>
        <p class="card-sub mt-6">รหัส 4 หลักที่ลูกค้าแจ้งเมื่อพบตัวจริง (รหัสจำลอง: <strong class="tabular">${state.expectedPin}</strong>)</p>
        <div class="pin-dots">
          ${[0,1,2,3].map((i) => `<div class="pin-box ${state.pinInput[i] ? "filled" : ""}">${state.pinInput[i] || ""}</div>`).join("")}
        </div>
        <div class="keypad">
          ${["1","2","3","4","5","6","7","8","9","C","0","⌫"].map((k) => `<button onclick="partnerActions.pressKey('${k}')">${k}</button>`).join("")}
        </div>
        <button class="btn btn-primary w-full mt-12" style="margin-top:14px;" onclick="partnerActions.verifyPin()" ${state.pinInput.length < 4 ? "disabled" : ""}>ยืนยันเริ่มนับเวลา</button>
      </div>`;
  }

  function viewTimer() {
    if (state.demoState === "empty" || state.tripStage !== "running") {
      return H.emptyState("ยังไม่มีงานที่กำลังนับเวลา", "กรอกรหัสเริ่มงานเมื่อพบลูกค้าแล้วตัวนับเวลาจะเริ่มทำงาน", "ไปหน้ากรอกรหัส", "partnerActions.go('E-06')");
    }
    const rem = Math.max(0, state.totalSec - state.elapsedSec);
    const pct = Math.min(100, Math.round((state.elapsedSec / state.totalSec) * 100));
    return `
      <div class="card text-center">
        <span class="badge badge-success">กำลังทำงาน · ${state.agreement.customerName} (${state.agreement.hours} ชม.)</span>
        ${state.extendedNote ? `<div class="mt-6"><span class="badge badge-coin">ลูกค้าต่อเวลาเพิ่มแล้ว</span></div>` : ""}
        <div class="text-xs text-muted mt-12">เวลาคงเหลือ</div>
        <div class="display-num tabular" style="font-size:38px;color:var(--primary);margin:4px 0 12px;">${H.formatTimer(rem)}</div>
        <div class="progress mb-12"><div class="progress-bar teal" style="width:${pct}%"></div></div>
        <div class="policy-banner text-left" style="font-size:11.5px;text-align:left;">เริ่มนับเวลาแล้วยกเลิกไม่ได้ หากเกิดเหตุฉุกเฉินให้กดปุ่ม <strong>SOS / แจ้งเหตุหยุดงาน</strong> ระบบคิดตามเวลาจริง</div>
        <div class="flex gap-8 mb-8">
          <button class="btn btn-outline btn-sm" style="flex:1;" onclick="partnerActions.simExtend()">จำลองลูกค้าต่อเวลา +1 ชม.</button>
          <button class="btn btn-primary btn-sm" style="flex:1;" onclick="partnerActions.finishShiftBtn()">จบงาน + รีวิว</button>
        </div>
        <button class="btn btn-danger btn-sm w-full" onclick="partnerActions.openSosModal()">SOS / แจ้งเหตุหยุดงาน</button>
      </div>`;
  }

  function viewEarnings() {
    if (state.demoState === "empty") return H.emptyState("ยังไม่มีรายได้จากงานที่จบแล้ว", "รายได้จะปลดล็อกให้ถอนได้หลังจบงานครบ 24 ชั่วโมง", "ดูงานเด้ง", "partnerActions.go('E-03')");
    const split = H.calcSplit(RATE, state.monthlyHours);
    return `
      <div class="grid-2">
        <div class="card highlight">
          <div class="text-xs text-muted">พร้อมถอน (ครบ 24 ชม.)</div>
          <div class="display-num" style="font-size:26px;color:var(--primary);">${H.fmtCoins(state.earnings.readyToWithdraw)}</div>
          <button class="btn btn-primary btn-sm w-full mt-8" style="margin-top:8px;" onclick="partnerActions.go('E-09')">ไปหน้าถอนเงิน</button>
        </div>
        <div class="card warning-card">
          <div class="text-xs" style="color:var(--accent-text);">รอปลดล็อก 24 ชม.</div>
          <div class="display-num" style="font-size:26px;color:var(--accent-text);">${H.fmtCoins(state.earnings.locked24h)}</div>
          <div class="text-xs mt-8" style="color:var(--accent-text);margin-top:8px;">โอนเป็นรอบเมื่อครบกำหนด</div>
        </div>
      </div>
      <div class="section-title"><span>รายการรายได้ (หักแพลตฟอร์ม ${split.platformPct}%)</span></div>
      ${state.earnings.items.map((it) => {
        const s = H.calcSplit(it.gross, state.monthlyHours);
        return `<div class="card">
          <div class="flex justify-between items-center mb-6">
            <div class="fw-700">${it.customer} <span class="text-xs text-muted fw-600">· ${it.id}</span></div>
            <span class="badge ${it.unlocked ? "badge-success" : "badge-warn"}">${it.status}</span>
          </div>
          <div class="kv-row text-xs"><span>${it.date} · ${it.hours} ชม.</span><span>ค่าจ้าง ${H.fmtCoins(it.gross)} − หัก ${s.platformPct}% (${H.fmtCoins(s.platformFee)})</span></div>
          <div class="kv-row text-xs"><span>สุทธิ (รวมค่าเดินทาง ${H.fmtCoins(it.travel)})</span><strong class="tabular" style="color:var(--primary);">${H.fmtCoins(s.partnerNet + it.travel)} เหรียญ</strong></div>
        </div>`;
      }).join("")}`;
  }

  function viewWithdraw() {
    return `
      <div class="card highlight">
        <div class="text-xs text-muted">ยอดพร้อมถอน (เหรียญจากงานที่จบแล้วครบ 24 ชม.)</div>
        <div class="display-num" style="color:var(--primary);">${H.fmtCoins(state.earnings.readyToWithdraw)} <span class="text-sm">เหรียญ</span></div>
        <div class="text-xs text-muted mt-6">รอบการโอนเงิน: ทุกวัน 16:00 น. (โอนเป็นรอบ)</div>
      </div>
      <div class="card">
        <div class="field">
          <label>จำนวนเหรียญที่ต้องการถอน</label>
          <input id="wdAmount" type="number" class="input tabular" value="${state.withdrawAmount}" min="100"/>
        </div>
        <div class="text-xs text-muted mb-12">บัญชีรับเงินจำลอง: กสิกรไทย •••• 4821</div>
        <button class="btn btn-primary w-full" onclick="partnerActions.requestWithdraw()">ส่งคำขอถอนเงิน</button>
      </div>
      <div class="section-title"><span>ประวัติคำขอถอน</span></div>
      ${state.demoState === "empty" ? H.emptyState("ยังไม่มีรายการถอน", "คำขอถอนจะแสดงที่นี่พร้อมสลิปเมื่อแอดมินโอนแล้ว") : state.withdrawals.map((w) => `
        <div class="card">
          <div class="flex justify-between items-center mb-6">
            <div class="fw-700 tabular">${H.fmtCoins(w.amount)} เหรียญ <span class="text-xs text-muted fw-600">· ${w.id}</span></div>
            <span class="badge ${w.status === "โอนแล้ว" ? "badge-success" : "badge-warn"}">${w.status}</span>
          </div>
          <div class="text-xs text-muted">${w.round}</div>
          ${w.ref ? `<button class="btn btn-outline btn-sm mt-8" style="margin-top:8px;" onclick="partnerActions.openSlipModal('${w.ref}')">ดูสลิปโอนเงิน (${w.ref})</button>` : ""}
        </div>`).join("")}`;
  }

  function viewTier() {
    const pct = Math.min(100, Math.round((state.monthlyHours / 40) * 100));
    const reached = state.monthlyHours >= 40;
    const sample = H.calcSplit(RATE, state.monthlyHours);
    return `
      <div class="card ${reached ? "highlight" : "warning-card"}">
        <div class="flex justify-between items-center mb-8">
          <div class="fw-700" style="font-size:16px;">${reached ? "ระดับพิเศษ (40+ ชม./เดือน)" : "ระดับมาตรฐาน"}</div>
          <span class="badge ${reached ? "badge-success" : "badge-coin"}">พาร์ทเนอร์ ${sample.partnerPct}% · แพลตฟอร์ม ${sample.platformPct}%</span>
        </div>
        <div class="display-num tabular" style="font-size:30px;">${state.monthlyHours} / 40 <span class="text-sm fw-600">ชม.</span></div>
        <div class="progress mt-8 mb-8" style="margin:10px 0 8px;"><div class="progress-bar ${reached ? "teal" : ""}" style="width:${pct}%"></div></div>
        <div class="text-xs text-muted">${reached ? "คุณปลดล็อกค่าธรรมเนียมพิเศษ หักแพลตฟอร์มเพียง 18% แล้ว" : `ทำอีก ${40 - state.monthlyHours} ชม. ในเดือนนี้ เพื่อลดค่าธรรมเนียมจาก 20% เหลือ 18%`}</div>
      </div>
      <div class="card">
        <div class="fw-700 text-sm mb-8">ตัวอย่างส่วนแบ่งต่อ 1 ชั่วโมง (375 เหรียญ)</div>
        <div class="kv-row"><span>ระดับมาตรฐาน (&lt; 40 ชม./เดือน)</span><strong class="tabular">รับ 300 (80%) · หัก 75 (20%)</strong></div>
        <div class="kv-row"><span>ระดับพิเศษ (≥ 40 ชม./เดือน)</span><strong class="tabular" style="color:var(--primary);">รับ 308 (82%) · หัก 67 (18%)</strong></div>
      </div>
      <div class="card">
        <div class="text-xs text-muted mb-8">ทดลองสลับชั่วโมงสะสมเพื่อดูการคำนวณอัตโนมัติ:</div>
        <div class="flex gap-8">
          <button class="btn btn-outline btn-sm" style="flex:1;" onclick="partnerActions.setMonthlyHours(36)">จำลอง 36 ชม. (80/20)</button>
          <button class="btn btn-soft btn-sm" style="flex:1;" onclick="partnerActions.setMonthlyHours(44)">จำลอง 44 ชม. (82/18)</button>
        </div>
      </div>`;
  }

  function renderModal() {
    if (!state.modal) return "";
    if (state.modal === "invite") {
      return `<div class="modal-backdrop"><div class="modal-sheet">
        <div class="modal-head"><h3>ชวนเพื่อนที่ยืนยันตัวตนแล้ว</h3><button class="icon-btn" onclick="partnerActions.closeModal()">×</button></div>
        <div class="card highlight">
          <div class="fw-700 text-sm">เจน · ยืนยันตัวตนแล้ว ✓</div>
          <div class="text-xs text-muted">เขตสีลม–สาทร · รีวิว 4.7★</div>
        </div>
        <label class="checkbox-row mb-12">
          <input type="checkbox" ${state.modalData.pairOnly ? "checked" : ""} onchange="partnerActions.togglePairOnly(this.checked)"/>
          <span>เลือก <strong>"รับคู่เท่านั้น"</strong> (แสดงป้ายให้ลูกค้าทราบว่าจะรับงานพร้อมเพื่อน)</span>
        </label>
        <div class="flex gap-8">
          <button class="btn btn-outline" style="flex:1;" onclick="partnerActions.closeModal()">ยกเลิก</button>
          <button class="btn btn-primary" style="flex:1;" onclick="partnerActions.sendProfile('${state.modalData.jobId}', true)">ส่งโปรไฟล์แบบคู่</button>
        </div>
      </div></div>`;
    }
    if (state.modal === "cancel") {
      return `<div class="modal-backdrop"><div class="modal-sheet">
        <div class="modal-head"><h3 style="color:var(--danger);">ยืนยันการยกเลิกงาน</h3><button class="icon-btn" onclick="partnerActions.closeModal()">×</button></div>
        <div class="card danger-card">
          <div class="fw-700 text-sm" style="color:var(--danger);">พาร์ทเนอร์ยกเลิกงานหลังยืนยันข้อตกลง</div>
          <p class="text-xs mt-6 mb-0">• ระบบคืนเหรียญให้ลูกค้าเต็มจำนวน 100%<br/>• คะแนนความน่าเชื่อถือของคุณจะถูกตัด <strong>−10 คะแนน</strong></p>
        </div>
        <div class="flex gap-8">
          <button class="btn btn-outline" style="flex:1;" onclick="partnerActions.closeModal()">ไม่ยกเลิก</button>
          <button class="btn btn-danger" style="flex:1;" onclick="partnerActions.confirmCancel()">ยืนยันยกเลิก (-10 คะแนน)</button>
        </div>
      </div></div>`;
    }
    if (state.modal === "sos") {
      return `<div class="modal-backdrop"><div class="modal-sheet">
        <div class="modal-head"><h3 style="color:var(--danger);">SOS / แจ้งเหตุหยุดงาน</h3><button class="icon-btn" onclick="partnerActions.closeModal()">×</button></div>
        <p class="text-sm text-muted">ระบบจะหยุดงานทันที บันทึกแจ้งแอดมิน และคำนวณรายได้ตามเวลาทำงานจริง</p>
        <div class="flex gap-8">
          <button class="btn btn-outline" style="flex:1;" onclick="partnerActions.closeModal()">กลับ</button>
          <button class="btn btn-danger" style="flex:1;" onclick="partnerActions.confirmSos()">ยืนยันหยุดงาน</button>
        </div>
      </div></div>`;
    }
    if (state.modal === "review") {
      const st = state.modalData.stars || 5;
      return `<div class="modal-backdrop"><div class="modal-sheet">
        <div class="modal-head"><h3>รีวิวลูกค้า (1–5 ดาว)</h3><button class="icon-btn" onclick="partnerActions.closeModal()">×</button></div>
        <div class="stars">${[1,2,3,4,5].map((n) => `<button class="star-btn ${n <= st ? "on" : ""}" onclick="partnerActions.setReviewStar(${n})">★</button>`).join("")}</div>
        <div class="field"><label>คอมเมนต์</label><textarea class="textarea" placeholder="เขียนรีวิวลูกค้าอย่างสุภาพ..."></textarea></div>
        <button class="btn btn-primary w-full" onclick="partnerActions.submitReview()">ส่งรีวิวลูกค้า</button>
      </div></div>`;
    }
    if (state.modal === "slip") {
      return `<div class="modal-backdrop"><div class="modal-sheet">
        <div class="modal-head"><h3>สลิปโอนเงินจำลอง</h3><button class="icon-btn" onclick="partnerActions.closeModal()">×</button></div>
        <div class="card highlight text-center">
          <div class="fw-700" style="color:var(--success);">โอนเงินสำเร็จ</div>
          <div class="text-xs text-muted mt-6">เลขอ้างอิง: <strong class="tabular">${state.modalData.ref}</strong></div>
          <div class="kv-row text-xs mt-8"><span>ผู้โอน</span><strong>DekN Platform</strong></div>
          <div class="kv-row text-xs"><span>บัญชีปลายทาง</span><strong>กสิกรไทย •••• 4821</strong></div>
        </div>
        <button class="btn btn-primary w-full" onclick="partnerActions.closeModal()">ปิด</button>
      </div></div>`;
    }
    if (state.modal === "delete") {
      return `<div class="modal-backdrop"><div class="modal-sheet">
        <div class="modal-head"><h3 style="color:var(--danger);">ยืนยันการลบบัญชีพาร์ทเนอร์</h3><button class="icon-btn" onclick="partnerActions.closeModal()">×</button></div>
        <p class="text-sm text-muted">ข้อมูลส่วนตัวจะถูกลบตามสิทธิ์ PDPA กรุณาตรวจสอบรายการถอนคงค้างก่อนยืนยัน</p>
        <div class="flex gap-8">
          <button class="btn btn-outline" style="flex:1;" onclick="partnerActions.closeModal()">ยกเลิก</button>
          <button class="btn btn-danger" style="flex:1;" onclick="partnerActions.confirmDelete()">ยืนยันลบบัญชี</button>
        </div>
      </div></div>`;
    }
    return "";
  }

  function render() {
    const isChat = state.screen === "E-04" && state.demoState === "normal";
    document.getElementById("phoneApp").innerHTML = `
      <div class="phone-notch"><span>10:30</span><span>DekN · พาร์ทเนอร์</span></div>
      <div class="app-header">
        <div class="app-header-left">
          ${state.screen !== "E-02" && state.screen !== "E-01" ? `<button class="icon-btn" onclick="partnerActions.go('E-02')">←</button>` : `<div class="brand-mark">DN</div>`}
          <h1>${titleMap()}</h1>
        </div>
        <span class="badge ${state.online ? "badge-success" : "badge-neutral"}" style="font-size:11px;">${state.online ? "ออนไลน์" : "ออฟไลน์"}</span>
      </div>
      <div class="app-body ${isChat ? "no-pad" : ""}">${renderMain()}</div>
      ${state.screen !== "E-01" ? `<nav class="bottom-nav">
        <button class="nav-item ${["E-02","E-03","E-05","E-06","E-07"].includes(state.screen) ? "active" : ""}" onclick="partnerActions.go('E-02')"><span class="nav-ico">◈</span><span>รับงาน</span></button>
        <button class="nav-item ${state.screen === "E-04" ? "active" : ""}" onclick="partnerActions.go('E-04')"><span class="nav-ico">◌</span><span>แชต</span></button>
        <button class="nav-item ${["E-08","E-09"].includes(state.screen) ? "active" : ""}" onclick="partnerActions.go('E-08')"><span class="nav-ico">฿</span><span>รายได้</span></button>
        <button class="nav-item ${state.screen === "E-10" ? "active" : ""}" onclick="partnerActions.go('E-10')"><span class="nav-ico">★</span><span>ส่วนแบ่ง</span></button>
      </nav>` : ""}
      ${renderModal()}
    `;

    document.getElementById("protoControls").innerHTML = `
      <h3><span class="brand-mark" style="width:24px;height:24px;font-size:11px;">DN</span> ฝั่งพาร์ทเนอร์ (App)</h3>
      <p class="proto-sub">แถบควบคุมต้นแบบสำหรับทดสอบทั้ง 10 หน้าจอและสถานะระบบ</p>
      <div class="ctrl-group">
        <span class="ctrl-label">สถานะหน้าจอ (UI States)</span>
        <div class="ctrl-row">
          <button class="ctrl-btn ${state.demoState === "normal" ? "active" : ""}" onclick="partnerActions.setDemoState('normal')">ปกติ</button>
          <button class="ctrl-btn ${state.demoState === "empty" ? "active" : ""}" onclick="partnerActions.setDemoState('empty')">ว่าง</button>
          <button class="ctrl-btn ${state.demoState === "loading" ? "active" : ""}" onclick="partnerActions.setDemoState('loading')">กำลังโหลด</button>
          <button class="ctrl-btn danger ${state.demoState === "error" ? "active" : ""}" onclick="partnerActions.setDemoState('error')">ผิดพลาด</button>
        </div>
      </div>
      <div class="ctrl-group">
        <span class="ctrl-label">จำลองสถานะ KYC (E-01)</span>
        <div class="ctrl-row">
          <button class="ctrl-btn ${state.kycStatus === "pending" ? "active" : ""}" onclick="partnerActions.setKycStatus('pending');partnerActions.go('E-01')">รออนุมัติ</button>
          <button class="ctrl-btn danger ${state.kycStatus === "rejected" ? "active" : ""}" onclick="partnerActions.setKycStatus('rejected');partnerActions.go('E-01')">ไม่ผ่าน</button>
          <button class="ctrl-btn ${state.kycStatus === "approved" ? "active" : ""}" onclick="partnerActions.setKycStatus('approved');partnerActions.go('E-01')">อนุมัติแล้ว</button>
        </div>
      </div>
      <div class="ctrl-group">
        <span class="ctrl-label">กระโดดไปหน้าจอ</span>
        <div class="screen-jump">
          ${SCREENS.map((s) => `<button class="ctrl-btn ${state.screen === s.id ? "active" : ""}" onclick="partnerActions.go('${s.id}')">${s.label}</button>`).join("")}
        </div>
      </div>
      <div class="ctrl-links">
        <a href="index.html">เมนูรวม</a>
        <a href="dekn-customer-prototype.html">ฝั่งลูกค้า</a>
        <a href="dekn-admin-prototype.html">แอดมิน</a>
      </div>
    `;
  }

  startTicking();
  render();
})();
