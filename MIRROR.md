# Parity: Mirror Cube (rencana)

Status: **baru rencana, belum ada kode.** Disusun 20 Desember 2026. Spesifikasi 3x3 ada di `PRD.md`, Pyraminx di `PYRAMINX.md`.

## 1. Kenapa mirror cube

Di riset Tokopedia (lihat `PYRAMINX.md` §1), mirror cube ada di urutan 6 dengan ± 2.300 terjual, setara 4x4. Produk teratas: MoYu Meilong Mirror, 1rb+, Rp65.000. Dibanding puzzle lain, mesinnya paling banyak sudah ada: isinya sama dengan 3x3.

## 2. Fakta

| Hal | Isi | Status |
|---|---|---|
| Asal | Dibuat Hidetoshi Takeji, 2006, awalnya bernama "Bump Cube" | [Wikipedia](https://en.wikipedia.org/wiki/Mirror_Blocks), dibaca lewat ringkasan pencarian |
| Mekanisme | 3x3 dengan satu warna. Potongan dibedakan lewat ukuran, bukan warna | [Wikipedia](https://en.wikipedia.org/wiki/Mirror_Blocks), [Ruwix](https://ruwix.com/twisty-puzzles/3x3x3-rubiks-cube-shape-mods-variations/mirror-blocks-cube/) |
| Cara selesai | Langkah dan algoritma sama dengan 3x3 | [GAN](https://www.gancube.com/pages/mirror-cube-tutorial) |
| Lapisan awal | Lapisan paling tipis berperan sebagai sisi putih, lawannya (paling tebal) sebagai kuning | Panduan pemula, lihat [Cubelelo](https://www.cubelelo.com/blogs/cubing/how-to-solve-mirror-cube). Ini kebiasaan, bukan aturan |
| Orientasi center | Center dianggap persegi, jadi putarannya tidak terlihat (sama seperti 3x3) | **Kesimpulan sendiri, belum diverifikasi.** Cek dengan barang fisik |
| Tebal lapisan | Enam lapisan luar punya tebal berbeda | **Belum diukur.** Kalau dua tebal sama atau nyaris sama, input dan kalimat panduan harus menyesuaikan |

## 3. Inti desain: tebal menggantikan warna

Di kubus yang sudah selesai, tiap stiker di sisi X menonjol setebal lapisan X. Saat diacak, stiker itu membawa tebalnya ke mana pun. Jadi "warna" sebuah stiker adalah **tebal asalnya**, ada enam, sama persis dengan enam huruf sisi di model 3x3.

Akibatnya:

- **Dipakai ulang tanpa diubah:** model 54 stiker, `validate`, solver LBL dan CFOP, scramble, latihan.
- **Tidak perlu modul solver baru.** Ini beda dengan Pyraminx.
- **Susunan antar merek boleh beda.** Huruf sisi ditentukan dari center di tangan pengguna, jadi app tidak perlu tahu tebal mana berlawanan dengan mana.
- **Yang harus baru:** cara input, tampilan 3D dengan potongan tidak sama besar, dan semua teks yang menyebut warna ("sisi putih", "edge putih-hijau") diganti sebutan tebal.

## 4. Masalah utama: input

Pengguna tidak bisa membaca tebal semudah membaca warna. Ini risiko terbesar fitur ini.

| Cara | Untung | Rugi |
|---|---|---|
| A. Jaring-jaring 3x3, palet 6 tingkat tebal (angka 1 sampai 6) | Komponen input 3x3 hampir langsung terpakai | Pengguna harus menilai tebal 54 stiker |
| B. Pilih potongan per posisi dari gambar bentuknya (8 sudut, 12 edge) | Mengenali bentuk lebih mudah daripada mengukur | Komponen baru, harus memilih arah putar tiap potongan |
| C. Scan kamera | Paling praktis kalau berhasil | Satu warna mengkilap dan bentuk tidak rata. Satu foto depan tidak memberi kedalaman. **Tidak dikerjakan** |

Usulan: buat A dulu sebagai purwarupa, uji dengan rubik asli (R1), baru putuskan apakah perlu B.

## 5. Milestone dan fase

Huruf `R` dipakai supaya tidak tertukar dengan `F` milik Pyraminx. Satu fase selesai kalau kolom terakhirnya terpenuhi dan test yang sudah ada tetap lolos.

### R1. Ukur dan uji ide input (butuh barang fisik)

| Fase | Isi | Selesai kalau |
|---|---|---|
| R1.0 | Ukur tebal enam lapisan, cek center, catat susunannya | Tabel ukuran masuk ke §2, klaim center terbukti atau dikoreksi |
| R1.1 | Purwarupa input cara A | Satu kubus acak terisi dan lolos `validate`. Catat waktu dan jumlah salah baca |

### R2. Tampilan

| Fase | Isi | Selesai kalau |
|---|---|---|
| R2.0 | Pilihan puzzle ketiga dan penyimpanan terpisah (`parity-mirror`) | Sesi 3x3 dan Pyraminx tidak berubah |
| R2.1 | 3D dengan potongan beda ukuran, satu warna perak | Kubus selesai berbentuk kubus, bentuk setelah diputar sesuai model untuk 18 gerakan |
| R2.2 | Jaring-jaring dengan angka tebal | Tiap tingkat tebal bisa dibedakan tanpa mengandalkan warna |

### R3. Panduan (**titik rilis**)

| Fase | Isi | Selesai kalau |
|---|---|---|
| R3.0 | Guide memakai solver 3x3, kalimat memakai tebal, instruksi pegang (paling tipis di bawah) | Bisa diikuti sampai selesai di UI, tidak ada teks yang menyebut warna |
| R3.1 | Checkpoint, ganti metode, sesi tersimpan | Salah putar bisa dipulihkan, muat ulang tidak menghapus progres |
| R3.2 | Uji dengan mirror cube asli dan deploy | Satu kubus diselesaikan dari awal sampai akhir |

### R4. Latihan dan glosarium

| Fase | Isi | Selesai kalau |
|---|---|---|
| R4.0 | Catatan di glosarium: cara mengenali potongan lewat bentuk | Ada gambar untuk sudut, edge, dan center |

Latihan tahap tidak dibuat ulang: algoritmanya sama dengan 3x3.

## 6. Perlu diputuskan

1. **Urutan kerja.** Pyraminx masih menunggu uji fisik (F3.2, F4.2) dan deploy. Saran: rilis dulu, baru mulai R1.
2. **Barang fisik.** R1 tidak bisa dikerjakan tanpa mirror cube. Tanpa ukuran asli, input hanya tebakan.
3. **Sebutan di UI.** Angka 1 sampai 6, atau kata ("paling tipis" sampai "paling tebal").
