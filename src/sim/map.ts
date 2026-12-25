export const N = 40
export const idx = (x: number, y: number) => y * N + x
export const inside = (x: number, y: number) => x >= 0 && y >= 0 && x < N && y < N
/** 礦地與沃土中心、半徑（格）。和底圖 tools/art/town_ground.py 一致 */
export const ORE = [[6, 11, 4.3], [5, 30, 4.1]] as const
export const FER = [[32, 9, 4.6], [32, 30, 4.4]] as const
export const SOIL = new Uint8Array(N * N)
for (const [k, L] of [[1, ORE], [2, FER]] as const) for (const [cx, cy, r] of L) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (Math.hypot(x + 0.5 - cx, y + 0.5 - cy) < r + 0.1) SOIL[idx(x, y)] = k
export const HALL = { x: 18, y: 22 }
export const PLAZA = { x0: 15, y0: 16, x1: 24, y1: 21 }
export const FOUNT = { x: 19, y: 18 }
/** 0 一般、1 廣場（可走）、2 噴水池 */
export const FIX = new Uint8Array(N * N)
for (let y = PLAZA.y0; y <= PLAZA.y1; y++) for (let x = PLAZA.x0; x <= PLAZA.x1; x++) FIX[idx(x, y)] = 1
for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) FIX[idx(FOUNT.x + x, FOUNT.y + y)] = 2
let s = 9; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647
export interface Tree { x: number; y: number; k: 't' | 'o' | 'f'; v: number; dx: number; dy: number }
/** 地面上的樹、礦石與膠樹苗；蓋東西時自動清掉 */
export const TREES: Tree[] = []
for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = idx(x, y), q = rnd(), v = Math.floor(rnd() * 97), dx = rnd() * 0.5 - 0.25, dy = rnd() * 0.5 - 0.25; if (FIX[i] || (x >= 17 && x <= 22 && y >= 21 && y <= 26)) continue; const near = Math.max(Math.abs(x - 19.5), Math.abs(y - 19.5)); if (SOIL[i] === 1) { if (q < 0.42) TREES.push({ x, y, k: 'o', v, dx, dy }) } else if (SOIL[i] === 2) { if (q < 0.4) TREES.push({ x, y, k: 'f', v, dx, dy }) } else if (q < (near > 17 ? 0.2 : near > 12 ? 0.07 : 0.025)) TREES.push({ x, y, k: 't', v, dx, dy }) }
