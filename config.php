<?php
/**
 * Sparepartku - Konfigurasi Database
 * 
 * File konfigurasi koneksi database MySQL via XAMPP
 * 
 * @package  Sparepartku
 * @version  1.0
 * @author   Sparepartku Dev Team
 */

namespace Sparepartku\Config;

// Konstanta konfigurasi database
define('DB_HOST', 'localhost');
define('DB_USER', 'root');
define('DB_PASS', '');
define('DB_NAME', 'sparepartku');
define('DB_PORT', 3306);
define('DB_CHARSET', 'utf8mb4');

// Konstanta aplikasi
define('APP_NAME', 'Sparepartku');
define('APP_URL', 'http://localhost/sparepartku');
define('APP_VERSION', '1.0.0');
define('UPLOAD_PATH', __DIR__ . '/../uploads/');
define('UPLOAD_URL', APP_URL . '/uploads/');
