use axum::{extract::State, http::{header, HeaderMap, StatusCode}, routing::{get, post}, Json, Router};
use dekn::{auth::Keys, store::{Error, Store}};
use serde_json::{json, Value};
use std::sync::{Arc, Mutex};
use tower_http::services::ServeDir;

struct App { store: Mutex<Store>, keys: Keys, project: String, web_config: Value }

/// ค่าฝั่งเว็บของ Firebase (ไม่ใช่ความลับ)
async fn config(State(app): State<Arc<App>>) -> Json<Value> {
    Json(app.web_config.clone())
}

async fn me(State(app): State<Arc<App>>, headers: HeaderMap) -> Result<Json<Value>, StatusCode> {
    let token = headers.get(header::AUTHORIZATION)
        .and_then(|h| h.to_str().ok()?.strip_prefix("Bearer "))
        .ok_or(StatusCode::UNAUTHORIZED)?;
    let user = app.keys.check(token, &app.project).await.ok_or(StatusCode::UNAUTHORIZED)?;
    // รับเฉพาะเบอร์ไทย
    let phone = user.phone_number.as_deref().filter(|p| p.starts_with("+66"));
    let mut store = app.store.lock().map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?;
    let fail = |e| match e {
        Error::PhoneTaken => StatusCode::CONFLICT,
        _ => StatusCode::INTERNAL_SERVER_ERROR,
    };
    let verified = store.sign_in(&user.sub, phone).map_err(fail)?;
    let balance = store.balance(&user.sub).map_err(fail)?;
    Ok(Json(json!({ "uid": user.sub, "phoneVerified": verified, "balanceSatang": balance })))
}

#[tokio::main]
async fn main() -> Result<(), Box<dyn std::error::Error>> {
    let env = |name: &str| std::env::var(name).unwrap_or_default();
    let project = env("FIREBASE_PROJECT_ID");
    if project.is_empty() {
        println!("ยังไม่ตั้ง FIREBASE_PROJECT_ID: ล็อกอินจะใช้ไม่ได้");
    }
    let app = Arc::new(App {
        store: Mutex::new(Store::open("dekn.db").map_err(|e| format!("{e:?}"))?),
        keys: Keys::default(),
        web_config: json!({ "apiKey": env("FIREBASE_API_KEY"), "authDomain": env("FIREBASE_AUTH_DOMAIN"),
            "projectId": project, "appId": env("FIREBASE_APP_ID") }),
        project,
    });
    let router = Router::new()
        .route("/api/config", get(config))
        .route("/api/me", post(me))
        .fallback_service(ServeDir::new("web"))
        .with_state(app);
    let listener = tokio::net::TcpListener::bind("127.0.0.1:8080").await?;
    println!("http://localhost:8080/login.html");
    axum::serve(listener, router).await?;
    Ok(())
}
