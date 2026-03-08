/**
 * Sparepartku - Aplikasi JavaScript Utama
 */

'use strict';

// ============================================================
// NAMESPACE / MODULE UTAMA
// ============================================================
const SparepartKu = (() => {

  // ============================================================
  // CLASS: StorageManager (Simulasi baca/tulis file → localStorage)
  // ============================================================
  class StorageManager {
    /** @type {string} Prefix key */
    #prefix;

    constructor(prefix = 'spk_') {
      this.#prefix = prefix;
    }

    /** Tulis data ke storage (simulasi penulisan file) */
    write(key, data) {
      try {
        localStorage.setItem(this.#prefix + key, JSON.stringify(data));
        return true;
      } catch (e) {
        console.error('StorageManager write error:', e);
        return false;
      }
    }

    /** Baca data dari storage (simulasi pembacaan file) */
    read(key, defaultValue = null) {
      try {
        const raw = localStorage.getItem(this.#prefix + key);
        return raw ? JSON.parse(raw) : defaultValue;
      } catch (e) {
        return defaultValue;
      }
    }

    /** Hapus data dari storage */
    remove(key) {
      localStorage.removeItem(this.#prefix + key);
    }

    /** Cek apakah key ada */
    exists(key) {
      return localStorage.getItem(this.#prefix + key) !== null;
    }
  }

  // ============================================================
  // CLASS: BaseEntity (Abstract-like base untuk data)
  // ============================================================
  class BaseEntity {
    /** @type {number} */
    id;
    /** @type {string} */
    createdAt;

    constructor(id) {
      if (new.target === BaseEntity) throw new Error('BaseEntity tidak bisa di-instantiate langsung');
      this.id = id;
      this.createdAt = new Date().toISOString();
    }

    /** Method abstract - harus di-override (Polymorphism) */
    toDisplay() {
      throw new Error('toDisplay() harus diimplementasikan');
    }

    /** Format rupiah */
    static formatRupiah(nominal) {
      if (typeof nominal !== 'number' && typeof nominal !== 'string') return 'Rp 0';
      const num = parseFloat(nominal) || 0;
      return 'Rp ' + num.toLocaleString('id-ID');
    }
  }

  // ============================================================
  // CLASS: Produk (extends BaseEntity)
  // ============================================================
  class Produk extends BaseEntity {
    /** @type {string} */ nama;
    /** @type {number} */ harga;
    /** @type {number} */ stok;
    /** @type {string} */ kategori;
    /** @type {string} */ gambar;
    /** @type {string} */ kode;
    /** @type {string} */ tipeMotor;
    /** @type {string} */ deskripsi;
    /** @type {number} */ idKategori;

    constructor(data) {
      super(data.id_produk || data.id || 0);
      this.nama       = data.nama_produk || '';
      this.harga      = parseFloat(data.harga) || 0;
      this.stok       = parseInt(data.stok) || 0;
      this.kategori   = data.nama_kategori || '';
      this.gambar     = data.gambar || 'default.jpg';
      this.kode       = data.kode_produk || '';
      this.tipeMotor  = data.tipe_motor || '';
      this.deskripsi  = data.deskripsi || '';
      this.idKategori = parseInt(data.id_kategori) || 0;
    }

    /** Override toDisplay (Polymorphism) */
    toDisplay() {
      return `${this.kode} - ${this.nama} (${BaseEntity.formatRupiah(this.harga)})`;
    }

    /** Cek ketersediaan stok */
    tersedia() {
      return this.stok > 0;
    }

    /** URL gambar */
    getGambarUrl() {
      if (this.gambar && this.gambar !== 'default.jpg') {
        return `uploads/${this.gambar}`;
      }
      return `https://via.placeholder.com/300x300/1a1f35/4169e1?text=${encodeURIComponent(this.nama.substring(0, 15))}`;
    }
  }

  // ============================================================
  // CLASS: KeranjangItem (extends BaseEntity)
  // ============================================================
  class KeranjangItem extends BaseEntity {
    /** @type {Produk} */ produk;
    /** @type {number} */ jumlah;

    constructor(data) {
      super(data.id_keranjang || data.id || Math.random());
      this.produk = new Produk(data);
      this.jumlah = parseInt(data.jumlah) || 1;
      this.idKeranjang = data.id_keranjang;
    }

    /** Override toDisplay */
    toDisplay() {
      return `${this.produk.nama} x${this.jumlah} = ${BaseEntity.formatRupiah(this.getSubtotal())}`;
    }

    /** Hitung subtotal */
    getSubtotal() {
      return this.produk.harga * this.jumlah;
    }
  }

  // ============================================================
  // CLASS: User (enkapsulasi data sensitif)
  // ============================================================
  class User extends BaseEntity {
    /** @type {string} */ #namaLengkap;
    /** @type {string} */ username;
    /** @type {string} */ email;
    /** @type {string} */ role;
    /** @type {string} */ noTelepon;

    constructor(data) {
      super(data.id_user || 0);
      this.#namaLengkap = data.nama_lengkap || '';
      this.username     = data.username || '';
      this.email        = data.email || '';
      this.role         = data.role || 'pelanggan';
      this.noTelepon    = data.no_telepon || '';
    }

    /** Override toDisplay */
    toDisplay() {
      return `${this.#namaLengkap} (${this.username})`;
    }

    /** Getter untuk nama (enkapsulasi) */
    getNama() { return this.#namaLengkap; }

    /** Cek apakah admin */
    isAdmin() { return this.role === 'admin'; }
  }

  // ============================================================
  // CLASS: APIClient (komunikasi ke server PHP)
  // ============================================================
  class APIClient {
    /** @type {string} Base URL API */
    #baseUrl;
    /** @type {boolean} Mode demo (tanpa server) */
    #demoMode;

    constructor() {
      this.#baseUrl    = 'php/api.php';
      this.#demoMode   = true; // Aktif demo mode (data statis)
    }

    /** Kirim request ke API */
    async request(action, method = 'GET', body = null) {
      if (this.#demoMode) {
        return this.#demoResponse(action, body);
      }
      const url = `${this.#baseUrl}?action=${action}`;
      const opts = {
        method,
        headers: { 'Content-Type': 'application/json' }
      };
      if (body && method !== 'GET') opts.body = JSON.stringify(body);
      const res  = await fetch(url, opts);
      const data = await res.json();
      return data;
    }

    /** Data demo statis (fallback tanpa server PHP) */
    #demoResponse(action, body) {
      switch (action) {
        case 'get_produk':    return { success: true, data: DEMO_DATA.produk };
        case 'get_kategori':  return { success: true, data: DEMO_DATA.kategori };
        case 'get_cart':      return { success: true, data: { items: DEMO_DATA.keranjang, total: DEMO_DATA.keranjang.reduce((s,i) => s + i.harga * i.jumlah, 0) } };
        case 'add_to_cart':   return { success: true, message: 'Ditambahkan ke keranjang' };
        case 'remove_cart_item': return { success: true, message: 'Item dihapus' };
        case 'login': {
          const users = DEMO_DATA.users.filter(u => (u.username === body?.username || u.email === body?.username));
          if (users.length && body?.password === 'password') {
            return { success: true, data: { user: users[0], role: users[0].role }, message: 'Login berhasil' };
          }
          return { success: false, message: 'Username atau password salah' };
        }
        case 'register':      return { success: true, message: 'Registrasi berhasil' };
        case 'check_session': return { success: false };
        case 'logout':        return { success: true };
        case 'checkout':      return { success: true, data: { kode_pesanan: 'SPK-' + Date.now() } };
        case 'get_orders':    return { success: true, data: DEMO_DATA.pesanan };
        case 'get_stats':     return { success: true, data: { total_produk: 17, total_pesanan: 3, total_user: 10, total_revenue: 2500000 } };
        case 'admin_get_orders': return { success: true, data: DEMO_DATA.pesanan };
        default:              return { success: false, message: 'Action tidak dikenal' };
      }
    }

    async get(action, params = {}) {
      const qs = new URLSearchParams(params).toString();
      const fullAction = qs ? `${action}&${qs}` : action;
      return this.request(fullAction, 'GET');
    }

    async post(action, data = {}) {
      return this.request(action, 'POST', data);
    }
  }

  // ============================================================
  // CLASS: CartManager (mengelola keranjang belanja)
  // ============================================================
  class CartManager {
    /** @type {KeranjangItem[]} */ #items = [];
    /** @type {StorageManager} */ #storage;
    /** @type {APIClient}      */ #api;

    constructor(api, storage) {
      this.#api     = api;
      this.#storage = storage;
      this.#items   = this.#storage.read('cart', []);
    }

    /** Tambah item ke keranjang */
    async addItem(produk, jumlah = 1) {
      const res = await this.#api.post('add_to_cart', { id_produk: produk.id, jumlah });
      if (res.success) {
        // Cari apakah sudah ada di local
        const existing = this.#items.find(i => i.id_produk === produk.id);
        if (existing) {
          existing.jumlah += jumlah;
        } else {
          this.#items.push({ id_keranjang: Date.now(), id_produk: produk.id, jumlah, ...produk });
        }
        this.#storage.write('cart', this.#items);
        this.#updateBadge();
        return true;
      }
      return false;
    }

    /** Hapus item dari keranjang */
    async removeItem(idKeranjang) {
      const res = await this.#api.post('remove_cart_item', { id_keranjang: idKeranjang });
      if (res.success) {
        this.#items = this.#items.filter(i => i.id_keranjang !== idKeranjang);
        this.#storage.write('cart', this.#items);
        this.#updateBadge();
        return true;
      }
      return false;
    }

    /** Ambil total item */
    getTotalItems() {
      return this.#items.reduce((sum, item) => sum + item.jumlah, 0);
    }

    /** Ambil total harga */
    getTotalHarga() {
      return this.#items.reduce((sum, item) => sum + (parseFloat(item.harga) * item.jumlah), 0);
    }

    /** Ambil semua item */
    getItems() { return [...this.#items]; }

    /** Update badge keranjang */
    #updateBadge() {
      const badge = document.getElementById('cartBadge');
      if (badge) badge.textContent = this.getTotalItems();
    }

    /** Kosongkan keranjang */
    clear() {
      this.#items = [];
      this.#storage.write('cart', []);
      this.#updateBadge();
    }

    /** Load dari API */
    async loadFromServer() {
      const res = await this.#api.get('get_cart');
      if (res.success && res.data?.items) {
        this.#items = res.data.items;
        this.#storage.write('cart', this.#items);
        this.#updateBadge();
      }
    }
  }

  // ============================================================
  // CLASS: AuthManager (autentikasi user)
  // ============================================================
  class AuthManager {
    /** @type {User|null}      */ #currentUser = null;
    /** @type {StorageManager} */ #storage;
    /** @type {APIClient}      */ #api;

    constructor(api, storage) {
      this.#api     = api;
      this.#storage = storage;
      // Baca session dari storage
      const saved = this.#storage.read('user');
      if (saved) this.#currentUser = new User(saved);
    }

    async login(username, password) {
      const res = await this.#api.post('login', { username, password });
      if (res.success && res.data?.user) {
        this.#currentUser = new User(res.data.user);
        this.#storage.write('user', res.data.user);
        return { success: true, user: this.#currentUser };
      }
      return { success: false, message: res.message };
    }

    async register(data) {
      const res = await this.#api.post('register', data);
      return { success: res.success, message: res.message };
    }

    async logout() {
      await this.#api.post('logout');
      this.#currentUser = null;
      this.#storage.remove('user');
    }

    getUser()       { return this.#currentUser; }
    isLoggedIn()    { return this.#currentUser !== null; }
    isAdmin()       { return this.#currentUser?.isAdmin() ?? false; }
  }

  // ============================================================
  // DATA DEMO (digunakan saat tidak ada server PHP)
  // ============================================================
  const DEMO_DATA = {
    kategori: [
      { id_kategori: 1, nama_kategori: 'Mesin',           deskripsi: 'Komponen mesin',     jumlah_produk: 3 },
      { id_kategori: 2, nama_kategori: 'Kelistrikan',     deskripsi: 'Sistem kelistrikan', jumlah_produk: 3 },
      { id_kategori: 3, nama_kategori: 'Rem & Suspensi',  deskripsi: 'Rem dan suspensi',   jumlah_produk: 3 },
      { id_kategori: 4, nama_kategori: 'Body & Aksesoris',deskripsi: 'Bodi dan aksesori',  jumlah_produk: 2 },
      { id_kategori: 5, nama_kategori: 'Oli & Cairan',    deskripsi: 'Pelumas dan cairan', jumlah_produk: 2 },
      { id_kategori: 6, nama_kategori: 'Filter',          deskripsi: 'Filter berbagai',    jumlah_produk: 2 },
      { id_kategori: 7, nama_kategori: 'Ban & Velg',      deskripsi: 'Ban dalam & luar',   jumlah_produk: 2 },
    ],
    produk: [
      { id_produk:1,  id_kategori:1, kode_produk:'YM-001', nama_produk:'Piston Kit Yamaha NMAX',          nama_kategori:'Mesin',           harga:285000, stok:50, tipe_motor:'NMAX 155',       deskripsi:'Piston kit original Yamaha untuk NMAX 155cc.' },
      { id_produk:2,  id_kategori:1, kode_produk:'YM-002', nama_produk:'Klep Mesin Yamaha Aerox',         nama_kategori:'Mesin',           harga:195000, stok:35, tipe_motor:'Aerox 155',      deskripsi:'Set klep in dan ex untuk Yamaha Aerox 155.' },
      { id_produk:3,  id_kategori:1, kode_produk:'YM-003', nama_produk:'Gasket Set Yamaha Vixion',        nama_kategori:'Mesin',           harga:125000, stok:40, tipe_motor:'Vixion Lightning',deskripsi:'Gasket set lengkap untuk Yamaha Vixion.' },
      { id_produk:4,  id_kategori:2, kode_produk:'YM-004', nama_produk:'Busi NGK Yamaha Original',        nama_kategori:'Kelistrikan',     harga:45000,  stok:100,tipe_motor:'All Type',       deskripsi:'Busi NGK original untuk semua tipe Yamaha.' },
      { id_produk:5,  id_kategori:2, kode_produk:'YM-005', nama_produk:'Kiprok / Regulator Yamaha NMAX',  nama_kategori:'Kelistrikan',     harga:325000, stok:20, tipe_motor:'NMAX 155',       deskripsi:'Kiprok pengisian aki original Yamaha NMAX.' },
      { id_produk:6,  id_kategori:2, kode_produk:'YM-006', nama_produk:'CDI Yamaha Mio M3',               nama_kategori:'Kelistrikan',     harga:450000, stok:15, tipe_motor:'Mio M3 125',     deskripsi:'CDI digital original untuk Yamaha Mio M3 125.' },
      { id_produk:7,  id_kategori:3, kode_produk:'YM-007', nama_produk:'Kampas Rem Depan Yamaha NMAX',    nama_kategori:'Rem & Suspensi',  harga:85000,  stok:60, tipe_motor:'NMAX 155',       deskripsi:'Kampas rem cakram depan original NMAX.' },
      { id_produk:8,  id_kategori:3, kode_produk:'YM-008', nama_produk:'Shock Breaker Belakang Aerox',    nama_kategori:'Rem & Suspensi',  harga:650000, stok:10, tipe_motor:'Aerox 155',      deskripsi:'Shock belakang original Yamaha Aerox 155.' },
      { id_produk:9,  id_kategori:3, kode_produk:'YM-009', nama_produk:'Kampas Rem Belakang Vixion',      nama_kategori:'Rem & Suspensi',  harga:55000,  stok:75, tipe_motor:'Vixion Lightning',deskripsi:'Kampas rem tromol belakang original Vixion.' },
      { id_produk:10, id_kategori:4, kode_produk:'YM-010', nama_produk:'Cover Body Depan Yamaha NMAX',    nama_kategori:'Body & Aksesoris',harga:375000, stok:12, tipe_motor:'NMAX 155',       deskripsi:'Cover bodi depan original NMAX warna hitam.' },
      { id_produk:11, id_kategori:4, kode_produk:'YM-011', nama_produk:'Spion Original Yamaha Aerox',     nama_kategori:'Body & Aksesoris',harga:225000, stok:25, tipe_motor:'Aerox 155',      deskripsi:'Sepasang spion original Yamaha Aerox 155.' },
      { id_produk:12, id_kategori:5, kode_produk:'YM-012', nama_produk:'Oli Mesin Yamalube Super Matic',  nama_kategori:'Oli & Cairan',    harga:65000,  stok:200,tipe_motor:'All Matic',      deskripsi:'Oli mesin original Yamalube untuk motor matic.' },
      { id_produk:13, id_kategori:5, kode_produk:'YM-013', nama_produk:'Oli Gardan Yamalube 140ml',       nama_kategori:'Oli & Cairan',    harga:25000,  stok:150,tipe_motor:'All Matic',      deskripsi:'Oli transmisi/gardan Yamalube untuk motor matic.' },
      { id_produk:14, id_kategori:6, kode_produk:'YM-014', nama_produk:'Filter Udara Yamaha NMAX',        nama_kategori:'Filter',          harga:95000,  stok:45, tipe_motor:'NMAX 155',       deskripsi:'Filter udara original NMAX.' },
      { id_produk:15, id_kategori:6, kode_produk:'YM-015', nama_produk:'Filter Oli Yamaha Aerox',         nama_kategori:'Filter',          harga:55000,  stok:60, tipe_motor:'Aerox 155',      deskripsi:'Filter oli original Yamaha Aerox 155.' },
      { id_produk:16, id_kategori:7, kode_produk:'YM-016', nama_produk:'Ban Luar IRC NR 73 110/80-14',    nama_kategori:'Ban & Velg',      harga:285000, stok:30, tipe_motor:'NMAX 155',       deskripsi:'Ban tubeless IRC NR 73 ukuran 110/80-14.' },
      { id_produk:17, id_kategori:7, kode_produk:'YM-017', nama_produk:'Ban Dalam FDR 80/90-17',          nama_kategori:'Ban & Velg',      harga:75000,  stok:40, tipe_motor:'Vixion/Jupiter', deskripsi:'Ban dalam FDR untuk motor bebek/sport.' },
    ],
    users: [
      { id_user:1, nama_lengkap:'Administrator', username:'admin', email:'admin@sparepartku.com', role:'admin', no_telepon:'08123456789' },
      { id_user:2, nama_lengkap:'Budi Santoso',  username:'budi123', email:'budi@gmail.com', role:'pelanggan', no_telepon:'08198765432' },
    ],
    keranjang: [],
    pesanan: [
      { id_pesanan:1, kode_pesanan:'SPK-20240301-AB1C2D', id_user:2, total_harga:850000, status_pesanan:'selesai', alamat_pengiriman:'Jl. Merdeka No.5, Surabaya', metode_pembayaran:'transfer', nama_lengkap:'Budi Santoso', email:'budi@gmail.com', created_at:'2024-03-01 10:00:00' },
      { id_pesanan:2, kode_pesanan:'SPK-20240310-EF3G4H', id_user:2, total_harga:370000, status_pesanan:'dikirim', alamat_pengiriman:'Jl. Merdeka No.5, Surabaya', metode_pembayaran:'ewallet',  nama_lengkap:'Budi Santoso', email:'budi@gmail.com', created_at:'2024-03-10 14:30:00' },
      { id_pesanan:3, kode_pesanan:'SPK-20240320-IJ5K6L', id_user:2, total_harga:130000, status_pesanan:'pending', alamat_pengiriman:'Jl. Merdeka No.5, Surabaya', metode_pembayaran:'cod',      nama_lengkap:'Budi Santoso', email:'budi@gmail.com', created_at:'2024-03-20 09:15:00' },
    ]
  };

  // ============================================================
  // INISIALISASI SERVICES
  // ============================================================
  const storage = new StorageManager('spk_');
  const api     = new APIClient();
  const auth    = new AuthManager(api, storage);
  const cart    = new CartManager(api, storage);

  // State aplikasi
  const state = {
    currentPage  : 'home',
    allProduk    : [],     // Array semua produk
    filteredProduk: [],    // Array produk setelah filter
    kategoriList : [],     // Array kategori
    currentPage2 : 1,
    searchTimer  : null,
    maxPrice     : 2000000
  };

  // ============================================================
  // UI HELPER FUNCTIONS
  // ============================================================

  /** Tampilkan toast notification */
  function showToast(msg, type = 'info', duration = 3000) {
    const toast = document.getElementById('toast');
    if (!toast) return;
    toast.textContent = msg;
    toast.className   = `toast show ${type}`;
    setTimeout(() => { toast.className = 'toast'; }, duration);
  }

  /** Tampilkan/sembunyikan loading */
  function setLoading(show) {
    const el = document.getElementById('loadingOverlay');
    if (el) el.style.display = show ? 'flex' : 'none';
  }

  /** Buka modal */
  function openModal(id) {
    const el = document.getElementById(id);
    if (el) el.classList.add('open');
  }

  /** Tutup modal */
  function closeModal(id) {
    const el = document.getElementById(id);
    if (el) el.classList.remove('open');
  }

  /** Pindah antar modal */
  function switchModal(fromId, toId) {
    closeModal(fromId);
    setTimeout(() => openModal(toId), 200);
  }

  /** Toggle navigasi mobile */
  function toggleNav() {
    const links = document.getElementById('navLinks');
    if (links) links.classList.toggle('open');
  }

  /** Scroll ke section */
  function scrollToSection(id) {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  }

  // ============================================================
  // NAVIGASI HALAMAN
  // ============================================================
  function showPage(page) {
    // Sembunyikan semua halaman
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    
    // Tampilkan halaman yang dipilih
    const target = document.getElementById(`page-${page}`);
    if (target) target.classList.add('active');
    
    // Update active state navbar
    document.querySelectorAll('.nav-link').forEach(l => {
      l.classList.toggle('active', l.dataset.page === page);
    });

    // Tutup nav mobile
    document.getElementById('navLinks')?.classList.remove('open');

    // Scroll ke atas
    window.scrollTo({ top: 0, behavior: 'smooth' });
    state.currentPage = page;

    // Load data spesifik per halaman
    switch (page) {
      case 'home':     loadHomeData();    break;
      case 'produk':   loadProdukPage();  break;
      case 'keranjang':loadKeranjang();   break;
      case 'admin':    loadAdminPage();   break;
    }
  }

  // ============================================================
  // HOME PAGE
  // ============================================================
  async function loadHomeData() {
    await loadKategoriGrid();
    await loadProdukHome();
  }

  async function loadKategoriGrid() {
    const grid = document.getElementById('kategoriGrid');
    if (!grid) return;

    const res = await api.get('get_kategori');
    if (!res.success) return;

    state.kategoriList = res.data;

    // Map ikon untuk setiap kategori
    const ikonMap = {
      'Mesin':            '⚙️',
      'Kelistrikan':      '⚡',
      'Rem & Suspensi':   '🛞',
      'Body & Aksesoris': '🏍️',
      'Oli & Cairan':     '🛢️',
      'Filter':           '🔧',
      'Ban & Velg':       '🔴',
    };

    // Pengulangan forEach untuk render kartu kategori
    let html = '';
    res.data.forEach(kat => {
      const ikon = ikonMap[kat.nama_kategori] || '📦';
      html += `
        <div class="kat-card" onclick="SparepartKu.filterByKategori(${kat.id_kategori})">
          <div class="kat-icon">${ikon}</div>
          <div class="kat-name">${kat.nama_kategori}</div>
          <div class="kat-count">${kat.jumlah_produk} produk</div>
        </div>
      `;
    });
    grid.innerHTML = html;
  }

  async function loadProdukHome() {
    const grid = document.getElementById('produkHomeGrid');
    if (!grid) return;

    // Loading skeleton
    let skeletonHtml = '';
    for (let i = 0; i < 4; i++) {
      skeletonHtml += '<div class="kat-skeleton" style="height:320px"></div>';
    }
    grid.innerHTML = skeletonHtml;

    const res = await api.get('get_produk');
    if (!res.success) return;

    state.allProduk = res.data;
    const featured = res.data.slice(0, 8); // Ambil 8 produk pertama

    grid.innerHTML = featured.map(d => renderProdukCard(new Produk(d))).join('');
  }

  // ============================================================
  // PRODUK PAGE
  // ============================================================
  async function loadProdukPage() {
    state.currentPage2 = 1;

    // Load produk jika belum ada
    if (state.allProduk.length === 0) {
      const res = await api.get('get_produk');
      if (res.success) state.allProduk = res.data;
    }

    // Load filter kategori
    buildFilterKategori();
    filterProduk();
  }

  function buildFilterKategori() {
    const filterEl = document.getElementById('filterKategori');
    if (!filterEl) return;

    // Ambil kategori dari data produk (Array.map + Set)
    const kategoriSet = new Set(state.allProduk.map(p => p.nama_kategori));

    // Juga isi select admin
    const apKategori = document.getElementById('apKategori');
    if (apKategori) {
      apKategori.innerHTML = '<option value="">Pilih Kategori</option>' +
        state.kategoriList.map(k => `<option value="${k.id_kategori}">${k.nama_kategori}</option>`).join('');
    }

    let html = `
      <label class="filter-item active">
        <input type="radio" name="kategori" value="0" checked onchange="SparepartKu.filterProduk()"/> Semua Kategori
      </label>
    `;

    // Pengulangan for...of
    for (const kat of kategoriSet) {
      const found = state.kategoriList.find(k => k.nama_kategori === kat);
      const val   = found ? found.id_kategori : 0;
      html += `
        <label class="filter-item">
          <input type="radio" name="kategori" value="${val}" onchange="SparepartKu.filterProduk()"/> ${kat}
        </label>
      `;
    }
    filterEl.innerHTML = html;
  }

  function filterProduk() {
    const search    = (document.getElementById('searchInput')?.value || '').toLowerCase();
    const katEl     = document.querySelector('input[name="kategori"]:checked');
    const kategori  = katEl ? parseInt(katEl.value) : 0;
    const sortVal   = document.getElementById('sortSelect')?.value || 'default';
    const maxPrice  = state.maxPrice;

    // Filter menggunakan Array.filter
    let filtered = state.allProduk.filter(p => {
      const matchSearch   = !search ||
        p.nama_produk.toLowerCase().includes(search) ||
        p.kode_produk.toLowerCase().includes(search) ||
        (p.tipe_motor || '').toLowerCase().includes(search);
      const matchKategori = kategori === 0 || p.id_kategori === kategori;
      const matchPrice    = parseFloat(p.harga) <= maxPrice;
      return matchSearch && matchKategori && matchPrice;
    });

    // Sorting (switch statement)
    switch (sortVal) {
      case 'price_asc':  filtered.sort((a, b) => a.harga - b.harga); break;
      case 'price_desc': filtered.sort((a, b) => b.harga - a.harga); break;
      case 'name_asc':   filtered.sort((a, b) => a.nama_produk.localeCompare(b.nama_produk)); break;
      default: break;
    }

    state.filteredProduk = filtered;
    renderProdukGrid(filtered);
  }

  function renderProdukGrid(data) {
    const grid   = document.getElementById('produkGrid');
    const count  = document.getElementById('produkCount');
    const loadBtn = document.getElementById('loadMoreBtn');
    if (!grid) return;

    // Update count
    if (count) count.textContent = `${data.length} produk ditemukan`;

    // Ambil halaman pertama
    const perPage = 12;
    const shown   = data.slice(0, perPage * state.currentPage2);

    // Pengulangan Array.map untuk render
    grid.innerHTML = shown.length > 0
      ? shown.map(d => renderProdukCard(new Produk(d))).join('')
      : '<div style="grid-column:1/-1;text-align:center;padding:60px;color:var(--text-muted)">Tidak ada produk ditemukan</div>';

    // Tampilkan/sembunyikan tombol load more
    if (loadBtn) {
      loadBtn.parentElement.style.display = shown.length < data.length ? 'block' : 'none';
    }

    // Update label filter aktif
    document.querySelectorAll('.filter-item').forEach(item => {
      const radio = item.querySelector('input[type="radio"]');
      item.classList.toggle('active', radio?.checked);
    });
  }

  function loadMoreProduk() {
    state.currentPage2++;
    renderProdukGrid(state.filteredProduk);
  }

  /** Render kartu produk (digunakan di berbagai tempat) */
  function renderProdukCard(produk) {
    const stokClass = produk.tersedia() ? '' : 'habis';
    const stokLabel = produk.tersedia() ? `Stok: ${produk.stok}` : 'Habis';
    return `
      <div class="produk-card" onclick="SparepartKu.showProdukDetail(${produk.id})">
        <div class="produk-card-img">
          <img src="${produk.getGambarUrl()}" alt="${produk.nama}"
               onerror="this.src='https://via.placeholder.com/300x300/1a1f35/4169e1?text=${encodeURIComponent(produk.nama.substring(0,10))}'"/>
        </div>
        <div class="produk-card-body">
          <div class="produk-card-kategori">${produk.kategori}</div>
          <div class="produk-card-nama">${produk.nama}</div>
          <div class="produk-card-tipe">🏍️ ${produk.tipeMotor}</div>
          <div class="produk-card-footer">
            <span class="produk-card-harga">${BaseEntity.formatRupiah(produk.harga)}</span>
            <span class="produk-card-stok ${stokClass}">${stokLabel}</span>
          </div>
          <button class="btn-add-cart" onclick="event.stopPropagation(); SparepartKu.addToCart(${produk.id})">
            🛒 Tambah ke Keranjang
          </button>
        </div>
      </div>
    `;
  }

  /** Debounce untuk search input */
  function debounceSearch() {
    clearTimeout(state.searchTimer);
    state.searchTimer = setTimeout(filterProduk, 400);
  }

  /** Update tampilan max price */
  function updatePriceDisplay() {
    const val = parseInt(document.getElementById('maxPrice')?.value || 2000000);
    state.maxPrice = val;
    const label = document.getElementById('maxPriceLabel');
    if (label) label.textContent = BaseEntity.formatRupiah(val);
    filterProduk();
  }

  /** Reset semua filter */
  function resetFilter() {
    document.getElementById('searchInput').value = '';
    document.getElementById('maxPrice').value = 2000000;
    document.getElementById('sortSelect').value = 'default';
    state.maxPrice = 2000000;
    const allRadio = document.querySelector('input[name="kategori"][value="0"]');
    if (allRadio) allRadio.checked = true;
    document.getElementById('maxPriceLabel').textContent = 'Rp 2.000.000';
    filterProduk();
  }

  /** Filter berdasarkan kategori dari home */
  function filterByKategori(idKategori) {
    showPage('produk');
    setTimeout(() => {
      const radio = document.querySelector(`input[name="kategori"][value="${idKategori}"]`);
      if (radio) { radio.checked = true; filterProduk(); }
    }, 300);
  }

  // ============================================================
  // DETAIL PRODUK
  // ============================================================
  function showProdukDetail(id) {
    const raw = state.allProduk.find(p => p.id_produk === id);
    if (!raw) return;
    const produk = new Produk(raw);

    document.getElementById('produkDetailContent').innerHTML = `
      <div class="produk-detail-grid">
        <div class="produk-detail-img">
          <img src="${produk.getGambarUrl()}" alt="${produk.nama}"
               onerror="this.src='https://via.placeholder.com/400x400/1a1f35/4169e1?text=${encodeURIComponent(produk.nama.substring(0,15))}'"/>
        </div>
        <div class="produk-detail-info">
          <div class="produk-card-kategori">${produk.kategori}</div>
          <h2>${produk.nama}</h2>
          <p style="color:var(--text-muted);font-size:.9rem;margin-bottom:8px">${produk.deskripsi}</p>
          <div class="detail-stok-badge">${produk.tersedia() ? `✅ Tersedia (${produk.stok} unit)` : '❌ Stok Habis'}</div>
          <div class="produk-detail-meta">
            <div class="meta-item"><span class="meta-label">Kode</span><span class="meta-val">${produk.kode}</span></div>
            <div class="meta-item"><span class="meta-label">Tipe Motor</span><span class="meta-val">${produk.tipeMotor}</span></div>
            <div class="meta-item"><span class="meta-label">Kategori</span><span class="meta-val">${produk.kategori}</span></div>
          </div>
          <div class="produk-detail-harga">${BaseEntity.formatRupiah(produk.harga)}</div>
          <div class="qty-selector">
            <span class="qty-label">Jumlah:</span>
            <div class="qty-control">
              <button class="qty-btn" onclick="changeDetailQty(-1)">−</button>
              <input type="number" class="qty-input" id="detailQty" value="1" min="1" max="${produk.stok}"/>
              <button class="qty-btn" onclick="changeDetailQty(1)">+</button>
            </div>
          </div>
          <button class="btn-primary w-full" onclick="SparepartKu.addToCartWithQty(${produk.id})" ${!produk.tersedia() ? 'disabled' : ''}>
            🛒 Tambah ke Keranjang
          </button>
        </div>
      </div>
    `;
    openModal('produkDetailModal');
  }

  // ============================================================
  // KERANJANG
  // ============================================================
  async function loadKeranjang() {
    if (!auth.isLoggedIn()) {
      document.getElementById('keranjangItems').innerHTML = `
        <div class="keranjang-empty">
          <div class="empty-icon">🔒</div>
          <h3>Login Diperlukan</h3>
          <p style="color:var(--text-muted);margin:10px 0">Silakan login untuk melihat keranjang belanja Anda.</p>
          <button class="btn-primary" onclick="SparepartKu.openModal('loginModal')" style="margin-top:16px">Login Sekarang</button>
        </div>
      `;
      document.getElementById('keranjangSummary').style.display = 'none';
      return;
    }

    document.getElementById('keranjangSummary').style.display = 'block';
    const items    = cart.getItems();
    const total    = cart.getTotalHarga();
    const container = document.getElementById('keranjangItems');

    if (items.length === 0) {
      container.innerHTML = `
        <div class="keranjang-empty">
          <div class="empty-icon">🛒</div>
          <h3>Keranjang Kosong</h3>
          <p style="color:var(--text-muted);margin:10px 0">Belum ada produk di keranjang.</p>
          <button class="btn-primary" onclick="SparepartKu.showPage('produk')" style="margin-top:16px">Mulai Belanja →</button>
        </div>
      `;
    } else {
      // Pengulangan Array.map untuk render item keranjang
      container.innerHTML = items.map(item => {
        const karItem = new KeranjangItem(item);
        const imgUrl  = `https://via.placeholder.com/90x90/1a1f35/4169e1?text=${encodeURIComponent((item.nama_produk || '').substring(0,5))}`;
        return `
          <div class="keranjang-item" id="kitem-${item.id_keranjang}">
            <div class="keranjang-item-img">
              <img src="${imgUrl}" alt="${item.nama_produk}"/>
            </div>
            <div class="keranjang-item-info">
              <div class="keranjang-item-nama">${item.nama_produk}</div>
              <div class="keranjang-item-harga">${BaseEntity.formatRupiah(item.harga)} / pcs</div>
              <div class="keranjang-item-actions">
                <button class="qty-btn" onclick="SparepartKu.updateQty(${item.id_keranjang}, -1)">−</button>
                <span class="qty-display">${item.jumlah}</span>
                <button class="qty-btn" onclick="SparepartKu.updateQty(${item.id_keranjang}, 1)">+</button>
                <span style="color:var(--accent2);font-weight:700">${BaseEntity.formatRupiah(parseFloat(item.harga) * item.jumlah)}</span>
                <button class="btn-hapus" onclick="SparepartKu.hapusKeranjang(${item.id_keranjang})">Hapus</button>
              </div>
            </div>
          </div>
        `;
      }).join('');
    }

    // Update summary
    document.getElementById('subtotalDisplay').textContent = BaseEntity.formatRupiah(total);
    document.getElementById('totalDisplay').textContent = BaseEntity.formatRupiah(total);
  }

  async function addToCart(produkId) {
    if (!auth.isLoggedIn()) { openModal('loginModal'); showToast('Silakan login terlebih dahulu', 'error'); return; }
    const raw = state.allProduk.find(p => p.id_produk === produkId);
    if (!raw) return;
    const produk = new Produk(raw);
    const result = await cart.addItem(produk);
    if (result) {
      showToast(`✅ ${produk.nama} ditambahkan ke keranjang`, 'success');
    } else {
      showToast('Gagal menambahkan ke keranjang', 'error');
    }
  }

  async function addToCartWithQty(produkId) {
    const qty = parseInt(document.getElementById('detailQty')?.value) || 1;
    await addToCart(produkId);
    closeModal('produkDetailModal');
  }

  async function hapusKeranjang(id) {
    const result = await cart.removeItem(id);
    if (result) {
      showToast('Item dihapus dari keranjang', 'info');
      loadKeranjang();
    }
  }

  function updateQty(id, delta) {
    const items = cart.getItems();
    const item  = items.find(i => i.id_keranjang === id);
    if (!item) return;

    // Percabangan if untuk validasi
    if (item.jumlah + delta < 1) {
      hapusKeranjang(id);
      return;
    }

    item.jumlah += delta;
    storage.write('cart', cart.getItems().map(i => i.id_keranjang === id ? item : i));
    loadKeranjang();
  }

  // ============================================================
  // CHECKOUT
  // ============================================================
  function showCheckout() {
    if (!auth.isLoggedIn()) { openModal('loginModal'); return; }
    if (cart.getTotalItems() === 0) { showToast('Keranjang masih kosong', 'error'); return; }
    document.getElementById('checkoutTotalDisplay').textContent = BaseEntity.formatRupiah(cart.getTotalHarga());
    openModal('checkoutModal');
  }

  async function prosesCheckout() {
    const alamat = document.getElementById('checkoutAlamat')?.value.trim();
    const metode = document.getElementById('checkoutMetode')?.value;
    const catatan= document.getElementById('checkoutCatatan')?.value;
    const errEl  = document.getElementById('checkoutError');

    // Validasi input
    if (!alamat) {
      errEl.textContent = 'Alamat pengiriman wajib diisi'; errEl.style.display = 'block';
      return;
    }
    errEl.style.display = 'none';

    setLoading(true);
    const res = await api.post('checkout', { alamat, metode, catatan });
    setLoading(false);

    if (res.success) {
      cart.clear();
      closeModal('checkoutModal');
      showToast(`✅ Pesanan berhasil! Kode: ${res.data?.kode_pesanan}`, 'success', 5000);
      showPage('home');
    } else {
      errEl.textContent = res.message || 'Checkout gagal'; errEl.style.display = 'block';
    }
  }

  // ============================================================
  // AUTH
  // ============================================================
  async function login() {
    const username = document.getElementById('loginUsername')?.value.trim();
    const password = document.getElementById('loginPassword')?.value;
    const errEl    = document.getElementById('loginError');
    const btn      = document.getElementById('btnLogin');

    if (!username || !password) {
      errEl.textContent = 'Username dan password wajib diisi'; errEl.style.display = 'block'; return;
    }

    btn.textContent = 'Memproses...'; btn.disabled = true;
    const result = await auth.login(username, password);
    btn.textContent = 'Masuk →'; btn.disabled = false;

    if (result.success) {
      closeModal('loginModal');
      updateAuthUI();
      showToast(`✅ Selamat datang, ${result.user.getNama()}!`, 'success');
      cart.loadFromServer();
    } else {
      errEl.textContent = result.message || 'Login gagal'; errEl.style.display = 'block';
    }
  }

  async function register() {
    const nama     = document.getElementById('regNama')?.value.trim();
    const username = document.getElementById('regUsername')?.value.trim();
    const email    = document.getElementById('regEmail')?.value.trim();
    const password = document.getElementById('regPassword')?.value;
    const telp     = document.getElementById('regTelp')?.value.trim();
    const errEl    = document.getElementById('regError');
    const btn      = document.getElementById('btnRegister');

    // Validasi (percabangan if)
    if (!nama || !username || !email || !password) {
      errEl.textContent = 'Semua field wajib diisi'; errEl.style.display = 'block'; return;
    }
    if (password.length < 6) {
      errEl.textContent = 'Password minimal 6 karakter'; errEl.style.display = 'block'; return;
    }

    btn.textContent = 'Mendaftar...'; btn.disabled = true;
    const result = await auth.register({ nama_lengkap: nama, username, email, password, no_telepon: telp });
    btn.textContent = 'Daftar →'; btn.disabled = false;

    if (result.success) {
      closeModal('registerModal');
      showToast('✅ Registrasi berhasil! Silakan login.', 'success');
      setTimeout(() => openModal('loginModal'), 500);
    } else {
      errEl.textContent = result.message || 'Registrasi gagal'; errEl.style.display = 'block';
    }
  }

  async function logout() {
    await auth.logout();
    cart.clear();
    updateAuthUI();
    showToast('Berhasil keluar', 'info');
    showPage('home');
  }

  function updateAuthUI() {
    const user = auth.getUser();
    const isLogin = auth.isLoggedIn();

    document.getElementById('authButtons').style.display = isLogin ? 'none' : 'flex';
    document.getElementById('userMenu').style.display    = isLogin ? 'flex' : 'none';

    if (isLogin && user) {
      document.getElementById('userGreeting').textContent = `Halo, ${user.getNama().split(' ')[0]}`;
      document.getElementById('adminBtn').style.display   = user.isAdmin() ? 'inline-block' : 'none';
    }
  }

  // ============================================================
  // ADMIN PAGE
  // ============================================================
  async function loadAdminPage() {
    if (!auth.isAdmin()) {
      showToast('Akses admin diperlukan', 'error');
      showPage('home'); return;
    }

    // Load statistik
    const statsRes = await api.get('get_stats');
    if (statsRes.success) {
      document.getElementById('statProduk').textContent  = statsRes.data.total_produk;
      document.getElementById('statPesanan').textContent = statsRes.data.total_pesanan;
      document.getElementById('statUser').textContent    = statsRes.data.total_user;
      document.getElementById('statRevenue').textContent = BaseEntity.formatRupiah(statsRes.data.total_revenue);
    }

    // Load tabel pesanan
    loadAdminOrders();
  }

  async function loadAdminOrders() {
    const res = await api.get('admin_get_orders');
    const container = document.getElementById('adminOrdersTable');
    if (!container) return;

    if (!res.success || !res.data.length) {
      container.innerHTML = '<p style="color:var(--text-muted)">Belum ada pesanan.</p>';
      return;
    }

    // Render tabel dengan Array.map
    container.innerHTML = `
      <div style="overflow-x:auto">
        <table class="admin-table">
          <thead>
            <tr>
              <th>Kode Pesanan</th><th>Pelanggan</th><th>Total</th>
              <th>Metode</th><th>Status</th><th>Tanggal</th><th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            ${res.data.map(o => `
              <tr>
                <td><strong>${o.kode_pesanan}</strong></td>
                <td>${o.nama_lengkap || '-'}<br/><small style="color:var(--text-muted)">${o.email || ''}</small></td>
                <td>${BaseEntity.formatRupiah(o.total_harga)}</td>
                <td>${o.metode_pembayaran}</td>
                <td><span class="status-badge status-${o.status_pesanan}">${o.status_pesanan}</span></td>
                <td>${new Date(o.created_at).toLocaleDateString('id-ID')}</td>
                <td>
                  <select class="select-sort" style="font-size:.78rem;padding:4px 8px" onchange="SparepartKu.updateOrderStatus(${o.id_pesanan}, this.value)">
                    ${['pending','diproses','dikirim','selesai','dibatalkan'].map(s =>
                      `<option value="${s}" ${s === o.status_pesanan ? 'selected' : ''}>${s}</option>`
                    ).join('')}
                  </select>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  async function updateOrderStatus(id, status) {
    const res = await api.post('update_order_status', { id_pesanan: id, status });
    showToast(res.success ? `Status diperbarui: ${status}` : 'Gagal memperbarui', res.success ? 'success' : 'error');
  }

  function switchAdminTab(tab) {
    document.querySelectorAll('.admin-tab-content').forEach(el => el.classList.remove('active'));
    document.querySelectorAll('.tab-btn').forEach(el => el.classList.remove('active'));
    document.getElementById(`adminTab${tab.charAt(0).toUpperCase() + tab.slice(1)}`).classList.add('active');
    event.target.classList.add('active');

    // Load data spesifik tab
    if (tab === 'produk') loadAdminProduk();
    if (tab === 'orders') loadAdminOrders();
  }

  async function loadAdminProduk() {
    const res = await api.get('get_produk');
    const container = document.getElementById('adminProdukTable');
    if (!container) return;

    if (!res.success || !res.data.length) {
      container.innerHTML = '<p style="color:var(--text-muted)">Belum ada produk.</p>'; return;
    }

    container.innerHTML = `
      <div style="overflow-x:auto">
        <table class="admin-table">
          <thead>
            <tr><th>Kode</th><th>Nama Produk</th><th>Kategori</th><th>Harga</th><th>Stok</th><th>Tipe</th></tr>
          </thead>
          <tbody>
            ${res.data.map(p => `
              <tr>
                <td>${p.kode_produk}</td>
                <td>${p.nama_produk}</td>
                <td>${p.nama_kategori}</td>
                <td>${BaseEntity.formatRupiah(p.harga)}</td>
                <td>${p.stok}</td>
                <td>${p.tipe_motor || '-'}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  async function submitAddProduk() {
    const data = {
      nama_produk: document.getElementById('apNama').value.trim(),
      kode_produk: document.getElementById('apKode').value.trim(),
      harga:       parseInt(document.getElementById('apHarga').value) || 0,
      stok:        parseInt(document.getElementById('apStok').value) || 0,
      id_kategori: parseInt(document.getElementById('apKategori').value) || 0,
      tipe_motor:  document.getElementById('apTipe').value.trim(),
      deskripsi:   document.getElementById('apDeskripsi').value.trim(),
    };
    // Validasi array required fields
    const required = ['nama_produk', 'kode_produk', 'harga', 'id_kategori'];
    let valid = true;
    for (const f of required) {
      if (!data[f]) { valid = false; break; }
    }
    if (!valid) { showToast('Semua field wajib diisi', 'error'); return; }

    showToast('Produk berhasil ditambahkan (demo mode)', 'success');
    closeModal('addProdukModal');
  }

  // ============================================================
  // KONTAK FORM
  // ============================================================
  function submitKontak(e) {
    e.preventDefault();
    // Pengulangan while untuk validasi (contoh penggunaan while)
    const fields = ['kontakNama', 'kontakEmail', 'kontakSubjek', 'kontakPesan'];
    let i = 0, allFilled = true;
    while (i < fields.length) {
      const el = document.getElementById(fields[i]);
      if (!el || !el.value.trim()) { allFilled = false; break; }
      i++;
    }
    if (!allFilled) { showToast('Semua field wajib diisi', 'error'); return; }
    showToast('✅ Pesan berhasil dikirim! Kami akan segera menghubungi Anda.', 'success', 4000);
    e.target.reset();
  }

  // ============================================================
  // NAVBAR SCROLL EFFECT
  // ============================================================
  function initNavbarScroll() {
    window.addEventListener('scroll', () => {
      const navbar = document.getElementById('navbar');
      if (navbar) navbar.classList.toggle('scrolled', window.scrollY > 50);
    });
  }

  // ============================================================
  // INISIALISASI APLIKASI
  // ============================================================
  async function init() {
    updateAuthUI();
    initNavbarScroll();
    loadHomeData();

    // Update badge keranjang
    document.getElementById('cartBadge').textContent = cart.getTotalItems();

    console.log('%c⚡ Sparepartku v1.0 Ready!', 'color:#0066ff;font-size:14px;font-weight:bold');
  }

  // Jalankan saat DOM siap
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  // ============================================================
  // PUBLIC API (fungsi yang bisa diakses dari HTML)
  // ============================================================
  return {
    showPage,
    openModal,
    closeModal,
    switchModal,
    toggleNav,
    scrollToSection,
    login,
    register,
    logout,
    addToCart,
    addToCartWithQty,
    hapusKeranjang,
    updateQty,
    showCheckout,
    prosesCheckout,
    showProdukDetail,
    filterProduk,
    filterByKategori,
    debounceSearch,
    updatePriceDisplay,
    resetFilter,
    loadMoreProduk,
    loadAdminOrders,
    loadAdminProduk,
    switchAdminTab,
    updateOrderStatus,
    submitAddProduk,
    submitKontak,
    BaseEntity
  };

})(); // End IIFE Namespace

// ============================================================
// Helper functions dipanggil dari HTML attribute
// ============================================================
function showPage(p)            { SparepartKu.showPage(p); }
function openModal(id)          { SparepartKu.openModal(id); }
function closeModal(id)         { SparepartKu.closeModal(id); }
function switchModal(f,t)       { SparepartKu.switchModal(f,t); }
function toggleNav()            { SparepartKu.toggleNav(); }
function scrollToSection(id)    { SparepartKu.scrollToSection(id); }
function login()                { SparepartKu.login(); }
function register()             { SparepartKu.register(); }
function logout()               { SparepartKu.logout(); }
function showCheckout()         { SparepartKu.showCheckout(); }
function prosesCheckout()       { SparepartKu.prosesCheckout(); }
function submitKontak(e)        { SparepartKu.submitKontak(e); }
function submitAddProduk()      { SparepartKu.submitAddProduk(); }

function changeDetailQty(delta) {
  const inp = document.getElementById('detailQty');
  if (!inp) return;
  const newVal = Math.max(1, parseInt(inp.value) + delta);
  inp.value = newVal;
}
