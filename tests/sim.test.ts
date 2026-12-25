import { describe, expect, it } from 'vitest'
import { ITEMS, type Kind } from '../src/sim/data'
import { AREA, idx, inside, N, xOf, yOf } from '../src/sim/map'
import { Sim, type Save } from '../src/sim/sim'
import { chain, mountain, put, road, run } from './helpers'

const sane = (s: Sim) => { for (const b of s.blds.values()) for (const i of ITEMS) { expect(b.inv[i]).toBeGreaterThanOrEqual(0); expect(b.res[i]).toBeGreaterThanOrEqual(0); expect(b.inc[i]).toBeGreaterThanOrEqual(0); expect(b.res[i]).toBe(s.carriers.filter((c) => c.src === b.id && c.item === i && (c.st === 'src' || c.st === 'load')).reduce((a, c) => a + c.t0n, 0)); expect(b.inc[i]).toBe(s.carriers.filter((c) => c.dst === b.id && c.item === i && c.st !== 'idle' && c.st !== 'home').reduce((a, c) => a + c.t0n, 0)) } for (const b of s.blds.values()) if (b.door) expect(s.carriers.find((c) => c.id === b.door)?.st).toMatch(/load/) }

describe('小鎮模擬', () => {
  it('照委託玩可以從鐵礦做到腳踏車節', () => { const s = Sim.fresh(); expect(chain(s, console.log)).toBe(true); expect(s.carriers.every((c) => c.bike)).toBe(true); expect(s.riders).toBeGreaterThan(20); sane(s) })
  it('接著開通礦山，纜車把銅送下山，做滿車廂', () => {
    const s = Sim.fresh(); expect(chain(s)).toBe(true); expect(s.place('copper', -26, 12)).toMatch(/先修好/); expect(mountain(s, console.log)).toBe(true); expect(s.lines[0]!.cabs.length).toBe(10); expect(s.power).toBeGreaterThan(1); sane(s)
    const o = s.save(), q = Sim.load(JSON.parse(JSON.stringify(o)) as Save), tot = (v: Save) => ITEMS.map((i) => v.blds.reduce((a, b) => a + b.inv[i] + (b.up?.[i] ?? 0), 0)); expect(q.lines.length).toBe(1); expect(tot(q.save())).toEqual(tot(o)); const w = q.made.wire; run(q, 200); expect(q.made.wire).toBeGreaterThan(w); expect(q.lines[0]!.cabs.length).toBe(10); sane(q)
  }, 20000)
  it('沒有纜車就運不過河；蓋好兩座站才通車', () => {
    const s = Sim.fresh(); s.order = 6; s.stock.tube = 99; put(s, 'copper', -26, 12); put(s, 'station', -23, 12); run(s, 60); expect(s.stock.copper + s.got).toBe(0); expect(s.lines.length).toBe(0); put(s, 'station', 12, 14); road(s, [13, 15], [16, 18]); expect(s.lines.length).toBe(1); run(s, 90); expect(s.got).toBeGreaterThan(4); sane(s)
    expect(s.plan(idx(-15, 20), idx(5, 20))).toBe(null); expect(s.place('house', -7, 20)).toMatch(/河谷/)
  })
  it('山上缺的料會從小鎮往上送', () => {
    const s = Sim.fresh(); s.order = 6; s.stock.tube = 99; put(s, 'mine', 4, 10); put(s, 'smelt', 7, 10); put(s, 'station', 10, 10); put(s, 'station', -23, 12); const g = put(s, 'gear', -23, 10); run(s, 150); expect(g.work[0]!.st === 0 || g.inv.gear > 0).toBe(true); expect(s.made.gear).toBeGreaterThan(3); sane(s)
  })
  it('第一版的舊存檔能接著玩', () => {
    const s = Sim.fresh(); chain(s); const o = s.save(), old = { ...o, ver: 1, cabins: undefined, lines: undefined, road: o.road.map((i) => yOf(i) * 40 + xOf(i)), blds: o.blds.map(({ up: _u, ...b }) => { const inv = { ...b.inv } as Record<string, number>; delete inv.copper; delete inv.wire; delete inv.cabin; return { ...b, inv } }) } as unknown as Save
    const q = Sim.load(JSON.parse(JSON.stringify(old)) as Save); expect(q.save().road).toEqual(o.road); expect(q.order).toBe(5); expect(mountain(q)).toBe(true); sane(q)
  }, 20000)
  it('緊貼的上下游不用送貨員就能交貨', () => { const s = Sim.fresh(); put(s, 'mine', 4, 10); const b = put(s, 'smelt', 7, 10); run(s, 30); expect(b.inv.ingot).toBeGreaterThan(5); expect(s.carriers.every((c) => c.st === 'idle')).toBe(true) })
  it('沒接街道也沒緊貼就送不出去', () => { const s = Sim.fresh(); put(s, 'mine', 4, 10); const b = put(s, 'smelt', 9, 10); run(s, 60); expect(b.inv.ore).toBe(0); expect(s.made.ingot).toBe(0) })
  it('加一層產量變兩倍，同一棟樓上下層互相供貨', () => {
    const s = Sim.fresh(); s.stock.tube = 99; const m = put(s, 'mine', 4, 10), f = put(s, 'smelt', 7, 10); s.addFloor(m.id, 'mine'); s.addFloor(f.id, 'gear'); run(s, 90); expect(s.made.ore).toBeGreaterThan(40); expect(s.made.gear).toBeGreaterThan(8); expect(s.addFloor(f.id, 'gear')).toBe(null); expect(s.addFloor(f.id, 'gear')).toMatch(/最高/); expect(s.addFloor(m.id, 'gear')).toMatch(/放不下/)
  })
  it('騎車比走路快', () => { const t = (bike: boolean) => { const s = Sim.fresh(); for (const c of s.carriers) c.bike = bike; put(s, 'mine', 4, 10); put(s, 'smelt', 7, 10); road(s, [8, 11], [9, 19]); for (let k = 1; ; k++) { run(s, 1); if (s.order) return k } }; expect(t(true)).toBeLessThan(t(false)) })
  it('存檔讀回後內容一致，路上的貨不會不見', () => {
    const s = Sim.fresh(); put(s, 'mine', 4, 10); put(s, 'smelt', 7, 10); road(s, [8, 11], [9, 19]); run(s, 40); const tot = (o: Save) => o.blds.reduce((a, b) => a + b.inv.ingot, 0) + o.got; const o = s.save(), q = Sim.load(JSON.parse(JSON.stringify(o)) as Save); expect(q.save().blds).toEqual(o.blds); expect(tot(q.save())).toBe(tot(o)); expect(s.carriers.some((c) => c.n > 0)).toBe(true); expect(q.carriers.length).toBe(s.carriers.length); run(q, 200); expect(q.order).toBe(1); sane(q)
  })
  it('復原可以還原建造、拆除、街道與樓層', () => { const s = Sim.fresh(); const key = () => JSON.stringify([s.save().road, s.save().blds.map((b) => [b.kind, b.x, b.y, b.floors]).sort(), s.stock, s.carriers.length]), L = [key()]; put(s, 'mine', 4, 10); L.push(key()); road(s, [5, 11], [9, 19]); L.push(key()); put(s, 'house', 10, 17); L.push(key()); s.addFloor(s.occ[idx(5, 11)]!, 'mine'); L.push(key()); s.delRoad([idx(9, 19)]); L.push(key()); s.remove(s.occ[idx(5, 11)]!); for (const k of L.reverse()) { expect(s.undo()).toBe(null); expect(key()).toBe(k) } })
  it('亂蓋亂拆 20 分鐘，帳目仍然正確', () => {
    let r = 5; const R = (n: number) => (r = (r * 48271) % 2147483647) % n; const s = Sim.fresh(); s.order = 6; s.stock.ingot = s.stock.tube = 900; const K: Kind[] = ['mine', 'smelt', 'gear', 'tube', 'rubber', 'tire', 'bike', 'house', 'station', 'copper', 'wire', 'cabin']
    for (let k = 0; k < 1200; k++) { const q = R(10), any = () => { for (;;) { const i = R(AREA); if (inside(xOf(i), yOf(i))) return i } }, i0 = any(), x = xOf(i0), y = yOf(i0); if (q < 4) s.place(K[R(12)]!, x, y); else if (q < 7) { const p = s.plan(i0, any()); if (p) s.addRoad(p) } else if (q === 7) s.delRoad([idx(x, y), idx(Math.min(N - 1, x + 1), y)]); else if (q === 8 && R(3) === 0) s.remove(s.occ[idx(x, y)]!); else { const b = [...s.blds.values()][R(s.blds.size)]!; if (R(2)) s.addFloor(b.id, b.floors[0]!); else s.undo() } run(s, 1); if (k % 20 === 0) sane(s) }
    sane(s); const t = performance.now(); run(s, 30); const ms = (performance.now() - t) / 600; console.log(`${s.blds.size} 棟、${s.carriers.length} 位送貨員，每步 ${ms.toFixed(2)} ms`); expect(s.lines.length).toBeGreaterThan(0); expect(ms).toBeLessThan(8)
  }, 20000)
})
