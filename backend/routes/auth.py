from flask import Blueprint, request, jsonify, session
from werkzeug.security import check_password_hash
from models import AdminUser

auth_bp = Blueprint("auth", __name__)


@auth_bp.route("/login", methods=["POST"])
def login():
    data = request.get_json()
    user = AdminUser.query.filter_by(username=data.get("username")).first()

    if not user or not check_password_hash(user.password_hash, data.get("password", "")):
        return jsonify({"error": "Username atau password salah"}), 401

    session["admin_id"] = user.id
    session.permanent = True
    return jsonify({"message": "Login berhasil"})


@auth_bp.route("/logout", methods=["POST"])
def logout():
    session.pop("admin_id", None)
    return jsonify({"message": "Logout berhasil"})

# TODO: buat decorator @login_required dan pasang di routes/employees.py
# supaya endpoint pendaftaran & hapus karyawan hanya bisa diakses admin yang login.
