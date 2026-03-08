# ⚡ SPAREPARTKU - Website Penjualan Sparepart Motor Yamaha

## Deskripsi
Website e-commerce penjualan sparepart motor Yamaha yang dibangun dengan HTML, CSS, JavaScript (Frontend) dan PHP + MySQL (Backend via XAMPP).

---

## 📦 Struktur Proyek
```
sparepartku/
├── index.html           ← Halaman utama
├── .htaccess            ← Konfigurasi Apache
├── sparepartku.sql      ← File import database MySQL
├── css/
│   └── style.css        ← Stylesheet utama
├── js/
│   └── app.js           ← JavaScript utama (OOP + semua fitur)
├── php/
│   └── api.php          ← API endpoint (PHP)
├── includes/
│   ├── config.php       ← Konfigurasi database
│   ├── database.php     ← Class Database (PDO, Singleton)
│   └── models.php       ← Class Model (Produk, User, Keranjang, dll)
└── uploads/             ← Folder upload gambar produk
```

---

## 🚀 Cara Instalasi di XAMPP

### 1. Persyaratan
- XAMPP (Apache + MySQL + PHP 8.0+)
- Browser modern

### 2. Instalasi
1. Ekstrak file `sparepartku.zip`
2. Salin folder `sparepartku` ke: `C:\xampp\htdocs\sparepartku`
3. Pastikan XAMPP berjalan (Apache + MySQL)

### 3. Import Database
1. Buka browser → `http://localhost/phpmyadmin`
2. Klik **Import** di menu atas
3. Pilih file `sparepartku.sql`
4. Klik **Go**

### 4. Konfigurasi Database (opsional)
Edit file `includes/config.php` jika perlu mengubah konfigurasi:
```php
define('DB_HOST', 'localhost');  // Host database
define('DB_USER', 'root');       // Username MySQL
define('DB_PASS', '');           // Password MySQL (kosong untuk XAMPP default)
define('DB_NAME', 'sparepartku');// Nama database
```

### 5. Akses Website
Buka browser → `http://localhost/sparepartku`

---

## 👤 Akun Demo
| Role      | Username | Password |
|-----------|----------|----------|
| Admin     | admin    | password |
| Pelanggan | budi123  | password |

> **Catatan:** Tanpa server PHP, website berjalan dalam **demo mode** menggunakan data statis.

---

## ✅ Fitur yang Diimplementasikan (Sesuai Soal)

| No | Syarat | Implementasi |
|----|--------|--------------|
| a  | Sesuai rancangan | Desain UI modern dengan struktur MVC |
| b  | Coding guidelines | PSR-12 (PHP), camelCase (JS), BEM-like (CSS) |
| c  | Interface input/output | Form login, register, keranjang, checkout, kontak |
| d  | Tipe data & kontrol alur | String, int, float, array, bool; if/else, switch, for, while, forEach |
| e  | Prosedur, fungsi, method | PHP: class methods; JS: fungsi & class methods |
| f  | Array | Array produk, keranjang, kategori, filter, map, reduce |
| g  | Baca/tulis file | PHP: PDO ke MySQL; JS: localStorage |
| h  | OOP (inheritance, polymorphism, dll) | BaseEntity → Produk, User, KeranjangItem; interface DatabaseInterface |
| i  | 2+ namespace/package | `Sparepartku\Config`, `Sparepartku\Database`, `Sparepartku\Models`, `Sparepartku\API` |
| j  | Eksternal library | Google Fonts (Bebas Neue, Manrope), Placeholder.com API |
| k  | Basis data | MySQL via PDO, 6 tabel relasional |
| l  | Dokumentasi | PHPDoc di PHP, JSDoc di JS, README ini |

---

## 🗄️ Struktur Database

- `kategori` — Kategori produk (7 kategori)
- `produk` — Data produk sparepart (17 produk)
- `users` — Data pengguna (admin & pelanggan)
- `keranjang` — Keranjang belanja
- `pesanan` — Data pesanan
- `detail_pesanan` — Detail item pesanan
- `ulasan` — Ulasan produk

---

## 🔧 Teknologi yang Digunakan
- **Frontend:** HTML5, CSS3 (Custom Properties, Grid, Flexbox), Vanilla JavaScript (ES6+, OOP)
- **Backend:** PHP 8+ (OOP, Namespace, PDO)
- **Database:** MySQL 5.7+ / MariaDB
- **Server:** Apache (XAMPP)
- **Font:** Google Fonts (Bebas Neue, Manrope)
