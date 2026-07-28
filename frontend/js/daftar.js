const videoDaftar = document.getElementById('videoDaftar');
const scannerDaftar = document.getElementById('scannerDaftar');
const chipDaftar = document.getElementById('chipDaftar');
const btnStartDaftar = document.getElementById('btnStartDaftar');
const btnCaptureSample = document.getElementById('btnCaptureSample');
const btnSaveEmployee = document.getElementById('btnSaveEmployee');
const resultDaftar = document.getElementById('resultDaftar');
const sampleDots = document.querySelectorAll('#sampleDots .sample-dot');

let capturedDescriptors = [];

btnStartDaftar.addEventListener('click', async ()=>{
  btnStartDaftar.disabled = true;
  chipDaftar.textContent = 'Memuat model...';
  try{
    await ensureModels();
    await startCam(videoDaftar);
    chipDaftar.textContent = 'Kamera aktif';
    btnCaptureSample.disabled = false;
    btnStartDaftar.textContent = 'Kamera Aktif';
  }catch(e){
    chipDaftar.textContent = 'Gagal mengakses kamera';
    btnStartDaftar.disabled = false;
  }
});

btnCaptureSample.addEventListener('click', async ()=>{
  btnCaptureSample.disabled = true;
  chipDaftar.textContent = 'Mengambil sampel...';
  const det = await detectFull(videoDaftar);
  if(!det){
    chipDaftar.textContent = 'Wajah tidak terdeteksi, coba lagi';
    resultDaftar.className = 'result fail';
    resultDaftar.textContent = 'Pastikan wajah terlihat jelas dan pencahayaan cukup.';
    btnCaptureSample.disabled = false;
    return;
  }
  capturedDescriptors.push(Array.from(det.descriptor));
  sampleDots[capturedDescriptors.length-1].classList.add('filled');
  chipDaftar.textContent = capturedDescriptors.length + ' dari 3 sampel diambil';
  resultDaftar.textContent = '';

  if(capturedDescriptors.length >= 3){
    btnCaptureSample.disabled = true;
    btnSaveEmployee.disabled = false;
    chipDaftar.textContent = 'Sampel cukup — simpan karyawan';
  } else {
    btnCaptureSample.disabled = false;
  }
});

btnSaveEmployee.addEventListener('click', async ()=>{
  const nama = document.getElementById('inputNama').value.trim();
  const id = document.getElementById('inputId').value.trim();
  if(!nama || !id){
    resultDaftar.className = 'result fail';
    resultDaftar.textContent = 'Isi nama dan ID karyawan terlebih dahulu.';
    return;
  }

  const len = capturedDescriptors[0].length;
  const avgDescriptor = new Array(len).fill(0);
  capturedDescriptors.forEach(desc=>{
    for(let i=0;i<len;i++) avgDescriptor[i] += desc[i] / capturedDescriptors.length;
  });

  try{
    const res = await apiRegisterEmployee(id, nama, avgDescriptor);

    if(res.error){
      resultDaftar.className = 'result fail';
      resultDaftar.textContent = res.error;
      return;
    }

    resultDaftar.className = 'result ok';
    resultDaftar.innerHTML = 'Karyawan tersimpan:<span class="name">'+escapeHtml(nama)+'</span>';

    document.getElementById('inputNama').value = '';
    document.getElementById('inputId').value = '';
    capturedDescriptors = [];
    sampleDots.forEach(d=>d.classList.remove('filled'));
    btnSaveEmployee.disabled = true;
    btnCaptureSample.disabled = false;
    chipDaftar.textContent = 'Ambil sampel untuk karyawan berikutnya';
    renderRoster();
  }catch(e){
    resultDaftar.className = 'result fail';
    resultDaftar.textContent = 'Tidak bisa menghubungi backend. Pastikan server Flask sedang jalan.';
  }
});

async function renderRoster(){
  const wrap = document.getElementById('rosterList');
  let employees = [];
  try{
    employees = await apiListEmployees();
  }catch(e){
    wrap.innerHTML = '<div class="empty" style="grid-column:1/-1;">Gagal memuat data karyawan dari server.</div>';
    return;
  }

  if(employees.length === 0){
    wrap.innerHTML = '<div class="empty" style="grid-column:1/-1;">Belum ada karyawan terdaftar.</div>';
    return;
  }
  wrap.innerHTML = employees.map(e => `
    <div class="roster-item">
      <div class="rn">${escapeHtml(e.name)}</div>
      <div class="rid">${escapeHtml(e.id)}</div>
      <button data-id="${escapeHtml(e.id)}" class="delEmp">Hapus</button>
    </div>
  `).join('');

  wrap.querySelectorAll('.delEmp').forEach(btn=>{
    btn.addEventListener('click', async ()=>{
      await apiDeleteEmployee(btn.dataset.id);
      renderRoster();
    });
  });
}

renderRoster();
