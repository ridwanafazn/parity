# PRD: Parity

Status: v1.0 diimplementasikan dan live di https://parity.ridwanafazn.my.id. Penyimpangan dari rencana awal dan batasan yang diketahui ada di bagian 11.
Tanggal: 17 Desember 2026 (diperbarui 20 Desember 2026)

## 1. Ringkasan

Web app yang memandu orang menyelesaikan rubik 3x3 **miliknya sendiri**. Pengguna scan 6 sisi rubik lewat webcam, app menyusun kondisinya, mendeteksi sudah sampai tahap mana, lalu memberi gerakan berikutnya satu per satu dengan kubus 3D beranimasi.

### Masalah

Tutorial rubik (video, artikel) mengasumsikan rubik kita sama dengan rubik di layar. Pemula macet di tiga titik:

1. Tidak tahu rubiknya sekarang ada di tahap mana.
2. Tidak paham notasi (`R`, `U'`, `F2`) dan istilah (edge, algoritma, F2L).
3. Salah satu putaran, lalu tidak tahu cara kembali.

### Jawaban produk

| Masalah | Fitur |
|---|---|
| Tidak tahu tahapnya | Scan 6 sisi + deteksi tahap otomatis |
| Tidak paham notasi dan istilah | Animasi 3D, kalimat biasa, glosarium |
| Salah putar | Scan ulang, app menghitung ulang dari kondisi terbaru |

## 2. Pengguna dan platform

- **Pengguna:** pemula total. Belum hafal notasi. Memegang rubik dengan dua tangan sambil melihat layar.
- **Device utama:** laptop dengan webcam, Chrome atau Edge terbaru, lebar layar 1280px ke atas. Pada implementasi, layar 320 sampai 1920px juga dicek dan tidak overflow (lihat bagian 11).
- **Bahasa:** Indonesia. Istilah rubik tetap istilah aslinya, dijelaskan di glosarium.
- **Tema:** light dan dark.

## 3. Ruang lingkup v1

**Masuk**

1. Scan rubik 6 sisi lewat webcam, dengan koreksi manual
2. Input manual (kalau tidak ada kamera atau kamera ditolak)
3. Validasi kondisi rubik
4. Deteksi tahap
5. Guide metode Layer by Layer (8 tahap)
6. Guide metode CFOP (4 tahap)
7. Latihan per tahap, untuk LBL dan CFOP
8. Glosarium
9. Light dan dark mode

**Tidak masuk**

- Tracking gerakan otomatis lewat kamera
- Rubik selain 3x3 (Pyraminx untuk v2, lihat `PYRAMINX.md`; mirror cube lihat `MIRROR.md`)
- Akun, backend, leaderboard, multiplayer
- Timer speedcubing
- Metode Roux, ZZ

## 4. Struktur aplikasi

| Halaman | Isi |
|---|---|
| **Selesaikan** (default) | Pilih metode, scan, guide sampai selesai |
| **Latihan** | Pilih metode dan satu tahap, latihan tahap itu saja |
| **Glosarium** | Istilah, notasi, daftar algoritma |

Navigasi tiga item. Toggle tema di ujung kanan.

## 5. Kebutuhan fungsional

### 5.1 Scan kamera

- Live preview di panel kanan dengan bingkai grid 3x3. Preview di-mirror, pembacaan warna memakai frame asli.
- Urutan sisi ditentukan app, dan setiap sisi disertai instruksi orientasi bergambar ("Hijau menghadap kamera, putih di atas"). Orientasi yang salah membuat kondisi rubik salah walaupun warnanya benar.
- Warna terdeteksi tampil langsung di atas grid sebelum di-capture.
- Capture dengan tombol atau `Spasi`.
- Klasifikasi warna memakai 6 stiker center sebagai referensi di ruang warna Lab, dan dihitung ulang setelah keenam sisi masuk.
- Stiker yang keyakinannya rendah ditandai. Semua stiker bisa diklik untuk diganti warnanya.
- Sisi mana pun bisa di-scan ulang tanpa mengulang dari awal.
- Pemilih kamera tampil kalau ada lebih dari satu device.

**Kriteria terima:** di ruangan dengan lampu normal, minimal 50 dari 54 stiker terbaca benar tanpa koreksi.

### 5.2 Validasi

Guide tidak boleh mulai sebelum semua cek lolos:

| Cek | Pesan kalau gagal |
|---|---|
| Tiap warna tepat 9 | "Merah ada 10, oranye ada 8. Cek stiker yang ditandai." |
| Semua edge dan sudut ada dan unik | "Potongan merah-hijau muncul dua kali." + sorot lokasinya |
| Orientasi sudut valid | App memilihkan satu sudut (sudut mana pun bisa), menyorotnya, dan menunjukkan arah putarnya. Tombol "Sudah kuputar" melanjutkan tanpa scan ulang. |
| Orientasi edge valid | "Sepertinya satu edge terbalik." |
| Paritas permutasi valid | "Sepertinya dua potongan tertukar, mungkin rubik pernah dibongkar." |

### 5.3 Deteksi tahap

- Setelah validasi, app menentukan tahap pertama yang belum selesai untuk metode terpilih dan menampilkannya: "Layer 1 kamu sudah selesai. Kita mulai dari tahap 4."
- Tahap dikenali terlepas dari putaran seluruh rubik. App memberi instruksi cara memegang rubik sebelum gerakan pertama.
- Ganti metode di tengah jalan diperbolehkan, tahap dihitung ulang dari kondisi saat ini.

### 5.4 Guide

Satu layar berisi:

- Nama tahap, posisi ("4 dari 8"), target tahap dalam gambar
- Kubus 3D yang mencerminkan kondisi rubik pengguna, bisa di-drag untuk melihat sisi lain
- Jaring-jaring 2D kecil untuk melihat keenam sisi sekaligus
- Gerakan sekarang: notasi besar + kalimat ("Putar sisi kanan ke atas, menjauh dari kamu") + animasi
- Deretan gerakan algoritma, dengan posisi sekarang ditandai
- "Kenapa?": satu atau dua kalimat alasan algoritma ini dipakai
- Kontrol: mundur, putar ulang animasi, maju, kecepatan animasi

Keyboard: `Spasi` / `→` maju, `←` mundur, `R` ulang animasi.

### 5.5 Checkpoint dan pemulihan

- Di akhir tiap tahap, app meminta scan ulang untuk memastikan hasilnya. Boleh dilewati.
- Kalau hasil scan cocok: lanjut ke tahap berikutnya.
- Kalau tidak cocok: tampilkan bedanya, hitung ulang guide dari kondisi terbaru. Tidak ada keadaan "gagal, ulang dari awal".
- Tombol "Rubikku beda dengan di layar" selalu tersedia dan membuka scan ulang.
- Progres tersimpan di browser. Refresh tidak menghapus sesi.

### 5.6 Metode Layer by Layer

| # | Tahap | Selesai kalau | Cara solver |
|---|---|---|---|
| 1 | Daisy | 4 edge putih mengelilingi center kuning | Pencarian pendek per edge |
| 2 | Cross putih | 4 edge putih di layer putih, warna samping cocok dengan center | Cocokkan lalu `F2` |
| 3 | Sudut putih | Layer 1 utuh | Deteksi kasus + `R U R' U'` |
| 4 | Edge tengah | Layer 2 utuh | Insert kiri / kanan |
| 5 | Cross kuning | 4 edge kuning menghadap atas | `F R U R' U' F'` |
| 6 | Muka kuning | Semua stiker atas kuning | Sune: `R U R' U R U2 R'` |
| 7 | Posisi sudut kuning | 4 sudut di posisi benar | Algoritma siklus sudut |
| 8 | Posisi edge kuning | Rubik selesai | Algoritma siklus edge |

### 5.7 Metode CFOP

| # | Tahap | Selesai kalau | Cara solver |
|---|---|---|---|
| 1 | Cross | Cross putih selesai langsung, tanpa daisy | Pencarian optimal (maksimal 8 gerakan) |
| 2 | F2L | 4 pasangan sudut + edge masuk, dua layer utuh | Tabel 41 kasus, dipandu per pasangan |
| 3 | OLL | Semua stiker atas kuning | 2-look (10 kasus) atau full (57 kasus) |
| 4 | PLL | Rubik selesai | 2-look (6 kasus) atau full (21 kasus) |

- Default OLL dan PLL adalah 2-look. Full diaktifkan lewat toggle di tahapnya.
- Setiap kasus yang terdeteksi menampilkan nama kasus, gambar polanya, dan algoritmanya.

### 5.8 Latihan per tahap

Pengguna memilih metode dan tahap, lalu salah satu cara berlatih:

- **Virtual:** app membuat kondisi acak di mana semua tahap sebelumnya sudah selesai. Pengguna memutar kubus 3D dengan tombol atau keyboard. Tidak butuh kamera.
- **Rubik asli:** mulai dari rubik yang sudah selesai, app memberi urutan acak yang membawa rubik ke awal tahap itu. Pengguna bisa scan untuk memastikan posisinya.

Di kedua cara:

- Tiga tingkat bantuan: **Petunjuk** (potongan mana yang dikerjakan), **Algoritma** (deretan gerakan), **Tunjukkan** (animasi penuh).
- Tombol "Kasus baru" dan "Ulangi kasus ini".
- Untuk F2L, OLL, PLL: bisa memilih kasus tertentu untuk dilatih.
- Jumlah latihan selesai per tahap tersimpan di browser.

### 5.9 Glosarium

Tiga bagian dalam satu halaman, dengan pencarian:

1. **Notasi:** `U D L R F B`, prime `'`, double `2`, rotasi `x y z`, slice `M E S`, wide move. Tiap entri punya kubus kecil yang memutar gerakan itu.
2. **Istilah:** sticker, center, edge, corner, layer, face, scramble, algoritma, daisy, cross, F2L, OLL, PLL, 2-look, trigger, Sune, parity, setup move. Tiap entri: arti satu kalimat, gambar, tahap tempat istilah itu muncul.
3. **Algoritma:** semua algoritma LBL dan CFOP, dikelompokkan per tahap, dengan gambar kasus dan tombol "Latih ini".

Di halaman Selesaikan dan Latihan, istilah yang ada di glosarium diberi garis bawah titik-titik. Klik membuka definisinya di popover, tanpa meninggalkan guide.

## 6. Desain UI/UX

### 6.1 Prinsip

Ini alat yang dipakai sambil tangan sibuk memegang rubik. Urutan prioritasnya:

1. **Gerakan berikutnya terbaca dalam satu lirikan**, dari jarak sekitar 70 cm.
2. **Bisa dipakai tanpa mouse.** Semua aksi di alur guide punya tombol keyboard.
3. **Warna milik rubik.** UI netral. Merah, oranye, kuning, hijau, biru, putih hanya untuk stiker, supaya tidak pernah tertukar dengan warna tombol atau status.
4. **Satu aksi utama per layar.**

### 6.2 Layout

```
┌────────────────────────────────────────────────────────────┐
│ Parity     Selesaikan  Latihan  Glosarium    ◐   │
├─────────────────────────────────────┬──────────────────────┤
│ 1  2  3  [4 Edge tengah]  5 6 7 8   │ Kamera               │
│                                     │ ┌──────────────────┐ │
│                                     │ │                  │ │
│            kubus 3D                 │ │     grid 3x3     │ │
│                                     │ │                  │ │
│                                     │ └──────────────────┘ │
│  U'   Putar sisi atas ke kanan      │ Status / instruksi   │
│  U' [L'] U L U F U' F'              │ [ Scan ulang ]       │
│  Kenapa?                            │                      │
│                                     │ Jaring-jaring 2D     │
│  [←]   [↻]   [ Lanjut  Spasi ]      │                      │
└─────────────────────────────────────┴──────────────────────┘
                 ~65%                          ~35%
```

- Saat scan, kamera adalah fokus. Saat guide berjalan, kamera mengecil jadi status dan kubus 3D jadi fokus.
- Guide muat dalam satu viewport 1280x720 tanpa scroll.

### 6.3 Visual

- Flat. **Tanpa gradient, tanpa glossy, tanpa glassmorphism, tanpa glow.**
- Pemisahan area memakai garis 1px dan beda warna permukaan. Bayangan hanya untuk popover.
- Kubus 3D memakai material matte tanpa specular atau refleksi.
- Radius kecil dan konsisten (6 sampai 8px).

### 6.4 Warna

| Token | Light | Dark |
|---|---|---|
| Background | `#F4F4F2` | `#121211` |
| Surface | `#FFFFFF` | `#1C1C1A` |
| Border | `#E0E0DC` | `#30302D` |
| Teks utama | `#171715` | `#F0F0EC` |
| Teks sekunder | `#5E5E58` | `#A3A39C` |
| Aksi utama | `#171715` | `#F0F0EC` |

Stiker (sama di kedua tema): putih `#F5F5F0`, kuning `#F5C800`, merah `#C8102E`, oranye `#FF6A13`, hijau `#009A44`, biru `#0046AD`. Badan kubus `#1A1A1A`.

Informasi warna tidak boleh hanya disampaikan lewat warna: saat koreksi stiker, nama warnanya ikut tampil (bantuan untuk buta warna).

### 6.5 Tipografi

- **Figtree** (variable), diunduh dari [github.com/erikdkennedy/figtree](https://github.com/erikdkennedy/figtree), lisensi SIL OFL, di-host lokal lewat `@font-face`. Tanpa CDN.
- Skala: gerakan sekarang 72px/600, judul tahap 28px/600, instruksi 20px/500, body 16px/400, label 13px/500.
- Notasi memakai Figtree dengan `tabular-nums` dan lebar sel tetap, supaya deretan algoritma tidak bergeser saat posisi berubah.

### 6.6 Motion

- Putaran layer 400ms default, bisa diatur 0.5x sampai 2x.
- Transisi UI 150 sampai 200ms. Tidak ada animasi dekoratif.
- `prefers-reduced-motion`: transisi UI dimatikan, putaran kubus diganti panah arah + kondisi akhir.

### 6.7 State yang wajib didesain

| State | Perilaku |
|---|---|
| Pertama kali buka | Penjelasan 3 langkah + tombol "Mulai scan" |
| Izin kamera ditolak | Cara mengaktifkan kembali + tombol input manual |
| Kamera dipakai app lain | Pesan spesifik + coba lagi + input manual |
| Terlalu gelap | Peringatan di atas preview sebelum capture |
| Kondisi tidak valid | Pesan dari 5.2 + sorot stiker bermasalah |
| Rubik sudah selesai saat scan | Tawarkan acak atau ke Latihan |
| Tahap selesai | Konfirmasi singkat + tawaran checkpoint |
| Ada sesi tersimpan | "Lanjutkan dari tahap 4?" atau mulai baru |

## 7. Arsitektur teknis

| Bagian | Pilihan |
|---|---|
| Framework | React + TypeScript + Vite |
| Styling | Tailwind CSS v4, token di atas sebagai CSS variables |
| 3D | three.js lewat react-three-fiber |
| State | Zustand + persist ke localStorage |
| Kamera | `getUserMedia` + canvas (butuh localhost atau HTTPS) |
| Solver | Buatan sendiri, berjalan di thread utama (lihat bagian 11) |
| Test | Vitest |

Semua berjalan di browser. Tidak ada backend, gambar kamera tidak pernah keluar dari device.

```
src/
  cube/       model kubus, gerakan, notasi, validasi        (TS murni)
  solver/     lbl/, cfop/, deteksi tahap                    (TS murni)
  vision/     klasifikasi warna dari sampel kamera
  practice/   pembuat kasus acak untuk latihan
  features/   input/, scan/, guide/, practice/, glossary/
  ui/         kubus 3D, jaring-jaring, logo, transisi, store
```

Teks tahap ada di `features/guide/content.ts`, glosarium di `features/glossary/terms.ts`, dan tabel algoritma CFOP di `solver/cfop-algs.ts`.

`cube/` dan `solver/` tidak bergantung pada React, supaya bisa diuji terpisah.

## 8. Urutan pengerjaan

Semuanya v1. Urutan disusun supaya tiap milestone bisa dicoba.

| Milestone | Isi | Selesai kalau |
|---|---|---|
| M1 | Model kubus, kubus 3D, input manual, tema, font | Bisa isi kondisi rubik dan melihatnya di 3D |
| M2 | Solver LBL + guide | 10.000 scramble acak selesai 100% di test, dan bisa diikuti di UI |
| M3 | Scan kamera + validasi + checkpoint | Rubik asli bisa diselesaikan dari scan sampai selesai |
| M4 | Solver CFOP + guide | 10.000 scramble acak selesai 100%, semua kasus OLL dan PLL teruji |
| M5 | Latihan per tahap | Semua tahap LBL dan CFOP bisa dilatih, virtual dan rubik asli |
| M6 | Glosarium + polish | Semua istilah terhubung, audit aksesibilitas dan dua tema lolos |

## 9. Ukuran keberhasilan

- Pemula yang belum pernah menyelesaikan rubik bisa sampai selesai dengan app ini tanpa membuka tutorial lain.
- Scan 6 sisi termasuk koreksi selesai di bawah 90 detik.
- Solver menghasilkan guide dalam waktu kurang dari 1 detik.
- Tidak ada kondisi rubik valid yang membuat solver macet.

## 10. Risiko

| Risiko | Mitigasi |
|---|---|
| Merah dan oranye tertukar, atau putih dan kuning di lampu hangat | Kalibrasi dari center, constraint 9 stiker per warna, koreksi klik |
| Pengguna salah orientasi saat scan | Instruksi bergambar per sisi + validasi potongan |
| Solver per tahap punya kasus tepi yang tidak tertangani | Test scramble massal sebagai syarat lolos M2 dan M4 |
| CFOP terlalu berat untuk pemula | LBL jadi default, CFOP default ke 2-look |
| Warna stiker rubik tidak standar | v1 mengasumsikan skema standar (putih lawan kuning, merah lawan oranye, hijau lawan biru), dinyatakan di layar scan |

## 11. Status implementasi

Diperbarui 20 Desember 2026. Semua milestone M1 sampai M6 selesai dan sudah di-deploy.

**Hasil terukur**

- 579 test otomatis lolos (13 file).
- Solver LBL dan CFOP masing-masing lolos 10.000 scramble acak, tiap tahap mencapai targetnya.
- Responsif: sapuan 10 tampilan di 7 lebar (320 sampai 1920px) tanpa overflow horizontal, termasuk scanner di 320 dan 375px.
- Live di Cloudflare Workers (static assets) dengan custom domain `parity.ridwanafazn.my.id`.

**Berbeda dari rencana**

| Rencana | Kenyataan |
|---|---|
| Nama kerja "Rubik Live Guide" | Diganti menjadi **Parity**, dengan logo, ikon, splash, dan motion logo saat pindah halaman besar |
| Solver di Web Worker | Berjalan di thread utama. Cukup cepat, jadi worker belum dibutuhkan |
| Folder `content/` | Konten ada di `features/guide/content.ts`, `features/glossary/terms.ts`, dan `solver/cfop-algs.ts` |
| Layar di bawah 1280px bukan target | Dipakai juga dan dicek dari 320px |
| Kunci localStorage mengikuti nama baru | Tetap `rubik-live-guide` supaya sesi tersimpan pengguna lama tidak hilang |

**Belum terbukti**

- Kriteria terima 5.1 (minimal 50 dari 54 stiker benar di ruangan normal) **belum diuji dengan rubik fisik dan webcam sungguhan**. Pengujian memakai kamera simulasi. Ini risiko terbesar yang tersisa. Koreksi manual dan input manual selalu tersedia sebagai jalan keluar.
- Ukuran keberhasilan "scan di bawah 90 detik" dan "pemula selesai tanpa tutorial lain" belum diukur dengan pengguna nyata.

**Operasional**

- Repo publik: https://github.com/ridwanafazn/parity
- Deploy: `npm run deploy`.
- Email penulis commit tampil di riwayat git publik. Dibiarkan atas keputusan pemilik.
