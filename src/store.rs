//! กระเป๋าเหรียญและสถานะงานใน SQLite ทุกการย้ายเงินอยู่ใน transaction เดียว

use crate::rules::{self, Cancel, Payout, Stage};
use rusqlite::{params, Connection, Transaction, TransactionBehavior};

const SCHEMA: &str = "
CREATE TABLE IF NOT EXISTS account(uid TEXT PRIMARY KEY, phone TEXT UNIQUE);
CREATE TABLE IF NOT EXISTS wallet(user TEXT PRIMARY KEY, balance INTEGER NOT NULL CHECK(balance >= 0));
CREATE TABLE IF NOT EXISTS job(
  id INTEGER PRIMARY KEY, customer TEXT NOT NULL, companion TEXT NOT NULL,
  hours INTEGER NOT NULL, travel INTEGER NOT NULL, code TEXT NOT NULL,
  stage INTEGER NOT NULL DEFAULT 0, customer_ok INTEGER NOT NULL DEFAULT 0,
  companion_ok INTEGER NOT NULL DEFAULT 0, held INTEGER NOT NULL DEFAULT 0, started_at INTEGER);
CREATE TABLE IF NOT EXISTS entry(
  id INTEGER PRIMARY KEY, job INTEGER, user TEXT NOT NULL, amount INTEGER NOT NULL,
  at INTEGER NOT NULL DEFAULT (unixepoch()));
";

const STAGES: [Stage; 7] = [Stage::Negotiating, Stage::Confirmed, Stage::Travelling,
    Stage::Arrived, Stage::Running, Stage::Done, Stage::Cancelled];

#[derive(Debug)]
pub enum Error { NotAllowed, NotEnoughCoins, PhoneRequired, PhoneTaken, Db(rusqlite::Error) }
impl From<rusqlite::Error> for Error { fn from(e: rusqlite::Error) -> Self { Error::Db(e) } }
pub type Result<T> = std::result::Result<T, Error>;

pub struct Store(Connection);

struct Job { customer: String, companion: String, hours: i64, travel: i64, code: String,
    stage: Stage, held: i64, started_at: Option<i64> }

fn job(tx: &Transaction, id: i64) -> Result<Job> {
    Ok(tx.query_row(
        "SELECT customer,companion,hours,travel,code,stage,held,started_at FROM job WHERE id=?",
        [id],
        |r| Ok(Job { customer: r.get(0)?, companion: r.get(1)?, hours: r.get(2)?, travel: r.get(3)?,
            code: r.get(4)?, stage: STAGES[r.get::<_, usize>(5)?], held: r.get(6)?, started_at: r.get(7)? }),
    )?)
}

fn has_phone(tx: &Transaction, uid: &str) -> rusqlite::Result<bool> {
    tx.query_row("SELECT EXISTS(SELECT 1 FROM account WHERE uid=? AND phone IS NOT NULL)",
        [uid], |r| r.get(0))
}

fn add(tx: &Transaction, job: Option<i64>, user: &str, amount: i64) -> Result<()> {
    if amount == 0 { return Ok(()); }
    tx.execute("INSERT INTO wallet VALUES(?1,0) ON CONFLICT DO NOTHING", [user])?;
    let ok = tx.execute("UPDATE wallet SET balance=balance+?2 WHERE user=?1 AND balance+?2>=0",
        params![user, amount])?;
    if ok == 0 { return Err(Error::NotEnoughCoins); }
    tx.execute("INSERT INTO entry(job,user,amount) VALUES(?,?,?)", params![job, user, amount])?;
    Ok(())
}

fn settle(tx: &Transaction, id: i64, j: &Job, p: Payout, to: Stage) -> Result<()> {
    add(tx, Some(id), &j.companion, p.companion)?;
    add(tx, Some(id), "platform", p.platform)?;
    add(tx, Some(id), &j.customer, j.held - p.companion - p.platform)?;
    tx.execute("UPDATE job SET stage=?2, held=0 WHERE id=?1", params![id, to as i64])?;
    Ok(())
}

impl Store {
    pub fn open(path: &str) -> Result<Self> {
        let c = Connection::open(path)?;
        c.execute_batch(SCHEMA)?;
        Ok(Store(c))
    }

    fn tx<T>(&mut self, f: impl FnOnce(&Transaction) -> Result<T>) -> Result<T> {
        let tx = self.0.transaction_with_behavior(TransactionBehavior::Immediate)?;
        let out = f(&tx)?;
        tx.commit()?;
        Ok(out)
    }

    pub fn balance(&mut self, user: &str) -> Result<i64> {
        self.tx(|t| Ok(t.query_row("SELECT coalesce(sum(balance),0) FROM wallet WHERE user=?",
            [user], |r| r.get(0))?))
    }

    /// บันทึกผู้ใช้จาก token ที่ตรวจแล้ว คืนค่าว่าเคยยืนยันเบอร์หรือยัง
    pub fn sign_in(&mut self, uid: &str, phone: Option<&str>) -> Result<bool> {
        self.tx(|t| {
            t.execute("INSERT INTO account(uid) VALUES(?) ON CONFLICT DO NOTHING", [uid])?;
            if let Some(phone) = phone {
                let taken: bool = t.query_row(
                    "SELECT EXISTS(SELECT 1 FROM account WHERE phone=?1 AND uid<>?2)",
                    [phone, uid], |r| r.get(0))?;
                if taken { return Err(Error::PhoneTaken); }
                t.execute("UPDATE account SET phone=?2 WHERE uid=?1", [uid, phone])?;
            }
            Ok(has_phone(t, uid)?)
        })
    }

    /// เรียกหลังตรวจสลิปผ่านแล้วเท่านั้น
    pub fn topup(&mut self, user: &str, amount: i64) -> Result<()> {
        if amount <= 0 { return Err(Error::NotAllowed); }
        self.tx(|t| add(t, None, user, amount))
    }

    pub fn create_job(&mut self, customer: &str, companion: &str, hours: i64, travel: i64, code: &str) -> Result<i64> {
        if !(1..=24).contains(&hours) || !(0..=100_000_00).contains(&travel) || customer == companion {
            return Err(Error::NotAllowed);
        }
        self.tx(|t| {
            if !has_phone(t, customer)? || !has_phone(t, companion)? {
                return Err(Error::PhoneRequired);
            }
            t.execute("INSERT INTO job(customer,companion,hours,travel,code) VALUES(?,?,?,?,?)",
                params![customer, companion, hours, travel, code])?;
            Ok(t.last_insert_rowid())
        })
    }

    /// ครบ 2 ฝั่งจึงพักเหรียญ ถ้าเหรียญไม่พอ การกดครั้งนั้นไม่ถูกบันทึก
    pub fn confirm(&mut self, id: i64, user: &str) -> Result<()> {
        self.tx(|t| {
            let j = job(t, id)?;
            if j.stage != Stage::Negotiating { return Err(Error::NotAllowed); }
            let col = if user == j.customer { "customer_ok" }
                else if user == j.companion { "companion_ok" }
                else { return Err(Error::NotAllowed) };
            t.execute(&format!("UPDATE job SET {col}=1 WHERE id=?"), [id])?;
            let both: bool = t.query_row("SELECT customer_ok AND companion_ok FROM job WHERE id=?",
                [id], |r| r.get(0))?;
            if both {
                let held = rules::hold(j.hours, j.travel);
                add(t, Some(id), &j.customer, -held)?;
                t.execute("UPDATE job SET stage=1, held=? WHERE id=?", params![held, id])?;
            }
            Ok(())
        })
    }

    fn step(&mut self, id: i64, companion: &str, from: Stage, to: Stage) -> Result<()> {
        self.tx(|t| {
            let j = job(t, id)?;
            if j.stage != from || j.companion != companion { return Err(Error::NotAllowed); }
            t.execute("UPDATE job SET stage=? WHERE id=?", params![to as i64, id])?;
            Ok(())
        })
    }
    pub fn depart(&mut self, id: i64, companion: &str) -> Result<()> {
        self.step(id, companion, Stage::Confirmed, Stage::Travelling)
    }
    /// ผู้เรียกต้องตรวจ GPS รัศมีก่อน
    pub fn arrive(&mut self, id: i64, companion: &str) -> Result<()> {
        self.step(id, companion, Stage::Travelling, Stage::Arrived)
    }

    /// shortcut: ไม่จำกัดจำนวนครั้งที่กรอกรหัสผิด ต้องจำกัดที่ API ก่อนเปิดใช้จริง
    pub fn start(&mut self, id: i64, companion: &str, code: &str, now: i64) -> Result<()> {
        self.tx(|t| {
            let j = job(t, id)?;
            if j.stage != Stage::Arrived || j.companion != companion || j.code != code {
                return Err(Error::NotAllowed);
            }
            t.execute("UPDATE job SET stage=4, started_at=? WHERE id=?", params![now, id])?;
            Ok(())
        })
    }

    pub fn cancel(&mut self, id: i64, user: &str, why: Cancel) -> Result<()> {
        self.tx(|t| {
            let j = job(t, id)?;
            let actor = if why == Cancel::ByCompanion || why == Cancel::CustomerNoShow { &j.companion }
                else { &j.customer };
            if user != actor { return Err(Error::NotAllowed); }
            let mut p = rules::cancel(j.stage, why, j.travel).ok_or(Error::NotAllowed)?;
            // ยังไม่ยืนยัน = ยังไม่มีเงินพัก
            if j.held == 0 { p = Payout { companion: 0, platform: 0 }; }
            settle(t, id, &j, p, Stage::Cancelled)
        })
    }

    /// ลูกค้ากดจบงาน ระบบจบอัตโนมัติ หรือ SOS จากฝั่งใดก็ได้
    pub fn finish(&mut self, id: i64, user: &str, now: i64, monthly_hours: i64) -> Result<()> {
        self.tx(|t| {
            let j = job(t, id)?;
            let started = j.started_at.ok_or(Error::NotAllowed)?;
            if j.stage != Stage::Running || (user != j.customer && user != j.companion) {
                return Err(Error::NotAllowed);
            }
            let p = rules::finish(j.hours, now - started, j.travel, monthly_hours);
            settle(t, id, &j, p, Stage::Done)
        })
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn setup(coins: i64) -> (Store, i64) {
        let mut s = Store::open(":memory:").unwrap();
        s.sign_in("c", Some("+66800000001")).unwrap();
        s.sign_in("n", Some("+66800000002")).unwrap();
        s.topup("c", coins).unwrap();
        let id = s.create_job("c", "n", 2, 100_00, "4829").unwrap();
        (s, id)
    }

    fn total(s: &mut Store) -> i64 {
        ["c", "n", "platform"].iter().map(|u| s.balance(u).unwrap()).sum()
    }

    #[test]
    fn full_job_keeps_every_coin() {
        let (mut s, id) = setup(1000_00);
        s.confirm(id, "c").unwrap();
        s.confirm(id, "n").unwrap();
        assert_eq!(s.balance("c").unwrap(), 100_00); // 1000 - (750+100+50)
        s.depart(id, "n").unwrap();
        s.arrive(id, "n").unwrap();
        assert!(s.start(id, "n", "0000", 0).is_err());
        s.start(id, "n", "4829", 0).unwrap();
        assert!(s.cancel(id, "c", Cancel::ByCustomer).is_err());
        s.finish(id, "c", 7200, 0).unwrap();
        assert!(s.finish(id, "c", 7200, 0).is_err()); // ห้ามจ่ายซ้ำ
        assert_eq!(s.balance("n").unwrap(), 700_00);
        assert_eq!(s.balance("platform").unwrap(), 150_00);
        assert_eq!(s.balance("c").unwrap(), 150_00);
        assert_eq!(total(&mut s), 1000_00);
    }

    #[test]
    fn not_enough_coins_holds_nothing() {
        let (mut s, id) = setup(899_00);
        s.confirm(id, "n").unwrap();
        assert!(matches!(s.confirm(id, "c"), Err(Error::NotEnoughCoins)));
        assert_eq!(s.balance("c").unwrap(), 899_00);
        assert!(s.depart(id, "n").is_err());
    }

    #[test]
    fn cancel_checks_actor_and_refunds() {
        let (mut s, id) = setup(900_00);
        s.confirm(id, "c").unwrap();
        s.confirm(id, "n").unwrap();
        s.depart(id, "n").unwrap();
        assert!(s.cancel(id, "n", Cancel::ByCustomer).is_err());
        assert!(s.cancel(id, "stranger", Cancel::ByCompanion).is_err());
        s.cancel(id, "c", Cancel::ByCustomer).unwrap();
        assert_eq!(s.balance("n").unwrap(), 80_00);
        assert_eq!(s.balance("platform").unwrap(), 70_00);
        assert_eq!(total(&mut s), 900_00);
    }

    #[test]
    fn job_needs_one_unique_verified_phone_each() {
        let mut s = Store::open(":memory:").unwrap();
        assert!(!s.sign_in("c", None).unwrap());
        s.sign_in("n", Some("+66800000002")).unwrap();
        assert!(matches!(s.create_job("c", "n", 1, 0, "1"), Err(Error::PhoneRequired)));
        assert!(matches!(s.sign_in("c", Some("+66800000002")), Err(Error::PhoneTaken)));
        assert!(s.sign_in("c", Some("+66800000001")).unwrap());
        assert!(s.sign_in("c", None).unwrap()); // ครั้งต่อไปไม่ต้องยืนยันอีก
        s.create_job("c", "n", 1, 0, "1").unwrap();
    }
}
