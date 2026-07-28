-- Referensi skema (SQLAlchemy di models/__init__.py akan membuat ini otomatis
-- lewat db.create_all(), file ini hanya untuk dokumentasi / setup manual bila perlu)

CREATE TABLE employees (
    id VARCHAR(20) PRIMARY KEY,
    name VARCHAR(120) NOT NULL,
    face_descriptor TEXT NOT NULL,       -- JSON array 128 angka
    photo_path VARCHAR(255),
    is_active BOOLEAN DEFAULT TRUE,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE attendance (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    employee_id VARCHAR(20) NOT NULL REFERENCES employees(id),
    type VARCHAR(10) NOT NULL,           -- 'masuk' | 'pulang'
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    match_distance FLOAT,
    liveness_passed BOOLEAN DEFAULT FALSE,
    latitude FLOAT,
    longitude FLOAT
);

CREATE TABLE admin_users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username VARCHAR(80) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL
);
