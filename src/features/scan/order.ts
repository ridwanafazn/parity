import type { Face } from '../../cube/model'

// Urutan scan dan cara memegang rubik. Arah ini menentukan urutan stiker di model.
export const ORDER: { face: Face; top: Face; left: Face; right: Face; bottom: Face; how: string }[] = [
  { face: 'F', top: 'U', left: 'L', right: 'R', bottom: 'D', how: 'Hadapkan sisi hijau ke kamera, dengan sisi putih di atas.' },
  { face: 'R', top: 'U', left: 'F', right: 'B', bottom: 'D', how: 'Putih tetap di atas. Putar rubik sampai sisi merah menghadap kamera.' },
  { face: 'B', top: 'U', left: 'R', right: 'L', bottom: 'D', how: 'Putih tetap di atas. Putar lagi sampai sisi biru menghadap kamera.' },
  { face: 'L', top: 'U', left: 'B', right: 'F', bottom: 'D', how: 'Putih tetap di atas. Putar lagi sampai sisi oranye menghadap kamera.' },
  { face: 'U', top: 'B', left: 'L', right: 'R', bottom: 'F', how: 'Hadapkan sisi putih ke kamera, dengan sisi biru di atas.' },
  { face: 'D', top: 'F', left: 'L', right: 'R', bottom: 'B', how: 'Hadapkan sisi kuning ke kamera, dengan sisi hijau di atas.' },
]

