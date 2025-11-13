// analitik.js

let powerChart, energyChart;

document.addEventListener('DOMContentLoaded', async () => {
  await renderSession();
  await loadPowerChart();
  await loadEnergyChart();
});

async function renderSession() {
  try {
    const res = await fetch('/api/session');
    const data = await res.json();
    const loginBox = document.getElementById('loginUser');
    if (loginBox) loginBox.textContent = `${data.username}`;

    const logoutLink = document.getElementById('logoutLink');
    if (logoutLink) {
      logoutLink.addEventListener('click', async (e) => {
        e.preventDefault();
        await fetch('/api/logout');
        window.location.href = '/login.html';
      });
    }

    if (data.role !== 'admin') {
      const settingsLink = document.querySelector('a[href="pengaturan.html"]');
      if (settingsLink) settingsLink.style.display = 'none';
    }
  } catch (err) {
    console.error('Gagal ambil session:', err);
  }
}

async function loadPowerChart() {
  const ctx = document.getElementById('powerChart').getContext('2d');

  try {
    const res = await fetch('/api/data');
    const records = await res.json();

    const labels = records.map(r => new Date(r.timestamp).toLocaleTimeString());
    const produksi = records.map(r => r.power);
    const beban = records.map(r => r.power * 0.75); // simulasi beban 75%

    powerChart = new Chart(ctx, {
      type: 'line',
      data: {
        labels,
        datasets: [
          {
            label: 'Produksi (W)',
            data: produksi,
            borderColor: 'yellow',
            fill: false
          },
          {
            label: 'Beban (W)',
            data: beban,
            borderColor: 'cyan',
            fill: false
          }
        ]
      },
      options: {
        responsive: true,
        scales: {
          y: { beginAtZero: true }
        }
      }
    });
  } catch (err) {
    console.error('Gagal ambil data produksi:', err);
  }
}

async function loadEnergyChart() {
  const ctx = document.getElementById('energyChart').getContext('2d');

  try {
    const res = await fetch('/api/data/history');
    const records = await res.json();

    const labels = records.map(r => r.date);
    const energi = records.map(r => r.energy_kWh);

    energyChart = new Chart(ctx, {
      type: 'bar',
      data: {
        labels,
        datasets: [{
          label: 'Energi Harian (kWh)',
          data: energi,
          backgroundColor: '#00c8ff'
        }]
      },
      options: {
        responsive: true,
        scales: {
          y: { beginAtZero: true }
        }
      }
    });
  } catch (err) {
    console.error('Gagal ambil data energi harian:', err);
  }
}

const exportBtn = document.getElementById('exportBtn');
if (exportBtn) {
  exportBtn.addEventListener('click', async () => {
    try {
      const res = await fetch('/api/data');
      const records = await res.json();
      let csvContent = 'Waktu,Tegangan (V),Arus (A),Daya (W)\n';
      records.forEach(r => {
        csvContent += `${r.timestamp},${r.voltage},${r.current},${r.power}\n`;
      });
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'data_analitik.csv';
      a.click();
    } catch (err) {
      console.error('Gagal export CSV:', err);
    }
  });
}
