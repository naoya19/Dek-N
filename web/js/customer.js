/* ==========================================================================
   DekN Customer App & Web App Prototype (C-01 to C-12)
   Neutral terminology: "พาร์ทเนอร์" everywhere
   ========================================================================== */

(function () {
  const H = window.DEKN_HELPERS;
  const RATE = window.DEKN_RATE_PER_HOUR;
  const PENALTY = window.DEKN_CANCEL_PENALTY;

  const SCREENS = [
    { id: "C-01", label: "C-01 สมัคร/เข้าสู่ระบบ" },
    { id: "C-02", label: "C-02 หน้าแรก" },
    { id: "C-03", label: "C-03 เปิดงาน" },
    { id: "C-04", label: "C-04 รายชื่อเสนอตัว" },
    { id: "C-05", label: "C-05 โปรไฟล์+รีวิว" },
    { id: "C-06", label: "C-06 แชต" },
    { id: "C-07", label: "C-07 ยืนยันข้อตกลง" },
    { id: "C-08", label: "C-08 ติดตามเดินทาง" },
    { id: "C-09", label: "C-09 นับเวลา" },
    { id: "C-10", label: "C-10 กระเป๋าเหรียญ" },
    { id: "C-11", label: "C-11 เติมเงิน" },
    { id: "C-12", label: "C-12 ประวัติ" }
  ];

  const state = {
    screen: "C-02",
    prevScreen: "C-02",
    demoState: "normal", // normal | empty | loading | error
    mode: "web", // web | app
    wallet: {
      usable: 2600,
      held: 1800,
      bonus: 150,
      bonusExpiry: "31 ม.ค. 2570"
    },
    auth: {
      method: "phone",
      phone: "0812345678",
      otpSent: false,
      otp: "",
      age20: true,
      pdpa: true,
      loggedIn: true
    },
    jobForm: {
      title: "ดินเนอร์สังสรรค์หลังเลิกงาน",
      zone: "สุขุมวิท–ทองหล่อ",
      venue: "ร้านอาหารย่านทองหล่อ ซอย 10",
      dateTime: "วันนี้ 19:30 น.",
      hours: 2,
      count: 2,
      note: "งานนั่งดื่มและพูดคุยสุภาพเท่านั้น ไม่มีบริการทางเพศ"
    },
    selectedProfileId: "p1",
    activeChatId: "p1",
    chats: {
      p1: [
        { from: "them", text: "สวัสดีครับ ยินดีรับงานนั่งดื่ม/พูดคุยสุภาพ ค่าเดินทางไปทองหล่อขอ 150 เหรียญครับ", time: "10:12" },
        { from: "me", text: "โอเคครับ ตกลง 2 ชั่วโมง ค่าเดินทาง 150 เหรียญนะครับ", time: "10:13" }
      ],
      p2: [
        { from: "sys", text: "พาร์ทเนอร์พลอยเลือก \"รับคู่เท่านั้น\" ร่วมกับเจน (ยืนยันตัวตนแล้วทั้งคู่)", time: "10:10" },
        { from: "them", text: "สวัสดีค่ะ รับงานคู่ 2 คน ค่าเดินทางคนละ 150 เหรียญนะคะ", time: "10:11" }
      ]
    },
    bookings: [
      {
        id: "BK-1",
        partnerId: "p1",
        name: "มินท์",
        bg: "#CCFBF1",
        pairLabel: "",
        hours: 2,
        travel: 150,
        customerConfirmed: true,
        partnerConfirmed: true,
        stage: "travelling", // negotiating | confirmed | travelling | arrived | running | completed | cancelled | sos
        stalled10m: false,
        startCode: "4829",
        elapsedSec: 2740,
        totalSec: 7200,
        reviewed: false
      },
      {
        id: "BK-2",
        partnerId: "p2",
        name: "พลอย",
        bg: "#FEF3C7",
        pairLabel: "รับคู่กับเจน",
        hours: 2,
        travel: 150,
        customerConfirmed: true,
        partnerConfirmed: false,
        stage: "confirmed",
        stalled10m: false,
        startCode: "7315",
        elapsedSec: 0,
        totalSec: 7200,
        reviewed: false
      }
    ],
    topup: {
      step: 1, // 1 amount, 2 qr, 3 slip, 4 verify
      amount: 1500,
      bonusPreview: 150,
      slipName: "",
      verifyStatus: "idle" // idle | checking | success | fail
    },
    history: [
      { id: "HIS-901", partner: "มินท์", date: "20 ธ.ค. 2569", hours: 2, total: 900, status: "จบงานแล้ว", statusType: "success", myReview: "5★ มารยาทดี ตรงเวลา", theirReview: "5★ ลูกค้าสุภาพครับ" },
      { id: "HIS-892", partner: "พลอย", date: "14 ธ.ค. 2569", hours: 2, total: 50, status: "ยกเลิกก่อนเดินทาง (ค่าปรับ 50 เหรียญ)", statusType: "warn", myReview: "-", theirReview: "-" },
      { id: "HIS-884", partner: "เจน", date: "08 ธ.ค. 2569", hours: 3, total: 1275, status: "จบงานแล้ว", statusType: "success", myReview: "4★ บริการสุภาพเรียบร้อย", theirReview: "5★ บรรยากาศดีค่ะ" }
    ],
    modal: null,
    modalData: {}
  };

  let timerHandle = null;
  function startTicking() {
    if (timerHandle) clearInterval(timerHandle);
    timerHandle = setInterval(() => {
      let changed = false;
      state.bookings.forEach((b) => {
        if (b.stage === "running") {
          b.elapsedSec += 1;
          changed = true;
          if (b.elapsedSec >= b.totalSec) {
            b.stage = "completed";
            const total = b.hours * RATE + b.travel;
            state.wallet.held = Math.max(0, state.wallet.held - total);
            state.history.unshift({
              id: "HIS-" + Math.floor(100 + Math.random() * 899),
              partner: b.name,
              date: "25 ธ.ค. 2569",
              hours: b.hours,
              total,
              status: "ระบบจบงานอัตโนมัติ",
              statusType: "success",
              myReview: "รอรีวิว",
              theirReview: "รอรีวิว"
            });
            H.showToast(`ระบบจบงานอัตโนมัติ (${b.name}) — กรุณาให้รีวิว`);
            openReviewModal(b.id);
          }
        }
      });
      if (changed && state.screen === "C-09") render();
    }, 1000);
  }

  function calcCancelInfo(b) {
    if (!b.customerConfirmed || !b.partnerConfirmed || b.stage === "negotiating") {
      return {
        canCancel: true,
        deduct: 0,
        title: "ยกเลิกก่อนยืนยันข้อตกลงทั้ง 2 ฝั่ง",
        detail: "ไม่มีค่าธรรมเนียม (ฟรี 0 เหรียญ)"
      };
    }
    if (b.stalled10m) {
      return {
        canCancel: true,
        deduct: 0,
        title: "พาร์ทเนอร์ไม่ขยับเกิน 10 นาที",
        detail: "ยกเลิกฟรี 0 เหรียญ ระบบคืนเหรียญที่พักไว้ทั้งหมด"
      };
    }
    if (b.stage === "confirmed") {
      return {
        canCancel: true,
        deduct: PENALTY,
        title: "ยกเลิกหลังยืนยัน (พาร์ทเนอร์ยังไม่เดินทาง)",
        detail: "หักค่าปรับ 50 เหรียญ"
      };
    }
    if (b.stage === "travelling") {
      const fee = PENALTY + b.travel;
      const pShare = Math.round(fee * 0.8);
      const platShare = fee - pShare;
      return {
        canCancel: true,
        deduct: fee,
        title: "ยกเลิกระหว่างเดินทาง",
        detail: `หักค่าปรับ 50 + ค่าเดินทาง ${H.fmtCoins(b.travel)} = ${H.fmtCoins(fee)} เหรียญ (พาร์ทเนอร์ 80% = ${H.fmtCoins(pShare)}, แพลตฟอร์ม 20% = ${H.fmtCoins(platShare)})`
      };
    }
    if (b.stage === "arrived") {
      const fee = PENALTY + b.travel;
      return {
        canCancel: true,
        deduct: fee,
        title: "พาร์ทเนอร์ถึงจุดนัดพบแล้ว (ยังไม่เริ่มเวลา)",
        detail: `หักค่าปรับ 50 + ค่าเดินทาง ${H.fmtCoins(b.travel)} = ${H.fmtCoins(fee)} เหรียญ (พาร์ทเนอร์ได้ 100%)`
      };
    }
    if (b.stage === "running") {
      return {
        canCancel: false,
        deduct: 0,
        title: "เริ่มนับเวลาแล้ว — ยกเลิกไม่ได้",
        detail: "หากเกิดเหตุฉุกเฉินให้กดปุ่ม SOS/แจ้งเหตุหยุดงาน ระบบจะคิดเงินตามเวลาจริง"
      };
    }
    return { canCancel: false, deduct: 0, title: "สถานะนี้ยกเลิกไม่ได้", detail: "-" };
  }

  function go(screenId) {
    state.prevScreen = state.screen;
    state.screen = screenId;
    state.modal = null;
    render();
  }

  window.setDemoState = function (st) {
    state.demoState = st;
    render();
  };

  window.custActions = {
    go,
    setMode(m) { state.mode = m; render(); },
    setDemoState(st) { state.demoState = st; render(); },
    openProfile(pid) { state.selectedProfileId = pid; go("C-05"); },
    openChat(pid) {
      state.activeChatId = pid;
      if (!state.chats[pid]) {
        const p = window.DEKN_DATA.partners.find((x) => x.id === pid);
        state.chats[pid] = [{ from: "them", text: `สวัสดีครับ/ค่ะ ยินดีให้บริการงานนั่งดื่ม/พูดคุยสุภาพ (${p ? p.name : "พาร์ทเนอร์"})`, time: "เมื่อสักครู่" }];
      }
      go("C-06");
    },
    sendOtp() {
      state.auth.otpSent = true;
      H.showToast("ส่งรหัส OTP จำลองแล้ว: 123456");
      render();
    },
    verifyAuth(isGoogle) {
      if (!state.auth.age20 || !state.auth.pdpa) {
        H.showToast("กรุณายืนยันอายุ 20 ปีขึ้นไปและยอมรับ PDPA");
        return;
      }
      if (!isGoogle && state.auth.otp !== "123456") {
        H.showToast("รหัส OTP ไม่ถูกต้อง (ทดสอบด้วย 123456)");
        return;
      }
      state.auth.loggedIn = true;
      H.showToast("เข้าสู่ระบบสำเร็จ");
      go("C-02");
    },
    submitJob() {
      const f = state.jobForm;
      if (!f.venue.trim()) {
        H.showToast("กรุณาระบุสถานที่นัดพบ");
        return;
      }
      H.showToast(`เปิดงานสำเร็จ — ต้องการพาร์ทเนอร์ ${f.count} คน`);
      go("C-04");
    },
    sendChat() {
      const input = document.getElementById("custChatInput");
      if (!input || !input.value.trim()) return;
      const res = H.sanitizeContact(input.value.trim());
      if (!state.chats[state.activeChatId]) state.chats[state.activeChatId] = [];
      state.chats[state.activeChatId].push({ from: "me", text: res.cleaned, time: "ตอนนี้" });
      if (res.blocked) {
        state.chats[state.activeChatId].push({ from: "sys", text: "ระบบซ่อนเบอร์โทร/LINE/@id เพื่อความปลอดภัยของผู้ใช้ กรุณาติดต่อในแอปเท่านั้น", time: "ตอนนี้" });
      }
      input.value = "";
      render();
    },
    updateTravel(bookingId, val) {
      const b = state.bookings.find((x) => x.id === bookingId);
      if (!b) return;
      b.travel = Math.max(0, parseInt(val || "0", 10) || 0);
      render();
    },
    updateHours(bookingId, val) {
      const b = state.bookings.find((x) => x.id === bookingId);
      if (!b) return;
      b.hours = Math.max(1, parseInt(val || "1", 10) || 1);
      b.totalSec = b.hours * 3600;
      render();
    },
    confirmAgreement(bookingId) {
      const b = state.bookings.find((x) => x.id === bookingId);
      if (!b) return;
      const needed = b.hours * RATE + b.travel + PENALTY;
      const totalAvail = state.wallet.usable + state.wallet.bonus;
      if (totalAvail < needed) {
        H.showToast(`เหรียญไม่พอรวมค่าปรับ (ต้องการ ${H.fmtCoins(needed)} เหรียญ)`);
        state.demoState = "error";
        render();
        return;
      }
      b.customerConfirmed = true;
      if (b.partnerConfirmed) {
        const holdAmt = b.hours * RATE + b.travel;
        b.stage = "confirmed";
        state.wallet.usable = Math.max(0, state.wallet.usable - holdAmt);
        state.wallet.held += holdAmt;
        H.showToast(`ยืนยันครบ 2 ฝั่ง — พักเหรียญ ${H.fmtCoins(holdAmt)} เหรียญแล้ว`);
      } else {
        H.showToast("ยืนยันฝั่งคุณแล้ว รอพาร์ทเนอร์กดยืนยัน");
      }
      render();
    },
    simPartnerConfirm(bookingId) {
      const b = state.bookings.find((x) => x.id === bookingId);
      if (!b) return;
      b.partnerConfirmed = true;
      if (b.customerConfirmed) {
        const holdAmt = b.hours * RATE + b.travel;
        b.stage = "confirmed";
        state.wallet.held += holdAmt;
      }
      H.showToast(`${b.name} ยืนยันข้อตกลงแล้ว`);
      render();
    },
    simStage(bookingId, stage) {
      const b = state.bookings.find((x) => x.id === bookingId);
      if (!b) return;
      b.stage = stage;
      b.stalled10m = false;
      if (stage === "running") {
        b.elapsedSec = Math.min(b.elapsedSec, 60);
      }
      render();
    },
    toggleStalled(bookingId) {
      const b = state.bookings.find((x) => x.id === bookingId);
      if (!b) return;
      b.stalled10m = !b.stalled10m;
      H.showToast(b.stalled10m ? "จำลอง: พาร์ทเนอร์ไม่ขยับเกิน 10 นาที (ยกเลิกฟรี)" : "จำลอง: พาร์ทเนอร์กำลังเคลื่อนที่");
      render();
    },
    openCancelModal(bookingId) {
      state.modal = "cancel";
      state.modalData = { bookingId };
      render();
    },
    executeCancel(bookingId) {
      const b = state.bookings.find((x) => x.id === bookingId);
      if (!b) return;
      const info = calcCancelInfo(b);
      const holdAmt = b.hours * RATE + b.travel;
      state.wallet.held = Math.max(0, state.wallet.held - holdAmt);
      const refund = Math.max(0, holdAmt - info.deduct);
      state.wallet.usable += refund;
      b.stage = "cancelled";
      state.history.unshift({
        id: "HIS-" + Math.floor(100 + Math.random() * 899),
        partner: b.name,
        date: "25 ธ.ค. 2569",
        hours: b.hours,
        total: info.deduct,
        status: info.deduct === 0 ? "ยกเลิกฟรี" : `ยกเลิก (${info.detail})`,
        statusType: info.deduct === 0 ? "neutral" : "warn",
        myReview: "-",
        theirReview: "-"
      });
      state.modal = null;
      H.showToast(`ยกเลิกสำเร็จ หัก ${H.fmtCoins(info.deduct)} เหรียญ`);
      render();
    },
    openMismatchModal(bookingId) {
      state.modal = "mismatch";
      state.modalData = { bookingId, reason: "", file: "" };
      render();
    },
    submitMismatch() {
      const reason = (document.getElementById("mismatchReason")?.value || "").trim();
      const b = state.bookings.find((x) => x.id === state.modalData.bookingId);
      if (!reason) {
        H.showToast("กรุณากรอกเหตุผลที่แจ้งคนไม่ตรงโปรไฟล์");
        return;
      }
      if (b) {
        b.stage = "cancelled";
        const holdAmt = b.hours * RATE + b.travel;
        state.wallet.held = Math.max(0, state.wallet.held - holdAmt);
        state.wallet.usable += holdAmt;
        state.history.unshift({
          id: "HIS-" + Math.floor(100 + Math.random() * 899),
          partner: b.name,
          date: "25 ธ.ค. 2569",
          hours: b.hours,
          total: 0,
          status: "แจ้งคนไม่ตรงโปรไฟล์ (ยกเลิกฟรี·แอดมินตรวจ)",
          statusType: "info",
          myReview: "-",
          theirReview: "-"
        });
      }
      state.modal = null;
      H.showToast("ส่งเรื่องให้แอดมินตรวจสอบแล้ว ยกเลิกฟรี 0 เหรียญ");
      render();
    },
    extendTime(bookingId) {
      const b = state.bookings.find((x) => x.id === bookingId);
      if (!b) return;
      if (state.wallet.usable + state.wallet.bonus < RATE) {
        H.showToast("เหรียญไม่พอสำหรับต่อเวลา 1 ชั่วโมง");
        return;
      }
      b.hours += 1;
      b.totalSec += 3600;
      state.wallet.usable = Math.max(0, state.wallet.usable - RATE);
      state.wallet.held += RATE;
      H.showToast(`ต่อเวลา +1 ชม. ให้ ${b.name} (พักเพิ่ม ${RATE} เหรียญ)`);
      render();
    },
    finishJob(bookingId) {
      const b = state.bookings.find((x) => x.id === bookingId);
      if (!b) return;
      b.stage = "completed";
      const total = b.hours * RATE + b.travel;
      state.wallet.held = Math.max(0, state.wallet.held - total);
      state.history.unshift({
        id: "HIS-" + Math.floor(100 + Math.random() * 899),
        partner: b.name,
        date: "25 ธ.ค. 2569",
        hours: b.hours,
        total,
        status: "จบงานแล้ว",
        statusType: "success",
        myReview: "รอรีวิว",
        theirReview: "รอรีวิว"
      });
      openReviewModal(bookingId);
    },
    openSosModal(bookingId) {
      state.modal = "sos";
      state.modalData = { bookingId };
      render();
    },
    confirmSos() {
      const b = state.bookings.find((x) => x.id === state.modalData.bookingId);
      if (!b) return;
      const elapsedHrs = Math.max(0.25, b.elapsedSec / 3600);
      const prorated = Math.round(elapsedHrs * RATE) + b.travel;
      const holdAmt = b.hours * RATE + b.travel;
      state.wallet.held = Math.max(0, state.wallet.held - holdAmt);
      state.wallet.usable += Math.max(0, holdAmt - prorated);
      b.stage = "sos";
      state.history.unshift({
        id: "HIS-" + Math.floor(100 + Math.random() * 899),
        partner: b.name,
        date: "25 ธ.ค. 2569",
        hours: Number(elapsedHrs.toFixed(1)),
        total: prorated,
        status: "SOS/หยุดงาน (คิดตามเวลาจริง)",
        statusType: "danger",
        myReview: "-",
        theirReview: "-"
      });
      state.modal = null;
      H.showToast(`หยุดงานฉุกเฉินแล้ว คิดตามเวลาจริง ${H.fmtCoins(prorated)} เหรียญ`);
      render();
    },
    setReviewStar(n) { state.modalData.stars = n; render(); },
    submitReview() {
      const b = state.bookings.find((x) => x.id === state.modalData.bookingId);
      const comment = (document.getElementById("revComment")?.value || "").trim();
      const stars = state.modalData.stars || 5;
      if (b) b.reviewed = true;
      if (state.history[0]) state.history[0].myReview = `${stars}★ ${comment || "บริการสุภาพเรียบร้อย"}`;
      state.modal = null;
      H.showToast(`ส่งรีวิว ${stars} ดาวขอบคุณครับ`);
      render();
    },
    openPdpaModal() { state.modal = "pdpa"; render(); },
    openDeleteModal() { state.modal = "delete"; render(); },
    confirmDelete() {
      state.modal = null;
      state.auth.loggedIn = false;
      H.showToast("ส่งคำขอลบบัญชีตามสิทธิ์ PDPA แล้ว");
      go("C-01");
    },
    closeModal() { state.modal = null; render(); },
    setTopupAmount(amt, bonus) {
      state.topup.amount = amt;
      state.topup.bonusPreview = bonus;
      render();
    },
    setTopupStep(step) { state.topup.step = step; render(); },
    onPickSlip(input) {
      if (input.files && input.files[0]) {
        state.topup.slipName = input.files[0].name;
      } else {
        state.topup.slipName = "slip-promptpay-demo.jpg";
      }
      render();
    },
    verifySlip(forceResult) {
      state.topup.step = 4;
      state.topup.verifyStatus = "checking";
      render();
      setTimeout(() => {
        const ok = forceResult !== "fail";
        state.topup.verifyStatus = ok ? "success" : "fail";
        if (ok) {
          state.wallet.usable += state.topup.amount;
          state.wallet.bonus += state.topup.bonusPreview;
          H.showToast(`เติมสำเร็จ +${H.fmtCoins(state.topup.amount)} เหรียญ`);
        }
        render();
      }, 900);
    },
    simDownloadApp() {
      H.showToast("เปิดลิงก์ดาวน์โหลดแอป DekN (iOS / Android)");
    },
    resetBookingDemo() {
      state.bookings.forEach((b) => {
        if (b.id === "BK-1") { b.stage = "running"; b.elapsedSec = 2740; b.reviewed = false; }
      });
      go("C-09");
    }
  };

  function openReviewModal(bookingId) {
    state.modal = "review";
    state.modalData = { bookingId, stars: 5 };
    render();
  }

  function screenHeaderTitle() {
    const map = {
      "C-01": "สมัคร / เข้าสู่ระบบ",
      "C-02": "DekN",
      "C-03": "เปิดงานใหม่",
      "C-04": "พาร์ทเนอร์ที่เสนอตัว",
      "C-05": "โปรไฟล์และรีวิว",
      "C-06": "แชตในแอป",
      "C-07": "ยืนยันข้อตกลง",
      "C-08": "ติดตามการเดินทาง",
      "C-09": "นับเวลาการทำงาน",
      "C-10": "กระเป๋าเหรียญ",
      "C-11": "เติมเหรียญ",
      "C-12": "ประวัติงานและเหรียญ"
    };
    return map[state.screen] || "DekN";
  }

  function renderMain() {
    if (state.demoState === "loading") return H.loadingSkeleton(3);
    if (state.demoState === "error") {
      const errMsg = state.screen === "C-07"
        ? "เหรียญไม่พอรวมค่าปรับ 50 เหรียญ กรุณาเติมเหรียญก่อนยืนยันข้อตกลง"
        : state.screen === "C-08"
          ? "โหลดแผนที่จำลองไม่สำเร็จ กรุณาตรวจสอบอินเทอร์เน็ตแล้วลองอีกครั้ง"
          : state.screen === "C-11"
            ? "อ่านข้อมูลสลิปไม่สำเร็จ กรุณาแนบภาพสลิปที่ชัดเจนอีกครั้ง"
            : "ไม่สามารถเชื่อมต่อข้อมูลได้ชั่วคราว กรุณาลองใหม่อีกครั้ง";
      return H.errorState("เกิดข้อผิดพลาด", errMsg, "ลองใหม่อีกครั้ง", "custActions.setDemoState('normal')");
    }

    switch (state.screen) {
      case "C-01": return viewAuth();
      case "C-02": return viewHome();
      case "C-03": return viewCreateJob();
      case "C-04": return viewApplicants();
      case "C-05": return viewProfile();
      case "C-06": return viewChat();
      case "C-07": return viewAgreement();
      case "C-08": return viewTracking();
      case "C-09": return viewTimer();
      case "C-10": return viewWallet();
      case "C-11": return viewTopup();
      case "C-12": return viewHistory();
      default: return viewHome();
    }
  }

  function viewAuth() {
    if (state.demoState === "empty") return H.emptyState("ยังไม่มีบัญชีที่ผูกไว้", "เริ่มต้นด้วยการยืนยันเบอร์โทร + OTP หรือบัญชี Google", "เข้าสู่ระบบ", "custActions.setDemoState('normal')");
    return `
      <div class="text-center mt-8 mb-12">
        <div class="brand-mark" style="width:48px;height:48px;font-size:18px;border-radius:14px;margin:0 auto 10px;">DN</div>
        <h2 style="margin:0;font-size:20px;">ยินดีต้อนรับสู่ DekN</h2>
        <p class="card-sub mt-6">บริการนั่งดื่ม/เอนเตอร์เทนสุภาพ ไม่มีบริการทางเพศ · อายุ 20 ปีขึ้นไป</p>
      </div>
      <div class="card">
        <button class="btn btn-outline w-full mb-8" onclick="custActions.verifyAuth(true)">G &nbsp;ดำเนินการต่อด้วย Google</button>
        <div class="text-center text-xs text-muted mb-8">หรือสมัครด้วยเบอร์โทรศัพท์</div>
        <div class="field">
          <label>เบอร์โทรศัพท์ (สำหรับรับ OTP เท่านั้น ไม่แสดงให้คู่สนทนา)</label>
          <input class="input tabular" value="${state.auth.phone}" oninput="/* demo */" placeholder="08x-xxx-xxxx"/>
        </div>
        ${state.auth.otpSent ? `
          <div class="field">
            <label>รหัส OTP 6 หลัก (กรอก 123456 เพื่อทดสอบ)</label>
            <input class="input tabular" maxlength="6" value="${state.auth.otp}" oninput="/* demo */" placeholder="123456" id="otpInput"/>
          </div>
          <button class="btn btn-primary w-full" onclick="document.getElementById('otpInput') && (window._custOtp=document.getElementById('otpInput').value); custActions.verifyAuthWithInput()">ยืนยัน OTP และเข้าสู่ระบบ</button>
        ` : `
          <button class="btn btn-primary w-full" onclick="custActions.sendOtp()">ส่งรหัส OTP</button>
        `}
      </div>
      <div class="card">
        <div class="fw-700 text-sm mb-8">เงื่อนไขและความยินยอม (PDPA)</div>
        <label class="checkbox-row mb-6">
          <input type="checkbox" ${state.auth.age20 ? "checked" : ""} onchange="custActions.toggleAuthCheck('age20', this.checked)"/>
          <span>ข้าพเจ้ายืนยันว่ามีอายุ <strong>20 ปีบริบูรณ์ขึ้นไป</strong></span>
        </label>
        <label class="checkbox-row">
          <input type="checkbox" ${state.auth.pdpa ? "checked" : ""} onchange="custActions.toggleAuthCheck('pdpa', this.checked)"/>
          <span>ยินยอมให้จัดเก็บข้อมูลตามนโยบาย <strong>PDPA</strong> (ขอ <a href="javascript:void(0)" onclick="custActions.openPdpaModal()">อ่านรายละเอียด</a> หรือขอลบบัญชีได้ตลอดเวลา)</span>
        </label>
      </div>`;
  }

  window.custActions.verifyAuthWithInput = function () {
    const el = document.getElementById("otpInput");
    state.auth.otp = el ? el.value.trim() : "";
    window.custActions.verifyAuth(false);
  };
  window.custActions.toggleAuthCheck = function (k, v) { state.auth[k] = v; };

  function viewHome() {
    if (state.demoState === "empty") {
      return `
        ${state.mode === "web" ? webBanner() : ""}
        ${walletSummaryCard()}
        ${H.emptyState("ยังไม่มีงานที่กำลังดำเนินการ", "เปิดงานเพื่อรับโปรไฟล์จากพาร์ทเนอร์ในพื้นที่ใกล้คุณ", "เปิดงานใหม่", "custActions.go('C-03')")}
      `;
    }
    const active = state.bookings.filter((b) => b.stage !== "cancelled" && b.stage !== "completed" && b.stage !== "sos");
    return `
      ${state.mode === "web" ? webBanner() : ""}
      <div class="policy-banner">สำหรับผู้ใช้ <strong>อายุ 20 ปีขึ้นไป</strong> · งานนั่งดื่ม/เอนเตอร์เทนเท่านั้น ไม่มีบริการทางเพศ</div>
      ${walletSummaryCard()}
      <button class="btn btn-primary w-full mb-12" style="padding:13px;" onclick="custActions.go('C-03')">+ เปิดงานใหม่ (375 เหรียญ/ชม./คน)</button>

      <div class="section-title">
        <span>งานที่กำลังดำเนินการ (${active.length})</span>
        <a href="javascript:void(0)" onclick="custActions.go('C-08')">ติดตามทั้งหมด</a>
      </div>
      ${active.map((b) => `
        <div class="card">
          <div class="flex justify-between items-center gap-8">
            <div class="flex items-center gap-10">
              ${H.avatarHtml(b.name, b.bg, "sm")}
              <div>
                <div class="fw-700">${b.name} ${b.pairLabel ? `<span class="badge badge-coin">${b.pairLabel}</span>` : ""}</div>
                <div class="text-xs text-muted">${b.hours} ชม. · ค่าเดินทาง ${H.fmtCoins(b.travel)} เหรียญ</div>
              </div>
            </div>
            <span class="badge ${stageBadge(b.stage).cls}">${stageBadge(b.stage).text}</span>
          </div>
          <div class="flex gap-8 mt-10" style="margin-top:10px;">
            <button class="btn btn-outline btn-sm" style="flex:1;" onclick="custActions.openChat('${b.partnerId}')">แชต</button>
            <button class="btn btn-soft btn-sm" style="flex:1;" onclick="custActions.go('${b.stage === "running" ? "C-09" : b.stage === "confirmed" ? "C-07" : "C-08"}')">ดูสถานะ</button>
          </div>
        </div>
      `).join("")}

      <div class="section-title"><span>บัญชีและความเป็นส่วนตัว</span></div>
      <div class="card flex justify-between items-center">
        <div>
          <div class="fw-600 text-sm">ความยินยอม PDPA และการลบบัญชี</div>
          <div class="text-xs text-muted">ไม่เปิดเผยเบอร์โทรหรือ LINE ให้คู่สนทนา</div>
        </div>
        <div class="flex gap-6">
          <button class="btn btn-outline btn-sm" onclick="custActions.openPdpaModal()">PDPA</button>
          <button class="btn btn-danger-outline btn-sm" onclick="custActions.openDeleteModal()">ลบบัญชี</button>
        </div>
      </div>`;
  }

  function webBanner() {
    return `<div class="web-dl-banner">
      <div>
        <div class="fw-700 text-sm" style="color:var(--primary);">ใช้งานบนเว็บแอป DekN</div>
        <div class="text-xs text-muted">ดาวน์โหลดแอปเพื่อรับแจ้งเตือนไวขึ้น</div>
      </div>
      <button class="btn btn-primary btn-sm" onclick="custActions.simDownloadApp()">ดาวน์โหลดแอป</button>
    </div>`;
  }

  function walletSummaryCard() {
    return `<div class="card highlight">
      <div class="flex justify-between items-center">
        <div>
          <div class="text-xs text-muted">เหรียญใช้งานได้ (ถอนคืนไม่ได้)</div>
          <div class="display-num" style="color:var(--primary);font-size:28px;">${H.fmtCoins(state.wallet.usable)}</div>
        </div>
        <button class="btn btn-accent btn-sm" onclick="custActions.go('C-11')">เติมเหรียญ</button>
      </div>
      <div class="grid-2 mt-8" style="margin-top:10px;border-top:1px solid var(--primary-soft);padding-top:8px;">
        <div class="text-xs">พักไว้ในระบบ: <strong class="tabular">${H.fmtCoins(state.wallet.held)}</strong></div>
        <div class="text-xs text-right" style="color:var(--accent-text);">โบนัส: <strong class="tabular">${H.fmtCoins(state.wallet.bonus)}</strong></div>
      </div>
    </div>`;
  }

  function stageBadge(stage) {
    const m = {
      negotiating: { text: "รอตกลง", cls: "badge-neutral" },
      confirmed: { text: "รอพาร์ทเนอร์ยืนยัน", cls: "badge-warn" },
      travelling: { text: "กำลังเดินทาง", cls: "badge-info" },
      arrived: { text: "ถึงจุดนัดพบแล้ว", cls: "badge-primary" },
      running: { text: "กำลังนับเวลา", cls: "badge-success" },
      completed: { text: "จบงานแล้ว", cls: "badge-success" },
      cancelled: { text: "ยกเลิกแล้ว", cls: "badge-neutral" },
      sos: { text: "หยุดงาน SOS", cls: "badge-danger" }
    };
    return m[stage] || { text: stage, cls: "badge-neutral" };
  }

  function viewCreateJob() {
    const f = state.jobForm;
    const est = f.hours * RATE * f.count;
    return `
      <div class="card">
        <div class="field">
          <label>หัวข้องาน</label>
          <input class="input" value="${f.title}" oninput="custActions.setJobField('title', this.value)"/>
        </div>
        <div class="field">
          <label>เขตพื้นที่</label>
          <select class="select" onchange="custActions.setJobField('zone', this.value)">
            <option ${f.zone === "สุขุมวิท–ทองหล่อ" ? "selected" : ""}>สุขุมวิท–ทองหล่อ</option>
            <option ${f.zone === "สีลม–สาทร" ? "selected" : ""}>สีลม–สาทร</option>
            <option ${f.zone === "อารีย์–พหลโยธิน" ? "selected" : ""}>อารีย์–พหลโยธิน</option>
            <option ${f.zone === "รัชดา–พระราม 9" ? "selected" : ""}>รัชดา–พระราม 9</option>
          </select>
        </div>
        <div class="field">
          <label>สถานที่นัดพบ</label>
          <input class="input" value="${f.venue}" oninput="custActions.setJobField('venue', this.value)"/>
        </div>
        <div class="grid-2">
          <div class="field">
            <label>จำนวนชั่วโมง</label>
            <input class="input tabular" type="number" min="1" max="12" value="${f.hours}" oninput="custActions.setJobField('hours', Number(this.value)||1)"/>
          </div>
          <div class="field">
            <label>จำนวนพาร์ทเนอร์</label>
            <input class="input tabular" type="number" min="1" max="6" value="${f.count}" oninput="custActions.setJobField('count', Number(this.value)||1)"/>
          </div>
        </div>
        <div class="field">
          <label>วันและเวลา</label>
          <input class="input" value="${f.dateTime}" oninput="custActions.setJobField('dateTime', this.value)"/>
        </div>
        <div class="field mb-0">
          <label>รายละเอียดเพิ่มเติม</label>
          <textarea class="textarea" oninput="custActions.setJobField('note', this.value)">${f.note}</textarea>
        </div>
      </div>

      <div class="card highlight">
        <div class="kv-row"><span>อัตราค่าจ้าง</span><strong class="tabular">375 เหรียญ / ชม. / คน</strong></div>
        <div class="kv-row"><span>คำนวณเบื้องต้น (${f.hours} ชม. × ${f.count} คน)</span><strong class="tabular">${H.fmtCoins(est)} เหรียญ</strong></div>
        <div class="text-xs text-muted mt-6">* ยังไม่รวมค่าเดินทาง ซึ่งตกลงกับพาร์ทเนอร์ในแชตและกรอกเป็นเหรียญแยกรายคน</div>
      </div>

      <button class="btn btn-primary w-full" onclick="custActions.submitJob()">เปิดงานและรับโปรไฟล์พาร์ทเนอร์</button>`;
  }
  window.custActions.setJobField = function (k, v) { state.jobForm[k] = v; if (k === "hours" || k === "count") render(); };

  function viewApplicants() {
    if (state.demoState === "empty") {
      return H.emptyState("ยังไม่มีพาร์ทเนอร์เสนอตัวในขณะนี้", "ระบบแจ้งเตือนพาร์ทเนอร์ในเขต " + state.jobForm.zone + " แล้ว", "กลับหน้าเปิดงาน", "custActions.go('C-03')");
    }
    return `
      <div class="policy-banner">ไม่แสดงเบอร์โทรหรือ LINE · กรณีเลือกหลายคน สถานะ ค่าจ้าง และการยกเลิกแยกอิสระรายคน</div>
      ${window.DEKN_DATA.partners.map((p) => `
        <div class="card">
          <div class="flex gap-10">
            ${H.avatarHtml(p.name, p.bg)}
            <div style="flex:1;min-width:0;">
              <div class="flex justify-between items-center gap-6">
                <div class="fw-700">${p.name} <span class="badge badge-success" style="font-size:11px;">ยืนยันตัวตน</span></div>
                <span class="badge badge-coin tabular">★ ${p.rating.toFixed(1)} (${p.reviewCount})</span>
              </div>
              <div class="text-xs text-muted mt-6">${p.zone}</div>
              ${p.pairOnly ? `<div class="mt-6"><span class="badge badge-warn">รับคู่เท่านั้น · คู่กับ ${p.pairWith}</span></div>` : ""}
              <p class="text-xs mt-6 mb-0" style="color:var(--text-secondary);">${p.intro}</p>
            </div>
          </div>
          <div class="flex gap-8 mt-12">
            <button class="btn btn-outline btn-sm" style="flex:1;" onclick="custActions.openProfile('${p.id}')">ดูโปรไฟล์+รีวิว</button>
            <button class="btn btn-primary btn-sm" style="flex:1;" onclick="custActions.openChat('${p.id}')">เลือกและเริ่มแชต</button>
          </div>
        </div>
      `).join("")}`;
  }

  function viewProfile() {
    const p = window.DEKN_DATA.partners.find((x) => x.id === state.selectedProfileId) || window.DEKN_DATA.partners[0];
    return `
      <div class="card text-center">
        <div style="display:flex;justify-content:center;margin-bottom:10px;">${H.avatarHtml(p.name, p.bg, "lg")}</div>
        <h2 style="margin:0;">${p.name}</h2>
        <div class="flex justify-between items-center" style="justify-content:center;gap:6px;margin-top:6px;flex-wrap:wrap;">
          <span class="badge badge-success">ยืนยันบัตร+ใบหน้าแล้ว</span>
          <span class="badge badge-coin tabular">★ ${p.rating.toFixed(1)} (${p.reviewCount} รีวิว)</span>
          ${p.pairOnly ? `<span class="badge badge-warn">รับคู่เท่านั้น (${p.pairWith})</span>` : ""}
        </div>
        <p class="card-sub mt-10" style="margin-top:10px;">${p.intro}</p>
        <div class="text-xs text-muted mt-8">เขตประจำการ: ${p.zone} · ไม่มีข้อมูลเบอร์โทรหรือ LINE</div>
      </div>

      <div class="card">
        <div class="fw-700 text-sm mb-8">จุดเด่นและลักษณะบริการ</div>
        <div class="flex gap-6" style="flex-wrap:wrap;">
          ${p.tags.map((t) => `<span class="badge badge-primary">${t}</span>`).join("")}
        </div>
      </div>

      <div class="section-title"><span>รีวิวจากลูกค้า</span></div>
      ${state.demoState === "empty" ? H.emptyState("ยังไม่มีรีวิว", "พาร์ทเนอร์ท่านนี้ยังไม่มีคอมเมนต์รีวิว") : p.reviews.map((r) => `
        <div class="card">
          <div class="flex justify-between items-center mb-6">
            <span class="fw-600 text-sm">${r.by}</span>
            <span class="text-xs" style="color:var(--accent-text);">${H.starsText(r.stars)} · ${r.date}</span>
          </div>
          <p class="text-sm mb-0" style="color:var(--text-secondary);">${r.text}</p>
        </div>
      `).join("")}

      <button class="btn btn-primary w-full" onclick="custActions.openChat('${p.id}')">เริ่มแชตและตกลงค่าเดินทาง</button>`;
  }

  function viewChat() {
    if (state.demoState === "empty") return H.emptyState("ยังไม่มีห้องแชต", "เลือกพาร์ทเนอร์ที่เสนอตัวเพื่อเริ่มพูดคุย", "ดูรายชื่อเสนอตัว", "custActions.go('C-04')");
    const msgs = state.chats[state.activeChatId] || [];
    return `
      <div class="chat-wrap">
        <div class="chat-tabs">
          ${window.DEKN_DATA.partners.slice(0, 3).map((p) => `
            <button class="ctrl-btn ${state.activeChatId === p.id ? "active" : ""}" onclick="custActions.openChat('${p.id}')">${p.name}</button>
          `).join("")}
        </div>
        <div class="policy-banner" style="margin:8px 12px 0;font-size:11.5px;">ห้ามส่งเบอร์โทรหรือ LINE ระบบจะปิดบังอัตโนมัติ (ทดลองพิมพ์ 0812345678 หรือ LINE)</div>
        <div class="chat-messages">
          ${msgs.map((m) => `
            <div class="msg-bubble ${m.from}">
              <div>${m.text}</div>
              ${m.from !== "sys" ? `<span class="msg-time">${m.time}</span>` : ""}
            </div>
          `).join("")}
        </div>
        <div style="padding:8px 12px;background:#FFFFFF;border-top:1px solid var(--border);display:flex;justify-content:space-between;align-items:center;">
          <span class="text-xs text-muted">ตกลงค่าเดินทางและชั่วโมงเรียบร้อย?</span>
          <button class="btn btn-soft btn-sm" onclick="custActions.go('C-07')">ไปยืนยันข้อตกลง</button>
        </div>
        <div class="chat-input-bar">
          <input id="custChatInput" class="input" placeholder="พิมพ์ข้อความสุภาพ..." onkeydown="if(event.key==='Enter')custActions.sendChat()"/>
          <button class="btn btn-primary btn-sm" onclick="custActions.sendChat()">ส่ง</button>
        </div>
      </div>`;
  }

  function viewAgreement() {
    if (state.demoState === "empty") return H.emptyState("ยังไม่มีข้อตกลงรอยืนยัน", "เปิดงานและพูดคุยในแชตเพื่อสร้างข้อตกลง", "ไปหน้าแชต", "custActions.go('C-06')");
    return `
      <div class="policy-banner">ต้องยืนยันครบทั้ง <strong>2 ฝั่ง</strong> เหรียญจึงจะถูกพักไว้ในระบบ และต้องมีเหรียญพอ <strong>รวมค่าปรับ 50 เหรียญ</strong></div>
      ${state.bookings.filter((b) => b.stage !== "cancelled" && b.stage !== "completed").map((b) => {
        const base = b.hours * RATE;
        const hold = base + b.travel;
        const neededWithPenalty = hold + PENALTY;
        const enough = (state.wallet.usable + state.wallet.bonus) >= neededWithPenalty;
        return `<div class="card">
          <div class="flex justify-between items-center mb-8">
            <div class="flex items-center gap-8">
              ${H.avatarHtml(b.name, b.bg, "sm")}
              <div>
                <div class="fw-700">${b.name} ${b.pairLabel ? `<span class="badge badge-warn">${b.pairLabel}</span>` : ""}</div>
                <div class="text-xs text-muted">ข้อตกลงแยกรายคน</div>
              </div>
            </div>
            <span class="badge ${b.customerConfirmed && b.partnerConfirmed ? "badge-success" : "badge-warn"}">
              ${b.customerConfirmed && b.partnerConfirmed ? "ยืนยันครบ 2 ฝั่ง" : "รอยืนยัน"}
            </span>
          </div>
          <div class="grid-2">
            <div class="field"><label>ชั่วโมง</label><input type="number" min="1" class="input tabular" value="${b.hours}" onchange="custActions.updateHours('${b.id}', this.value)"/></div>
            <div class="field"><label>ค่าเดินทาง (เหรียญ)</label><input type="number" min="0" step="10" class="input tabular" value="${b.travel}" onchange="custActions.updateTravel('${b.id}', this.value)"/></div>
          </div>
          <div class="kv-row"><span>ค่าจ้าง (${b.hours} × 375)</span><span class="tabular">${H.fmtCoins(base)} เหรียญ</span></div>
          <div class="kv-row"><span>ค่าเดินทางที่ตกลง</span><span class="tabular">${H.fmtCoins(b.travel)} เหรียญ</span></div>
          <div class="kv-row total"><span>ยอดเหรียญที่จะพักไว้</span><span class="tabular" style="color:var(--primary);">${H.fmtCoins(hold)} เหรียญ</span></div>
          <div class="kv-row text-xs"><span>ตรวจยอดขั้นต่ำ (รวมค่าปรับ 50)</span><strong class="tabular" style="color:${enough ? "var(--success)" : "var(--danger)"};">${H.fmtCoins(neededWithPenalty)} เหรียญ ${enough ? "✓ เพียงพอ" : "✕ ไม่พอ"}</strong></div>
          <div class="flex gap-8 mt-12">
            ${!b.customerConfirmed ? `<button class="btn btn-primary btn-sm" style="flex:1;" onclick="custActions.confirmAgreement('${b.id}')">ลูกค้ายืนยันข้อตกลง</button>` : `<button class="btn btn-outline btn-sm" style="flex:1;" disabled>ลูกค้ายืนยันแล้ว ✓</button>`}
            ${!b.partnerConfirmed ? `<button class="btn btn-soft btn-sm" onclick="custActions.simPartnerConfirm('${b.id}')">จำลองพาร์ทเนอร์ยืนยัน</button>` : `<button class="btn btn-outline btn-sm" disabled>พาร์ทเนอร์ยืนยันแล้ว ✓</button>`}
          </div>
          <button class="btn btn-danger-outline btn-sm w-full mt-8" style="margin-top:8px;" onclick="custActions.openCancelModal('${b.id}')">ยกเลิกข้อตกลงนี้</button>
        </div>`;
      }).join("")}
      <div class="card">
        <div class="fw-700 text-sm mb-6">กติกายกเลิกสรุปสั้น</div>
        <div class="text-xs text-muted" style="line-height:1.65;">
          • ก่อนยืนยันข้อตกลง: ฟรี<br/>
          • หลังยืนยัน ยังไม่เดินทาง: หักค่าปรับ 50 เหรียญ<br/>
          • ระหว่างเดินทาง: หัก 50 + ค่าเดินทาง (พาร์ทเนอร์ 80% แพลตฟอร์ม 20%)<br/>
          • ถึงจุดนัดพบแล้ว ยังไม่เริ่มเวลา: หัก 50 + ค่าเดินทาง (พาร์ทเนอร์ได้ 100%)<br/>
          • ไม่ขยับใน 10 นาที หรือ "คนไม่ตรงโปรไฟล์" (ก่อนให้รหัส): ยกเลิกฟรี
        </div>
      </div>`;
  }

  function viewTracking() {
    const active = state.bookings.filter((b) => ["confirmed", "travelling", "arrived"].includes(b.stage));
    if (state.demoState === "empty" || active.length === 0) {
      return H.emptyState("ไม่มีรายการกำลังเดินทาง", "เมื่อยืนยันครบ 2 ฝั่งแล้ว พาร์ทเนอร์จะกดออกเดินทางและแสดงแผนที่ที่นี่", "ไปหน้านับเวลา", "custActions.go('C-09')");
    }
    return active.map((b) => `
      <div class="card">
        <div class="flex justify-between items-center mb-8">
          <div class="flex items-center gap-8">
            ${H.avatarHtml(b.name, b.bg, "sm")}
            <div>
              <div class="fw-700">${b.name}</div>
              <div class="text-xs text-muted">${b.pairLabel || "รับงานเดี่ยว"}</div>
            </div>
          </div>
          <span class="badge ${stageBadge(b.stage).cls}">${stageBadge(b.stage).text}</span>
        </div>
        <div class="map-box">
          ${H.mapSvg(b.stage === "arrived" ? 1 : b.stage === "travelling" ? 0.55 : 0.08, b.name, "ทองหล่อ ซ.10")}
          <div class="map-overlay-chip">${b.stalled10m ? "⚠ ไม่ขยับเกิน 10 นาที" : b.stage === "arrived" ? "ถึงจุดนัดพบแล้ว" : b.stage === "travelling" ? "กำลังเดินทาง" : "ยังไม่เริ่มเดินทาง"}</div>
        </div>
        ${b.stalled10m ? `<div class="card warning-card mb-8" style="padding:10px;"><div class="text-xs fw-700" style="color:var(--accent-text);">พาร์ทเนอร์ไม่ขยับเกิน 10 นาที — คุณสามารถยกเลิกได้ฟรี 0 เหรียญ</div></div>` : ""}
        ${b.stage === "arrived" ? `
          <div class="card highlight text-center mb-8">
            <div class="text-xs text-muted">แจ้งรหัสนี้ให้พาร์ทเนอร์เมื่อพบตัวจริง</div>
            <div class="display-num tabular" style="color:var(--primary);letter-spacing:0.18em;margin-top:4px;">${b.startCode}</div>
            <button class="btn btn-primary btn-sm mt-8" style="margin-top:8px;" onclick="custActions.simStage('${b.id}','running');custActions.go('C-09');">จำลองพาร์ทเนอร์กรอกรหัสเริ่มงาน</button>
          </div>
        ` : ""}
        <div class="flex gap-6 mb-8" style="flex-wrap:wrap;">
          <button class="btn btn-outline btn-sm" onclick="custActions.simStage('${b.id}','confirmed')">รอเดินทาง</button>
          <button class="btn btn-outline btn-sm" onclick="custActions.simStage('${b.id}','travelling')">กำลังเดินทาง</button>
          <button class="btn btn-outline btn-sm" onclick="custActions.simStage('${b.id}','arrived')">ถึงแล้ว</button>
          <button class="btn btn-outline btn-sm" onclick="custActions.toggleStalled('${b.id}')">ไม่ขยับ 10 น.</button>
        </div>
        <div class="flex gap-8">
          <button class="btn btn-outline btn-sm" style="flex:1;" onclick="custActions.openMismatchModal('${b.id}')">คนไม่ตรงโปรไฟล์ (ฟรี)</button>
          <button class="btn btn-danger-outline btn-sm" style="flex:1;" onclick="custActions.openCancelModal('${b.id}')">ยกเลิกงาน</button>
        </div>
      </div>`).join("");
  }

  function viewTimer() {
    const running = state.bookings.filter((b) => b.stage === "running");
    if (state.demoState === "empty" || running.length === 0) {
      return H.emptyState("ยังไม่มีงานที่กำลังนับเวลา", "เมื่อพาร์ทเนอร์กรอกรหัสเริ่มงาน ตัวนับเวลาถอยหลังจะแสดงที่นี่", "จำลองเริ่มนับเวลา", "custActions.resetBookingDemo()");
    }
    return running.map((b) => {
      const rem = Math.max(0, b.totalSec - b.elapsedSec);
      const pct = Math.min(100, Math.round((b.elapsedSec / b.totalSec) * 100));
      return `<div class="card">
        <div class="flex justify-between items-center mb-8">
          <div class="flex items-center gap-8">${H.avatarHtml(b.name, b.bg, "sm")}<div class="fw-700">${b.name}</div></div>
          <span class="badge badge-success">กำลังนับเวลา (${b.hours} ชม.)</span>
        </div>
        <div class="text-center mt-8 mb-12">
          <div class="text-xs text-muted">เวลาคงเหลือ</div>
          <div class="display-num tabular" style="font-size:36px;color:var(--primary);">${H.formatTimer(rem)}</div>
        </div>
        <div class="progress mb-12"><div class="progress-bar teal" style="width:${pct}%"></div></div>
        <div class="policy-banner" style="font-size:11.5px;">เริ่มนับเวลาแล้ว <strong>ยกเลิกไม่ได้</strong> หากเกิดเหตุไม่ปกติกด SOS/แจ้งเหตุหยุดงาน ระบบคิดตามเวลาจริง</div>
        <div class="flex gap-8 mb-8">
          <button class="btn btn-soft btn-sm" style="flex:1;" onclick="custActions.extendTime('${b.id}')">+ ต่อเวลา 1 ชม. (375)</button>
          <button class="btn btn-primary btn-sm" style="flex:1;" onclick="custActions.finishJob('${b.id}')">จบงาน + รีวิว</button>
        </div>
        <div class="flex gap-8">
          <button class="btn btn-outline btn-sm" style="flex:1;" onclick="custActions.fastForward('${b.id}')">จำลองเหลือ 5 วินาที</button>
          <button class="btn btn-danger btn-sm" style="flex:1;" onclick="custActions.openSosModal('${b.id}')">SOS / หยุดงาน</button>
        </div>
      </div>`;
    }).join("");
  }
  window.custActions.fastForward = function (id) {
    const b = state.bookings.find((x) => x.id === id);
    if (b) { b.elapsedSec = Math.max(0, b.totalSec - 5); render(); }
  };

  function viewWallet() {
    if (state.demoState === "empty") return H.emptyState("ยังไม่มีเหรียญในกระเป๋า", "เติมเหรียญผ่าน QR PromptPay เพื่อเริ่มเปิดงานและพักเหรียญ", "เติมเหรียญ", "custActions.go('C-11')");
    return `
      <div class="card highlight">
        <div class="text-xs text-muted">1. เหรียญใช้งานได้</div>
        <div class="display-num" style="color:var(--primary);">${H.fmtCoins(state.wallet.usable)} <span class="text-sm fw-600">เหรียญ</span></div>
        <div class="text-xs text-muted mt-6">หมายเหตุ: เหรียญที่ลูกค้าเติมไม่สามารถถอนคืนเป็นเงินสดได้</div>
        <button class="btn btn-primary w-full mt-12" onclick="custActions.go('C-11')">เติมเหรียญ (QR PromptPay)</button>
      </div>
      <div class="grid-2">
        <div class="card">
          <div class="text-xs text-muted">2. เหรียญที่พักไว้</div>
          <div class="fw-700 tabular" style="font-size:22px;margin-top:4px;">${H.fmtCoins(state.wallet.held)}</div>
          <div class="text-xs text-muted mt-6">ปลดล็อกเมื่อจบงานหรือยกเลิก</div>
        </div>
        <div class="card warning-card">
          <div class="text-xs" style="color:var(--accent-text);">3. เหรียญโบนัส</div>
          <div class="fw-700 tabular" style="font-size:22px;color:var(--accent-text);margin-top:4px;">${H.fmtCoins(state.wallet.bonus)}</div>
          <div class="text-xs mt-6" style="color:var(--accent-text);">หมดอายุ: ${state.wallet.bonusExpiry}</div>
        </div>
      </div>
      <div class="card flex justify-between items-center">
        <div><div class="fw-600 text-sm">จัดการ PDPA / ลบบัญชี</div><div class="text-xs text-muted">สิทธิ์ความเป็นส่วนตัวของผู้ใช้</div></div>
        <div class="flex gap-6">
          <button class="btn btn-outline btn-sm" onclick="custActions.openPdpaModal()">PDPA</button>
          <button class="btn btn-danger-outline btn-sm" onclick="custActions.openDeleteModal()">ลบบัญชี</button>
        </div>
      </div>`;
  }

  function viewTopup() {
    const t = state.topup;
    const pkgs = [
      { amt: 750, bonus: 100, label: "2 ชม." },
      { amt: 1500, bonus: 150, label: "4 ชม." },
      { amt: 3000, bonus: 300, label: "8 ชม." }
    ];
    return `
      <div class="stepper">
        ${["เลือกจำนวน", "QR PromptPay", "แนบสลิป", "ตรวจอัตโนมัติ"].map((lbl, i) => `
          <div class="step-item ${t.step === i + 1 ? "active" : t.step > i + 1 ? "done" : ""}">
            <div class="step-dot">${t.step > i + 1 ? "✓" : i + 1}</div>${lbl}
          </div>
        `).join("")}
      </div>
      ${t.step === 1 ? `
        <div class="card">
          <div class="fw-700 text-sm mb-8">เลือกจำนวนเหรียญที่ต้องการเติม</div>
          ${pkgs.map((p) => `
            <div class="card ${t.amount === p.amt ? "highlight" : ""}" style="cursor:pointer;margin-bottom:8px;" onclick="custActions.setTopupAmount(${p.amt},${p.bonus})">
              <div class="flex justify-between items-center">
                <div><strong class="tabular">${H.fmtCoins(p.amt)} เหรียญ</strong> <span class="text-xs text-muted">(${p.label})</span></div>
                <span class="badge badge-coin">+โบนัส ${p.bonus}</span>
              </div>
            </div>
          `).join("")}
          <div class="text-xs text-muted mb-12">* เหรียญที่เติมถอนคืนไม่ได้ · เหรียญโบนัสแยกแสดงพร้อมวันหมดอายุ</div>
          <button class="btn btn-primary w-full" onclick="custActions.setTopupStep(2)">ถัดไป: แสดง QR PromptPay</button>
        </div>` : ""}
      ${t.step === 2 ? `
        <div class="card text-center">
          <div class="fw-700 mb-6">สแกน QR PromptPay</div>
          <div class="text-xs text-muted mb-8">ยอดชำระ <strong class="tabular">${H.fmtCoins(t.amount)} บาท</strong> (จำลอง)</div>
          <div style="display:flex;justify-content:center;padding:8px;">${H.qrSvg()}</div>
          <div class="flex gap-8 mt-12">
            <button class="btn btn-outline btn-sm" style="flex:1;" onclick="custActions.setTopupStep(1)">ย้อนกลับ</button>
            <button class="btn btn-primary btn-sm" style="flex:1;" onclick="custActions.setTopupStep(3)">โอนแล้ว → แนบสลิป</button>
          </div>
        </div>` : ""}
      ${t.step === 3 ? `
        <div class="card">
          <div class="fw-700 mb-8">แนบสลิปการโอนเงิน</div>
          <div class="id-preview-box mb-12">
            <div>${t.slipName ? `ไฟล์ที่เลือก: <strong>${t.slipName}</strong>` : "รองรับ JPG / PNG สำหรับตรวจสอบอัตโนมัติ"}</div>
            <input type="file" accept="image/*" class="mt-8" style="margin-top:8px;max-width:100%;" onchange="custActions.onPickSlip(this)"/>
          </div>
          <div class="flex gap-8">
            <button class="btn btn-primary btn-sm" style="flex:1;" onclick="custActions.verifySlip('ok')">ตรวจสลิป (จำลองผ่าน)</button>
            <button class="btn btn-danger-outline btn-sm" onclick="custActions.verifySlip('fail')">จำลองไม่ผ่าน</button>
          </div>
        </div>` : ""}
      ${t.step === 4 ? `
        <div class="card text-center">
          ${t.verifyStatus === "checking" ? `
            <div class="state-ico" style="background:var(--info-bg);color:var(--info);">↻</div>
            <div class="fw-700">กำลังตรวจสลิปอัตโนมัติ...</div>
            <p class="card-sub mt-6">ใช้เวลาเพียงไม่กี่วินาที</p>
          ` : t.verifyStatus === "success" ? `
            <div class="state-ico" style="background:var(--success-bg);color:var(--success);">✓</div>
            <div class="fw-700" style="color:var(--success);">ตรวจสอบสำเร็จ!</div>
            <p class="card-sub mt-6">เพิ่ม ${H.fmtCoins(t.amount)} เหรียญ + โบนัส ${H.fmtCoins(t.bonusPreview)} เหรียญ</p>
            <button class="btn btn-primary w-full mt-12" onclick="custActions.setTopupStep(1);custActions.go('C-10')">กลับไปดูกระเป๋าเหรียญ</button>
          ` : `
            <div class="state-ico" style="background:var(--danger-bg);color:var(--danger);">!</div>
            <div class="fw-700" style="color:var(--danger);">อ่านสลิปไม่สำเร็จ</div>
            <p class="card-sub mt-6">กรุณาแนบภาพสลิปที่เห็นยอดและเวลาชัดเจนอีกครั้ง</p>
            <button class="btn btn-outline w-full mt-12" onclick="custActions.setTopupStep(3)">แนบสลิปใหม่อีกครั้ง</button>
          `}
        </div>` : ""}`;
  }

  function viewHistory() {
    if (state.demoState === "empty" || state.history.length === 0) {
      return H.emptyState("ยังไม่มีประวัติงาน", "รายการงานที่จบหรือยกเลิกแล้วจะแสดงแยกรายคนที่นี่", "เปิดงานแรก", "custActions.go('C-03')");
    }
    return state.history.map((h) => `
      <div class="card">
        <div class="flex justify-between items-center mb-6">
          <div class="fw-700">${h.partner} <span class="text-xs text-muted fw-600">· ${h.id}</span></div>
          <span class="badge badge-${h.statusType}">${h.status}</span>
        </div>
        <div class="kv-row text-xs"><span>วันที่ / ระยะเวลา</span><span>${h.date} · ${h.hours} ชม.</span></div>
        <div class="kv-row text-xs"><span>ยอดเหรียญ</span><strong class="tabular">${H.fmtCoins(h.total)} เหรียญ</strong></div>
        <div class="text-xs text-muted mt-6">รีวิวที่คุณให้: ${h.myReview}</div>
        <div class="text-xs text-muted">รีวิวที่ได้รับ: ${h.theirReview}</div>
      </div>`).join("");
  }

  function renderModal() {
    if (!state.modal) return "";
    if (state.modal === "cancel") {
      const b = state.bookings.find((x) => x.id === state.modalData.bookingId);
      const info = calcCancelInfo(b);
      return `<div class="modal-backdrop">
        <div class="modal-sheet">
          <div class="modal-head"><h3>ยืนยันการยกเลิก (${b.name})</h3><button class="icon-btn" onclick="custActions.closeModal()">×</button></div>
          <div class="card ${info.deduct > 0 ? "warning-card" : "highlight"}">
            <div class="fw-700 text-sm">${info.title}</div>
            <div class="display-num mt-6" style="font-size:26px;color:${info.deduct > 0 ? "var(--danger)" : "var(--success)"};">
              ${info.canCancel ? `ยอดที่จะโดนหัก: ${H.fmtCoins(info.deduct)} เหรียญ` : "ยกเลิกไม่ได้"}
            </div>
            <p class="text-xs mt-6 mb-0">${info.detail}</p>
          </div>
          <div class="flex gap-8">
            <button class="btn btn-outline" style="flex:1;" onclick="custActions.closeModal()">ปิด</button>
            ${info.canCancel ? `<button class="btn btn-danger" style="flex:1;" onclick="custActions.executeCancel('${b.id}')">ยืนยันการยกเลิก</button>` : `<button class="btn btn-danger" style="flex:1;" onclick="custActions.openSosModal('${b.id}')">ไปหน้า SOS</button>`}
          </div>
        </div>
      </div>`;
    }
    if (state.modal === "mismatch") {
      return `<div class="modal-backdrop">
        <div class="modal-sheet">
          <div class="modal-head"><h3>แจ้งคนไม่ตรงโปรไฟล์</h3><button class="icon-btn" onclick="custActions.closeModal()">×</button></div>
          <p class="text-xs text-muted mb-8">แจ้งก่อนให้รหัสเริ่มงาน — ยกเลิกฟรี 0 เหรียญ และส่งให้แอดมินตรวจสอบ</p>
          <div class="field"><label>แนบรูปหลักฐาน</label><input type="file" accept="image/*" class="input"/></div>
          <div class="field"><label>เหตุผลที่พบ</label><textarea id="mismatchReason" class="textarea" placeholder="ระบุลักษณะที่ไม่ตรงกับรูปโปรไฟล์..."></textarea></div>
          <div class="flex gap-8">
            <button class="btn btn-outline" style="flex:1;" onclick="custActions.closeModal()">ยกเลิก</button>
            <button class="btn btn-danger" style="flex:1;" onclick="custActions.submitMismatch()">ยืนยันส่งแอดมิน (ฟรี)</button>
          </div>
        </div>
      </div>`;
    }
    if (state.modal === "sos") {
      const b = state.bookings.find((x) => x.id === state.modalData.bookingId);
      const mins = b ? Math.max(1, Math.round(b.elapsedSec / 60)) : 0;
      const prorated = b ? Math.round((Math.max(0.25, b.elapsedSec / 3600)) * RATE) + b.travel : 0;
      return `<div class="modal-backdrop">
        <div class="modal-sheet">
          <div class="modal-head"><h3 style="color:var(--danger);">SOS / แจ้งเหตุหยุดงานฉุกเฉิน</h3><button class="icon-btn" onclick="custActions.closeModal()">×</button></div>
          <div class="card danger-card">
            <div class="text-sm fw-700" style="color:var(--danger);">ระบบจะหยุดงานทันทีและคิดตามเวลาจริง</div>
            <div class="text-xs mt-6">เวลาที่ผ่านมา: ${mins} นาที · ประมาณการคิดเงิน: <strong class="tabular">${H.fmtCoins(prorated)} เหรียญ</strong> (รวมค่าเดินทาง)</div>
          </div>
          <div class="field"><label>รายละเอียดเหตุการณ์</label><textarea class="textarea" placeholder="ระบุเหตุผลที่ต้องหยุดงาน..."></textarea></div>
          <div class="flex gap-8">
            <button class="btn btn-outline" style="flex:1;" onclick="custActions.closeModal()">กลับ</button>
            <button class="btn btn-danger" style="flex:1;" onclick="custActions.confirmSos()">ยืนยันหยุดงาน SOS</button>
          </div>
        </div>
      </div>`;
    }
    if (state.modal === "review") {
      const st = state.modalData.stars || 5;
      return `<div class="modal-backdrop">
        <div class="modal-sheet">
          <div class="modal-head"><h3>รีวิวการทำงาน (1–5 ดาว)</h3><button class="icon-btn" onclick="custActions.closeModal()">×</button></div>
          <div class="stars">${[1,2,3,4,5].map((n) => `<button class="star-btn ${n <= st ? "on" : ""}" onclick="custActions.setReviewStar(${n})">★</button>`).join("")}</div>
          <div class="field"><label>คอมเมนต์</label><textarea id="revComment" class="textarea" placeholder="เขียนรีวิวอย่างสุภาพ..."></textarea></div>
          <button class="btn btn-primary w-full" onclick="custActions.submitReview()">ส่งรีวิว</button>
        </div>
      </div>`;
    }
    if (state.modal === "pdpa") {
      return `<div class="modal-backdrop">
        <div class="modal-sheet">
          <div class="modal-head"><h3>นโยบายความยินยอม PDPA</h3><button class="icon-btn" onclick="custActions.closeModal()">×</button></div>
          <p class="text-sm text-muted">DekN จัดเก็บข้อมูลเพื่อยืนยันตัวตน (อายุ 20 ปีขึ้นไป), คำนวณเหรียญ, และตรวจสอบความปลอดภัยเท่านั้น ไม่เปิดเผยเบอร์โทรศัพท์หรือ LINE ให้คู่สนทนา</p>
          <button class="btn btn-primary w-full" onclick="custActions.closeModal()">รับทราบ</button>
        </div>
      </div>`;
    }
    if (state.modal === "delete") {
      return `<div class="modal-backdrop">
        <div class="modal-sheet">
          <div class="modal-head"><h3 style="color:var(--danger);">ยืนยันการลบบัญชี</h3><button class="icon-btn" onclick="custActions.closeModal()">×</button></div>
          <p class="text-sm text-muted">ข้อมูลส่วนตัวของคุณจะถูกลบตามสิทธิ์ PDPA หากยังมีเหรียญคงเหลือ เหรียญที่ลูกค้าเติมไม่สามารถถอนคืนเป็นเงินสดได้</p>
          <div class="flex gap-8">
            <button class="btn btn-outline" style="flex:1;" onclick="custActions.closeModal()">ยกเลิก</button>
            <button class="btn btn-danger" style="flex:1;" onclick="custActions.confirmDelete()">ยืนยันลบบัญชี</button>
          </div>
        </div>
      </div>`;
    }
    return "";
  }

  function render() {
    const showNav = state.screen !== "C-01";
    const appEl = document.getElementById("phoneApp");
    const ctrlEl = document.getElementById("protoControls");
    const isChat = state.screen === "C-06" && state.demoState === "normal";

    appEl.innerHTML = `
      <div class="phone-notch"><span>10:30</span><span>DekN · ${state.mode === "web" ? "เว็บแอป" : "แอปมือถือ"}</span></div>
      <div class="app-header">
        <div class="app-header-left">
          ${state.screen !== "C-02" && state.screen !== "C-01" ? `<button class="icon-btn" onclick="custActions.go('C-02')">←</button>` : `<div class="brand-mark">DN</div>`}
          <h1>${screenHeaderTitle()}</h1>
        </div>
        <span class="badge badge-neutral" style="font-size:11px;">20+</span>
      </div>
      <div class="app-body ${isChat ? "no-pad" : ""}">${renderMain()}</div>
      ${showNav ? `<nav class="bottom-nav">
        <button class="nav-item ${["C-02","C-03","C-04","C-05","C-07","C-08","C-09"].includes(state.screen) ? "active" : ""}" onclick="custActions.go('C-02')"><span class="nav-ico">⌂</span><span>หน้าแรก</span></button>
        <button class="nav-item ${state.screen === "C-06" ? "active" : ""}" onclick="custActions.go('C-06')"><span class="nav-ico">◌</span><span>แชต</span><span class="nav-dot"></span></button>
        <button class="nav-item ${["C-10","C-11"].includes(state.screen) ? "active" : ""}" onclick="custActions.go('C-10')"><span class="nav-ico">◈</span><span>กระเป๋า</span></button>
        <button class="nav-item ${state.screen === "C-12" ? "active" : ""}" onclick="custActions.go('C-12')"><span class="nav-ico">☰</span><span>ประวัติ</span></button>
      </nav>` : ""}
      ${renderModal()}
    `;

    ctrlEl.innerHTML = `
      <h3><span class="brand-mark" style="width:24px;height:24px;font-size:11px;">DN</span> ฝั่งลูกค้า (Customer)</h3>
      <p class="proto-sub">แถบควบคุมต้นแบบสำหรับทดสอบทั้ง 12 หน้าจอและสถานะระบบ</p>
      <div class="ctrl-group">
        <span class="ctrl-label">โหมดแสดงผล</span>
        <div class="ctrl-row">
          <button class="ctrl-btn ${state.mode === "web" ? "active" : ""}" onclick="custActions.setMode('web')">เว็บแอป (มีปุ่มโหลดแอป)</button>
          <button class="ctrl-btn ${state.mode === "app" ? "active" : ""}" onclick="custActions.setMode('app')">แอปมือถือ</button>
        </div>
      </div>
      <div class="ctrl-group">
        <span class="ctrl-label">สถานะหน้าจอ (UI States)</span>
        <div class="ctrl-row">
          <button class="ctrl-btn ${state.demoState === "normal" ? "active" : ""}" onclick="custActions.setDemoState('normal')">ปกติ</button>
          <button class="ctrl-btn ${state.demoState === "empty" ? "active" : ""}" onclick="custActions.setDemoState('empty')">ว่าง</button>
          <button class="ctrl-btn ${state.demoState === "loading" ? "active" : ""}" onclick="custActions.setDemoState('loading')">กำลังโหลด</button>
          <button class="ctrl-btn danger ${state.demoState === "error" ? "active" : ""}" onclick="custActions.setDemoState('error')">ผิดพลาด</button>
        </div>
      </div>
      <div class="ctrl-group">
        <span class="ctrl-label">กระโดดไปหน้าจอ</span>
        <div class="screen-jump">
          ${SCREENS.map((s) => `<button class="ctrl-btn ${state.screen === s.id ? "active" : ""}" onclick="custActions.go('${s.id}')">${s.label}</button>`).join("")}
        </div>
      </div>
      <div class="ctrl-links">
        <a href="index.html">เมนูรวม</a>
        <a href="dekn-partner-prototype.html">ฝั่งพาร์ทเนอร์</a>
        <a href="dekn-admin-prototype.html">แอดมิน</a>
      </div>
    `;
  }

  startTicking();
  render();
})();
