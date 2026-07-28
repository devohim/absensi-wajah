import json
from flask import Blueprint, request, jsonify
from models import db, Employee

employees_bp = Blueprint("employees", __name__)


@employees_bp.route("", methods=["GET"])
def list_employees():
    # TODO: lindungi endpoint ini dengan auth admin (lihat routes/auth.py)
    employees = Employee.query.filter_by(is_active=True).all()
    return jsonify([
        {"id": e.id, "name": e.name, "created_at": e.created_at.isoformat()}
        for e in employees
    ])


@employees_bp.route("", methods=["POST"])
def register_employee():
    """
    Body JSON:
    {
      "id": "EMP-014",
      "name": "Siti Rahmawati",
      "descriptor": [0.12, -0.04, ...]   // 128 angka, rata-rata dari beberapa sampel wajah
    }
    """
    data = request.get_json()
    if not data or not all(k in data for k in ("id", "name", "descriptor")):
        return jsonify({"error": "Field id, name, dan descriptor wajib diisi"}), 400

    if Employee.query.get(data["id"]):
        return jsonify({"error": "ID karyawan sudah terdaftar"}), 409

    employee = Employee(
        id=data["id"],
        name=data["name"],
        face_descriptor=json.dumps(data["descriptor"]),
    )
    db.session.add(employee)
    db.session.commit()
    return jsonify({"message": "Karyawan berhasil didaftarkan", "id": employee.id}), 201


@employees_bp.route("/<employee_id>", methods=["DELETE"])
def deactivate_employee(employee_id):
    employee = Employee.query.get_or_404(employee_id)
    employee.is_active = False
    db.session.commit()
    return jsonify({"message": "Karyawan dinonaktifkan"})
