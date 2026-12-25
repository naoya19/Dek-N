//! ตรวจ Firebase ID token ฝั่งเซิร์ฟเวอร์ (Firebase เป็นคนส่ง SMS และเช็กรหัส OTP)

use jsonwebtoken::{decode, decode_header, jwk::JwkSet, Algorithm, DecodingKey, Validation};
use serde::Deserialize;
use std::time::{Duration, Instant};
use tokio::sync::Mutex;

const KEYS_URL: &str =
    "https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com";

#[derive(Deserialize, Debug)]
pub struct User {
    pub sub: String,
    /// มีเฉพาะคนที่ยืนยัน OTP แล้ว
    pub phone_number: Option<String>,
}

pub fn verify(token: &str, key: &DecodingKey, project: &str) -> Option<User> {
    let mut v = Validation::new(Algorithm::RS256);
    v.set_audience(&[project]);
    v.set_issuer(&[format!("https://securetoken.google.com/{project}")]);
    v.set_required_spec_claims(&["exp", "aud", "iss", "sub"]);
    let user = decode::<User>(token, key, &v).ok()?.claims;
    (!user.sub.is_empty()).then_some(user)
}

#[derive(Default)]
pub struct Keys(Mutex<Option<(Instant, JwkSet)>>);

impl Keys {
    pub async fn check(&self, token: &str, project: &str) -> Option<User> {
        let kid = decode_header(token).ok()?.kid?;
        let mut cache = self.0.lock().await;
        let stale = cache.as_ref().is_none_or(|(at, set)| {
            let age = at.elapsed();
            // kid ใหม่ให้ดึงซ้ำได้ แต่ไม่ถี่กว่านาทีละครั้ง
            age > Duration::from_secs(3600) || (set.find(&kid).is_none() && age > Duration::from_secs(60))
        });
        if stale {
            let res = reqwest::Client::new().get(KEYS_URL).timeout(Duration::from_secs(10)).send();
            let set = res.await.ok()?.error_for_status().ok()?.json().await.ok()?;
            *cache = Some((Instant::now(), set));
        }
        let key = DecodingKey::from_jwk(cache.as_ref()?.1.find(&kid)?).ok()?;
        verify(token, &key, project)
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use jsonwebtoken::{encode, get_current_timestamp, EncodingKey, Header};
    use rsa::pkcs1::{EncodeRsaPrivateKey, EncodeRsaPublicKey, LineEnding::LF};

    #[test]
    fn only_tokens_for_this_project_pass() {
        let private = rsa::RsaPrivateKey::new(&mut rand::thread_rng(), 2048).unwrap();
        let sign = EncodingKey::from_rsa_pem(private.to_pkcs1_pem(LF).unwrap().as_bytes()).unwrap();
        let public = private.to_public_key().to_pkcs1_pem(LF).unwrap();
        let key = DecodingKey::from_rsa_pem(public.as_bytes()).unwrap();
        let token = |project: &str, exp: u64| {
            let claims = serde_json::json!({ "sub": "u1", "aud": project, "exp": exp,
                "iss": format!("https://securetoken.google.com/{project}") });
            encode(&Header::new(Algorithm::RS256), &claims, &sign).unwrap()
        };
        let later = get_current_timestamp() + 600;
        assert_eq!(verify(&token("dekn", later), &key, "dekn").unwrap().sub, "u1");
        assert!(verify(&token("other", later), &key, "dekn").is_none());
        assert!(verify(&token("dekn", 1000), &key, "dekn").is_none());
        assert!(verify("junk", &key, "dekn").is_none());
    }
}
