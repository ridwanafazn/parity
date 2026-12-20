# Product

Nama produk: **Parity**. Live di https://parity.ridwanafazn.my.id, kode di https://github.com/ridwanafazn/parity.

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

React + TypeScript + Vite, Tailwind CSS v4, react-three-fiber, Zustand, Vitest. Tanpa backend. Disetujui lewat PRD.md.

## Users

Pemula total yang ingin menyelesaikan rubik 3x3 miliknya sendiri, di laptop dengan webcam, sambil memegang rubik dengan dua tangan.

## Product Purpose

Membaca kondisi rubik pengguna, mendeteksi tahapnya, dan memandu gerakan berikutnya sampai selesai (Layer by Layer atau CFOP). Sukses: pemula bisa menyelesaikan rubik tanpa membuka tutorial lain.

## Positioning

Panduan berangkat dari kondisi rubik pengguna sendiri, bukan rubik contoh.

## Operating Context

Layar dilihat dari jarak sekitar 70 cm, tangan sibuk. Alur guide harus bisa dipakai dengan keyboard. Gambar kamera tidak keluar dari device.

## Capabilities and Constraints

Spesifikasi lengkap, urutan milestone, dan status implementasi ada di PRD.md. Batasan terbesar: scan dengan rubik fisik belum pernah diuji. Bahasa UI: Indonesia; istilah rubik tetap istilah aslinya. Light dan dark mode.

## Brand Commitments

Font Figtree di-host lokal. Flat: tanpa gradient, tanpa glossy. Warna cerah hanya untuk stiker rubik; UI netral. Token di PRD.md bagian 6.

## Product Principles

- Gerakan berikutnya terbaca dalam satu lirikan.
- Bisa dipakai tanpa mouse.
- Warna milik rubik.
- Satu aksi utama per layar.

## Accessibility & Inclusion

Informasi warna tidak boleh hanya disampaikan lewat warna (nama warna ikut tampil). Hormati `prefers-reduced-motion`.
