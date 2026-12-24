import raw from '../data/map.json'
export const N = raw.n
const bytes = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0))
const t = bytes(raw.tiles)
export const OK = new Uint8Array(N * N), ORE = new Uint8Array(N * N), WATER = new Uint8Array(N * N), Z = new Float32Array(N * N)
for (let i = 0; i < N * N; i++) { const b = t[i * 2]!; OK[i] = b & 1; ORE[i] = (b >> 1) & 7; WATER[i] = b >> 4; Z[i] = Math.max(0, t[i * 2 + 1]! / 25 - 2.5) }
export const BIOME = bytes(raw.biome)
export const TREE_KINDS = raw.kinds
/** 每棵樹四個數：x、y、種類、樣式 */
export const TREES = raw.trees
export const idx = (x: number, y: number) => y * N + x
export const inside = (x: number, y: number) => x >= 0 && y >= 0 && x < N && y < N
