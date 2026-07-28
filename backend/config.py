import os
from datetime import timedelta

class Config:
    # Ganti nilai-nilai ini lewat file .env, jangan hardcode di sini
    SECRET_KEY = os.environ.get("SECRET_KEY", "ganti-dengan-secret-key-acak")
    SQLALCHEMY_DATABASE_URI = os.environ.get(
        "DATABASE_URL", "sqlite:///absensi.db"
    )
    SQLALCHEMY_TRACK_MODIFICATIONS = False

    # Ambang batas jarak Euclidean untuk pencocokan wajah (semakin kecil = semakin ketat)
    FACE_MATCH_THRESHOLD = float(os.environ.get("FACE_MATCH_THRESHOLD", 0.5))

    # Sesi login admin
    PERMANENT_SESSION_LIFETIME = timedelta(hours=8)

    # Radius geofencing kantor (opsional, meter). Kosongkan jika tidak dipakai.
    OFFICE_LAT = os.environ.get("OFFICE_LAT")
    OFFICE_LNG = os.environ.get("OFFICE_LNG")
    OFFICE_RADIUS_M = os.environ.get("OFFICE_RADIUS_M", 150)
