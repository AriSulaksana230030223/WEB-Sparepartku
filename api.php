<?php
/**
 * Sparepartku - API Handler
 * 
 * Endpoint AJAX untuk operasi data
 * Membaca/menulis ke file JSON sebagai fallback saat tanpa database
 * 
 * @package  Sparepartku\API
 * @version  1.0
 */

namespace Sparepartku\API;

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE');
header('Access-Control-Allow-Headers: Content-Type');

require_once __DIR__ . '/models.php';

use Sparepartku\Models\{Produk, Kategori, User, Keranjang, Pesanan};

// Fungsi helper: kirim response JSON
function sendResponse(bool $success, $data = null, string $message = '', int $code = 200): void {
    http_response_code($code);
    echo json_encode([
        'success' => $success,
        'message' => $message,
        'data'    => $data,
        'time'    => date('Y-m-d H:i:s')
    ]);
    exit;
}

// Fungsi helper: validasi session
function requireLogin(): array {
    session_start();
    if (empty($_SESSION['user'])) {
        sendResponse(false, null, 'Anda harus login terlebih dahulu', 401);
    }
    return $_SESSION['user'];
}

// Ambil action dari request
$action = $_GET['action'] ?? $_POST['action'] ?? '';
$method = $_SERVER['REQUEST_METHOD'];

// Router API
try {
    switch ($action) {

        // GET: Daftar produk
        case 'get_produk':
            $produkModel = new Produk();
            $kategori = (int) ($_GET['kategori'] ?? 0);
            $search   = trim($_GET['search'] ?? '');
            $page     = max(1, (int) ($_GET['page'] ?? 1));
            $limit    = 12;
            $offset   = ($page - 1) * $limit;
            $produk   = $produkModel->getFiltered($kategori, $search, $limit, $offset);
            sendResponse(true, $produk, 'Data produk berhasil diambil');
            break;

        // GET: Detail produk
        case 'get_produk_detail':
            $id = (int) ($_GET['id'] ?? 0);
            if (!$id) sendResponse(false, null, 'ID produk tidak valid', 400);
            $produkModel = new Produk();
            $produk = $produkModel->getById($id);
            if (!$produk) sendResponse(false, null, 'Produk tidak ditemukan', 404);
            sendResponse(true, $produk);
            break;

        // GET: Kategori dengan jumlah produk
        case 'get_kategori':
            $kategoriModel = new Kategori();
            $kategori = $kategoriModel->getAllWithCount();
            sendResponse(true, $kategori);
            break;

        // POST: Login user
        case 'login':
            if ($method !== 'POST') sendResponse(false, null, 'Method tidak diizinkan', 405);
            $input    = json_decode(file_get_contents('php://input'), true) ?? $_POST;
            $username = trim($input['username'] ?? '');
            $password = $input['password'] ?? '';
            if (!$username || !$password) sendResponse(false, null, 'Username dan password wajib diisi', 400);
            
            $userModel = new User();
            $user = $userModel->login($username, $password);
            if (!$user) sendResponse(false, null, 'Username/password salah', 401);
            
            session_start();
            $_SESSION['user'] = $user;
            sendResponse(true, ['user' => $user, 'role' => $user['role']], 'Login berhasil');
            break;

        // POST: Register user
        case 'register':
            if ($method !== 'POST') sendResponse(false, null, 'Method tidak diizinkan', 405);
            $input = json_decode(file_get_contents('php://input'), true) ?? $_POST;
            $required = ['nama_lengkap', 'username', 'email', 'password'];
            foreach ($required as $f) {
                if (empty($input[$f])) sendResponse(false, null, "Field {$f} wajib diisi", 400);
            }
            $userModel = new User();
            if ($userModel->exists($input['username'], $input['email'])) {
                sendResponse(false, null, 'Username atau email sudah digunakan', 409);
            }
            $id = $userModel->register($input);
            sendResponse($id > 0, ['id_user' => $id], $id > 0 ? 'Registrasi berhasil' : 'Registrasi gagal');
            break;

        // POST: Logout
        case 'logout':
            session_start();
            session_destroy();
            sendResponse(true, null, 'Logout berhasil');
            break;

        // POST: Tambah ke keranjang
        case 'add_to_cart':
            $user  = requireLogin();
            $input = json_decode(file_get_contents('php://input'), true) ?? $_POST;
            $idProduk = (int) ($input['id_produk'] ?? 0);
            $jumlah   = max(1, (int) ($input['jumlah'] ?? 1));
            if (!$idProduk) sendResponse(false, null, 'ID produk tidak valid', 400);
            
            $keranjangModel = new Keranjang();
            $result = $keranjangModel->addItem($user['id_user'], $idProduk, $jumlah);
            sendResponse($result, null, $result ? 'Produk ditambahkan ke keranjang' : 'Gagal menambahkan');
            break;

        // GET: Isi keranjang
        case 'get_cart':
            $user = requireLogin();
            $keranjangModel = new Keranjang();
            $items = $keranjangModel->getByUser($user['id_user']);
            $total = $keranjangModel->getTotal($user['id_user']);
            sendResponse(true, ['items' => $items, 'total' => $total]);
            break;

        // POST: Hapus dari keranjang
        case 'remove_cart_item':
            $user  = requireLogin();
            $input = json_decode(file_get_contents('php://input'), true) ?? $_POST;
            $id    = (int) ($input['id_keranjang'] ?? 0);
            $keranjangModel = new Keranjang();
            $result = $keranjangModel->removeItem($id, $user['id_user']);
            sendResponse($result, null, $result ? 'Item dihapus' : 'Gagal menghapus');
            break;

        // POST: Checkout / Buat pesanan
        case 'checkout':
            $user  = requireLogin();
            $input = json_decode(file_get_contents('php://input'), true) ?? $_POST;
            $alamat = trim($input['alamat'] ?? '');
            $metode = $input['metode'] ?? 'transfer';
            if (empty($alamat)) sendResponse(false, null, 'Alamat pengiriman wajib diisi', 400);
            
            $keranjangModel = new Keranjang();
            $items = $keranjangModel->getByUser($user['id_user']);
            if (empty($items)) sendResponse(false, null, 'Keranjang kosong', 400);
            
            $pesananModel = new Pesanan();
            $kode = $pesananModel->createOrder($user['id_user'], $items, $alamat, $metode, $input['catatan'] ?? '');
            if ($kode) {
                $keranjangModel->clearByUser($user['id_user']);
                sendResponse(true, ['kode_pesanan' => $kode], 'Pesanan berhasil dibuat');
            } else {
                sendResponse(false, null, 'Gagal membuat pesanan', 500);
            }
            break;

        // GET: Riwayat pesanan user
        case 'get_orders':
            $user = requireLogin();
            $pesananModel = new Pesanan();
            $orders = $pesananModel->getByUser($user['id_user']);
            sendResponse(true, $orders);
            break;

        // GET: Cek session
        case 'check_session':
            session_start();
            if (!empty($_SESSION['user'])) {
                sendResponse(true, $_SESSION['user'], 'Session aktif');
            } else {
                sendResponse(false, null, 'Tidak ada session');
            }
            break;

        // GET: Statistik (admin)
        case 'get_stats':
            $user = requireLogin();
            if ($user['role'] !== 'admin') sendResponse(false, null, 'Akses ditolak', 403);
            $produkModel   = new Produk();
            $pesananModel  = new Pesanan();
            $keranjangModel = new Keranjang();
            $db = \Sparepartku\Database\Database::getInstance();
            $stats = [
                'total_produk'  => $produkModel->countAll(),
                'total_pesanan' => $pesananModel->countAll(),
                'total_user'    => $db->count('users', "role = 'pelanggan'"),
                'total_revenue' => $db->selectOne("SELECT SUM(total_harga) as rev FROM pesanan WHERE status_pesanan = 'selesai'")['rev'] ?? 0
            ];
            sendResponse(true, $stats);
            break;

        // Admin: Semua pesanan
        case 'admin_get_orders':
            $user = requireLogin();
            if ($user['role'] !== 'admin') sendResponse(false, null, 'Akses ditolak', 403);
            $pesananModel = new Pesanan();
            $orders = $pesananModel->getAllWithUser();
            sendResponse(true, $orders);
            break;

        // Admin: Update status pesanan
        case 'update_order_status':
            $user  = requireLogin();
            if ($user['role'] !== 'admin') sendResponse(false, null, 'Akses ditolak', 403);
            $input  = json_decode(file_get_contents('php://input'), true) ?? $_POST;
            $id     = (int) ($input['id_pesanan'] ?? 0);
            $status = $input['status'] ?? '';
            $pesananModel = new Pesanan();
            $result = $pesananModel->updateStatus($id, $status);
            sendResponse($result, null, $result ? 'Status diperbarui' : 'Gagal memperbarui');
            break;

        default:
            sendResponse(false, null, 'Action tidak dikenal', 404);
    }
} catch (\Exception $e) {
    sendResponse(false, null, 'Server error: ' . $e->getMessage(), 500);
}
