/**
 * Konfigurasi terpusat frontend FlipPlay Demo (Modul 6).
 * Ubah API_BASE_URL saat deploy ke production.
 */
window.APP_CONFIG = {
  // Default: same-origin Laravel server (php artisan serve)
  API_BASE_URL: window.location.origin + "/api",
};
