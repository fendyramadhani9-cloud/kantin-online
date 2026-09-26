/* =====================================================================
   STATE
===================================================================== */
const STATE = {
  token: null,
  role: null,
  profile: null,
  page: 'login',
  params: {},
  cart: [],        // {menuId, namaMenu, harga, qty, kantinId}
  darkMode: false,
  kategoriCache: null,
  authTab: 'siswa',
  authMode: 'masuk' // masuk / daftar (visual only, siswa pakai 1 form gabungan)
};

function showLoading(v){
  const el = document.getElementById('loading-overlay');
  if (el) el.style.display = v ? 'flex' : 'none';
}

/* =====================================================================
   TOAST
===================================================================== */
function toast(message, type){
  type = type || 'info';
  const icons = { success:'check_circle', error:'cancel', warning:'warning', info:'info' };
  const el = document.createElement('div');
  el.className = 'toast ' + type;
  el.innerHTML = `<span class="material-icons">${icons[type]}</span><span>${message}</span>`;
  const container = document.getElementById('toast-container');
  if (container) container.appendChild(el);
  setTimeout(() => el.remove(), 3500);
}

/* =====================================================================
   MODAL HELPER
===================================================================== */
function openModal(title, bodyHtml, footerHtml){
  closeModal();
  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay';
  overlay.id = 'active-modal';
  overlay.innerHTML = `
    <div class="modal-box">
      <div class="modal-header"><h3>${title}</h3>
        <div class="modal-close" onclick="closeModal()"><span class="material-icons">close</span></div>
      </div>
      <div class="modal-body">${bodyHtml}</div>
      ${footerHtml ? `<div class="modal-footer">${footerHtml}</div>` : ''}
    </div>`;
  overlay.addEventListener('click', e => { if(e.target === overlay) closeModal(); });
  document.body.appendChild(overlay);
}
function closeModal(){ const m = document.getElementById('active-modal'); if(m) m.remove(); }

function confirmDialog(message, onConfirm){
  openModal('Konfirmasi', `<p>${message}</p>`, `
    <button class="btn btn-outline" onclick="closeModal()">Batal</button>
    <button class="btn btn-danger" id="confirm-yes-btn">Ya, Lanjutkan</button>
  `);
  document.getElementById('confirm-yes-btn').onclick = () => { closeModal(); onConfirm(); };
}

/* =====================================================================
   INIT
===================================================================== */
window.addEventListener('load', () => {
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
  }, 1200);
});

function navigate(page, params){
  STATE.page = page;
  STATE.params = params || {};
  renderPage();
  window.scrollTo(0,0);
}

function renderPage(){
  if(!STATE.token){ renderLogin(); return; }
  if(STATE.role === 'siswa') renderSiswaShell();
  else if(STATE.role === 'kantin') renderKantinShell();
  else if(STATE.role === 'admin') renderAdminShell();
}

/* =====================================================================
   FORMAT HELPERS
===================================================================== */
function rupiah(n){ return 'Rp' + Number(n||0).toLocaleString('id-ID'); }
function tanggalIndo(iso){
  if(!iso) return '-';
  const d = new Date(iso);
  const pad = x => String(x).padStart(2,'0');
  return `${pad(d.getDate())}/${pad(d.getMonth()+1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
function statusBadgeClass(status){
  if(status === 'Selesai') return 'badge-green';
  if(status === 'Dibatalkan' || status === 'Gagal') return 'badge-red';
  if(status === 'Siap Diambil') return 'badge-blue';
  if(status === 'Lunas') return 'badge-green';
  return 'badge-orange';
}

/* =====================================================================
   ==================  AUTH / LOGIN PAGE  ==============================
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
        <h3 style="font-size:17px; margin-bottom:4px;">Masuk ke Kantin <span style="color:var(--primary)">Digital</span></h3>
        <p class="text-muted text-sm mb-16">Silakan masuk untuk melanjutkan</p>
        <div id="auth-form-container"></div>
      </div>
      <div class="auth-footer-note"><span class="material-icons">lock</span> Akun aman &nbsp;•&nbsp; Data Anda aman bersama kami</div>
    </div>
  </div>`;
  renderAuthForm();
}

function switchAuthTab(tab){ STATE.authTab = tab; renderLogin(); }

function renderAuthForm(){
  const c = document.getElementById('auth-form-container');
  if(STATE.authTab === 'siswa'){
    c.innerHTML = `
      <div class="input-group"><label>Nama Lengkap</label>
        <div class="input-wrap"><span class="material-icons">person</span><input id="f-nama" placeholder="Masukkan nama lengkap"></div></div>
      <div class="input-group"><label>Email Sekolah</label>
        <div class="input-wrap"><span class="material-icons">mail</span><input id="f-email" placeholder="nama@smkn1bms.sch.id"></div></div>
      <div class="input-group"><label>Password</label>
        <div class="input-wrap"><span class="material-icons">lock</span><input type="password" id="f-password" placeholder="Masukkan password">
        <span class="material-icons toggle-eye" onclick="togglePw('f-password')">visibility</span></div></div>
      <div class="input-group"><label>Kelas</label>
        <div class="input-wrap"><span class="material-icons">school</span><input id="f-kelas" placeholder="Masukkan kelas"></div></div>
      <div class="divider-or">atau</div>
      <div class="input-group"><label>Kode (Opsional)</label>
        <div class="input-wrap"><span class="material-icons">vpn_key</span><input id="f-kode" placeholder="Masukkan kode"></div></div>
      <button class="btn btn-primary btn-block" onclick="doLoginSiswa()">Masuk <span class="material-icons">arrow_forward</span></button>
      <p class="text-muted text-sm" style="text-align:center; margin-top:12px;">Belum punya akun? Cukup isi form ini, akun akan dibuat otomatis.</p>
    `;
  } else if(STATE.authTab === 'kantin'){
    c.innerHTML = `
      <div class="input-group"><label>Username Kantin</label>
        <div class="input-wrap"><span class="material-icons">storefront</span><input id="f-username" placeholder="cth: kantin1"></div></div>
      <div class="input-group"><label>Password</label>
        <div class="input-wrap"><span class="material-icons">lock</span><input type="password" id="f-password" placeholder="Masukkan password">
        <span class="material-icons toggle-eye" onclick="togglePw('f-password')">visibility</span></div></div>
      <button class="btn btn-primary btn-block" onclick="doLoginKantin()">Masuk <span class="material-icons">arrow_forward</span></button>
      <p class="text-muted text-sm" style="text-align:center; margin-top:12px;">Hubungi admin jika lupa password.</p>
    `;
  } else {
    c.innerHTML = `
      <div class="input-group"><label>Username Admin</label>
        <div class="input-wrap"><span class="material-icons">admin_panel_settings</span><input id="f-username" placeholder="cth: admin1"></div></div>
      <div class="input-group"><label>Password</label>
        <div class="input-wrap"><span class="material-icons">lock</span><input type="password" id="f-password" placeholder="Masukkan password">
        <span class="material-icons toggle-eye" onclick="togglePw('f-password')">visibility</span></div></div>
      <button class="btn btn-primary btn-block" onclick="doLoginAdmin()">Masuk <span class="material-icons">arrow_forward</span></button>
    `;
  }
}
function togglePw(id){ const i = document.getElementById(id); i.type = i.type==='password' ? 'text' : 'password'; }

function doLoginSiswa(){
  const nama = document.getElementById('f-nama').value.trim();
  const email = document.getElementById('f-email').value.trim();
  const password = document.getElementById('f-password').value;
  const kelas = document.getElementById('f-kelas').value.trim();
  call('siswaMasuk', nama, email, password, kelas).then(res => {
    if(res.success){ onLoginSuccess(res.data); } else { toast(res.message, 'error'); }
  }).catch(e => toast('Gagal terhubung ke server: ' + e.message, 'error'));
}
function doLoginKantin(){
  const username = document.getElementById('f-username').value.trim();
  const password = document.getElementById('f-password').value;
  call('loginKantin', username, password).then(res => {
    if(res.success){ onLoginSuccess(res.data); } else { toast(res.message, 'error'); }
  }).catch(e => toast('Gagal terhubung ke server: ' + e.message, 'error'));
}
function doLoginAdmin(){
  const username = document.getElementById('f-username').value.trim();
  const password = document.getElementById('f-password').value;
  call('loginAdmin', username, password).then(res => {
    if(res.success){ onLoginSuccess(res.data); } else { toast(res.message, 'error'); }
  }).catch(e => toast('Gagal terhubung ke server: ' + e.message, 'error'));
}
function onLoginSuccess(data){
  STATE.token = data.token;
  STATE.role = data.profile.role;
  STATE.profile = data.profile;
  toast('Selamat datang, ' + data.profile.nama + '!', 'success');
  navigate(STATE.role === 'siswa' ? 'beranda' : 'dashboard');
}
function doLogout(){
  confirmDialog('Apakah Anda yakin ingin keluar dari aplikasi?', () => {
    call('logout', STATE.token).finally(() => {
      STATE.token = null; STATE.role = null; STATE.profile = null; STATE.cart = [];
      navigate('login');
    });
  });
}

/* =====================================================================
   ==================  SISWA SHELL & PAGES  ============================
===================================================================== */
const SISWA_NAV = [
  {key:'beranda', label:'Beranda', icon:'storefront'},
  {key:'favorit', label:'Favorit', icon:'favorite'},
  {key:'riwayat', label:'Riwayat', icon:'receipt_long'},
  {key:'notifikasi', label:'Notifikasi', icon:'notifications'},
  {key:'profil', label:'Profil', icon:'person'},
];

function renderSiswaShell(){
  const app = document.getElementById('app');
  app.innerHTML = `
  <div class="app-shell">
    <div class="sidebar">
      <div class="sidebar-brand"><span class="material-icons">restaurant_menu</span><b>Kantin <span>Digital</span></b></div>
      ${SISWA_NAV.map(n => `<div class="nav-item ${STATE.page===n.key?'active':''}" onclick="navigate('${n.key}')"><span class="material-icons">${n.icon}</span>${n.label}</div>`).join('')}
      <div style="flex:1"></div>
      <div class="nav-item" onclick="navigate('faq')"><span class="material-icons">help</span>FAQ</div>
      <div class="nav-item" onclick="navigate('pengaturan')"><span class="material-icons">settings</span>Pengaturan</div>
      <div class="nav-item" onclick="doLogout()"><span class="material-icons">logout</span>Logout</div>
    </div>
    <div class="main-area">
      <div class="topbar">
        <h2>${siswaPageTitle()}</h2>
        <div class="topbar-actions">
          <div class="icon-btn" onclick="navigate('keranjang')"><span class="material-icons">shopping_cart</span>${STATE.cart.length?'<div class="badge-dot"></div>':''}</div>
          <div class="icon-btn" onclick="navigate('notifikasi')"><span class="material-icons">notifications</span></div>
        </div>
      </div>
      <div class="content-area" id="content-area"></div>
    </div>
  </div>
  <div class="bottom-nav"><div class="bottom-nav-inner">
    ${SISWA_NAV.map(n => `<div class="bn-item ${STATE.page===n.key?'active':''}" onclick="navigate('${n.key}')"><span class="material-icons">${n.icon}</span>${n.label}</div>`).join('')}
  </div></div>`;
  renderSiswaContent();
}
function siswaPageTitle(){
  const map = {beranda:'Beranda', favorit:'Menu Favorit', riwayat:'Riwayat Transaksi', notifikasi:'Notifikasi',
  profil:'Profil Saya', menuKantin:'Menu Kantin', keranjang:'Keranjang', checkout:'Checkout', pembayaran:'Pembayaran',
  detailRiwayat:'Detail Transaksi', faq:'Bantuan (FAQ)', pengaturan:'Pengaturan'};
  return map[STATE.page] || 'Kantin Digital';
}
function renderSiswaContent(){
  const c = document.getElementById('content-area');
  c.innerHTML = `<div class="skeleton" style="height:120px; margin-bottom:14px;"></div><div class="skeleton" style="height:60px;"></div>`;
  const routes = {
    beranda: renderBerandaSiswa, favorit: renderFavoritSiswa, riwayat: renderRiwayatSiswa,
    notifikasi: renderNotifikasiPage, profil: renderProfilSiswa, menuKantin: renderMenuKantinPage,
    keranjang: renderKeranjangPage, checkout: renderCheckoutPage, pembayaran: renderPembayaranPage,
    detailRiwayat: renderDetailRiwayatPage, faq: renderFAQPage, pengaturan: renderPengaturanPage
  };
  (routes[STATE.page] || renderBerandaSiswa)(c);
}

/* ---------- BERANDA (Pilih Kantin) ---------- */
function renderBerandaSiswa(c){
  call('getDaftarKantin', STATE.token, '').then(res => {
    if(!res.success){ toast(res.message,'error'); return; }
    c.innerHTML = `
      <div class="card mb-24" style="background:linear-gradient(135deg,var(--primary),var(--primary-dark)); color:#fff;">
        <h3 style="font-size:17px;">Halo, ${STATE.profile.nama.split(' ')[0]} 👋</h3>
        <p style="font-size:12.5px; opacity:.9; margin-top:4px;">Mau pesan makan siang di kantin mana hari ini?</p>
      </div>
      <div class="search-bar">
        <div class="input-wrap"><span class="material-icons">search</span><input id="search-kantin" placeholder="Cari kantin..." oninput="searchKantin(this.value)"></div>
      </div>
      <div class="section-title">Semua Kantin</div>
      <div class="grid grid-2" id="kantin-list"></div>`;
    renderKantinList(res.data);
  }).catch(e => toast(e.message,'error'));
}
function renderKantinList(list){
  const el = document.getElementById('kantin-list');
  if(!list.length){ el.innerHTML = emptyState('storefront','Belum ada kantin tersedia'); return; }
  el.innerHTML = list.map(k => `
    <div class="kantin-card" style="cursor:pointer" onclick="openMenuKantin('${k.ID}','${escapeStr(k.NamaKantin)}')">
      <div class="thumb">${k.FotoURL ? `<img src="${k.FotoURL}" style="width:100%;height:100%;object-fit:cover;border-radius:16px;">` : '<span class="material-icons">storefront</span>'}</div>
      <div>
        <h4>${k.NamaKantin}</h4>
        <p>${(k.Deskripsi||'').slice(0,50)}${k.Deskripsi && k.Deskripsi.length>50 ? '...':''}</p>
      </div>
    </div>`).join('');
}
function searchKantin(q){
  call('getDaftarKantin', STATE.token, q).then(res => { if(res.success) renderKantinList(res.data); });
}
function openMenuKantin(id, nama){
  navigate('menuKantin', { kantinId:id, kantinNama:nama, kategoriId:'', search:'', sortBy:'', page:1 });
}

/* ---------- MENU KANTIN ---------- */
function renderMenuKantinPage(c){
  const p = STATE.params;
  call('getKategoriList', STATE.token).then(catRes => {
    STATE.kategoriCache = catRes.success ? catRes.data : [];
    loadMenuKantin(c);
  });
}
function loadMenuKantin(c){
  const p = STATE.params;
  call('getMenuByKantin', STATE.token, p.kantinId, p.search, p.kategoriId, p.sortBy, p.page || 1, 8).then(res => {
    if(!res.success){ toast(res.message,'error'); return; }
    const kategori = STATE.kategoriCache || [];
    c.innerHTML = `
      <div class="flex-between mb-16">
        <div><h3 style="font-size:16px;">${p.kantinNama}</h3><p class="text-muted text-sm">${res.data.totalItems} menu tersedia</p></div>
        <button class="btn btn-outline btn-sm" onclick="navigate('beranda')"><span class="material-icons" style="font-size:16px;">arrow_back</span>Kantin Lain</button>
      </div>
      <div class="search-bar">
        <div class="input-wrap"><span class="material-icons">search</span><input id="search-menu" placeholder="Cari menu..." value="${p.search||''}" oninput="updateMenuFilter('search', this.value)"></div>
        <div class="input-wrap no-icon" style="max-width:150px;"><select onchange="updateMenuFilter('sortBy', this.value)">
          <option value="">Urutkan</option><option value="harga_asc" ${p.sortBy==='harga_asc'?'selected':''}>Harga Terendah</option>
          <option value="harga_desc" ${p.sortBy==='harga_desc'?'selected':''}>Harga Tertinggi</option>
          <option value="nama" ${p.sortBy==='nama'?'selected':''}>Nama A-Z</option></select></div>
      </div>
      <div class="tabs-line">
        <div class="tab-pill ${!p.kategoriId?'active':''}" onclick="updateMenuFilter('kategoriId','')">Semua</div>
        ${kategori.map(k => `<div class="tab-pill ${p.kategoriId===k.ID?'active':''}" onclick="updateMenuFilter('kategoriId','${k.ID}')">${k.NamaKategori}</div>`).join('')}
      </div>
      <div class="grid grid-3" id="menu-grid"></div>
      <div class="pagination" id="menu-pagination"></div>
      ${STATE.cart.length ? `<div class="cart-fab" onclick="navigate('keranjang')"><span class="material-icons">shopping_cart</span>${STATE.cart.length} item • ${rupiah(cartTotal())}</div>` : ''}
    `;
    renderMenuGrid(res.data.items);
    renderPagination('menu-pagination', res.data.page, res.data.totalPages, (pg)=>updateMenuFilter('page', pg));
  }).catch(e => toast(e.message,'error'));
}
function updateMenuFilter(key, val){
  STATE.params[key] = val;
  if(key !== 'page') STATE.params.page = 1;
  renderSiswaContent();
}
function renderMenuGrid(items){
  const el = document.getElementById('menu-grid');
  if(!items.length){ el.innerHTML = emptyState('ramen_dining','Menu tidak ditemukan'); return; }
  el.innerHTML = items.map(m => {
    const inCart = STATE.cart.find(i => i.menuId === m.ID);
    return `<div class="menu-card">
      <div class="thumb" onclick='openDetailMenu("${m.ID}")' style="cursor:pointer;">
        ${m.FotoURL ? `<img src="${m.FotoURL}">` : '<span class="material-icons">ramen_dining</span>'}
        <div class="fav-btn" onclick="event.stopPropagation(); doToggleFavorit('${m.ID}')"><span class="material-icons" style="font-size:17px; color:var(--primary);">favorite_border</span></div>
      </div>
      <div class="body">
        <h4>${m.NamaMenu}</h4>
        <div class="price">${rupiah(m.Harga)}</div>
        <div class="stok">Stok: ${m.Stok}</div>
        <div class="qty-row">
          ${inCart ? `<div class="qty-control">
              <button onclick="changeCartQty('${m.ID}',-1)">-</button><b>${inCart.qty}</b>
              <button onclick="changeCartQty('${m.ID}',1)">+</button>
            </div>` : `<button class="btn btn-primary btn-sm" style="width:100%; justify-content:center;" onclick='addToCart(${JSON.stringify(m)})'>+ Keranjang</button>`}
        </div>
      </div>
    </div>`;
  }).join('');
}
function openDetailMenu(menuId){
  call('getDetailMenu', STATE.token, menuId).then(res => {
    if(!res.success){ toast(res.message,'error'); return; }
    const m = res.data;
    openModal(m.NamaMenu, `
      <div style="height:160px; background:var(--gray-soft); border-radius:14px; display:flex; align-items:center; justify-content:center; margin-bottom:14px;">
        ${m.FotoURL ? `<img src="${m.FotoURL}" style="width:100%;height:100%;object-fit:cover;border-radius:14px;">` : '<span class="material-icons" style="font-size:44px;color:var(--text-muted);">ramen_dining</span>'}
      </div>
      <p style="font-size:20px; font-weight:700; color:var(--primary-dark);">${rupiah(m.Harga)}</p>
      <p class="text-muted text-sm mb-16">Stok tersisa: ${m.Stok}</p>
      <p class="text-sm">${m.Deskripsi || 'Tidak ada deskripsi.'}</p>
    `, `<button class="btn btn-primary btn-block" onclick='addToCart(${JSON.stringify(m)}); closeModal();'>Tambah ke Keranjang</button>`);
  });
}

/* ---------- CART LOGIC ---------- */
function cartTotal(){ return STATE.cart.reduce((s,i)=>s+i.harga*i.qty,0); }
function addToCart(menu){
  if(STATE.cart.length && STATE.cart[0].kantinId !== menu.KantinID){
    confirmDialog('Keranjang Anda berisi menu dari kantin lain. Ganti dengan menu dari kantin ini?', () => {
      STATE.cart = [{menuId:menu.ID, namaMenu:menu.NamaMenu, harga:Number(menu.Harga), qty:1, kantinId:menu.KantinID, stok:Number(menu.Stok)}];
      toast('Keranjang diperbarui', 'success'); renderSiswaContent();
    });
    return;
  }
  const existing = STATE.cart.find(i => i.menuId === menu.ID);
  if(existing) existing.qty += 1;
  else STATE.cart.push({menuId:menu.ID, namaMenu:menu.NamaMenu, harga:Number(menu.Harga), qty:1, kantinId:menu.KantinID, stok:Number(menu.Stok)});
  toast('Ditambahkan ke keranjang', 'success');
  renderSiswaShell();
}
function changeCartQty(menuId, delta){
  const item = STATE.cart.find(i => i.menuId === menuId);
  if(!item) return;
  item.qty += delta;
  if(item.qty > item.stok){ item.qty = item.stok; toast('Stok tidak mencukupi', 'warning'); }
  if(item.qty <= 0) STATE.cart = STATE.cart.filter(i => i.menuId !== menuId);
  renderSiswaShell();
}
function doToggleFavorit(menuId){
  call('toggleFavorit', STATE.token, menuId).then(res => {
    if(res.success) toast(res.message, 'success'); else toast(res.message, 'error');
  });
}

/* ---------- KERANJANG ---------- */
function renderKeranjangPage(c){
  if(!STATE.cart.length){ c.innerHTML = emptyState('shopping_cart','Keranjang Anda masih kosong') + `<div style="text-align:center;"><button class="btn btn-primary" onclick="navigate('beranda')">Pesan Sekarang</button></div>`; return; }
  c.innerHTML = `
    <div class="card">
      ${STATE.cart.map(i => `
        <div class="flex-between" style="padding:12px 0; border-bottom:1px solid var(--border);">
          <div><h4 style="font-size:13.5px; font-weight:600;">${i.namaMenu}</h4><p class="text-muted text-sm">${rupiah(i.harga)} x ${i.qty}</p></div>
          <div class="qty-control">
            <button onclick="changeCartQty('${i.menuId}',-1)">-</button><b>${i.qty}</b>
            <button onclick="changeCartQty('${i.menuId}',1)">+</button>
          </div>
        </div>`).join('')}
      <div class="flex-between" style="padding-top:16px;">
        <b>Total</b><b style="color:var(--primary-dark); font-size:16px;">${rupiah(cartTotal())}</b>
      </div>
    </div>
    <button class="btn btn-primary btn-block" style="margin-top:18px;" onclick="navigate('checkout')">Lanjut ke Checkout</button>
  `;
}

/* ---------- CHECKOUT ---------- */
function renderCheckoutPage(c){
  if(!STATE.cart.length){ navigate('keranjang'); return; }
  c.innerHTML = `
    <div class="step-row">
      <div class="step-dot active">1</div><div class="step-line"></div>
      <div class="step-dot">2</div><div class="step-line"></div>
      <div class="step-dot">3</div>
    </div>
    <div class="card mb-16">
      <div class="section-title">Ringkasan Pesanan</div>
      ${STATE.cart.map(i => `<div class="flex-between text-sm" style="padding:6px 0;"><span>${i.namaMenu} x${i.qty}</span><span>${rupiah(i.harga*i.qty)}</span></div>`).join('')}
      <hr class="sep">
      <div class="flex-between"><b>Total Pembayaran</b><b style="color:var(--primary-dark);">${rupiah(cartTotal())}</b></div>
    </div>
    <div class="card">
      <div class="section-title">Pilih Metode Pembayaran</div>
      <div class="grid grid-2">
        <div class="tab-pill" id="pay-qris" onclick="selectPayMethod('QRIS')" style="text-align:center; padding:16px;"><span class="material-icons">qr_code_2</span><br>QRIS</div>
        <div class="tab-pill" id="pay-tunai" onclick="selectPayMethod('Tunai')" style="text-align:center; padding:16px;"><span class="material-icons">payments</span><br>Tunai</div>
      </div>
    </div>
    <button class="btn btn-primary btn-block" style="margin-top:18px;" id="btn-checkout" disabled onclick="submitCheckout()">Buat Pesanan</button>
  `;
}
let selectedPayMethod = null;
function selectPayMethod(m){
  selectedPayMethod = m;
  document.getElementById('pay-qris').classList.toggle('active', m==='QRIS');
  document.getElementById('pay-tunai').classList.toggle('active', m==='Tunai');
  document.getElementById('btn-checkout').disabled = false;
}
function submitCheckout(){
  const kantinId = STATE.cart[0].kantinId;
  const items = STATE.cart.map(i => ({menuId:i.menuId, qty:i.qty}));
  call('checkoutPesanan', STATE.token, kantinId, items, selectedPayMethod).then(res => {
    if(!res.success){ toast(res.message,'error'); return; }
    STATE.cart = [];
    toast('Pesanan berhasil dibuat!', 'success');
    if(res.data.metodeBayar === 'QRIS'){
      navigate('pembayaran', { pesananId: res.data.pesananId });
    } else {
      navigate('detailRiwayat', { pesananId: res.data.pesananId });
    }
  }).catch(e => toast(e.message,'error'));
}

/* ---------- PEMBAYARAN QRIS ---------- */
function renderPembayaranPage(c){
  const pesananId = STATE.params.pesananId;
  call('getQrisPesanan', STATE.token, pesananId).then(res => {
    if(!res.success){ toast(res.message,'error'); navigate('riwayat'); return; }
    c.innerHTML = `
      <div class="card" style="text-align:center; max-width:380px; margin:0 auto;">
        <p class="text-muted text-sm mb-8">Scan QRIS untuk membayar</p>
        <div id="qr-canvas" style="display:flex; justify-content:center; margin-bottom:14px;"></div>
        <h3 style="color:var(--primary-dark); font-size:20px;">${rupiah(res.data.Jumlah)}</h3>
        <p class="text-muted text-sm mb-16">Berlaku sampai ${tanggalIndo(res.data.ExpiredAt)}</p>
        <button class="btn btn-primary btn-block" onclick="claimSudahBayar('${pesananId}')">Saya Sudah Bayar</button>
        <p class="text-muted text-sm" style="margin-top:12px;">Setelah menekan tombol ini, pemilik kantin akan mengonfirmasi pembayaran Anda.</p>
      </div>`;
    new QRCode(document.getElementById('qr-canvas'), { text: res.data.QRString, width:180, height:180, colorDark:'#232323' });
  });
}
function claimSudahBayar(pesananId){
  call('konfirmasiSudahBayarQris', STATE.token, pesananId).then(res => {
    if(res.success){ toast(res.message,'success'); navigate('detailRiwayat', {pesananId}); } else toast(res.message,'error');
  });
}

/* ---------- FAVORIT ---------- */
function renderFavoritSiswa(c){
  call('getFavoritList', STATE.token).then(res => {
    if(!res.success){ toast(res.message,'error'); return; }
    if(!res.data.length){ c.innerHTML = emptyState('favorite_border','Belum ada menu favorit'); return; }
    c.innerHTML = `<div class="grid grid-3" id="menu-grid"></div>`;
    renderMenuGrid(res.data);
  });
}

/* ---------- RIWAYAT ---------- */
function renderRiwayatSiswa(c){
  call('getRiwayatSiswa', STATE.token, STATE.params.page || 1, 10).then(res => {
    if(!res.success){ toast(res.message,'error'); return; }
    if(!res.data.items.length){ c.innerHTML = emptyState('receipt_long','Belum ada riwayat transaksi'); return; }
    c.innerHTML = `<div id="riwayat-list"></div><div class="pagination" id="riwayat-pagination"></div>`;
    document.getElementById('riwayat-list').innerHTML = res.data.items.map(p => `
      <div class="card mb-16" style="cursor:pointer;" onclick="navigate('detailRiwayat',{pesananId:'${p.ID}'})">
        <div class="flex-between mb-8"><b>${p.NamaKantin}</b><span class="badge ${statusBadgeClass(p.StatusPesanan)}">${p.StatusPesanan}</span></div>
        <div class="flex-between text-sm text-muted"><span>${tanggalIndo(p.CreatedAt)}</span><span>${p.MetodeBayar}</span></div>
        <div class="flex-between" style="margin-top:8px;"><span class="text-sm">ID: ${p.ID}</span><b style="color:var(--primary-dark);">${rupiah(p.TotalHarga)}</b></div>
      </div>`).join('');
    renderPagination('riwayat-pagination', res.data.page, res.data.totalPages, pg => { STATE.params.page = pg; renderSiswaContent(); });
  });
}
function renderDetailRiwayatPage(c){
  call('getDetailPesanan', STATE.token, STATE.params.pesananId).then(res => {
    if(!res.success){ toast(res.message,'error'); return; }
    const {pesanan, items, namaKantin} = res.data;
    c.innerHTML = `
      <div class="card mb-16">
        <div class="flex-between mb-8"><h3 style="font-size:15px;">${namaKantin}</h3><span class="badge ${statusBadgeClass(pesanan.StatusPesanan)}">${pesanan.StatusPesanan}</span></div>
        <p class="text-muted text-sm">ID Pesanan: ${pesanan.ID}</p>
        <p class="text-muted text-sm">${tanggalIndo(pesanan.CreatedAt)}</p>
      </div>
      <div class="card mb-16">
        <div class="section-title">Item Pesanan</div>
        ${items.map(i => `<div class="flex-between text-sm" style="padding:6px 0;"><span>${i.NamaMenu} x${i.Qty}</span><span>${rupiah(i.Subtotal)}</span></div>`).join('')}
        <hr class="sep"><div class="flex-between"><b>Total</b><b style="color:var(--primary-dark);">${rupiah(pesanan.TotalHarga)}</b></div>
      </div>
      <div class="card">
        <div class="flex-between text-sm"><span>Metode Bayar</span><b>${pesanan.MetodeBayar}</b></div>
        <div class="flex-between text-sm" style="margin-top:8px;"><span>Status Bayar</span><span class="badge ${statusBadgeClass(pesanan.StatusBayar)}">${pesanan.StatusBayar}</span></div>
      </div>
      ${pesanan.MetodeBayar==='QRIS' && pesanan.StatusBayar!=='Lunas' ? `<button class="btn btn-primary btn-block" style="margin-top:16px;" onclick="navigate('pembayaran',{pesananId:'${pesanan.ID}'})">Lihat QRIS</button>` : ''}
    `;
  });
}

/* ---------- NOTIFIKASI (generik, dipakai semua role) ---------- */
function renderNotifikasiPage(c){
  call('getNotifikasi', STATE.token).then(res => {
    if(!res.success){ toast(res.message,'error'); return; }
    if(!res.data.length){ c.innerHTML = emptyState('notifications_none','Belum ada notifikasi'); return; }
    const icons = {success:'check_circle', error:'cancel', warning:'warning', info:'info'};
    c.innerHTML = res.data.map(n => `
      <div class="card mb-16" style="display:flex; gap:12px; ${n.IsRead? 'opacity:.6;':''}" onclick="call('markNotifikasiRead', STATE.token, '${n.ID}')">
        <span class="material-icons" style="color:var(--primary);">${icons[n.Tipe]||'info'}</span>
        <div><p class="text-sm">${n.Pesan}</p><p class="text-muted text-sm" style="margin-top:4px;">${tanggalIndo(n.CreatedAt)}</p></div>
      </div>`).join('');
  });
}

/* ---------- PROFIL SISWA ---------- */
function renderProfilSiswa(c){
  call('getProfil', STATE.token).then(res => {
    if(!res.success){ toast(res.message,'error'); return; }
    const u = res.data;
    c.innerHTML = `
      <div class="card mb-16" style="text-align:center;">
        <div style="width:70px;height:70px;border-radius:50%; background:var(--primary-light); display:flex; align-items:center; justify-content:center; margin:0 auto 10px;">
          <span class="material-icons" style="font-size:32px; color:var(--primary);">person</span>
        </div>
        <h3 style="font-size:16px;">${u.Nama}</h3>
        <p class="text-muted text-sm">${u.Email}</p>
      </div>
      <div class="card mb-16">
        <div class="input-group"><label>Nama Lengkap</label><div class="input-wrap no-icon"><input id="edit-nama" value="${u.Nama}"></div></div>
        <div class="input-group"><label>Kelas</label><div class="input-wrap no-icon"><input id="edit-kelas" value="${u.Kelas}"></div></div>
        <button class="btn btn-primary btn-block" onclick="simpanProfilSiswa()">Simpan Perubahan</button>
      </div>
      <div class="card">
        <div class="section-title">Ganti Password</div>
        <div class="input-group"><label>Password Lama</label><div class="input-wrap no-icon"><input type="password" id="old-pw"></div></div>
        <div class="input-group"><label>Password Baru</label><div class="input-wrap no-icon"><input type="password" id="new-pw"></div></div>
        <button class="btn btn-outline btn-block" onclick="gantiPasswordSiswa()">Ubah Password</button>
      </div>
      <button class="btn btn-danger btn-block" style="margin-top:16px;" onclick="doLogout()"><span class="material-icons">logout</span>Logout</button>
    `;
  });
}
function simpanProfilSiswa(){
  const nama = document.getElementById('edit-nama').value.trim();
  const kelas = document.getElementById('edit-kelas').value.trim();
  call('updateProfil', STATE.token, nama, kelas).then(res => {
    if(res.success){ toast(res.message,'success'); STATE.profile.nama = nama; } else toast(res.message,'error');
  });
}
function gantiPasswordSiswa(){
  const oldPw = document.getElementById('old-pw').value;
  const newPw = document.getElementById('new-pw').value;
  call('changePassword', STATE.token, oldPw, newPw).then(res => {
    if(res.success) toast(res.message,'success'); else toast(res.message,'error');
  });
}

/* ---------- FAQ ---------- */
function renderFAQPage(c){
  const faqs = [
    {q:'Bagaimana cara memesan makanan?', a:'Pilih kantin, pilih menu, tambahkan ke keranjang, lalu checkout dan pilih metode pembayaran.'},
    {q:'Apakah QRIS di sini pembayaran asli?', a:'QRIS pada aplikasi ini bersifat simulasi untuk keperluan pembelajaran. Setelah menekan "Saya Sudah Bayar", pemilik kantin akan mengonfirmasi secara manual.'},
    {q:'Bagaimana jika pesanan tidak diproses?', a:'Hubungi pemilik kantin terkait langsung, atau laporkan ke admin sekolah.'},
    {q:'Bisakah membatalkan pesanan?', a:'Saat ini pembatalan pesanan dilakukan melalui pemilik kantin secara langsung.'}
  ];
  c.innerHTML = faqs.map(f => `<div class="card mb-16"><b class="text-sm">${f.q}</b><p class="text-muted text-sm" style="margin-top:6px;">${f.a}</p></div>`).join('');
}

/* ---------- PENGATURAN ---------- */
function renderPengaturanPage(c){
  c.innerHTML = `
    <div class="card">
      <div class="flex-between">
        <div><b class="text-sm">Mode Gelap</b><p class="text-muted text-sm">Aktifkan tampilan gelap untuk kenyamanan mata</p></div>
        <label class="switch-wrap">
          <input type="checkbox" id="dark-toggle" ${STATE.darkMode?'checked':''} onchange="toggleDarkMode(this.checked)" style="width:44px;height:24px;">
        </label>
      </div>
    </div>`;
}
function toggleDarkMode(v){
  STATE.darkMode = v;
  document.body.classList.toggle('dark', v);
}

/* =====================================================================
   ==================  KANTIN SHELL & PAGES  ===========================
===================================================================== */
const KANTIN_NAV = [
  {key:'dashboard', label:'Dashboard', icon:'dashboard'},
  {key:'kelolaMenu', label:'Kelola Menu', icon:'restaurant_menu'},
  {key:'kelolaPesanan', label:'Pesanan', icon:'receipt_long'},
  {key:'laporan', label:'Laporan', icon:'bar_chart'},
  {key:'profilKantin', label:'Profil', icon:'storefront'},
];
function renderKantinShell(){
  const app = document.getElementById('app');
  app.innerHTML = `
  <div class="app-shell">
    <div class="sidebar">
      <div class="sidebar-brand"><span class="material-icons">storefront</span><b>Kantin <span>Digital</span></b></div>
      ${KANTIN_NAV.map(n => `<div class="nav-item ${STATE.page===n.key?'active':''}" onclick="navigate('${n.key}')"><span class="material-icons">${n.icon}</span>${n.label}</div>`).join('')}
      <div style="flex:1"></div>
      <div class="nav-item" onclick="doLogout()"><span class="material-icons">logout</span>Logout</div>
    </div>
    <div class="main-area">
      <div class="topbar"><h2>${kantinPageTitle()}</h2>
        <div class="topbar-actions"><div class="icon-btn" onclick="navigate('notifikasi')"><span class="material-icons">notifications</span></div></div>
      </div>
      <div class="content-area" id="content-area"></div>
    </div>
  </div>
  <div class="bottom-nav"><div class="bottom-nav-inner">
    ${KANTIN_NAV.map(n => `<div class="bn-item ${STATE.page===n.key?'active':''}" onclick="navigate('${n.key}')"><span class="material-icons">${n.icon}</span>${n.label}</div>`).join('')}
  </div></div>`;
  renderKantinContent();
}
function kantinPageTitle(){
  const map = {dashboard:'Dashboard Kantin', kelolaMenu:'Kelola Menu', kelolaPesanan:'Kelola Pesanan', laporan:'Laporan Penjualan', profilKantin:'Profil Kantin', notifikasi:'Notifikasi'};
  return map[STATE.page] || 'Dashboard';
}
function renderKantinContent(){
  const c = document.getElementById('content-area');
  const routes = {dashboard:renderKantinDashboard, kelolaMenu:renderKantinKelolaMenu, kelolaPesanan:renderKantinKelolaPesanan,
    laporan:renderKantinLaporan, profilKantin:renderKantinProfil, notifikasi:renderNotifikasiPage};
  (routes[STATE.page] || renderKantinDashboard)(c);
}

function renderKantinDashboard(c){
  call('kantinGetDashboard', STATE.token).then(res => {
    if(!res.success){ toast(res.message,'error'); return; }
    const d = res.data;
    c.innerHTML = `
      <div class="grid grid-4 mb-24">
        ${statCard('inventory_2', d.totalMenu, 'Total Menu')}
        ${statCard('hourglass_top', d.pesananMenunggu, 'Menunggu Konfirmasi')}
        ${statCard('local_fire_department', d.pesananDiproses, 'Diproses')}
        ${statCard('payments', rupiah(d.totalPendapatan), 'Total Pendapatan')}
      </div>
      <div class="card">
        <div class="section-title">Pesanan Terbaru</div>
        <div class="table-wrap"><table><tr><th>ID</th><th>Total</th><th>Metode</th><th>Status</th><th>Tanggal</th></tr>
        ${d.pesananTerbaru.map(p => `<tr><td>${p.ID}</td><td>${rupiah(p.TotalHarga)}</td><td>${p.MetodeBayar}</td><td><span class="badge ${statusBadgeClass(p.StatusPesanan)}">${p.StatusPesanan}</span></td><td>${tanggalIndo(p.CreatedAt)}</td></tr>`).join('')}
        </table></div>
      </div>`;
  });
}
function statCard(icon, value, label){
  return `<div class="card stat-card"><div class="stat-icon"><span class="material-icons">${icon}</span></div><div><h3>${value}</h3><p>${label}</p></div></div>`;
}

/* ---------- KELOLA MENU (KANTIN) ---------- */
let kantinMenuPage = 1, kantinMenuSearch = '';
function renderKantinKelolaMenu(c){
  c.innerHTML = `
    <div class="flex-between mb-16">
      <div class="input-wrap" style="max-width:280px;"><span class="material-icons">search</span><input placeholder="Cari menu..." oninput="kantinMenuSearch=this.value; kantinMenuPage=1; renderKantinContent();"></div>
      <button class="btn btn-primary" onclick="openFormMenu()"><span class="material-icons">add</span>Tambah Menu</button>
    </div>
    <div class="table-wrap"><table id="tbl-menu"><tr><th>Foto</th><th>Nama</th><th>Harga</th><th>Stok</th><th>Status</th><th>Aksi</th></tr></table></div>
    <div class="pagination" id="menu-kantin-pagination"></div>`;
  call('kantinGetMenu', STATE.token, kantinMenuSearch, kantinMenuPage, 8).then(res => {
    if(!res.success){ toast(res.message,'error'); return; }
    const tbl = document.getElementById('tbl-menu');
    if(!res.data.items.length){ tbl.innerHTML += `<tr><td colspan="6" style="text-align:center;color:var(--text-muted);padding:30px;">Belum ada menu</td></tr>`; return; }
    res.data.items.forEach(m => {
      tbl.innerHTML += `<tr>
        <td><div style="width:40px;height:40px;border-radius:8px;background:var(--gray-soft); display:flex; align-items:center; justify-content:center; overflow:hidden;">${m.FotoURL?`<img src="${m.FotoURL}" style="width:100%;height:100%;object-fit:cover;">`:'<span class="material-icons" style="font-size:18px;color:var(--text-muted);">ramen_dining</span>'}</div></td>
        <td>${m.NamaMenu}</td><td>${rupiah(m.Harga)}</td><td>${m.Stok}</td>
        <td><span class="badge ${m.Status==='Tersedia'?'badge-green':'badge-red'}">${m.Status}</span></td>
        <td style="white-space:nowrap;">
          <button class="btn btn-outline btn-sm" onclick='openFormMenu(${JSON.stringify(m)})'><span class="material-icons" style="font-size:14px;">edit</span></button>
          <button class="btn btn-outline btn-sm" onclick="kantinToggleMenu('${m.ID}','${m.Status==='Tersedia'?'Habis':'Tersedia'}')"><span class="material-icons" style="font-size:14px;">sync</span></button>
          <button class="btn btn-danger btn-sm" onclick="hapusMenu('${m.ID}')"><span class="material-icons" style="font-size:14px;">delete</span></button>
        </td></tr>`;
    });
    renderPagination('menu-kantin-pagination', res.data.page, res.data.totalPages, pg => { kantinMenuPage=pg; renderKantinContent(); });
  });
}
function openFormMenu(menu){
  call('getKategoriList', STATE.token).then(catRes => {
    const kategori = catRes.success ? catRes.data : [];
    const isEdit = !!menu;
    openModal(isEdit ? 'Edit Menu' : 'Tambah Menu', `
      <div class="input-group"><label>Nama Menu</label><div class="input-wrap no-icon"><input id="m-nama" value="${isEdit?menu.NamaMenu:''}"></div></div>
      <div class="input-group"><label>Kategori</label><div class="input-wrap no-icon"><select id="m-kategori">
        ${kategori.map(k=>`<option value="${k.ID}" ${isEdit && menu.KategoriID===k.ID?'selected':''}>${k.NamaKategori}</option>`).join('')}</select></div></div>
      <div class="grid grid-2">
        <div class="input-group"><label>Harga</label><div class="input-wrap no-icon"><input type="number" id="m-harga" value="${isEdit?menu.Harga:''}"></div></div>
        <div class="input-group"><label>Stok</label><div class="input-wrap no-icon"><input type="number" id="m-stok" value="${isEdit?menu.Stok:''}"></div></div>
      </div>
      <div class="input-group"><label>Deskripsi</label><div class="input-wrap no-icon"><textarea id="m-deskripsi" rows="2">${isEdit?(menu.Deskripsi||''):''}</textarea></div></div>
      <div class="input-group"><label>Foto Menu (maks 2MB)</label><div class="input-wrap no-icon"><input type="file" id="m-foto" accept="image/*"></div></div>
    `, `<button class="btn btn-outline" onclick="closeModal()">Batal</button><button class="btn btn-primary" onclick="simpanMenu(${isEdit?`'${menu.ID}'`:'null'})">Simpan</button>`);
  });
}
function simpanMenu(menuId){
  const nama = document.getElementById('m-nama').value.trim();
  const kategori = document.getElementById('m-kategori').value;
  const harga = document.getElementById('m-harga').value;
  const stok = document.getElementById('m-stok').value;
  const deskripsi = document.getElementById('m-deskripsi').value.trim();
  const fotoInput = document.getElementById('m-foto');

  const doSave = (fotoBase64) => {
    const fn = menuId ? 'kantinUpdateMenu' : 'kantinAddMenu';
    const args = menuId ? [STATE.token, menuId, nama, kategori, harga, stok, deskripsi, fotoBase64]
                         : [STATE.token, nama, kategori, harga, stok, deskripsi, fotoBase64];
    call(fn, ...args).then(res => {
      if(res.success){ toast(res.message,'success'); closeModal(); renderKantinContent(); } else toast(res.message,'error');
    });
  };
  if(fotoInput.files && fotoInput.files[0]){
    const reader = new FileReader();
    reader.onload = e => doSave(e.target.result);
    reader.readAsDataURL(fotoInput.files[0]);
  } else { doSave(null); }
}
function kantinToggleMenu(menuId, status){
  call('kantinToggleStatusMenu', STATE.token, menuId, status).then(res => {
    if(res.success){ toast(res.message,'success'); renderKantinContent(); } else toast(res.message,'error');
  });
}
function hapusMenu(menuId){
  confirmDialog('Menu yang dihapus tidak dapat dikembalikan. Lanjutkan?', () => {
    call('kantinDeleteMenu', STATE.token, menuId).then(res => {
      if(res.success){ toast(res.message,'success'); renderKantinContent(); } else toast(res.message,'error');
    });
  });
}

/* ---------- KELOLA PESANAN (KANTIN) ---------- */
let kantinPesananFilter = '';
function renderKantinKelolaPesanan(c){
  const statuses = ['','Menunggu Konfirmasi','Diproses','Siap Diambil','Selesai'];
  c.innerHTML = `
    <div class="tabs-line">
      ${statuses.map(s => `<div class="tab-pill ${kantinPesananFilter===s?'active':''}" onclick="kantinPesananFilter='${s}'; renderKantinContent();">${s||'Semua'}</div>`).join('')}
    </div>
    <div id="pesanan-list"></div>`;
  call('kantinGetPesanan', STATE.token, kantinPesananFilter, 1, 20).then(res => {
    if(!res.success){ toast(res.message,'error'); return; }
    const el = document.getElementById('pesanan-list');
    if(!res.data.items.length){ el.innerHTML = emptyState('receipt_long','Belum ada pesanan'); return; }
    el.innerHTML = res.data.items.map(p => `
      <div class="card mb-16">
        <div class="flex-between mb-8"><b>${p.NamaSiswa}</b><span class="badge ${statusBadgeClass(p.StatusPesanan)}">${p.StatusPesanan}</span></div>
        <p class="text-muted text-sm">ID: ${p.ID} • ${tanggalIndo(p.CreatedAt)} • ${p.MetodeBayar}</p>
        <div class="flex-between" style="margin-top:8px;">
          <b style="color:var(--primary-dark);">${rupiah(p.TotalHarga)}</b>
          <span class="badge ${p.StatusBayar==='Lunas'?'badge-green':'badge-orange'}">${p.StatusBayar}</span>
        </div>
        <div style="margin-top:12px; display:flex; gap:8px; flex-wrap:wrap;">
          <button class="btn btn-outline btn-sm" onclick="lihatDetailPesananKantin('${p.ID}')">Detail</button>
          ${p.StatusBayar!=='Lunas' ? `<button class="btn btn-success btn-sm" onclick="konfirmasiBayarKantin('${p.ID}')">Konfirmasi Bayar</button>` : ''}
          ${p.StatusPesanan==='Menunggu Konfirmasi' && p.StatusBayar==='Lunas' ? `<button class="btn btn-primary btn-sm" onclick="updateStatusKantin('${p.ID}','Diproses')">Proses Pesanan</button>` : ''}
          ${p.StatusPesanan==='Diproses' ? `<button class="btn btn-primary btn-sm" onclick="updateStatusKantin('${p.ID}','Siap Diambil')">Tandai Siap</button>` : ''}
          ${p.StatusPesanan==='Siap Diambil' ? `<button class="btn btn-primary btn-sm" onclick="updateStatusKantin('${p.ID}','Selesai')">Selesaikan</button>` : ''}
        </div>
      </div>`).join('');
  });
}
function konfirmasiBayarKantin(pesananId){
  call('kantinKonfirmasiPembayaran', STATE.token, pesananId).then(res => {
    if(res.success){ toast(res.message,'success'); renderKantinContent(); } else toast(res.message,'error');
  });
}
function updateStatusKantin(pesananId, status){
  call('kantinUpdateStatusPesanan', STATE.token, pesananId, status).then(res => {
    if(res.success){ toast(res.message,'success'); renderKantinContent(); } else toast(res.message,'error');
  });
}
function lihatDetailPesananKantin(pesananId){
  call('getDetailPesanan', STATE.token, pesananId).then(res => {
    if(!res.success){ toast(res.message,'error'); return; }
    const {pesanan, items, namaSiswa} = res.data;
    openModal('Detail Pesanan', `
      <p class="text-sm"><b>Siswa:</b> ${namaSiswa}</p>
      <p class="text-sm"><b>Status:</b> ${pesanan.StatusPesanan}</p>
      <hr class="sep">
      ${items.map(i => `<div class="flex-between text-sm" style="padding:4px 0;"><span>${i.NamaMenu} x${i.Qty}</span><span>${rupiah(i.Subtotal)}</span></div>`).join('')}
      <hr class="sep"><div class="flex-between"><b>Total</b><b>${rupiah(pesanan.TotalHarga)}</b></div>
    `, `<button class="btn btn-outline" onclick="closeModal()">Tutup</button>`);
  });
}

/* ---------- LAPORAN (KANTIN) ---------- */
function renderKantinLaporan(c){
  c.innerHTML = `<div class="card mb-16"><canvas id="chart-laporan" height="90"></canvas></div><div id="laporan-stats" class="grid grid-2"></div>`;
  call('kantinGetLaporanPenjualan', STATE.token, '', '').then(res => {
    if(!res.success){ toast(res.message,'error'); return; }
    document.getElementById('laporan-stats').innerHTML = `
      ${statCard('payments', rupiah(res.data.totalPendapatan), 'Total Pendapatan')}
      ${statCard('receipt_long', res.data.totalTransaksi, 'Total Transaksi Selesai')}
    `;
    const ctx = document.getElementById('chart-laporan');
    new Chart(ctx, { type:'line', data:{ labels: res.data.grafik.map(g=>g.tanggal), datasets:[{label:'Pendapatan', data:res.data.grafik.map(g=>g.total), borderColor:'#FF7A29', backgroundColor:'rgba(255,122,41,0.15)', fill:true, tension:.3 }] }, options:{ plugins:{legend:{display:false}} } });
  });
}

/* ---------- PROFIL KANTIN ---------- */
function renderKantinProfil(c){
  call('getProfilKantin', STATE.token).then(res => {
    if(!res.success){ toast(res.message,'error'); return; }
    const k = res.data;
    c.innerHTML = `
      <div class="card">
        <div class="input-group"><label>Nama Kantin</label><div class="input-wrap no-icon"><input id="k-nama" value="${k.NamaKantin}"></div></div>
        <div class="input-group"><label>Deskripsi</label><div class="input-wrap no-icon"><textarea id="k-deskripsi" rows="3">${k.Deskripsi||''}</textarea></div></div>
        <div class="input-group"><label>Foto Kantin</label><div class="input-wrap no-icon"><input type="file" id="k-foto" accept="image/*"></div></div>
        <button class="btn btn-primary btn-block" onclick="simpanProfilKantin()">Simpan Perubahan</button>
      </div>
      <button class="btn btn-danger btn-block" style="margin-top:16px;" onclick="doLogout()"><span class="material-icons">logout</span>Logout</button>
    `;
  });
}
function simpanProfilKantin(){
  const nama = document.getElementById('k-nama').value.trim();
  const deskripsi = document.getElementById('k-deskripsi').value.trim();
  const fotoInput = document.getElementById('k-foto');
  const doSave = (foto) => call('updateProfilKantin', STATE.token, nama, deskripsi, foto).then(res => {
    if(res.success) toast(res.message,'success'); else toast(res.message,'error');
  });
  if(fotoInput.files && fotoInput.files[0]){ const r = new FileReader(); r.onload = e => doSave(e.target.result); r.readAsDataURL(fotoInput.files[0]); }
  else doSave(null);
}

/* =====================================================================
   ==================  ADMIN SHELL & PAGES  ============================
===================================================================== */
const ADMIN_NAV = [
  {key:'dashboard', label:'Dashboard', icon:'dashboard'},
  {key:'kelolaUser', label:'Kelola User', icon:'people'},
  {key:'kelolaKantin', label:'Kelola Kantin', icon:'storefront'},
  {key:'kelolaMenuAdmin', label:'Kelola Menu', icon:'restaurant_menu'},
  {key:'kelolaTransaksi', label:'Transaksi', icon:'receipt_long'},
  {key:'laporanAdmin', label:'Statistik', icon:'bar_chart'},
  {key:'pengaturanAdmin', label:'Pengaturan', icon:'settings'},
];
function renderAdminShell(){
  const app = document.getElementById('app');
  app.innerHTML = `
  <div class="app-shell">
    <div class="sidebar">
      <div class="sidebar-brand"><span class="material-icons">admin_panel_settings</span><b>Kantin <span>Digital</span></b></div>
      ${ADMIN_NAV.map(n => `<div class="nav-item ${STATE.page===n.key?'active':''}" onclick="navigate('${n.key}')"><span class="material-icons">${n.icon}</span>${n.label}</div>`).join('')}
      <div style="flex:1"></div>
      <div class="nav-item" onclick="doLogout()"><span class="material-icons">logout</span>Logout</div>
    </div>
    <div class="main-area">
      <div class="topbar"><h2>${adminPageTitle()}</h2>
        <div class="topbar-actions"><div class="icon-btn" onclick="navigate('notifikasi')"><span class="material-icons">notifications</span></div></div>
      </div>
      <div class="content-area" id="content-area"></div>
    </div>
  </div>
  <div class="bottom-nav"><div class="bottom-nav-inner">
    ${ADMIN_NAV.slice(0,5).map(n => `<div class="bn-item ${STATE.page===n.key?'active':''}" onclick="navigate('${n.key}')"><span class="material-icons">${n.icon}</span>${n.label}</div>`).join('')}
  </div></div>`;
  renderAdminContent();
}
function adminPageTitle(){
  const map = {dashboard:'Dashboard Admin', kelolaUser:'Kelola User', kelolaKantin:'Kelola Kantin', kelolaMenuAdmin:'Kelola Semua Menu',
  kelolaTransaksi:'Kelola Transaksi & Pembayaran', laporanAdmin:'Statistik & Export', pengaturanAdmin:'Pengaturan Sistem', notifikasi:'Notifikasi'};
  return map[STATE.page] || 'Dashboard';
}
function renderAdminContent(){
  const c = document.getElementById('content-area');
  const routes = {dashboard:renderAdminDashboard, kelolaUser:renderAdminKelolaUser, kelolaKantin:renderAdminKelolaKantin,
    kelolaMenuAdmin:renderAdminKelolaMenu, kelolaTransaksi:renderAdminKelolaTransaksi, laporanAdmin:renderAdminLaporan,
    pengaturanAdmin:renderAdminPengaturan, notifikasi:renderNotifikasiPage};
  (routes[STATE.page] || renderAdminDashboard)(c);
}

function renderAdminDashboard(c){
  call('adminGetDashboard', STATE.token).then(res => {
    if(!res.success){ toast(res.message,'error'); return; }
    const d = res.data;
    c.innerHTML = `
      <div class="grid grid-4 mb-24">
        ${statCard('school', d.totalSiswa, 'Total Siswa')}
        ${statCard('storefront', d.totalKantin, 'Total Kantin')}
        ${statCard('restaurant_menu', d.totalMenu, 'Total Menu')}
        ${statCard('payments', rupiah(d.totalPendapatan), 'Total Pendapatan')}
      </div>
      <div class="card"><canvas id="chart-admin" height="90"></canvas></div>`;
    new Chart(document.getElementById('chart-admin'), { type:'bar', data:{ labels:d.grafik.map(g=>g.tanggal), datasets:[{label:'Pendapatan', data:d.grafik.map(g=>g.total), backgroundColor:'#FF7A29'}] }, options:{plugins:{legend:{display:false}}} });
  });
}

/* ---------- ADMIN: KELOLA USER ---------- */
let adminUserPage = 1, adminUserSearch = '';
function renderAdminKelolaUser(c){
  c.innerHTML = `
    <div class="search-bar"><div class="input-wrap"><span class="material-icons">search</span><input placeholder="Cari siswa..." oninput="adminUserSearch=this.value; adminUserPage=1; renderAdminContent();"></div></div>
    <div class="table-wrap"><table id="tbl-user"><tr><th>Nama</th><th>Email</th><th>Kelas</th><th>Status</th><th>Aksi</th></tr></table></div>
    <div class="pagination" id="user-pagination"></div>`;
  call('adminGetUsers', STATE.token, adminUserSearch, adminUserPage, 10).then(res => {
    if(!res.success){ toast(res.message,'error'); return; }
    const tbl = document.getElementById('tbl-user');
    res.data.items.forEach(u => {
      tbl.innerHTML += `<tr><td>${u.Nama}</td><td>${u.Email}</td><td>${u.Kelas}</td>
        <td><span class="badge ${u.Status==='Aktif'?'badge-green':'badge-red'}">${u.Status}</span></td>
        <td><button class="btn btn-outline btn-sm" onclick="toggleUserStatus('${u.ID}','${u.Status==='Aktif'?'Nonaktif':'Aktif'}')">${u.Status==='Aktif'?'Nonaktifkan':'Aktifkan'}</button>
        <button class="btn btn-danger btn-sm" onclick="hapusUser('${u.ID}')"><span class="material-icons" style="font-size:14px;">delete</span></button></td></tr>`;
    });
    renderPagination('user-pagination', res.data.page, res.data.totalPages, pg => { adminUserPage=pg; renderAdminContent(); });
  });
}
function toggleUserStatus(id, status){
  call('adminSetUserStatus', STATE.token, id, status).then(res => { if(res.success){toast(res.message,'success'); renderAdminContent();} else toast(res.message,'error'); });
}
function hapusUser(id){
  confirmDialog('Hapus akun siswa ini secara permanen?', () => {
    call('adminDeleteUser', STATE.token, id).then(res => { if(res.success){toast(res.message,'success'); renderAdminContent();} else toast(res.message,'error'); });
  });
}

/* ---------- ADMIN: KELOLA KANTIN ---------- */
function renderAdminKelolaKantin(c){
  c.innerHTML = `<div class="flex-between mb-16"><div></div><button class="btn btn-primary" onclick="openFormKantin()"><span class="material-icons">add</span>Tambah Kantin</button></div>
    <div class="table-wrap"><table id="tbl-kantin"><tr><th>Nama Kantin</th><th>Username</th><th>Status</th><th>Aksi</th></tr></table></div>`;
  call('adminGetKantin', STATE.token).then(res => {
    if(!res.success){ toast(res.message,'error'); return; }
    const tbl = document.getElementById('tbl-kantin');
    res.data.forEach(k => {
      tbl.innerHTML += `<tr><td>${k.NamaKantin}</td><td>${k.Username}</td>
        <td><span class="badge ${k.Status==='Aktif'?'badge-green':'badge-red'}">${k.Status}</span></td>
        <td style="white-space:nowrap;">
          <button class="btn btn-outline btn-sm" onclick='openFormKantin(${JSON.stringify(k)})'><span class="material-icons" style="font-size:14px;">edit</span></button>
          <button class="btn btn-outline btn-sm" onclick="resetPwKantin('${k.ID}')"><span class="material-icons" style="font-size:14px;">key</span></button>
          <button class="btn btn-danger btn-sm" onclick="hapusKantin('${k.ID}')"><span class="material-icons" style="font-size:14px;">delete</span></button>
        </td></tr>`;
    });
  });
}
function openFormKantin(k){
  const isEdit = !!k;
  openModal(isEdit?'Edit Kantin':'Tambah Kantin Baru', `
    <div class="input-group"><label>Nama Kantin</label><div class="input-wrap no-icon"><input id="ak-nama" value="${isEdit?k.NamaKantin:''}"></div></div>
    ${!isEdit ? `<div class="input-group"><label>Username</label><div class="input-wrap no-icon"><input id="ak-username"></div></div>
    <div class="input-group"><label>Password</label><div class="input-wrap no-icon"><input type="password" id="ak-password"></div></div>` : ''}
    <div class="input-group"><label>Deskripsi</label><div class="input-wrap no-icon"><textarea id="ak-deskripsi" rows="2">${isEdit?(k.Deskripsi||''):''}</textarea></div></div>
    ${isEdit ? `<div class="input-group"><label>Status</label><div class="input-wrap no-icon"><select id="ak-status"><option ${k.Status==='Aktif'?'selected':''}>Aktif</option><option ${k.Status==='Nonaktif'?'selected':''}>Nonaktif</option></select></div></div>` : ''}
  `, `<button class="btn btn-outline" onclick="closeModal()">Batal</button><button class="btn btn-primary" onclick="simpanKantin(${isEdit?`'${k.ID}'`:'null'})">Simpan</button>`);
}
function simpanKantin(kantinId){
  const nama = document.getElementById('ak-nama').value.trim();
  const deskripsi = document.getElementById('ak-deskripsi').value.trim();
  if(kantinId){
    const status = document.getElementById('ak-status').value;
    call('adminUpdateKantin', STATE.token, kantinId, nama, deskripsi, status).then(res => {
      if(res.success){toast(res.message,'success'); closeModal(); renderAdminContent();} else toast(res.message,'error');
    });
  } else {
    const username = document.getElementById('ak-username').value.trim();
    const password = document.getElementById('ak-password').value;
    call('adminAddKantin', STATE.token, nama, username, password, deskripsi).then(res => {
      if(res.success){toast(res.message,'success'); closeModal(); renderAdminContent();} else toast(res.message,'error');
    });
  }
}
function resetPwKantin(id){
  openModal('Reset Password Kantin', `<div class="input-group"><label>Password Baru</label><div class="input-wrap no-icon"><input type="password" id="new-kantin-pw"></div></div>`,
    `<button class="btn btn-outline" onclick="closeModal()">Batal</button><button class="btn btn-primary" onclick="call('adminResetPasswordKantin', STATE.token, '${id}', document.getElementById('new-kantin-pw').value).then(res=>{if(res.success){toast(res.message,'success');closeModal();}else toast(res.message,'error');})">Reset</button>`);
}
function hapusKantin(id){
  confirmDialog('Menghapus kantin akan menghapus akses kantin tersebut. Lanjutkan?', () => {
    call('adminDeleteKantin', STATE.token, id).then(res => { if(res.success){toast(res.message,'success'); renderAdminContent();} else toast(res.message,'error'); });
  });
}

/* ---------- ADMIN: KELOLA SEMUA MENU ---------- */
let adminMenuPage = 1, adminMenuSearch = '';
function renderAdminKelolaMenu(c){
  c.innerHTML = `<div class="search-bar"><div class="input-wrap"><span class="material-icons">search</span><input placeholder="Cari menu..." oninput="adminMenuSearch=this.value; adminMenuPage=1; renderAdminContent();"></div></div>
    <div class="table-wrap"><table id="tbl-admin-menu"><tr><th>Nama Menu</th><th>Kantin ID</th><th>Harga</th><th>Stok</th><th>Status</th></tr></table></div>
    <div class="pagination" id="admin-menu-pagination"></div>`;
  call('adminGetAllMenu', STATE.token, adminMenuSearch, adminMenuPage, 10).then(res => {
    if(!res.success){ toast(res.message,'error'); return; }
    const tbl = document.getElementById('tbl-admin-menu');
    res.data.items.forEach(m => {
      tbl.innerHTML += `<tr><td>${m.NamaMenu}</td><td>${m.KantinID}</td><td>${rupiah(m.Harga)}</td><td>${m.Stok}</td><td><span class="badge ${m.Status==='Tersedia'?'badge-green':'badge-red'}">${m.Status}</span></td></tr>`;
    });
    renderPagination('admin-menu-pagination', res.data.page, res.data.totalPages, pg => { adminMenuPage=pg; renderAdminContent(); });
  });
}

/* ---------- ADMIN: TRANSAKSI & PEMBAYARAN ---------- */
function renderAdminKelolaTransaksi(c){
  call('adminGetAllPembayaran', STATE.token, 1, 15).then(res => {
    if(!res.success){ toast(res.message,'error'); return; }
    c.innerHTML = `<div class="table-wrap"><table><tr><th>ID Pesanan</th><th>Metode</th><th>Jumlah</th><th>Status</th><th>Dikonfirmasi</th></tr>
      ${res.data.items.map(p => `<tr><td>${p.PesananID}</td><td>${p.MetodeBayar}</td><td>${rupiah(p.Jumlah)}</td><td><span class="badge ${statusBadgeClass(p.StatusBayar)}">${p.StatusBayar}</span></td><td>${p.ConfirmedAt?tanggalIndo(p.ConfirmedAt):'-'}</td></tr>`).join('')}
      </table></div>`;
  });
}

/* ---------- ADMIN: LAPORAN & EXPORT & BACKUP ---------- */
function renderAdminLaporan(c){
  c.innerHTML = `
    <div class="grid grid-3 mb-16">
      <button class="btn btn-outline btn-block" onclick="doExportExcel()"><span class="material-icons">grid_on</span>Export Excel</button>
      <button class="btn btn-outline btn-block" onclick="doExportPDF()"><span class="material-icons">picture_as_pdf</span>Export PDF</button>
      <button class="btn btn-outline btn-block" onclick="doBackup()"><span class="material-icons">backup</span>Backup Database</button>
    </div>
    <div class="card" id="admin-stats-area"></div>`;
  call('adminGetStatistik', STATE.token).then(res => {
    if(!res.success) return;
    document.getElementById('admin-stats-area').innerHTML = `<canvas id="chart-admin2" height="90"></canvas>`;
    new Chart(document.getElementById('chart-admin2'), { type:'line', data:{ labels:res.data.grafik.map(g=>g.tanggal), datasets:[{label:'Pendapatan', data:res.data.grafik.map(g=>g.total), borderColor:'#FF7A29', fill:false}] } });
  });
}
function doExportExcel(){
  call('adminExportExcel', STATE.token).then(res => {
    if(res.success){ toast('Export berhasil, membuka file...','success'); window.open(res.data.url,'_blank'); } else toast(res.message,'error');
  });
}
function doExportPDF(){
  call('adminExportPDF', STATE.token).then(res => {
    if(res.success){ toast('Export PDF berhasil','success'); window.open(res.data.url,'_blank'); } else toast(res.message,'error');
  });
}
function doBackup(){
  call('adminBackupDatabase', STATE.token).then(res => {
    if(res.success){ toast('Backup berhasil dibuat','success'); window.open(res.data.url,'_blank'); } else toast(res.message,'error');
  });
}

/* ---------- ADMIN: PENGATURAN ---------- */
function renderAdminPengaturan(c){
  call('adminGetSetting', STATE.token).then(res => {
    if(!res.success){ toast(res.message,'error'); return; }
    c.innerHTML = `<div class="card">` + res.data.map(s => `
      <div class="input-group"><label>${s.Key}</label><div class="input-wrap no-icon"><input id="set-${s.Key}" value="${s.Value}"></div></div>
    `).join('') + `<button class="btn btn-primary btn-block" onclick="simpanSemuaSetting(${JSON.stringify(res.data.map(s=>s.Key))})">Simpan Pengaturan</button></div>
    <div class="card" style="margin-top:16px;">
      <div class="section-title">Restore Database</div>
      <div class="input-group"><label>ID Spreadsheet Backup</label><div class="input-wrap no-icon"><input id="restore-id" placeholder="Tempel ID Spreadsheet backup"></div></div>
      <button class="btn btn-danger btn-block" onclick="doRestore()">Restore Database</button>
    </div>`;
  });
}
function simpanSemuaSetting(keys){
  Promise.all(keys.map(k => call('adminUpdateSetting', STATE.token, k, document.getElementById('set-'+k).value))).then(() => toast('Pengaturan berhasil disimpan','success'));
}
function doRestore(){
  const id = document.getElementById('restore-id').value.trim();
  confirmDialog('Restore akan mengganti seluruh data aktif dengan backup ini. Lanjutkan?', () => {
    call('adminRestoreDatabase', STATE.token, id).then(res => { if(res.success) toast(res.message,'success'); else toast(res.message,'error'); });
  });
}

/* =====================================================================
   SHARED UI UTILITIES
===================================================================== */
function emptyState(icon, text){
  return `<div class="empty-state"><span class="material-icons">${icon}</span><p>${text}</p></div>`;
}
function renderPagination(containerId, currentPage, totalPages, onClick){
  const el = document.getElementById(containerId);
  if(!el || totalPages <= 1) { if(el) el.innerHTML=''; return; }
  let html = '';
  for(let i=1; i<=totalPages; i++){
    html += `<div class="page-btn ${i===currentPage?'active':''}" onclick="(${onClick.toString()})(${i})">${i}</div>`;
  }
  el.innerHTML = html;
}
function escapeStr(s){ return String(s||'').replace(/'/g,"\\'").replace(/"/g,'&quot;'); }
