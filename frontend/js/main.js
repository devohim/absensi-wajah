// Jam berjalan
function tickClock(){
  const now = new Date();
  document.getElementById('clockDisplay').innerHTML =
    now.toLocaleTimeString('id-ID',{hour12:false}) +
    '<span class="date">'+now.toLocaleDateString('id-ID',{weekday:'long', day:'numeric', month:'long', year:'numeric'})+'</span>';
}
tickClock();
setInterval(tickClock, 1000);

document.getElementById('apiBaseLabel').textContent = API_BASE.replace('/api','');

// Navigasi antar tab
document.querySelectorAll('nav button').forEach(btn=>{
  btn.addEventListener('click', ()=>{
    document.querySelectorAll('nav button').forEach(b=>b.classList.remove('active'));
    document.querySelectorAll('.view').forEach(v=>v.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById('view-'+btn.dataset.view).classList.add('active');

    if(btn.dataset.view === 'riwayat' && typeof renderLog === 'function') renderLog();
    if(btn.dataset.view === 'daftar' && typeof renderRoster === 'function') renderRoster();
    if(btn.dataset.view === 'absen' && typeof checkLocationGate === 'function') checkLocationGate();
  });
});

function escapeHtml(str){
  const d = document.createElement('div');
  d.textContent = str;
  return d.innerHTML;
}