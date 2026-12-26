import { Sim } from '../src/sim/sim'
import { idx } from '../src/sim/map'
import type { Kind } from '../src/sim/data'
export const put = (s: Sim, k: Kind, x: number, y: number) => { const e = s.place(k, x, y); if (e) throw new Error(`${k} ${x},${y} ${e.k}`); return s.blds.get(s.occ[idx(x, y)]!)! }
export const road = (s: Sim, a: [number, number], b: [number, number]) => { const p = s.plan(idx(...a), idx(...b)); if (!p) throw new Error('no path'); s.addRoad(p) }
export const run = (s: Sim, sec: number) => { for (let i = 0; i < sec * 20; i++) s.step() }
/** 照委託順序，用一般玩家會用的蓋法完成整條腳踏車產線 */
export function chain(s: Sim, log: (m: string) => void = () => {}) {
  const until = (n: number, max = 900) => { let t = 0; while (s.order < n && t < max) { run(s, 1); t++ } log(`委託 ${n}：${t} 秒，總共 ${Math.round(s.tick / 20)} 秒，送貨員 ${s.carriers.length}`); return s.order >= n }
  put(s, 'mine', 4, 10); put(s, 'smelt', 7, 10); road(s, [8, 11], [9, 19]); if (!until(1)) return false
  put(s, 'gear', 10, 10); road(s, [10, 10], [9, 19]); if (!until(2)) return false
  put(s, 'tube', 10, 14); if (!until(3)) return false
  let w = 0; while (s.stock.ingot < 10 && w++ < 200) run(s, 1); put(s, 'house', 10, 17)
  put(s, 'rubber', 30, 8); put(s, 'tire', 28, 9); put(s, 'bike', 26, 13); road(s, [27, 14], [27, 19]); road(s, [28, 9], [27, 19]); if (!until(4)) return false
  const m = [...s.blds.values()]; w = 0; for (const k of ['mine', 'smelt', 'bike'] as const) { while (s.stock.tube < 6 && w++ < 300) run(s, 1); const e = s.addFloor(m.find((b) => b.kind === k)!.id, k); if (e) log(e.k) }
  return until(5, 1500)
}
/** 接著 chain：開通礦山、拉銅線、做車廂 */
export function mountain(s: Sim, log: (m: string) => void = () => {}) {
  const until = (n: number, max = 900) => { let t = 0; while (s.order < n && t < max) { run(s, 1); t++ } log(`委託 ${n}：${t} 秒，總共 ${Math.round(s.tick / 20)} 秒，送貨員 ${s.carriers.length}，車廂 ${s.lines.map((l) => l.cabs.length)}`); return s.order >= n }
  const wait = (it: 'ingot' | 'tube', n: number) => { let w = 0; while (s.stock[it] < n && w++ < 300) run(s, 1) }
  if (!until(6)) return false
  wait('tube', 10); put(s, 'station', 2, 20); road(s, [4, 21], [9, 19]); wait('tube', 10); put(s, 'station', -23, 12); put(s, 'copper', -26, 12); if (!until(7)) return false
  put(s, 'wire', -23, 10); put(s, 'copper', -26, 9); if (!until(8)) return false
  put(s, 'cabin', 8, 22); road(s, [8, 22], [9, 19]); return until(9, 1500)
}
