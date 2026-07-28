async function renderLog(){
  const wrap = document.getElementById('logTableWrap');
  const q = document.getElementById('searchLog').value.trim();

  wrap.innerHTML = '<div class="loading-note">Memuat data...</div>';

  let rows = [];
  try{
    rows = await apiGetLog(q ? { name: q } : {});
  }catch(e){
    wrap.innerHTML = '<div class="empty">Gagal menghubungi backend. Pastikan server Flask sedang jalan.</div>';
    return;
  }

  if(rows.length === 0){
    wrap.innerHTML = '<div class="empty">Belum ada riwayat absensi.</div>';
    return;
  }

  wrap.innerHTML = `
    <table>
      <thead><tr><th>Nama</th><th>Tanggal</th><th>Jam</th><th>Status</th></tr></thead>
      <tbody>
        ${rows.map(r => {
          const dt = new Date(r.timestamp);
          const tgl = dt.toLocaleDateString('id-ID');
          const jam = dt.toLocaleTimeString('id-ID',{hour12:false});
          return `
          <tr>
            <td class="name-cell">${escapeHtml(r.name)}</td>
            <td>${tgl}</td>
            <td>${jam}</td>
            <td><span class="tag ${r.type}">${r.type}</span></td>
          </tr>`;
        }).join('')}
      </tbody>
    </table>
  `;
}

let searchDebounce;
document.getElementById('searchLog').addEventListener('input', ()=>{
  clearTimeout(searchDebounce);
  searchDebounce = setTimeout(renderLog, 300);
});
