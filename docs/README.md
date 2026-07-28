# PunchPoint — Sistem Absensi Verifikasi Wajah

## Struktur Project

```
absensi-wajah/
├── backend/                   # Flask API + database
│   ├── app.py                 # Entry point
│   ├── config.py              # Konfigurasi (threshold, DB, dsb)
│   ├── requirements.txt
│   ├── .env.example
│   ├── models/
│   │   └── __init__.py        # Employee, Attendance, AdminUser
│   ├── routes/
│   │   ├── employees.py       # CRUD karyawan
│   │   ├── attendance.py      # Verifikasi wajah + log absensi
│   │   └── auth.py            # Login admin
│   ├── utils/
│   │   └── face_utils.py      # Perhitungan jarak descriptor wajah
│   └── database/
│       └── schema.sql         # Referensi skema tabel
│
├── frontend/                  # UI statis (bisa di-hosting terpisah)
│   ├── index.html
│   ├── css/style.css
│   └── js/
│       ├── api.js             # Pemanggilan ke backend
│       ├── face-engine.js     # Wrapper face-api.js (kamera, deteksi, liveness)
│       ├── absen.js
│       ├── daftar.js
│       └── riwayat.js
│
└── docs/
    └── README.md
```

## Alur Data

1. **Pendaftaran**: frontend mengambil 3 sampel wajah lewat kamera, hitung
   descriptor 128-dimensi pakai `face-api.js`, kirim rata-ratanya ke
   `POST /api/employees`. Backend menyimpannya di tabel `employees`.
2. **Absen**: frontend menjalankan cek kedipan (liveness) dulu, baru
   mengambil descriptor wajah dan mengirim ke `POST /api/attendance/verify`.
   Backend mencocokkan descriptor terhadap seluruh karyawan aktif, mencatat
   status masuk/pulang otomatis.
3. **Riwayat**: `GET /api/attendance?date=...&name=...`.

## Menjalankan Backend

```bash
cd backend
python -m venv venv && source venv/bin/activate
pip install -r requirements.txt
cp .env.example .env   # isi SECRET_KEY, dll
python app.py
```

## Menyambungkan Frontend

Prototipe HTML single-file sebelumnya (`sistem-absensi-wajah.html`) berisi
semua markup dan style siap pakai. Untuk pindah ke struktur ini:
1. Salin isi `<style>` ke `frontend/css/style.css`.
2. Salin markup tiap tab (Absen / Daftar Wajah / Riwayat) ke `index.html`.
3. Ganti logika `window.storage.get/set` di prototipe dengan pemanggilan
   fungsi di `js/api.js` (sudah disiapkan: `apiRegisterEmployee`,
   `apiVerifyAttendance`, `apiGetLog`).

## Belum Diimplementasikan (TODO)

- [ ] Proteksi endpoint admin (`employees.py`) dengan `@login_required`
- [ ] Hash password saat membuat admin pertama kali (pakai `generate_password_hash`)
- [ ] Rate limiting di `/api/attendance/verify` untuk cegah brute-force
- [ ] Geofencing (validasi `OFFICE_LAT`/`OFFICE_LNG` di `attendance.py`)
- [ ] Liveness detection yang lebih kuat dari sekadar deteksi kedipan
- [ ] Migrasi database (Flask-Migrate) untuk perubahan skema di masa depan
- [ ] Export laporan absensi ke Excel/PDF
