# DekN (Rust)

```sh
cargo test
FIREBASE_PROJECT_ID=... FIREBASE_API_KEY=... FIREBASE_AUTH_DOMAIN=... FIREBASE_APP_ID=... cargo run
```

เปิด http://localhost:8080/login.html (ใช้ `localhost` ไม่ใช่ `127.0.0.1` เพราะ Firebase อนุญาตโดเมนตามชื่อ)

ใน Firebase console เปิด Authentication > Google และ Phone แล้วจำกัด SMS เฉพาะประเทศไทย

โค้ด: `src/rules.rs` กติกาเงิน, `src/store.rs` กระเป๋าเหรียญและสถานะงาน, `src/auth.rs` ตรวจ token

หน้าต้นแบบจาก Gemini (`index.html`) ยังใช้ข้อมูลจำลอง

ยังไม่ได้ทำ: API งาน, เชื่อม UI, อนุมัติน้องเอ็น (บัตร/ใบหน้า), ยืนยันอายุ, เติมเงินตรวจสลิป, ถอนเงิน, บอต Telegram, GPS, แชต, รีวิว, หลายคนต่องาน, ต่อเวลา, แอดมิน
