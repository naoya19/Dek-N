/* ==========================================================================
   DekN Shared Mock Data & Helpers
   - Rate: 375 coins / hour / person
   - Split: 80% partner / 20% platform (after 40 hrs/month: 82% / 18%)
   - Strict contact privacy filter (blocks phone numbers, LINE, @handles)
   - Polite neutral term: "พาร์ทเนอร์" everywhere
   ========================================================================== */

window.DEKN_RATE_PER_HOUR = 375;
window.DEKN_CANCEL_PENALTY = 50;
window.DEKN_BONUS_HOURS_THRESHOLD = 40;

window.DEKN_HELPERS = {
  fmtCoins(n) {
    return Number(n || 0).toLocaleString("th-TH");
  },
  calcSplit(grossCoins, monthlyHours) {
    const pct = monthlyHours >= window.DEKN_BONUS_HOURS_THRESHOLD ? 0.18 : 0.20;
    const platformFee = Math.round(grossCoins * pct);
    const partnerNet = grossCoins - platformFee;
    return {
      platformPct: Math.round(pct * 100),
      partnerPct: Math.round((1 - pct) * 100),
      platformFee,
      partnerNet
    };
  },
  sanitizeContact(text) {
    let blocked = false;
    let cleaned = String(text || "");
    const phoneRegex = /(\+?66[\s\-]?|0)[0-9]{1,2}[\s\-]?[0-9]{3,4}[\s\-]?[0-9]{4}/g;
    const lineRegex = /(line|ไลน์|ไอดีไลน์|แอดไลน์|line\s*id)/gi;
    const handleRegex = /@[a-zA-Z0-9._-]{2,}/g;
    if (phoneRegex.test(cleaned)) {
      blocked = true;
      cleaned = cleaned.replace(phoneRegex, "[ซ่อนข้อมูลติดต่ออัตโนมัติ]");
    }
    if (lineRegex.test(cleaned)) {
      blocked = true;
      cleaned = cleaned.replace(lineRegex, "[ซ่อนข้อมูลติดต่ออัตโนมัติ]");
    }
    if (handleRegex.test(cleaned)) {
      blocked = true;
      cleaned = cleaned.replace(handleRegex, "[ซ่อนข้อมูลติดต่ออัตโนมัติ]");
    }
    return { cleaned, blocked };
  },
  avatarHtml(name, bg, sizeClass = "") {
    const ch = (name || "พ").trim().charAt(0);
    return `<div class="avatar ${sizeClass}" style="background:${bg};">${ch}</div>`;
  },
  starsText(rating) {
    const r = Math.max(0, Math.min(5, Math.round(rating)));
    return "★".repeat(r) + "☆".repeat(5 - r);
  },
  formatTimer(totalSeconds) {
    const s = Math.max(0, Math.floor(totalSeconds));
    const hh = String(Math.floor(s / 3600)).padStart(2, "0");
    const mm = String(Math.floor((s % 3600) / 60)).padStart(2, "0");
    const ss = String(s % 60).padStart(2, "0");
    return `${hh}:${mm}:${ss}`;
  },
  showToast(msg) {
    const old = document.querySelector(".toast");
    if (old) old.remove();
    const el = document.createElement("div");
    el.className = "toast";
    el.textContent = msg;
    document.body.appendChild(el);
    setTimeout(() => { el.remove(); }, 2800);
  },
  qrSvg() {
    return `<svg viewBox="0 0 180 180" width="168" height="168" aria-label="QR PromptPay จำลอง">
      <rect width="180" height="180" fill="#FFFFFF" rx="8"/>
      <rect x="12" y="12" width="44" height="44" fill="none" stroke="#0F172A" stroke-width="6"/>
      <rect x="24" y="24" width="20" height="20" fill="#0F172A"/>
      <rect x="124" y="12" width="44" height="44" fill="none" stroke="#0F172A" stroke-width="6"/>
      <rect x="136" y="24" width="20" height="20" fill="#0F172A"/>
      <rect x="12" y="124" width="44" height="44" fill="none" stroke="#0F172A" stroke-width="6"/>
      <rect x="24" y="136" width="20" height="20" fill="#0F172A"/>
      <rect x="68" y="16" width="12" height="12" fill="#0F172A"/>
      <rect x="88" y="16" width="12" height="24" fill="#0F172A"/>
      <rect x="106" y="28" width="10" height="12" fill="#0F172A"/>
      <rect x="68" y="40" width="16" height="16" fill="#0F766E"/>
      <rect x="92" y="48" width="20" height="12" fill="#0F172A"/>
      <rect x="16" y="72" width="20" height="12" fill="#0F172A"/>
      <rect x="44" y="72" width="12" height="28" fill="#0F172A"/>
      <rect x="68" y="68" width="44" height="44" fill="#0F766E" rx="6"/>
      <text x="90" y="95" text-anchor="middle" fill="#FFFFFF" font-size="13" font-weight="700">DekN</text>
      <rect x="124" y="72" width="16" height="12" fill="#0F172A"/>
      <rect x="148" y="72" width="18" height="26" fill="#0F172A"/>
      <rect x="16" y="96" width="18" height="16" fill="#0F172A"/>
      <rect x="124" y="96" width="14" height="18" fill="#0F172A"/>
      <rect x="68" y="126" width="16" height="14" fill="#0F172A"/>
      <rect x="94" y="124" width="18" height="20" fill="#0F172A"/>
      <rect x="122" y="124" width="16" height="16" fill="#0F172A"/>
      <rect x="146" y="124" width="20" height="12" fill="#0F172A"/>
      <rect x="68" y="150" width="26" height="16" fill="#0F172A"/>
      <rect x="104" y="154" width="18" height="12" fill="#0F172A"/>
      <rect x="132" y="148" width="34" height="18" fill="#0F766E"/>
    </svg>`;
  },
  mapSvg(progress = 0.45, partnerLabel = "พาร์ทเนอร์", venueLabel = "จุดนัดพบ") {
    const x1 = 48, y1 = 128, x2 = 304, y2 = 52;
    const cx = x1 + (x2 - x1) * progress;
    const cy = y1 + (y2 - y1) * progress;
    return `<svg viewBox="0 0 360 176" width="100%" height="170" style="display:block;">
      <rect width="360" height="176" fill="#E6F2F1"/>
      <path d="M0 44 L360 44 M0 110 L360 110 M82 0 L82 176 M195 0 L195 176 M292 0 L292 176" stroke="#FFFFFF" stroke-width="10"/>
      <path d="M0 155 Q120 120 210 92 T360 28" fill="none" stroke="#CBD5E1" stroke-width="6"/>
      <path d="M${x1} ${y1} L${x2} ${y2}" stroke="#0F766E" stroke-width="4" stroke-dasharray="7 6"/>
      <circle cx="${x2}" cy="${y2}" r="11" fill="#D97706" stroke="#FFFFFF" stroke-width="3"/>
      <text x="${x2}" y="${y2 + 26}" text-anchor="middle" font-size="11" font-weight="700" fill="#0F172A">${venueLabel}</text>
      <circle cx="${cx}" cy="${cy}" r="13" fill="#0F766E" stroke="#FFFFFF" stroke-width="3"/>
      <text x="${cx}" y="${cy + 4}" text-anchor="middle" font-size="11" font-weight="700" fill="#FFFFFF">P</text>
      <rect x="${Math.max(8, Math.min(256, cx - 48))}" y="${Math.max(8, cy - 38)}" width="96" height="22" rx="11" fill="#0F172A"/>
      <text x="${Math.max(56, Math.min(304, cx))}" y="${Math.max(23, cy - 23)}" text-anchor="middle" font-size="11" font-weight="600" fill="#FFFFFF">${partnerLabel}</text>
    </svg>`;
  },
  emptyState(title, desc, btnLabel, actionJs) {
    return `<div class="state-box">
      <div class="state-ico">○</div>
      <div class="fw-700" style="font-size:15px;">${title}</div>
      <p class="card-sub mt-6">${desc}</p>
      ${btnLabel ? `<button class="btn btn-primary btn-sm mt-12" onclick="${actionJs}">${btnLabel}</button>` : ""}
    </div>`;
  },
  loadingSkeleton(rows = 3) {
    let cards = "";
    for (let i = 0; i < rows; i++) {
      cards += `<div class="card">
        <div class="flex gap-10 items-center">
          <div class="skeleton" style="width:46px;height:46px;border-radius:50%;flex-shrink:0;"></div>
          <div style="flex:1;">
            <div class="skeleton" style="height:14px;width:58%;margin-bottom:8px;"></div>
            <div class="skeleton" style="height:12px;width:84%;"></div>
          </div>
        </div>
        <div class="skeleton" style="height:12px;width:100%;margin-top:12px;"></div>
        <div class="skeleton" style="height:32px;width:45%;margin-top:10px;"></div>
      </div>`;
    }
    return cards;
  },
  errorState(title, desc, btnLabel = "ลองใหม่อีกครั้ง", actionJs = "setDemoState('normal')") {
    return `<div class="state-box error">
      <div class="state-ico">!</div>
      <div class="fw-700" style="color:var(--danger);font-size:15px;">${title}</div>
      <p class="card-sub mt-6" style="color:#7F1D1D;">${desc}</p>
      <button class="btn btn-danger-outline btn-sm mt-12" onclick="${actionJs}">${btnLabel}</button>
    </div>`;
  }
};

window.DEKN_DATA = {
  partners: [
    {
      id: "p1",
      name: "มินท์",
      zone: "สุขุมวิท–ทองหล่อ",
      bg: "#CCFBF1",
      rating: 4.9,
      reviewCount: 42,
      monthlyHours: 44,
      verified: true,
      pairOnly: false,
      pairWith: null,
      intro: "บุคลิกสุภาพ ชวนคุยเก่ง ชอบดนตรีแจ๊สและคาเฟ่ รับงานนั่งดื่ม/เอนเตอร์เทนเท่านั้น",
      tags: ["สนทนาสุภาพ", "ตรงเวลา", "ภาษาอังกฤษพื้นฐาน"],
      reviews: [
        { by: "คุณกิต", stars: 5, date: "20 ธ.ค. 2569", text: "มารยาทดีมาก บรรยากาศเป็นกันเอง ตรงเวลาเป๊ะครับ" },
        { by: "คุณบอส", stars: 5, date: "14 ธ.ค. 2569", text: "คุยสนุก สุภาพ ช่วยดูแลบรรยากาศโต๊ะอาหารได้ดี" }
      ]
    },
    {
      id: "p2",
      name: "พลอย",
      zone: "สุขุมวิท–ทองหล่อ",
      bg: "#FEF3C7",
      rating: 4.8,
      reviewCount: 28,
      monthlyHours: 32,
      verified: true,
      pairOnly: true,
      pairWith: "เจน",
      intro: "รับงานคู่กับเจน (ยืนยันตัวตนแล้วทั้งคู่) เหมาะสำหรับงานสังสรรค์กลุ่มเพื่อนและดินเนอร์",
      tags: ["รับคู่เท่านั้น", "ยืนยันตัวตนแล้ว", "เอนเตอร์เทนกลุ่ม"],
      reviews: [
        { by: "คุณภัทร", stars: 5, date: "18 ธ.ค. 2569", text: "มาเป็นคู่ดูแลทั่วถึงมาก บรรยากาศดีและสุภาพทั้งคู่ครับ" },
        { by: "คุณต้น", stars: 4, date: "08 ธ.ค. 2569", text: "บริการดี มาถึงตรงเวลาตามนัด" }
      ]
    },
    {
      id: "p3",
      name: "เจน",
      zone: "สีลม–สาทร",
      bg: "#DBEAFE",
      rating: 4.7,
      reviewCount: 19,
      monthlyHours: 24,
      verified: true,
      pairOnly: true,
      pairWith: "พลอย",
      intro: "เพื่อนร่วมทีมของพลอย ถนัดงานเลี้ยงสังสรรค์สุภาพและเกมปาร์ตี้เบาๆ",
      tags: ["รับคู่เท่านั้น", "สุภาพเรียบร้อย", "เกมสังสรรค์"],
      reviews: [
        { by: "คุณเมย์", stars: 5, date: "16 ธ.ค. 2569", text: "สุภาพ อัธยาศัยดี ชวนคุยเก่งค่ะ" }
      ]
    },
    {
      id: "p4",
      name: "กานต์",
      zone: "อารีย์–พหลโยธิน",
      bg: "#E0E7FF",
      rating: 4.6,
      reviewCount: 15,
      monthlyHours: 18,
      verified: true,
      pairOnly: false,
      pairWith: null,
      intro: "เน้นงานพูดคุยแลกเปลี่ยนมุมมอง นั่งดื่มเครื่องดื่มเบาๆ และดินเนอร์ธุรกิจ",
      tags: ["สุภาพ", "งานดินเนอร์", "ตรงเวลา"],
      reviews: [
        { by: "คุณนัท", stars: 5, date: "12 ธ.ค. 2569", text: "พูดจาดี แต่งกายเรียบร้อยมากครับ" }
      ]
    }
  ],

  incomingJobs: [
    {
      id: "JOB-901",
      title: "ดินเนอร์สังสรรค์หลังเลิกงาน",
      zone: "สุขุมวิท–ทองหล่อ",
      venue: "ร้านอาหารย่านทองหล่อ ซอย 10",
      dateTime: "วันนี้ 19:30 น.",
      hours: 3,
      needed: 2,
      note: "งานนั่งดื่มและพูดคุยสุภาพเท่านั้น ไม่มีบริการทางเพศ",
      customerName: "คุณภัทร",
      customerRating: 4.8
    },
    {
      id: "JOB-902",
      title: "นัดทานข้าวและพูดคุยกลุ่มเล็ก",
      zone: "สีลม–สาทร",
      venue: "ห้องอาหารโซนสาทร",
      dateTime: "พรุ่งนี้ 18:00 น.",
      hours: 2,
      needed: 1,
      note: "แต่งกายสุภาพ (Smart Casual) บรรยากาศสบายๆ",
      customerName: "คุณเมย์",
      customerRating: 5.0
    }
  ],

  adminQueuePartners: [
    { id: "KYC-104", name: "แพร", submittedAt: "25 ธ.ค. 2569 · 09:42", zone: "รัชดา–พระราม 9", idStatus: "ชัด", faceLiveness: "ผ่าน (หันซ้าย–ขวา–กะพริบตา)", age: 23, status: "pending", rejectReason: "" },
    { id: "KYC-105", name: "นัท", submittedAt: "25 ธ.ค. 2569 · 10:15", zone: "อารีย์–พหลโยธิน", idStatus: "เบลอมุมล่าง", faceLiveness: "ผ่าน (ยิ้ม–กะพริบตา)", age: 25, status: "pending", rejectReason: "" },
    { id: "KYC-103", name: "มินท์", submittedAt: "24 ธ.ค. 2569 · 14:20", zone: "สุขุมวิท–ทองหล่อ", idStatus: "ชัด", faceLiveness: "ผ่านครบ 3 ท่า", age: 24, status: "approved", rejectReason: "" }
  ],

  adminWithdrawals: [
    { id: "WD-501", partner: "มินท์", coins: 2460, round: "รอบ 16:00 น. (25 ธ.ค.)", unlockedAt: "ครบ 24 ชม.แล้ว", eligible: true, bank: "กสิกรไทย •••• 4821", status: "pending", slipRef: "" },
    { id: "WD-502", partner: "พลอย", coins: 1500, round: "รอบ 16:00 น. (25 ธ.ค.)", unlockedAt: "ครบ 24 ชม.แล้ว", eligible: true, bank: "ไทยพาณิชย์ •••• 9104", status: "pending", slipRef: "" },
    { id: "WD-503", partner: "กานต์", coins: 600, round: "รอบถัดไป (รอครบ 24 ชม.)", unlockedAt: "เหลือ 09 ชม. 20 นาที", eligible: false, bank: "กรุงไทย •••• 2248", status: "locked", slipRef: "" },
    { id: "WD-498", partner: "เจน", coins: 1200, round: "รอบ 16:00 น. (24 ธ.ค.)", unlockedAt: "ครบ 24 ชม.แล้ว", eligible: true, bank: "กสิกรไทย •••• 7731", status: "paid", slipRef: "SLP-25691224-8821" }
  ],

  adminComplaints: [
    { id: "CMP-201", type: "คนไม่ตรงโปรไฟล์", severity: "high", jobId: "JOB-875", reporter: "คุณบอส", target: "พาร์ทเนอร์ (รหัส P-018)", evidence: "มีรูปแนบ 1 ไฟล์ + คำอธิบายลักษณะต่างจากรูปโปรไฟล์", detail: "แจ้งก่อนให้รหัสเริ่มงาน — พักการคืนเงินรอตรวจ", status: "open", resolution: "" },
    { id: "CMP-202", type: "SOS / แจ้งเหตุหยุดงาน", severity: "high", jobId: "JOB-882", reporter: "มินท์", target: "คุณต้น", evidence: "หยุดงานนาทีที่ 48 จาก 120 นาที", detail: "ขอหยุดงานกลางคัน ระบบคิดเงินตามเวลาจริงชั่วคราว (300 เหรียญ)", status: "open", resolution: "" },
    { id: "CMP-203", type: "ลูกค้าหายเกิน 15 นาที", severity: "medium", jobId: "JOB-879", reporter: "พลอย", target: "คุณกิต", evidence: "บันทึกเวลาถึงจุดนัดพบ 20:00 → 20:16 น.", detail: "ขอรับค่าเดินทางเต็มจำนวน 150 เหรียญตามกติกา", status: "open", resolution: "" },
    { id: "CMP-204", type: "พาร์ทเนอร์ไม่ขยับเกิน 10 นาที", severity: "low", jobId: "JOB-871", reporter: "คุณเมย์", target: "กานต์", evidence: "พิกัดคงที่ 12 นาทีหลังยืนยันออกเดินทาง", detail: "ลูกค้ายกเลิกฟรีแล้ว แอดมินรับทราบเคส", status: "resolved", resolution: "คืนลูกค้าเต็มจำนวน" }
  ],

  adminReviews: [
    { id: "REV-301", jobId: "JOB-879", from: "คุณกิต", to: "พาร์ทเนอร์: กานต์", stars: 1, date: "25 ธ.ค. 2569", comment: "มาช้ากว่าเวลาที่ตกลง และจะขอคุยทาง [ซ่อนข้อมูลติดต่ออัตโนมัติ] นอกแอป", hidden: false },
    { id: "REV-302", jobId: "JOB-880", from: "มินท์", to: "ลูกค้า: คุณต้น", stars: 2, date: "24 ธ.ค. 2569", comment: "สถานที่เปลี่ยนกะทันหัน ไม่แจ้งล่วงหน้า แต่จบงานเรียบร้อย", hidden: false },
    { id: "REV-303", jobId: "JOB-881", from: "คุณภัทร", to: "พาร์ทเนอร์: มินท์", stars: 5, date: "24 ธ.ค. 2569", comment: "สุภาพ ตรงเวลา พูดคุยดีมาก บรรยากาศเป็นกันเอง", hidden: false },
    { id: "REV-304", jobId: "JOB-883", from: "คุณเมย์", to: "พาร์ทเนอร์: พลอย + เจน", stars: 5, date: "23 ธ.ค. 2569", comment: "รับงานคู่ดีมาก ดูแลกลุ่มเพื่อนได้ดีและสุภาพทั้งคู่ค่ะ", hidden: false }
  ],

  adminUsers: [
    { id: "C-1001", role: "ลูกค้า", name: "คุณภัทร", status: "ปกติ", jobs: 12, monthlyHours: 24, penaltyPts: 0, deleted: false, note: "รีวิวเฉลี่ย 4.8" },
    { id: "C-1002", role: "ลูกค้า", name: "คุณต้น", status: "เฝ้าระวัง", jobs: 5, monthlyHours: 9, penaltyPts: 1, deleted: false, note: "เคยมีเคส SOS 1 ครั้ง" },
    { id: "C-1003", role: "ลูกค้า", name: "คุณเอก", status: "ลบบัญชีแล้ว", jobs: 2, monthlyHours: 0, penaltyPts: 0, deleted: true, note: "ผู้ใช้กดลบบัญชีตามสิทธิ์ PDPA" },
    { id: "P-2001", role: "พาร์ทเนอร์", name: "มินท์", status: "ปกติ (ส่วนแบ่ง 82%)", jobs: 21, monthlyHours: 44, penaltyPts: 0, deleted: false, note: "เกิน 40 ชม./เดือน หักแพลตฟอร์ม 18%" },
    { id: "P-2002", role: "พาร์ทเนอร์", name: "พลอย", status: "ปกติ (ส่วนแบ่ง 80%)", jobs: 15, monthlyHours: 32, penaltyPts: 0, deleted: false, note: "มักรับคู่กับเจน" },
    { id: "P-2003", role: "พาร์ทเนอร์", name: "กานต์", status: "ถูกตัดคะแนน", jobs: 8, monthlyHours: 18, penaltyPts: -10, deleted: false, note: "เคยยกเลิกงานหลังยืนยันข้อตกลง" }
  ],

  adminEscrowJobs: [
    { jobId: "JOB-900", customer: "คุณภัทร", partner: "มินท์", baseCoins: 750, travelCoins: 150, status: "กำลังนับเวลา", since: "25 ธ.ค. 10:30" },
    { jobId: "JOB-900", customer: "คุณภัทร", partner: "พลอย", baseCoins: 750, travelCoins: 150, status: "กำลังเดินทาง", since: "25 ธ.ค. 10:20" },
    { jobId: "JOB-905", customer: "คุณเมย์", partner: "เจน", baseCoins: 1125, travelCoins: 200, status: "ยืนยันข้อตกลงแล้ว", since: "25 ธ.ค. 09:50" }
  ],

  adminPromos: [
    { id: "PRM-01", title: "โบนัสเติมเงินครั้งแรก", bonusCoins: 100, minTopup: 750, expireDays: 30, active: true },
    { id: "PRM-02", title: "โบนัสต้อนรับปลายปี 2569", bonusCoins: 150, minTopup: 1500, expireDays: 14, active: true }
  ]
};
