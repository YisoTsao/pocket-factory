import { Sim } from './sim'
import { IT, U, GAP } from './data'
import { N } from './map'
/** 效能測試地圖：許多封閉的長方形輸送帶迴圈，放滿 count 件會移動的物品 */
export function benchSim(count = 20000): Sim {
  const s = new Sim(true); let left = count; const types = [IT.oreI, IT.oreC, IT.ingot, IT.cu, IT.plate, IT.gear, IT.chassis, IT.screw]
  const W = 40, H = 6; const items: number[] = []; let k = 0
  // 從地圖中央往外排
  const spots: [number, number][] = []; for (let y = 2; y + H < N; y += H + 1) for (let x = 2; x + W < N; x += W + 1) spots.push([x, y])
  spots.sort((a, b) => Math.hypot(a[0] + W / 2 - N / 2, a[1] + H / 2 - N / 2) - Math.hypot(b[0] + W / 2 - N / 2, b[1] + H / 2 - N / 2))
  for (const [x0, y0] of spots) {
    for (let q = 0; q < H / 2 && left > 0; q++) {
      const x1 = x0 + W - 1 - q, y1 = y0 + H - 1 - q, xa = x0 + q, ya = y0 + q; if (y1 <= ya) break
      const ring: [number, number, number][] = []; for (let x = xa; x < x1; x++) ring.push([x, ya, 0]); for (let y = ya; y < y1; y++) ring.push([x1, y, 1]); for (let x = x1; x > xa; x--) ring.push([x, y1, 2]); for (let y = y1; y > ya; y--) ring.push([xa, y, 3])
      for (const [x, y, d] of ring) { const i = y * N + x; s.belt[i] = d; for (let p = 0; p < U && left > 0; p += GAP) if (k++ % 5) { items.push(i, p, types[(q + ((x0 / W) | 0) + y0) % types.length]!); left-- } }
    }
  }
  s.rebuild(items); return s
}
