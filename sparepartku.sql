-- ============================================================
-- DATABASE: sparepartku
-- Deskripsi: Database untuk website penjualan sparepart motor Yamaha
-- ============================================================

CREATE DATABASE IF NOT EXISTS `sparepartku` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `sparepartku`;

-- ------------------------------------------------------------
-- TABEL: kategori
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `kategori` (
  `id_kategori` INT(11) NOT NULL AUTO_INCREMENT,
  `nama_kategori` VARCHAR(100) NOT NULL,
  `deskripsi` TEXT,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id_kategori`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ------------------------------------------------------------
-- TABEL: produk
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `produk` (
  `id_produk` INT(11) NOT NULL AUTO_INCREMENT,
  `id_kategori` INT(11) NOT NULL,
  `kode_produk` VARCHAR(50) NOT NULL UNIQUE,
  `nama_produk` VARCHAR(200) NOT NULL,
  `deskripsi` TEXT,
  `harga` DECIMAL(15,2) NOT NULL DEFAULT 0,
  `stok` INT(11) NOT NULL DEFAULT 0,
  `gambar` VARCHAR(255) DEFAULT 'default.jpg',
  `merk` VARCHAR(100) DEFAULT 'Yamaha',
  `tipe_motor` VARCHAR(100),
  `status` ENUM('aktif','nonaktif') DEFAULT 'aktif',
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id_produk`),
  FOREIGN KEY (`id_kategori`) REFERENCES `kategori`(`id_kategori`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ------------------------------------------------------------
-- TABEL: users
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `users` (
  `id_user` INT(11) NOT NULL AUTO_INCREMENT,
  `nama_lengkap` VARCHAR(150) NOT NULL,
  `username` VARCHAR(50) NOT NULL UNIQUE,
  `email` VARCHAR(150) NOT NULL UNIQUE,
  `password` VARCHAR(255) NOT NULL,
  `no_telepon` VARCHAR(20),
  `alamat` TEXT,
  `role` ENUM('admin','pelanggan') DEFAULT 'pelanggan',
  `status` ENUM('aktif','nonaktif') DEFAULT 'aktif',
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id_user`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ------------------------------------------------------------
-- TABEL: keranjang
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `keranjang` (
  `id_keranjang` INT(11) NOT NULL AUTO_INCREMENT,
  `id_user` INT(11) NOT NULL,
  `id_produk` INT(11) NOT NULL,
  `jumlah` INT(11) NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id_keranjang`),
  FOREIGN KEY (`id_user`) REFERENCES `users`(`id_user`) ON DELETE CASCADE,
  FOREIGN KEY (`id_produk`) REFERENCES `produk`(`id_produk`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ------------------------------------------------------------
-- TABEL: pesanan
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `pesanan` (
  `id_pesanan` INT(11) NOT NULL AUTO_INCREMENT,
  `kode_pesanan` VARCHAR(50) NOT NULL UNIQUE,
  `id_user` INT(11) NOT NULL,
  `total_harga` DECIMAL(15,2) NOT NULL DEFAULT 0,
  `status_pesanan` ENUM('pending','diproses','dikirim','selesai','dibatalkan') DEFAULT 'pending',
  `alamat_pengiriman` TEXT NOT NULL,
  `metode_pembayaran` VARCHAR(50) DEFAULT 'transfer',
  `catatan` TEXT,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id_pesanan`),
  FOREIGN KEY (`id_user`) REFERENCES `users`(`id_user`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ------------------------------------------------------------
-- TABEL: detail_pesanan
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `detail_pesanan` (
  `id_detail` INT(11) NOT NULL AUTO_INCREMENT,
  `id_pesanan` INT(11) NOT NULL,
  `id_produk` INT(11) NOT NULL,
  `jumlah` INT(11) NOT NULL,
  `harga_satuan` DECIMAL(15,2) NOT NULL,
  `subtotal` DECIMAL(15,2) NOT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id_detail`),
  FOREIGN KEY (`id_pesanan`) REFERENCES `pesanan`(`id_pesanan`) ON DELETE CASCADE,
  FOREIGN KEY (`id_produk`) REFERENCES `produk`(`id_produk`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ------------------------------------------------------------
-- TABEL: ulasan
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `ulasan` (
  `id_ulasan` INT(11) NOT NULL AUTO_INCREMENT,
  `id_produk` INT(11) NOT NULL,
  `id_user` INT(11) NOT NULL,
  `rating` TINYINT(1) NOT NULL DEFAULT 5,
  `komentar` TEXT,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id_ulasan`),
  FOREIGN KEY (`id_produk`) REFERENCES `produk`(`id_produk`) ON DELETE CASCADE,
  FOREIGN KEY (`id_user`) REFERENCES `users`(`id_user`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ============================================================
-- DATA AWAL
-- ============================================================

-- Insert Kategori
INSERT INTO `kategori` (`nama_kategori`, `deskripsi`) VALUES
('Mesin', 'Komponen mesin motor Yamaha'),
('Kelistrikan', 'Sistem kelistrikan dan pengapian'),
('Rem & Suspensi', 'Sistem pengereman dan suspensi'),
('Body & Aksesoris', 'Bodi motor dan aksesoris'),
('Oli & Cairan', 'Pelumas dan cairan motor'),
('Filter', 'Filter udara, oli, dan bensin'),
('Ban & Velg', 'Ban dalam, luar, dan velg');

-- Insert Admin
INSERT INTO `users` (`nama_lengkap`, `username`, `email`, `password`, `no_telepon`, `alamat`, `role`) VALUES
('Administrator', 'admin', 'admin@sparepartku.com', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '08123456789', 'Jl. Raya Yamaha No.1, Jakarta', 'admin'),
('Budi Santoso', 'budi123', 'budi@gmail.com', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '08198765432', 'Jl. Merdeka No.5, Surabaya', 'pelanggan');

-- Insert Produk
INSERT INTO `produk` (`id_kategori`, `kode_produk`, `nama_produk`, `deskripsi`, `harga`, `stok`, `merk`, `tipe_motor`) VALUES
(1, 'YM-001', 'Piston Kit Yamaha NMAX', 'Piston kit original Yamaha untuk NMAX 155cc. Terbuat dari bahan aluminium berkualitas tinggi.', 285000, 50, 'Yamaha', 'NMAX 155'),
(1, 'YM-002', 'Klep Mesin Yamaha Aerox', 'Set klep in dan ex untuk Yamaha Aerox 155. Original parts.', 195000, 35, 'Yamaha', 'Aerox 155'),
(1, 'YM-003', 'Gasket Set Yamaha Vixion', 'Gasket set lengkap untuk Yamaha Vixion Lightning. Tahan panas tinggi.', 125000, 40, 'Yamaha', 'Vixion Lightning'),
(2, 'YM-004', 'Busi NGK Yamaha Original', 'Busi NGK original untuk semua tipe Yamaha. Pengapian optimal.', 45000, 100, 'NGK/Yamaha', 'All Type'),
(2, 'YM-005', 'Kiprok / Regulator Yamaha NMAX', 'Kiprok pengisian aki original Yamaha NMAX 2020-2024.', 325000, 20, 'Yamaha', 'NMAX 155'),
(2, 'YM-006', 'CDI Yamaha Mio M3', 'CDI digital original untuk Yamaha Mio M3 125. Performa mesin optimal.', 450000, 15, 'Yamaha', 'Mio M3 125'),
(3, 'YM-007', 'Kampas Rem Depan Yamaha NMAX', 'Kampas rem cakram depan original NMAX. Material berkualitas tinggi.', 85000, 60, 'Yamaha', 'NMAX 155'),
(3, 'YM-008', 'Shock Breaker Belakang Yamaha Aerox', 'Shock belakang original Yamaha Aerox 155. Berkendara lebih nyaman.', 650000, 10, 'Yamaha', 'Aerox 155'),
(3, 'YM-009', 'Kampas Rem Belakang Yamaha Vixion', 'Kampas rem tromol belakang original Vixion. Pengereman pakem.', 55000, 75, 'Yamaha', 'Vixion Lightning'),
(4, 'YM-010', 'Cover Body Depan Yamaha NMAX', 'Cover bodi depan original NMAX warna hitam. Mulus tanpa cacat.', 375000, 12, 'Yamaha', 'NMAX 155'),
(4, 'YM-011', 'Spion Original Yamaha Aerox', 'Sepasang spion original Yamaha Aerox 155. Desain sporty.', 225000, 25, 'Yamaha', 'Aerox 155'),
(5, 'YM-012', 'Oli Mesin Yamalube Super Matic 1L', 'Oli mesin original Yamalube untuk motor matic. SAE 10W-40 API SL.', 65000, 200, 'Yamalube', 'All Matic'),
(5, 'YM-013', 'Oli Gardan Yamalube 140ml', 'Oli transmisi/gardan Yamalube untuk motor matic. Original.', 25000, 150, 'Yamalube', 'All Matic'),
(6, 'YM-014', 'Filter Udara Yamaha NMAX', 'Filter udara original NMAX. Menjaga performa mesin optimal.', 95000, 45, 'Yamaha', 'NMAX 155'),
(6, 'YM-015', 'Filter Oli Yamaha Aerox', 'Filter oli original Yamaha Aerox 155. Menjaga kebersihan oli.', 55000, 60, 'Yamaha', 'Aerox 155'),
(7, 'YM-016', 'Ban Luar IRC NR 73 110/80-14', 'Ban tubeless IRC NR 73 ukuran 110/80-14 untuk NMAX.', 285000, 30, 'IRC', 'NMAX 155'),
(7, 'YM-017', 'Ban Dalam FDR 80/90-17', 'Ban dalam FDR untuk motor bebek/sport ukuran 80/90-17.', 75000, 40, 'FDR', 'Vixion/Jupiter');
