import { DX, DY } from './data'
import { N, OK, idx, inside } from './map'
import { outPort, type Sim } from './sim'
export type Path = [number, number, number][]
/** 規劃輸送帶：從 a 到 b，盡量少轉彎，自動繞開障礙。a、b 可以是空地、輸送帶或建築。xFirst 決定 L 形先走哪一軸。 */
export function route(s: Sim, a: [number, number], b: [number, number], xFirst = true): { path: Path; err: string | null } {
  const ba = s.blds.get(s.occ[idx(...a)]!), bb = s.blds.get(s.occ[idx(...b)]!); let st: [number, number] = a, d0 = -1
  if (ba) { if (ba.kind === 'split') { d0 = Math.abs(b[0] - a[0]) >= Math.abs(b[1] - a[1]) ? (b[0] > a[0] ? 0 : 2) : b[1] > a[1] ? 1 : 3; st = [a[0] + DX[d0]!, a[1] + DY[d0]!] } else { const o = outPort(ba.kind, ba.x, ba.y, ba.r); if (!o) return { path: [], err: '這座建築沒有出料口' }; st = o; d0 = ba.r } }
  if (ba && bb && ba === bb) return { path: [], err: null }
  const okTile = (x: number, y: number) => inside(x, y) && (s.freeform || !!OK[idx(x, y)]) && !s.occ[idx(x, y)]
  if (!okTile(...st)) return { path: [], err: '起點被擋住' }
  const goal = (x: number, y: number) => (bb ? s.occ[idx(x, y)] === bb.id : x === b[0] && y === b[1])
  const free = (x: number, y: number) => okTile(x, y) && (s.belt[idx(x, y)]! < 0)
  if (st[0] === b[0] && st[1] === b[1]) return { path: [[...st, d0 >= 0 ? d0 : s.belt[idx(...st)]! >= 0 ? s.belt[idx(...st)]! : xFirst ? 0 : 1]], err: null }
  const m = 14, x0 = Math.max(0, Math.min(st[0], b[0]) - m), x1 = Math.min(N - 1, Math.max(st[0], b[0]) + m), y0 = Math.max(0, Math.min(st[1], b[1]) - m), y1 = Math.min(N - 1, Math.max(st[1], b[1]) + m), W = x1 - x0 + 1, H = y1 - y0 + 1
  if (W * H > 40000) return { path: [], err: '距離太遠，請分段蓋' }
  // Dijkstra：狀態＝格＋方向；步 10、轉彎 25。用分桶佇列，成本最大增量 35
  const dist = new Int32Array(W * H * 4).fill(1 << 30), prev = new Int32Array(W * H * 4).fill(-1), Q: number[][] = Array.from({ length: 64 }, () => []); let cur = 0, left = 0
  const add = (k: number, c: number, p: number) => { if (c < dist[k]!) { dist[k] = c; prev[k] = p; Q[c % 64]!.push(k); left++ } }
  const s0 = ((st[1] - y0) * W + st[0] - x0) * 4; for (let d = 0; d < 4; d++) if (d0 < 0 || d !== (d0 + 2) % 4) add(s0 + d, d0 >= 0 && d !== d0 ? 25 : d % 2 === (xFirst ? 0 : 1) ? 0 : 1, -1)
  let end = -1
  while (left > 0 && end < 0) {
    const q = Q[cur % 64]!; if (!q.length) { cur++; continue }
    const k = q.pop()!; left--; if (dist[k] !== cur) continue; const d = k & 3, c = k >> 2, x = (c % W) + x0 + DX[d]!, y = ((c / W) | 0) + y0 + DY[d]!
    if (x < x0 || x > x1 || y < y0 || y > y1) continue
    if (goal(x, y)) { if (!bb && !okTile(x, y)) continue; const t = s.belt[idx(x, y)]!; if (t === (d + 2) % 4) continue; end = k; if (!bb && t < 0) { const e = ((y - y0) * W + x - x0) * 4 + d; prev[e] = k; end = e } break }
    if (!free(x, y)) continue
    for (let e = 0; e < 4; e++) if (e !== (d + 2) % 4) add(((y - y0) * W + x - x0) * 4 + e, cur + 10 + (e === d ? 0 : 25), k)
  }
  if (end < 0) return { path: [], err: '找不到可以鋪過去的路' }
  const path: Path = []; for (let k = end; k >= 0; k = prev[k]!) path.push([((k >> 2) % W) + x0, (((k >> 2) / W) | 0) + y0, k & 3]); return { path: path.reverse(), err: null }
}
