"use strict";

/* ============================================================
   KONFIGURASI
   ============================================================ */

const KATEGORI = [
  {
    id: "pakaian-dinas-lapangan",
    nama: "Pakaian Dinas Lapangan (PDL)",
    emoji: "👕",
  },
  {
    id: "pakaian-kegiatan-belajar",
    nama: "Pakaian Kegiatan Belajar",
    emoji: "👔",
  },
  { id: "pakaian-olahraga", nama: "Pakaian Olahraga", emoji: "🏃" },
  { id: "pakaian-dalam", nama: "Pakaian Dalam", emoji: "🩲" },
  { id: "perlengkapan-mandi", nama: "Perlengkapan Mandi", emoji: "🧼" },
  { id: "perlengkapan-mencuci", nama: "Perlengkapan Mencuci", emoji: "🧺" },
  { id: "perlengkapan-ibadah", nama: "Perlengkapan Ibadah", emoji: "🙏" },
  { id: "perlengkapan-belajar", nama: "Perlengkapan Belajar", emoji: "📚" },
  { id: "perlengkapan-tidur", nama: "Perlengkapan Tidur", emoji: "🛏️" },
  { id: "perlengkapan-lain-lain", nama: "Perlengkapan Lain-lain", emoji: "📦" },
  {
    id: "perlengkapan-administrasi",
    nama: "Perlengkapan Administrasi",
    emoji: "📄",
  },
];

const KATEGORI_CADANGAN = "perlengkapan-lain-lain";
const FILTER_SEMUA = "semua";

/* ============================================================
   STATE
   ============================================================ */

let daftar = [];
let filterAktif = "pakaian-dinas-lapangan";

const el = {};

/* ============================================================
   UTILITAS UMUM
   ============================================================ */

function buatId() {
  return crypto.randomUUID
    ? crypto.randomUUID()
    : Date.now().toString(36) + Math.random().toString(36).slice(2);
}

function buatElemen(tag, kelas, teks) {
  const node = document.createElement(tag);
  if (kelas) node.className = kelas;
  if (teks !== undefined) node.textContent = teks;
  return node;
}

function cariKategori(id) {
  return (
    KATEGORI.find((kategori) => kategori.id === id) ||
    KATEGORI.find((kategori) => kategori.id === KATEGORI_CADANGAN)
  );
}

function normalisasiIdKategori(id) {
  return cariKategori(id).id;
}

function keWaktu(nilai) {
  const waktu = new Date(nilai).getTime();
  return Number.isFinite(waktu) ? waktu : Date.now();
}

function keJumlah(nilai) {
  const angka = Math.trunc(Number(nilai));
  if (!Number.isFinite(angka) || angka < 1) return 1;
  return Math.min(angka, 999);
}

function pesanError(error) {
  return error && error.message ? error.message : "Terjadi kesalahan.";
}

function tampilkanPesanError(awalan, error) {
  alert(awalan + ": " + pesanError(error));
}

/* ============================================================
   MODEL BARANG
   ============================================================ */

function normalisasiBarang(data) {
  if (!data || typeof data !== "object") return null;

  return {
    id: data.id || buatId(),
    nama: String(data.nama || "").trim(),
    kategori: normalisasiIdKategori(data.kategori),
    jumlah: keJumlah(data.jumlah),
    keterangan: data.keterangan ? String(data.keterangan).trim() : null,
    selesai: Boolean(data.selesai),
    dibuat: keWaktu(data.dibuat || Date.now()),
  };
}

function bersihkanDaftar(data) {
  return data.map(normalisasiBarang).filter((barang) => barang && barang.nama);
}

/* ============================================================
   DATA
   ============================================================ */

async function muatUlang() {
  const data = await Penyimpanan.muat();
  daftar = bersihkanDaftar(data);
  render();
}

function muatUlangTanpaError() {
  muatUlang().catch(() => {});
}

/* ============================================================
   RENDER
   ============================================================ */

function render() {
  renderFilter();
  renderDaftar();
  renderProgres();
}

function renderFilter() {
  const kategoriTerpakai = KATEGORI.filter((kategori) =>
    daftar.some((barang) => barang.kategori === kategori.id),
  );

  if (
    filterAktif !== FILTER_SEMUA &&
    !kategoriTerpakai.some((kategori) => kategori.id === filterAktif)
  ) {
    filterAktif = FILTER_SEMUA;
  }

  el.filter.innerHTML = "";
  el.filter.hidden = kategoriTerpakai.length <= 1;
  if (el.filter.hidden) return;

  kategoriTerpakai.forEach((kategori) => {
    el.filter.appendChild(
      buatChip(kategori.id, kategori.emoji + " " + kategori.nama),
    );
  });
}

function buatChip(id, teks) {
  const chip = buatElemen(
    "button",
    "chip" + (filterAktif === id ? " aktif" : ""),
    teks,
  );
  chip.type = "button";
  chip.addEventListener("click", () => {
    filterAktif = filterAktif === id ? FILTER_SEMUA : id;
    render();
  });
  return chip;
}

function renderDaftar() {
  el.daftar.innerHTML = "";

  KATEGORI.forEach((kategori) => {
    const barangKategori = ambilBarangKategori(kategori.id);
    if (barangKategori.length === 0) return;

    el.daftar.appendChild(buatJudulGrup(kategori, barangKategori));
    urutkanBarang(barangKategori).forEach((barang) => {
      el.daftar.appendChild(buatBarisBarang(barang));
    });
  });
}

function ambilBarangKategori(kategoriId) {
  return daftar.filter(
    (barang) => barang.kategori === kategoriId && cocokFilter(barang),
  );
}

function cocokFilter(barang) {
  return filterAktif === FILTER_SEMUA || barang.kategori === filterAktif;
}

function urutkanBarang(list) {
  return [...list].sort((a, b) => {
    if (a.selesai !== b.selesai) return a.selesai ? 1 : -1;
    return a.dibuat - b.dibuat;
  });
}

function buatJudulGrup(kategori, list) {
  const judul = buatElemen("h2", "grup", kategori.emoji + " " + kategori.nama);
  const jumlahSelesai = list.filter((barang) => barang.selesai).length;
  judul.appendChild(
    buatElemen("span", "jumlah", jumlahSelesai + "/" + list.length),
  );
  return judul;
}

function buatBarisBarang(barang) {
  const baris = buatElemen("div", "item" + (barang.selesai ? " selesai" : ""));

  baris.appendChild(buatCentang(barang));

  const namaWrap = document.createElement("div");
  namaWrap.className = "nama-wrap";
  namaWrap.appendChild(buatElemen("span", "nama", barang.nama));

  if (barang.keterangan) {
    namaWrap.appendChild(buatElemen("span", "keterangan", barang.keterangan));
  }

  baris.appendChild(namaWrap);

  if (barang.jumlah > 1) {
    baris.appendChild(buatElemen("span", "jumlah-barang", barang.jumlah + "×"));
  }

  return baris;
}

function buatCentang(barang) {
  const centang = document.createElement("input");
  centang.type = "checkbox";
  centang.checked = barang.selesai;
  centang.setAttribute("aria-label", "Sudah dibeli: " + barang.nama);
  centang.addEventListener("change", () => tanganiUbahStatus(barang, centang));
  return centang;
}

function renderProgres() {
  const total = daftar.length;
  const jumlahSelesai = daftar.filter((barang) => barang.selesai).length;
  const persen = total === 0 ? 0 : Math.round((jumlahSelesai / total) * 100);

  el.progres.hidden = total === 0;
  el.kosong.hidden = total !== 0;

  el.hitung.textContent =
    jumlahSelesai + " dari " + total + " barang sudah dibeli";
  el.persen.textContent = persen + "%";
  el.barIsi.style.width = persen + "%";
}

/* ============================================================
   STATUS KONEKSI
   ============================================================ */

function tampilkanStatus() {
  if (Penyimpanan.tersambung()) {
    el.status.textContent = "Tersambung ke Supabase";
    el.status.className = "status online";
  } else {
    el.status.textContent = "Mode lokal — data hanya tersimpan di browser ini";
    el.status.className = "status offline";
  }
}

function tampilkanStatusGagal() {
  el.status.textContent = "Gagal terhubung ke Supabase";
  el.status.className = "status offline";
}

/* ============================================================
   EVENT
   ============================================================ */

async function tanganiUbahStatus(barang, centang) {
  try {
    await Penyimpanan.ubahStatus(barang.id, centang.checked);
    await muatUlang();
  } catch (error) {
    centang.checked = !centang.checked;
    tampilkanPesanError("Gagal mengubah status", error);
  }
}

/* ============================================================
   INISIALISASI
   ============================================================ */

function ambilElemen() {
  el.filter = document.getElementById("filter");
  el.daftar = document.getElementById("daftar");
  el.progres = document.getElementById("progres");
  el.hitung = document.getElementById("hitung");
  el.persen = document.getElementById("persen");
  el.barIsi = document.getElementById("bar-isi");
  el.kosong = document.getElementById("kosong");
  el.status = document.getElementById("status");
}

async function inisialisasi() {
  ambilElemen();
  tampilkanStatus();

  try {
    await muatUlang();
  } catch (error) {
    tampilkanStatusGagal();
    tampilkanPesanError("Gagal memuat data", error);
    render();
  }

  if (Penyimpanan.tersambung()) {
    Penyimpanan.berlangganan(muatUlangTanpaError);
  }
}

inisialisasi();
