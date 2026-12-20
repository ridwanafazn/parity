# Parity v2: Pyraminx

Status: **rencana, belum ada kode.** Disusun 20 Desember 2026. Spesifikasi 3x3 tetap di `PRD.md`.

## 1. Riset pasar

Jumlah label "terjual" di hasil pencarian Tokopedia "rubik [jenis]", diambil 20 Desember 2026.

| # | Jenis | Perkiraan total terjual | Produk teratas |
|---|---|---|---|
| 1 | 3x3 | ± 18.900 | MoYu Meilong 3, 10rb+, Rp70.000 |
| 2 | Rubik ular (snake) | ± 6.800 | Diansheng Snake 24, 3rb+ |
| 3 | 2x2 | ± 6.600 | MoYu Meilong 2, 6rb+, Rp95.000 |
| 4 | **Pyraminx** | ± 3.500 | MoYu Meilong, 2rb+, Rp45.000 |
| 5 | Megaminx | ± 2.600 | MoYu Meilong dan QiYi, masing-masing 1rb+ |
| 6 | 4x4 | ± 2.300 | YJ Guansu, 1rb+, Rp70.000 |
| 6 | Mirror cube | ± 2.300 | MoYu Meilong Mirror, 1rb+, Rp65.000 |
| 8 | Skewb | ± 800 | beberapa produk, 100+ |
| 9 | 5x5 | ± 500 | MoYu Meilong 5M, 100+ |
| 10 | Square-1 | ± 100 | paling banyak 40 |

Batasan: hanya hasil yang sempat termuat, label dibulatkan ke bawah dan tanpa periode, listing paket bisa terhitung di beberapa jenis. Shopee, 6x6, 7x7, dan Clock tidak dicek.

2x2 lebih laku daripada Pyraminx. Pyraminx dipilih oleh pemilik proyek.

## 2. Fakta Pyraminx

| Hal | Isi | Status |
|---|---|---|
| Potongan | 4 ujung (tip), 4 sudut dalam (axial), 6 edge. 9 stiker per sisi, 36 total | [Jaap](https://www.jaapsch.net/puzzles/pyraminx.htm) |
| Aturan sah | Permutasi edge genap, jumlah edge terbalik genap. Tip dan axial bebas berputar | [Jaap](https://www.jaapsch.net/puzzles/pyraminx.htm) |
| Jumlah kondisi | 933.120 tanpa tip, 75.582.720 dengan tip (×81) | [Jaap](https://www.jaapsch.net/puzzles/pyraminx.htm), perkalian dihitung sendiri |
| Solusi terpendek | Maksimal 11 gerakan tanpa tip (+4 untuk tip) | 11: [Jaap](https://www.jaapsch.net/puzzles/pyraminx.htm). +4: satu putaran per tip |
| Notasi | `U L R B` memutar dua lapis, `u l r b` hanya tip. Putaran 120°, huruf polos searah jarum jam, `'` sebaliknya. Tidak ada `2` | [Regulasi WCA 12e](https://www.worldcubeassociation.org/regulations/), terbaca lewat ringkasan saja. **Cek teks aslinya di F1.0**, termasuk dari sudut mana arah dinilai |
| Warna | Umumnya merah, hijau, biru, kuning. Susunannya bisa beda antar merek | **Belum diverifikasi.** App tidak boleh mengasumsikan susunan |
| Metode pemula | Tip → axial → 3 edge lapis bawah → 3 edge sisanya (putar searah, putar berlawanan, balik dua) | [Ruwix](https://ruwix.com/twisty-puzzles/pyraminx-triangle-rubiks-cube/). Notasinya beda, **setiap algoritma harus lolos test di model kita** |

## 3. Keputusan arsitektur

- **Modul terpisah, 3x3 tidak digeneralisasi.** `State` 54 karakter, `Face`, gerakan 90°, `validate`, `ORDER`, `Net`, `EditableNet`, dan `CubeView` semuanya khusus 3x3. Kode baru masuk `src/pyraminx/` (TS murni) dan `src/features/pyraminx/`. Yang dipakai ulang hanya yang memang umum: `assign` di `vision/color.ts`, `useCamera`, `Button`, motion logo.
- **Kunci localStorage tetap `rubik-live-guide`.** Data Pyraminx disimpan di field baru dengan pengecekan sendiri. Sesi 3x3 lama harus tetap bisa dilanjutkan.
- **Input manual dulu, kamera belakangan.** Scan 3x3 saja belum teruji dengan rubik fisik. Pyraminx bisa rilis tanpa kamera (setelah F3).
- **Warna tidak punya center tetap.** Kalibrasi 3x3 bergantung pada stiker center. Pyraminx tidak punya, jadi susunan warna ditentukan dari pilihan pengguna atau dari tip.
- Aturan lama tetap berlaku: flat, Figtree lokal, tanpa backend, solver di thread utama.

## 4. Milestone dan fase

`Fx` adalah milestone, `Fx.y` adalah fase. Satu fase selesai kalau kolom terakhirnya terpenuhi dan test 3x3 tetap lolos.

### F1. Fondasi (TS murni, tanpa UI)

| Fase | Isi | Selesai kalau |
|---|---|---|
| F1.0 | Model 36 stiker, gerakan, notasi, scramble | Tiap gerakan diulang 3x kembali ke awal, notasi cocok dengan WCA |
| F1.1 | Validasi dengan pesan bahasa Indonesia | Semua kondisi sah lolos, kondisi mustahil (jumlah warna, potongan ganda, edge terbalik, paritas) ditolak |
| F1.2 | Solver pemula per tahap dan deteksi tahap | Semua 933.120 kondisi selesai, tiap tahap mencapai targetnya |
| F1.3 | Solver terpendek (tabel BFS) | Semua kondisi selesai dalam ≤ 11 gerakan, tabel jadi dalam < 1 detik |

### F2. Input dan tampilan

| Fase | Isi | Selesai kalau |
|---|---|---|
| F2.0 | Pilihan puzzle (3x3 / Pyraminx), route, store | Ganti puzzle tidak merusak sesi yang lain, data tersimpan format lama tetap terbaca |
| F2.1 | Input manual: jaring-jaring segitiga, palet 4 warna | Semua 36 stiker bisa diisi dan divalidasi, nama warna ikut tampil |
| F2.2 | Tampilan 3D dengan animasi 120°, panah untuk reduced motion | Arah animasi sama dengan hasil model untuk 16 gerakan |

### F3. Panduan (**titik rilis pertama**)

| Fase | Isi | Selesai kalau |
|---|---|---|
| F3.0 | Guide satu gerakan setiap kali, kalimat, "Kenapa?", keyboard | Dari input manual bisa diikuti sampai selesai di UI |
| F3.1 | Checkpoint lewat input manual, "beda dengan layar", sesi tersimpan | Salah putar bisa dipulihkan, refresh tidak menghapus progres |
| F3.2 | Uji dengan Pyraminx asli dan deploy | Satu rubik fisik diselesaikan dari awal sampai akhir |

### F4. Scan kamera

| Fase | Isi | Selesai kalau |
|---|---|---|
| F4.0 | Pembacaan 4 warna dari 9 titik segitiga | Test klasifikasi lolos untuk tiap sisi dan orientasi |
| F4.1 | Overlay segitiga, urutan 4 sisi, instruksi pegang bergambar | Alur scan selesai dengan kamera simulasi |
| F4.2 | Uji dengan rubik fisik di beberapa pencahayaan | Minimal 33 dari 36 stiker benar tanpa koreksi |

### F5. Latihan dan glosarium

| Fase | Isi | Selesai kalau |
|---|---|---|
| F5.0 | Latihan per tahap, virtual dan rubik asli | Semua tahap bisa dilatih |
| F5.1 | Istilah, notasi, dan algoritma Pyraminx di glosarium | Tiap entri punya gambar, "Latih ini" memilih kasus yang benar |

### F6. Polish dan rilis

| Fase | Isi | Selesai kalau |
|---|---|---|
| F6.0 | Responsif, dua tema, aksesibilitas | 320, 375, 768, 1280, 1920 px tanpa overflow horizontal |
| F6.1 | README, PRD, HANDOVER, deploy | Situs live sama dengan `main` |

## 5. Perlu diputuskan sebelum mulai

1. **Metode yang ditampilkan.** Rencana ini memakai metode pemula sebagai utama dan solusi terpendek (F1.3) sebagai pilihan kedua, seperti LBL dan CFOP di 3x3. Kalau cukup metode pemula, F1.3 bisa dihapus.
2. **Pyraminx fisik.** F1.0 (cocokkan warna dan arah putar), F3.2, dan F4.2 butuh barangnya.
3. **Uji scan 3x3** sebaiknya dilakukan sebelum F4, karena masalah kamera yang sama akan muncul di Pyraminx.
