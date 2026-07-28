from flask_sqlalchemy import SQLAlchemy
from datetime import datetime

db = SQLAlchemy()


class Employee(db.Model):
    __tablename__ = "employees"

    id = db.Column(db.String(20), primary_key=True)          # NIP / ID karyawan
    name = db.Column(db.String(120), nullable=False)
    face_descriptor = db.Column(db.Text, nullable=False)      # JSON array 128 angka
    photo_path = db.Column(db.String(255), nullable=True)     # opsional, foto profil
    is_active = db.Column(db.Boolean, default=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    attendances = db.relationship("Attendance", backref="employee", lazy=True)


class Attendance(db.Model):
    __tablename__ = "attendance"

    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    employee_id = db.Column(db.String(20), db.ForeignKey("employees.id"), nullable=False)
    type = db.Column(db.String(10), nullable=False)           # 'masuk' | 'pulang'
    timestamp = db.Column(db.DateTime, default=datetime.utcnow)
    match_distance = db.Column(db.Float, nullable=True)       # skor kemiripan wajah, untuk audit
    liveness_passed = db.Column(db.Boolean, default=False)    # hasil cek kedipan/liveness
    latitude = db.Column(db.Float, nullable=True)
    longitude = db.Column(db.Float, nullable=True)


class AdminUser(db.Model):
    __tablename__ = "admin_users"

    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    username = db.Column(db.String(80), unique=True, nullable=False)
    password_hash = db.Column(db.String(255), nullable=False)
