<p align="center">
  <img src="docs/banner.png" alt="Parity: panduan rubik 3x3, satu gerakan setiap kali" width="100%">
</p>

# Parity

Web app yang memandu orang menyelesaikan rubik 3x3 **miliknya sendiri**. Pengguna memindai rubik lewat webcam (atau mengisi manual), app memeriksa kondisinya, lalu memberi gerakan berikutnya satu per satu dengan kubus 3D beranimasi.

**Live:** https://parity.ridwanafazn.my.id

Bahasa antarmuka: Indonesia. Tema: light dan dark. Semua berjalan di browser, tanpa backend, dan gambar kamera tidak pernah keluar dari perangkat.

## Fitur

- **Scan kamera dan input manual.** Klasifikasi warna di ruang warna Lab dengan center sebagai referensi, stiker yang ragu ditandai, semua stiker bisa dikoreksi.
- **Validasi kondisi mustahil.** Jumlah warna, potongan ganda, sudut terpelintir, edge terbalik, dan paritas permutasi dicek sebelum guide mulai, dengan pesan yang menjelaskan masalahnya.
- **Dua metode.** Layer by Layer (8 tahap, sekitar 160 gerakan) dan CFOP (Cross, F2L, OLL, PLL). OLL dan PLL punya mode 2-look dan full (57 OLL, 21 PLL, 41 kasus F2L).
- **Guide 3D.** Kubus yang bisa di-drag, gerakan besar dengan kalimat biasa, alasan tiap algoritma, kontrol mundur, ulang, dan kecepatan. Keyboard: `Spasi` atau `→` maju, `←` mundur, `R` ulang animasi.
- **Checkpoint dan pemulihan.** Scan ulang di akhir tahap, tombol "Rubikku beda dengan di layar", dan sesi tersimpan di browser.
- **Latihan per tahap.** Pakai kubus virtual atau rubik asli, tiga tingkat bantuan (Petunjuk, Algoritma, Tunjukkan), dan pilihan kasus F2L, OLL, PLL.
- **Glosarium.** Notasi yang bisa diperagakan di kubus, daftar istilah dengan gambar dan tahap kemunculannya, dan daftar algoritma (termasuk 41 kasus F2L) dengan gambar kasus dan tombol "Latih ini". Istilah di halaman lain terhubung ke definisinya.
- **Responsif.** Dicek dari lebar 320 sampai 1920 px.

## Halaman

Routing memakai hash.

| Rute | Isi |
|---|---|
| `#/` | Selesaikan: input, scan, guide |
| `#/latihan` | Latihan per tahap (mendukung `?m=lbl\|cfop&t=<tahap>&case=<id>`) |
| `#/glosarium` | Notasi, istilah, algoritma |

## Menjalankan

Butuh Node.js dan npm.

```bash
npm install
npm run dev       # server dev
npm test          # Vitest, 579 test
npm run build     # type-check lalu build ke dist/
npm run preview   # coba hasil build
```

Kamera butuh `localhost` atau HTTPS.

## Deploy

Hasil build disajikan sebagai static assets oleh Cloudflare Workers (`wrangler.jsonc`), dengan custom domain `parity.ridwanafazn.my.id`. Alamat `workers.dev` dan preview URL dimatikan.

```bash
npm run deploy    # build lalu wrangler deploy (butuh wrangler yang sudah login)
```

## Teknologi

React 19, TypeScript, Vite, Tailwind CSS v4, three.js lewat react-three-fiber dan drei, Zustand (persist ke localStorage), Vitest. Solver dan model kubus buatan sendiri.

## Struktur

```
src/
  cube/       model kubus, gerakan, rotasi, validasi        (TS murni)
  solver/     LBL, CFOP, tabel algoritma                    (TS murni)
  vision/     klasifikasi warna dari sampel kamera
  pyraminx/   model, validasi, warna, geometri, dan solver Pyraminx (TS murni)
  practice/   pembuat kasus acak untuk latihan
  features/   input/, scan/, guide/, practice/, glossary/, pyraminx/, mirror/
  ui/         kubus 3D, jaring-jaring, logo, transisi, store
docs/         banner
PRD.md        spesifikasi produk dan status implementasi
PRODUCT.md    ringkasan produk dan prinsip desain
PYRAMINX.md   riset pasar dan rencana Pyraminx (v2)
MIRROR.md     rencana dan status mirror cube
HANDOVER.md   status, infrastruktur, keputusan, dan langkah lanjutan
```

`cube/` dan `solver/` tidak bergantung pada React, jadi bisa diuji terpisah.

## Pengujian

579 test otomatis. Solver LBL dan CFOP masing-masing diuji dengan 10.000 scramble acak, dan tiap tahap harus mencapai targetnya. Validasi kondisi, klasifikasi warna, urutan scan, pembuat kasus latihan, dan isi glosarium punya test sendiri. Pyraminx: solver diuji pada semua kondisi, arah animasi dan urutan scan diuji terhadap model.

## Batasan yang diketahui

- **Scan dengan rubik fisik belum pernah diuji.** Pengujian memakai kamera simulasi. Akurasi pembacaan warna di berbagai pencahayaan belum divalidasi, jadi koreksi manual selalu tersedia.
- Hanya skema warna standar (putih lawan kuning, merah lawan oranye, hijau lawan biru).
- Tidak ada pelacakan gerakan lewat kamera, rubik selain 3x3, timer, atau akun.

## Lisensi font

Figtree oleh Erik Kennedy, SIL Open Font License 1.1, di-host lokal (`src/assets/fonts/OFL.txt`).
