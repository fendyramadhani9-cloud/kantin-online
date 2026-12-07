/**
 * =====================================================================
 * api.js — API Bridge & Fallback Engine
 * Kantin Digital SMK Negeri 1 Banyumas
 * Developer: Dias (PM + Frontend Developer)
 * =====================================================================
 * Berperan sebagai satu-satunya layer komunikasi API.
 * - Memanggil REST API backend Express jika server aktif.
 * - Otomatis fallback ke Mock Data jika server backend belum siap / offline,
 *   sehingga seluruh interaksi UI dapat diuji 100% tanpa error.
 * - Sama sekali tidak bergantung pada Google Apps Script (google.script.run / .gs).
 */

const IS_LOCAL_DEV = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';

const API_CONFIG = {
  BASE_URL: IS_LOCAL_DEV
    ? (window.location.port ? `${window.location.protocol}//${window.location.hostname}:${window.location.port}/api` : 'http://localhost:5000/api')
    : '/api',
  TIMEOUT_MS: 12000,
  ENABLE_MOCK_FALLBACK: IS_LOCAL_DEV
};

/* =====================================================================
   IN-MEMORY MOCK DATA ENGINE (FALLBACK JIKA BACKEND BELUM TERSEDIA)
===================================================================== */
const MOCK_DB = {
  kategori: [
    { ID: 'KTG-000001', NamaKategori: 'Makanan' },
    { ID: 'KTG-000002', NamaKategori: 'Minuman' },
    { ID: 'KTG-000003', NamaKategori: 'Snack' },
    { ID: 'KTG-000004', NamaKategori: 'Lainnya' }
  ],
  kantin: [
    { ID: 'KTN-000001', NamaKantin: 'Kantin Nusantara', Username: 'kantin1', Deskripsi: 'Kantin favorit siswa dengan menu masakan nusantara lengkap.', FotoURL: '', Status: 'Aktif' },
    { ID: 'KTN-000002', NamaKantin: 'Kantin Sehat Bahagia', Username: 'kantin2', Deskripsi: 'Makanan higienis, bergizi seimbang, dan bebas pengawet.', FotoURL: '', Status: 'Aktif' },
    { ID: 'KTN-000003', NamaKantin: 'Kantin Barokah', Username: 'kantin3', Deskripsi: 'Aneka soto, bakso kuah sedap, dan menu lezat buatan sendiri.', FotoURL: '', Status: 'Aktif' },
    { ID: 'KTN-000004', NamaKantin: 'Kantin Minang Jaya', Username: 'kantin4', Deskripsi: 'Cita rasa khas rendang, ayam gulai, dan aneka lauk gurih.', FotoURL: '', Status: 'Aktif' },
    { ID: 'KTN-000005', NamaKantin: 'Kantin Snack Corner', Username: 'kantin5', Deskripsi: 'Pilihan camilan hangat, risoles, cireng, dan roti bakar kekinian.', FotoURL: '', Status: 'Aktif' },
    { ID: 'KTN-000006', NamaKantin: 'Kantin Es & Minuman', Username: 'kantin6', Deskripsi: 'Pelepas dahaga dengan es teh, jus buah segar, dan susu kedelai.', FotoURL: '', Status: 'Aktif' }
  ],
  menu: [
    { ID: 'MNU-000001', KantinID: 'KTN-000001', KategoriID: 'KTG-000001', NamaMenu: 'Nasi Goreng Spesial', Harga: 15000, Stok: 25, FotoURL: '', Deskripsi: 'Nasi goreng dengan telur, suwir ayam gurih, dan kerupuk renyah.', Status: 'Tersedia' },
    { ID: 'MNU-000002', KantinID: 'KTN-000001', KategoriID: 'KTG-000001', NamaMenu: 'Ayam Geprek Sambal Bawang', Harga: 13000, Stok: 20, FotoURL: '', Deskripsi: 'Ayam krispi renyah dengan ulekan cabai rawit pedas mantap.', Status: 'Tersedia' },
    { ID: 'MNU-000003', KantinID: 'KTN-000001', KategoriID: 'KTG-000002', NamaMenu: 'Es Teh Manis Jumbo', Harga: 3000, Stok: 50, FotoURL: '', Deskripsi: 'Es teh melati segar manis alami pelepas dahaga.', Status: 'Tersedia' },
    { ID: 'MNU-000004', KantinID: 'KTN-000002', KategoriID: 'KTG-000001', NamaMenu: 'Soto Ayam Lamongan', Harga: 11000, Stok: 18, FotoURL: '', Deskripsi: 'Kuah koya gurih sedap dengan irisan kol, tauge, dan bihun.', Status: 'Tersedia' },
    { ID: 'MNU-000005', KantinID: 'KTN-000002', KategoriID: 'KTG-000001', NamaMenu: 'Gado-Gado Sehat', Harga: 10000, Stok: 15, FotoURL: '', Deskripsi: 'Sayuran segar rebus disiram saus kacang kental mantap.', Status: 'Tersedia' },
    { ID: 'MNU-000006', KantinID: 'KTN-000002', KategoriID: 'KTG-000002', NamaMenu: 'Jus Alpukat Cokelat', Harga: 8000, Stok: 22, FotoURL: '', Deskripsi: 'Jus alpukat murni dengan lelehan susu kental manis cokelat.', Status: 'Tersedia' },
    { ID: 'MNU-000007', KantinID: 'KTN-000003', KategoriID: 'KTG-000001', NamaMenu: 'Mie Ayam Bakso Urat', Harga: 12000, Stok: 24, FotoURL: '', Deskripsi: 'Mie kenyal gurih dengan topping cincang ayam manis dan bakso urat.', Status: 'Tersedia' },
    { ID: 'MNU-000008', KantinID: 'KTN-000003', KategoriID: 'KTG-000001', NamaMenu: 'Bakso Kuah Spesial', Harga: 11000, Stok: 30, FotoURL: '', Deskripsi: 'Bakso sapi asli dengan kuah kaldu sapi hangat nan gurih.', Status: 'Tersedia' },
    { ID: 'MNU-000009', KantinID: 'KTN-000003', KategoriID: 'KTG-000002', NamaMenu: 'Es Jeruk Segar', Harga: 4000, Stok: 35, FotoURL: '', Deskripsi: 'Perasan jeruk asli segar dingin kaya vitamin C.', Status: 'Tersedia' },
    { ID: 'MNU-000010', KantinID: 'KTN-000004', KategoriID: 'KTG-000001', NamaMenu: 'Nasi Rendang Sapi', Harga: 16000, Stok: 15, FotoURL: '', Deskripsi: 'Daging sapi empuk bumbu rempah rendang asli Minang.', Status: 'Tersedia' },
    { ID: 'MNU-000011', KantinID: 'KTN-000004', KategoriID: 'KTG-000001', NamaMenu: 'Nasi Uduk Komplit', Harga: 10000, Stok: 25, FotoURL: '', Deskripsi: 'Nasi gurih harum dengan orek tempe, bihun, telur dadar iris.', Status: 'Tersedia' },
    { ID: 'MNU-000012', KantinID: 'KTN-000004', KategoriID: 'KTG-000003', NamaMenu: 'Kerupuk Kulit Gurih', Harga: 2000, Stok: 40, FotoURL: '', Deskripsi: 'Kerupuk renyah pelengkap makan siang istimewa.', Status: 'Tersedia' },
    { ID: 'MNU-000013', KantinID: 'KTN-000005', KategoriID: 'KTG-000003', NamaMenu: 'Risoles Mayo Keju', Harga: 3000, Stok: 30, FotoURL: '', Deskripsi: 'Risoles kulit lembut isi smoked beef, telur, keju dan mayo.', Status: 'Tersedia' },
    { ID: 'MNU-000014', KantinID: 'KTN-000005', KategoriID: 'KTG-000003', NamaMenu: 'Tahu Isi Pedas (Jeletot)', Harga: 2500, Stok: 35, FotoURL: '', Deskripsi: 'Tahu renyah isi sayur pedas nendang cocok untuk camilan.', Status: 'Tersedia' },
    { ID: 'MNU-000015', KantinID: 'KTN-000005', KategoriID: 'KTG-000004', NamaMenu: 'Roti Bakar Cokelat Keju', Harga: 8000, Stok: 20, FotoURL: '', Deskripsi: 'Roti bakar empuk mentega dengan taburan cokelat & keju melimpah.', Status: 'Tersedia' },
    { ID: 'MNU-000016', KantinID: 'KTN-000006', KategoriID: 'KTG-000002', NamaMenu: 'Es Campur Pelangi', Harga: 7000, Stok: 25, FotoURL: '', Deskripsi: 'Es serut dengan aneka jelly, cincau, kolang-kaling, dan sirup merah.', Status: 'Tersedia' },
    { ID: 'MNU-000017', KantinID: 'KTN-000006', KategoriID: 'KTG-000002', NamaMenu: 'Susu Kedelai Murni', Harga: 5000, Stok: 20, FotoURL: '', Deskripsi: 'Susu kedelai hangat/dingin gurih alami tanpa pengawet.', Status: 'Tersedia' },
    { ID: 'MNU-000018', KantinID: 'KTN-000006', KategoriID: 'KTG-000002', NamaMenu: 'Air Mineral 600ml', Harga: 3000, Stok: 50, FotoURL: '', Deskripsi: 'Air mineral pegunungan bersih dan segar higienis.', Status: 'Tersedia' }
  ],
  users: [
    { ID: 'USR-000001', Nama: 'Budi Santoso', Email: 'budi.santoso@smkn1bms.sch.id', Kelas: 'X RPL 1', Role: 'siswa', Status: 'Aktif' },
    { ID: 'USR-000002', Nama: 'Siti Aminah', Email: 'siti.aminah@smkn1bms.sch.id', Kelas: 'X RPL 2', Role: 'siswa', Status: 'Aktif' },
    { ID: 'USR-000003', Nama: 'Ahmad Fauzi', Email: 'ahmad.fauzi@smkn1bms.sch.id', Kelas: 'XI TKJ 1', Role: 'siswa', Status: 'Aktif' },
    { ID: 'USR-000004', Nama: 'Dewi Lestari', Email: 'dewi.lestari@smkn1bms.sch.id', Kelas: 'XI TKJ 2', Role: 'siswa', Status: 'Aktif' },
    { ID: 'USR-000005', Nama: 'Rizky Pratama', Email: 'rizky.pratama@smkn1bms.sch.id', Kelas: 'XII MM 1', Role: 'siswa', Status: 'Aktif' }
  ],
  favorit: ['MNU-000001', 'MNU-000003'],
  pesanan: [
    {
      ID: 'PSN-000001',
      SiswaID: 'USR-000001',
      KantinID: 'KTN-000001',
      NamaKantin: 'Kantin Nusantara',
      TotalHarga: 18000,
      MetodeBayar: 'QRIS',
      StatusBayar: 'Lunas',
      StatusPesanan: 'Selesai',
      CreatedAt: new Date(Date.now() - 3600000 * 24).toISOString(),
      items: [
        { NamaMenu: 'Nasi Goreng Spesial', Qty: 1, Subtotal: 15000 },
        { NamaMenu: 'Es Teh Manis Jumbo', Qty: 1, Subtotal: 3000 }
      ]
    },
    {
      ID: 'PSN-000002',
      SiswaID: 'USR-000001',
      KantinID: 'KTN-000001',
      NamaKantin: 'Kantin Nusantara',
      TotalHarga: 16000,
      MetodeBayar: 'Tunai',
      StatusBayar: 'Lunas',
      StatusPesanan: 'Diproses',
      CreatedAt: new Date(Date.now() - 3600000 * 2).toISOString(),
      items: [
        { NamaMenu: 'Ayam Geprek Sambal Bawang', Qty: 1, Subtotal: 13000 },
        { NamaMenu: 'Es Teh Manis Jumbo', Qty: 1, Subtotal: 3000 }
      ]
    }
  ],
  notifikasi: [
    { ID: 'NTF-000001', Pesan: 'Selamat datang di Kantin Digital SMK Negeri 1 Banyumas!', Tipe: 'success', IsRead: false, CreatedAt: new Date(Date.now() - 3600000 * 5).toISOString() },
    { ID: 'NTF-000002', Pesan: 'Pesanan PSN-000002 sedang diproses oleh Kantin Nusantara.', Tipe: 'info', IsRead: false, CreatedAt: new Date(Date.now() - 3600000 * 2).toISOString() }
  ],
  setting: [
    { Key: 'NamaAplikasi', Value: 'Kantin Digital SMK Negeri 1 Banyumas' },
    { Key: 'JamOperasional', Value: '07:00 - 15:00' },
    { Key: 'VersiAplikasi', Value: '1.0.0' }
  ]
};

/**
 * HTTP Client Generic
 */
async function apiRequest(endpoint, method = 'GET', body = null, token = null) {
  const headers = { 'Content-Type': 'application/json' };
  const authToken = token || (typeof STATE !== 'undefined' && STATE.token);
  if (authToken) headers['Authorization'] = `Bearer ${authToken}`;

  const options = { method, headers };
  if (body && ['POST', 'PUT', 'PATCH'].includes(method.toUpperCase())) {
    options.body = JSON.stringify(body);
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), API_CONFIG.TIMEOUT_MS);
  options.signal = controller.signal;

  try {
    const response = await fetch(`${API_CONFIG.BASE_URL}${endpoint}`, options);
    clearTimeout(timeoutId);

    const contentType = response.headers.get('content-type') || '';
    const data = contentType.includes('application/json') ? await response.json() : null;

    if (!response.ok) {
      if (response.status === 503 && API_CONFIG.ENABLE_MOCK_FALLBACK) {
        throw new Error(`HTTP 503: ${data?.message || response.statusText}`);
      }
      return {
        success: false,
        status: response.status,
        message: data?.message || `Terjadi kesalahan server (${response.status}).`
      };
    }

    return data;
  } catch (error) {
    clearTimeout(timeoutId);
    throw error;
  }
}

function triggerLoading(show) {
  if (typeof showLoading === 'function') {
    showLoading(show);
  } else if (typeof document !== 'undefined') {
    const el = document.getElementById('loading');
    if (el) el.classList.toggle('hidden', !show);
  }
}

/**
 * Adapter Pemanggilan Server (dengan Fallback Mock Data)
 */
function call(fnName, ...args) {
  triggerLoading(true);

  const executeCall = async () => {
    try {
      // 1. Coba hubungi backend Express terlebih dahulu
      return await dispatchNetworkCall(fnName, args);
    } catch (networkError) {
      // 2. Fallback ke Mock Data hanya saat development lokal jika backend offline/503
      if (API_CONFIG.ENABLE_MOCK_FALLBACK) {
        console.warn(`[API Info] Endpoint '${fnName}' menggunakan fallback Mock Data (${networkError.message})`);
        return await dispatchMockCall(fnName, args);
      }
      return {
        success: false,
        message: 'Tidak dapat terhubung ke server. Periksa koneksi internet Anda dan coba lagi.'
      };
    } finally {
      triggerLoading(false);
    }
  };

  return executeCall();
}

/**
 * Dispatcher ke REST API Express
 */
async function dispatchNetworkCall(fnName, args) {
  switch (fnName) {
    case 'siswaMasuk': {
      const [nama, email, password, kelas] = args;
      return await apiRequest('/auth/siswa-masuk', 'POST', { nama, email, password, kelas });
    }
    case 'loginSiswa': {
      const [email, password] = args;
      return await apiRequest('/auth/login-siswa', 'POST', { email, password });
    }
    case 'registerSiswa': {
      const [nama, email, password, kelas] = args;
      return await apiRequest('/auth/siswa-masuk', 'POST', { nama, email, password, kelas });
    }
    case 'loginKantin': {
      const [username, password] = args;
      return await apiRequest('/auth/login-kantin', 'POST', { username, password });
    }
    case 'loginAdmin': {
      const [username, password] = args;
      return await apiRequest('/auth/login-admin', 'POST', { username, password });
    }
    case 'logout': {
      const [token] = args;
      return await apiRequest('/auth/logout', 'POST', {}, token);
    }
    case 'checkSession': {
      const [token] = args;
      return await apiRequest('/auth/check-session', 'GET', null, token);
    }
    case 'getDaftarKantin': {
      const [token, search] = args;
      const query = search ? `?search=${encodeURIComponent(search)}` : '';
      return await apiRequest(`/kantin${query}`, 'GET', null, token);
    }
    case 'getMenuByKantin': {
      const [token, kantinId, search, kategoriId, sortBy, page, pageSize] = args;
      const params = new URLSearchParams({ search: search||'', kategoriId: kategoriId||'', sortBy: sortBy||'', page: page||1, pageSize: pageSize||8 });
      return await apiRequest(`/menus/kantin/${kantinId}?${params.toString()}`, 'GET', null, token);
    }
    case 'getDetailMenu': {
      const [token, menuId] = args;
      return await apiRequest(`/menus/${menuId}`, 'GET', null, token);
    }
    case 'getKategoriList': {
      const [token] = args;
      return await apiRequest('/menus/kategori/all', 'GET', null, token);
    }
    case 'toggleFavorit': {
      const [token, menuId] = args;
      return await apiRequest('/menus/favorit/toggle', 'POST', { menuId }, token);
    }
    case 'getFavoritList': {
      const [token] = args;
      return await apiRequest('/menus/favorit/list', 'GET', null, token);
    }
    case 'checkoutPesanan': {
      const [token, kantinId, cartItems, metodeBayar] = args;
      return await apiRequest('/orders/checkout', 'POST', { kantinId, cartItems, metodeBayar }, token);
    }
    case 'getRiwayatSiswa': {
      const [token, page, pageSize] = args;
      return await apiRequest(`/orders/history?page=${page||1}&pageSize=${pageSize||10}`, 'GET', null, token);
    }
    case 'getDetailPesanan': {
      const [token, pesananId] = args;
      return await apiRequest(`/orders/${pesananId}`, 'GET', null, token);
    }
    case 'getQrisPesanan': {
      const [token, pesananId] = args;
      return await apiRequest(`/payments/qris/${pesananId}`, 'GET', null, token);
    }
    case 'konfirmasiSudahBayarQris': {
      const [token, pesananId] = args;
      return await apiRequest(`/payments/qris/confirm-paid`, 'POST', { pesananId }, token);
    }
    case 'kantinGetDashboard': {
      const [token] = args;
      return await apiRequest('/kantin/dashboard', 'GET', null, token);
    }
    case 'kantinGetMenu': {
      const [token, search, page, pageSize] = args;
      return await apiRequest(`/kantin/menus?search=${encodeURIComponent(search||'')}&page=${page||1}&pageSize=${pageSize||8}`, 'GET', null, token);
    }
    case 'kantinAddMenu': {
      const [token, namaMenu, kategoriId, harga, stok, deskripsi, fotoBase64] = args;
      return await apiRequest('/kantin/menus', 'POST', { namaMenu, kategoriId, harga, stok, deskripsi, fotoBase64 }, token);
    }
    case 'kantinUpdateMenu': {
      const [token, menuId, namaMenu, kategoriId, harga, stok, deskripsi, fotoBase64] = args;
      return await apiRequest(`/kantin/menus/${menuId}`, 'PUT', { namaMenu, kategoriId, harga, stok, deskripsi, fotoBase64 }, token);
    }
    case 'kantinToggleStatusMenu': {
      const [token, menuId, status] = args;
      return await apiRequest(`/kantin/menus/${menuId}/status`, 'PATCH', { status }, token);
    }
    case 'kantinDeleteMenu': {
      const [token, menuId] = args;
      return await apiRequest(`/kantin/menus/${menuId}`, 'DELETE', null, token);
    }
    case 'kantinGetPesanan': {
      const [token, statusFilter, page, pageSize] = args;
      return await apiRequest(`/kantin/orders?status=${encodeURIComponent(statusFilter||'')}&page=${page||1}&pageSize=${pageSize||20}`, 'GET', null, token);
    }
    case 'kantinKonfirmasiPembayaran': {
      const [token, pesananId] = args;
      return await apiRequest(`/kantin/orders/${pesananId}/confirm-payment`, 'POST', {}, token);
    }
    case 'kantinUpdateStatusPesanan': {
      const [token, pesananId, statusBaru] = args;
      return await apiRequest(`/kantin/orders/${pesananId}/status`, 'PATCH', { status: statusBaru }, token);
    }
    case 'kantinGetLaporanPenjualan': {
      const [token, tglMulai, tglAkhir] = args;
      return await apiRequest(`/kantin/reports?startDate=${tglMulai||''}&endDate=${tglAkhir||''}`, 'GET', null, token);
    }
    case 'getProfilKantin': {
      const [token] = args;
      return await apiRequest('/kantin/profile', 'GET', null, token);
    }
    case 'updateProfilKantin': {
      const [token, namaKantin, deskripsi, foto] = args;
      return await apiRequest('/kantin/profile', 'PUT', { namaKantin, deskripsi, foto }, token);
    }
    case 'adminGetDashboard': {
      const [token] = args;
      return await apiRequest('/reports/admin/dashboard', 'GET', null, token);
    }
    case 'adminGetUsers': {
      const [token, search, page, pageSize] = args;
      return await apiRequest(`/users/siswa?search=${encodeURIComponent(search||'')}&page=${page||1}&pageSize=${pageSize||10}`, 'GET', null, token);
    }
    case 'adminSetUserStatus': {
      const [token, userId, status] = args;
      return await apiRequest(`/users/${userId}/status`, 'PATCH', { status }, token);
    }
    case 'adminDeleteUser': {
      const [token, userId] = args;
      return await apiRequest(`/users/${userId}`, 'DELETE', null, token);
    }
    case 'adminGetKantin': {
      const [token] = args;
      return await apiRequest('/kantin/all', 'GET', null, token);
    }
    case 'adminAddKantin': {
      const [token, namaKantin, username, password, deskripsi] = args;
      return await apiRequest('/kantin/admin/create', 'POST', { namaKantin, username, password, deskripsi }, token);
    }
    case 'adminUpdateKantin': {
      const [token, kantinId, namaKantin, deskripsi, status] = args;
      return await apiRequest(`/kantin/admin/${kantinId}`, 'PUT', { namaKantin, deskripsi, status }, token);
    }
    case 'adminResetPasswordKantin': {
      const [token, kantinId, newPassword] = args;
      return await apiRequest(`/kantin/admin/${kantinId}/reset-password`, 'POST', { newPassword }, token);
    }
    case 'adminDeleteKantin': {
      const [token, kantinId] = args;
      return await apiRequest(`/kantin/admin/${kantinId}`, 'DELETE', null, token);
    }
    case 'adminGetAllMenu': {
      const [token, search, page, pageSize] = args;
      return await apiRequest(`/menus/all?search=${encodeURIComponent(search||'')}&page=${page||1}&pageSize=${pageSize||10}`, 'GET', null, token);
    }
    case 'adminGetAllPembayaran': {
      const [token, page, pageSize] = args;
      return await apiRequest(`/payments/all?page=${page||1}&pageSize=${pageSize||15}`, 'GET', null, token);
    }
    case 'adminGetStatistik': {
      const [token] = args;
      return await apiRequest('/reports/admin/statistics', 'GET', null, token);
    }
    case 'adminExportExcel': {
      return await apiRequest('/reports/admin/export-excel', 'GET', null, args[0]);
    }
    case 'adminExportPDF': {
      return await apiRequest('/reports/admin/export-pdf', 'GET', null, args[0]);
    }
    case 'adminBackupDatabase': {
      return await apiRequest('/reports/admin/backup', 'POST', null, args[0]);
    }
    case 'adminRestoreDatabase': {
      return await apiRequest('/reports/admin/restore', 'POST', { backupId: args[1] }, args[0]);
    }
    case 'adminGetSetting': {
      const [token] = args;
      return await apiRequest('/setting', 'GET', null, token);
    }
    case 'adminUpdateSetting': {
      const [token, key, value] = args;
      return await apiRequest(`/setting/${key}`, 'PUT', { value }, token);
    }
    case 'getNotifikasi': {
      const [token] = args;
      return await apiRequest('/notifikasi', 'GET', null, token);
    }
    case 'markNotifikasiRead': {
      const [token, notifId] = args;
      return await apiRequest(`/notifikasi/${notifId}/read`, 'PATCH', {}, token);
    }
    case 'getProfil': {
      const [token] = args;
      return await apiRequest('/users/profile', 'GET', null, token);
    }
    case 'updateProfil': {
      const [token, nama, kelas] = args;
      return await apiRequest('/users/profile', 'PUT', { nama, kelas }, token);
    }
    case 'changePassword': {
      const [token, oldPassword, newPassword] = args;
      return await apiRequest('/users/change-password', 'POST', { oldPassword, newPassword }, token);
    }
    default:
      throw new Error(`Endpoint API '${fnName}' tidak dikenali.`);
  }
}

/**
 * Dispatcher Mock Data (Autonomous & Seamless)
 */
async function dispatchMockCall(fnName, args) {
  // Simulasi latensi jaringan halus
  await new Promise(r => setTimeout(r, 60));

  switch (fnName) {
    case 'siswaMasuk':
    case 'loginSiswa': {
      const email = args[1] || args[0] || 'budi.santoso@smkn1bms.sch.id';
      const nama = args[0] && typeof args[0] === 'string' && !args[0].includes('@') ? args[0] : 'Budi Santoso';
      return {
        success: true,
        message: 'Login berhasil (Mock)',
        data: {
          token: 'mock-jwt-token-siswa-001',
          profile: { id: 'USR-000001', nama, email, kelas: 'X RPL 1', role: 'siswa' }
        }
      };
    }
    case 'registerSiswa': {
      const [nama, email, , kelas] = args;
      return {
        success: true,
        message: 'Akun siswa berhasil dibuat! Silakan masuk.',
        data: { id: 'USR-000099', nama, email, kelas, role: 'siswa' }
      };
    }
    case 'loginKantin': {
      const username = args[0] || 'kantin1';
      const k = MOCK_DB.kantin.find(item => item.Username.toLowerCase() === username.toLowerCase()) || MOCK_DB.kantin[0];
      return {
        success: true,
        message: 'Login kantin berhasil (Mock)',
        data: {
          token: 'mock-jwt-token-kantin-001',
          profile: { id: k.ID, nama: k.NamaKantin, username: k.Username, role: 'kantin' }
        }
      };
    }
    case 'loginAdmin': {
      const username = args[0] || 'admin1';
      return {
        success: true,
        message: 'Login admin berhasil (Mock)',
        data: {
          token: 'mock-jwt-token-admin-001',
          profile: { id: 'ADM-000001', nama: 'Administrator KSO', username, role: 'admin' }
        }
      };
    }
    case 'logout':
    case 'checkSession':
      return { success: true, message: 'Berhasil' };

    case 'getDaftarKantin': {
      const q = (args[1] || '').toLowerCase();
      const list = q ? MOCK_DB.kantin.filter(k => k.NamaKantin.toLowerCase().includes(q)) : MOCK_DB.kantin;
      return { success: true, data: list };
    }
    case 'getKategoriList':
      return { success: true, data: MOCK_DB.kategori };

    case 'getMenuByKantin': {
      const [, kantinId, search, kategoriId, sortBy, page = 1, pageSize = 8] = args;
      let items = MOCK_DB.menu.filter(m => m.KantinID === kantinId);
      if (search) items = items.filter(m => m.NamaMenu.toLowerCase().includes(search.toLowerCase()));
      if (kategoriId) items = items.filter(m => m.KategoriID === kategoriId);
      if (sortBy === 'harga_asc') items.sort((a,b) => a.Harga - b.Harga);
      if (sortBy === 'harga_desc') items.sort((a,b) => b.Harga - a.Harga);
      if (sortBy === 'nama') items.sort((a,b) => a.NamaMenu.localeCompare(b.NamaMenu));
      
      const start = (page - 1) * pageSize;
      const paginated = items.slice(start, start + pageSize);
      return {
        success: true,
        data: {
          items: paginated,
          totalItems: items.length,
          totalPages: Math.max(1, Math.ceil(items.length / pageSize)),
          page
        }
      };
    }
    case 'getDetailMenu': {
      const menu = MOCK_DB.menu.find(m => m.ID === args[1]) || MOCK_DB.menu[0];
      return { success: true, data: menu };
    }
    case 'toggleFavorit': {
      const menuId = args[1];
      const idx = MOCK_DB.favorit.indexOf(menuId);
      let favorited = false;
      if (idx > -1) {
        MOCK_DB.favorit.splice(idx, 1);
      } else {
        MOCK_DB.favorit.push(menuId);
        favorited = true;
      }
      return { success: true, message: favorited ? 'Ditambahkan ke favorit' : 'Dihapus dari favorit', data: { favorited } };
    }
    case 'getFavoritList': {
      const favMenus = MOCK_DB.menu.filter(m => MOCK_DB.favorit.includes(m.ID));
      return { success: true, data: favMenus };
    }
    case 'checkoutPesanan': {
      const [, kantinId, cartItems, metodeBayar] = args;
      const pesananId = 'PSN-' + String(Date.now()).slice(-6);
      const kantin = MOCK_DB.kantin.find(k => k.ID === kantinId) || { NamaKantin: 'Kantin Sekolah' };
      const items = cartItems.map(c => {
        const m = MOCK_DB.menu.find(x => x.ID === c.menuId) || { NamaMenu: 'Item Menu', Harga: 10000 };
        return { NamaMenu: m.NamaMenu, Qty: c.qty, Subtotal: Number(m.Harga) * c.qty };
      });
      const totalHarga = items.reduce((s, i) => s + i.Subtotal, 0);

      const newOrder = {
        ID: pesananId,
        SiswaID: 'USR-000001',
        KantinID: kantinId,
        NamaKantin: kantin.NamaKantin,
        TotalHarga: totalHarga,
        MetodeBayar: metodeBayar,
        StatusBayar: metodeBayar === 'QRIS' ? 'Menunggu Pembayaran' : 'Menunggu Pembayaran',
        StatusPesanan: 'Menunggu Konfirmasi',
        CreatedAt: new Date().toISOString(),
        items
      };
      MOCK_DB.pesanan.unshift(newOrder);

      return {
        success: true,
        message: 'Pesanan berhasil dibuat',
        data: { pesananId, totalHarga, metodeBayar }
      };
    }
    case 'getRiwayatSiswa': {
      const page = args[1] || 1;
      const pageSize = args[2] || 10;
      return {
        success: true,
        data: {
          items: MOCK_DB.pesanan,
          totalItems: MOCK_DB.pesanan.length,
          totalPages: Math.max(1, Math.ceil(MOCK_DB.pesanan.length / pageSize)),
          page
        }
      };
    }
    case 'getDetailPesanan': {
      const pesananId = args[1];
      const p = MOCK_DB.pesanan.find(x => x.ID === pesananId) || MOCK_DB.pesanan[0];
      return {
        success: true,
        data: {
          pesanan: p,
          items: p.items || [],
          namaSiswa: 'Budi Santoso',
          namaKantin: p.NamaKantin || 'Kantin Nusantara'
        }
      };
    }
    case 'getQrisPesanan': {
      const pesananId = args[1];
      const p = MOCK_DB.pesanan.find(x => x.ID === pesananId) || { TotalHarga: 18000 };
      return {
        success: true,
        data: {
          ID: 'QRS-' + String(Date.now()).slice(-6),
          PesananID: pesananId,
          QRString: `KSO|${pesananId}|${p.TotalHarga}|${Date.now()}`,
          Jumlah: p.TotalHarga,
          ExpiredAt: new Date(Date.now() + 15 * 60000).toISOString(),
          Status: 'Aktif'
        }
      };
    }
    case 'konfirmasiSudahBayarQris': {
      const pesananId = args[1];
      const p = MOCK_DB.pesanan.find(x => x.ID === pesananId);
      if (p) p.StatusPesanan = 'Menunggu Konfirmasi';
      return { success: true, message: 'Menunggu konfirmasi pembayaran dari kantin' };
    }
    case 'kantinGetDashboard': {
      return {
        success: true,
        data: {
          totalMenu: MOCK_DB.menu.filter(m => m.KantinID === 'KTN-000001').length,
          pesananMenunggu: 1,
          pesananDiproses: 1,
          totalPendapatan: 34000,
          pesananTerbaru: MOCK_DB.pesanan
        }
      };
    }
    case 'kantinGetMenu': {
      const search = (args[1] || '').toLowerCase();
      const page = args[2] || 1;
      const pageSize = args[3] || 8;
      let items = MOCK_DB.menu.filter(m => m.KantinID === 'KTN-000001');
      if (search) items = items.filter(m => m.NamaMenu.toLowerCase().includes(search));
      return {
        success: true,
        data: {
          items: items.slice((page-1)*pageSize, page*pageSize),
          totalItems: items.length,
          totalPages: Math.ceil(items.length / pageSize),
          page
        }
      };
    }
    case 'kantinAddMenu': {
      const [, namaMenu, kategoriId, harga, stok, deskripsi, fotoBase64] = args;
      const newMenu = {
        ID: 'MNU-' + String(MOCK_DB.menu.length + 1).padStart(6, '0'),
        KantinID: 'KTN-000001',
        KategoriID: kategoriId,
        NamaMenu: namaMenu,
        Harga: Number(harga),
        Stok: Number(stok),
        FotoURL: fotoBase64 || '',
        Deskripsi: deskripsi || '',
        Status: 'Tersedia'
      };
      MOCK_DB.menu.unshift(newMenu);
      return { success: true, message: 'Menu berhasil ditambahkan' };
    }
    case 'kantinUpdateMenu': {
      const [, menuId, namaMenu, kategoriId, harga, stok, deskripsi, fotoBase64] = args;
      const m = MOCK_DB.menu.find(x => x.ID === menuId);
      if (m) {
        m.NamaMenu = namaMenu;
        m.KategoriID = kategoriId;
        m.Harga = Number(harga);
        m.Stok = Number(stok);
        m.Deskripsi = deskripsi;
        if (fotoBase64) m.FotoURL = fotoBase64;
      }
      return { success: true, message: 'Menu berhasil diperbarui' };
    }
    case 'kantinToggleStatusMenu': {
      const [, menuId, status] = args;
      const m = MOCK_DB.menu.find(x => x.ID === menuId);
      if (m) m.Status = status;
      return { success: true, message: 'Status menu berhasil diperbarui' };
    }
    case 'kantinDeleteMenu': {
      const menuId = args[1];
      MOCK_DB.menu = MOCK_DB.menu.filter(x => x.ID !== menuId);
      return { success: true, message: 'Menu berhasil dihapus' };
    }
    case 'kantinGetPesanan': {
      const status = args[1];
      const items = status ? MOCK_DB.pesanan.filter(p => p.StatusPesanan === status) : MOCK_DB.pesanan;
      return {
        success: true,
        data: {
          items: items.map(p => ({ ...p, NamaSiswa: 'Budi Santoso' }))
        }
      };
    }
    case 'kantinKonfirmasiPembayaran': {
      const p = MOCK_DB.pesanan.find(x => x.ID === args[1]);
      if (p) {
        p.StatusBayar = 'Lunas';
        p.StatusPesanan = 'Diproses';
      }
      return { success: true, message: 'Pembayaran berhasil dikonfirmasi' };
    }
    case 'kantinUpdateStatusPesanan': {
      const [, pesananId, status] = args;
      const p = MOCK_DB.pesanan.find(x => x.ID === pesananId);
      if (p) p.StatusPesanan = status;
      return { success: true, message: 'Status pesanan berhasil diperbarui' };
    }
    case 'kantinGetLaporanPenjualan': {
      return {
        success: true,
        data: {
          totalPendapatan: 34000,
          totalTransaksi: 2,
          grafik: [
            { tanggal: '2026-09-24', total: 18000 },
            { tanggal: '2026-09-25', total: 0 },
            { tanggal: '2026-09-26', total: 16000 }
          ]
        }
      };
    }
    case 'getProfilKantin': {
      return {
        success: true,
        data: MOCK_DB.kantin[0]
      };
    }
    case 'updateProfilKantin': {
      const [, nama, deskripsi] = args;
      MOCK_DB.kantin[0].NamaKantin = nama;
      MOCK_DB.kantin[0].Deskripsi = deskripsi;
      return { success: true, message: 'Profil kantin berhasil diperbarui' };
    }
    case 'adminGetDashboard':
    case 'adminGetStatistik': {
      return {
        success: true,
        data: {
          totalSiswa: 20,
          totalKantin: 6,
          totalMenu: MOCK_DB.menu.length,
          totalPendapatan: 185000,
          grafik: [
            { tanggal: '2026-09-20', total: 45000 },
            { tanggal: '2026-09-21', total: 68000 },
            { tanggal: '2026-09-22', total: 95000 },
            { tanggal: '2026-09-23', total: 120000 },
            { tanggal: '2026-09-24', total: 110000 },
            { tanggal: '2026-09-25', total: 145000 },
            { tanggal: '2026-09-26', total: 80000 }
          ]
        }
      };
    }
    case 'adminGetUsers': {
      const search = (args[1] || '').toLowerCase();
      let users = MOCK_DB.users;
      if (search) users = users.filter(u => u.Nama.toLowerCase().includes(search) || u.Email.toLowerCase().includes(search));
      return {
        success: true,
        data: { items: users, totalItems: users.length, totalPages: 1, page: 1 }
      };
    }
    case 'adminSetUserStatus': {
      const [, id, status] = args;
      const u = MOCK_DB.users.find(x => x.ID === id);
      if (u) u.Status = status;
      return { success: true, message: 'Status user berhasil diperbarui' };
    }
    case 'adminDeleteUser': {
      MOCK_DB.users = MOCK_DB.users.filter(x => x.ID !== args[1]);
      return { success: true, message: 'User berhasil dihapus' };
    }
    case 'adminGetKantin':
      return { success: true, data: MOCK_DB.kantin };
    case 'adminAddKantin': {
      const [, nama, username, , deskripsi] = args;
      MOCK_DB.kantin.push({
        ID: 'KTN-' + String(MOCK_DB.kantin.length + 1).padStart(6, '0'),
        NamaKantin: nama,
        Username: username,
        Deskripsi: deskripsi || '',
        FotoURL: '',
        Status: 'Aktif'
      });
      return { success: true, message: 'Kantin berhasil ditambahkan' };
    }
    case 'adminUpdateKantin': {
      const [, id, nama, deskripsi, status] = args;
      const k = MOCK_DB.kantin.find(x => x.ID === id);
      if (k) {
        k.NamaKantin = nama;
        k.Deskripsi = deskripsi;
        k.Status = status;
      }
      return { success: true, message: 'Kantin berhasil diperbarui' };
    }
    case 'adminResetPasswordKantin':
      return { success: true, message: 'Password kantin berhasil direset' };
    case 'adminDeleteKantin':
      MOCK_DB.kantin = MOCK_DB.kantin.filter(x => x.ID !== args[1]);
      return { success: true, message: 'Kantin berhasil dihapus' };
    case 'adminGetAllMenu':
      return { success: true, data: { items: MOCK_DB.menu, totalItems: MOCK_DB.menu.length, totalPages: 1, page: 1 } };
    case 'adminGetAllPembayaran':
      return {
        success: true,
        data: {
          items: [
            { PesananID: 'PSN-000001', MetodeBayar: 'QRIS', Jumlah: 18000, StatusBayar: 'Lunas', ConfirmedAt: new Date().toISOString() },
            { PesananID: 'PSN-000002', MetodeBayar: 'Tunai', Jumlah: 16000, StatusBayar: 'Lunas', ConfirmedAt: new Date().toISOString() }
          ],
          totalItems: 2,
          totalPages: 1,
          page: 1
        }
      };
    case 'adminExportExcel':
      return { success: true, message: 'Export Excel simulasi berhasil dibuat', data: { url: '#' } };
    case 'adminExportPDF':
      return { success: true, message: 'Export PDF simulasi berhasil dibuat', data: { url: '#' } };
    case 'adminBackupDatabase':
      return { success: true, message: 'Backup database simulasi berhasil dibuat', data: { url: '#' } };
    case 'adminRestoreDatabase':
      return { success: true, message: 'Database simulasi berhasil direstore' };
    case 'adminGetSetting':
      return { success: true, data: MOCK_DB.setting };
    case 'adminUpdateSetting': {
      const [, key, value] = args;
      const s = MOCK_DB.setting.find(x => x.Key === key);
      if (s) s.Value = value;
      return { success: true, message: 'Pengaturan berhasil disimpan' };
    }
    case 'getNotifikasi':
      return { success: true, data: MOCK_DB.notifikasi };
    case 'markNotifikasiRead': {
      const n = MOCK_DB.notifikasi.find(x => x.ID === args[1]);
      if (n) n.IsRead = true;
      return { success: true, message: 'Notifikasi ditandai dibaca' };
    }
    case 'getProfil':
      return { success: true, data: MOCK_DB.users[0] };
    case 'updateProfil': {
      const [, nama, kelas] = args;
      MOCK_DB.users[0].Nama = nama;
      MOCK_DB.users[0].Kelas = kelas;
      return { success: true, message: 'Profil berhasil diperbarui' };
    }
    case 'changePassword':
      return { success: true, message: 'Password berhasil diubah' };

    default:
      return { success: false, message: `Fitur '${fnName}' siap dihubungkan.` };
  }
}

// Export ke global window & CommonJS untuk testing
if (typeof window !== 'undefined') {
  window.call = call;
  window.API_CONFIG = API_CONFIG;
  window.MOCK_DB = MOCK_DB;
}
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { call, API_CONFIG, MOCK_DB };
}
