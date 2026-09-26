/**
 * =====================================================================
 * api.js — API Bridge & Communication Layer
 * Kantin Digital SMK Negeri 1 Banyumas
 * Developer: Dias (Frontend) & Fendi (Backend)
 * =====================================================================
 * Menggantikan google.script.run dengan REST API fetch() ke backend Express.
 * Fungsi call(fnName, ...args) dipertahankan sebagai adapter kompatibilitas
 * agar seluruh kode logika dan UI lama tetap berjalan 100% tanpa perubahan.
 */

const API_CONFIG = {
  BASE_URL: window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
    ? 'http://localhost:5000/api'
    : '/api',
  TIMEOUT_MS: 15000
};

/**
 * HTTP Client Generic
 */
async function apiRequest(endpoint, method = 'GET', body = null, token = null) {
  const headers = { 'Content-Type': 'application/json' };
  const authToken = token || (typeof STATE !== 'undefined' && STATE.token);
  if (authToken) {
    headers['Authorization'] = `Bearer ${authToken}`;
  }

  const options = {
    method,
    headers
  };

  if (body && ['POST', 'PUT', 'PATCH'].includes(method.toUpperCase())) {
    options.body = JSON.stringify(body);
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), API_CONFIG.TIMEOUT_MS);
  options.signal = controller.signal;

  try {
    const response = await fetch(`${API_CONFIG.BASE_URL}${endpoint}`, options);
    clearTimeout(timeoutId);
    const data = await response.json();
    return data;
  } catch (error) {
    clearTimeout(timeoutId);
    if (error.name === 'AbortError') {
      throw new Error('Permintaan ke server melebihi batas waktu (timeout).');
    }
    throw error;
  }
}

/**
 * Adapter Pemanggilan Fungsi Server
 * Memetakan fnName gaya lama ke rute REST API Express
 */
function call(fnName, ...args) {
  showLoading(true);

  // Endpoint mapping table
  const executeCall = async () => {
    try {
      switch (fnName) {
        // --- AUTH ---
        case 'siswaMasuk': {
          const [nama, email, password, kelas] = args;
          return await apiRequest('/auth/siswa-masuk', 'POST', { nama, email, password, kelas });
        }
        case 'loginSiswa': {
          const [email, password] = args;
          return await apiRequest('/auth/login-siswa', 'POST', { email, password });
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

        // --- SISWA & KANTIN DATA ---
        case 'getDaftarKantin': {
          const [token, search] = args;
          const query = search ? `?search=${encodeURIComponent(search)}` : '';
          return await apiRequest(`/kantin${query}`, 'GET', null, token);
        }
        case 'getMenuByKantin': {
          const [token, kantinId, search, kategoriId, sortBy, page, pageSize] = args;
          const params = new URLSearchParams({
            search: search || '',
            kategoriId: kategoriId || '',
            sortBy: sortBy || '',
            page: page || 1,
            pageSize: pageSize || 8
          });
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

        // --- ORDER & PAYMENT ---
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

        // --- KANTIN ACTIONS ---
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

        // --- ADMIN ACTIONS ---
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
        case 'adminGetSetting': {
          const [token] = args;
          return await apiRequest('/setting', 'GET', null, token);
        }
        case 'adminUpdateSetting': {
          const [token, key, value] = args;
          return await apiRequest(`/setting/${key}`, 'PUT', { value }, token);
        }

        // --- NOTIFIKASI & PROFIL SISWA ---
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
          throw new Error(`Endpoint API untuk '${fnName}' belum didaftarkan.`);
      }
    } finally {
      showLoading(false);
    }
  };

  return executeCall();
}
