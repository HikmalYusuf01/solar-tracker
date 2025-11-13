// controllers/dataController.js
const db = require('../db');

//
// === POST DATA (Panel + Beban) ===
//
const postData = (req, res) => {
  const { panel, beban } = req.body;

  if (!panel || !beban) {
    return res.status(400).json({ message: "Data tidak lengkap" });
  }

  const qPanel = `INSERT INTO panel (voltage, current, power) VALUES (?, ?, ?)`;
  const qBeban = `INSERT INTO beban (voltage, current, power) VALUES (?, ?, ?)`;

  db.query(qPanel, [panel.voltage, panel.current, panel.power], (err) => {
    if (err) {
      console.error("Gagal simpan PANEL:", err);
      return res.status(500).json({ message: "Gagal simpan data panel" });
    }

    db.query(qBeban, [beban.voltage, beban.current, beban.power], (err2) => {
      if (err2) {
        console.error("Gagal simpan BEBAN:", err2);
        return res.status(500).json({ message: "Gagal simpan data beban" });
      }

      res.json({ message: "Data panel & beban berhasil disimpan" });
    });
  });
};

//
// === GET DATA TERBARU ===
//
const getLatestData = (req, res) => {
  const query = `
    SELECT 
      p.voltage AS panel_voltage,
      p.current AS panel_current,
      p.power AS panel_power,
      b.voltage AS beban_voltage,
      b.current AS beban_current,
      b.power AS beban_power
    FROM panel p
    JOIN beban b ON b.id = (SELECT MAX(id) FROM beban)
    ORDER BY p.id DESC
    LIMIT 1
  `;

  db.query(query, (err, results) => {
    if (err) {
      console.error("Gagal ambil data:", err);
      return res.status(500).json({ message: "Gagal ambil data" });
    }

    if (results.length === 0) {
      return res.status(404).json({ message: "Belum ada data" });
    }

    // Format sesuai script.js frontend
    res.json({
      panel: {
        voltage: results[0].panel_voltage,
        current: results[0].panel_current,
        power: results[0].panel_power
      },
      beban: {
        voltage: results[0].beban_voltage,
        current: results[0].beban_current,
        power: results[0].beban_power
      }
    });
  });
};

//
// === GET HISTORY ENERGI ===
//
const getDailyEnergy = (req, res) => {
  const query = `
    SELECT DATE(created_at) AS date, 
           ROUND(SUM(power)/1000, 2) AS energy_kWh
    FROM panel
    GROUP BY DATE(created_at)
    ORDER BY date DESC
    LIMIT 7
  `;

  db.query(query, (err, results) => {
    if (err) {
      console.error("Gagal ambil data energi:", err);
      return res.status(500).json({ message: "Gagal ambil data energi" });
    }
    res.json(results);
  });
};

//
// === DASHBOARD METRICS ===
//
const getDashboardMetrics = (req, res) => {
  const query = `
    SELECT 
      p.power AS power_produce,
      b.power AS power_load,
      (
        SELECT ROUND(SUM(power)/1000, 2) 
        FROM panel 
        WHERE DATE(created_at) = CURDATE()
      ) AS energy_today,
      ROUND(MAX(p.power), 2) AS peak_power,
      ROUND(AVG(b.power), 2) AS avg_load,
      ROUND(
        ((SELECT SUM(power) FROM panel WHERE DATE(created_at)=CURDATE()) -
         (SELECT SUM(power) FROM beban WHERE DATE(created_at)=CURDATE())) / 1000, 2
      ) AS net_energy,
      80 AS battery_health
    FROM panel p
    JOIN beban b ON b.id = (SELECT MAX(id) FROM beban)
    ORDER BY p.id DESC
    LIMIT 1
  `;

  db.query(query, (err, results) => {
    if (err) {
      console.error("Gagal ambil metrik:", err);
      return res.status(500).json({ message: "Gagal ambil metrik" });
    }

    res.json(results[0] || {});
  });
};

//
// === USER AUTH ===
//
const register = (req, res) => {
  const { username, password, role } = req.body;
  const query = 'INSERT INTO users (username, password, role) VALUES (?, ?, ?)';

  db.query(query, [username, password, role], (err) => {
    if (err) {
      console.error("Registrasi gagal:", err);
      return res.status(500).json({ message: "Username sudah dipakai" });
    }
    res.status(201).json({ message: "Akun berhasil dibuat" });
  });
};

const login = (req, res) => {
  const { username, password } = req.body;
  const query = 'SELECT * FROM users WHERE username = ? AND password = ?';

  db.query(query, [username, password], (err, results) => {
    if (err) {
      console.error("Login error:", err);
      return res.status(500).json({ message: "Server error" });
    }
    if (results.length > 0) {
      req.session.loggedIn = true;
      req.session.username = username;
      req.session.role = results[0].role;
      res.json({ success: true });
    } else {
      res.status(401).json({ message: "Username atau password salah" });
    }
  });
};

const logout = (req, res) => {
  req.session.destroy(() => {
    res.redirect('/login.html');
  });
};

module.exports = {
  postData,
  getLatestData,
  getDailyEnergy,
  getDashboardMetrics,
  register,
  login,
  logout
};
