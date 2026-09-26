# Kantin Digital SMK Negeri 1 Banyumas

Aplikasi web pemesanan dan pembayaran kantin sekolah modern berbasis **Node.js, Express, Supabase (PostgreSQL), dan Vanilla Web Frontend**.

---

## 👥 Tim & Pembagian Tugas

1. **Dias** — *Project Manager + Frontend Developer*
   - Membagi tugas, mengatur timeline, dan mengontrol jalannya sprint.
   - Mengelola UI/UX dan frontend (`frontend/index.html`, `style.css`, `app.js`).
   - Mengintegrasikan frontend dengan REST API backend (`api.js`).

2. **Fendi** — *Backend Developer*
   - Membuat API and backend system menggunakan Node.js & Express (`backend/`).
   - Mengembangkan autentikasi JWT dan middleware RBAC (`siswa`, `kantin`, `admin`).
   - Membuat logic pemesanan, keranjang, dan transaksi transaksional.
   - Menghubungkan backend dengan Supabase database dan menangani webhook gateway.

3. **Bayu** — *Security + Database Engineer*
   - Mendesain database, relasi tabel, dan ERD (`supabase/schema.sql`).
   - Mengelola data seed dummy (`supabase/seed.sql`).
   - Mengatur Row Level Security (RLS) dan hak akses role.
   - Menangani hashing password (Bcrypt) dan sanitasi data input.

4. **Deri** — *DevOps + Database Support*
   - Membantu pengelolaan database dan environment variables (`.env`).
   - Mengelola Docker container dan konfigurasi server.
   - Membuat dan mengelola pipeline CI/CD GitHub Actions.
   - Melakukan deployment backend (Render/Railway/VPS) dan frontend.

5. **Apri** — *Research + QA/Testing*
   - Melakukan riset kebutuhan dan alur penggunaan siswa serta penjaga kantin.
   - Membuat test case API dan skenario pengujian transaksi.
   - Menguji keandalan sistem, edge cases (stok minus, race condition), dan mencari bug.
   - Melakukan User Acceptance Testing (UAT) dan pelaporan hasil pengujian.

---

## 📁 Struktur Direktori Proyek

```text
kantin-online/
├── frontend/                     # Frontend SPA (Vanilla JS + Modern CSS)
│   ├── index.html                # Entry point UI
│   ├── style.css                 # Design tokens & styling
│   ├── api.js                    # API fetch client & adapter
│   └── app.js                    # UI logic, routing, dan state management
│
├── backend/                      # Backend REST API (Node.js + Express)
│   ├── server.js                 # Entry point Express server
│   ├── package.json              # Dependensi backend
│   ├── .env.example              # Template environment variables
│   ├── config/
│   │   └── supabase.js           # Inisialisasi Supabase client
│   ├── middleware/
│   │   ├── auth.js               # JWT verification & role checker
│   │   └── errorHandler.js       # Centralized error handler
│   └── routes/                   # Modular REST routes
│       ├── index.js              # Master router aggregator
│       ├── auth.routes.js        # /api/auth
│       ├── user.routes.js        # /api/users
│       ├── kantin.routes.js      # /api/kantin
│       ├── menu.routes.js        # /api/menus
│       ├── pesanan.routes.js     # /api/orders
│       ├── pembayaran.routes.js  # /api/payments
│       ├── laporan.routes.js     # /api/reports
│       ├── notifikasi.routes.js  # /api/notifikasi
│       └── setting.routes.js     # /api/setting
│
├── supabase/                     # Skrip Database PostgreSQL
│   ├── schema.sql                # 14 Tabel relasional, Enum, FK, & Indexes
│   └── seed.sql                  # Data awal (Kategori, 6 Kantin, 20 Siswa, 18+ Menu)
│
├── .gitignore                    # Mengabaikan node_modules, .env, logs
├── package.json                  # Root runner script
└── README.md                     # Dokumentasi proyek
```

---

## 🚀 Panduan Memulai (Local Setup)

### 1. Prasyarat
- **Node.js**: Versi 18+ (Disarankan v20 atau v24)
- **NPM**: Versi 9+
- Akun **Supabase** (untuk PostgreSQL)

### 2. Instalasi Dependensi Backend
Buka terminal di root project:
```bash
cd backend
npm install
```

### 3. Konfigurasi Environment
Salin file `.env.example` menjadi `.env` di dalam folder `backend/`:
```bash
cp .env.example .env
```
Sesuaikan nilainya dengan kredensial Supabase proyek kalian:
```env
PORT=5000
SUPABASE_URL=https://xxxx.supabase.co
SUPABASE_ANON_KEY=eyJh...
SUPABASE_SERVICE_ROLE_KEY=eyJh...
JWT_SECRET=rahasia_jwt_kantin_smk_2026
```

### 4. Setup Database Supabase (Bayu & Deri)
1. Buka dashboard Supabase project kalian.
2. Masuk ke menu **SQL Editor**.
3. Buka dan salin seluruh isi file [`supabase/schema.sql`](supabase/schema.sql), lalu klik **Run**.
4. Buka dan salin seluruh isi file [`supabase/seed.sql`](supabase/seed.sql), lalu klik **Run**.

### 5. Menjalankan Aplikasi
Dari folder `backend/`:
```bash
npm run dev
```
Atau dari root folder:
```bash
npm run dev
```

Aplikasi dapat langsung diakses di browser:
- **Aplikasi Web**: [http://localhost:5000](http://localhost:5000)
- **API Health Check**: [http://localhost:5000/api/health](http://localhost:5000/api/health)
