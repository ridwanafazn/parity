# Parity: Mirror Cube (rencana)

Status: **R2 dan R3 sudah dibuat dan tayang, dengan ukuran dari internet. Belum ada uji dengan barang fisik, karena pemilik proyek tidak punya mirror cube.** Disusun 20 Desember 2026. Spesifikasi 3x3 ada di `PRD.md`, Pyraminx di `PYRAMINX.md`.

## 1. Kenapa mirror cube

Di riset Tokopedia (lihat `PYRAMINX.md` §1), mirror cube ada di urutan 6 dengan ± 2.300 terjual, setara 4x4. Produk teratas: MoYu Meilong Mirror, 1rb+, Rp65.000. Dibanding puzzle lain, mesinnya paling banyak sudah ada: isinya sama dengan 3x3.

## 2. Fakta

| Hal | Isi | Status |
|---|---|---|
| Asal | Dibuat Hidetoshi Takeji, 2006, awalnya bernama "Bump Cube" | [Wikipedia](https://en.wikipedia.org/wiki/Mirror_Blocks), dibaca lewat ringkasan pencarian |
| Mekanisme | 3x3 dengan satu warna. Potongan dibedakan lewat ukuran, bukan warna | [Wikipedia](https://en.wikipedia.org/wiki/Mirror_Blocks), [Ruwix](https://ruwix.com/twisty-puzzles/3x3x3-rubiks-cube-shape-mods-variations/mirror-blocks-cube/) |
| Cara selesai | Langkah dan algoritma sama dengan 3x3 | [GAN](https://www.gancube.com/pages/mirror-cube-tutorial) |
| Lapisan awal | Lapisan paling tipis berperan sebagai sisi putih, lawannya (paling tebal) sebagai kuning | Panduan pemula, lihat [Cubelelo](https://www.cubelelo.com/blogs/cubing/how-to-solve-mirror-cube). Ini kebiasaan, bukan aturan |
| Ukuran | Kubus 57 mm, lapisan tengah 19 mm, lapisan luar berpasangan 9/29, 13/25, 17/21 mm | [Funcubing](http://www.hjreggel.net/fun/fc_mods.html), dibaca. Satu sumber, merek lain bisa beda |
| Tingkat tebal | 9, 13, 17, 21, 25, 29 mm: naik rata 4 mm, sisi berseberangan berjumlah 7 | Turunan dari baris di atas |
| Orientasi center | Center berupa persegi 19 mm, jadi putarannya tidak terlihat dari bentuk. Sebagian merek punya stiker bertekstur yang memperlihatkannya | [Funcubing](http://www.hjreggel.net/fun/fc_mods.html). App mengabaikannya, seperti 3x3 |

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

R1 dilewati: tidak ada barang fisik. Ukuran diambil dari internet (§2), dan cara input A langsung dipakai. **Apakah orang bisa menilai tebal 54 stiker dengan benar tetap belum diketahui.** Itu risiko utama fitur ini.

### R2. Tampilan

| Fase | Isi | Selesai kalau |
|---|---|---|
| R2.0 ✅ | Pilihan puzzle ketiga dan penyimpanan terpisah (`parity-mirror`) | Sesi 3x3 dan Pyraminx tidak berubah |
| R2.1 ✅ | 3D dengan potongan beda ukuran, satu warna perak | Kubus selesai berbentuk kubus, bentuk setelah diputar sesuai model untuk 18 gerakan |
| R2.2 ✅ | Jaring-jaring dengan angka tebal | Tiap tingkat tebal bisa dibedakan tanpa mengandalkan warna |

### R3. Panduan (**titik rilis**)

| Fase | Isi | Selesai kalau |
|---|---|---|
| R3.0 ✅ | Guide memakai solver 3x3, kalimat memakai tebal, instruksi pegang (paling tipis di atas, lalu dibalik seperti 3x3) | Bisa diikuti sampai selesai di UI, tidak ada teks yang menyebut warna |
| R3.1 ✅ | Checkpoint, ganti metode, sesi tersimpan | Salah putar bisa dipulihkan, muat ulang tidak menghapus progres |
| R3.2 ⏳ | Uji dengan mirror cube asli dan deploy | Satu kubus diselesaikan dari awal sampai akhir |

Catatan R2 dan R3: panduan 3x3 (`GuidePage`) dipakai ulang dengan tampilan, jaring-jaring, dan teks sendiri. Teks solver yang menyebut warna diganti tebal (`retext`). Kode: `src/mirror/`, `src/features/mirror/`. Data tersimpan di `parity-mirror`. Checkpoint hanya lewat input manual.

### R4. Latihan dan glosarium

| Fase | Isi | Selesai kalau |
|---|---|---|
| R4.0 | Catatan di glosarium: cara mengenali potongan lewat bentuk | Ada gambar untuk sudut, edge, dan center |

Latihan tahap tidak dibuat ulang: algoritmanya sama dengan 3x3.

## 6. Sisa

1. **Uji dengan mirror cube asli** (R3.2): arah dan bentuk, waktu mengisi, jumlah salah baca. Butuh orang yang punya barangnya.
2. Kalau mengisi 54 tebal terbukti terlalu susah, pindah ke cara B (pilih potongan lewat bentuk).
3. R4: catatan glosarium.
