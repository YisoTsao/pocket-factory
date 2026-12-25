import { CAB, CABLE, DEFS, DOCK, FREE_CABS, MAXS, MAX_CABS, POWER, STATION_TUBES, DX, DY, FLOOR_TUBES, HOUSE_INGOTS, INAME, ITEMS, LOAD, LOAD_SEC, MAXF, RIDE, TPS, WALK, upper, type Craft, type Item, type Kind } from './data'
import { AREA, FIX, HALL, N, SOIL, idx, inMt, inside, side, xOf, yOf } from './map'
import { OPEN_MT, ORDERS, POWERED } from './orders'

export type Bag = Record<Item, number>
export const bag = (): Bag => Object.fromEntries(ITEMS.map((i) => [i, 0])) as Bag
export type FloorKind = Craft | 'house' | 'hall' | 'station'
/** on＝正在加工；st：0 運作中、1 缺料、2 成品堆滿 */
export interface Work { p: number; on: boolean; st: 0 | 1 | 2; miss: Item | null }
export interface Bld { id: number; kind: Kind; x: number; y: number; n: number; floors: FloorKind[]; work: Work[]; inv: Bag; res: Bag; inc: Bag; last: Bag; door: number; first: boolean; v: number; up: Bag; want: Bag }
/** 一節車廂：p 0..1 繞一圈，0 是小鎮站、0.5 是礦山站 */
export interface Cab { id: number; p: number; item: Item; n: number }
/** 纜車線：a 小鎮站、b 礦山站 */
export interface Line { a: number; b: number; len: number; cabs: Cab[] }
/** 纜車站的 inv 是送達、等人來搬的貨；up 是等車廂載走的貨；want 是對岸還缺多少 */
export type CState = 'idle' | 'src' | 'load' | 'dst' | 'unload' | 'home'
export interface Carrier { id: number; home: number; bike: boolean; a: number; b: number; p: number; d: number; st: CState; src: number; dst: number; item: Item; n: number; t0n: number; t: number; wait: boolean; v: number }
export type Ev = { t: 'wall'; a: number; b: number; item: Item } | { t: 'order'; i: number } | { t: 'bike'; c: number } | { t: 'cab'; line: number } | { t: 'got'; item: Item; n: number }
export interface Save { ver: 1 | 2; cabins?: number; lines?: [number, number][]; tick: number; road: number[]; blds: { id: number; kind: Kind; x: number; y: number; floors: FloorKind[]; inv: Bag; first: boolean; v: number; up?: Bag }[]; carriers: { home: number; bike: boolean; v: number }[]; order: number; got: number; riders: number; made: Bag; seq: number }
const FAR = 65535, newWork = (): Work => ({ p: 0, on: false, st: 1, miss: null })
/** 每層樓的原料存放上限 */
export const inCap = (k: Craft, q: number) => Math.max(8, Math.ceil(DEFS[k].rate * q * 0.4))
const outCap = (k: Craft) => Math.max(6, Math.ceil(DEFS[k].rate * 0.7))

export class Sim {
  tick = 0; road = new Uint8Array(AREA); occ = new Int32Array(AREA); blds = new Map<number, Bld>(); carriers: Carrier[] = []; order = 0; got = 0; riders = 0; made = bag(); cabins = 0; lines: Line[] = []; ev: Ev[] = []
  topo = 0; private seq = 1; private cseq = 1; private hist = ITEMS.map(() => new Uint16Array(12)); private fields = new Map<number, Uint16Array>(); private crowd = new Uint8Array(AREA); private undoL: (() => string | null)[] = []; private undoing = false
  static fresh(): Sim {
    const s = new Sim(); s.add('hall', HALL.x, HALL.y); s.hall.inv.ingot = 10; s.hall.inv.tube = 6
    for (let x = 9; x < 15; x++) s.road[idx(x, 19)] = 1; for (let x = 25; x < N; x++) s.road[idx(x, 19)] = 1
    s.add('house', 12, 20); s.add('house', 26, 20); s.add('house', 26, 17); for (const b of s.blds.values()) if (b.kind === 'house') { s.spawn(b.id); s.spawn(b.id) } s.undoL = []; s.touch(); return s
  }
  get hall(): Bld { return this.blds.get(1)! }
  get stock(): Bag { return this.hall.inv }
  touch() { this.topo++; this.fields.clear() }

  // ---------- 建造 ----------
  canPlace(k: Kind, x: number, y: number): string | null {
    const d = DEFS[k], n = d.size; let soil = 0; for (let j = y; j < y + n; j++) for (let i = x; i < x + n; i++) { if (!inside(i, j)) return i < 0 && i > -10 ? '河谷上不能蓋' : '超出這個街區'; if (inMt(i, j) && this.order < OPEN_MT) return '先修好登山纜車，才能到礦山蓋東西'; const q = idx(i, j); if (FIX[q]) return '廣場上不能蓋'; if (this.occ[q]) return '這裡已經有建築'; if (this.road[q]) return '這裡是街道'; if (d.soil && SOIL[q] === d.soil) soil++ }
    if (d.soil && soil < 5) return d.soil === 1 ? '鐵礦場要蓋在灰色礦地上' : d.soil === 2 ? '膠園要蓋在褐色沃土上' : '銅礦場要蓋在橘色銅礦地上'
    if (k === 'house' && this.stock.ingot < HOUSE_INGOTS) return `民宅需要 ${HOUSE_INGOTS} 個鐵錠，鎮公所有 ${this.stock.ingot} 個`
    if (k === 'station') { if (this.order < OPEN_MT) return '先修好登山纜車，才能蓋纜車站'; if (this.stations(side(x)).length >= MAXS) return `這一側最多 ${MAXS} 座纜車站`; if (this.stock.tube < STATION_TUBES) return `纜車站需要 ${STATION_TUBES} 根鋼管，鎮公所有 ${this.stock.tube} 根` }
    return null
  }
  private add(k: Kind, x: number, y: number, id = this.seq++): Bld {
    const n = DEFS[k].size, b: Bld = { id, kind: k, x, y, n, floors: [k as FloorKind], work: [newWork()], inv: bag(), res: bag(), inc: bag(), last: bag(), door: 0, first: false, v: (x * 7 + y * 3) & 3, up: bag(), want: bag() }
    this.blds.set(id, b); this.mark(b, id); return b
  }
  private mark(b: Bld, v: number) { for (let j = b.y; j < b.y + b.n; j++) for (let i = b.x; i < b.x + b.n; i++) this.occ[idx(i, j)] = v; this.touch() }
  private spawn(home: number, bike = false, v = this.cseq % 4) { const b = this.blds.get(home)!, t = this.access(b)[0] ?? -1; this.carriers.push({ id: this.cseq++, home, bike, a: t, b: t, p: 0, d: 0, st: 'idle', src: 0, dst: 0, item: 'ore', n: 0, t0n: 0, t: 0, wait: false, v }) }
  private push(f: () => string | null) { if (!this.undoing) { this.undoL.push(f); if (this.undoL.length > 60) this.undoL.shift() } }
  get canUndo() { return this.undoL.length > 0 }
  undo(): string | null { const f = this.undoL.pop(); if (!f) return '沒有可以復原的動作'; this.undoing = true; const e = f(); this.undoing = false; return e }
  place(k: Kind, x: number, y: number): string | null {
    const e = this.canPlace(k, x, y); if (e) return e; if (k === 'house') this.stock.ingot -= HOUSE_INGOTS; if (k === 'station') this.stock.tube -= STATION_TUBES
    const b = this.add(k, x, y); if (k === 'house') { this.spawn(b.id); this.spawn(b.id) } this.wire(); this.push(() => this.remove(b.id)); return null
  }
  canFloor(b: Bld, k: FloorKind): string | null {
    if (b.kind === 'hall' || b.kind === 'station') return `${DEFS[b.kind].name}不能加高`; if (b.floors.length >= MAXF) return `這一版最高 ${MAXF} 層`
    if (b.kind === 'house' ? k !== 'house' : !upper(b.kind).includes(k as Craft)) return `${DEFS[b.kind].name}樓上放不下${DEFS[k].name}`
    return this.stock.tube < FLOOR_TUBES ? `加一層需要 ${FLOOR_TUBES} 根鋼管，鎮公所有 ${this.stock.tube} 根` : null
  }
  addFloor(id: number, k: FloorKind): string | null {
    const b = this.blds.get(id); if (!b) return '找不到這棟建築'; const e = this.canFloor(b, k); if (e) return e
    this.stock.tube -= FLOOR_TUBES; b.floors.push(k); b.work.push(newWork()); this.topo++; if (k === 'house') { this.spawn(id); this.spawn(id) } this.push(() => this.dropFloor(id)); return null
  }
  dropFloor(id: number): string | null {
    const b = this.blds.get(id); if (!b || b.floors.length < 2) return '沒有可以拆的樓層'; b.floors.pop(); b.work.pop(); this.stock.tube += FLOOR_TUBES; this.topo++
    if (b.kind === 'house') { const L = this.carriers.filter((c) => c.home === id).slice(-2); for (const c of L) this.fire(c) } return null
  }
  private fire(c: Carrier) { this.cancel(c); this.carriers = this.carriers.filter((q) => q !== c) }
  remove(id: number): string | null {
    const b = this.blds.get(id); if (!b) return '找不到這棟建築'; if (b.kind === 'hall') return '鎮公所不能拆'
    if (b.kind === 'house' && this.carriers.length - b.floors.length * 2 < 2) return '至少要留一戶送貨員'
    for (const c of [...this.carriers]) if (c.home === id) this.fire(c); else if (c.src === id || c.dst === id) this.cancel(c)
    this.stock.tube += (b.floors.length - 1) * FLOOR_TUBES; if (b.kind === 'house') this.stock.ingot += HOUSE_INGOTS; if (b.kind === 'station') this.stock.tube += STATION_TUBES
    this.blds.delete(id); this.mark(b, 0); this.wire()
    this.push(() => { const e = this.canPlace(b.kind, b.x, b.y); if (e) return e; const t = (b.floors.length - 1) * FLOOR_TUBES + (b.kind === 'station' ? STATION_TUBES : 0); if (this.stock.tube < t) return `復原需要 ${t} 根鋼管`; this.stock.tube -= t; if (b.kind === 'house') this.stock.ingot -= HOUSE_INGOTS; b.res = bag(); b.inc = bag(); b.door = 0; this.blds.set(id, b); this.mark(b, id); this.wire(); if (b.kind === 'house') for (let i = 0; i < b.floors.length * 2; i++) this.spawn(id); return null })
    return null
  }
  walk(i: number) { return this.road[i] === 1 || FIX[i] === 1 }
  addRoad(L: number[]): string | null { const M = L.filter((i) => !this.road[i] && !this.occ[i] && !FIX[i] && (this.order >= OPEN_MT || xOf(i) >= 0)); if (!M.length) return null; for (const i of M) this.road[i] = 1; this.touch(); this.push(() => { this.delRoad(M); return null }); return null }
  delRoad(L: number[]): number { const M = L.filter((i) => this.road[i]); if (!M.length) return 0; for (const i of M) this.road[i] = 0; this.touch(); for (const c of this.carriers) if (c.a >= 0 && (!this.walk(c.a) || !this.walk(c.b))) { this.cancel(c); this.toHome(c) } this.push(() => this.addRoad(M)); return M.length }
  /** 規劃街道：少轉彎、繞開建築，沿用舊路最便宜。可以從建築拉到建築 */
  plan(a: number, b: number): number[] | null {
    const free = (i: number) => !this.occ[i] && FIX[i] !== 2, A = this.blds.get(this.occ[a]!), B = this.blds.get(this.occ[b]!)
    const st = A ? this.ring(A).filter(free) : free(a) ? [a] : [], en = new Set(B ? this.ring(B).filter(free) : free(b) ? [b] : []); if (!st.length || !en.size) return null
    const D = new Int32Array(AREA * 4).fill(1 << 29), P = new Int32Array(AREA * 4).fill(-1), Q: number[][] = []; const put = (k: number, c: number, p: number) => { if (c < D[k]!) { D[k] = c; P[k] = p; (Q[c] ??= []).push(k) } }
    const ax = A ? A.x + A.n / 2 : xOf(a), ay = A ? A.y + A.n / 2 : yOf(a), bx = xOf(b), by = yOf(b), first = Math.abs(bx - ax) >= Math.abs(by - ay) ? 0 : 1
    for (const i of st) for (let d = 0; d < 4; d++) put(i * 4 + d, (this.walk(i) ? 0 : 8) + (d % 2 === first ? 0 : 1) + (A ? Math.round(Math.abs(xOf(i) + 0.5 - ax) * Math.abs(yOf(i) + 0.5 - ay)) : 0), -1)
    for (let c = 0; c < Q.length; c++) { const q = Q[c]; if (!q) continue; for (let h = 0; h < q.length; h++) { const k = q[h]!; if (D[k] !== c) continue; const i = k >> 2, d = k & 3; if (en.has(i)) { const L: number[] = []; for (let e = k; e >= 0; e = P[e]!) if (L[L.length - 1] !== e >> 2) L.push(e >> 2); return L.reverse() } const x = xOf(i), y = yOf(i); for (let e = 0; e < 4; e++) { if (e === (d + 2) % 4) continue; const u = x + DX[e]!, v = y + DY[e]!; if (!inside(u, v)) continue; const j = idx(u, v); if (!free(j)) continue; put(j * 4 + e, c + (this.walk(j) ? 5 : 10) + (e === d ? 0 : 14), k) } } }
    return null
  }

  // ---------- 街道與距離 ----------
  ring(b: Bld): number[] { const L: number[] = []; for (let k = 0; k < b.n; k++) for (const [x, y] of [[b.x + k, b.y - 1], [b.x + b.n, b.y + k], [b.x + k, b.y + b.n], [b.x - 1, b.y + k]] as const) if (inside(x, y)) L.push(idx(x, y)); return L }
  access(b: Bld): number[] { return this.ring(b).filter((i) => this.walk(i)) }
  field(id: number): Uint16Array {
    const c = this.fields.get(id); if (c) return c; const f = new Uint16Array(AREA).fill(FAR), b = this.blds.get(id); const q: number[] = []; if (b) for (const i of this.access(b)) { f[i] = 0; q.push(i) }
    for (let h = 0; h < q.length; h++) { const i = q[h]!, x = xOf(i), y = yOf(i); for (let d = 0; d < 4; d++) { const u = x + DX[d]!, v = y + DY[d]!; if (!inside(u, v)) continue; const j = idx(u, v); if (f[j] === FAR && this.walk(j)) { f[j] = f[i]! + 1; q.push(j) } } }
    this.fields.set(id, f); return f
  }
  dist(a: Bld, b: Bld): number { const f = this.field(b.id); let m = FAR; for (const i of this.access(a)) m = Math.min(m, f[i]!); return m }
  /** 有街道可以走到鎮公所 */
  linked(b: Bld): boolean { if (this.dist(b, this.hall) < FAR) return true; const m = side(b.x); return this.lines.some((l) => { const s = this.blds.get(m ? l.b : l.a)!, o = this.blds.get(m ? l.a : l.b)!; return (s === b || this.touch2(s, b)) && (m ? this.touch2(o, this.hall) : false) }) }
  /** 走得到或緊貼著 */
  touch2(a: Bld, b: Bld) { return this.dist(a, b) < FAR || this.near(a).includes(b) }
  near(b: Bld): Bld[] { const s = new Set<number>(); for (const i of this.ring(b)) if (this.occ[i]) s.add(this.occ[i]!); return [...s].map((i) => this.blds.get(i)!).filter(Boolean) }

  // ---------- 供需 ----------
  makes(b: Bld, it: Item) { return b.floors.some((k) => DEFS[k].out === it) }
  cap(b: Bld, it: Item): number { let c = 0; for (const k of b.floors) for (const [i, q] of DEFS[k].in) if (i === it) c += inCap(k as Craft, q); return c }
  /** 還想要幾個（扣掉路上的） */
  need(b: Bld, it: Item): number {
    if (b.kind === 'hall') { const o = ORDERS[this.order], want = o?.item === it ? o.n - this.got : 0, keep = it === 'ingot' ? 40 : it === 'tube' ? 36 : it === 'bike' ? 8 : it === 'cabin' ? Math.max(0, this.lines.length * (MAX_CABS - FREE_CABS) - this.cabins) : 0; return Math.max(0, want + Math.max(0, keep - b.inv[it]) - b.inc[it]) }
    if (b.kind === 'station') return Math.max(0, Math.min(DOCK, b.want[it]) - b.up[it] - b.inc[it])
    const c = this.cap(b, it); return c ? Math.max(0, (this.makes(b, it) ? c >> 1 : c) - b.inv[it] - b.inc[it]) : 0
  }
  extra(b: Bld, it: Item): number { return b.kind === 'station' ? Math.max(0, b.inv[it] - b.res[it]) : b.kind === 'hall' || !this.makes(b, it) ? 0 : Math.max(0, b.inv[it] - b.res[it] - this.cap(b, it)) }
  rate(it: Item): number { return this.hist[ITEMS.indexOf(it)]!.reduce((a, b) => a + b, 0) }
  private receive(b: Bld, it: Item, n: number) {
    if (b.kind === 'station') { b.up[it] += n; return } if (b.kind !== 'hall') { b.inv[it] += n; return } this.ev.push({ t: 'got', item: it, n }); const o = ORDERS[this.order]
    if (it === 'bike') for (let k = 0; k < n; k++) { const c = this.carriers.find((q) => !q.bike); if (c) { c.bike = true; this.ev.push({ t: 'bike', c: c.id }) } else this.riders++ }
    if (it === 'cabin') { this.cabins += n; this.ev.push({ t: 'cab', line: 0 }) } const vis = it === 'bike' || it === 'cabin'
    if (o?.item === it) { const u = Math.min(n, o.n - this.got); this.got += u; if (!vis) b.inv[it] += n - u; if (this.got >= o.n) this.finish() } else if (!vis) b.inv[it] += n
  }
  private finish() { this.ev.push({ t: 'order', i: this.order }); this.order++; this.got = 0; if (this.order === 1) { this.spawn(1); this.spawn(1) } }

  // ---------- 每步 ----------
  step() {
    this.tick++; if (this.tick % (5 * TPS) === 0) { const k = (this.tick / (5 * TPS)) % 12; for (const h of this.hist) h[k] = 0 }
    for (const b of this.blds.values()) if (b.kind !== 'house' && b.kind !== 'hall' && b.kind !== 'station') this.work(b)
    if (this.lines.length) { if (this.tick % 10 === 0) this.wants(); this.cable() }
    if (this.tick % 6 === 0) this.walls()
    this.crowd.fill(0); for (const c of this.carriers) if (c.a >= 0 && c.st !== 'idle') this.crowd[c.b]!++
    for (const c of this.carriers) this.move(c)
  }
  private work(b: Bld) {
    for (let f = 0; f < b.floors.length; f++) {
      const k = b.floors[f] as Craft, d = DEFS[k], w = b.work[f]!, out = d.out!
      if (!w.on) {
        const cnt = b.floors.filter((q) => q === k).length; if (b.inv[out] - this.cap(b, out) >= outCap(k) * cnt) { w.st = 2; w.miss = null; continue }
        const m = d.in.find(([i, q]) => b.inv[i] < q); if (m) { w.st = 1; w.miss = m[0]; continue } for (const [i, q] of d.in) b.inv[i] -= q; w.on = true; w.st = 0; w.miss = null
      }
      w.p += (d.rate * this.power) / 60 / TPS; if (w.p >= 1) { w.p = 0; w.on = false; b.inv[out]++; this.made[out]++; this.hist[ITEMS.indexOf(out)]![Math.floor(this.tick / (5 * TPS)) % 12]!++ }
    }
  }
  private walls() {
    for (const a of this.blds.values()) { if (a.kind === 'house' || a.kind === 'hall') continue; const L = this.near(a); if (!L.length) continue
      for (const it of ITEMS) { if (this.extra(a, it) < 1) continue; let best: Bld | null = null, bs = 0; for (const b of L) { if (a.kind === 'station' && b.kind === 'station') continue; const n = this.need(b, it); if (!n) continue; const s = (b.first ? 100 : 0) + (b.kind === 'hall' ? 0.1 : b.kind === 'station' ? 0.5 : 1 + n / this.cap(b, it)); if (s > bs) { bs = s; best = b } } if (best) { a.inv[it]--; this.receive(best, it, 1); this.ev.push({ t: 'wall', a: a.id, b: best.id, item: it }) } } }
  }

  // ---------- 纜車 ----------
  get power() { return this.order >= POWERED ? POWER : 1 }
  stations(m: number) { return [...this.blds.values()].filter((b) => b.kind === 'station' && side(b.x) === m) }
  lineOf(id: number) { return this.lines.find((l) => l.a === id || l.b === id) }
  /** 兩岸還沒配對的纜車站依建造順序接成一條線 */
  private wire() {
    this.lines = this.lines.filter((l) => this.blds.has(l.a) && this.blds.has(l.b)); const free = (m: number) => this.stations(m).filter((b) => !this.lineOf(b.id)), A = free(0), B = free(1)
    for (let k = 0; k < Math.min(A.length, B.length); k++) { const a = A[k]!, b = B[k]!; this.lines.push({ a: a.id, b: b.id, len: Math.hypot(a.x - b.x, a.y - b.y), cabs: [] }) } for (const b of this.blds.values()) if (b.kind === 'station' && !this.lineOf(b.id)) b.want = bag()
  }
  /** 每條線該掛幾節車廂 */
  quota(k: number) { const n = this.lines.length; return Math.min(MAX_CABS, FREE_CABS + Math.floor(this.cabins / n) + (k < this.cabins % n ? 1 : 0)) }
  private wants() {
    for (const l of this.lines) for (const [s, o] of [[l.a, l.b], [l.b, l.a]] as const) {
      const S = this.blds.get(s)!, O = this.blds.get(o)!, w = bag(), fly = bag(); for (const c of l.cabs) if (c.n && (c.p < 0.5) === (s === l.a)) fly[c.item] += c.n
      for (const t of this.blds.values()) if (t.kind !== 'house' && t.kind !== 'station' && side(t.x) === side(O.x) && this.touch2(O, t)) for (const it of ITEMS) w[it] += this.need(t, it)
      for (const it of ITEMS) w[it] = Math.max(0, w[it] - fly[it] - (O.inv[it] - O.res[it])); S.want = w
    }
  }
  private cable() {
    this.lines.forEach((l, k) => {
      const want = this.quota(k), L = l.cabs; if (L.length < want && !L.some((c) => c.p < 0.06 || c.p > 0.98)) { L.push({ id: this.cseq++, p: 0.001, item: 'ore', n: 0 }); L.sort((a, b) => a.p - b.p) } else if (L.length > want) { const j = L.findIndex((c) => !c.n); if (j >= 0) L.splice(j, 1) }
      const v = (CABLE * this.power) / TPS / (2 * Math.max(6, l.len)), n = L.length, old = L.map((c) => c.p)
      for (let j = 0; j < n; j++) { const c = L[j]!, gap = n > 1 ? ((old[(j + 1) % n]! - old[j]! + 1) % 1) * n : 1, p = c.p + v * Math.max(0.6, Math.min(1.25, 0.5 + gap / 2)); if (c.p < 0.5 && p >= 0.5) this.dock(c, l.b); if (p >= 1) this.dock(c, l.a); c.p = p % 1 } L.sort((a, b) => a.p - b.p)
    })
  }
  private dock(c: Cab, id: number) { const b = this.blds.get(id)!; if (c.n) { b.inv[c.item] += c.n; c.n = 0 } let m: Item | null = null; for (const it of ITEMS) if (b.up[it] > (m ? b.up[m] : 0)) m = it; if (m) { c.item = m; c.n = Math.min(CAB, b.up[m]); b.up[m] -= c.n } }

  // ---------- 送貨員 ----------
  private cancel(c: Carrier) {
    const s = this.blds.get(c.src), d = this.blds.get(c.dst); for (const b of [s, d]) if (b?.door === c.id) b.door = 0
    if (c.st === 'src' || c.st === 'load') { if (s) s.res[c.item] -= c.t0n; if (d) d.inc[c.item] -= c.t0n } else if (c.st === 'dst' || c.st === 'unload') { if (d) d.inc[c.item] -= c.n; if (s && c.n) s.inv[c.item] += c.n }
    c.n = 0; c.t0n = 0; c.st = 'idle'; c.src = c.dst = 0; c.wait = false
  }
  private toHome(c: Carrier) { const b = this.blds.get(c.home), t = b ? this.access(b)[0] : undefined; c.a = c.b = t ?? -1; c.p = 0 }
  private job(c: Carrier): boolean {
    let bs = 0, S: Bld | null = null, T: Bld | null = null, I: Item = 'ore', A = 0
    for (const s of this.blds.values()) {
      if (s.kind === 'hall' || s.kind === 'house') continue; const d1 = this.field(s.id)[c.b]!; if (d1 === FAR) continue
      for (const it of ITEMS) {
        const e = this.extra(s, it); if (e < 1) continue
        for (const t of this.blds.values()) {
          if (t === s || t.kind === 'house' || (s.kind === 'station' && t.kind === 'station')) continue; const n = this.need(t, it); if (!n) continue; const q = Math.min(LOAD, e, n); if (e < Math.min(LOAD, n) && it !== 'bike' && this.tick - s.last[it] < 12 * TPS) continue
          const d2 = this.dist(s, t); if (d2 > 60) continue; const o = ORDERS[this.order]?.item === it && ORDERS[this.order]!.n - this.got - t.inc[it] > 0
          const pr = (t.kind === 'hall' ? (it === 'bike' ? 2.2 : o ? 1.5 : t.inv[it] + t.inc[it] < (it === 'tube' ? FLOOR_TUBES * 2 : HOUSE_INGOTS) ? 1.7 : 0.45) : t.kind === 'station' ? 1.4 : 1 + 1.5 * (1 - (t.inv[it] + t.inc[it]) / this.cap(t, it))) * (t.first ? 3 : 1), sc = (pr * q) / (d1 + d2 + 12); if (sc > bs) { bs = sc; S = s; T = t; I = it; A = q }
        }
      }
    }
    if (!S || !T) return false; S.res[I] += A; T.inc[I] += A; S.last[I] = this.tick; c.src = S.id; c.dst = T.id; c.item = I; c.t0n = A; c.n = 0; c.st = 'src'; return true
  }
  speed(c: Carrier) { const n = this.crowd[c.b]!; return (c.bike ? RIDE : WALK) * (this.order > 2 ? 1.25 : 1) * (n > 2 ? Math.max(0.4, 2 / n) : 1) }
  private move(c: Carrier) {
    if (c.a < 0) { if ((this.tick + c.id) % 20 === 0) this.toHome(c); return }
    if (c.st === 'idle' || c.st === 'home') { if ((this.tick + c.id) % 8 === 0) { if (!this.job(c) && c.st === 'idle' && this.blds.has(c.home) && this.field(c.home)[c.b]! > 0 && this.field(c.home)[c.b]! < FAR) c.st = 'home' } if (c.st === 'idle') return }
    if (c.st === 'load' || c.st === 'unload') { if (--c.t > 0) return; const s = this.blds.get(c.src)!, d = this.blds.get(c.dst)!; if (c.st === 'load') { s.door = 0; c.n = c.t0n; s.inv[c.item] -= c.n; s.res[c.item] -= c.n; c.st = 'dst' } else { d.door = 0; d.inc[c.item] -= c.n; const n = c.n; c.n = 0; c.t0n = 0; c.st = 'idle'; this.receive(d, c.item, n) } return }
    const goal = c.st === 'src' ? c.src : c.st === 'dst' ? c.dst : c.home, f = this.field(goal); if (f[c.b] === FAR) { this.cancel(c); if (!this.walk(c.b)) this.toHome(c); return }
    c.wait = false
    if (c.a !== c.b) { c.p += this.speed(c) / TPS; if (c.p < 1) return; c.p -= 1; c.a = c.b }
    if (f[c.a] === 0) { c.p = 0; if (c.st === 'home') { c.st = 'idle'; return } const b = this.blds.get(goal)!; if (b.door) { c.wait = true; return } b.door = c.id; c.t = Math.round(LOAD_SEC * TPS); c.st = c.st === 'src' ? 'load' : 'unload'; return }
    const x = xOf(c.a), y = yOf(c.a); let nb = -1, nd = c.d; for (const e of [c.d, (c.d + 1) % 4, (c.d + 3) % 4, (c.d + 2) % 4]) { const u = x + DX[e]!, v = y + DY[e]!; if (inside(u, v) && f[idx(u, v)]! < f[c.a]!) { nb = idx(u, v); nd = e; break } } if (nb < 0) return; c.b = nb; c.d = nd
  }

  // ---------- 存檔 ----------
  save(): Save {
    return { ver: 2, cabins: this.cabins, lines: this.lines.map((l) => [l.a, l.b]), tick: this.tick, road: [...this.road.keys()].filter((i) => this.road[i]), order: this.order, got: this.got, riders: this.riders, made: { ...this.made }, seq: this.seq, carriers: this.carriers.map((c) => ({ home: c.home, bike: c.bike, v: c.v })),
      blds: [...this.blds.values()].map((b) => { const inv = { ...b.inv }; for (const c of this.carriers) if (c.src === b.id && c.n) inv[c.item] += c.n; for (let f = 0; f < b.floors.length; f++) if (b.work[f]!.on) for (const [i, q] of DEFS[b.floors[f]!].in) inv[i] += q; const up = { ...b.up }; for (const l of this.lines) for (const c of l.cabs) if (c.n && (c.p < 0.5 ? l.a : l.b) === b.id) up[c.item] += c.n; return { id: b.id, kind: b.kind, up, x: b.x, y: b.y, floors: [...b.floors], inv, first: b.first, v: b.v } }) }
  }
  static load(o: Save): Sim {
    if ((o?.ver !== 1 && o?.ver !== 2) || !Array.isArray(o.blds) || o.blds[0]?.kind !== 'hall') throw new Error('版本不符'); const s = new Sim(); for (const q of o.road) { const i = o.ver === 1 ? idx(q % N, (q / N) | 0) : q; if (inside(xOf(i), yOf(i))) s.road[i] = 1 }
    for (const q of o.blds) { if (!DEFS[q.kind]) throw new Error('不認得的建築'); const b = s.add(q.kind, q.x, q.y, q.id); b.floors = q.floors.slice(0, MAXF); b.work = b.floors.map(newWork); b.inv = { ...bag(), ...q.inv }; b.up = { ...bag(), ...q.up }; b.first = q.first; b.v = q.v }
    s.cabins = o.cabins ?? 0; for (const [a, b] of o.lines ?? []) { const A = s.blds.get(a), B = s.blds.get(b); if (A?.kind === 'station' && B?.kind === 'station') s.lines.push({ a, b, len: Math.hypot(A.x - B.x, A.y - B.y), cabs: [] }) } s.wire(); s.seq = o.seq; s.tick = o.tick; s.order = o.order; s.got = o.got; s.riders = o.riders; s.made = { ...bag(), ...o.made }; s.touch(); for (const c of o.carriers) if (s.blds.has(c.home)) s.spawn(c.home, c.bike, c.v); return s
  }
  why(w: Work) { return w.st === 0 ? '運作中' : w.st === 2 ? '成品堆滿，沒人來搬' : w.miss ? `缺${INAME[w.miss]}` : '準備中' }
}
