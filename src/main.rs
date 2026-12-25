use tower_http::services::ServeDir;

#[tokio::main]
async fn main() -> Result<(), Box<dyn std::error::Error>> {
    // รอบนี้เสิร์ฟแค่หน้าต้นแบบ (ข้อมูลจำลอง) API จะต่อเมื่อมีระบบล็อกอินแล้ว
    let app = axum::Router::new().fallback_service(ServeDir::new("web"));
    let listener = tokio::net::TcpListener::bind("127.0.0.1:8080").await?;
    println!("http://127.0.0.1:8080");
    axum::serve(listener, app).await?;
    Ok(())
}
