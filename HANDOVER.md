# Handover: Parity

Diperbarui 20 Desember 2026. Untuk siapa pun (atau sesi Claude berikutnya) yang melanjutkan proyek ini. Spesifikasi ada di `PRD.md`, cara pakai di `README.md`. File ini mencatat hal yang tidak terlihat dari kode.

## Status singkat

Semua milestone M1 sampai M6 selesai, sudah di-deploy, repo publik, dan sudah masuk portofolio. 572 test lolos. Pyraminx (input manual, scan kamera, panduan) sudah di-deploy 20 Desember 2026, tetapi **belum diuji dengan barang fisik**. Glosarium (notasi, istilah, gambar kasus, F2L) dan tawaran saat rubik sudah selesai dilengkapi 20 Desember 2026, sudah di-deploy.

Satu-satunya risiko besar yang tersisa: **scan webcam belum pernah diuji dengan rubik fisik**. Pengujian memakai kamera simulasi.

## Infrastruktur

| Hal | Detail |
|---|---|
| Live | https://parity.ridwanafazn.my.id |
| Repo | https://github.com/ridwanafazn/parity (publik, branch `main`) |
| Hosting | Cloudflare Workers dengan static assets, nama worker `parity`, custom domain di `wrangler.jsonc` |
| `workers_dev` / `preview_urls` | Sengaja `false`. Alamat `workers.dev` lama mengembalikan 404 |
| Deploy | `npm run deploy` (build lalu `npx wrangler deploy`). Butuh `wrangler login` |
| Portofolio | Entri "Parity" di https://ridwanafazn.my.id/projects/parity, dikelola lewat panel admin situs itu (database, bukan kode). Cover dan 8 gambar galeri diunggah di sana |

## Keputusan yang jangan dibatalkan tanpa alasan

- **Kunci localStorage tetap `rubik-live-guide`**, walau nama app sudah Parity. Mengganti nama kunci akan menghapus sesi tersimpan pengguna lama.
- **Subdomain akun `workers.dev` tidak boleh diganti.** Proyek lain milik pemilik (Aletheia) memuat alamat `aletheia-edge.ridwanafzn.workers.dev` secara hardcode. Karena itu Parity memakai custom domain.
- **Flat total:** tanpa gradient, glossy, glow. Warna cerah hanya untuk stiker rubik. UI netral.
- **Figtree di-host lokal** (`src/assets/fonts`), tanpa CDN.
- **Email penulis commit tampil di riwayat git publik.** Pemilik memutuskan membiarkannya. Jangan menulis ulang riwayat.
- Solver berjalan di thread utama, bukan Web Worker. Cukup cepat. Pindahkan hanya kalau ada bukti UI tersendat.

## Jebakan yang pernah kena

- `#/latihan` menerima `?m=lbl|cfop&t=<tahap>&case=<id>` dari glosarium ("Latih ini"). Metode dari store sempat terpakai satu render terlambat dan membuat halaman crash. Sekarang dijaga di `PracticePage` (cek `cases.some`, dan `stage` dibatasi `stagesFor(method).stages.length`). Pertahankan penjaga itu.
- Kubus 3D di panel sempit dulu terpotong. `FitToWidth` di `src/ui/CubeView.tsx` menyesuaikan fov menurut aspek kanvas. Jangan dihapus.
- `npm test` butuh sekitar 3 menit karena dua test solver menjalankan 10.000 scramble. Itu normal, bukan hang.
- Kamera butuh `localhost` atau HTTPS.

## Cara memeriksa cepat

```bash
npm test          # 579 test, sekitar 2 menit
npm run build     # type-check + build
```

Setelah mengubah UI, periksa tampilan di lebar 320, 375, 768, 1280, dan 1920 px, tema light dan dark. Terakhir dicek: tanpa overflow horizontal di 10 tampilan.

## Langkah lanjutan yang masuk akal

1. **Uji scan dengan rubik fisik dan webcam laptop** di beberapa pencahayaan (lampu hangat, siang, redup). Catat stiker yang salah baca, terutama merah vs oranye dan putih vs kuning. Kalibrasi ada di `src/vision/color.ts` (jarak di ruang Lab, bobot L 0,6). Targetnya PRD 5.1: minimal 50 dari 54 stiker benar tanpa koreksi.
2. Ukur ukuran keberhasilan PRD bagian 9 dengan satu atau dua pemula sungguhan (selesai tanpa tutorial lain, scan di bawah 90 detik).
3. Opsional: Featured atau urutan atas di portofolio lewat panel admin.
4. Pyraminx (v2): rencana milestone dan fase ada di `PYRAMINX.md`. F1 sampai F4 sudah dibuat (`src/pyraminx/`, `src/features/pyraminx/`, `src/vision/pyraminx-color.ts`). Sisa: uji fisik (F3.2, F4.2), lalu F5 dan F6. Data tersimpan di kunci `parity-pyraminx`; warna sisi dibaca dari potongan pusat.
5. Mirror cube: input manual, 3D, dan panduan sudah dibuat (`src/mirror/`, `src/features/mirror/`), belum diuji dengan barang fisik. Lihat `MIRROR.md`.

## Aset

- Banner: `docs/banner.png` (1600x900). Dibuat dari HTML sekali pakai di luar repo, bukan dari kode app. Kalau perlu diganti, buat ulang dengan Figtree, latar `#f1f1ed` dan `#171715`, logo di `public/icon.svg`.
- Ikon: `public/icon.svg`, `icon-192.png`, `icon-512.png`, `apple-touch-icon.png`. Latar `#171715`, tanda `#F7F7F3`.
