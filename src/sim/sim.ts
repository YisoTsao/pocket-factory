import { DEFS, DX, DY, GAP, IT, ITEMS, MINE_TICKS, RECIPES, SPEED, U, recipesOf, type Kind, type Status } from './data'
import { N, OK, ORE, Z, idx, inside } from './map'

export interface Bld { id: number; kind: Kind; x: number; y: number; r: number; recipe: number; inv: number[]; out: number; prog: number; st: Status; turn: number; ore: number; oreN: number }
export interface Line { tiles: number[]; /** 每格的進入方向 */ ins: number[]; half: boolean; ext: number; len: number; type: Uint8Array; gap: Int32Array; head: number; n: number; cur: number; free: number; moved: number; sink: { l: number } | { b: number } | null; from: number; feeders: number }
export type Cmd =
  | { t: 'place'; kind: Kind; x: number; y: number; r: number; recipe?: number }
  | { t: 'belt'; path: [number, number, number][] }
  | { t: 'remove'; x0: number; y0: number; x1: number; y1: number }
  | { t: 'recipe'; id: number; recipe: number }
  | { t: 'undo' }
type Op = { k: 'b+'; b: Bld } | { k: 'b-'; b: Bld } | { k: 't'; i: number; was: number; now: number }
export interface Save { v: 1; tick: number; next: number; belts: number[]; blds: Bld[]; items: number[]; stock: number[]; made: number[]; used: number[]; lost: number[]; goal: number }

export const size = (k: Kind, r: number): [number, number] => (r % 2 ? [DEFS[k].d, DEFS[k].w] : [DEFS[k].w, DEFS[k].d])
export const outPort = (k: Kind, x: number, y: number, r: number): [number, number] | null => {
  const o = DEFS[k].out; if (!o) return null; const [w, d] = size(k, r); let [a, b] = o; for (let i = 0; i < r; i++) [a, b] = [-b, a]
  return [Math.floor(x + w / 2 + a), Math.floor(y + d / 2 + b)]
}
const zero = () => ITEMS.map(() => 0)

export class Sim {
  tick = 0; next = 1; goal = 0; topo = 1
  belt = new Int8Array(N * N).fill(-1); occ = new Int32Array(N * N)
  blds = new Map<number, Bld>(); lines: Line[] = []; stock = zero(); made = zero(); used = zero(); /** 拆除時丟掉的件數 */ lost = zero()
  hist: { made: number[]; used: number[] }[] = []
  private ports = new Map<number, Bld[]>(); private lineAt = new Int32Array(N * N).fill(-1); private list: Bld[] = []; private undos: Op[][] = []
  constructor(public freeform = false) {}

  static fresh() { const s = new Sim(); s.add('core', 116, 116, 0); s.rebuild(); return s }

  // ---------- 建造 ----------
  canPlace(k: Kind, x: number, y: number, r: number): string | null {
    const [w, d] = size(k, r); let z = -1, ore = 0
    for (let j = y; j < y + d; j++) for (let i = x; i < x + w; i++) {
      if (!inside(i, j)) return '超出地圖'; const c = idx(i, j)
      if (!this.freeform) { if (!OK[c]) return '這裡是懸崖或水面'; if (z >= 0 && Math.abs(Z[c]! - z) > 0.5) return '地面高低不平'; z = Z[c]! }
      if (this.occ[c]) return '被其他建築擋住'; if (this.belt[c]! >= 0 && k !== 'split') return '被輸送帶擋住'; if (ORE[c]) ore++
    }
    return k === 'miner' && !ore ? '採礦機要蓋在礦脈上' : null
  }
  private add(kind: Kind, x: number, y: number, r: number, recipe = -1): Bld {
    const [w, d] = size(kind, r); const cnt = [0, 0, 0, 0, 0]; for (let j = y; j < y + d; j++) for (let i = x; i < x + w; i++) cnt[ORE[idx(i, j)]!]!++
    let ore = 0; if (kind === 'miner') for (let i = 1; i < 5; i++) if (cnt[i]! > (ore ? cnt[ore]! : 0)) ore = i
    const b: Bld = { id: this.next++, kind, x, y, r, recipe: recipe >= 0 ? recipe : kind === 'furnace' ? -1 : recipesOf(kind)[kind === 'assembler' || kind === 'press' || kind === 'mill' ? 0 : 99]?.[1] ?? -1, inv: zero(), out: 0, prog: 0, st: 4, turn: 0, ore, oreN: ore ? cnt[ore]! : 0 }
    this.set(b); return b
  }
  private set(b: Bld) { this.blds.set(b.id, b); this.cells(b, b.id) }
  private unset(b: Bld) { this.blds.delete(b.id); this.cells(b, 0); for (let i = 0; i < b.inv.length; i++) this.lost[i]! += b.inv[i]!; if (b.out) this.lost[this.outType(b)]! += b.out; b.inv = zero(); b.out = 0; b.prog = 0 }
  private cells(b: Bld, v: number) { const [w, d] = size(b.kind, b.r); for (let j = b.y; j < b.y + d; j++) for (let i = b.x; i < b.x + w; i++) this.occ[idx(i, j)] = v }
  outType(b: Bld) { return b.kind === 'miner' ? b.ore - 1 : b.kind === 'split' ? b.recipe : b.recipe >= 0 ? RECIPES[b.recipe]!.out[0] : 0 }

  exec(c: Cmd): string | null {
    const ops: Op[] = []; const put = (i: number, now: number) => { const was = this.belt[i]!; if (was === now) return; this.belt[i] = now; ops.push({ k: 't', i, was, now }) }
    const items = this.dump()
    if (c.t === 'place') { const why = this.canPlace(c.kind, c.x, c.y, c.r); if (why) return why; if (c.kind === 'core') return '總部只有一座'; if (c.kind === 'split') put(idx(c.x, c.y), -1); ops.push({ k: 'b+', b: this.add(c.kind, c.x, c.y, c.r, c.recipe ?? -1) }) }
    else if (c.t === 'belt') { for (const [x, y, d] of c.path) { if (!inside(x, y)) continue; const i = idx(x, y); if (this.occ[i] || (!this.freeform && !OK[i])) continue; put(i, d) } }
    else if (c.t === 'remove') {
      const x0 = Math.min(c.x0, c.x1), x1 = Math.max(c.x0, c.x1), y0 = Math.min(c.y0, c.y1), y1 = Math.max(c.y0, c.y1)
      for (let y = Math.max(0, y0); y <= Math.min(N - 1, y1); y++) for (let x = Math.max(0, x0); x <= Math.min(N - 1, x1); x++) { const i = idx(x, y); put(i, -1); const b = this.blds.get(this.occ[i]!); if (b && b.kind !== 'core') { this.unset(b); ops.push({ k: 'b-', b }) } }
    } else if (c.t === 'recipe') {
      const b = this.blds.get(c.id); if (!b || RECIPES[c.recipe]?.at !== b.kind) return '不能使用這個配方'; if (b.recipe === c.recipe) return null
      for (let i = 0; i < b.inv.length; i++) this.lost[i]! += b.inv[i]!; if (b.out) this.lost[this.outType(b)]! += b.out; b.inv = zero(); b.out = 0; b.prog = 0; b.recipe = c.recipe; this.topo++; return null
    } else {
      const u = this.undos.pop(); if (!u) return '沒有可以復原的動作'
      for (const o of u.reverse()) if (o.k === 't') this.belt[o.i] = o.was; else if (o.k === 'b+') { if (this.blds.has(o.b.id)) this.unset(o.b) } else this.set(o.b)
      this.rebuild(items); return null
    }
    if (ops.length) { this.undos.push(ops); if (this.undos.length > 60) this.undos.shift(); this.rebuild(items) }
    return null
  }
  get canUndo() { return this.undos.length }

  // ---------- 輸送帶網路 ----------
  /** 會把物品送進這一格的來源方向（移動方向） */
  private feeds(i: number): number[] {
    const x = i % N, y = (i / N) | 0, d = this.belt[i]!, f: number[] = []
    for (let e = 0; e < 4; e++) { if (e === (d + 2) % 4) continue; const nx = x - DX[e]!, ny = y - DY[e]!; if (inside(nx, ny) && this.belt[idx(nx, ny)] === e) f.push(e) }
    return f
  }
  /** 這一格的走向：直行回傳自己的方向，轉彎回傳進入方向 */
  inDir(i: number): number { const f = this.feeds(i); const p = this.ports.get(i); return f.length + (p?.length ?? 0) === 1 && f.length === 1 ? f[0]! : this.belt[i]! }
  private dump(): number[] { // 格, 位移, 種類
    const o: number[] = []
    for (const l of this.lines) { let p = l.len; for (let k = 0; k < l.n; k++) { const j = (l.head + k) % l.type.length; p -= l.gap[j]!; const q = p + (l.half ? U / 2 : 0); const t = Math.min(l.tiles.length - 1, Math.floor(q / U)); o.push(l.tiles[t]!, q - t * U, l.type[j]!) } }
    return o
  }
  rebuild(items: number[] = []) {
    this.topo++; this.list = [...this.blds.values()].sort((a, b) => a.id - b.id); this.ports.clear(); this.lineAt.fill(-1); this.lines = []
    const addPort = (i: number, b: Bld) => { const a = this.ports.get(i); if (a) a.push(b); else this.ports.set(i, [b]) }
    for (const b of this.list) {
      const o = outPort(b.kind, b.x, b.y, b.r)
      if (o && inside(...o)) { const i = idx(...o); if (this.belt[i]! >= 0 && this.belt[i] !== (b.r + 2) % 4) addPort(i, b) }
      if (b.kind === 'split') for (let d = 0; d < 4; d++) { const x = b.x + DX[d]!, y = b.y + DY[d]!; if (!inside(x, y)) continue; const i = idx(x, y), q = this.belt[i]!; if (q === d || (q >= 0 && q !== (d + 2) % 4 && !this.feeds(i).length)) addPort(i, b) }
    }
    const tiles: number[] = []; for (let i = 0; i < N * N; i++) if (this.belt[i]! >= 0) tiles.push(i)
    const deg = new Map<number, number>(); for (const i of tiles) deg.set(i, this.feeds(i).length + (this.ports.get(i)?.length ?? 0))
    const nextOf = (i: number) => { const d = this.belt[i]!, x = (i % N) + DX[d]!, y = ((i / N) | 0) + DY[d]!; if (!inside(x, y)) return -1; const j = idx(x, y); return this.belt[j]! >= 0 && this.belt[j] !== (d + 2) % 4 ? j : -1 }
    const isStart = (i: number) => { if (deg.get(i) !== 1) return true; return this.feeds(i).length !== 1 }
    const make = (s: number) => {
      const t: number[] = [], ins: number[] = []; let i = s
      do { t.push(i); ins.push(this.inDir(i)); this.lineAt[i] = this.lines.length; const j = nextOf(i); if (j < 0 || this.lineAt[j]! >= 0 || isStart(j)) break; i = j } while (true)
      const half = deg.get(s)! > 1; const cap = t.length * 4 + 6
      this.lines.push({ tiles: t, ins, half, ext: -1, len: t.length * U - (half ? U / 2 : 0), type: new Uint8Array(cap), gap: new Int32Array(cap), head: 0, n: 0, cur: 0, free: 0, moved: 0, sink: null, from: -1, feeders: deg.get(s)! })
    }
    for (const i of tiles) if (isStart(i)) make(i)
    for (const i of tiles) if (this.lineAt[i]! < 0) make(i) // 封閉迴圈
    const fd: number[] = this.lines.map(() => 0)
    this.lines.forEach((l) => {
      const e = l.tiles[l.tiles.length - 1]!, j = nextOf(e)
      if (j >= 0) { const k = this.lineAt[j]!; l.sink = { l: k }; fd[k]!++; if (this.lines[k]!.half) { l.ext = j; l.len += U / 2 } }
      else { const d = this.belt[e]!, x = (e % N) + DX[d]!, y = ((e / N) | 0) + DY[d]!; if (inside(x, y) && this.occ[idx(x, y)]) l.sink = { b: this.occ[idx(x, y)]! } }
      l.free = l.len
    })
    // 放回原本在帶上的物品
    const by = new Map<number, [number, number][]>(); for (let k = 0; k < items.length; k += 3) { const i = items[k]!; const li = this.lineAt[i]!; if (li < 0) { this.lost[items[k + 2]!]!++; continue } const l = this.lines[li]!; const p = l.tiles.indexOf(i) * U + items[k + 1]! - (l.half ? U / 2 : 0); (by.get(li) ?? by.set(li, []).get(li)!).push([p, items[k + 2]!]) }
    for (const [li, a] of by) { const l = this.lines[li]!; a.sort((p, q) => q[0] - p[0]); let lim = l.len; for (const [p0, ty] of a) { const p = Math.floor(Math.min(p0, lim) / SPEED) * SPEED; if (p < 0) { this.lost[ty]!++; continue } const j = l.n % l.type.length; l.type[j] = ty; l.gap[j] = l.free === l.len && l.n === 0 ? l.len - p : l.free - p; l.free = p; l.n++; lim = p - GAP } }
  }

  private push(l: Line, ty: number): boolean { // 物品從線頭進入
    if (l.n && l.free < GAP) return false
    const j = (l.head + l.n) % l.type.length; l.type[j] = ty; l.gap[j] = l.n ? l.free : l.len; l.free = 0; l.n++; return true
  }
  accept(b: Bld, ty: number): boolean {
    if (b.kind === 'core' || b.kind === 'warehouse') { this.stock[ty]!++; return true }
    if (b.kind === 'split') { if (b.out >= 1) return false; b.recipe = ty; b.out = 1; return true }
    if (b.kind === 'furnace') { const k = RECIPES.findIndex((q) => q.at === 'furnace' && q.in[0]![0] === ty); if (k < 0) return false; if (b.recipe !== k) { if (b.prog || b.out || b.inv.some((n) => n)) return false; b.recipe = k; this.topo++ } }
    if (b.recipe < 0) return false; const need = RECIPES[b.recipe]!.in.find((q) => q[0] === ty)?.[1]; if (!need || b.inv[ty]! >= need * 3) return false
    b.inv[ty]!++; return true
  }

  step() {
    this.tick++
    const L = this.lines
    // 1. 移動：每條線只改第一個有空隙的間距
    for (let q = 0; q < L.length; q++) {
      const l = L[q]!; l.moved = l.n; if (!l.n) continue; const cap = l.type.length
      while (l.cur < l.n) { const j = (l.head + l.cur) % cap, s = l.gap[j]! - (l.cur ? GAP : 0); if (s > 0) { const d = s < SPEED ? s : SPEED; l.gap[j]! -= d; l.free += d; l.moved = l.cur; break } l.cur++ }
    }
    // 2. 交接：線尾交給下一條線或建築；多條匯入時輪流
    for (let q = 0; q < L.length; q++) {
      const l = L[q]!; if (!l.n || l.gap[l.head]! > 0 || !l.sink) continue; const ty = l.type[l.head]!
      if ('l' in l.sink) { const t = L[l.sink.l]!; if (t.feeders > 1 && t.from === q && this.rival(l.sink.l, q)) continue; if (!this.push(t, ty)) continue; t.from = q }
      else { const b = this.blds.get(l.sink.b); if (!b || !this.accept(b, ty)) continue }
      l.head = (l.head + 1) % l.type.length; l.n--; l.cur = 0; if (!l.n) l.free = l.len
    }
    // 3. 建築
    for (const b of this.list) this.work(b)
    if (this.tick % 20 === 0) { this.hist.push({ made: [...this.made], used: [...this.used] }); if (this.hist.length > 61) this.hist.shift() }
  }
  /** 同一匯入點有沒有別條線也在等 */
  private rival(t: number, me: number) { const l = this.lines[t]!, s = l.tiles[0]!; for (const e of this.feeds(s)) { const q = this.lineAt[idx((s % N) - DX[e]!, ((s / N) | 0) - DY[e]!)]!; if (q !== me && q >= 0) { const o = this.lines[q]!; if (o.n && o.gap[o.head] === 0) return true } } return !!this.ports.get(s)?.some((b) => b.out > 0) }
  private emit(b: Bld): boolean {
    const o = outPort(b.kind, b.x, b.y, b.r); if (!o || !inside(...o)) return false; const i = idx(...o), k = this.lineAt[i]!, nb = this.occ[i] ? this.blds.get(this.occ[i]!) : undefined
    if (nb) { if (!this.accept(nb, this.outType(b))) return false; b.out--; return true } // 緊貼的建築直接收料
    if (k < 0 || !this.ports.get(i)?.includes(b)) return false; const l = this.lines[k]!, me = -1 - b.id; if (l.feeders > 1 && l.from === me && this.rivalB(k, b)) return false
    if (!this.push(l, this.outType(b))) return false; l.from = me; b.out--; return true
  }
  private rivalB(t: number, b: Bld) { const s = this.lines[t]!.tiles[0]!; for (const e of this.feeds(s)) { const o = this.lines[this.lineAt[idx((s % N) - DX[e]!, ((s / N) | 0) - DY[e]!)]!]; if (o?.n && o.gap[o.head] === 0) return true } return !!this.ports.get(s)?.some((c) => c !== b && c.out > 0) }
  private work(b: Bld) {
    if (b.kind === 'core' || b.kind === 'warehouse') { b.st = 4; return }
    if (b.kind === 'split') {
      if (!b.out) { b.st = 4; return } b.st = 2
      for (let k = 0; k < 4; k++) { const d = (b.turn + k) % 4, x = b.x + DX[d]!, y = b.y + DY[d]!; if (!inside(x, y)) continue; const i = idx(x, y), nb = this.occ[i] ? this.blds.get(this.occ[i]!) : undefined; if (nb && nb.kind !== 'split' && this.accept(nb, b.recipe)) { b.out = 0; b.turn = (d + 1) % 4; b.st = 0; return } if (nb || !this.ports.get(i)?.includes(b)) continue; if (this.push(this.lines[this.lineAt[i]!]!, b.recipe)) { b.out = 0; b.turn = (d + 1) % 4; b.st = 0; return } }
      return
    }
    if (b.out > 0) this.emit(b)
    if (b.kind === 'miner') {
      if (!b.ore) { b.st = 3; return } if (b.out >= 2) { b.st = 2; return }
      b.st = 0; b.prog += b.oreN; if (b.prog >= MINE_TICKS * 9) { b.prog -= MINE_TICKS * 9; b.out++; this.made[b.ore - 1]!++ }
      return
    }
    if (b.recipe < 0) { b.st = 1; return } const c = RECIPES[b.recipe]!
    if (!b.prog) {
      if (b.out >= c.out[1] * 2) { b.st = 2; return }
      for (const [k, n] of c.in) if (b.inv[k]! < n) { b.st = 1; return }
      for (const [k, n] of c.in) { b.inv[k]! -= n; this.used[k]! += n }
    }
    b.st = 0; if (++b.prog >= c.ticks) { b.prog = 0; b.out += c.out[1]; this.made[c.out[0]]! += c.out[1] }
  }

  // ---------- 查詢 ----------
  onBelts() { const c = zero(); for (const l of this.lines) for (let k = 0; k < l.n; k++) c[l.type[(l.head + k) % l.type.length]!]!++; return c }
  held() { const c = zero(); for (const b of this.list) { b.inv.forEach((n, i) => { c[i]! += n }); if (b.out) c[this.outType(b)]! += b.out } return c }
  /** 近一分鐘的每分鐘產量 */
  rate(w: 'made' | 'used') { const h = this.hist, a = h[0], z = h[h.length - 1]; if (!a || h.length < 6) return zero(); return z![w].map((n, i) => ((n - a[w][i]!) * 60) / (h.length - 1)) }
  save(): Save { const belts: number[] = []; for (let i = 0; i < N * N; i++) if (this.belt[i]! >= 0) belts.push(i, this.belt[i]!); return { v: 1, tick: this.tick, next: this.next, belts, blds: structuredClone(this.list), items: this.dump(), stock: [...this.stock], made: [...this.made], used: [...this.used], lost: [...this.lost], goal: this.goal } }
  static load(s: Save): Sim {
    if (s?.v !== 1 || !Array.isArray(s.belts) || !Array.isArray(s.blds) || !s.blds.some((b) => b.kind === 'core')) throw new Error('存檔格式不符')
    const m = new Sim(); m.tick = s.tick; m.next = s.next; m.goal = s.goal; m.stock = [...s.stock]; m.made = [...s.made]; m.used = [...s.used]; m.lost = [...s.lost]
    for (let k = 0; k < s.belts.length; k += 2) m.belt[s.belts[k]!] = s.belts[k + 1]!
    for (const b of s.blds) m.set(structuredClone(b)); m.rebuild(s.items); return m
  }
}
export { IT }
