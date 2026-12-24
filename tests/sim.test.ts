import { describe, expect, it } from 'vitest'
import { Sim, outPort, type Cmd } from '../src/sim/sim'
import { DX, DY, IT, RID, ITEMS, type Kind } from '../src/sim/data'
import { benchSim } from '../src/sim/bench'
import { ORE, N, OK } from '../src/sim/map'
const run = (s: Sim, n: number) => { for (let i = 0; i < n; i++) s.step() }
const ok = (s: Sim, c: Cmd) => expect(s.exec(c)).toBeNull()
const line = (x: number, y: number, d: number, n: number): [number, number, number][] => Array.from({ length: n }, (_, i) => [x + DX[d]! * i, y + DY[d]! * i, d])
/** 守恆：做出來的 = 用掉 + 交貨 + 在帶上 + 在機器裡 + 拆掉的 */
const conserve = (s: Sim, extra: number[] = []) => { const b = s.onBelts(), h = s.held(); ITEMS.forEach((it, i) => expect([it.id, s.made[i]! + (extra[i] ?? 0)]).toEqual([it.id, s.used[i]! + s.stock[i]! + b[i]! + h[i]! + s.lost[i]!])) }
const free = () => new Sim(true)
const put = (s: Sim, kind: Kind, x: number, y: number, r = 0, recipe?: number) => ok(s, { t: 'place', kind, x, y, r, ...(recipe === undefined ? {} : { recipe }) })
const oreSpot = (t: number) => { for (let i = 0; i < N * N; i++) { const x = i % N, y = (i / N) | 0; let c = 0; for (let j = 0; j < 3; j++) for (let k = 0; k < 3; k++) if (ORE[i + j * N + k] === t && OK[i + j * N + k]) c++; if (c === 9 && x > 20 && y > 20 && x < N - 40) return [x, y] as const } throw 0 }

describe('輸送帶', () => {
  it('以每秒 1.25 格前進並送進倉庫，數量守恆', () => {
    const s = free(); put(s, 'warehouse', 60, 50); s.exec({ t: 'belt', path: line(50, 51, 0, 10) }); s.rebuild([50 * 1 + 51 * N, 0, IT.coal]); run(s, 159); expect(s.stock[IT.coal]).toBe(0); run(s, 3); expect(s.stock[IT.coal]).toBe(1)
  })
  it('塞滿時每格 4 件，不重疊', () => {
    const s = free(); const it: number[] = []; for (let i = 0; i < 10; i++) for (let p = 0; p < 256; p += 64) it.push(51 * N + 50 + i, p, IT.coal); s.exec({ t: 'belt', path: line(50, 51, 0, 10) }); s.rebuild(it); expect(s.onBelts()[IT.coal]).toBe(40); run(s, 200); expect(s.onBelts()[IT.coal]).toBe(40)
    const l = s.lines[0]!; for (let k = 1; k < l.n; k++) expect(l.gap[(l.head + k) % l.type.length]).toBeGreaterThanOrEqual(64)
  })
  it('兩條匯入時平均輪流', () => {
    const s = free(); put(s, 'warehouse', 70, 50); s.exec({ t: 'belt', path: [...line(50, 51, 0, 20)] }); s.exec({ t: 'belt', path: line(60, 41, 1, 10) })
    const it: number[] = []; for (let i = 0; i < 10; i++) for (let p = 0; p < 256; p += 64) { it.push(51 * N + 50 + i, p, IT.oreI); it.push((41 + i) * N + 60, p, IT.oreC) } s.rebuild(it); run(s, 330); const a = s.stock[IT.oreI]!, b = s.stock[IT.oreC]!; expect(a).toBeGreaterThan(8); expect(Math.abs(a - b)).toBeLessThanOrEqual(1); run(s, 2000); expect(s.stock[IT.oreI]).toBe(40); expect(s.stock[IT.oreC]).toBe(40)
  })
  it('封閉迴圈會一直轉、不增不減', () => { const s = benchSim(2000); const n = s.onBelts().reduce((a, b) => a + b); expect(n).toBe(2000); const p = JSON.stringify(s.save().items); run(s, 400); expect(s.onBelts().reduce((a, b) => a + b)).toBe(2000); expect(JSON.stringify(s.save().items)).not.toBe(p) })
  it('滿載帶吞吐是每秒 5 件', () => { const s = free(); put(s, 'warehouse', 90, 50); s.exec({ t: 'belt', path: line(40, 51, 0, 50) }); const it: number[] = []; for (let i = 0; i < 50; i++) for (let p = 0; p < 256; p += 64) it.push(51 * N + 40 + i, p, IT.coal); s.rebuild(it); run(s, 20); const a = s.stock[IT.coal]!; run(s, 400); expect(s.stock[IT.coal]! - a).toBe(100) })
})
describe('分流器', () => { it('三個出口平均分配', () => {
  const s = free(); put(s, 'split', 60, 51); s.exec({ t: 'belt', path: line(40, 51, 0, 20) }); s.exec({ t: 'belt', path: line(61, 51, 0, 4) }); s.exec({ t: 'belt', path: line(60, 52, 1, 4) }); s.exec({ t: 'belt', path: line(60, 50, 3, 4) })
  put(s, 'warehouse', 65, 50); put(s, 'warehouse', 59, 56); put(s, 'warehouse', 59, 44)
  const it: number[] = []; for (let i = 0; i < 20; i++) for (let p = 0; p < 256; p += 64) if (it.length < 180) it.push(51 * N + 40 + i, p, IT.coal); s.rebuild(it)
  const seen = [0, 0, 0]; const acc = s.accept.bind(s); s.accept = (b, t) => { const r = acc(b, t); if (r && b.kind === 'warehouse') seen[b.id - 2]!++; return r }; run(s, 900); expect(seen).toEqual([20, 20, 20]) }) })
describe('加工', () => {
  it('採礦機滿礦每分鐘 60 件，出料口旋轉正確', () => { const [x, y] = oreSpot(1); const s = free(); for (let r = 0; r < 4; r++) expect(outPort('miner', x, y, r)).toEqual([[x + 3, y + 1], [x + 1, y + 3], [x - 1, y + 1], [x + 1, y - 1]][r]); put(s, 'miner', x, y, 0); s.exec({ t: 'belt', path: line(x + 3, y + 1, 0, 20) }); put(s, 'warehouse', x + 23, y); run(s, 1200); expect(s.made[IT.oreI]).toBe(60); conserve(s) })
  it('熔爐自動辨認礦石、比例正確', () => { const s = free(); put(s, 'furnace', 60, 50); s.exec({ t: 'belt', path: line(50, 51, 0, 10) }); s.exec({ t: 'belt', path: line(63, 51, 0, 5) }); put(s, 'warehouse', 68, 50); const it: number[] = []; for (let i = 0; i < 8; i++) it.push(51 * N + 50 + i, 0, IT.stone); s.rebuild(it); run(s, 700); expect(s.stock[IT.brick]).toBe(4); const e: number[] = []; e[IT.stone] = 8; conserve(s, e) })
  it('底盤配方完整跑通', () => {
    const s = free(); put(s, 'assembler', 60, 50, 0, RID.chassis); s.exec({ t: 'belt', path: line(50, 51, 0, 10) }); s.exec({ t: 'belt', path: line(64, 50, 0, 3) }); put(s, 'warehouse', 67, 50)
    const mix = [IT.plate, IT.plate, IT.gear, IT.screw, IT.screw, IT.screw, IT.screw]; const it: number[] = []; for (let i = 0; i < 35; i++) it.push(51 * N + 50 + (i >> 2), (i % 4) * 64, mix[i % 7]!); s.rebuild(it); run(s, 1400); expect(s.stock[IT.chassis]).toBe(5); const e: number[] = []; e[IT.plate] = 10; e[IT.gear] = 5; e[IT.screw] = 20; conserve(s, e) })
  it('緊貼的建築直接收料，分流器也能直接餵機器', () => { const [x, y] = oreSpot(1); const s = free(); put(s, 'miner', x, y); put(s, 'split', x + 3, y + 1); put(s, 'furnace', x + 4, y); put(s, 'warehouse', x + 7, y); run(s, 1200); expect(s.stock[IT.ingot]).toBeGreaterThan(24); conserve(s) })
  it('缺料與出口堵住會回報', () => { const [x, y] = oreSpot(2); const s = free(); put(s, 'miner', x, y); put(s, 'press', x + 10, y); run(s, 200); const [m, p] = [...s.blds.values()]; expect(m!.st).toBe(2); expect(p!.st).toBe(1) })
})
describe('編輯與存檔', () => {
  const play = () => { const [x, y] = oreSpot(1); const s = free(); put(s, 'core', 0, 0) ; return { s, x, y } }
  const start = () => { const [x, y] = oreSpot(1); const s = Sim.fresh(); s.freeform = true; put(s, 'miner', x, y); s.exec({ t: 'belt', path: line(x + 3, y + 1, 0, 5) }); put(s, 'furnace', x + 8, y); s.exec({ t: 'belt', path: line(x + 11, y + 1, 0, 8) }); return { s, x, y } }
  it('總部不能重複蓋也不能拆', () => { const s = Sim.fresh(); expect(s.exec({ t: 'place', kind: 'core', x: 100, y: 100, r: 0 })).toBeTruthy(); s.exec({ t: 'remove', x0: 110, y0: 110, x1: 125, y1: 125 }); expect([...s.blds.values()][0]!.kind).toBe('core'); void play })
  it('邊跑邊改線，數量仍守恆', () => { const { s, x, y } = start(); run(s, 500); s.exec({ t: 'remove', x0: x + 5, y0: y + 1, x1: x + 5, y1: y + 1 }); run(s, 77); conserve(s); s.exec({ t: 'belt', path: [[x + 5, y + 1, 0]] }); s.exec({ t: 'belt', path: line(x + 14, y + 1, 1, 6) }); run(s, 333); conserve(s); s.exec({ t: 'remove', x0: x + 8, y0: y, x1: x + 8, y1: y }); conserve(s); s.exec({ t: 'undo' }); run(s, 300); conserve(s) })
  it('存檔讀回後與沒存檔的結果完全相同', () => { const { s } = start(); run(s, 641); const t = Sim.load(JSON.parse(JSON.stringify(s.save()))); t.freeform = true; run(s, 700); run(t, 700); expect(t.stock).toEqual(s.stock); expect(t.made).toEqual(s.made); expect(t.save().items.length).toBe(s.save().items.length); conserve(t) })
  it('同樣操作兩次結果相同', () => { const a = start().s, b = start().s; run(a, 900); run(b, 900); expect(JSON.stringify(a.save())).toBe(JSON.stringify(b.save())) })
  it('壞掉的存檔會被拒絕', () => { expect(() => Sim.load({ v: 9 } as never)).toThrow() })
  it('不能蓋在水面、懸崖或別的建築上', () => { const s = Sim.fresh(); expect(s.canPlace('press', 0, 0, 0)).toBeTruthy(); expect(s.canPlace('press', 117, 117, 0)).toContain('擋住'); expect(s.canPlace('miner', 124, 120, 0)).toContain('礦') })
})
describe('效能', () => { it('2 萬件物品一步遠低於 50 毫秒', () => { const s = benchSim(20000); expect(s.onBelts().reduce((a, b) => a + b)).toBe(20000); run(s, 20); const t = performance.now(); run(s, 200); const ms = (performance.now() - t) / 200; console.log('每步', ms.toFixed(3), 'ms，線數', s.lines.length); expect(ms).toBeLessThan(10) }) })
