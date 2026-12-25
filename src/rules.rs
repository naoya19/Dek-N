//! กติกาเงินทั้งหมด หน่วยเป็น "สตางค์เหรียญ" (100 = 1 เหรียญ) เพราะ 18% ของ 375 = 67.50

pub const RATE: i64 = 375_00;
pub const PENALTY: i64 = 50_00;

#[derive(Clone, Copy, PartialEq, Debug)]
pub enum Stage { Negotiating, Confirmed, Travelling, Arrived, Running, Done, Cancelled }

#[derive(Clone, Copy, PartialEq, Debug)]
pub enum Cancel { ByCustomer, ByCompanion, CompanionStalled, ProfileMismatch, CustomerNoShow }

/// ส่วนที่เหลือจากเงินที่พักไว้คืนลูกค้าเสมอ
#[derive(PartialEq, Debug)]
pub struct Payout { pub companion: i64, pub platform: i64 }

/// เงินที่ต้องพักตอนยืนยัน: ค่าชั่วโมง + ค่าเดินทาง + เผื่อค่าปรับ
pub fn hold(hours: i64, travel: i64) -> i64 { hours * RATE + travel + PENALTY }

/// None = ยกเลิกแบบนี้ในสถานะนี้ไม่ได้ (การจับเวลา 10/15 นาที ผู้เรียกต้องตรวจก่อน)
pub fn cancel(stage: Stage, why: Cancel, travel: i64) -> Option<Payout> {
    use {Cancel::*, Stage::*};
    let pay = |companion, platform| Some(Payout { companion, platform });
    match (why, stage) {
        (_, Running | Done | Cancelled) => None,
        (ByCustomer | ByCompanion, Negotiating) => pay(0, 0),
        (ByCompanion, _) => pay(0, 0),
        (ByCustomer, Confirmed) => pay(0, PENALTY),
        // ค่าปรับ 50 เป็นของแพลตฟอร์มทั้งก้อน แบ่ง 80/20 เฉพาะค่าเดินทาง
        (ByCustomer, Travelling) => pay(travel * 80 / 100, PENALTY + travel - travel * 80 / 100),
        (ByCustomer, Arrived) => pay(travel, PENALTY),
        (CompanionStalled, Confirmed | Travelling) => pay(0, 0),
        (ProfileMismatch, Arrived) => pay(0, 0),
        (CustomerNoShow, Arrived) => pay(travel, 0),
        _ => None,
    }
}

/// จบงานหรือหยุดด้วย SOS: คิดตามวินาทีจริง ไม่เกินชั่วโมงที่ซื้อ
pub fn finish(hours: i64, worked_secs: i64, travel: i64, monthly_hours: i64) -> Payout {
    let gross = RATE * worked_secs.clamp(0, hours * 3600) / 3600;
    let pct = if monthly_hours >= 40 { 18 } else { 20 };
    let fee = gross * pct / 100;
    Payout { companion: gross - fee + travel, platform: fee }
}

#[cfg(test)]
mod tests {
    use super::*;
    use {Cancel::*, Stage::*};

    #[test]
    fn cancel_table() {
        let t = 100_00;
        let p = |c, f| Some(Payout { companion: c, platform: f });
        assert_eq!(cancel(Negotiating, ByCustomer, t), p(0, 0));
        assert_eq!(cancel(Confirmed, ByCustomer, t), p(0, 50_00));
        assert_eq!(cancel(Travelling, ByCustomer, t), p(80_00, 70_00));
        assert_eq!(cancel(Arrived, ByCustomer, t), p(100_00, 50_00));
        assert_eq!(cancel(Travelling, CompanionStalled, t), p(0, 0));
        assert_eq!(cancel(Arrived, ProfileMismatch, t), p(0, 0));
        assert_eq!(cancel(Arrived, CustomerNoShow, t), p(100_00, 0));
        assert_eq!(cancel(Running, ByCustomer, t), None);
        assert_eq!(cancel(Running, ByCompanion, t), None);
    }

    #[test]
    fn finishing() {
        assert_eq!(finish(1, 3600, 0, 0), Payout { companion: 300_00, platform: 75_00 });
        assert_eq!(finish(1, 3600, 0, 40), Payout { companion: 307_50, platform: 67_50 });
        assert_eq!(finish(2, 99_999, 10_00, 0), Payout { companion: 610_00, platform: 150_00 });
        assert_eq!(finish(2, 1800, 0, 0), Payout { companion: 150_00, platform: 37_50 });
    }
}
