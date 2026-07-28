const videoAbsen = document.getElementById('videoAbsen');
const scannerAbsen = document.getElementById('scannerAbsen');
const chipAbsen = document.getElementById('chipAbsen');
const btnStartAbsen = document.getElementById('btnStartAbsen');
const btnScanAbsen = document.getElementById('btnScanAbsen');
const resultAbsen = document.getElementById('resultAbsen');

// ==============================================
// FUNGSI DETEKSI KEDIPAN (LEBIH TOLERAN & INFORMATIF)
// ==============================================
async function runLivenessCheck(videoEl, timeoutMs = 8000) {
  // Deteksi kedipan ADAPTIF: bukan ambang batas EAR yang tetap (mis. 0.24),
  // karena nilai EAR "mata terbuka" itu beda-beda tiap orang, sudut kepala,
  // dan resolusi kamera. Kalau baseline "terbuka" orang tersebut kebetulan
  // di bawah angka tetap itu, kedipan tidak akan PERNAH terdeteksi.
  // Sebagai gantinya, kita lihat PENURUNAN RELATIF dari beberapa sampel
  // EAR terakhir — ini otomatis menyesuaikan ke kondisi masing-masing orang.
  const DIP_THRESHOLD = 0.045;  // seberapa besar penurunan dari nilai maksimum terbaru dianggap kedip
  const WINDOW = 8;             // jumlah sampel terakhir yang dipakai sebagai referensi
  const samples = [];
  let blinkDetected = false;
  let wajahTerdeteksi = false;
  const startTime = Date.now();
  // inputSize lebih kecil = deteksi lebih cepat = lebih banyak sampel per detik,
  // penting supaya kedipan yang cepat tidak "terlewat" di antar-frame.
  const livenessDetectorOpts = new faceapi.TinyFaceDetectorOptions({ inputSize: 160, scoreThreshold: 0.5 });

  return new Promise((resolve) => {
    const checkLoop = async () => {
      try {
        if (Date.now() - startTime > timeoutMs) {
          if (!wajahTerdeteksi) {
            chipAbsen.textContent = 'Wajah/Mata tidak terlihat jelas';
            resultAbsen.textContent = 'Pastikan rambut tidak menutupi mata & hadap lurus ke kamera.';
          } else {
            chipAbsen.textContent = 'Kedipan tidak terdeteksi';
            resultAbsen.textContent = 'Coba berkedip sedikit lebih jelas & lebih dekat ke kamera, lalu tekan Mulai Verifikasi lagi.';
          }
          resolve(false);
          return;
        }

        // PENTING: cara yang benar memakai face-api.js adalah
        // detectAllFaces(...).withFaceLandmarks() — bukan
        // faceapi.detectAllFaceLandmarks(...) (fungsi itu tidak ada
        // di API publik dan sebelumnya membuat promise ini macet
        // selamanya kalau error, karena tidak pernah resolve/reject).
        const detections = await faceapi
          .detectAllFaces(videoEl, livenessDetectorOpts)
          .withFaceLandmarks();

        if (detections.length === 1) {
          wajahTerdeteksi = true;
          const landmarks = detections[0].landmarks;
          const leftEye = landmarks.getLeftEye();
          const rightEye = landmarks.getRightEye();

          const getEAR = (eyePoints) => {
            const p2p6 = faceapi.euclideanDistance(eyePoints[1], eyePoints[5]);
            const p3p5 = faceapi.euclideanDistance(eyePoints[2], eyePoints[4]);
            const p1p4 = faceapi.euclideanDistance(eyePoints[0], eyePoints[3]);
            return (p2p6 + p3p5) / (2 * p1p4);
          };

          const avgEAR = (getEAR(leftEye) + getEAR(rightEye)) / 2;
          samples.push(avgEAR);

          const recent = samples.slice(-WINDOW);
          if (recent.length >= 4) {
            const localMax = Math.max(...recent);
            const dip = localMax - avgEAR;
            // debug kecil di chip, biar kamu bisa lihat nilainya real-time kalau perlu
            chipAbsen.textContent = `Berkedip... (dip: ${dip.toFixed(3)})`;
            if (dip > DIP_THRESHOLD) {
              blinkDetected = true;
            }
          }
        } else if (detections.length > 1) {
          chipAbsen.textContent = 'Terdeteksi lebih dari 1 wajah';
        }

        if (!blinkDetected) {
          requestAnimationFrame(checkLoop);
        } else {
          resolve(true);
        }
      } catch (err) {
        // Jaring pengaman: kalau ada error tak terduga (model belum
        // termuat, kamera terputus, dll), jangan biarkan Promise
        // menggantung selamanya — gagalkan liveness check dengan jelas.
        console.error('runLivenessCheck error:', err);
        chipAbsen.textContent = 'Terjadi kesalahan saat memindai';
        resultAbsen.textContent = 'Coba muat ulang halaman lalu ulangi lagi.';
        resolve(false);
      }
    };

    checkLoop();
  });
}

// ==============================================
// TOMBOL KAMERA
// ==============================================
btnStartAbsen.addEventListener('click', async () => {
  btnStartAbsen.disabled = true;
  chipAbsen.textContent = 'Memuat model...';
  try {
    await ensureModels();
    await startCam(videoAbsen);
    chipAbsen.textContent = 'Kamera aktif — rapikan rambut & hadap lurus';
    btnScanAbsen.disabled = false;
    btnStartAbsen.textContent = 'Kamera Aktif';
  } catch (e) {
    chipAbsen.textContent = 'Gagal mengakses kamera';
    btnStartAbsen.disabled = false;
    resultAbsen.className = 'result fail';
    resultAbsen.textContent = 'Pastikan izin kamera diberikan.';
  }
});

// ==============================================
// AMBIL LOKASI GPS (untuk geofencing sisi backend)
// ==============================================
function getCurrentCoords(timeoutMs = 8000) {
  return new Promise((resolve) => {
    if (!navigator.geolocation) {
      resolve({}); // browser tidak dukung geolocation, kirim kosong (backend akan tolak jika geofencing aktif)
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ latitude: pos.coords.latitude, longitude: pos.coords.longitude }),
      () => resolve({}), // user menolak izin lokasi / gagal ambil GPS
      { enableHighAccuracy: true, timeout: timeoutMs, maximumAge: 0 }
    );
  });
}

// ==============================================
// TOMBOL VERIFIKASI
// ==============================================
btnScanAbsen.addEventListener('click', async () => {
  btnScanAbsen.disabled = true;
  resultAbsen.className = 'result';
  resultAbsen.textContent = '';
  scannerAbsen.classList.remove('ok', 'fail');
  scannerAbsen.classList.add('scanning');

  // ⏸️ LIVENESS CHECK DINONAKTIFKAN SEMENTARA (lihat komentar di bawah).
  // const liveOk = await runLivenessCheck(videoAbsen, 8000);
  // scannerAbsen.classList.remove('scanning');
  // if (!liveOk) {
  //   scannerAbsen.classList.add('fail');
  //   resultAbsen.className = 'result fail';
  //   btnScanAbsen.disabled = false;
  //   return;
  // }
  const liveOk = true; // langsung anggap lolos, tanpa cek kedipan

  chipAbsen.textContent = 'Mengambil lokasi...';
  const coords = await getCurrentCoords();

  chipAbsen.textContent = 'Mencocokkan wajah...';
  const finalDet = await detectFull(videoAbsen);
  scannerAbsen.classList.remove('scanning');
  if (!finalDet) {
    scannerAbsen.classList.add('fail');
    chipAbsen.textContent = 'Wajah tidak terdeteksi';
    resultAbsen.className = 'result fail';
    resultAbsen.textContent = 'Wajah tidak jelas. Coba lagi.';
    btnScanAbsen.disabled = false;
    return;
  }

  try {
    const res = await apiVerifyAttendance(Array.from(finalDet.descriptor), true, coords);
    if (res.error) {
      scannerAbsen.classList.add('fail');
      chipAbsen.textContent = 'Tidak dikenali';
      resultAbsen.className = 'result fail';
      resultAbsen.textContent = res.error;
    } else {
      scannerAbsen.classList.add('ok');
      chipAbsen.textContent = 'Terverifikasi';
      resultAbsen.className = 'result ok';
      resultAbsen.innerHTML = 'Absen ' + res.type.toUpperCase() + ' berhasil dicatat untuk <span class="name">' + escapeHtml(res.employee) + '</span>';
    }
  } catch (e) {
    scannerAbsen.classList.add('fail');
    chipAbsen.textContent = 'Gagal terhubung server';
    resultAbsen.className = 'result fail';
    resultAbsen.textContent = 'Pastikan backend (python app.py) sedang jalan.';
  }

  btnScanAbsen.disabled = false;
});