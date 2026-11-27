"use strict";

/**
 * Konfigurasi Supabase.
 *
 * Ambil dari dashboard Supabase: Project Settings -> API
 *  - Project URL
 *  - anon public key
 *
 * Selama dua nilai ini masih kosong, aplikasi otomatis berjalan dalam
 * mode lokal (data disimpan di browser, tidak tersinkron antar perangkat).
 */
window.KONFIG = {
  supabaseUrl: "https://sxtoaubwopzepppazslh.supabase.co",
  supabaseAnonKey: "sb_publishable_xHBiBKYOgOUhTD9mBmAZBA_jdrBHfY8",
  tabel: "barang",
};
