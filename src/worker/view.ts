import { DX, DY, GAP, SPEED, U } from '../sim/data'
import type { Sim } from '../sim/sim'
import { N, Z } from '../sim/map'
/** 世界座標（格）→ 畫面座標：每格寬 64 */
export const HX = 32, HY = 16, HZ = 39.2
const CAP = 40000, B = N * 8, key = new Uint16Array(CAP), cnt = new Uint32Array(B + 1), tmp = new Float32Array(CAP * 5)
/** 收集畫面範圍內的物品，依遠近排好。回傳件數。 */
export function collect(s: Sim, r: [number, number, number, number], out: Float32Array): number {
  let n = 0; const [x0, y0, x1, y1] = r, HU = U / 2, Q = Math.PI / 2, dq = SPEED / U
  for (const l of s.lines) {
    if (!l.n) continue; const cap = l.type.length, L = l.tiles.length; let mv = l.n
    for (let k = l.cur; k < l.n; k++) if (l.gap[(l.head + k) % cap]! > (k ? GAP : 0)) { mv = k; break }
    let p = l.len
    for (let k = 0; k < l.n && n < CAP; k++) {
      const j = (l.head + k) % cap; p -= l.gap[j]!; const q = p + (l.half ? HU : 0); let t = Math.floor(q / U), f = q / U - t; if (t >= L) { t = L - 1; f = q / U - t }
      const i = l.tiles[t]!, tx = i % N, ty = (i / N) | 0, d = s.belt[i]!, e = l.ins[t]!; let wx: number, wy: number, vx: number, vy: number
      if (e === d || f > 1 || (t === 0 && l.half)) { wx = tx + 0.5 + DX[d]! * (f - 0.5); wy = ty + 0.5 + DY[d]! * (f - 0.5); vx = DX[d]! * dq; vy = DY[d]! * dq }
      else { const c = Math.cos(f * Q) / 2, g = Math.sin(f * Q) / 2; wx = tx + 0.5 - DX[e]! / 2 + DX[d]! / 2 - DX[d]! * c + DX[e]! * g; wy = ty + 0.5 - DY[e]! / 2 + DY[d]! / 2 - DY[d]! * c + DY[e]! * g; vx = (DX[d]! * g + DX[e]! * c) * Q * dq * 1; vy = (DY[d]! * g + DY[e]! * c) * Q * dq * 1 }
      const sx = (wx + wy) * HX, sy = (wx - wy) * HY - Z[i]! * HZ
      if (sx < x0 || sx > x1 || sy < y0 || sy > y1) continue
      const m = k >= mv ? 1 : 0, o = n * 5; tmp[o] = sx; tmp[o + 1] = sy; tmp[o + 2] = (vx + vy) * HX * m; tmp[o + 3] = (vx - vy) * HY * m; tmp[o + 4] = l.type[j]!
      key[n++] = Math.max(0, Math.min(B - 1, ((wx - wy + N) * 4) | 0))
    }
  }
  cnt.fill(0); for (let i = 0; i < n; i++) cnt[key[i]! + 1]!++; for (let i = 0; i < B; i++) cnt[i + 1]! += cnt[i]!
  for (let i = 0; i < n; i++) { const o = cnt[key[i]!]!++ * 5, a = i * 5; out[o] = tmp[a]!; out[o + 1] = tmp[a + 1]!; out[o + 2] = tmp[a + 2]!; out[o + 3] = tmp[a + 3]!; out[o + 4] = tmp[a + 4]! }
  return n
}
export const FRAME_FLOATS = CAP * 5
