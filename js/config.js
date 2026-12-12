/**
 * config.js — Konfigurasi Frontend OtoSteam (R11: Nol rahasia di frontend)
 * Ganti GAS_API_URL dengan URL Web App (/exec) dari Google Apps Script Anda.
 */
window.CONFIG = {
  GAS_API_URL: 'https://script.google.com/macros/s/AKfycbzfB2XW_HHbj1OEw-CyvuR63204Wy1DNyNJnBjI-gFOcQoRjgSTiiw4y24fxDzDSvV9/exec',
  USE_MOCK: true // Otomatis beralih ke mode produksi setelah GAS_API_URL diisi URL /exec asli
};
