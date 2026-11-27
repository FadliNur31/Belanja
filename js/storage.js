"use strict";

/**
 * Lapisan penyimpanan (hanya baca + ubah status).
 *
 * - Kalau Supabase sudah dikonfigurasi di js/config.js, data dibaca dari
 *   tabel Supabase (bisa diakses dari perangkat lain, realtime).
 * - Kalau belum, otomatis pakai localStorage.
 *
 * Fungsi bersifat async agar cara pakainya sama di kedua mode.
 */
const Penyimpanan = (() => {
  const KONFIG = window.KONFIG || {};
  const NAMA_TABEL = KONFIG.tabel || "barang";

  const KUNCI_LOKAL = "daftar-belanja-v2";
  const KUNCI_LOKAL_LAMA = "daftar-belanja-sederhana";

  const klien = buatKlien();

  function rapikanUrl(url) {
    return String(url || "")
      .trim()
      .replace(/\/+$/, "")
      .replace(/\/rest\/v1$/i, "");
  }

  function buatKlien() {
    if (!window.supabase) return null;

    const url = rapikanUrl(KONFIG.supabaseUrl);
    const kunci = String(KONFIG.supabaseAnonKey || "").trim();
    if (!url || !kunci) return null;

    return window.supabase.createClient(url, kunci);
  }

  function tersambung() {
    return klien !== null;
  }

  /* ---------------- Supabase ---------------- */

  async function muatSupabase() {
    const { data, error } = await klien
      .from(NAMA_TABEL)
      .select("id, nama, kategori, jumlah, keterangan, selesai, dibuat")
      .order("dibuat", { ascending: true });

    if (error) throw error;
    return data || [];
  }

  async function ubahStatusSupabase(id, selesai) {
    const { error } = await klien
      .from(NAMA_TABEL)
      .update({ selesai: selesai })
      .eq("id", id);

    if (error) throw error;
  }

  /* ---------------- Mode lokal (localStorage) ---------------- */

  function bacaLokal() {
    try {
      const data = JSON.parse(localStorage.getItem(KUNCI_LOKAL));
      return Array.isArray(data) ? data : [];
    } catch (e) {
      return [];
    }
  }

  function adaDataLokal() {
    try {
      return localStorage.getItem(KUNCI_LOKAL) !== null;
    } catch (e) {
      return false;
    }
  }

  async function muatLokal() {
    if (!adaDataLokal()) {
      try {
        const dataLama = JSON.parse(localStorage.getItem(KUNCI_LOKAL_LAMA));
        if (Array.isArray(dataLama)) return dataLama;
      } catch (e) {
        /* abaikan data lama yang rusak */
      }
    }
    return bacaLokal();
  }

  async function ubahStatusLokal(id, selesai) {
    const daftar = await muatLokal();
    const barang = daftar.find((item) => item.id === id);
    if (!barang) return;

    barang.selesai = selesai;
    try {
      localStorage.setItem(KUNCI_LOKAL, JSON.stringify(daftar));
    } catch (e) {
      /* storage penuh atau tidak tersedia */
    }
  }

  /* ---------------- API publik ---------------- */

  function muat() {
    return tersambung() ? muatSupabase() : muatLokal();
  }

  function ubahStatus(id, selesai) {
    return tersambung()
      ? ubahStatusSupabase(id, selesai)
      : ubahStatusLokal(id, selesai);
  }

  /**
   * Ikut menerima perubahan dari perangkat lain (khusus Supabase).
   * Di mode lokal tidak ada yang perlu di-subscribe.
   */
  function berlangganan(onPerubahan) {
    if (!tersambung()) return;

    klien
      .channel("perubahan-" + NAMA_TABEL)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: NAMA_TABEL },
        onPerubahan,
      )
      .subscribe();
  }

  return { tersambung, muat, ubahStatus, berlangganan };
})();
