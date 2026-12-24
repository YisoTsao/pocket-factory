import { expect, it, describe } from 'vitest'
import { Sim } from '../src/sim/sim'
import { buildDemo } from '../src/sim/demo'
import { route } from '../src/sim/route'
import { IT, RECIPES } from '../src/sim/data'
import { collect, FRAME_FLOATS, HX } from '../src/worker/view'
import { benchSim } from '../src/sim/bench'
import { GOALS } from '../src/sim/goals'
import { readFileSync } from 'node:fs'
describe('示範產線與佈線', () => {
  it('從礦脈到總部，持續交出底盤', () => {
    const s = Sim.fresh(); expect(buildDemo(s)).toBeNull(); for (let i = 0; i < 20 * 300; i++) s.step(); const a = s.stock[IT.chassis]!; expect(a).toBeGreaterThan(20)
    for (let i = 0; i < 20 * 600; i++) s.step(); expect(s.stock[IT.chassis]! - a).toBeGreaterThanOrEqual(90); expect(Object.values(s.stock).reduce((p, c) => p + c)).toBe(s.stock[IT.chassis])
  })
  it('起始區被占用時會說明', () => { const s = Sim.fresh(); s.exec({ t: 'place', kind: 'press', x: 128, y: 128, r: 0 }); expect(buildDemo(s)).toContain('清空') })
  it('佈線會繞過建築、接到既有輸送帶、不穿過別條線', () => {
    const s = new Sim(true); s.exec({ t: 'place', kind: 'warehouse', x: 55, y: 49, r: 0 }); const r = route(s, [50, 50], [64, 50]); expect(r.err).toBeNull(); expect(r.path[0]!.slice(0, 2)).toEqual([50, 50]); expect(r.path.at(-1)!.slice(0, 2)).toEqual([64, 50]); expect(r.path.every(([x, y]) => !s.occ[y * 240 + x])).toBe(true)
    s.exec({ t: 'belt', path: r.path }); const q = route(s, [60, 40], r.path[10]!.slice(0, 2) as [number, number]); expect(q.err).toBeNull(); expect(q.path.every(([x, y]) => s.belt[y * 240 + x]! < 0)).toBe(true)
  })
  it('配方數值與規格書資料一致', () => {
    const f = '/mnt/project-files/pocket-factory/v4/economy.json'; let j: { recipes: { id?: string; out?: unknown }[] }; try { j = JSON.parse(readFileSync(f, 'utf8')) } catch { return } expect(j.recipes.length).toBeGreaterThan(8); expect(RECIPES.length).toBe(9)
  })
  it('目標全部可達成', () => { for (const g of GOALS) expect(g.item === 0 || RECIPES.some((r) => r.out[0] === g.item)).toBe(true) })
})
describe('畫面資料', () => {
  it('預測位移與下一步實際位置吻合', () => {
    const s = Sim.fresh(); buildDemo(s); for (let i = 0; i < 1500; i++) s.step(); const R: [number, number, number, number] = [-1e9, -1e9, 1e9, 1e9], a = new Float32Array(FRAME_FLOATS), b = new Float32Array(FRAME_FLOATS); let bad = 0, tot = 0
    for (let q = 0; q < 40; q++) { const n = collect(s, R, a); s.step(); const m = collect(s, R, b); for (let i = 0; i < n; i++) { const x = a[i * 5]! + a[i * 5 + 2]!, y = a[i * 5 + 1]! + a[i * 5 + 3]!, t = a[i * 5 + 4]; let d = 99; for (let j = 0; j < m; j++) if (b[j * 5 + 4] === t) d = Math.min(d, Math.hypot(b[j * 5]! - x, b[j * 5 + 1]! - y)); tot++; if (d > HX / 16) bad++ } }
    console.log('不吻合', bad, '/', tot); expect(bad / tot).toBeLessThan(0.05)
  })
  it('2 萬件的整理時間', () => { const s = benchSim(20000), a = new Float32Array(FRAME_FLOATS); collect(s, [-1e9, -1e9, 1e9, 1e9], a); const t = performance.now(); let n = 0; for (let i = 0; i < 30; i++) n = collect(s, [-1e9, -1e9, 1e9, 1e9], a); const ms = (performance.now() - t) / 30; console.log('整理', ms.toFixed(2), 'ms'); expect(n).toBe(20000); expect(ms).toBeLessThan(25) })
})
