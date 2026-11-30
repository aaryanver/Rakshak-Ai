def test_health_endpoint(client):
    response = client.get("/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert "version" in data
    assert "app_name" in data
    assert "database" in data
    assert "gemini_provider" in data
    assert "knowledge_base" in data

def test_root_endpoint(client):
    response = client.get("/")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "online"
    assert "/docs" in data["docs_url"]

def test_production_settings_parsing():
    from app.config import Settings

    s_csv = Settings(
        CORS_ORIGINS="https://rakshak-ai.vercel.app/, http://localhost:5173",
        DATABASE_URL="postgres://user:pass@db.example.com:5432/rakshak"
    )
    assert s_csv.CORS_ORIGINS == ["https://rakshak-ai.vercel.app", "http://localhost:5173"]
    assert s_csv.DATABASE_URL == "postgresql://user:pass@db.example.com:5432/rakshak"

    s_json = Settings(CORS_ORIGINS='["https://preview.vercel.app/"]')
    assert s_json.CORS_ORIGINS == ["https://preview.vercel.app"]
