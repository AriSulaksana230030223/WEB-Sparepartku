<?php
/**
 * Sparepartku - Kelas Database
 * 
 * Kelas untuk mengelola koneksi dan operasi database
 * Menggunakan PDO dengan namespace Sparepartku\Database
 * 
 * @package  Sparepartku\Database
 * @version  1.0
 */

namespace Sparepartku\Database;

require_once __DIR__ . '/config.php';

use PDO;
use PDOException;

/**
 * Interface untuk operasi CRUD dasar
 */
interface DatabaseInterface {
    public function select(string $query, array $params = []): array;
    public function insert(string $table, array $data): int;
    public function update(string $table, array $data, string $where, array $params = []): bool;
    public function delete(string $table, string $where, array $params = []): bool;
}

/**
 * Kelas Database - Singleton Pattern
 * Mengelola koneksi PDO ke MySQL
 */
class Database implements DatabaseInterface {
    /** @var Database|null Instance tunggal (Singleton) */
    private static ?Database $instance = null;
    
    /** @var PDO Objek koneksi PDO */
    private PDO $pdo;
    
    /** @var array Log query untuk debugging */
    private array $queryLog = [];

    /**
     * Constructor private untuk Singleton
     */
    private function __construct() {
        $this->connect();
    }

    /**
     * Mendapatkan instance Database (Singleton)
     * @return Database
     */
    public static function getInstance(): Database {
        if (self::$instance === null) {
            self::$instance = new self();
        }
        return self::$instance;
    }

    /**
     * Membuat koneksi ke database
     * @throws PDOException jika koneksi gagal
     */
    private function connect(): void {
        $dsn = "mysql:host=" . DB_HOST . ";port=" . DB_PORT . ";dbname=" . DB_NAME . ";charset=" . DB_CHARSET;
        $options = [
            PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES   => false,
        ];
        try {
            $this->pdo = new PDO($dsn, DB_USER, DB_PASS, $options);
        } catch (PDOException $e) {
            die(json_encode(['error' => true, 'message' => 'Koneksi database gagal: ' . $e->getMessage()]));
        }
    }

    /**
     * Mendapatkan koneksi PDO
     * @return PDO
     */
    public function getConnection(): PDO {
        return $this->pdo;
    }

    /**
     * Menjalankan SELECT query
     * @param string $query Query SQL
     * @param array $params Parameter binding
     * @return array Hasil query
     */
    public function select(string $query, array $params = []): array {
        $stmt = $this->pdo->prepare($query);
        $stmt->execute($params);
        $this->queryLog[] = $query;
        return $stmt->fetchAll();
    }

    /**
     * Menjalankan SELECT untuk satu baris
     * @param string $query Query SQL
     * @param array $params Parameter binding
     * @return array|null Satu baris hasil query
     */
    public function selectOne(string $query, array $params = []): ?array {
        $stmt = $this->pdo->prepare($query);
        $stmt->execute($params);
        $result = $stmt->fetch();
        return $result ?: null;
    }

    /**
     * Insert data ke tabel
     * @param string $table Nama tabel
     * @param array $data Data yang akan diinsert
     * @return int ID terakhir yang diinsert
     */
    public function insert(string $table, array $data): int {
        $columns = implode(', ', array_keys($data));
        $placeholders = ':' . implode(', :', array_keys($data));
        $query = "INSERT INTO `{$table}` ({$columns}) VALUES ({$placeholders})";
        $stmt = $this->pdo->prepare($query);
        $stmt->execute($data);
        return (int) $this->pdo->lastInsertId();
    }

    /**
     * Update data di tabel
     * @param string $table Nama tabel
     * @param array $data Data yang akan diupdate
     * @param string $where Kondisi WHERE
     * @param array $params Parameter WHERE
     * @return bool Berhasil atau tidak
     */
    public function update(string $table, array $data, string $where, array $params = []): bool {
        $set = implode(', ', array_map(fn($k) => "`{$k}` = :{$k}", array_keys($data)));
        $query = "UPDATE `{$table}` SET {$set} WHERE {$where}";
        $stmt = $this->pdo->prepare($query);
        return $stmt->execute(array_merge($data, $params));
    }

    /**
     * Delete data dari tabel
     * @param string $table Nama tabel
     * @param string $where Kondisi WHERE
     * @param array $params Parameter WHERE
     * @return bool Berhasil atau tidak
     */
    public function delete(string $table, string $where, array $params = []): bool {
        $query = "DELETE FROM `{$table}` WHERE {$where}";
        $stmt = $this->pdo->prepare($query);
        return $stmt->execute($params);
    }

    /**
     * Mendapatkan jumlah baris
     * @param string $table Nama tabel
     * @param string $where Kondisi opsional
     * @param array $params Parameter opsional
     * @return int Jumlah baris
     */
    public function count(string $table, string $where = '1', array $params = []): int {
        $row = $this->selectOne("SELECT COUNT(*) as total FROM `{$table}` WHERE {$where}", $params);
        return (int) ($row['total'] ?? 0);
    }

    /**
     * Mencegah kloning instance (Singleton)
     */
    private function __clone() {}

    /**
     * Mencegah deserialisasi instance (Singleton)
     */
    public function __wakeup() {}
}
