import 'pixi.js/unsafe-eval'
import { Application, Container, Graphics, type ImageSource, Sprite, Text, Texture } from 'pixi.js'
import { t as tr } from '../i18n'
import { DEFS, DX, DY, type Craft, type Item, type Kind } from '../sim/data'
import { AREA, FIX, FOUNT, MT, N, OX, PLAZA, SOIL, TREES, idx, inMt, inside, xOf, yOf } from '../sim/map'
import { OPEN_MT, POWERED } from '../sim/orders'
import type { Bld, Ev, FloorKind, Sim } from '../sim/sim'
import { A, bubbleTex, cloudTex, load, loadAll, softTex, type Spr } from './assets'

export const HX = 32, HY = 16, HZ = 39.2, FH = 0.92
export const MAXZ = 2
/** 礦山高地的高度；整張底圖的大小與左上角（世界座標） */
export const HILL = 3
const elev = (x: number) => (x < -8.6 ? HILL : 0)
const GW = 5120, GH = 2880, GX = -1920, GY = -1800
/** 纜繩高度：站內、小鎮側支柱、礦山側支柱（都從 z=0 算起） */
const CZ = 2.35, PYA = 5.2, PYB = HILL + 3, PXA = -0.45, PXB = -8.95
const WALKF = 170
/** 各種屋頂的煙囪口：離屋子中心的位移和離屋簷的高度 */
const CHIM: Record<string, [number, number, number][]> = { smelt: [[-0.8, 0.68, 2.1], [0.05, 0.68, 1.65]], h0: [[-0.57, 0.22, 1.35]], h1: [[-0.42, 0.3, 1.28]], h2: [[0.42, 0.35, 1.31]], h3: [[-0.35, 0.35, 1.24]], gear: [[-0.57, 0.22, 1.35]], tire: [[-0.57, 0.22, 1.35]], bike: [[-0.87, 0.22, 1.66]] }
/** 兩條河的中心線（格座標） */
const RIVER = [(y: number) => 48 + 1.7 * Math.sin((y - 20.5) / 7), (y: number) => -3.9 - 0.9 * Math.sin((y - 20.5) / 6 + 1)]
export type Ghost = { k: 'bld'; kind: Kind; x: number; y: number; ok: boolean } | { k: 'road'; path: number[]; ok: boolean } | { k: 'rect'; x0: number; y0: number; x1: number; y1: number } | null
const topOf = (k: Kind, f: number) => (k === 'station' ? 3.9 : k === 'mine' || k === 'copper' ? 2.6 + 0.75 * (f - 1) : k === 'rubber' ? 1.1 + 1.22 * (f - 1) : k === 'hall' ? 5 : 0.1 + f * FH + (k === 'smelt' ? 0.9 : 0.65))
interface BV { c: Container; sh: Sprite | null; key: string; pop: number; bub: Container | null; bk: string; puff: number; glow: Sprite; bad: number; drop: number }
interface Tile { x: number; y: number; w: number; h: number; s: Sprite | null; src: ImageSource | null; on: boolean }
interface LV { key: string; g: Graphics; cabs: Map<number, { c: Container; it: Sprite; sh: Sprite }>; roofs: Sprite[]; py: Sprite[]; pts: [number, number, number][]; pre: number[]; len: number }
interface CV { c: Container; body: Sprite; it: Sprite; x: number; y: number; t: number }
interface Walk { s: Sprite; a: number; b: number; p: number; d: number; v: number; ride: boolean; o: number; stop: number; k: number }

export class Scene {
  app = new Application(); spr!: Record<string, Spr>; sim!: Sim
  cam = { x: 1280, y: 0, z: 1 }; private t = 0; private moved = true; private topo = -1; private stage = -1; lowMotion = false; night = 0; dayT = 0
  private world = new Container(); private ground = new Container(); private roadG = new Graphics(); private gridG = new Graphics(); private shL = new Container(); private objs = new Container({ sortableChildren: true }); private fx = new Container(); private over = new Graphics(); private linkL = new Container(); private ghostL = new Container(); private bubL = new Container(); private clouds = new Container()
  private dark = new Graphics(); private glowW = new Container(); private lampGlow = new Container(); private bldGlow = new Container()
  private bv = new Map<number, BV>(); private cv = new Map<number, CV>(); private walks: Walk[] = []; private trees: { s: Sprite; i: number }[] = []; private lamps = new Container(); private deco: Sprite[] = []; private spin!: Sprite; private puffs: { s: Sprite; life: number; vx: number; vy: number; k: number; r: number }[] = []; private hops: { s: Sprite; a: [number, number]; b: [number, number]; t: number }[] = []
  private links = new Map<string, number>(); private soft!: Texture; private warm!: Texture; private bubT: Texture[] = []; private sel = 0; private linkAt = 0; private bubAt = 0; private flags = new Graphics()
  private tiles: Tile[] = []; private lv = new Map<number, LV>(); private airS = new Container(); private airC = new Container(); private airR = new Container(); private mist = new Container(); private balloons: Sprite[] = []
  private pets: Walk[] = []; private jets: Sprite[] = []; private shine: { s: Sprite; o: number }[] = []; private birds: { s: Sprite[]; x: number; y: number; vx: number; vy: number; wait: number }[] = []; private wing!: Texture; private live = new Container(); private hintL = new Container(); private hintG = new Graphics()
  onFrame: (dt: number) => void = () => {}; onView: () => void = () => {}

  async init(el: HTMLElement, sim: Sim, prog: (p: number) => void) {
    this.sim = sim; await this.app.init({ resizeTo: el, background: 0x7db354, antialias: true, autoDensity: true, resolution: Math.min(2, window.devicePixelRatio || 1), preference: 'webgl', powerPreference: 'high-performance' })
    el.appendChild(this.app.canvas); this.app.stage.eventMode = 'none'; const L = await loadAll(prog); this.spr = L.spr
    const g = new Sprite(new Texture({ source: L.g })); g.setSize(GW, GH); this.ground.addChild(g); this.ground.position.set(GX, GY); const k = GW / A.gw
    for (let y = 0; y < A.gh; y += A.gc) for (let x = 0; x < A.gw; x += A.gc) this.tiles.push({ x: Math.max(0, x - 1) * k, y: Math.max(0, y - 1) * k, w: A.gc * k, h: A.gc * k, s: null, src: null, on: false })
    this.soft = softTex('255,255,255'); this.warm = softTex('255,196,96'); this.bubT = [bubbleTex(0), bubbleTex(1), bubbleTex(2)]
    this.world.addChild(this.ground, this.live, this.roadG, this.hintL, this.gridG, this.shL, this.airS, this.objs, this.flags, this.airC, this.airR, this.fx, this.mist, this.clouds, this.over, this.linkL, this.ghostL, this.bubL); this.glowW.addChild(this.lampGlow, this.bldGlow); this.dark.blendMode = 'multiply'; this.glowW.blendMode = 'add'; this.world.removeChild(this.bubL); this.app.stage.addChild(this.world, this.dark, this.glowW, this.bubL)
    for (const t of TREES) { const i = idx(t.x, t.y), n = t.k === 'o' ? `rock_${t.v % 3}` : t.k === 'f' ? `sap_${t.v % 3}` : t.k === 'c' ? `crock_${t.v % 3}` : t.k === 'p' ? `${['t_pine', 't_pine', 't_leaf2'][t.v % 3]}_${t.v % 3}` : `${['t_leaf1', 't_leaf3', 't_pink', 't_leaf2', 't_leaf1', 't_pine'][t.v % 6]}_${t.v % 3}`; if (this.spr[n]) { const s = this.mk(n, t.x + 0.5 + t.dx, t.y + 0.5 + t.dy); this.objs.addChild(s); this.trees.push({ s, i }) } }
    const F = FOUNT.x + 1, G = FOUNT.y + 1; this.objs.addChild(this.mk('fount', F, G)); this.spin = this.mk('spin_0', F, G); this.spin.zIndex += 0.1; this.objs.addChild(this.spin)
    for (const [x, y, s] of [[16.6, 21.55, 1], [23.4, 21.55, 1], [16.6, 16.45, 1], [23.4, 16.45, 1]] as const) { const b = this.mk('bench', x, y); b.scale.x *= s; this.objs.addChild(b) }
    this.lamps = new Container(); const ct = cloudTex(); for (let q = 0; q < 6; q++) { const s = new Sprite(ct); s.anchor.set(0.5); s.scale.set(3 + (q % 3)); s.alpha = 0.26; s.position.set(-1700 + q * 800, -1500 + ((q * 733) % 2300)); this.clouds.addChild(s) }
    for (let q = 0; q < 46; q++) { const s = new Sprite(this.soft), a = q % 8, b = Math.floor(q / 8), [u, v] = this.px(MT.x0 - 3 + a * 4.2 + (b % 2) * 2, MT.y0 - 2 + b * 5.6, 0.6); s.anchor.set(0.5); s.position.set(u, v); s.scale.set(9 + (q % 3), 5.4 + (q % 2)); s.tint = 0xf2f7f8; s.alpha = 0.72; this.mist.addChild(s) }
    for (let q = 0; q < 3; q++) { const s = this.mk(`balloon_${q}`, 0, 0); s.visible = false; this.mist.addChild(s); this.balloons.push(s) }
    this.hintL.addChild(this.hintG); this.lively()
    this.app.ticker.add((tk) => this.frame(Math.min(100, tk.deltaMS))); this.app.renderer.on('resize', () => { this.pan(0, 0) })
  }
  reset(sim: Sim) { this.sim = sim; for (const b of this.bv.values()) this.kill(b); this.bv.clear(); for (const c of this.cv.values()) c.c.destroy({ children: true }); this.cv.clear(); for (const l of this.lv.values()) this.unline(l); this.lv.clear(); for (const q of this.mist.children) q.alpha = 0.72;  this.links.clear(); this.topo = this.stage = -1; this.sel = 0; for (const w of [...this.walks, ...this.pets]) w.s.destroy(); this.walks = []; this.pets = [] }
  private kill(b: BV) { b.c.destroy({ children: true }); b.sh?.destroy(); b.bub?.destroy({ children: true }); b.glow.destroy() }
  private mk(n: string, x: number, y: number, z = 0) { const a = this.spr[n]!, s = new Sprite(a.t); s.anchor.set(a.ax, a.ay); s.scale.set(0.5); const [u, v] = this.px(x, y, z); s.position.set(u, v); s.zIndex = x - y; return s }
  get w() { return this.app.screen.width } get h() { return this.app.screen.height }
  /** 地面座標轉畫面座標；礦山側自動墊高 */
  px(x: number, y: number, z = 0): [number, number] { return this.raw(x, y, z + elev(x)) }
  private raw(x: number, y: number, z: number): [number, number] { return [(x + y) * HX, (x - y) * HY - z * HZ] }
  toScreen(x: number, y: number, z = 0) { const [a, b] = this.px(x, y, z); return { x: (a - this.cam.x) * this.cam.z + this.w / 2, y: (b - this.cam.y) * this.cam.z + this.h / 2 } }
  private un(px: number, py: number, z: number): [number, number] { const a = ((px - this.w / 2) / this.cam.z + this.cam.x) / HX, b = ((py - this.h / 2) / this.cam.z + this.cam.y + z * HZ) / HY; return [(a + b) / 2, (a - b) / 2] }
  tileAt(px: number, py: number): [number, number] { const [u, v] = this.un(px, py, HILL); if (u < -8 && v > MT.y0 - 3 && v < MT.y1 + 4) return [Math.floor(u), Math.floor(v)]; const [x, y] = this.un(px, py, 0); return [Math.floor(x), Math.floor(y)] }
  pick(px: number, py: number): number { for (let z = 4.5; z >= 0; z -= 0.12) for (const h of [HILL, 0]) { const [x, y] = this.un(px, py, z + h), a = Math.floor(x), b = Math.floor(y); if (!inside(a, b) || inMt(a, b) !== h > 0) continue; const q = this.sim.blds.get(this.sim.occ[idx(a, b)]!); if (q && z <= topOf(q.kind, q.floors.length)) return q.id } return 0 }

  // ---------- 鏡頭 ----------
  get minZ() { return Math.max(0.42, this.w / GW, this.h / GH) }
  pan(dx: number, dy: number) { const c = this.cam; c.z = Math.max(c.z, this.minZ); c.x -= dx / c.z; c.y -= dy / c.z; const w = this.w / 2 / c.z, h = this.h / 2 / c.z; c.x = Math.max(GX + w, Math.min(GX + GW - w, c.x)); c.y = Math.max(GY + h, Math.min(GY + GH - h, c.y)); this.moved = true }
  zoomAt(px: number, py: number, f: number) { const c = this.cam, z = Math.max(this.minZ, Math.min(MAXZ, c.z * f)), ax = (px - this.w / 2) / c.z + c.x, ay = (py - this.h / 2) / c.z + c.y; c.z = z; c.x = ax - (px - this.w / 2) / z; c.y = ay - (py - this.h / 2) / z; this.pan(0, 0) }
  private fly: { a: [number, number, number]; b: [number, number, number]; t: number } | null = null
  /** 鏡頭帶去看一眼再回來；玩家一動手就停 */
  tour(x: number, y: number) { if (this.lowMotion) return; const [u, v] = this.px(x, y), c = this.cam, back = this.fly?.a ?? [c.x, c.y, c.z]; this.fly = { a: back as [number, number, number], b: [u, v, Math.max(c.z, 0.8)], t: 0 } }
  stay() { this.fly = null }
  private flying(dt: number) { const f = this.fly; if (!f) return; f.t += dt; const e = (q: number) => { const k = Math.max(0, Math.min(1, q)); return k * k * (3 - 2 * k) }, k = e(f.t / 900) - e((f.t - 3600) / 900), c = this.cam; c.x = f.a[0] + (f.b[0] - f.a[0]) * k; c.y = f.a[1] + (f.b[1] - f.a[1]) * k; c.z = f.a[2] + (f.b[2] - f.a[2]) * k; this.pan(0, 0); if (f.t > 4500) this.fly = null }
  private flashes: { g: Graphics; t: number }[] = []
  /** 點到空地或放不下時，格子閃一下 */
  flash(x: number, y: number, n: number, color: number) { const g = new Graphics(); this.poly(g, x, y, x + n, y + n).fill({ color, alpha: 0.35 }).stroke({ width: 3, color }); this.hintL.addChild(g); this.flashes.push({ g, t: 0 }) }
  /** 換語言後重畫地圖上的文字 */
  relabel() { for (const v of this.bv.values()) { v.bk = ''; v.bub?.destroy({ children: true }); v.bub = null } this.bubbles() }
  center(x: number, y: number, z?: number) { this.fly = null; const [a, b] = this.px(x, y); this.cam.x = a; this.cam.y = b; if (z) this.cam.z = z; this.pan(0, 0) }

  // ---------- 地圖與建築 ----------
  private rebuild() {
    const s = this.sim; this.topo = s.topo; this.stage = s.order; this.roads(); for (const t of this.trees) { const x = xOf(t.i), y = yOf(t.i), o = (a: number, b: number) => inside(a, b) && s.occ[idx(a, b)]! > 0; t.s.visible = !s.occ[t.i] && !s.road[t.i] && !o(x - 1, y) && !o(x, y + 1) && !o(x - 1, y + 1) }
    for (const [id, v] of this.bv) if (!s.blds.has(id)) { this.puffAt(v.c.x, v.c.y, 8); this.kill(v); this.bv.delete(id) }
    for (const b of s.blds.values()) {
      const key = b.floors.join(); let v = this.bv.get(b.id); if (v?.key === key) continue; const fresh = this.t > 500, grew = !!v && fresh && v.key.length < key.length; if (v) this.kill(v)
      const [cx, cy] = [b.x + b.n / 2, b.y + b.n / 2], [sx, sy] = this.px(cx, cy), c = this.body(b.kind, b.floors, b.v); c.position.set(sx, sy); c.zIndex = cx - cy; this.objs.addChild(c)
      let sh: Sprite | null = null; const n = `sh${b.n}_${b.floors.length}`; if (this.spr[n] && b.kind !== 'mine' && b.kind !== 'rubber' && b.kind !== 'copper' && b.kind !== 'station') { sh = this.mk(n, cx, cy); this.shL.addChild(sh) }
      const glow = new Sprite(this.warm); glow.anchor.set(0.5); glow.position.set(sx, sy - 14 - b.floors.length * 14); glow.scale.set(b.n * 1.5, b.n * 1.1); this.bldGlow.addChild(glow)
      v = { c, sh, key, pop: fresh ? 0 : 1, bub: null, bk: '', puff: Math.random(), glow, bad: 0, drop: grew && b.floors.length > 1 && c.children.length > 1 ? 1 : 0 }; this.bv.set(b.id, v); if (fresh) this.puffAt(sx, sy, 6)
    }
    // 路燈、市集、旗桿
    this.lamps.destroy({ children: true }); this.lamps = new Container(); for (const q of this.deco) q.destroy(); this.deco = []; this.lampGlow.removeChildren().forEach((q) => q.destroy())
    const put = (n: string, x: number, y: number) => { const q = this.mk(n, x, y); this.objs.addChild(q); this.deco.push(q) }
    const lamp = (x: number, y: number) => { put('lamp', x, y); const [a, b] = this.px(x, y, 1.15), g = new Sprite(this.warm); g.anchor.set(0.5); g.position.set(a, b); g.scale.set(lit ? 1.6 : 1.5); if (lit) g.tint = 0xfff2cf; const h = new Sprite(this.warm); h.anchor.set(0.5); h.position.set(a, b + 45); h.scale.set(lit ? 3.7 : 3.4, lit ? 1.95 : 1.8); h.alpha = 0.6; this.lampGlow.addChild(g, h) }
    const lit = s.order >= POWERED; if (s.order > 0) { for (const [x, y] of [[15.2, 16.2], [24.8, 16.2], [15.2, 21.8], [24.8, 21.8]] as const) lamp(x, y); for (let i = 0; i < AREA; i++) { if (!s.road[i]) continue; const x = xOf(i), y = yOf(i); if ((x * 2 + y * 3) % 5) continue; for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]] as const) { const j = idx(x + dx, y + dy); if (inside(x + dx, y + dy) && !s.walk(j)) { lamp(x + 0.5 + dx * 0.43, y + 0.5 + dy * 0.43); break } } } }
    // 路邊的花台、木箱、信箱、盆栽和水井；同一格的位置固定，不會每次重畫就換
    for (let i = 0; i < AREA; i++) { if (!s.road[i]) continue; const x = xOf(i), y = yOf(i), h = (x * 7 + y * 11 + 500) % 9; if (h > 3 || (x * 2 + y * 3) % 5 === 0) continue; const L = ([[0, -1], [1, 0], [0, 1], [-1, 0]] as const).filter(([dx, dy]) => { const j = idx(x + dx, y + dy); return inside(x + dx, y + dy) && !s.walk(j) && !s.occ[j] && !FIX[j] }), d = L[(x + y + 80) % (L.length || 1)]; if (d) put(`prop_${h}`, x + 0.5 + d[0] * 0.72, y + 0.5 + d[1] * 0.72) }
    if (s.order > 1) for (const [x, y] of [[15.45, 16.5], [24.55, 16.5], [15.45, 21.5], [24.55, 21.5]] as const) put('prop_3', x, y)
    if (s.order > 3) for (const [x, y] of [[18.2, 21.6], [21.8, 21.6], [18.2, 16.4], [21.8, 16.4]] as const) put('prop_0', x, y)
    if (s.order > 2) for (const [x, y, k] of [[16.4, 19.9, 0], [16.4, 18.3, 1], [22.9, 18.4, 2], [22.9, 20.0, 0]] as const) put(`stall_${k}`, x, y)
    this.flags.clear(); if (s.order > 4) { const P = [[15.3, 16.6], [24.6, 16.6], [24.6, 21.6], [15.3, 21.6]] as const; for (const [x, y] of P) put('pole', x, y); const cs = [0xdb4f3f, 0xf0ae3c, 0x2f7168, 0x4f7fa8]; const line = (a: readonly [number, number], b: readonly [number, number]) => { const n = 14; let q = this.px(...a, 2.15); for (let k = 1; k <= n; k++) { const t = k / n, r = this.px(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, 2.15 - 1.6 * t * (1 - t)); this.flags.moveTo(...q).lineTo(...r).stroke({ width: 1.2, color: 0xfff9ea }); this.flags.poly([q[0], q[1], r[0], r[1], (q[0] + r[0]) / 2, (q[1] + r[1]) / 2 + 13]).fill(cs[k % 4]!); q = r } }; line(P[0], P[1]); line(P[1], P[2]); line(P[2], P[3]); line(P[3], P[0]); line(P[0], P[2]); line(P[1], P[3]) }
    this.people(); this.drawOver(); this.cables()
  }
  /** 把樓層和屋頂疊成一棟 */
  private body(k: Kind, floors: FloorKind[], v: number, ghost = false): Container {
    const c = new Container(), add = (n: string, z = 0) => { const a = this.spr[n]!, s = new Sprite(a.t); s.anchor.set(a.ax, a.ay); s.scale.set(0.5); s.y = -z * HZ; c.addChild(s) }
    if (k === 'hall') add('hall'); else if (k === 'station') { add('station'); if (ghost) add('stationT') } else if (k === 'mine' || k === 'rubber' || k === 'copper') add(`${k}_${floors.length}`)
    else { const q = (f: FloorKind) => (f === 'house' ? `h${v}` : f), n = DEFS[k].size; floors.forEach((f, i) => add(i ? `u${n}_${q(f)}` : `g_${q(f)}`, i ? 0.1 + i * FH : 0)); add(`r_${q(k as FloorKind)}`, 0.1 + floors.length * FH) } return c
  }
  private roads() {
    const g = this.roadG.clear(), s = this.sim, nice = s.order > 2, W = (x: number, y: number) => inside(x, y) && s.walk(idx(x, y)), rnd = (x: number, y: number, k: number) => { const v = Math.sin(x * 127.1 + y * 311.7 + k * 74.7) * 43758.5453; return v - Math.floor(v) }
    const q = (x0: number, y0: number, x1: number, y1: number, c: number, a = 1) => g.poly([...this.px(x0, y0), ...this.px(x1, y0), ...this.px(x1, y1), ...this.px(x0, y1)]).fill({ color: c, alpha: a })
    const T: [number, number][] = []; for (let i = 0; i < AREA; i++) if (s.road[i]) T.push([xOf(i), yOf(i)]); T.sort((a, b) => a[0] - a[1] - b[0] + b[1])
    // 路緣：最底下一層投影，再來是淺色緣石
    for (const [x, y] of T) q(x - 0.09, y - 0.13, x + 1.13, y + 1.05, 0x2f5a3a, nice ? 0.3 : 0.14); q(PLAZA.x0 - 0.18, PLAZA.y0 - 0.26, PLAZA.x1 + 1.26, PLAZA.y1 + 1.14, 0x2f5a3a, 0.3)
    for (const [x, y] of T) q(x - 0.05, y - 0.05, x + 1.05, y + 1.05, nice ? 0xf6ecd6 : 0xb08a58, nice ? 1 : 0.55); q(PLAZA.x0 - 0.12, PLAZA.y0 - 0.12, PLAZA.x1 + 1.12, PLAZA.y1 + 1.12, 0xf6ecd6)
    const PAVE = [0xd8c7a3, 0xcebb95, 0xe2d4b4, 0xc9b999, 0xdccdb0]
    for (const [x, y] of T) {
      const e = 0.1, w = W(x - 1, y), o = W(x + 1, y), n = W(x, y + 1), f = W(x, y - 1), x0 = x + (w ? -0.01 : e), x1 = x + 1 - (o ? -0.01 : e), y0 = y + (f ? -0.01 : e), y1 = y + 1 - (n ? -0.01 : e)
      q(x0, y0, x1, y1, nice ? 0xb5a27d : 0xd2ab72); const run = (w || o) && !(n || f)
      if (nice) { // 錯縫石板，順著路的方向鋪
        for (let i = 0; i < 4; i++) { const off = i % 2 ? 0.17 : 0; for (let j = -1; j < 3; j++) { const a0 = i / 4 + 0.012, a1 = (i + 1) / 4 - 0.012, b0 = off + j / 3 + 0.012, b1 = off + (j + 1) / 3 - 0.012, c = PAVE[Math.floor(rnd(x, y, i * 5 + j) * 5)]!, u0 = Math.max(x0, x + (run ? b0 : a0)), u1 = Math.min(x1, x + (run ? b1 : a1)), v0 = Math.max(y0, y + (run ? a0 : b0)), v1 = Math.min(y1, y + (run ? a1 : b1)); if (u1 - u0 > 0.03 && v1 - v0 > 0.03) q(u0, v0, u1, v1, c) } }
        const l = 0xb9a680; for (let k = 1; k < 4; k++) { const t = k / 4; if (!w) q(x - 0.05, y + t, x + e, y + t + 0.02, l); if (!o) q(x + 1 - e, y + t, x + 1.05, y + t + 0.02, l); if (!f) q(x + t, y - 0.05, x + t + 0.02, y + e, l); if (!n) q(x + t, y + 1 - e, x + t + 0.02, y + 1.05, l) }
      } else { // 泥土路：車轍、碎石、路邊雜草
        for (const t of [0.3, 0.66]) if (run) q(x, y + t, x + 1, y + t + 0.07, 0xb98f58, 0.45); else if (!(w || o)) q(x + t, y, x + t + 0.07, y + 1, 0xb98f58, 0.45)
        for (let k = 0; k < 9; k++) { const [u, v] = this.px(x + 0.14 + rnd(x, y, k) * 0.72, y + 0.14 + rnd(y, x, k + 9) * 0.72), z = 1.2 + rnd(x, k, y) * 1.6; g.ellipse(u, v, z * 1.5, z).fill({ color: k % 3 ? 0xe9cfa0 : 0xa67f4c, alpha: 0.9 }) }
        for (const [dx, dy, ok] of [[-0.02, 0.5, w], [1.02, 0.5, o], [0.5, 1.02, n], [0.5, -0.02, f]] as const) if (!ok) for (let k = 0; k < 3; k++) { const t = rnd(x + dx, y + dy, k) - 0.5, [u, v] = this.px(x + dx + (dy === 0.5 ? 0 : t), y + dy + (dy === 0.5 ? t : 0)); g.moveTo(u, v).lineTo(u - 2, v - 5).moveTo(u, v).lineTo(u + 0.5, v - 6.5).moveTo(u, v).lineTo(u + 3, v - 4.5).stroke({ width: 1.1, color: k % 2 ? 0x5e9e45 : 0x8cc25a }) }
      }
    }
    // 廣場：滾邊、菱格地磚、環形拼花
    const { x0, y0, x1, y1 } = PLAZA; q(x0, y0, x1 + 1, y1 + 1, 0xc7b288); q(x0 + 0.1, y0 + 0.1, x1 + 0.9, y1 + 0.9, 0xe9dcbf); q(x0 + 0.34, y0 + 0.34, x1 + 0.66, y1 + 0.66, 0xb7664c); q(x0 + 0.46, y0 + 0.46, x1 + 0.54, y1 + 0.54, 0xcbb78e)
    const S = 0.5, X0 = x0 + 0.5, Y0 = y0 + 0.5, X1 = x1 + 0.5, Y1 = y1 + 0.5; for (let v = Y0, j = 0; v < Y1 - 0.01; v += S, j++) for (let u = X0, i = 0; u < X1 - 0.01; u += S, i++) { const d = (i + j) % 4 === 0 || (i - j + 40) % 4 === 0; q(u + 0.012, v + 0.012, u + S - 0.012, v + S - 0.012, d ? 0xd9b48c : PAVE[Math.floor(rnd(i, j, 3) * 3)]! + 0x080808) }
    const c = this.px(FOUNT.x + 1, FOUNT.y + 1), ring = (r: number, col: number) => g.ellipse(c[0], c[1], r, r / 2).fill({ color: col }); ring(122, 0xf6ecd6); ring(117, 0xb7664c); ring(106, 0xf6ecd6)
    for (let k = 0; k < 32; k++) { const a0 = (k / 32) * 6.2832, a1 = ((k + 1) / 32) * 6.2832, P = (r: number, a: number): [number, number] => [c[0] + Math.cos(a) * r, c[1] + (Math.sin(a) * r) / 2]; g.poly([...P(74, a0), ...P(103, a0), ...P(103, a1), ...P(74, a1)]).fill({ color: k % 2 ? 0x5fa396 : 0xe4d3ae }) } ring(76, 0xf6ecd6); ring(72, 0xc7b288)
  }

  // ---------- 底圖分塊：只留畫面附近的清楚圖塊 ----------
  private view() {
    const c = this.cam, w = this.w / 2 / c.z, h = this.h / 2 / c.z, n = Math.round(A.gw / A.gc + 0.49), x0 = c.x - w - GX, x1 = c.x + w - GX, y0 = c.y - h - GY, y1 = c.y + h - GY
    this.tiles.forEach((t, k) => {
      const near = (m: number) => t.x < x1 + m && t.x + t.w > x0 - m && t.y < y1 + m && t.y + t.h > y0 - m
      if (!t.on && near(160)) { t.on = true; const rows = this.tiles.length / n, name = `g${k % n}_${Math.floor(k / n) % rows}.webp`; void load(name).then((s) => { if (!t.on) { s.destroy(); return } t.src = s; t.s = new Sprite(new Texture({ source: s })); t.s.position.set(t.x, t.y); t.s.scale.set(GW / A.gw); this.ground.addChild(t.s) }, () => { t.on = false }) }
      else if (t.on && t.s && !near(900)) { t.on = false; t.s.destroy({ texture: true, textureSource: true }); t.s = t.src = null }
    })
  }

  // ---------- 纜車 ----------
  private unline(l: LV) { l.g.destroy(); for (const c of l.cabs.values()) { c.c.destroy({ children: true }); c.sh.destroy() } for (const q of [...l.roofs, ...l.py]) q.destroy() }
  /** 站體屋頂疊在纜繩上面，車廂進站時會被屋頂遮住 */
  private cables() {
    this.airR.removeChildren().forEach((q) => q.destroy()); const s = this.sim; for (const b of s.blds.values()) if (b.kind === 'station') this.airR.addChild(this.mk('stationT', b.x + 1.5, b.y + 1.5)); this.airR.children.sort((a, b) => a.y - b.y)
    for (const [id, l] of this.lv) { const L = s.lines.find((q) => q.a === id); if (!L || l.key !== `${L.a},${L.b}`) { this.unline(l); this.lv.delete(id) } }
    for (const L of s.lines) {
      if (this.lv.has(L.a)) continue; const a = s.blds.get(L.a)!, b = s.blds.get(L.b)!, ax = a.x + 1.5, ay = a.y + 1.5, bx = b.x + 1.5, by = b.y + 1.5, at = (x: number) => ay + ((by - ay) * (x - ax)) / (bx - ax), P: [number, number, number][] = [[ax, ay, CZ], [PXA, at(PXA), PYA + 0.2], [PXB, at(PXB), PYB + 0.2], [bx, by, HILL + CZ]], pts: [number, number, number][] = []
      P.forEach((p, k) => { if (!k) { pts.push(p); return } const o = P[k - 1]!, d = Math.hypot(p[0] - o[0], p[1] - o[1]); for (let j = 1; j <= 12; j++) { const t = j / 12; pts.push([o[0] + (p[0] - o[0]) * t, o[1] + (p[1] - o[1]) * t, o[2] + (p[2] - o[2]) * t - Math.min(1.1, d * 0.05) * 4 * t * (1 - t)]) } })
      const pre = [0]; for (let k = 1; k < pts.length; k++) pre.push(pre[k - 1]! + Math.hypot(pts[k]![0] - pts[k - 1]![0], pts[k]![1] - pts[k - 1]![1]))
      const l: LV = { key: `${L.a},${L.b}`, g: new Graphics(), cabs: new Map(), roofs: [], py: [], pts, pre, len: pre[pre.length - 1]! }, ux = (bx - ax) / Math.hypot(bx - ax, by - ay), uy = (by - ay) / Math.hypot(bx - ax, by - ay)
      for (const o of [-0.42, 0.42]) { pts.forEach((p, k) => { const q = this.raw(p[0] - uy * o, p[1] + ux * o, p[2]); if (k) l.g.lineTo(...q); else l.g.moveTo(...q) }); l.g.stroke({ width: 2.2, color: 0x2c4a50, cap: 'round', join: 'round' }) }
      const y1 = this.mk('pyA', PXA, at(PXA)), y2 = this.mk('pyB', PXB, at(PXB)); y2.y = this.raw(PXB, at(PXB), HILL)[1]; this.objs.addChild(y1, y2); l.py.push(y1, y2); this.airC.addChild(l.g); this.lv.set(L.a, l)
    }
  }
  private gondolas(dt: number) {
    const open = this.sim.order >= OPEN_MT; if (this.mist.children[0]!.visible || !open) this.mist.children.forEach((q, k) => { if (k >= this.mist.children.length - 3) return; if (open) { q.alpha -= dt / 3500; q.x -= dt * 0.03; q.visible = q.alpha > 0 } else q.visible = true })
    this.balloons.forEach((q, k) => { q.visible = this.sim.order > (k ? 8 : 6); if (q.visible) { const t = this.t / 1000, [u, v] = this.raw(-20 + k * 15 + Math.sin(t * 0.05 + k * 2) * 7, 30 - k * 9 + Math.cos(t * 0.04 + k) * 6, 8.5 + k * 1.4 + Math.sin(t * 0.3 + k) * 0.3); q.alpha = 1; q.position.set(u, v) } })
    for (const L of this.sim.lines) {
      const l = this.lv.get(L.a); if (!l) continue; for (const [id, c] of l.cabs) if (!L.cabs.some((q) => q.id === id)) { c.c.destroy({ children: true }); c.sh.destroy(); l.cabs.delete(id) }
      const ux = (l.pts[l.pts.length - 1]![0] - l.pts[0]![0]) / l.len, uy = (l.pts[l.pts.length - 1]![1] - l.pts[0]![1]) / l.len
      for (const q of L.cabs) {
        let c = l.cabs.get(q.id); if (!c) { const a = this.spr[`cab_${q.id % 4}`]!, b = new Sprite(a.t), it = new Sprite(), sh = new Sprite(this.soft), cc = new Container(); b.anchor.set(a.ax, a.ay); b.scale.set(0.5); it.anchor.set(0.5); it.scale.set(0.24); it.y = 21; cc.addChild(b, it); sh.anchor.set(0.5); sh.tint = 0x123238; sh.scale.set(0.8, 0.42); sh.alpha = 0.55; this.airS.addChild(sh); this.airC.addChild(cc); c = { c: cc, it, sh }; l.cabs.set(q.id, c) }
        const go = q.p < 0.5, d = (go ? q.p * 2 : 2 - q.p * 2) * l.len; let k = 1; while (k < l.pre.length - 1 && l.pre[k]! < d) k++; const A0 = l.pts[k - 1]!, B0 = l.pts[k]!, t = (d - l.pre[k - 1]!) / (l.pre[k]! - l.pre[k - 1]!), o = go ? 0.42 : -0.42, x = A0[0] + (B0[0] - A0[0]) * t - uy * o, y = A0[1] + (B0[1] - A0[1]) * t + ux * o, z = A0[2] + (B0[2] - A0[2]) * t, sw = this.lowMotion ? 0 : Math.sin(this.t / 700 + q.id) * 0.04
        c.c.position.set(...this.raw(x, y, z)); c.c.rotation = sw; c.it.visible = q.n > 0; if (q.n) c.it.texture = this.spr[`i_${q.item}`]!.t; c.sh.visible = x > -1 || x < -9; if (c.sh.visible) c.sh.position.set(...this.px(x + z * 0.25, y + z * 0.35, 0))
      }
    }
  }

  // ---------- 生活細節：水花、河面波光、飛鳥、樹梢 ----------
  private lively() {
    for (let k = 0; k < 30; k++) { const q = new Sprite(this.soft); q.anchor.set(0.5); q.tint = k % 3 ? 0xdff4fb : 0xffffff; q.zIndex = FOUNT.x - FOUNT.y + 0.15; q.visible = false; this.objs.addChild(q); this.jets.push(q) }
    for (let k = 0; k < 90; k++) { const y = -24 + ((k * 37) % 90), f = RIVER[k % 2]!, w = k % 2 ? 0.8 : 1.6, q = new Sprite(this.soft), [u, v] = this.raw(f(y) + (((k * 53) % 100) / 100 - 0.5) * 2 * w, y, -0.52); q.anchor.set(0.5); q.position.set(u, v); q.scale.set(0.34, 0.05); q.rotation = -0.46; q.alpha = 0; this.live.addChild(q); this.shine.push({ s: q, o: k * 1.7 }) }
    const g = new Graphics(); g.moveTo(0, 6).quadraticCurveTo(7, -3, 14, 5).quadraticCurveTo(21, -3, 28, 6).stroke({ width: 3, color: 0xffffff, cap: 'round', join: 'round' }); this.wing = this.app.renderer.generateTexture({ target: g, resolution: 2 }); g.destroy()
    for (let f = 0; f < 2; f++) { const L: Sprite[] = []; for (let k = 0; k < 7; k++) { const q = new Sprite(this.wing); q.anchor.set(0.5); q.visible = false; q.tint = f ? 0xf7f3e8 : 0x35525a; this.fx.addChild(q); L.push(q) } this.birds.push({ s: L, x: 0, y: 0, vx: 0, vy: 0, wait: 3000 + f * 14000 }) }
  }
  private alive(dt: number) {
    const on = !this.lowMotion, t = this.t / 1000, c = this.cam, near = c.z > 0.62; const [fx, fy] = this.px(FOUNT.x + 1, FOUNT.y + 1, 0.74), jet = on && near && this.sim.order > 0
    this.jets.forEach((q, k) => { q.visible = jet; if (!jet) return; const p = (t * 0.95 + k / 30 * 3.1) % 1, a = (k % 10) * 0.6283 + 0.3, r = 13 + p * 19; q.position.set(fx + Math.cos(a) * r, fy + (Math.sin(a) * r) / 2 - Math.sin(p * 2.6) * 9 + p * p * 17); q.scale.set(0.1 + p * 0.04, 0.13); q.alpha = p > 0.88 ? 0.3 : 0.95 })
    this.live.visible = on; if (on) for (const q of this.shine) q.s.alpha = Math.max(0, Math.sin(t * 1.5 + q.o)) ** 3 * 0.75
    if (on && c.z > 0.75) { const w = this.w / 2 / c.z + 80, h = this.h / 2 / c.z + 120; for (const q of this.trees) { const o = q.s; if (o.visible && Math.abs(o.x - c.x) < w && Math.abs(o.y - c.y) < h) o.skew.x = Math.sin(t * 1.1 + o.x * 0.013 + o.y * 0.02) * 0.022 } }
    if (on) for (const b of this.birds) {
      if (b.wait > 0) { b.wait -= dt; if (b.wait <= 0) { const d = Math.random() < 0.5 ? 1 : -1; b.vx = d * (46 + Math.random() * 20); b.vy = -10 + Math.random() * 20; b.x = c.x - d * (this.w / 2 / c.z + 160); b.y = c.y + (Math.random() - 0.6) * (this.h / c.z) * 0.7 } continue }
      b.x += (b.vx * dt) / 1000; b.y += (b.vy * dt) / 1000; b.s.forEach((q, k) => { const r = Math.ceil(k / 2), sd = k % 2 ? 1 : -1, z = 0.42 + (k % 3) * 0.04; q.visible = true; q.position.set(b.x - Math.sign(b.vx) * r * 21, b.y + sd * r * 11 + Math.sin(t * 2 + k) * 3); q.scale.set(z, z * (0.35 + 0.75 * Math.abs(Math.sin(t * 5.5 + k * 0.8)))) })
      if (Math.abs(b.x - c.x) > this.w / 2 / c.z + 320) { b.wait = 14000 + Math.random() * 26000; for (const q of b.s) q.visible = false }
    } else for (const b of this.birds) for (const q of b.s) q.visible = false
    // 貓狗：跟著街道走，常常停下來
    for (const w of this.pets) { if (w.stop > 0) w.stop -= dt; this.step(w, dt, 0.35, 0.9); const fr = w.stop > 0 ? 1 : Math.floor(this.t / 150 + w.k) & 3, a = this.spr[`pet${w.k % 4}_${w.d}${fr}`]!; if (w.s.texture !== a.t) { w.s.texture = a.t; w.s.anchor.set(a.ax, a.ay) } w.s.visible = near }
  }
  /** 沿著街道往前走一步，到路口就挑方向；行人與貓狗共用 */
  private step(w: Walk, dt: number, rest: number, v: number) {
    const s = this.sim; if (w.stop <= 0) w.p += (dt / 1000) * v
    if (w.p >= 1) { w.p = 0; w.a = w.b; const x = xOf(w.a), y = yOf(w.a), L = [0, 1, 3, 2].map((q) => (w.d + q) % 4).filter((d) => inside(x + DX[d]!, y + DY[d]!) && s.walk(idx(x + DX[d]!, y + DY[d]!))), P = L.filter((d) => d !== (w.d + 2) % 4); if (!w.ride && (FIX[w.a] === 1 || rest > 0.3) && Math.random() < rest) w.stop = 1500 + Math.random() * 5000; const M = P.length ? P : L; if (!M.length) return; w.d = Math.random() < 0.6 && M.includes(w.d) ? w.d : M[Math.floor(Math.random() * M.length)]!; w.b = idx(x + DX[w.d]!, y + DY[w.d]!) }
    const ax = xOf(w.a), ay = yOf(w.a), x = ax + (xOf(w.b) - ax) * w.p + 0.5 + DY[w.d]! * w.o, y = ay + (yOf(w.b) - ay) * w.p + 0.5 - DX[w.d]! * w.o, [u, h] = this.px(x, y); w.s.position.set(u, h); w.s.zIndex = x - y
  }

  // ---------- 鎮民 ----------
  private people() {
    const s = this.sim, want = this.lowMotion ? 6 : [8, 12, 20, 28, 36, 56, 56, 60, 66, 80][Math.min(9, s.order)]!, tiles: number[] = []; for (let i = 0; i < AREA; i++) if (s.walk(i)) tiles.push(i); while (this.walks.length > want) this.walks.pop()!.s.destroy()
    while (this.walks.length < want) { const k = this.walks.length, ride = k < Math.min(18, s.riders), a = tiles[Math.floor(Math.random() * tiles.length)]!, q = this.mk('peep0_01', 0, 0); this.objs.addChild(q); this.walks.push({ s: q, a, b: a, p: Math.random(), d: k % 4, v: 0.45 + Math.random() * 0.45, ride, o: Math.random() * 0.56 - 0.28, stop: 0, k }) }
    const pn = this.lowMotion ? 0 : Math.min(7, 2 + Math.floor(s.order * 0.7)); while (this.pets.length < pn) { const k = this.pets.length, a = tiles[Math.floor(Math.random() * tiles.length)]!, q = this.mk('pet0_01', 0, 0); this.objs.addChild(q); this.pets.push({ s: q, a, b: a, p: Math.random(), d: k % 4, v: 0.9, ride: false, o: k % 2 ? 0.36 : -0.36, stop: 0, k }) }
    for (const w of this.pets) if (!s.walk(w.a) || !s.walk(w.b)) { w.a = w.b = tiles[Math.floor(Math.random() * tiles.length)]!; w.p = 0 }
    this.walks.forEach((w, k) => { w.ride = k < Math.min(18, s.riders); if (!s.walk(w.a) || !s.walk(w.b)) { w.a = w.b = tiles[Math.floor(Math.random() * tiles.length)]!; w.p = 0 } })
  }
  private stroll(dt: number) {
    for (const w of this.walks) {
      if (w.stop > 0) w.stop -= dt; this.step(w, dt, 0.2, w.ride ? 1.8 : w.v)
      const fr = w.stop > 0 ? 1 : Math.floor(this.t / (w.ride ? 120 : WALKF) + w.k) & 3, a = this.spr[w.ride ? `ride${w.k % 4}_${w.d}${fr}` : `peep${w.k % 6}_${w.d}${fr}`]!
      if (w.s.texture !== a.t) { w.s.texture = a.t; w.s.anchor.set(a.ax, a.ay) } w.s.visible = this.cam.z > 0.4
    }
  }
  private carriers(dt: number) {
    const s = this.sim; for (const [id, v] of this.cv) if (!s.carriers.some((c) => c.id === id)) { v.c.destroy({ children: true }); this.cv.delete(id) }
    for (const c of s.carriers) {
      let v = this.cv.get(c.id); if (!v) { v = { c: new Container(), body: new Sprite(), it: new Sprite(), x: -1, y: 0, t: 0 }; v.body.scale.set(0.54); v.it.anchor.set(0.5); v.it.scale.set(0.21); v.c.addChild(v.body, v.it); this.objs.addChild(v.c); this.cv.set(c.id, v) }
      const home = c.st === 'idle' && c.a >= 0 && s.blds.has(c.home) && s.field(c.home)[c.a] === 0; v.c.visible = c.a >= 0 && !home; if (!v.c.visible) { v.x = -1; continue }
      const ax = xOf(c.a), ay = yOf(c.a), busy = c.wait || c.st === 'load' || c.st === 'unload' || c.st === 'idle', q = busy ? ((c.id % 5) - 2) * 0.15 : 0, tx = ax + ((xOf(c.b)) - ax) * c.p + 0.5 + DY[c.d]! * 0.2 + DX[c.d]! * q, ty = ay + ((yOf(c.b)) - ay) * c.p + 0.5 - DX[c.d]! * 0.2 + DY[c.d]! * q
      if (v.x < 0) { v.x = tx; v.y = ty } const k = Math.min(1, dt * 0.014); v.x += (tx - v.x) * k; v.y += (ty - v.y) * k; v.t = busy ? 0 : v.t + dt
      const a = this.spr[`${c.bike ? 'cyc' : 'cart'}${c.v}_${c.d}${busy ? 1 : Math.floor(v.t / (c.bike ? 110 : 130)) & 3}`]!; if (v.body.texture !== a.t) { v.body.texture = a.t; v.body.anchor.set(a.ax, a.ay) }
      const [u, w] = this.px(v.x, v.y); v.c.position.set(u, w); v.c.zIndex = v.x - v.y; const n = c.n > 0; v.it.visible = n; if (n) { const o = c.bike ? -0.5 : 0.24, [ix, iy] = this.raw(DX[c.d]! * o, DY[c.d]! * o, 0.44); v.it.position.set(ix, iy); v.it.texture = this.spr[`i_${c.item}`]!.t }
    }
  }
  /** 收下模擬事件：隔牆直送、交貨、完成委託 */
  events(L: Ev[]) {
    for (const e of L) {
      if (e.t === 'wall') { this.links.set(`${e.a},${e.b},${e.item}`, this.t); const a = this.sim.blds.get(e.a), b = this.sim.blds.get(e.b); if (!a || !b || this.hops.length > 40 || this.cam.z < 0.5) continue; const lo = (p: number, q: number, n: number, m: number) => (Math.max(p, q) + Math.min(p + n, q + m)) / 2, x = lo(a.x, b.x, a.n, b.n), y = lo(a.y, b.y, a.n, b.n), dx = Math.sign(b.x + b.n / 2 - a.x - a.n / 2) * (a.x + a.n === b.x || b.x + b.n === a.x ? 1 : 0), dy = Math.sign(b.y + b.n / 2 - a.y - a.n / 2) * (dx ? 0 : 1); const s = new Sprite(this.spr[`i_${e.item}`]!.t); s.anchor.set(0.5); s.scale.set(0.26); this.fx.addChild(s); this.hops.push({ s, a: this.px(x - dx * 0.55, y - dy * 0.55, 1.05), b: this.px(x + dx * 0.55, y + dy * 0.55, 1.05), t: 0 }) }
      else if (e.t === 'got') { const [x, y] = this.px(20, 22, 0.9); this.pops(x, y, e.item, e.n) }
      else if (e.t === 'order') { const [x, y] = this.px(20, 19, 1.5); this.confetti(x, y, e.i === 4 || e.i === 8 ? 160 : 60) }
      else if (e.t === 'bike') { const v = this.cv.get(e.c); if (v) this.confetti(v.c.x, v.c.y - 20, 14) }
    }
    for (const c of this.sim.carriers) if (c.st === 'dst') this.links.set(`${c.src},${c.dst},${c.item}`, this.t)
  }
  private pops(x: number, y: number, it: Item, n: number) { for (let k = 0; k < Math.min(4, n); k++) { const s = new Sprite(this.spr[`i_${it}`]!.t); s.anchor.set(0.5); s.scale.set(0.24); this.fx.addChild(s); this.hops.push({ s, a: [x + 30 - k * 16, y + 16], b: [x + 14 - k * 10, y - 12], t: -k * 0.18 }); s.visible = false } }
  private puffAt(x: number, y: number, n: number) { if (this.lowMotion) return; for (let k = 0; k < n; k++) { const s = new Sprite(this.soft); s.anchor.set(0.5); s.tint = 0xf0dfba; s.position.set(x + (Math.random() - 0.5) * 90, y + (Math.random() - 0.5) * 44); s.scale.set(0.5); this.fx.addChild(s); this.puffs.push({ s, life: 0, vx: (Math.random() - 0.5) * 60, vy: -14, k: 0, r: 700 }) } }
  confetti(x: number, y: number, n: number) { if (this.lowMotion) return; for (let k = 0; k < n; k++) { const s = new Sprite(Texture.WHITE); s.anchor.set(0.5); s.tint = [0xdb4f3f, 0xf0ae3c, 0x3f8f80, 0x4f7fa8, 0xfff9ea][k % 5]!; s.setSize(7, 4); s.position.set(x + (Math.random() - 0.5) * 60, y); this.fx.addChild(s); const a = -Math.PI / 2 + (Math.random() - 0.5) * 2, v = 90 + Math.random() * 230; this.puffs.push({ s, life: 0, vx: Math.cos(a) * v, vy: Math.sin(a) * v, k: 1, r: 2600 }) } }

  // ---------- 選取與預覽 ----------
  select(id: number) { this.sel = id; this.drawOver() }
  private poly(g: Graphics, x0: number, y0: number, x1: number, y1: number) { return g.poly([...this.px(x0, y0), ...this.px(x1, y0), ...this.px(x1, y1), ...this.px(x0, y1)]) }
  drawOver() {
    const g = this.over.clear(); this.linkL.removeChildren().forEach((q) => q.destroy()); const b = this.sim.blds.get(this.sel); if (!b) return
    this.poly(g, b.x, b.y, b.x + b.n, b.y + b.n).stroke({ width: 5, color: 0xfff9ea }); this.poly(g, b.x, b.y, b.x + b.n, b.y + b.n).stroke({ width: 2.5, color: 0xf0ae3c }); const seen = new Map<string, number>()
    for (const [k, t] of this.links) { if (this.t - t > 45000) { this.links.delete(k); continue } const [s, d, it] = k.split(',') as [string, string, Item]; if (+s !== b.id && +d !== b.id) continue; const A1 = this.sim.blds.get(+s), B1 = this.sim.blds.get(+d); if (!A1 || !B1) continue; const pair = `${s},${d}`, o = seen.get(pair) ?? 0; seen.set(pair, o + 1)
      const p = this.px(A1.x + A1.n / 2, A1.y + A1.n / 2, topOf(A1.kind, A1.floors.length) * 0.7), q = this.px(B1.x + B1.n / 2, B1.y + B1.n / 2, topOf(B1.kind, B1.floors.length) * 0.7), mx = (p[0] + q[0]) / 2, my = Math.min(p[1], q[1]) - 34 - Math.abs(p[0] - q[0]) * 0.1 - o * 26, col = +s === b.id ? 0xf0ae3c : 0x3fa26b; if (!o) for (const [w, c] of [[8, 0xfff9ea], [4, col]] as const) g.moveTo(...p).quadraticCurveTo(mx, my, ...q).stroke({ width: w, color: c, cap: 'round' })
      const ix = mx * 0.5 + (p[0] + q[0]) * 0.25, iy = my * 0.5 + (p[1] + q[1]) * 0.25 - o * 14; g.circle(ix, iy, 17).fill(0xfff9ea).stroke({ width: 3, color: col }); const i = new Sprite(this.spr[`i_${it}`]!.t); i.anchor.set(0.5); i.scale.set(0.26); i.position.set(ix, iy); this.linkL.addChild(i) }
  }
  ghost(q: Ghost) {
    this.ghostL.removeChildren().forEach((c) => c.destroy({ children: true })); const g = this.gridG.clear(); if (!q) return; const top = new Graphics(), s = this.sim
    const grid = (cx: number, cy: number, r: number, soil = 0) => { for (let y = 0; y < N; y++) for (let x = -OX; x < N; x++) { if (!inside(x, y)) continue; const i = idx(x, y); if (soil && SOIL[i] === soil && !s.occ[i] && !s.road[i]) this.poly(g, x + 0.04, y + 0.04, x + 0.96, y + 0.96).fill({ color: 0xf0ae3c, alpha: 0.42 }); else if (Math.hypot(x - cx, y - cy) <= r && !s.occ[i] && !FIX[i] && !s.road[i]) this.poly(g, x, y, x + 1, y + 1).stroke({ width: 1, color: 0xffffff, alpha: 0.4 }) } }
    if (q.k === 'bld') { const d = DEFS[q.kind], n = d.size; grid(q.x + n / 2, q.y + n / 2, 6, d.soil); const c = q.ok ? 0x3fa26b : 0xc6492f; this.poly(top, q.x, q.y, q.x + n, q.y + n).fill({ color: c, alpha: 0.4 }).stroke({ width: 3, color: c }); const b = this.body(q.kind, [q.kind as FloorKind], (q.x * 7 + q.y * 3) & 3, true); b.position.set(...this.px(q.x + n / 2, q.y + n / 2)); b.alpha = 0.8; if (!q.ok) b.tint = 0xff9a86; this.ghostL.addChild(top, b) }
    else if (q.k === 'road') { const e = q.path[q.path.length - 1]; if (e !== undefined) grid(xOf(e), yOf(e), 5); for (const i of q.path) this.poly(top, xOf(i), yOf(i), (xOf(i)) + 1, (yOf(i)) + 1).fill({ color: q.ok ? 0xf0ae3c : 0xc6492f, alpha: 0.75 }).stroke({ width: 1.5, color: 0xfff9ea }); this.ghostL.addChild(top) }
    else { this.poly(top, Math.min(q.x0, q.x1), Math.min(q.y0, q.y1), Math.max(q.x0, q.x1) + 1, Math.max(q.y0, q.y1) + 1).fill({ color: 0xc6492f, alpha: 0.35 }).stroke({ width: 3, color: 0xc6492f }); this.ghostL.addChild(top) }
  }
  private bubbles() {
    const s = this.sim, cut = new Map(s.issues().map((q) => [q.b, q])), g = this.hintG.clear(); let shown = 0
    // 建議鋪的格子：前幾個委託一直顯示，之後選到那棟才顯示
    for (const q of cut.values()) if (q.path.length && (s.order < 4 || q.b === this.sel || q.at === this.sel || q.to === this.sel) && shown++ < 3) for (const i of q.path) this.poly(g, xOf(i) + 0.08, yOf(i) + 0.08, xOf(i) + 0.92, yOf(i) + 0.92).fill({ color: 0xf0ae3c, alpha: 0.55 }).stroke({ width: 2.5, color: 0xfff9ea })
    for (const b of s.blds.values()) {
      const v = this.bv.get(b.id); if (!v || b.kind === 'hall') continue; if (b.kind === 'station') { v.bub?.destroy({ children: true }); v.bub = null; continue }
      const q = cut.get(b.id); let k = ''; if (q) k = `!${q.k},${q.item ?? ''}`; else if (b.kind !== 'house') { const m = b.work.find((w) => w.st === 1 && w.miss), full = b.work.some((w) => w.st === 2); if (m) k = m.miss!; else if (full && b.work.every((w) => w.st !== 0)) k = 'full' }
      v.bad = k ? v.bad + 400 : 0; if (k && v.bad < (q ? 900 : 3000)) k = v.bub ? k : ''; if (k === v.bk) continue; v.bk = k; v.bub?.destroy({ children: true }); v.bub = null; if (!k) continue
      const c = new Container(); if (q) { const x = new Text({ text: tr(`d.${q.k}`, { i: `@i.${q.item}` }), style: { fontFamily: 'PF, sans-serif', fontWeight: '800', fontSize: 14, fill: 0xffffff } }), w = x.width + (q.item ? 46 : 24), p = new Graphics(); p.moveTo(-7, -9).lineTo(0, 0).lineTo(7, -9).fill(0xc6492f).roundRect(-w / 2, -37, w, 29, 10).fill(0xc6492f).stroke({ width: 2, color: 0xfff9ea }); x.anchor.set(0.5); x.position.set(q.item ? 11 : 0, -22.5); c.addChild(p, x); if (q.item) { const i = new Sprite(this.spr[`i_${q.item}`]!.t); i.anchor.set(0.5); i.scale.set(0.25); i.position.set(-w / 2 + 18, -22.5); c.addChild(i) } }
      else { const bg = new Sprite(this.bubT[k === 'full' ? 1 : 0]!); bg.anchor.set(0.5, 1); bg.scale.set(0.5); c.addChild(bg); if (k !== 'full') { const i = new Sprite(this.spr[`i_${k}`]!.t); i.anchor.set(0.5); i.scale.set(0.31); i.y = -30; c.addChild(i) } } v.bub = c; this.bubL.addChild(c)
    }
  }

  // ---------- 每幀 ----------
  private frame(dt: number) {
    this.t += dt; this.onFrame(dt); this.flying(dt); this.hintG.alpha = this.lowMotion ? 0.9 : 0.65 + Math.sin(this.t / 260) * 0.35; for (let k = this.flashes.length - 1; k >= 0; k--) { const f = this.flashes[k]!; f.t += dt / 380; f.g.alpha = 1 - f.t; if (f.t >= 1) { f.g.destroy(); this.flashes.splice(k, 1) } } if (this.sim.topo !== this.topo || this.sim.order !== this.stage) this.rebuild(); this.carriers(dt); this.stroll(dt); this.gondolas(dt); this.alive(dt); const s = this.sim, c = this.cam
    if ((this.bubAt += dt) > 400) { this.bubAt = 0; this.bubbles() } if (this.sel && (this.linkAt += dt) > 700) { this.linkAt = 0; this.drawOver() }
    if (s.order > 1) { const a = this.spr[`spin_${Math.floor(this.t / 90) % 8}`]!; this.spin.texture = a.t; this.spin.anchor.set(a.ax, a.ay) }
    for (const v of this.bv.values()) if (v.pop < 1) { v.pop = Math.min(1, v.pop + dt / 420); const p = v.pop, e = 1 + Math.sin(p * Math.PI * 2.4) * 0.14 * (1 - p); v.c.scale.set(2 - e, e) }
    for (const v of this.bv.values()) if (v.drop > 0) { v.drop = Math.max(0, v.drop - dt / 380); const n = v.c.children.length, o = v.drop * v.drop * 46; for (const j of [n - 2, n - 1]) { const q = v.c.children[j]!; q.y -= o - ((q as Sprite & { oy?: number }).oy ?? 0); (q as Sprite & { oy?: number }).oy = o } }
    for (let k = this.hops.length - 1; k >= 0; k--) { const h = this.hops[k]!; h.t += dt / 620; if (h.t < 0) continue; h.s.visible = true; if (h.t >= 1) { h.s.destroy(); this.hops.splice(k, 1); continue } h.s.position.set(h.a[0] + (h.b[0] - h.a[0]) * h.t, h.a[1] + (h.b[1] - h.a[1]) * h.t - Math.sin(h.t * Math.PI) * 20); h.s.alpha = Math.min(1, (1 - h.t) * 5) }
    if (!this.lowMotion) {
      for (const q of this.clouds.children) { q.x += dt * 0.012; if (q.x > 3500) q.x = -2200 }
      if (c.z > 0.42) for (const b of s.blds.values()) {
        const ch = CHIM[b.kind === 'house' ? `h${b.v}` : b.kind], big = b.kind === 'smelt'; if (!ch || (b.kind !== 'house' && !b.work.some((w) => w.on))) continue; const v = this.bv.get(b.id); if (!v) continue; v.puff += dt / (big ? 380 : 1500); if (v.puff <= 1 || this.puffs.length >= 260) continue
        v.puff = Math.random() * 0.3; const o = ch[Math.floor(Math.random() * ch.length)]!, [x, y] = this.px(b.x + b.n / 2 + o[0], b.y + b.n / 2 + o[1], 0.1 + b.floors.length * FH + o[2]), p = new Sprite(this.soft); p.anchor.set(0.5); p.position.set(x, y); p.scale.set(0.1); this.fx.addChild(p); this.puffs.push({ s: p, life: 0, vx: 7 + Math.random() * 7, vy: big ? -24 : -15, k: big ? 2 : 3, r: big ? 2600 : 3000 })
      }
      if (s.order > 4 && Math.random() < dt / 2600) { const [x, y] = this.px(16 + Math.random() * 8, 17 + Math.random() * 4, 3.4); this.confetti(x, y, 26) }
    }
    for (let k = this.puffs.length - 1; k >= 0; k--) { const p = this.puffs[k]!; p.life += dt / p.r; if (p.life >= 1) { p.s.destroy(); this.puffs.splice(k, 1); continue } p.s.x += (p.vx * dt) / 1000; p.s.y += (p.vy * dt) / 1000; if (p.k === 1) { p.vy += dt * 0.22; p.vx *= 0.985; p.s.rotation += dt * 0.008; p.s.alpha = Math.min(1, (1 - p.life) * 3) } else { p.s.scale.set((p.k ? (p.k === 3 ? 0.1 : 0.15) : 0.45) + p.life * (p.k === 3 ? 0.4 : 0.75)); p.s.alpha = (p.k === 3 ? 0.55 : 0.7) * (1 - p.life) } }
    // 點亮街道之後才有夜晚
    if (s.order > 0) this.dayT += dt; const T = (this.dayT / 1000) % 260, n = s.order > 0 ? Math.max(0, Math.min(1, (T - 170) / 14, (252 - T) / 8)) : 0; this.night = n; this.dark.visible = this.glowW.visible = n > 0.01
    if (n > 0.01) { const m = (a: number, b: number) => Math.round(a + (b - a) * n); this.dark.clear().rect(0, 0, this.w, this.h).fill((m(255, 104) << 16) | (m(255, 122) << 8) | m(255, 190)); this.lampGlow.alpha = n; this.bldGlow.alpha = n * 0.5 }
    const res = this.app.renderer.resolution, X = Math.round((this.w / 2 - c.x * c.z) * res) / res, Y = Math.round((this.h / 2 - c.y * c.z) * res) / res, bs = Math.max(0.75, Math.min(1.1, c.z)), bob = this.lowMotion ? 0 : Math.sin(this.t / 300) * 2
    for (const W of [this.world, this.glowW]) { W.scale.set(c.z); W.position.set(X, Y) }
    for (const [id, v] of this.bv) if (v.bub) { const b = s.blds.get(id); if (!b) continue; const q = this.toScreen(b.x + b.n / 2, b.y + b.n / 2, topOf(b.kind, b.floors.length)); v.bub.position.set(q.x, q.y + bob); v.bub.scale.set(bs) }
    if (this.moved) { this.moved = false; this.view(); this.onView() }
  }
  hasLink(b: Bld): { other: number; item: Item; out: boolean }[] { const L = []; for (const k of this.links.keys()) { const [s, d, it] = k.split(',') as [string, string, Item]; if (+s === b.id) L.push({ other: +d, item: it, out: true }); else if (+d === b.id) L.push({ other: +s, item: it, out: false }) } return L }
}
export type { Craft }
