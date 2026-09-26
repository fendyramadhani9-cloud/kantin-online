-- =====================================================================
-- KANTIN DIGITAL SMK NEGERI 1 BANYUMAS
-- Initial Database Seed Data (Migrated from setup.gs)
-- =====================================================================

-- 1. KATEGORI
INSERT INTO kategori (id, nama_kategori) VALUES
('KTG-000001', 'Makanan'),
('KTG-000002', 'Minuman'),
('KTG-000003', 'Snack'),
('KTG-000004', 'Lainnya')
ON CONFLICT (id) DO NOTHING;

-- 2. AKUN KANTIN (Password default: bmskantin1 s/d bmskantin6)
-- Bcrypt hash placeholder (Cost 10) atau plain hash kompatibel
INSERT INTO kantin (id, nama_kantin, username, password, deskripsi, foto_url, status) VALUES
('KTN-000001', 'Kantin Nusantara', 'kantin1', '$2a$10$w09u7C4E1lU9qN1hKqV7veq1z4x9t2J3h5r6s7t8u9v0w1x2y3z4a', 'Kantin favorit siswa dengan menu masakan nusantara lengkap dan harga terjangkau.', '', 'Aktif'),
('KTN-000002', 'Kantin Sehat Bahagia', 'kantin2', '$2a$10$w09u7C4E1lU9qN1hKqV7veq1z4x9t2J3h5r6s7t8u9v0w1x2y3z4a', 'Menyediakan makanan higienis, bergizi seimbang, dan bebas pengawet.', '', 'Aktif'),
('KTN-000003', 'Kantin Barokah', 'kantin3', '$2a$10$w09u7C4E1lU9qN1hKqV7veq1z4x9t2J3h5r6s7t8u9v0w1x2y3z4a', 'Aneka soto, bakso kuah sedap, dan menu lezat buatan sendiri.', '', 'Aktif'),
('KTN-000004', 'Kantin Minang Jaya', 'kantin4', '$2a$10$w09u7C4E1lU9qN1hKqV7veq1z4x9t2J3h5r6s7t8u9v0w1x2y3z4a', 'Cita rasa khas rendang, ayam gulai, dan aneka lauk gurih.', '', 'Aktif'),
('KTN-000005', 'Kantin Snack Corner', 'kantin5', '$2a$10$w09u7C4E1lU9qN1hKqV7veq1z4x9t2J3h5r6s7t8u9v0w1x2y3z4a', 'Pilihan camilan hangat, risoles, cireng, dan roti bakar kekinian.', '', 'Aktif'),
('KTN-000006', 'Kantin Es & Minuman', 'kantin6', '$2a$10$w09u7C4E1lU9qN1hKqV7veq1z4x9t2J3h5r6s7t8u9v0w1x2y3z4a', 'Pelepas dahaga dengan es teh, jus buah segar, dan susu kedelai.', '', 'Aktif')
ON CONFLICT (id) DO NOTHING;

-- 3. AKUN ADMIN (Email/Username: admin1, admin2, admin3 / Password: bmsadmin123)
INSERT INTO users (id, nama, email, password, kelas, kode, role, status) VALUES
('ADM-000001', 'Admin 1', 'admin1@smkn1bms.sch.id', '$2a$10$w09u7C4E1lU9qN1hKqV7veq1z4x9t2J3h5r6s7t8u9v0w1x2y3z4a', '', '', 'admin', 'Aktif'),
('ADM-000002', 'Admin 2', 'admin2@smkn1bms.sch.id', '$2a$10$w09u7C4E1lU9qN1hKqV7veq1z4x9t2J3h5r6s7t8u9v0w1x2y3z4a', '', '', 'admin', 'Aktif'),
('ADM-000003', 'Admin 3', 'admin3@smkn1bms.sch.id', '$2a$10$w09u7C4E1lU9qN1hKqV7veq1z4x9t2J3h5r6s7t8u9v0w1x2y3z4a', '', '', 'admin', 'Aktif')
ON CONFLICT (id) DO NOTHING;

-- 4. AKUN SISWA DUMMY (20 Siswa / Password default: password123)
INSERT INTO users (id, nama, email, password, kelas, kode, role, status) VALUES
('USR-000001', 'Budi Santoso', 'budi.santoso@smkn1bms.sch.id', '$2a$10$w09u7C4E1lU9qN1hKqV7veq1z4x9t2J3h5r6s7t8u9v0w1x2y3z4a', 'X RPL 1', '', 'siswa', 'Aktif'),
('USR-000002', 'Siti Aminah', 'siti.aminah@smkn1bms.sch.id', '$2a$10$w09u7C4E1lU9qN1hKqV7veq1z4x9t2J3h5r6s7t8u9v0w1x2y3z4a', 'X RPL 2', '', 'siswa', 'Aktif'),
('USR-000003', 'Ahmad Fauzi', 'ahmad.fauzi@smkn1bms.sch.id', '$2a$10$w09u7C4E1lU9qN1hKqV7veq1z4x9t2J3h5r6s7t8u9v0w1x2y3z4a', 'XI TKJ 1', '', 'siswa', 'Aktif'),
('USR-000004', 'Dewi Lestari', 'dewi.lestari@smkn1bms.sch.id', '$2a$10$w09u7C4E1lU9qN1hKqV7veq1z4x9t2J3h5r6s7t8u9v0w1x2y3z4a', 'XI TKJ 2', '', 'siswa', 'Aktif'),
('USR-000005', 'Rizky Pratama', 'rizky.pratama@smkn1bms.sch.id', '$2a$10$w09u7C4E1lU9qN1hKqV7veq1z4x9t2J3h5r6s7t8u9v0w1x2y3z4a', 'XII MM 1', '', 'siswa', 'Aktif'),
('USR-000006', 'Putri Wulandari', 'putri.wulandari@smkn1bms.sch.id', '$2a$10$w09u7C4E1lU9qN1hKqV7veq1z4x9t2J3h5r6s7t8u9v0w1x2y3z4a', 'X RPL 1', '', 'siswa', 'Aktif'),
('USR-000007', 'Andi Saputra', 'andi.saputra@smkn1bms.sch.id', '$2a$10$w09u7C4E1lU9qN1hKqV7veq1z4x9t2J3h5r6s7t8u9v0w1x2y3z4a', 'X RPL 2', '', 'siswa', 'Aktif'),
('USR-000008', 'Nur Aisyah', 'nur.aisyah@smkn1bms.sch.id', '$2a$10$w09u7C4E1lU9qN1hKqV7veq1z4x9t2J3h5r6s7t8u9v0w1x2y3z4a', 'XI TKJ 1', '', 'siswa', 'Aktif'),
('USR-000009', 'Bagus Wibowo', 'bagus.wibowo@smkn1bms.sch.id', '$2a$10$w09u7C4E1lU9qN1hKqV7veq1z4x9t2J3h5r6s7t8u9v0w1x2y3z4a', 'XI TKJ 2', '', 'siswa', 'Aktif'),
('USR-000010', 'Rina Marlina', 'rina.marlina@smkn1bms.sch.id', '$2a$10$w09u7C4E1lU9qN1hKqV7veq1z4x9t2J3h5r6s7t8u9v0w1x2y3z4a', 'XII MM 1', '', 'siswa', 'Aktif'),
('USR-000011', 'Fajar Ramadhan', 'fajar.ramadhan@smkn1bms.sch.id', '$2a$10$w09u7C4E1lU9qN1hKqV7veq1z4x9t2J3h5r6s7t8u9v0w1x2y3z4a', 'X RPL 1', '', 'siswa', 'Aktif'),
('USR-000012', 'Indah Permata', 'indah.permata@smkn1bms.sch.id', '$2a$10$w09u7C4E1lU9qN1hKqV7veq1z4x9t2J3h5r6s7t8u9v0w1x2y3z4a', 'X RPL 2', '', 'siswa', 'Aktif'),
('USR-000013', 'Yoga Pratama', 'yoga.pratama@smkn1bms.sch.id', '$2a$10$w09u7C4E1lU9qN1hKqV7veq1z4x9t2J3h5r6s7t8u9v0w1x2y3z4a', 'XI TKJ 1', '', 'siswa', 'Aktif'),
('USR-000014', 'Wulan Sari', 'wulan.sari@smkn1bms.sch.id', '$2a$10$w09u7C4E1lU9qN1hKqV7veq1z4x9t2J3h5r6s7t8u9v0w1x2y3z4a', 'XI TKJ 2', '', 'siswa', 'Aktif'),
('USR-000015', 'Doni Kurniawan', 'doni.kurniawan@smkn1bms.sch.id', '$2a$10$w09u7C4E1lU9qN1hKqV7veq1z4x9t2J3h5r6s7t8u9v0w1x2y3z4a', 'XII MM 1', '', 'siswa', 'Aktif'),
('USR-000016', 'Ayu Anggraini', 'ayu.anggraini@smkn1bms.sch.id', '$2a$10$w09u7C4E1lU9qN1hKqV7veq1z4x9t2J3h5r6s7t8u9v0w1x2y3z4a', 'X RPL 1', '', 'siswa', 'Aktif'),
('USR-000017', 'Eko Prasetyo', 'eko.prasetyo@smkn1bms.sch.id', '$2a$10$w09u7C4E1lU9qN1hKqV7veq1z4x9t2J3h5r6s7t8u9v0w1x2y3z4a', 'X RPL 2', '', 'siswa', 'Aktif'),
('USR-000018', 'Fitri Handayani', 'fitri.handayani@smkn1bms.sch.id', '$2a$10$w09u7C4E1lU9qN1hKqV7veq1z4x9t2J3h5r6s7t8u9v0w1x2y3z4a', 'XI TKJ 1', '', 'siswa', 'Aktif'),
('USR-000019', 'Galih Nugroho', 'galih.nugroho@smkn1bms.sch.id', '$2a$10$w09u7C4E1lU9qN1hKqV7veq1z4x9t2J3h5r6s7t8u9v0w1x2y3z4a', 'XI TKJ 2', '', 'siswa', 'Aktif'),
('USR-000020', 'Hesti Rahayu', 'hesti.rahayu@smkn1bms.sch.id', '$2a$10$w09u7C4E1lU9qN1hKqV7veq1z4x9t2J3h5r6s7t8u9v0w1x2y3z4a', 'XII MM 1', '', 'siswa', 'Aktif')
ON CONFLICT (id) DO NOTHING;

-- 5. MENU DUMMY (Sample 18 menu utama dari 54 template)
INSERT INTO menu (id, kantin_id, kategori_id, nama_menu, harga, stok, foto_url, deskripsi, status) VALUES
('MNU-000001', 'KTN-000001', 'KTG-000001', 'Nasi Goreng Spesial', 15000, 25, '', 'Nasi goreng dengan telur, suwir ayam gurih, dan kerupuk renyah.', 'Tersedia'),
('MNU-000002', 'KTN-000001', 'KTG-000001', 'Ayam Geprek Sambal Bawang', 13000, 20, '', 'Ayam krispi renyah dengan ulekan cabai rawit pedas mantap.', 'Tersedia'),
('MNU-000003', 'KTN-000001', 'KTG-000002', 'Es Teh Manis Jumbo', 3000, 50, '', 'Es teh melati segar manis alami pelepas dahaga.', 'Tersedia'),
('MNU-000004', 'KTN-000002', 'KTG-000001', 'Soto Ayam Lamongan', 11000, 18, '', 'Kuah koya gurih sedap dengan irisan kol, tauge, dan bihun.', 'Tersedia'),
('MNU-000005', 'KTN-000002', 'KTG-000001', 'Gado-Gado Sehat', 10000, 15, '', 'Sayuran segar rebus disiram saus kacang kental mantap.', 'Tersedia'),
('MNU-000006', 'KTN-000002', 'KTG-000002', 'Jus Alpukat Cokelat', 8000, 22, '', 'Jus alpukat murni dengan lelehan susu kental manis cokelat.', 'Tersedia'),
('MNU-000007', 'KTN-000003', 'KTG-000001', 'Mie Ayam Bakso Urat', 12000, 24, '', 'Mie kenyal gurih dengan topping cincang ayam manis dan bakso urat.', 'Tersedia'),
('MNU-000008', 'KTN-000003', 'KTG-000001', 'Bakso Kuah Spesial', 11000, 30, '', 'Bakso sapi asli dengan kuah kaldu sapi hangat nan gurih.', 'Tersedia'),
('MNU-000009', 'KTN-000003', 'KTG-000002', 'Es Jeruk Segar', 4000, 35, '', 'Perasan jeruk asli segar dingin kaya vitamin C.', 'Tersedia'),
('MNU-000010', 'KTN-000004', 'KTG-000001', 'Nasi Rendang Sapi', 16000, 15, '', 'Daging sapi empuk bumbu rempah rendang asli Minang.', 'Tersedia'),
('MNU-000011', 'KTN-000004', 'KTG-000001', 'Nasi Uduk Komplit', 10000, 25, '', 'Nasi gurih harum dengan orek tempe, bihun, telur dadar iris.', 'Tersedia'),
('MNU-000012', 'KTN-000004', 'KTG-000003', 'Kerupuk Kulit Gurih', 2000, 40, '', 'Kerupuk renyah pelengkap makan siang istimewa.', 'Tersedia'),
('MNU-000013', 'KTN-000005', 'KTG-000003', 'Risoles Mayo Keju', 3000, 30, '', 'Risoles kulit lembut isi smoked beef, telur, keju dan mayo.', 'Tersedia'),
('MNU-000014', 'KTN-000005', 'KTG-000003', 'Tahu Isi Pedas (Jeletot)', 2500, 35, '', 'Tahu renyah isi sayur pedas nendang cocok untuk camilan.', 'Tersedia'),
('MNU-000015', 'KTN-000005', 'KTG-000004', 'Roti Bakar Cokelat Keju', 8000, 20, '', 'Roti bakar empuk mentega dengan taburan melimpah cokelat & keju.', 'Tersedia'),
('MNU-000016', 'KTN-000006', 'KTG-000002', 'Es Campur Pelangi', 7000, 25, '', 'Es serut dengan aneka jelly, cincau, kolang-kaling, dan sirup merah.', 'Tersedia'),
('MNU-000017', 'KTN-000006', 'KTG-000002', 'Susu Kedelai Murni', 5000, 20, '', 'Susu kedelai hangat/dingin gurih alami tanpa pengawet.', 'Tersedia'),
('MNU-000018', 'KTN-000006', 'KTG-000002', 'Air Mineral 600ml', 3000, 50, '', 'Air mineral pegunungan bersih dan segar higienis.', 'Tersedia')
ON CONFLICT (id) DO NOTHING;

-- 6. DEFAULT SETTING
INSERT INTO setting (key, value) VALUES
('NamaAplikasi', 'Kantin Digital SMK Negeri 1 Banyumas'),
('JamOperasional', '07:00 - 15:00'),
('VersiAplikasi', '1.0.0')
ON CONFLICT (key) DO NOTHING;
