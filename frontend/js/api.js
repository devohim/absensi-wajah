const API_BASE = "http://localhost:5000/api";

async function apiRegisterEmployee(id, name, descriptor) {
  const res = await fetch(`${API_BASE}/employees`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ id, name, descriptor }),
  });
  return res.json();
}

async function apiVerifyAttendance(descriptor, livenessPassed, coords = {}) {
  const res = await fetch(`${API_BASE}/attendance/verify`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      descriptor,
      liveness_passed: livenessPassed,
      latitude: coords.latitude,
      longitude: coords.longitude,
    }),
  });
  return res.json();
}

async function apiGetLog(params = {}) {
  const query = new URLSearchParams(params).toString();
  const res = await fetch(`${API_BASE}/attendance?${query}`);
  return res.json();
}

async function apiListEmployees() {
  const res = await fetch(`${API_BASE}/employees`);
  return res.json();
}

async function apiDeleteEmployee(id) {
  const res = await fetch(`${API_BASE}/employees/${encodeURIComponent(id)}`, { method: "DELETE" });
  return res.json();
}
