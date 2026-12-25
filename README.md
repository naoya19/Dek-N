# DekN (Rust)

```sh
cargo test
FIREBASE_PROJECT_ID=... FIREBASE_API_KEY=... FIREBASE_AUTH_DOMAIN=... FIREBASE_APP_ID=... cargo run
```

เพิ่ม `localhost` และ `127.0.0.1` ใน Authentication > Settings > Authorized domains แล้วเปิด http://127.0.0.1:8080/login.html

Firebase ไม่รองรับ OTP บน `localhost` ถ้า `127.0.0.1` ยังส่ง OTP ไม่ได้ ต้องใช้โดเมนจริงแบบ HTTPS

ใน Firebase console เปิด Authentication > Google และ Phone แล้วจำกัด SMS เฉพาะประเทศไทย

โค้ด: `src/rules.rs` กติกาเงิน, `src/store.rs` กระเป๋าเหรียญและสถานะงาน, `src/auth.rs` ตรวจ token

หน้าต้นแบบจาก Gemini (`index.html`) ยังใช้ข้อมูลจำลอง

ยังไม่ได้ทำ: API งาน, เชื่อม UI, อนุมัติน้องเอ็น (บัตร/ใบหน้า), ยืนยันอายุ, เติมเงินตรวจสลิป, ถอนเงิน, บอต Telegram, GPS, แชต, รีวิว, หลายคนต่องาน, ต่อเวลา, แอดมิน
