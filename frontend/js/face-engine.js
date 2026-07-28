const MODEL_URL = "https://cdn.jsdelivr.net/gh/justadudewhohacks/face-api.js@master/weights";
let modelsReady = false;

async function ensureModels() {
  if (modelsReady) return;
  await Promise.all([
    faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
    faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL),
    faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL),
  ]);
  modelsReady = true;
}

async function startCam(videoEl) {
  const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 480, height: 360 } });
  videoEl.srcObject = stream;
  await new Promise((res) => (videoEl.onloadedmetadata = res));
  return stream;
}

function stopCam(videoEl) {
  if (videoEl.srcObject) {
    videoEl.srcObject.getTracks().forEach((t) => t.stop());
    videoEl.srcObject = null;
  }
}

const detectorOpts = () => new faceapi.TinyFaceDetectorOptions({ inputSize: 224, scoreThreshold: 0.5 });

async function detectFull(videoEl) {
  return faceapi.detectSingleFace(videoEl, detectorOpts()).withFaceLandmarks().withFaceDescriptor();
}

// -- Liveness check dasar (deteksi kedipan) --
function eyeAspectRatio(landmarks) {
  const pos = landmarks.positions;
  const d = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const ear = (pts) => (d(pts[1], pts[5]) + d(pts[2], pts[4])) / (2 * d(pts[0], pts[3]));
  const left = [36, 37, 38, 39, 40, 41].map((i) => pos[i]);
  const right = [42, 43, 44, 45, 46, 47].map((i) => pos[i]);
  return (ear(left) + ear(right)) / 2;
}

async function runLivenessCheck(videoEl, durationMs = 3000) {
  const samples = [];
  const start = performance.now();
  let blinkDetected = false;

  while (performance.now() - start < durationMs) {
    const det = await detectFull(videoEl);
    if (det) {
      samples.push(eyeAspectRatio(det.landmarks));
      const recent = samples.slice(-6);
      if (recent.length > 4 && Math.max(...recent) - Math.min(...recent) > 0.055) {
        blinkDetected = true;
      }
    }
    await new Promise((r) => setTimeout(r, 90));
  }
  return blinkDetected;
}

// NOTE: ini liveness check dasar untuk prototipe/skala kecil, bukan anti-spoofing
// tingkat produksi. Untuk kebutuhan yang lebih serius, pertimbangkan layanan
// liveness detection khusus (mis. AWS Rekognition Liveness, FaceTec, dsb).
