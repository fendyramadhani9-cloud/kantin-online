/**
 * =====================================================================
 * app.js — Main Application Controller & UI Logic
 * Kantin Digital SMK Negeri 1 Banyumas
 * Developer: Dias (PM + Frontend Developer)
 * =====================================================================
 * Seluruh interaksi SPA, rendering dinamis, modal, toast, dan state
 * berjalan mandiri dan terintegrasi dengan api.js (Zero GAS dependencies).
 */

/* =====================================================================
   STATE MANAGEMENT
===================================================================== */
const STATE = {
  token: null,
  role: null,
  profile: null,
  page: 'login',
  params: {},
  cart: [],           // {menuId, namaMenu, harga, qty, kantinId, stok}
  darkMode: false,
  kategoriCache: null,
  authTab: 'siswa',   // 'siswa' | 'kantin' | 'admin'
  authMode: 'masuk',  // 'masuk' | 'daftar' (khusus siswa)
  charts: {}          // Menyimpan instance Chart.js agar tidak terjadi error canvas reuse
};

/* =====================================================================
   UI UTILITIES (Loading, Toast, Modal)
===================================================================== */
function showLoading(v){
  const el = document.getElementById('loading-overlay');
  if (el) el.style.display = v ? 'flex' : 'none';
}

function toast(message, type = 'info'){
  const icons = { success:'check_circle', error:'cancel', warning:'warning', info:'info' };
  const el = document.createElement('div');
  el.className = 'toast ' + type;
  el.innerHTML = `<span class="material-icons">${icons[type]||'info'}</span><span>${message}</span>`;
  const container = document.getElementById('toast-container');
  if (container) container.appendChild(el);
  setTimeout(() => el.remove(), 3500);
}

function openModal(title, bodyHtml, footerHtml){
  closeModal();
  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay';
  overlay.id = 'active-modal';
  overlay.innerHTML = `
    <div class="modal-box">
      <div class="modal-header">
        <h3>${title}</h3>
        <div class="modal-close" onclick="closeModal()"><span class="material-icons">close</span></div>
      </div>
      <div class="modal-body">${bodyHtml}</div>
      ${footerHtml ? `<div class="modal-footer">${footerHtml}</div>` : ''}
    </div>`;
  overlay.addEventListener('click', e => { if (e.target === overlay) closeModal(); });
  document.body.appendChild(overlay);
}

function closeModal(){
  const m = document.getElementById('active-modal');
  if (m) m.remove();
}

function confirmDialog(message, onConfirm){
  openModal('Konfirmasi', `<p style="font-size:13.5px; line-height:1.6;">${message}</p>`, `
    <button class="btn btn-outline btn-sm" onclick="closeModal()">Batal</button>
    <button class="btn btn-danger btn-sm" id="confirm-yes-btn">Ya, Lanjutkan</button>
  `);
  document.getElementById('confirm-yes-btn').onclick = () => { closeModal(); onConfirm(); };
}

/* =====================================================================
   INITIALIZATION & SESSION RESTORE
===================================================================== */
window.addEventListener('load', () => {
  // 1. Pulihkan Dark Mode dari localStorage
  const savedDarkMode = localStorage.getItem('kso_dark_mode') === 'true';
  if (savedDarkMode) {
    STATE.darkMode = true;
    document.body.classList.add('dark');
  }

  // 2. Pulihkan Sesi Login dari localStorage jika ada
  try {
    const savedToken = localStorage.getItem('kso_token');
    const savedRole = localStorage.getItem('kso_role');
    const savedProfile = localStorage.getItem('kso_profile');
    if (savedToken && savedRole && savedProfile) {
      STATE.token = savedToken;
      STATE.role = savedRole;
      STATE.profile = JSON.parse(savedProfile);
      STATE.page = savedRole === 'siswa' ? 'beranda' : 'dashboard';
    }
  } catch (e) {
    console.warn('Gagal memulihkan sesi tersimpan:', e);
  }

  // 3. Animasi Splash Screen
  setTimeout(() => {
    const splash = document.getElementById('splash');
    if (splash) {
      splash.style.opacity = '0';
      setTimeout(() => {
        splash.style.display = 'none';
        const app = document.getElementById('app');
        if (app) app.style.display = 'block';
        renderPage();
      }, 500);
    }
  }, 1000);
});

function navigate(page, params = {}){
  STATE.page = page;
  STATE.params = params;
  renderPage();
  window.scrollTo(0, 0);
}

function renderPage(){
  if (!STATE.token) {
    renderLogin();
    return;
  }
  if (STATE.role === 'siswa') renderSiswaShell();
  else if (STATE.role === 'kantin') renderKantinShell();
  else if (STATE.role === 'admin') renderAdminShell();
}

/* =====================================================================
   FORMATTING HELPERS
===================================================================== */
function rupiah(n){ return 'Rp' + Number(n||0).toLocaleString('id-ID'); }

function tanggalIndo(iso){
  if (!iso) return '-';
  const d = new Date(iso);
  const pad = x => String(x).padStart(2, '0');
  return `${pad(d.getDate())}/${pad(d.getMonth()+1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function statusBadgeClass(status){
  if (status === 'Selesai' || status === 'Lunas') return 'badge-green';
  if (status === 'Dibatalkan' || status === 'Gagal' || status === 'Habis') return 'badge-red';
  if (status === 'Siap Diambil') return 'badge-blue';
  return 'badge-orange';
}

function escapeStr(s){ return String(s||'').replace(/'/g, "\\'").replace(/"/g, '&quot;'); }

/* =====================================================================
   AUTHENTICATION VIEW (Login Siswa, Register Siswa, Kantin, Admin)
===================================================================== */
function renderLogin(){
  const app = document.getElementById('app');
  const tab = STATE.authTab;
  app.innerHTML = `
  <div class="auth-wrap">
    <div class="auth-box">
      <div class="auth-logo">
        <div class="material-icons">restaurant_menu</div>
        <h1>Kantin <span>Digital</span></h1>
        <p>SMK Negeri 1 Banyumas</p>
        <p style="color:var(--primary); font-weight:600; margin-top:4px;">Praktis, Cepat, Tanpa Antri</p>
      </div>
      <div class="card">
        <div class="role-tabs">
          <div class="role-tab ${tab==='siswa'?'active':''}" onclick="switchAuthTab('siswa')">Siswa</div>
          <div class="role-tab ${tab==='kantin'?'active':''}" onclick="switchAuthTab('kantin')">Kantin</div>
          <div class="role-tab ${tab==='admin'?'active':''}" onclick="switchAuthTab('admin')">Admin</div>
        </div>
        <div id="auth-form-container"></div>
      </div>
      <div class="auth-footer-note">
        <span class="material-icons">lock</span> Akun aman &nbsp;•&nbsp; SMK Negeri 1 Banyumas
      </div>
    </div>
  </div>`;
  renderAuthForm();
}

function switchAuthTab(tab){
  STATE.authTab = tab;
  STATE.authMode = 'masuk';
  renderLogin();
}

function switchAuthMode(mode){
  STATE.authMode = mode;
  renderAuthForm();
}

function renderAuthForm(){
  const c = document.getElementById('auth-form-container');
  if (STATE.authTab === 'siswa') {
    const isDaftar = STATE.authMode === 'daftar';
    c.innerHTML = `
      <div class="auth-subtabs">
        <div class="auth-subtab ${!isDaftar?'active':''}" onclick="switchAuthMode('masuk')">Masuk</div>
        <div class="auth-subtab ${isDaftar?'active':''}" onclick="switchAuthMode('daftar')">Daftar Akun Baru</div>
      </div>
      <h3 style="font-size:16px; margin-bottom:4px;">${isDaftar?'Pendaftaran Siswa Baru':'Masuk Akun Siswa'}</h3>
      <p class="text-muted text-sm mb-16">${isDaftar?'Lengkapi identitas untuk membuat akun':'Gunakan email sekolah untuk masuk'}</p>

      ${isDaftar ? `
        <div class="input-group"><label>Nama Lengkap</label>
          <div class="input-wrap"><span class="material-icons">badge</span><input id="f-nama" placeholder="cth: Budi Santoso"></div></div>
      ` : ''}

      <div class="input-group"><label>Email Sekolah</label>
        <div class="input-wrap"><span class="material-icons">mail</span><input id="f-email" placeholder="nama@smkn1bms.sch.id"></div></div>

      <div class="input-group"><label>Password</label>
        <div class="input-wrap"><span class="material-icons">lock</span><input type="password" id="f-password" placeholder="Minimal 8 karakter">
        <span class="material-icons toggle-eye" onclick="togglePw('f-password')">visibility</span></div></div>

      ${isDaftar ? `
        <div class="input-group"><label>Kelas</label>
          <div class="input-wrap"><span class="material-icons">school</span><input id="f-kelas" placeholder="cth: X RPL 1"></div></div>
      ` : ''}

      <button class="btn btn-primary btn-block" style="margin-top:6px;" onclick="${isDaftar?'doRegisterSiswa()':'doLoginSiswa()'}">
        ${isDaftar?'Daftar Sekarang':'Masuk'} <span class="material-icons">arrow_forward</span>
      </button>

      <p class="text-muted text-sm" style="text-align:center; margin-top:14px;">
        ${isDaftar ? 'Sudah punya akun? <span class="link-btn" onclick="switchAuthMode(\'masuk\')">Masuk di sini</span>'
                   : 'Belum punya akun? <span class="link-btn" onclick="switchAuthMode(\'daftar\')">Daftar di sini</span>'}
      </p>
    `;
  } else if (STATE.authTab === 'kantin') {
    c.innerHTML = `
      <h3 style="font-size:16px; margin-bottom:4px;">Portal Pemilik Kantin</h3>
      <p class="text-muted text-sm mb-16">Silakan masuk menggunakan akun kantin</p>
      <div class="input-group"><label>Username Kantin</label>
        <div class="input-wrap"><span class="material-icons">storefront</span><input id="f-username" placeholder="Username kantin"></div></div>
      <div class="input-group"><label>Password</label>
        <div class="input-wrap"><span class="material-icons">lock</span><input type="password" id="f-password" placeholder="Masukkan password">
        <span class="material-icons toggle-eye" onclick="togglePw('f-password')">visibility</span></div></div>
      <button class="btn btn-primary btn-block" onclick="doLoginKantin()">Masuk Kantin <span class="material-icons">arrow_forward</span></button>
      <p class="text-muted text-sm" style="text-align:center; margin-top:12px;">Akun kantin dibuat dan dikelola oleh Admin Sekolah.</p>
    `;
  } else {
    c.innerHTML = `
      <h3 style="font-size:16px; margin-bottom:4px;">Portal Administrator</h3>
      <p class="text-muted text-sm mb-16">Masuk untuk mengelola seluruh sistem</p>
      <div class="input-group"><label>Username / Email Admin</label>
        <div class="input-wrap"><span class="material-icons">admin_panel_settings</span><input id="f-username" placeholder="Username atau email admin"></div></div>
      <div class="input-group"><label>Password</label>
        <div class="input-wrap"><span class="material-icons">lock</span><input type="password" id="f-password" placeholder="Masukkan password">
        <span class="material-icons toggle-eye" onclick="togglePw('f-password')">visibility</span></div></div>
      <button class="btn btn-primary btn-block" onclick="doLoginAdmin()">Masuk Admin <span class="material-icons">arrow_forward</span></button>
    `;
  }
}

function togglePw(id){
  const i = document.getElementById(id);
  if (i) i.type = i.type === 'password' ? 'text' : 'password';
}

function doLoginSiswa(){
  const email = (document.getElementById('f-email')?.value || '').trim();
  const password = document.getElementById('f-password')?.value || '';
  if (!email || !password) {
    toast('Harap isi email dan password', 'warning');
    return;
  }
  call('loginSiswa', email, password).then(res => {
    if (res.success) onLoginSuccess(res.data);
    else toast(res.message, 'error');
  }).catch(e => toast('Gagal terhubung: ' + e.message, 'error'));
}

function doRegisterSiswa(){
  const nama = (document.getElementById('f-nama')?.value || '').trim();
  const email = (document.getElementById('f-email')?.value || '').trim();
  const password = document.getElementById('f-password')?.value || '';
  const kelas = (document.getElementById('f-kelas')?.value || '').trim();

  if (!nama || !email || !password || !kelas) {
    toast('Seluruh kolom pendaftaran wajib diisi', 'warning');
    return;
  }
  call('registerSiswa', nama, email, password, kelas).then(res => {
    if (res.success) {
      toast(res.message || 'Pendaftaran berhasil! Silakan masuk.', 'success');
      switchAuthMode('masuk');
    } else {
      toast(res.message, 'error');
    }
  }).catch(e => toast('Gagal mendaftar: ' + e.message, 'error'));
}

function doLoginKantin(){
  const username = (document.getElementById('f-username')?.value || '').trim();
  const password = document.getElementById('f-password')?.value || '';
  if (!username || !password) {
    toast('Harap isi username dan password', 'warning');
    return;
  }
  call('loginKantin', username, password).then(res => {
    if (res.success) onLoginSuccess(res.data);
    else toast(res.message, 'error');
  }).catch(e => toast('Gagal masuk kantin: ' + e.message, 'error'));
}

function doLoginAdmin(){
  const username = (document.getElementById('f-username')?.value || '').trim();
  const password = document.getElementById('f-password')?.value || '';
  if (!username || !password) {
    toast('Harap isi username dan password', 'warning');
    return;
  }
  call('loginAdmin', username, password).then(res => {
    if (res.success) onLoginSuccess(res.data);
    else toast(res.message, 'error');
  }).catch(e => toast('Gagal masuk admin: ' + e.message, 'error'));
}

function onLoginSuccess(data){
  STATE.token = data.token;
  STATE.role = data.profile.role;
  STATE.profile = data.profile;

  // Simpan ke localStorage agar sesi bertahan saat di-refresh
  localStorage.setItem('kso_token', data.token);
  localStorage.setItem('kso_role', data.profile.role);
  localStorage.setItem('kso_profile', JSON.stringify(data.profile));

  toast('Selamat datang, ' + data.profile.nama + '!', 'success');
  navigate(STATE.role === 'siswa' ? 'beranda' : 'dashboard');
}

function doLogout(){
  confirmDialog('Apakah Anda yakin ingin keluar dari aplikasi?', () => {
    call('logout', STATE.token).finally(() => {
      STATE.token = null;
      STATE.role = null;
      STATE.profile = null;
      STATE.cart = [];
      localStorage.removeItem('kso_token');
      localStorage.removeItem('kso_role');
      localStorage.removeItem('kso_profile');
      navigate('login');
      toast('Anda telah keluar dari aplikasi', 'info');
    });
  });
}

/* =====================================================================
   SISWA SHELL & APPLICATION PAGES
===================================================================== */
const SISWA_NAV = [
  { key: 'beranda', label: 'Beranda', icon: 'storefront' },
  { key: 'favorit', label: 'Favorit', icon: 'favorite' },
  { key: 'riwayat', label: 'Riwayat', icon: 'receipt_long' },
  { key: 'notifikasi', label: 'Notifikasi', icon: 'notifications' },
  { key: 'profil', label: 'Profil', icon: 'person' },
];

function renderSiswaShell(){
  const app = document.getElementById('app');
  app.innerHTML = `
  <div class="app-shell">
    <div class="sidebar">
      <div class="sidebar-brand"><span class="material-icons">restaurant_menu</span><b>Kantin <span>Digital</span></b></div>
      ${SISWA_NAV.map(n => `<div class="nav-item ${STATE.page===n.key?'active':''}" onclick="navigate('${n.key}')"><span class="material-icons">${n.icon}</span>${n.label}</div>`).join('')}
      <div style="flex:1"></div>
      <div class="nav-item ${STATE.page==='faq'?'active':''}" onclick="navigate('faq')"><span class="material-icons">help_outline</span>Bantuan (FAQ)</div>
      <div class="nav-item ${STATE.page==='pengaturan'?'active':''}" onclick="navigate('pengaturan')"><span class="material-icons">settings</span>Pengaturan</div>
      <div class="nav-item" onclick="doLogout()"><span class="material-icons">logout</span>Keluar</div>
    </div>
    <div class="main-area">
      <div class="topbar">
        <h2>${siswaPageTitle()}</h2>
        <div class="topbar-actions">
          <div class="icon-btn" onclick="navigate('keranjang')" title="Keranjang Belanja">
            <span class="material-icons">shopping_cart</span>
            ${STATE.cart.length ? '<div class="badge-dot"></div>' : ''}
          </div>
          <div class="icon-btn" onclick="navigate('notifikasi')" title="Notifikasi">
            <span class="material-icons">notifications</span>
          </div>
        </div>
      </div>
      <div class="content-area" id="content-area"></div>
    </div>
  </div>
  <div class="bottom-nav">
    <div class="bottom-nav-inner">
      ${SISWA_NAV.map(n => `<div class="bn-item ${STATE.page===n.key?'active':''}" onclick="navigate('${n.key}')"><span class="material-icons">${n.icon}</span>${n.label}</div>`).join('')}
    </div>
  </div>`;
  renderSiswaContent();
}

function siswaPageTitle(){
  const map = {
    beranda: 'Dashboard Siswa',
    favorit: 'Menu Favorit',
    riwayat: 'Riwayat Transaksi',
    notifikasi: 'Notifikasi',
    profil: 'Profil Saya',
    menuKantin: 'Katalog Menu Kantin',
    keranjang: 'Keranjang Belanja',
    checkout: 'Checkout Pesanan',
    pembayaran: 'Pembayaran Pesanan',
    detailRiwayat: 'Detail Transaksi',
    faq: 'Bantuan (FAQ)',
    pengaturan: 'Pengaturan Akun'
  };
  return map[STATE.page] || 'Kantin Digital';
}

function renderSiswaContent(){
  const c = document.getElementById('content-area');
  c.innerHTML = `<div class="skeleton" style="height:120px; margin-bottom:14px;"></div><div class="skeleton" style="height:60px;"></div>`;
  const routes = {
    beranda: renderBerandaSiswa,
    favorit: renderFavoritSiswa,
    riwayat: renderRiwayatSiswa,
    notifikasi: renderNotifikasiPage,
    profil: renderProfilSiswa,
    menuKantin: renderMenuKantinPage,
    keranjang: renderKeranjangPage,
    checkout: renderCheckoutPage,
    pembayaran: renderPembayaranPage,
    detailRiwayat: renderDetailRiwayatPage,
    faq: renderFAQPage,
    pengaturan: renderPengaturanPage
  };
  (routes[STATE.page] || renderBerandaSiswa)(c);
}

/* ---------- 6. DASHBOARD SISWA & 7. DAFTAR KANTIN ---------- */
function renderBerandaSiswa(c){
  call('getDaftarKantin', STATE.token, '').then(res => {
    if (!res.success) { toast(res.message, 'error'); return; }
    const firstName = (STATE.profile?.nama || 'Siswa').split(' ')[0];
    const totalFav = (STATE.kategoriCache || []).length;

    c.innerHTML = `
      <div class="card mb-24" style="background:linear-gradient(135deg,var(--primary),var(--primary-dark)); color:#fff;">
        <h3 style="font-size:18px;">Halo, ${firstName} 👋</h3>
        <p style="font-size:12.5px; opacity:.92; margin-top:4px;">Selamat datang di Kantin Digital SMK Negeri 1 Banyumas. Mau pesan apa hari ini?</p>
      </div>

      <!-- Quick Dashboard Stats for Siswa -->
      <div class="grid grid-3 mb-24">
        <div class="card stat-card stat-card-link" onclick="navigate('riwayat')">
          <div class="stat-icon"><span class="material-icons">receipt_long</span></div>
          <div><h3>Riwayat</h3><p>Cek status pesanan</p></div>
        </div>
        <div class="card stat-card stat-card-link" onclick="navigate('favorit')">
          <div class="stat-icon"><span class="material-icons">favorite</span></div>
          <div><h3>Favorit</h3><p>Menu yang disukai</p></div>
        </div>
        <div class="card stat-card stat-card-link" onclick="navigate('keranjang')">
          <div class="stat-icon"><span class="material-icons">shopping_cart</span></div>
          <div><h3>${STATE.cart.length} Item</h3><p>Keranjang belanja</p></div>
        </div>
      </div>

      <div class="flex-between mb-8">
        <div class="section-title" style="margin-bottom:0;">Pilih Kantin Sekolah</div>
        <span class="text-muted text-sm">${res.data.length} Kantin Buka</span>
      </div>

      <div class="search-bar">
        <div class="input-wrap">
          <span class="material-icons">search</span>
          <input id="search-kantin" placeholder="Cari nama kantin favoritmu..." oninput="searchKantin(this.value)">
        </div>
      </div>

      <div class="grid grid-2" id="kantin-list"></div>
    `;
    renderKantinList(res.data);
  }).catch(e => toast(e.message, 'error'));
}

function renderKantinList(list){
  const el = document.getElementById('kantin-list');
  if (!el) return;
  if (!list.length) {
    el.innerHTML = emptyState('storefront', 'Kantin yang dicari tidak ditemukan');
    return;
  }
  el.innerHTML = list.map(k => `
    <div class="kantin-card" onclick="openMenuKantin('${k.ID}','${escapeStr(k.NamaKantin)}')">
      <div class="thumb">
        ${k.FotoURL ? `<img src="${k.FotoURL}" alt="${k.NamaKantin}" style="width:100%;height:100%;object-fit:cover;border-radius:16px;">` : '<span class="material-icons">storefront</span>'}
      </div>
      <div>
        <h4>${k.NamaKantin}</h4>
        <p>${(k.Deskripsi || 'Menyediakan aneka menu lezat dan higienis').slice(0, 60)}${(k.Deskripsi||'').length > 60 ? '...' : ''}</p>
        <span class="badge badge-green" style="margin-top:6px;">Buka</span>
      </div>
    </div>`).join('');
}

function searchKantin(q){
  call('getDaftarKantin', STATE.token, q).then(res => {
    if (res.success) renderKantinList(res.data);
  });
}

function openMenuKantin(id, nama){
  navigate('menuKantin', { kantinId: id, kantinNama: nama, kategoriId: '', search: '', sortBy: '', page: 1 });
}

/* ---------- 8. DAFTAR MENU & 9. KATEGORI MENU ---------- */
function renderMenuKantinPage(c){
  call('getKategoriList', STATE.token).then(catRes => {
    STATE.kategoriCache = catRes.success ? catRes.data : [];
    loadMenuKantin(c);
  });
}

function loadMenuKantin(c){
  const p = STATE.params;
  call('getMenuByKantin', STATE.token, p.kantinId, p.search, p.kategoriId, p.sortBy, p.page || 1, 8).then(res => {
    if (!res.success) { toast(res.message, 'error'); return; }
    const kategori = STATE.kategoriCache || [];
    c.innerHTML = `
      <div class="flex-between mb-16">
        <div>
          <h3 style="font-size:16px;">${p.kantinNama}</h3>
          <p class="text-muted text-sm">${res.data.totalItems} menu tersedia</p>
        </div>
        <button class="btn btn-outline btn-sm" onclick="navigate('beranda')">
          <span class="material-icons" style="font-size:16px;">arrow_back</span>Pilih Kantin Lain
        </button>
      </div>

      <div class="search-bar">
        <div class="input-wrap">
          <span class="material-icons">search</span>
          <input id="search-menu" placeholder="Cari makanan / minuman..." value="${p.search||''}" oninput="updateMenuFilter('search', this.value)">
        </div>
        <div class="input-wrap no-icon" style="max-width:160px;">
          <select onchange="updateMenuFilter('sortBy', this.value)">
            <option value="">Urutkan</option>
            <option value="harga_asc" ${p.sortBy==='harga_asc'?'selected':''}>Harga Terendah</option>
            <option value="harga_desc" ${p.sortBy==='harga_desc'?'selected':''}>Harga Tertinggi</option>
            <option value="nama" ${p.sortBy==='nama'?'selected':''}>Nama A-Z</option>
          </select>
        </div>
      </div>

      <!-- Kategori Filter Pills -->
      <div class="tabs-line">
        <div class="tab-pill ${!p.kategoriId?'active':''}" onclick="updateMenuFilter('kategoriId','')">Semua Kategori</div>
        ${kategori.map(k => `<div class="tab-pill ${p.kategoriId===k.ID?'active':''}" onclick="updateMenuFilter('kategoriId','${k.ID}')">${k.NamaKategori}</div>`).join('')}
      </div>

      <!-- Menu Grid -->
      <div class="grid grid-3" id="menu-grid"></div>
      <div class="pagination" id="menu-pagination"></div>

      <!-- Floating Cart Button -->
      ${STATE.cart.length ? `
        <div class="cart-fab" onclick="navigate('keranjang')">
          <span class="material-icons">shopping_cart</span>
          ${STATE.cart.length} item • ${rupiah(cartTotal())}
        </div>
      ` : ''}
    `;
    renderMenuGrid(res.data.items);
    renderPagination('menu-pagination', res.data.page, res.data.totalPages, pg => updateMenuFilter('page', pg));
  }).catch(e => toast(e.message, 'error'));
}

function updateMenuFilter(key, val){
  STATE.params[key] = val;
  if (key !== 'page') STATE.params.page = 1;
  loadMenuKantin(document.getElementById('content-area'));
}

function renderMenuGrid(items){
  const el = document.getElementById('menu-grid');
  if (!el) return;
  if (!items.length) {
    el.innerHTML = emptyState('ramen_dining', 'Menu tidak ditemukan');
    return;
  }
  el.innerHTML = items.map(m => {
    const inCart = STATE.cart.find(i => i.menuId === m.ID);
    return `
    <div class="menu-card">
      <div class="thumb" onclick='openDetailMenu("${m.ID}")' style="cursor:pointer;">
        ${m.FotoURL ? `<img src="${m.FotoURL}" alt="${m.NamaMenu}" onerror="this.style.display='none'">` : '<span class="material-icons">ramen_dining</span>'}
        <div class="fav-btn" onclick="event.stopPropagation(); doToggleFavorit('${m.ID}')" title="Favorit">
          <span class="material-icons" style="font-size:17px; color:var(--primary);">favorite_border</span>
        </div>
      </div>
      <div class="body">
        <div>
          <h4>${m.NamaMenu}</h4>
          <div class="price">${rupiah(m.Harga)}</div>
          <div class="stok">Stok: ${m.Stok}</div>
        </div>
        <div class="qty-row">
          ${inCart ? `
            <div class="qty-control" style="width:100%; justify-content:space-between;">
              <button onclick="changeCartQty('${m.ID}',-1)">-</button>
              <b>${inCart.qty}</b>
              <button onclick="changeCartQty('${m.ID}',1)">+</button>
            </div>
          ` : `
            <button class="btn btn-primary btn-sm btn-block" onclick='addToCart(${JSON.stringify(m)})'>
              + Keranjang
            </button>
          `}
        </div>
      </div>
    </div>`;
  }).join('');
}

/* ---------- 10. DETAIL MENU MODAL ---------- */
function openDetailMenu(menuId){
  call('getDetailMenu', STATE.token, menuId).then(res => {
    if (!res.success) { toast(res.message, 'error'); return; }
    const m = res.data;
    openModal(m.NamaMenu, `
      <div style="height:160px; background:var(--gray-soft); border-radius:14px; display:flex; align-items:center; justify-content:center; margin-bottom:14px; overflow:hidden;">
        ${m.FotoURL ? `<img src="${m.FotoURL}" alt="${m.NamaMenu}" style="width:100%;height:100%;object-fit:cover;">` : '<span class="material-icons" style="font-size:48px;color:var(--text-muted);">ramen_dining</span>'}
      </div>
      <p style="font-size:22px; font-weight:700; color:var(--primary-dark);">${rupiah(m.Harga)}</p>
      <p class="text-muted text-sm mb-16">Stok tersisa: <b>${m.Stok}</b> porsi</p>
      <div class="section-title">Deskripsi</div>
      <p class="text-sm" style="line-height:1.6;">${m.Deskripsi || 'Menu lezat pilihan buatan kantin sekolah.'}</p>
    `, `
      <button class="btn btn-outline" onclick="closeModal()">Tutup</button>
      <button class="btn btn-primary" onclick='addToCart(${JSON.stringify(m)}); closeModal();'>
        <span class="material-icons">shopping_cart</span> Tambah ke Keranjang
      </button>
    `);
  });
}

/* ---------- 11. KERANJANG (CART) ---------- */
function cartTotal(){ return STATE.cart.reduce((s, i) => s + (i.harga * i.qty), 0); }

function addToCart(menu){
  if (STATE.cart.length && STATE.cart[0].kantinId !== menu.KantinID) {
    confirmDialog('Keranjang Anda saat ini berisi menu dari kantin lain. Ganti isi keranjang dengan menu dari kantin ini?', () => {
      STATE.cart = [{
        menuId: menu.ID,
        namaMenu: menu.NamaMenu,
        harga: Number(menu.Harga),
        qty: 1,
        kantinId: menu.KantinID,
        stok: Number(menu.Stok)
      }];
      toast('Keranjang diperbarui', 'success');
      renderSiswaShell();
    });
    return;
  }
  const existing = STATE.cart.find(i => i.menuId === menu.ID);
  if (existing) {
    if (existing.qty + 1 > existing.stok) {
      toast('Jumlah melebihi stok yang tersedia', 'warning');
      return;
    }
    existing.qty += 1;
  } else {
    STATE.cart.push({
      menuId: menu.ID,
      namaMenu: menu.NamaMenu,
      harga: Number(menu.Harga),
      qty: 1,
      kantinId: menu.KantinID,
      stok: Number(menu.Stok)
    });
  }
  toast(`"${menu.NamaMenu}" ditambahkan ke keranjang`, 'success');
  renderSiswaShell();
}

function changeCartQty(menuId, delta){
  const item = STATE.cart.find(i => i.menuId === menuId);
  if (!item) return;
  item.qty += delta;
  if (item.qty > item.stok) {
    item.qty = item.stok;
    toast('Stok menu ini tidak mencukupi', 'warning');
  }
  if (item.qty <= 0) {
    STATE.cart = STATE.cart.filter(i => i.menuId !== menuId);
  }
  renderSiswaShell();
}

function renderKeranjangPage(c){
  if (!STATE.cart.length) {
    c.innerHTML = `
      ${emptyState('shopping_cart', 'Keranjang belanja Anda masih kosong')}
      <div style="text-align:center; margin-top:16px;">
        <button class="btn btn-primary" onclick="navigate('beranda')">
          <span class="material-icons">storefront</span> Mulai Pesan Makanan
        </button>
      </div>`;
    return;
  }
  c.innerHTML = `
    <div class="card mb-16">
      <div class="section-title">Item Pesanan</div>
      ${STATE.cart.map(i => `
        <div class="flex-between" style="padding:12px 0; border-bottom:1px solid var(--border);">
          <div>
            <h4 style="font-size:14px; font-weight:600;">${i.namaMenu}</h4>
            <p class="text-muted text-sm">${rupiah(i.harga)} x ${i.qty}</p>
          </div>
          <div class="qty-control">
            <button onclick="changeCartQty('${i.menuId}', -1)">-</button>
            <b>${i.qty}</b>
            <button onclick="changeCartQty('${i.menuId}', 1)">+</button>
          </div>
        </div>
      `).join('')}
      <div class="flex-between" style="padding-top:16px;">
        <span style="font-weight:600;">Total Biaya</span>
        <b style="color:var(--primary-dark); font-size:18px;">${rupiah(cartTotal())}</b>
      </div>
    </div>
    <div class="flex-between" style="gap:12px;">
      <button class="btn btn-outline" style="flex:1; justify-content:center;" onclick="navigate('beranda')">Tambah Menu Lain</button>
      <button class="btn btn-primary" style="flex:1; justify-content:center;" onclick="navigate('checkout')">Lanjut Checkout</button>
    </div>
  `;
}

/* ---------- 12. CHECKOUT & 13. PEMBAYARAN ---------- */
let selectedPayMethod = 'QRIS';

function renderCheckoutPage(c){
  if (!STATE.cart.length) {
    navigate('keranjang');
    return;
  }
  c.innerHTML = `
    <div class="step-row">
      <div class="step-dot active">1</div><div class="step-line"></div>
      <div class="step-dot active">2</div><div class="step-line"></div>
      <div class="step-dot">3</div>
    </div>
    <div class="card mb-16">
      <div class="section-title">Ringkasan Pesanan</div>
      ${STATE.cart.map(i => `
        <div class="flex-between text-sm" style="padding:6px 0;">
          <span>${i.namaMenu} × ${i.qty}</span>
          <span>${rupiah(i.harga * i.qty)}</span>
        </div>
      `).join('')}
      <hr class="sep">
      <div class="flex-between">
        <b>Total Pembayaran</b>
        <b style="color:var(--primary-dark); font-size:16px;">${rupiah(cartTotal())}</b>
      </div>
    </div>

    <div class="card mb-16">
      <div class="section-title">Metode Pembayaran</div>
      <div class="grid grid-2">
        <div class="tab-pill ${selectedPayMethod==='QRIS'?'active':''}" id="pay-qris" onclick="selectPayMethod('QRIS')" style="text-align:center; padding:16px;">
          <span class="material-icons" style="font-size:24px;">qr_code_2</span><br>QRIS (Instan)
        </div>
        <div class="tab-pill ${selectedPayMethod==='Tunai'?'active':''}" id="pay-tunai" onclick="selectPayMethod('Tunai')" style="text-align:center; padding:16px;">
          <span class="material-icons" style="font-size:24px;">payments</span><br>Tunai di Kantin
        </div>
      </div>
      <p class="text-muted text-sm" style="margin-top:10px;">
        ${selectedPayMethod === 'QRIS' ? '• Scan QRIS langsung dari smartphone Anda (Simulasi pembelajaran).' : '• Bayar langsung saat mengambil makanan di etalase kantin.'}
      </p>
    </div>

    <button class="btn btn-primary btn-block" onclick="submitCheckout()">
      Konfirmasi & Buat Pesanan
    </button>
  `;
}

function selectPayMethod(m){
  selectedPayMethod = m;
  document.getElementById('pay-qris')?.classList.toggle('active', m === 'QRIS');
  document.getElementById('pay-tunai')?.classList.toggle('active', m === 'Tunai');
}

function submitCheckout(){
  if (!STATE.cart.length) return;
  const kantinId = STATE.cart[0].kantinId;
  const items = STATE.cart.map(i => ({ menuId: i.menuId, qty: i.qty }));

  call('checkoutPesanan', STATE.token, kantinId, items, selectedPayMethod).then(res => {
    if (!res.success) { toast(res.message, 'error'); return; }
    STATE.cart = [];
    toast('Pesanan berhasil dibuat!', 'success');
    if (res.data.metodeBayar === 'QRIS') {
      navigate('pembayaran', { pesananId: res.data.pesananId });
    } else {
      navigate('detailRiwayat', { pesananId: res.data.pesananId });
    }
  }).catch(e => toast(e.message, 'error'));
}

function renderPembayaranPage(c){
  const pesananId = STATE.params.pesananId;
  call('getQrisPesanan', STATE.token, pesananId).then(res => {
    if (!res.success) {
      toast(res.message, 'error');
      navigate('riwayat');
      return;
    }
    c.innerHTML = `
      <div class="step-row">
        <div class="step-dot active">1</div><div class="step-line"></div>
        <div class="step-dot active">2</div><div class="step-line"></div>
        <div class="step-dot active">3</div>
      </div>
      <div class="card" style="text-align:center; max-width:400px; margin:0 auto;">
        <h3 style="font-size:16px;">Scan QRIS Pembayaran</h3>
        <p class="text-muted text-sm mb-16">ID Pesanan: <b>${pesananId}</b></p>
        <div id="qr-canvas" style="display:flex; justify-content:center; margin:10px 0 16px;"></div>
        <h2 style="color:var(--primary-dark); font-size:24px; margin-bottom:4px;">${rupiah(res.data.Jumlah)}</h2>
        <p class="text-muted text-sm mb-16">Berlaku sampai: ${tanggalIndo(res.data.ExpiredAt)}</p>
        <button class="btn btn-primary btn-block" onclick="claimSudahBayar('${pesananId}')">
          <span class="material-icons">check_circle</span> Saya Sudah Bayar
        </button>
        <button class="btn btn-outline btn-block" style="margin-top:8px;" onclick="navigate('detailRiwayat', {pesananId})">
          Cek Status Pesanan
        </button>
      </div>`;

    const canvasEl = document.getElementById('qr-canvas');
    if (canvasEl) {
      canvasEl.innerHTML = '';
      new QRCode(canvasEl, { text: res.data.QRString, width: 190, height: 190, colorDark: '#232323' });
    }
  });
}

function claimSudahBayar(pesananId){
  call('konfirmasiSudahBayarQris', STATE.token, pesananId).then(res => {
    toast(res.message || 'Konfirmasi pembayaran berhasil!', 'success');
    navigate('detailRiwayat', { pesananId });
  }).catch(e => toast(e.message, 'error'));
}

/* ---------- 13. RIWAYAT TRANSAKSI & STATUS PESANAN ---------- */
function renderRiwayatSiswa(c){
  const page = STATE.params.page || 1;
  call('getRiwayatSiswa', STATE.token, page, 10).then(res => {
    if (!res.success) { toast(res.message, 'error'); return; }
    if (!res.data.items.length) {
      c.innerHTML = emptyState('receipt_long', 'Belum ada transaksi pesanan');
      return;
    }
    c.innerHTML = `
      <div id="riwayat-list"></div>
      <div class="pagination" id="riwayat-pagination"></div>
    `;
    document.getElementById('riwayat-list').innerHTML = res.data.items.map(p => `
      <div class="card mb-16" style="cursor:pointer;" onclick="navigate('detailRiwayat', {pesananId:'${p.ID}'})">
        <div class="flex-between mb-8">
          <b>${p.NamaKantin || 'Kantin Sekolah'}</b>
          <span class="badge ${statusBadgeClass(p.StatusPesanan)}">${p.StatusPesanan}</span>
        </div>
        <div class="flex-between text-sm text-muted">
          <span>${tanggalIndo(p.CreatedAt)}</span>
          <span>Metode: ${p.MetodeBayar}</span>
        </div>
        <div class="flex-between" style="margin-top:10px;">
          <span class="text-sm">ID: <b>${p.ID}</b></span>
          <b style="color:var(--primary-dark); font-size:15px;">${rupiah(p.TotalHarga)}</b>
        </div>
      </div>
    `).join('');

    renderPagination('riwayat-pagination', res.data.page, res.data.totalPages, pg => {
      STATE.params.page = pg;
      renderRiwayatSiswa(c);
    });
  });
}

function renderDetailRiwayatPage(c){
  const pesananId = STATE.params.pesananId;
  call('getDetailPesanan', STATE.token, pesananId).then(res => {
    if (!res.success) { toast(res.message, 'error'); return; }
    const { pesanan, items = [], namaKantin } = res.data;
    c.innerHTML = `
      <div class="flex-between mb-16">
        <button class="btn btn-outline btn-sm" onclick="navigate('riwayat')">
          <span class="material-icons" style="font-size:16px;">arrow_back</span> Kembali ke Riwayat
        </button>
        <span class="badge ${statusBadgeClass(pesanan.StatusPesanan)}">${pesanan.StatusPesanan}</span>
      </div>

      <div class="card mb-16">
        <h3 style="font-size:15px; margin-bottom:4px;">${namaKantin}</h3>
        <p class="text-muted text-sm">ID Pesanan: <b>${pesanan.ID}</b></p>
        <p class="text-muted text-sm">Waktu: ${tanggalIndo(pesanan.CreatedAt)}</p>
      </div>

      <div class="card mb-16">
        <div class="section-title">Daftar Menu</div>
        ${items.map(i => `
          <div class="flex-between text-sm" style="padding:6px 0;">
            <span>${i.NamaMenu} × ${i.Qty}</span>
            <span>${rupiah(i.Subtotal)}</span>
          </div>
        `).join('')}
        <hr class="sep">
        <div class="flex-between">
          <b>Total Harga</b>
          <b style="color:var(--primary-dark); font-size:16px;">${rupiah(pesanan.TotalHarga)}</b>
        </div>
      </div>

      <div class="card mb-16">
        <div class="flex-between text-sm">
          <span>Metode Pembayaran</span><b>${pesanan.MetodeBayar}</b>
        </div>
        <div class="flex-between text-sm" style="margin-top:8px;">
          <span>Status Pembayaran</span>
          <span class="badge ${statusBadgeClass(pesanan.StatusBayar)}">${pesanan.StatusBayar}</span>
        </div>
      </div>

      ${pesanan.MetodeBayar === 'QRIS' && pesanan.StatusBayar !== 'Lunas' ? `
        <button class="btn btn-primary btn-block" onclick="navigate('pembayaran', {pesananId:'${pesanan.ID}'})">
          <span class="material-icons">qr_code_2</span> Buka QRIS Pembayaran
        </button>
      ` : ''}
    `;
  });
}

function doToggleFavorit(menuId){
  call('toggleFavorit', STATE.token, menuId).then(res => {
    toast(res.message || 'Status favorit diperbarui', 'success');
  });
}

function renderFavoritSiswa(c){
  call('getFavoritList', STATE.token).then(res => {
    if (!res.success) { toast(res.message, 'error'); return; }
    if (!res.data.length) {
      c.innerHTML = emptyState('favorite_border', 'Belum ada menu favorit yang disimpan');
      return;
    }
    c.innerHTML = `<div class="grid grid-3" id="menu-grid"></div>`;
    renderMenuGrid(res.data);
  });
}

/* ---------- 16. NOTIFIKASI ---------- */
function renderNotifikasiPage(c){
  call('getNotifikasi', STATE.token).then(res => {
    if (!res.success) { toast(res.message, 'error'); return; }
    if (!res.data.length) {
      c.innerHTML = emptyState('notifications_none', 'Belum ada notifikasi');
      return;
    }
    const icons = { success:'check_circle', error:'cancel', warning:'warning', info:'info' };
    c.innerHTML = res.data.map(n => `
      <div class="card mb-16" style="display:flex; gap:12px; cursor:pointer; ${n.IsRead?'opacity:.65;':''}" onclick="markNotifAsRead('${n.ID}')">
        <span class="material-icons" style="color:var(--primary); font-size:24px;">${icons[n.Tipe]||'info'}</span>
        <div>
          <p class="text-sm" style="line-height:1.5;">${n.Pesan}</p>
          <p class="text-muted text-sm" style="margin-top:4px;">${tanggalIndo(n.CreatedAt)}</p>
        </div>
      </div>
    `).join('');
  });
}

function markNotifAsRead(notifId){
  call('markNotifikasiRead', STATE.token, notifId).then(() => {
    renderNotifikasiPage(document.getElementById('content-area'));
  });
}

/* ---------- 17. PROFIL SISWA ---------- */
function renderProfilSiswa(c){
  call('getProfil', STATE.token).then(res => {
    if (!res.success) { toast(res.message, 'error'); return; }
    const u = res.data;
    c.innerHTML = `
      <div class="card mb-16" style="text-align:center;">
        <div style="width:70px;height:70px;border-radius:50%; background:var(--primary-light); display:flex; align-items:center; justify-content:center; margin:0 auto 10px;">
          <span class="material-icons" style="font-size:36px; color:var(--primary);">person</span>
        </div>
        <h3 style="font-size:16px;">${u.Nama}</h3>
        <p class="text-muted text-sm">${u.Email}</p>
        <span class="badge badge-blue" style="margin-top:6px;">Siswa</span>
      </div>

      <div class="card mb-16">
        <div class="section-title">Perbarui Profil</div>
        <div class="input-group"><label>Nama Lengkap</label>
          <div class="input-wrap no-icon"><input id="edit-nama" value="${u.Nama}"></div></div>
        <div class="input-group"><label>Kelas</label>
          <div class="input-wrap no-icon"><input id="edit-kelas" value="${u.Kelas || ''}"></div></div>
        <button class="btn btn-primary btn-block" onclick="simpanProfilSiswa()">Simpan Perubahan</button>
      </div>

      <div class="card mb-16">
        <div class="section-title">Ganti Password</div>
        <div class="input-group"><label>Password Lama</label>
          <div class="input-wrap no-icon"><input type="password" id="old-pw" placeholder="Password lama"></div></div>
        <div class="input-group"><label>Password Baru</label>
          <div class="input-wrap no-icon"><input type="password" id="new-pw" placeholder="Password baru (min 8 karakter)"></div></div>
        <button class="btn btn-outline btn-block" onclick="gantiPasswordSiswa()">Ubah Password</button>
      </div>

      <button class="btn btn-danger btn-block" onclick="doLogout()"><span class="material-icons">logout</span>Keluar dari Aplikasi</button>
    `;
  });
}

function simpanProfilSiswa(){
  const nama = document.getElementById('edit-nama').value.trim();
  const kelas = document.getElementById('edit-kelas').value.trim();
  call('updateProfil', STATE.token, nama, kelas).then(res => {
    toast(res.message || 'Profil berhasil diperbarui', 'success');
    if (STATE.profile) {
      STATE.profile.nama = nama;
      localStorage.setItem('kso_profile', JSON.stringify(STATE.profile));
    }
  });
}

function gantiPasswordSiswa(){
  const oldPw = document.getElementById('old-pw').value;
  const newPw = document.getElementById('new-pw').value;
  if (!oldPw || !newPw) {
    toast('Harap isi password lama dan baru', 'warning');
    return;
  }
  call('changePassword', STATE.token, oldPw, newPw).then(res => {
    toast(res.message || 'Password berhasil diubah', 'success');
    document.getElementById('old-pw').value = '';
    document.getElementById('new-pw').value = '';
  });
}

/* ---------- 18. DARK MODE & PENGATURAN ---------- */
function renderPengaturanPage(c){
  c.innerHTML = `
    <div class="card mb-16">
      <div class="flex-between">
        <div>
          <b class="text-sm">Mode Gelap (Dark Mode)</b>
          <p class="text-muted text-sm" style="margin-top:2px;">Tampilan ramah mata saat pencahayaan minim</p>
        </div>
        <label class="switch-wrap">
          <input type="checkbox" id="dark-toggle" ${STATE.darkMode?'checked':''} onchange="toggleDarkMode(this.checked)">
          <span class="switch-slider"></span>
        </label>
      </div>
    </div>
    <div class="card">
      <div class="section-title">Informasi Aplikasi</div>
      <p class="text-sm"><b>Versi:</b> 1.0.0 (Modern Web Edition)</p>
      <p class="text-sm text-muted" style="margin-top:4px;">Kantin Digital SMK Negeri 1 Banyumas</p>
    </div>
  `;
}

function toggleDarkMode(v){
  STATE.darkMode = v;
  document.body.classList.toggle('dark', v);
  localStorage.setItem('kso_dark_mode', v ? 'true' : 'false');
  toast(v ? 'Mode Gelap diaktifkan' : 'Mode Terang diaktifkan', 'info');
}

function renderFAQPage(c){
  const faqs = [
    { q: 'Bagaimana alur memesan makanan?', a: 'Pilih kantin, pilih menu makanan/minuman, tentukan jumlah porsi, lalu masuk ke keranjang dan checkout dengan metode bayar yang diinginkan.' },
    { q: 'Bagaimana cara membayar dengan QRIS?', a: 'Setelah checkout memilih QRIS, sistem menampilkan kode QR. Silakan scan, lalu klik tombol "Saya Sudah Bayar" agar pemilik kantin memproses pesanan Anda.' },
    { q: 'Kapan saya mengambil makanan di kantin?', a: 'Anda dapat memantau status di menu Riwayat. Ketika status berubah menjadi "Siap Diambil", silakan menuju kantin terkait.' },
    { q: 'Bagaimana jika pesanan dibatalkan?', a: 'Anda dapat mengonfirmasi langsung kepada penjaga kantin sekolah terkait perubahan pesanan.' }
  ];
  c.innerHTML = faqs.map(f => `
    <div class="card mb-16">
      <b class="text-sm" style="color:var(--text-dark);">${f.q}</b>
      <p class="text-muted text-sm" style="margin-top:6px; line-height:1.5;">${f.a}</p>
    </div>
  `).join('');
}

/* =====================================================================
   14. DASHBOARD KANTIN & KELOLA MENU / PESANAN
===================================================================== */
const KANTIN_NAV = [
  { key: 'dashboard', label: 'Dashboard', icon: 'dashboard' },
  { key: 'kelolaMenu', label: 'Kelola Menu', icon: 'restaurant_menu' },
  { key: 'kelolaPesanan', label: 'Pesanan Masuk', icon: 'receipt_long' },
  { key: 'laporan', label: 'Laporan Penjualan', icon: 'bar_chart' },
  { key: 'profilKantin', label: 'Profil Kantin', icon: 'storefront' }
];

function renderKantinShell(){
  const app = document.getElementById('app');
  app.innerHTML = `
  <div class="app-shell">
    <div class="sidebar">
      <div class="sidebar-brand"><span class="material-icons">storefront</span><b>Kantin <span>Mitra</span></b></div>
      ${KANTIN_NAV.map(n => `<div class="nav-item ${STATE.page===n.key?'active':''}" onclick="navigate('${n.key}')"><span class="material-icons">${n.icon}</span>${n.label}</div>`).join('')}
      <div style="flex:1"></div>
      <div class="nav-item ${STATE.page==='pengaturan'?'active':''}" onclick="navigate('pengaturan')"><span class="material-icons">settings</span>Pengaturan</div>
      <div class="nav-item" onclick="doLogout()"><span class="material-icons">logout</span>Keluar</div>
    </div>
    <div class="main-area">
      <div class="topbar">
        <h2>${kantinPageTitle()}</h2>
        <div class="topbar-actions">
          <div class="icon-btn" onclick="navigate('notifikasi')"><span class="material-icons">notifications</span></div>
        </div>
      </div>
      <div class="content-area" id="content-area"></div>
    </div>
  </div>
  <div class="bottom-nav">
    <div class="bottom-nav-inner">
      ${KANTIN_NAV.map(n => `<div class="bn-item ${STATE.page===n.key?'active':''}" onclick="navigate('${n.key}')"><span class="material-icons">${n.icon}</span>${n.label}</div>`).join('')}
    </div>
  </div>`;
  renderKantinContent();
}

function kantinPageTitle(){
  const map = {
    dashboard: 'Dashboard Pemilik Kantin',
    kelolaMenu: 'Manajemen Menu Kantin',
    kelolaPesanan: 'Kelola Pesanan Masuk',
    laporan: 'Laporan Penjualan',
    profilKantin: 'Profil Kantin',
    notifikasi: 'Notifikasi Kantin',
    pengaturan: 'Pengaturan'
  };
  return map[STATE.page] || 'Dashboard Kantin';
}

function renderKantinContent(){
  const c = document.getElementById('content-area');
  const routes = {
    dashboard: renderKantinDashboard,
    kelolaMenu: renderKantinKelolaMenu,
    kelolaPesanan: renderKantinKelolaPesanan,
    laporan: renderKantinLaporan,
    profilKantin: renderKantinProfil,
    notifikasi: renderNotifikasiPage,
    pengaturan: renderPengaturanPage
  };
  (routes[STATE.page] || renderKantinDashboard)(c);
}

function renderKantinDashboard(c){
  call('kantinGetDashboard', STATE.token).then(res => {
    if (!res.success) { toast(res.message, 'error'); return; }
    const d = res.data;
    c.innerHTML = `
      <div class="grid grid-4 mb-24">
        ${statCard('inventory_2', d.totalMenu, 'Total Menu')}
        ${statCard('hourglass_top', d.pesananMenunggu, 'Menunggu Konfirmasi')}
        ${statCard('local_fire_department', d.pesananDiproses || 0, 'Sedang Diproses')}
        ${statCard('payments', rupiah(d.totalPendapatan), 'Pendapatan')}
      </div>
      <div class="card">
        <div class="section-title">Pesanan Masuk Terbaru</div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr><th>ID</th><th>Total</th><th>Metode</th><th>Status</th><th>Waktu</th></tr>
            </thead>
            <tbody>
              ${(d.pesananTerbaru||[]).map(p => `
                <tr>
                  <td><b>${p.ID}</b></td>
                  <td>${rupiah(p.TotalHarga)}</td>
                  <td>${p.MetodeBayar}</td>
                  <td><span class="badge ${statusBadgeClass(p.StatusPesanan)}">${p.StatusPesanan}</span></td>
                  <td>${tanggalIndo(p.CreatedAt)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>`;
  });
}

function statCard(icon, value, label){
  return `
    <div class="card stat-card">
      <div class="stat-icon"><span class="material-icons">${icon}</span></div>
      <div><h3>${value}</h3><p>${label}</p></div>
    </div>`;
}

/* Kelola Menu Kantin */
let kantinMenuPage = 1, kantinMenuSearch = '';
function renderKantinKelolaMenu(c){
  c.innerHTML = `
    <div class="flex-between mb-16">
      <div class="input-wrap" style="max-width:280px;">
        <span class="material-icons">search</span>
        <input placeholder="Cari nama menu..." oninput="kantinMenuSearch=this.value; kantinMenuPage=1; loadKantinMenuTable();">
      </div>
      <button class="btn btn-primary" onclick="openFormMenu()"><span class="material-icons">add</span> Tambah Menu</button>
    </div>
    <div class="table-wrap"><table id="tbl-menu"><thead><tr><th>Foto</th><th>Nama Menu</th><th>Harga</th><th>Stok</th><th>Status</th><th>Aksi</th></tr></thead><tbody id="tbl-menu-body"></tbody></table></div>
    <div class="pagination" id="menu-kantin-pagination"></div>`;
  loadKantinMenuTable();
}

function loadKantinMenuTable(){
  call('kantinGetMenu', STATE.token, kantinMenuSearch, kantinMenuPage, 8).then(res => {
    if (!res.success) { toast(res.message, 'error'); return; }
    const tbody = document.getElementById('tbl-menu-body');
    if (!tbody) return;
    if (!res.data.items.length) {
      tbody.innerHTML = `<tr><td colspan="6" style="text-align:center;color:var(--text-muted);padding:30px;">Belum ada menu yang ditambahkan</td></tr>`;
      return;
    }
    tbody.innerHTML = res.data.items.map(m => `
      <tr>
        <td>
          <div style="width:40px;height:40px;border-radius:8px;background:var(--gray-soft);display:flex;align-items:center;justify-content:center;overflow:hidden;">
            ${m.FotoURL ? `<img src="${m.FotoURL}" alt="${m.NamaMenu}" style="width:100%;height:100%;object-fit:cover;">` : '<span class="material-icons" style="font-size:18px;color:var(--text-muted);">ramen_dining</span>'}
          </div>
        </td>
        <td><b>${m.NamaMenu}</b></td>
        <td>${rupiah(m.Harga)}</td>
        <td>${m.Stok}</td>
        <td><span class="badge ${m.Status==='Tersedia'?'badge-green':'badge-red'}">${m.Status}</span></td>
        <td style="white-space:nowrap;">
          <button class="btn btn-outline btn-sm" onclick='openFormMenu(${JSON.stringify(m)})' title="Edit Menu"><span class="material-icons" style="font-size:14px;">edit</span></button>
          <button class="btn btn-outline btn-sm" onclick="kantinToggleMenu('${m.ID}','${m.Status==='Tersedia'?'Habis':'Tersedia'}')" title="Ubah Status"><span class="material-icons" style="font-size:14px;">sync</span></button>
          <button class="btn btn-danger btn-sm" onclick="hapusMenu('${m.ID}')" title="Hapus"><span class="material-icons" style="font-size:14px;">delete</span></button>
        </td>
      </tr>
    `).join('');
    renderPagination('menu-kantin-pagination', res.data.page, res.data.totalPages, pg => {
      kantinMenuPage = pg;
      loadKantinMenuTable();
    });
  });
}

function openFormMenu(menu){
  call('getKategoriList', STATE.token).then(catRes => {
    const kategori = catRes.success ? catRes.data : [];
    const isEdit = Boolean(menu);
    openModal(isEdit ? 'Edit Menu' : 'Tambah Menu Baru', `
      <div class="input-group"><label>Nama Menu</label><div class="input-wrap no-icon"><input id="m-nama" value="${isEdit?menu.NamaMenu:''}"></div></div>
      <div class="input-group"><label>Kategori</label><div class="input-wrap no-icon"><select id="m-kategori">
        ${kategori.map(k=>`<option value="${k.ID}" ${isEdit && menu.KategoriID===k.ID?'selected':''}>${k.NamaKategori}</option>`).join('')}
      </select></div></div>
      <div class="grid grid-2">
        <div class="input-group"><label>Harga (Rp)</label><div class="input-wrap no-icon"><input type="number" id="m-harga" value="${isEdit?menu.Harga:''}"></div></div>
        <div class="input-group"><label>Stok Harian</label><div class="input-wrap no-icon"><input type="number" id="m-stok" value="${isEdit?menu.Stok:''}"></div></div>
      </div>
      <div class="input-group"><label>Deskripsi Menu</label><div class="input-wrap no-icon"><textarea id="m-deskripsi" rows="2">${isEdit?(menu.Deskripsi||''):''}</textarea></div></div>
    `, `
      <button class="btn btn-outline" onclick="closeModal()">Batal</button>
      <button class="btn btn-primary" onclick="simpanMenu(${isEdit?`'${menu.ID}'`:'null'})">Simpan</button>
    `);
  });
}

function simpanMenu(menuId){
  const nama = document.getElementById('m-nama').value.trim();
  const kategori = document.getElementById('m-kategori').value;
  const harga = document.getElementById('m-harga').value;
  const stok = document.getElementById('m-stok').value;
  const deskripsi = document.getElementById('m-deskripsi').value.trim();

  if (!nama || !harga || !stok) {
    toast('Nama, harga, dan stok wajib diisi', 'warning');
    return;
  }
  const fn = menuId ? 'kantinUpdateMenu' : 'kantinAddMenu';
  const args = menuId ? [STATE.token, menuId, nama, kategori, harga, stok, deskripsi, '']
                       : [STATE.token, nama, kategori, harga, stok, deskripsi, ''];
  call(fn, ...args).then(res => {
    toast(res.message || 'Menu berhasil disimpan', 'success');
    closeModal();
    loadKantinMenuTable();
  });
}

function kantinToggleMenu(menuId, status){
  call('kantinToggleStatusMenu', STATE.token, menuId, status).then(res => {
    toast(res.message || 'Status menu diperbarui', 'success');
    loadKantinMenuTable();
  });
}

function hapusMenu(menuId){
  confirmDialog('Menu yang dihapus tidak dapat dipulihkan. Lanjutkan?', () => {
    call('kantinDeleteMenu', STATE.token, menuId).then(res => {
      toast(res.message || 'Menu berhasil dihapus', 'success');
      loadKantinMenuTable();
    });
  });
}

/* Kelola Pesanan Kantin */
let kantinPesananFilter = '';
function renderKantinKelolaPesanan(c){
  const statuses = ['', 'Menunggu Konfirmasi', 'Diproses', 'Siap Diambil', 'Selesai'];
  c.innerHTML = `
    <div class="tabs-line">
      ${statuses.map(s => `<div class="tab-pill ${kantinPesananFilter===s?'active':''}" onclick="kantinPesananFilter='${s}'; renderKantinKelolaPesanan(document.getElementById('content-area'));">${s||'Semua'}</div>`).join('')}
    </div>
    <div id="pesanan-list"></div>`;

  call('kantinGetPesanan', STATE.token, kantinPesananFilter, 1, 20).then(res => {
    if (!res.success) { toast(res.message, 'error'); return; }
    const el = document.getElementById('pesanan-list');
    if (!el) return;
    if (!res.data.items.length) {
      el.innerHTML = emptyState('receipt_long', 'Tidak ada pesanan masuk');
      return;
    }
    el.innerHTML = res.data.items.map(p => `
      <div class="card mb-16">
        <div class="flex-between mb-8">
          <b>${p.NamaSiswa || 'Siswa'}</b>
          <span class="badge ${statusBadgeClass(p.StatusPesanan)}">${p.StatusPesanan}</span>
        </div>
        <p class="text-muted text-sm">ID: <b>${p.ID}</b> • ${tanggalIndo(p.CreatedAt)} • ${p.MetodeBayar}</p>
        <div class="flex-between" style="margin-top:8px;">
          <b style="color:var(--primary-dark);">${rupiah(p.TotalHarga)}</b>
          <span class="badge ${p.StatusBayar==='Lunas'?'badge-green':'badge-orange'}">${p.StatusBayar}</span>
        </div>
        <div style="margin-top:14px; display:flex; gap:8px; flex-wrap:wrap;">
          <button class="btn btn-outline btn-sm" onclick="lihatDetailPesananKantin('${p.ID}')">Detail Pesanan</button>
          ${p.StatusBayar !== 'Lunas' ? `<button class="btn btn-success btn-sm" onclick="konfirmasiBayarKantin('${p.ID}')">Konfirmasi Bayar</button>` : ''}
          ${p.StatusPesanan === 'Menunggu Konfirmasi' ? `<button class="btn btn-primary btn-sm" onclick="updateStatusKantin('${p.ID}','Diproses')">Proses Makanan</button>` : ''}
          ${p.StatusPesanan === 'Diproses' ? `<button class="btn btn-primary btn-sm" onclick="updateStatusKantin('${p.ID}','Siap Diambil')">Tandai Siap</button>` : ''}
          ${p.StatusPesanan === 'Siap Diambil' ? `<button class="btn btn-primary btn-sm" onclick="updateStatusKantin('${p.ID}','Selesai')">Selesaikan</button>` : ''}
        </div>
      </div>
    `).join('');
  });
}

function konfirmasiBayarKantin(pesananId){
  call('kantinKonfirmasiPembayaran', STATE.token, pesananId).then(res => {
    toast(res.message || 'Pembayaran berhasil dikonfirmasi', 'success');
    renderKantinKelolaPesanan(document.getElementById('content-area'));
  });
}

function updateStatusKantin(pesananId, status){
  call('kantinUpdateStatusPesanan', STATE.token, pesananId, status).then(res => {
    toast(res.message || 'Status pesanan berhasil diperbarui', 'success');
    renderKantinKelolaPesanan(document.getElementById('content-area'));
  });
}

function lihatDetailPesananKantin(pesananId){
  call('getDetailPesanan', STATE.token, pesananId).then(res => {
    if (!res.success) { toast(res.message, 'error'); return; }
    const { pesanan, items = [], namaSiswa } = res.data;
    openModal(`Detail Pesanan ${pesanan.ID}`, `
      <p class="text-sm"><b>Nama Siswa:</b> ${namaSiswa || 'Siswa'}</p>
      <p class="text-sm"><b>Status Pesanan:</b> ${pesanan.StatusPesanan}</p>
      <p class="text-sm"><b>Metode:</b> ${pesanan.MetodeBayar}</p>
      <hr class="sep">
      <div class="section-title">Item:</div>
      ${items.map(i => `<div class="flex-between text-sm" style="padding:4px 0;"><span>${i.NamaMenu} × ${i.Qty}</span><span>${rupiah(i.Subtotal)}</span></div>`).join('')}
      <hr class="sep">
      <div class="flex-between"><b>Total:</b><b>${rupiah(pesanan.TotalHarga)}</b></div>
    `, `<button class="btn btn-outline" onclick="closeModal()">Tutup</button>`);
  });
}

/* Laporan Penjualan Kantin */
function renderKantinLaporan(c){
  c.innerHTML = `
    <div class="card mb-16"><canvas id="chart-laporan" height="90"></canvas></div>
    <div id="laporan-stats" class="grid grid-2"></div>
  `;
  call('kantinGetLaporanPenjualan', STATE.token, '', '').then(res => {
    if (!res.success) { toast(res.message, 'error'); return; }
    document.getElementById('laporan-stats').innerHTML = `
      ${statCard('payments', rupiah(res.data.totalPendapatan), 'Total Pendapatan Selesai')}
      ${statCard('receipt_long', res.data.totalTransaksi, 'Jumlah Transaksi')}
    `;
    const canvas = document.getElementById('chart-laporan');
    if (canvas) {
      if (STATE.charts['chart-laporan']) STATE.charts['chart-laporan'].destroy();
      STATE.charts['chart-laporan'] = new Chart(canvas, {
        type: 'line',
        data: {
          labels: (res.data.grafik || []).map(g => g.tanggal),
          datasets: [{
            label: 'Pendapatan',
            data: (res.data.grafik || []).map(g => g.total),
            borderColor: '#FF7A29',
            backgroundColor: 'rgba(255,122,41,0.15)',
            fill: true,
            tension: 0.3
          }]
        },
        options: { plugins: { legend: { display: false } } }
      });
    }
  });
}

/* Profil Kantin */
function renderKantinProfil(c){
  call('getProfilKantin', STATE.token).then(res => {
    if (!res.success) { toast(res.message, 'error'); return; }
    const k = res.data;
    c.innerHTML = `
      <div class="card mb-16">
        <div class="section-title">Informasi Kantin</div>
        <div class="input-group"><label>Nama Kantin</label><div class="input-wrap no-icon"><input id="k-nama" value="${k.NamaKantin}"></div></div>
        <div class="input-group"><label>Deskripsi</label><div class="input-wrap no-icon"><textarea id="k-deskripsi" rows="3">${k.Deskripsi||''}</textarea></div></div>
        <button class="btn btn-primary btn-block" onclick="simpanProfilKantin()">Simpan Perubahan</button>
      </div>
      <button class="btn btn-danger btn-block" onclick="doLogout()"><span class="material-icons">logout</span>Keluar dari Akun Kantin</button>
    `;
  });
}

function simpanProfilKantin(){
  const nama = document.getElementById('k-nama').value.trim();
  const deskripsi = document.getElementById('k-deskripsi').value.trim();
  call('updateProfilKantin', STATE.token, nama, deskripsi, null).then(res => {
    toast(res.message || 'Profil kantin berhasil diperbarui', 'success');
  });
}

/* =====================================================================
   15. DASHBOARD ADMINISTRATOR
===================================================================== */
const ADMIN_NAV = [
  { key: 'dashboard', label: 'Dashboard', icon: 'dashboard' },
  { key: 'kelolaUser', label: 'Kelola Siswa', icon: 'people' },
  { key: 'kelolaKantin', label: 'Kelola Kantin', icon: 'storefront' },
  { key: 'kelolaMenuAdmin', label: 'Semua Menu', icon: 'restaurant_menu' },
  { key: 'kelolaTransaksi', label: 'Transaksi', icon: 'receipt_long' },
  { key: 'laporanAdmin', label: 'Laporan & Backup', icon: 'bar_chart' },
  { key: 'pengaturanAdmin', label: 'Pengaturan Sistem', icon: 'settings' }
];

function renderAdminShell(){
  const app = document.getElementById('app');
  app.innerHTML = `
  <div class="app-shell">
    <div class="sidebar">
      <div class="sidebar-brand"><span class="material-icons">admin_panel_settings</span><b>Kantin <span>Admin</span></b></div>
      ${ADMIN_NAV.map(n => `<div class="nav-item ${STATE.page===n.key?'active':''}" onclick="navigate('${n.key}')"><span class="material-icons">${n.icon}</span>${n.label}</div>`).join('')}
      <div style="flex:1"></div>
      <div class="nav-item" onclick="doLogout()"><span class="material-icons">logout</span>Keluar</div>
    </div>
    <div class="main-area">
      <div class="topbar">
        <h2>${adminPageTitle()}</h2>
        <div class="topbar-actions">
          <div class="icon-btn" onclick="navigate('notifikasi')"><span class="material-icons">notifications</span></div>
        </div>
      </div>
      <div class="content-area" id="content-area"></div>
    </div>
  </div>
  <div class="bottom-nav">
    <div class="bottom-nav-inner">
      ${ADMIN_NAV.slice(0, 5).map(n => `<div class="bn-item ${STATE.page===n.key?'active':''}" onclick="navigate('${n.key}')"><span class="material-icons">${n.icon}</span>${n.label}</div>`).join('')}
    </div>
  </div>`;
  renderAdminContent();
}

function adminPageTitle(){
  const map = {
    dashboard: 'Dashboard Admin',
    kelolaUser: 'Kelola Akun Siswa',
    kelolaKantin: 'Kelola Mitra Kantin',
    kelolaMenuAdmin: 'Manajemen Semua Menu',
    kelolaTransaksi: 'Daftar Transaksi',
    laporanAdmin: 'Statistik & Backup',
    pengaturanAdmin: 'Pengaturan Sistem',
    notifikasi: 'Notifikasi'
  };
  return map[STATE.page] || 'Dashboard Admin';
}

function renderAdminContent(){
  const c = document.getElementById('content-area');
  const routes = {
    dashboard: renderAdminDashboard,
    kelolaUser: renderAdminKelolaUser,
    kelolaKantin: renderAdminKelolaKantin,
    kelolaMenuAdmin: renderAdminKelolaMenu,
    kelolaTransaksi: renderAdminKelolaTransaksi,
    laporanAdmin: renderAdminLaporan,
    pengaturanAdmin: renderAdminPengaturan,
    notifikasi: renderNotifikasiPage
  };
  (routes[STATE.page] || renderAdminDashboard)(c);
}

function renderAdminDashboard(c){
  call('adminGetDashboard', STATE.token).then(res => {
    if (!res.success) { toast(res.message, 'error'); return; }
    const d = res.data;
    c.innerHTML = `
      <div class="grid grid-4 mb-24">
        ${statCard('school', d.totalSiswa || 20, 'Total Siswa')}
        ${statCard('storefront', d.totalKantin || 6, 'Total Kantin')}
        ${statCard('restaurant_menu', d.totalMenu || 18, 'Total Menu')}
        ${statCard('payments', rupiah(d.totalPendapatan || 185000), 'Pendapatan')}
      </div>
      <div class="card">
        <div class="section-title">Grafik Pendapatan 7 Hari Terakhir</div>
        <canvas id="chart-admin" height="90"></canvas>
      </div>`;

    const canvas = document.getElementById('chart-admin');
    if (canvas) {
      if (STATE.charts['chart-admin']) STATE.charts['chart-admin'].destroy();
      STATE.charts['chart-admin'] = new Chart(canvas, {
        type: 'bar',
        data: {
          labels: (d.grafik || []).map(g => g.tanggal),
          datasets: [{ label: 'Pendapatan', data: (d.grafik || []).map(g => g.total), backgroundColor: '#FF7A29' }]
        },
        options: { plugins: { legend: { display: false } } }
      });
    }
  });
}

/* Admin: Kelola Siswa */
let adminUserPage = 1, adminUserSearch = '';
function renderAdminKelolaUser(c){
  c.innerHTML = `
    <div class="search-bar">
      <div class="input-wrap">
        <span class="material-icons">search</span>
        <input placeholder="Cari nama atau email siswa..." oninput="adminUserSearch=this.value; adminUserPage=1; loadAdminUserTable();">
      </div>
    </div>
    <div class="table-wrap">
      <table>
        <thead><tr><th>Nama</th><th>Email</th><th>Kelas</th><th>Status</th><th>Aksi</th></tr></thead>
        <tbody id="tbl-user-body"></tbody>
      </table>
    </div>
    <div class="pagination" id="user-pagination"></div>`;
  loadAdminUserTable();
}

function loadAdminUserTable(){
  call('adminGetUsers', STATE.token, adminUserSearch, adminUserPage, 10).then(res => {
    if (!res.success) { toast(res.message, 'error'); return; }
    const tbody = document.getElementById('tbl-user-body');
    if (!tbody) return;
    tbody.innerHTML = res.data.items.map(u => `
      <tr>
        <td><b>${u.Nama}</b></td>
        <td>${u.Email}</td>
        <td>${u.Kelas || '-'}</td>
        <td><span class="badge ${u.Status==='Aktif'?'badge-green':'badge-red'}">${u.Status}</span></td>
        <td>
          <button class="btn btn-outline btn-sm" onclick="toggleUserStatus('${u.ID}','${u.Status==='Aktif'?'Nonaktif':'Aktif'}')">
            ${u.Status==='Aktif'?'Nonaktifkan':'Aktifkan'}
          </button>
          <button class="btn btn-danger btn-sm" onclick="hapusUser('${u.ID}')" title="Hapus"><span class="material-icons" style="font-size:14px;">delete</span></button>
        </td>
      </tr>
    `).join('');
    renderPagination('user-pagination', res.data.page, res.data.totalPages, pg => {
      adminUserPage = pg;
      loadAdminUserTable();
    });
  });
}

function toggleUserStatus(id, status){
  call('adminSetUserStatus', STATE.token, id, status).then(res => {
    toast(res.message || 'Status berhasil diubah', 'success');
    loadAdminUserTable();
  });
}

function hapusUser(id){
  confirmDialog('Hapus akun siswa ini secara permanen?', () => {
    call('adminDeleteUser', STATE.token, id).then(res => {
      toast(res.message || 'Akun siswa dihapus', 'success');
      loadAdminUserTable();
    });
  });
}

/* Admin: Kelola Kantin */
function renderAdminKelolaKantin(c){
  c.innerHTML = `
    <div class="flex-between mb-16">
      <div></div>
      <button class="btn btn-primary" onclick="openFormKantin()"><span class="material-icons">add</span> Tambah Kantin</button>
    </div>
    <div class="table-wrap">
      <table>
        <thead><tr><th>Nama Kantin</th><th>Username</th><th>Status</th><th>Aksi</th></tr></thead>
        <tbody id="tbl-kantin-body"></tbody>
      </table>
    </div>`;
  loadAdminKantinTable();
}

function loadAdminKantinTable(){
  call('adminGetKantin', STATE.token).then(res => {
    if (!res.success) { toast(res.message, 'error'); return; }
    const tbody = document.getElementById('tbl-kantin-body');
    if (!tbody) return;
    tbody.innerHTML = res.data.map(k => `
      <tr>
        <td><b>${k.NamaKantin}</b></td>
        <td>${k.Username}</td>
        <td><span class="badge ${k.Status==='Aktif'?'badge-green':'badge-red'}">${k.Status}</span></td>
        <td style="white-space:nowrap;">
          <button class="btn btn-outline btn-sm" onclick='openFormKantin(${JSON.stringify(k)})' title="Edit"><span class="material-icons" style="font-size:14px;">edit</span></button>
          <button class="btn btn-outline btn-sm" onclick="resetPwKantin('${k.ID}')" title="Reset Password"><span class="material-icons" style="font-size:14px;">key</span></button>
          <button class="btn btn-danger btn-sm" onclick="hapusKantin('${k.ID}')" title="Hapus"><span class="material-icons" style="font-size:14px;">delete</span></button>
        </td>
      </tr>
    `).join('');
  });
}

function openFormKantin(k){
  const isEdit = Boolean(k);
  openModal(isEdit ? 'Edit Kantin' : 'Tambah Kantin Baru', `
    <div class="input-group"><label>Nama Kantin</label><div class="input-wrap no-icon"><input id="ak-nama" value="${isEdit?k.NamaKantin:''}"></div></div>
    ${!isEdit ? `
      <div class="input-group"><label>Username</label><div class="input-wrap no-icon"><input id="ak-username"></div></div>
      <div class="input-group"><label>Password</label><div class="input-wrap no-icon"><input type="password" id="ak-password"></div></div>
    ` : ''}
    <div class="input-group"><label>Deskripsi</label><div class="input-wrap no-icon"><textarea id="ak-deskripsi" rows="2">${isEdit?(k.Deskripsi||''):''}</textarea></div></div>
  `, `
    <button class="btn btn-outline" onclick="closeModal()">Batal</button>
    <button class="btn btn-primary" onclick="simpanKantin(${isEdit?`'${k.ID}'`:'null'})">Simpan</button>
  `);
}

function simpanKantin(kantinId){
  const nama = document.getElementById('ak-nama').value.trim();
  const deskripsi = document.getElementById('ak-deskripsi').value.trim();
  if (kantinId) {
    call('adminUpdateKantin', STATE.token, kantinId, nama, deskripsi, 'Aktif').then(res => {
      toast(res.message || 'Kantin berhasil diperbarui', 'success');
      closeModal();
      loadAdminKantinTable();
    });
  } else {
    const username = document.getElementById('ak-username').value.trim();
    const password = document.getElementById('ak-password').value;
    call('adminAddKantin', STATE.token, nama, username, password, deskripsi).then(res => {
      toast(res.message || 'Kantin berhasil ditambahkan', 'success');
      closeModal();
      loadAdminKantinTable();
    });
  }
}

function resetPwKantin(id){
  openModal('Reset Password Kantin', `
    <div class="input-group"><label>Password Baru</label><div class="input-wrap no-icon"><input type="password" id="new-kantin-pw" placeholder="Masukkan password baru"></div></div>
  `, `
    <button class="btn btn-outline" onclick="closeModal()">Batal</button>
    <button class="btn btn-primary" onclick="call('adminResetPasswordKantin', STATE.token, '${id}', document.getElementById('new-kantin-pw').value).then(res=>{toast(res.message||'Password berhasil direset','success');closeModal();})">Reset</button>
  `);
}

function hapusKantin(id){
  confirmDialog('Menghapus kantin akan menonaktifkan akun tersebut. Lanjutkan?', () => {
    call('adminDeleteKantin', STATE.token, id).then(res => {
      toast(res.message || 'Kantin berhasil dihapus', 'success');
      loadAdminKantinTable();
    });
  });
}

/* Admin: Kelola Semua Menu */
let adminMenuPage = 1, adminMenuSearch = '';
function renderAdminKelolaMenu(c){
  c.innerHTML = `
    <div class="search-bar">
      <div class="input-wrap"><span class="material-icons">search</span><input placeholder="Cari menu seluruh kantin..." oninput="adminMenuSearch=this.value; adminMenuPage=1; loadAdminAllMenu();"></div>
    </div>
    <div class="table-wrap">
      <table>
        <thead><tr><th>Nama Menu</th><th>ID Kantin</th><th>Harga</th><th>Stok</th><th>Status</th></tr></thead>
        <tbody id="tbl-admin-menu-body"></tbody>
      </table>
    </div>
    <div class="pagination" id="admin-menu-pagination"></div>`;
  loadAdminAllMenu();
}

function loadAdminAllMenu(){
  call('adminGetAllMenu', STATE.token, adminMenuSearch, adminMenuPage, 10).then(res => {
    if (!res.success) { toast(res.message, 'error'); return; }
    const tbody = document.getElementById('tbl-admin-menu-body');
    if (!tbody) return;
    tbody.innerHTML = res.data.items.map(m => `
      <tr>
        <td><b>${m.NamaMenu}</b></td>
        <td>${m.KantinID}</td>
        <td>${rupiah(m.Harga)}</td>
        <td>${m.Stok}</td>
        <td><span class="badge ${m.Status==='Tersedia'?'badge-green':'badge-red'}">${m.Status}</span></td>
      </tr>
    `).join('');
    renderPagination('admin-menu-pagination', res.data.page, res.data.totalPages, pg => {
      adminMenuPage = pg;
      loadAdminAllMenu();
    });
  });
}

/* Admin: Kelola Transaksi */
function renderAdminKelolaTransaksi(c){
  call('adminGetAllPembayaran', STATE.token, 1, 15).then(res => {
    if (!res.success) { toast(res.message, 'error'); return; }
    c.innerHTML = `
      <div class="table-wrap">
        <table>
          <thead><tr><th>ID Pesanan</th><th>Metode</th><th>Jumlah</th><th>Status</th><th>Waktu</th></tr></thead>
          <tbody>
            ${res.data.items.map(p => `
              <tr>
                <td><b>${p.PesananID}</b></td>
                <td>${p.MetodeBayar}</td>
                <td>${rupiah(p.Jumlah)}</td>
                <td><span class="badge ${statusBadgeClass(p.StatusBayar)}">${p.StatusBayar}</span></td>
                <td>${tanggalIndo(p.ConfirmedAt)}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>`;
  });
}

/* Admin: Laporan & Export / Backup */
function renderAdminLaporan(c){
  c.innerHTML = `
    <div class="grid grid-3 mb-16">
      <button class="btn btn-outline btn-block" onclick="doExportExcel()"><span class="material-icons">grid_on</span> Export Excel</button>
      <button class="btn btn-outline btn-block" onclick="doExportPDF()"><span class="material-icons">picture_as_pdf</span> Export PDF</button>
      <button class="btn btn-outline btn-block" onclick="doBackup()"><span class="material-icons">backup</span> Backup Data</button>
    </div>
    <div class="card" id="admin-stats-area">
      <div class="section-title">Tren Penjualan Sistem</div>
      <canvas id="chart-admin2" height="90"></canvas>
    </div>`;

  call('adminGetStatistik', STATE.token).then(res => {
    if (!res.success) return;
    const canvas = document.getElementById('chart-admin2');
    if (canvas) {
      if (STATE.charts['chart-admin2']) STATE.charts['chart-admin2'].destroy();
      STATE.charts['chart-admin2'] = new Chart(canvas, {
        type: 'line',
        data: {
          labels: (res.data.grafik || []).map(g => g.tanggal),
          datasets: [{ label: 'Pendapatan', data: (res.data.grafik || []).map(g => g.total), borderColor: '#FF7A29', tension: 0.3 }]
        },
        options: { plugins: { legend: { display: false } } }
      });
    }
  });
}

function doExportExcel(){
  call('adminExportExcel', STATE.token).then(res => {
    toast(res.message || 'Laporan Excel disiapkan', 'success');
  });
}

function doExportPDF(){
  call('adminExportPDF', STATE.token).then(res => {
    toast(res.message || 'Laporan PDF disiapkan', 'success');
  });
}

function doBackup(){
  call('adminBackupDatabase', STATE.token).then(res => {
    toast(res.message || 'Backup database berhasil dibuat', 'success');
  });
}

function doRestore(){
  const id = (document.getElementById('restore-id')?.value || '').trim();
  if (!id) {
    toast('Masukkan ID snapshot backup', 'warning');
    return;
  }
  confirmDialog('Restore akan menyelaraskan database dengan cadangan ini. Lanjutkan?', () => {
    call('adminRestoreDatabase', STATE.token, id).then(res => {
      toast(res.message || 'Restore database selesai', 'success');
    });
  });
}

/* Admin: Pengaturan Sistem */
function renderAdminPengaturan(c){
  call('adminGetSetting', STATE.token).then(res => {
    if (!res.success) { toast(res.message, 'error'); return; }
    c.innerHTML = `
      <div class="card mb-16">
        <div class="section-title">Konfigurasi Umum</div>
        ${res.data.map(s => `
          <div class="input-group">
            <label>${s.Key}</label>
            <div class="input-wrap no-icon"><input id="set-${s.Key}" value="${s.Value}"></div>
          </div>
        `).join('')}
        <button class="btn btn-primary btn-block" onclick="simpanSemuaSetting(${JSON.stringify(res.data.map(s=>s.Key))})">
          Simpan Seluruh Pengaturan
        </button>
      </div>

      <div class="card">
        <div class="section-title">Restore Database Snapshot</div>
        <p class="text-muted text-sm mb-16">Fitur pemulihan snapshot data cadangan sekolah.</p>
        <div class="input-group">
          <label>ID Cadangan Snapshot</label>
          <div class="input-wrap no-icon"><input id="restore-id" placeholder="cth: SNAPSHOT-20260926-001"></div>
        </div>
        <button class="btn btn-danger btn-block" onclick="doRestore()">Pulihkan Database</button>
      </div>
    `;
  });
}

function simpanSemuaSetting(keys){
  Promise.all(keys.map(k => {
    const val = document.getElementById('set-' + k)?.value;
    return call('adminUpdateSetting', STATE.token, k, val);
  })).then(() => toast('Seluruh pengaturan berhasil disimpan', 'success'));
}

/* =====================================================================
   SHARED UI PAGINATION & EMPTY STATES
===================================================================== */
function emptyState(icon, text){
  return `<div class="empty-state"><span class="material-icons">${icon}</span><p>${text}</p></div>`;
}

function renderPagination(containerId, currentPage, totalPages, onClick){
  const el = document.getElementById(containerId);
  if (!el || totalPages <= 1) {
    if (el) el.innerHTML = '';
    return;
  }
  let html = '';
  for (let i = 1; i <= totalPages; i++) {
    html += `<div class="page-btn ${i===currentPage?'active':''}" onclick="(${onClick.toString()})(${i})">${i}</div>`;
  }
  el.innerHTML = html;
}
