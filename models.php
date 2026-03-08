<?php
/**
 * Sparepartku - Model Classes
 * 
 * Berisi model-model data dengan OOP lengkap:
 * - Inheritance (pewarisan)
 * - Polymorphism
 * - Encapsulation
 * - Interface
 * 
 * @package  Sparepartku\Models
 * @version  1.0
 */

namespace Sparepartku\Models;

require_once __DIR__ . '/database.php';

use Sparepartku\Database\Database;

// ============================================================
// ABSTRACT BASE MODEL
// ============================================================

/**
 * Abstract class BaseModel
 * Semua model mewarisi dari kelas ini (Inheritance)
 */
abstract class BaseModel {
    /** @var Database Instance database */
    protected Database $db;
    
    /** @var string Nama tabel */
    protected string $table;
    
    /** @var string Primary key */
    protected string $primaryKey = 'id';

    public function __construct() {
        $this->db = Database::getInstance();
    }

    /**
     * Ambil semua data (Polymorphism - bisa di-override)
     * @return array
     */
    public function getAll(): array {
        return $this->db->select("SELECT * FROM `{$this->table}`");
    }

    /**
     * Ambil data berdasarkan ID
     * @param int $id
     * @return array|null
     */
    public function getById(int $id): ?array {
        return $this->db->selectOne(
            "SELECT * FROM `{$this->table}` WHERE `{$this->primaryKey}` = ?",
            [$id]
        );
    }

    /**
     * Hapus data berdasarkan ID
     * @param int $id
     * @return bool
     */
    public function delete(int $id): bool {
        return $this->db->delete($this->table, "`{$this->primaryKey}` = :id", ['id' => $id]);
    }

    /**
     * Hitung total baris
     * @return int
     */
    public function countAll(): int {
        return $this->db->count($this->table);
    }

    /**
     * Method abstract wajib diimplementasi anak (Polymorphism)
     */
    abstract public function validate(array $data): bool;
}

// ============================================================
// MODEL PRODUK
// ============================================================

/**
 * Class Produk extends BaseModel
 */
class Produk extends BaseModel {
    protected string $table = 'produk';
    protected string $primaryKey = 'id_produk';

    /**
     * Validasi data produk (override abstract method)
     */
    public function validate(array $data): bool {
        return !empty($data['nama_produk']) && !empty($data['harga']) && isset($data['id_kategori']);
    }

    /**
     * Ambil semua produk dengan nama kategori (override getAll)
     */
    public function getAll(): array {
        return $this->db->select(
            "SELECT p.*, k.nama_kategori 
             FROM produk p 
             JOIN kategori k ON p.id_kategori = k.id_kategori 
             WHERE p.status = 'aktif' 
             ORDER BY p.created_at DESC"
        );
    }

    /**
     * Ambil produk dengan filter kategori & pencarian
     */
    public function getFiltered(int $kategori = 0, string $search = '', int $limit = 12, int $offset = 0): array {
        $where = "p.status = 'aktif'";
        $params = [];
        if ($kategori > 0) {
            $where .= " AND p.id_kategori = :kategori";
            $params['kategori'] = $kategori;
        }
        if (!empty($search)) {
            $where .= " AND (p.nama_produk LIKE :search OR p.kode_produk LIKE :search OR p.tipe_motor LIKE :search)";
            $params['search'] = "%{$search}%";
        }
        $params['limit'] = $limit;
        $params['offset'] = $offset;
        return $this->db->select(
            "SELECT p.*, k.nama_kategori 
             FROM produk p 
             JOIN kategori k ON p.id_kategori = k.id_kategori 
             WHERE {$where} 
             ORDER BY p.created_at DESC 
             LIMIT :limit OFFSET :offset",
            $params
        );
    }

    /**
     * Tambah produk baru
     */
    public function create(array $data): int {
        if (!$this->validate($data)) return 0;
        return $this->db->insert('produk', $data);
    }

    /**
     * Update produk
     */
    public function update(int $id, array $data): bool {
        return $this->db->update('produk', $data, 'id_produk = :id', ['id' => $id]);
    }

    /**
     * Kurangi stok produk
     */
    public function kurangiStok(int $id, int $jumlah): bool {
        return (bool) $this->db->select(
            "UPDATE produk SET stok = stok - ? WHERE id_produk = ? AND stok >= ?",
            [$jumlah, $id, $jumlah]
        );
    }

    /**
     * Ambil produk terlaris
     */
    public function getTerlaris(int $limit = 4): array {
        return $this->db->select(
            "SELECT p.*, k.nama_kategori, COALESCE(SUM(dp.jumlah), 0) as total_terjual
             FROM produk p
             JOIN kategori k ON p.id_kategori = k.id_kategori
             LEFT JOIN detail_pesanan dp ON p.id_produk = dp.id_produk
             WHERE p.status = 'aktif'
             GROUP BY p.id_produk
             ORDER BY total_terjual DESC
             LIMIT ?",
            [$limit]
        );
    }
}

// ============================================================
// MODEL KATEGORI
// ============================================================

/**
 * Class Kategori extends BaseModel
 */
class Kategori extends BaseModel {
    protected string $table = 'kategori';
    protected string $primaryKey = 'id_kategori';

    public function validate(array $data): bool {
        return !empty($data['nama_kategori']);
    }

    public function create(array $data): int {
        if (!$this->validate($data)) return 0;
        return $this->db->insert('kategori', $data);
    }

    public function getAllWithCount(): array {
        return $this->db->select(
            "SELECT k.*, COUNT(p.id_produk) as jumlah_produk 
             FROM kategori k 
             LEFT JOIN produk p ON k.id_kategori = p.id_kategori AND p.status = 'aktif'
             GROUP BY k.id_kategori 
             ORDER BY k.nama_kategori"
        );
    }
}

// ============================================================
// MODEL USER (dengan enkapsulasi password)
// ============================================================

/**
 * Class User extends BaseModel
 * Menerapkan enkapsulasi untuk data sensitif
 */
class User extends BaseModel {
    protected string $table = 'users';
    protected string $primaryKey = 'id_user';

    /** @var array Kolom yang tidak boleh ditampilkan */
    private array $hidden = ['password'];

    public function validate(array $data): bool {
        return !empty($data['username']) && !empty($data['email']) && !empty($data['password']);
    }

    /**
     * Register user baru
     */
    public function register(array $data): int {
        if (!$this->validate($data)) return 0;
        $data['password'] = password_hash($data['password'], PASSWORD_BCRYPT);
        return $this->db->insert('users', $data);
    }

    /**
     * Login user
     */
    public function login(string $username, string $password): ?array {
        $user = $this->db->selectOne(
            "SELECT * FROM users WHERE (username = ? OR email = ?) AND status = 'aktif'",
            [$username, $username]
        );
        if ($user && password_verify($password, $user['password'])) {
            unset($user['password']); // Enkapsulasi: sembunyikan password
            return $user;
        }
        return null;
    }

    /**
     * Cek apakah username/email sudah ada
     */
    public function exists(string $username, string $email): bool {
        $result = $this->db->selectOne(
            "SELECT id_user FROM users WHERE username = ? OR email = ?",
            [$username, $email]
        );
        return $result !== null;
    }

    /**
     * Update profil user
     */
    public function updateProfile(int $id, array $data): bool {
        if (isset($data['password'])) {
            $data['password'] = password_hash($data['password'], PASSWORD_BCRYPT);
        }
        return $this->db->update('users', $data, 'id_user = :id', ['id' => $id]);
    }
}

// ============================================================
// MODEL KERANJANG
// ============================================================

/**
 * Class Keranjang extends BaseModel
 */
class Keranjang extends BaseModel {
    protected string $table = 'keranjang';
    protected string $primaryKey = 'id_keranjang';

    public function validate(array $data): bool {
        return isset($data['id_user'], $data['id_produk'], $data['jumlah']);
    }

    /**
     * Ambil isi keranjang user
     */
    public function getByUser(int $userId): array {
        return $this->db->select(
            "SELECT k.*, p.nama_produk, p.harga, p.gambar, p.stok, p.kode_produk,
                    (p.harga * k.jumlah) as subtotal
             FROM keranjang k
             JOIN produk p ON k.id_produk = p.id_produk
             WHERE k.id_user = ?
             ORDER BY k.created_at DESC",
            [$userId]
        );
    }

    /**
     * Tambah atau update item keranjang
     */
    public function addItem(int $userId, int $produkId, int $jumlah): bool {
        $existing = $this->db->selectOne(
            "SELECT * FROM keranjang WHERE id_user = ? AND id_produk = ?",
            [$userId, $produkId]
        );
        if ($existing) {
            return $this->db->update('keranjang',
                ['jumlah' => $existing['jumlah'] + $jumlah],
                'id_keranjang = :id',
                ['id' => $existing['id_keranjang']]
            );
        }
        return (bool) $this->db->insert('keranjang', [
            'id_user'   => $userId,
            'id_produk' => $produkId,
            'jumlah'    => $jumlah
        ]);
    }

    /**
     * Hapus item dari keranjang
     */
    public function removeItem(int $id, int $userId): bool {
        return $this->db->delete('keranjang', 'id_keranjang = :id AND id_user = :uid',
            ['id' => $id, 'uid' => $userId]);
    }

    /**
     * Hitung total harga keranjang
     */
    public function getTotal(int $userId): float {
        $result = $this->db->selectOne(
            "SELECT SUM(p.harga * k.jumlah) as total
             FROM keranjang k JOIN produk p ON k.id_produk = p.id_produk
             WHERE k.id_user = ?",
            [$userId]
        );
        return (float) ($result['total'] ?? 0);
    }

    /**
     * Kosongkan keranjang user
     */
    public function clearByUser(int $userId): bool {
        return $this->db->delete('keranjang', 'id_user = :uid', ['uid' => $userId]);
    }
}

// ============================================================
// MODEL PESANAN
// ============================================================

/**
 * Class Pesanan extends BaseModel
 */
class Pesanan extends BaseModel {
    protected string $table = 'pesanan';
    protected string $primaryKey = 'id_pesanan';

    public function validate(array $data): bool {
        return isset($data['id_user'], $data['alamat_pengiriman'], $data['total_harga']);
    }

    /**
     * Buat pesanan baru dengan detail
     * Menggunakan transaksi database
     */
    public function createOrder(int $userId, array $items, string $alamat, string $metode, string $catatan = ''): ?string {
        $db = $this->db->getConnection();
        try {
            $db->beginTransaction();
            $kodePesanan = 'SPK-' . date('Ymd') . '-' . strtoupper(substr(uniqid(), -6));
            $total = array_sum(array_map(fn($i) => $i['harga'] * $i['jumlah'], $items));

            $idPesanan = $this->db->insert('pesanan', [
                'kode_pesanan'      => $kodePesanan,
                'id_user'           => $userId,
                'total_harga'       => $total,
                'alamat_pengiriman' => $alamat,
                'metode_pembayaran' => $metode,
                'catatan'           => $catatan
            ]);

            foreach ($items as $item) {
                $this->db->insert('detail_pesanan', [
                    'id_pesanan'  => $idPesanan,
                    'id_produk'   => $item['id_produk'],
                    'jumlah'      => $item['jumlah'],
                    'harga_satuan'=> $item['harga'],
                    'subtotal'    => $item['harga'] * $item['jumlah']
                ]);
            }

            $db->commit();
            return $kodePesanan;
        } catch (\Exception $e) {
            $db->rollBack();
            return null;
        }
    }

    /**
     * Ambil pesanan user
     */
    public function getByUser(int $userId): array {
        return $this->db->select(
            "SELECT * FROM pesanan WHERE id_user = ? ORDER BY created_at DESC",
            [$userId]
        );
    }

    /**
     * Ambil semua pesanan (admin)
     */
    public function getAllWithUser(): array {
        return $this->db->select(
            "SELECT p.*, u.nama_lengkap, u.email, u.no_telepon
             FROM pesanan p
             JOIN users u ON p.id_user = u.id_user
             ORDER BY p.created_at DESC"
        );
    }

    /**
     * Update status pesanan
     */
    public function updateStatus(int $id, string $status): bool {
        return $this->db->update('pesanan', ['status_pesanan' => $status], 'id_pesanan = :id', ['id' => $id]);
    }
}
