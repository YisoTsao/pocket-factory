import { Sim } from '../sim/sim'
import { benchSim } from '../sim/bench'
import { buildDemo } from '../sim/demo'
import { GOALS } from '../sim/goals'
import { N } from '../sim/map'
import { collect, FRAME_FLOATS } from './view'
import type { FromWorker, ToWorker } from './protocol'

const ctx = self as unknown as { postMessage(m: unknown, t?: Transferable[]): void; onmessage: ((e: MessageEvent<ToWorker>) => void) | null }
const post = (m: FromWorker, t?: Transferable[]) => ctx.postMessage(m, t ?? [])
let game = Sim.fresh(), sim = game, bench = false, speed = 1, topo = -1, sel = 0
let view: [number, number, number, number] = [-1e9, -1e9, 1e9, 1e9]
let last = performance.now(), acc = 0, cost = 0, costN = 0, costMax = 0, ticks = 0, slowAt = 0
const pool: ArrayBuffer[] = []

function sendTopo() {
  topo = sim.topo; const b: number[] = []; for (let i = 0; i < N * N; i++) if (sim.belt[i]! >= 0) b.push(i, sim.belt[i]!, sim.inDir(i)); const belts = Int32Array.from(b)
  post({ t: 'topo', belts, bench, blds: [...sim.blds.values()].map((q) => ({ id: q.id, kind: q.kind, x: q.x, y: q.y, r: q.r, ore: q.ore, recipe: q.recipe })) }, [belts.buffer])
}
function sendFrame() { const buf = pool.pop() ?? new ArrayBuffer(FRAME_FLOATS * 4); const n = collect(sim, view, new Float32Array(buf)); post({ t: 'frame', tick: sim.tick, n, buf, speed }, [buf]) }
function sendSlow(now: number) {
  const dt = (now - slowAt) / 1000, st = new Int32Array(sim.blds.size * 2); let k = 0; for (const b of sim.blds.values()) { st[k++] = b.id; st[k++] = b.st }
  const d = sim.blds.get(sel); let on = 0; for (const l of sim.lines) on += l.n
  post({ t: 'slow', tick: sim.tick, stock: sim.stock, made: sim.made, rate: sim.rate('made'), goal: sim.goal, onBelt: on, ms: costN ? cost / costN : 0, msMax: costMax, tps: ticks / dt, canUndo: sim.canUndo > 0, st, detail: d ? { id: d.id, kind: d.kind, st: d.st, prog: d.prog, recipe: d.recipe, ore: d.ore, oreN: d.oreN, inv: d.inv, out: d.out } : null })
  slowAt = now; cost = costN = costMax = ticks = 0
}
function step() { sim.step(); while (sim.goal < GOALS.length) { const g = GOALS[sim.goal]!; if ((g.src === 'made' ? sim.made : sim.stock)[g.item]! < g.n) break; sim.goal++ } }
function pump() {
  const now = performance.now(); let dt = now - last; last = now; if (dt > 500) dt = 500; const sp = bench ? 1 : speed; acc += dt * sp; let did = 0
  while (acc >= 50 && did < 8) { acc -= 50; const a = performance.now(); step(); const c = performance.now() - a; cost += c; costN++; if (c > costMax) costMax = c; did++; ticks++ }
  if (did === 8) acc = 0
  if (sim.topo !== topo) { sendTopo(); if (!did) sendFrame() }
  if (did) sendFrame()
  if (now - slowAt > 250) sendSlow(now)
}
ctx.onmessage = ({ data: m }) => {
  if (m.t === 'init') { if (m.save) try { game = Sim.load(m.save) } catch (e) { post({ t: 'bad', msg: String((e as Error).message) }) } else game = Sim.fresh(); sim = game; topo = -1 }
  else if (m.t === 'cmd') { const err = bench ? '測試中不能建造' : sim.exec(m.c); if (sim.topo !== topo) { sendTopo(); sendFrame() } post({ t: 'ack', id: m.id, err }) }
  else if (m.t === 'speed') speed = m.v
  else if (m.t === 'view') { view = m.r; if (!speed && !bench) sendFrame() }
  else if (m.t === 'select') { sel = m.id; sendSlow(performance.now()) }
  else if (m.t === 'save') post({ t: 'saved', id: m.id, json: JSON.stringify(game.save()) })
  else if (m.t === 'bench') { bench = m.on; sim = bench ? benchSim(m.n) : game; topo = -1; acc = 0 }
  else if (m.t === 'demo') { const err = bench ? '測試中不能建造' : buildDemo(sim); post({ t: 'ack', id: m.id, err }) }
  else if (m.t === 'fast') { for (let i = 0; i < m.ticks; i++) step(); sendTopo(); sendSlow(performance.now()); post({ t: 'ack', id: m.id, err: null }) }
  else if (pool.length < 4) pool.push(m.b)
}
setInterval(pump, 16)
