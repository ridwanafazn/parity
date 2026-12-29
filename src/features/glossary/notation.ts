const each = (bases: string) => [...bases].flatMap((m) => [m, `${m}'`, `${m}2`])

export const NOTATION = [
  { group: 'Sisi', moves: each('URFDLB') },
  { group: 'Dua lapis atau wide move', moves: each('urfdlb') },
  { group: 'Lapis tengah atau slice', moves: each('MES') },
  { group: 'Putar seluruh rubik', moves: each('xyz') },
]
