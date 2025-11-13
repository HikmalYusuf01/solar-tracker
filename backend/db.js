const mysql = require('mysql2');

// Ganti sesuai konfigurasi MySQL Anda
const db = mysql.createConnection({
  host: 'localhost',
  user: 'root',         // ganti sesuai user MySQL Anda
  password: '',         // isi jika ada password MySQL
  database: 'solar_monitoring'
});

// Tes koneksi
db.connect((err) => {
  if (err) {
    console.error('❌ Gagal konek ke MySQL:', err);
  } else {
    console.log('✅ Terkoneksi ke MySQL');
  }
});

module.exports = db;
