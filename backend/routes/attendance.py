import json
from datetime import date, datetime
from flask import Blueprint, request, jsonify, current_app
from models import db, Employee, Attendance
from utils.face_utils import euclidean_distance
from utils.geo_utils import haversine_distance_m

attendance_bp = Blueprint("attendance", __name__)


@attendance_bp.route("/verify", methods=["POST"])
def verify_and_log():
    """
    Body JSON:
    {
      "descriptor": [0.11, -0.03, ...],   // hasil deteksi wajah dari frontend
      "liveness_passed": true,            // hasil cek kedipan di sisi client
      "latitude": -6.97, "longitude": 110.4   // lokasi device saat absen
    }
    """
    data = request.get_json()
    if not data or "descriptor" not in data:
        return jsonify({"error": "Field descriptor wajib diisi"}), 400

    if not data.get("liveness_passed"):
        return jsonify({"error": "Liveness check gagal, tidak terdeteksi kedipan"}), 400

    # ------------------------------------------------------------------
    # GEOFENCING: kalau OFFICE_LAT & OFFICE_LNG diisi di .env, absen hanya
    # boleh dilakukan dari dalam radius OFFICE_RADIUS_M meter dari titik itu.
    # Kalau kedua field ini kosong, validasi lokasi dilewati (dianggap tidak
    # dipakai) — jadi bebas dinyalakan/dimatikan lewat .env tanpa ubah kode.
    # ------------------------------------------------------------------
    office_lat = current_app.config.get("OFFICE_LAT")
    office_lng = current_app.config.get("OFFICE_LNG")
    if office_lat and office_lng:
        lat = data.get("latitude")
        lng = data.get("longitude")
        if lat is None or lng is None:
            return jsonify({
                "error": "Lokasi tidak terdeteksi. Aktifkan izin lokasi (GPS) di browser lalu coba lagi."
            }), 400

        radius = float(current_app.config.get("OFFICE_RADIUS_M", 150))
        distance_m = haversine_distance_m(float(office_lat), float(office_lng), float(lat), float(lng))

        if distance_m > radius:
            return jsonify({
                "error": f"Absen ditolak: kamu berada {round(distance_m)} m dari lokasi kantor "
                         f"(maksimal {round(radius)} m). Pastikan kamu absen dari dalam gedung.",
                "distance_m": round(distance_m),
            }), 403

    threshold = current_app.config["FACE_MATCH_THRESHOLD"]
    incoming = data["descriptor"]

    best_employee, best_distance = None, float("inf")
    for emp in Employee.query.filter_by(is_active=True).all():
        stored = json.loads(emp.face_descriptor)
        dist = euclidean_distance(incoming, stored)
        if dist < best_distance:
            best_distance, best_employee = dist, emp

    if not best_employee or best_distance >= threshold:
        return jsonify({"error": "Wajah tidak dikenali", "distance": best_distance}), 401

    today = date.today()
    last_today = (
        Attendance.query.filter(
            Attendance.employee_id == best_employee.id,
            db.func.date(Attendance.timestamp) == today,
        )
        .order_by(Attendance.timestamp.desc())
        .first()
    )
    next_type = "masuk" if not last_today or last_today.type == "pulang" else "pulang"

    record = Attendance(
        employee_id=best_employee.id,
        type=next_type,
        match_distance=best_distance,
        liveness_passed=True,
        latitude=data.get("latitude"),
        longitude=data.get("longitude"),
    )
    db.session.add(record)
    db.session.commit()

    return jsonify({
        "message": f"Absen {next_type} berhasil",
        "employee": best_employee.name,
        "type": next_type,
        "distance": round(best_distance, 4),
        "timestamp": record.timestamp.isoformat(),
    })


@attendance_bp.route("", methods=["GET"])
def get_log():
    # Contoh query params: ?date=2026-07-29&name=siti
    q = Attendance.query.join(Employee)
    if request.args.get("date"):
        q = q.filter(db.func.date(Attendance.timestamp) == request.args["date"])
    if request.args.get("name"):
        q = q.filter(Employee.name.ilike(f"%{request.args['name']}%"))

    records = q.order_by(Attendance.timestamp.desc()).limit(500).all()
    return jsonify([
        {
            "name": r.employee.name,
            "employee_id": r.employee_id,
            "type": r.type,
            "timestamp": r.timestamp.isoformat(),
        }
        for r in records
    ])