import 'pixi.js/unsafe-eval'
import { Application, Container, Graphics, Sprite, Texture } from 'pixi.js'
import { DEFS, DX, DY, type Kind } from '../sim/data'
import { BIOME, N, OK, ORE, TREES, TREE_KINDS, Z, idx, inside } from '../sim/map'
import { outPort, Sim, size } from '../sim/sim'
import type { Path } from '../sim/route'
import type { Frame, Topo } from '../worker/protocol'
import { HX, HY, HZ, FRAME_FLOATS } from '../worker/view'
import { A, badgeTex, cloudTex, load, loadAll, puffTex, type Tex } from './assets'
import { BeltMesh, ItemMesh } from './meshes'

export type Ghost =
  | { k: 'bld'; kind: Kind; x: number; y: number; r: number; ok: boolean }
  | { k: 'belt'; path: Path; ok: boolean }
  | { k: 'rect'; x0: number; y0: number; x1: number; y1: number }
  | null
const TOP: Record<Kind, number> = { miner: 1.9, furnace: 1.6, press: 1.5, mill: 1.3, assembler: 1.7, split: 0.4, warehouse: 1.6, core: 2.4 }
export const sprName = (k: Kind, r: number) => `${k === 'split' ? 'split1' : k}_${k === 'core' ? 0 : r}`
export const MINZ = 0.3, MAXZ = 2
const shape = (d: number, e: number) => (e === d ? d : e === (d + 3) % 4 ? 4 + e : e === (d + 1) % 4 ? 8 + e : d)

export class Scene {
  app = new Application(); tex!: Tex; mirror = new Sim(); topo: Topo | null = null
  cam = { x: 120 * 2 * HX, y: 0, z: 1 }; minZ = MINZ
  private world = new Container(); private ground = new Container(); private chunkL = new Container(); private objs = new Container(); private clouds = new Container(); private over = new Graphics(); private gridG = new Graphics(); private ghostL = new Container(); private badgeL = new Container(); private fx = new Container()
  private belts!: BeltMesh; private items!: ItemMesh; private map!: Sprite
  private chunks = new Map<string, { s: Sprite | null; used: number; busy: boolean }>(); private busy = 0
  private trees: { s: Sprite; i: number; sx: number; sy: number; d: number }[] = []; private bs = new Map<number, { s: Sprite; sx: number; sy: number; d: number; kind: Kind; badge: Sprite | null; st: number; h: number; puff: number }>(); private badges: Texture[] = []; private puff!: Texture; private puffs: { s: Sprite; life: number; vx: number }[] = []
  private frameAt = 0; private step = 50; private tick = 0; private moved = true; private t = 0; private sel = 0; private pop = new Map<number, number>()
  onView: (r: [number, number, number, number]) => void = () => {}; onFrame: (dt: number, real: number) => void = () => {}; lowMotion = false; treesOn = true

  async init(el: HTMLElement, prog: (p: number) => void) {
    await this.app.init({ resizeTo: el, background: A.sea, antialias: false, autoDensity: true, resolution: Math.min(2, window.devicePixelRatio || 1), preference: 'webgl', powerPreference: 'high-performance' })
    el.appendChild(this.app.canvas); this.app.stage.eventMode = 'none'; this.tex = await loadAll(prog)
    this.map = new Sprite(new Texture({ source: this.tex.map })); this.map.position.set(0, -4096); this.map.scale.set(4)
    this.belts = new BeltMesh(this.tex.belts, A.belt[0], A.belt[1]); this.items = new ItemMesh(this.tex.items, FRAME_FLOATS / 5)
    this.ground.addChild(this.map, this.chunkL); this.world.addChild(this.ground, this.gridG, this.belts.mesh, this.items.mesh, this.objs, this.fx, this.clouds, this.over, this.ghostL, this.badgeL); this.app.stage.addChild(this.world)
    this.puff = puffTex(); this.badges = [Texture.EMPTY, badgeTex(1), badgeTex(2), badgeTex(3)]
    const T = TREES as number[]; for (let k = 0; k < T.length; k += 4) { const i = idx(T[k]!, T[k + 1]!); const a = this.tex.spr[`${TREE_KINDS[T[k + 2]!]}_${T[k + 3]! % 3}`]; if (!a) continue; const s = new Sprite(a.t); s.anchor.set(a.ax, a.ay); s.scale.set(0.5); const [sx, sy] = this.px(T[k]! + 0.5, T[k + 1]! + 0.5); s.position.set(sx, sy); this.trees.push({ s, i, sx, sy, d: T[k]! - T[k + 1]! }) }
    const ct = cloudTex(); for (let k = 0; k < 9; k++) { const s = new Sprite(ct); s.anchor.set(0.5); s.scale.set(5 + (k % 3) * 1.6); s.alpha = 0.32; s.position.set(1500 + ((k * 4700) % 13000), -3000 + ((k * 2300) % 6200)); this.clouds.addChild(s) }
    this.app.ticker.add((tk) => this.frame(tk.deltaMS, tk.elapsedMS)); this.app.renderer.on('resize', () => { this.moved = true })
  }
  get w() { return this.app.screen.width } get h() { return this.app.screen.height }
  /** 格座標 → 世界畫面座標（含地面高度） */
  px(x: number, y: number, z?: number): [number, number] { const i = idx(Math.min(N - 1, Math.max(0, x | 0)), Math.min(N - 1, Math.max(0, y | 0))); return [(x + y) * HX, (x - y) * HY - (z ?? Z[i]!) * HZ] }
  toScreen(x: number, y: number) { const [a, b] = this.px(x, y); return { x: (a - this.cam.x) * this.cam.z + this.w / 2, y: (b - this.cam.y) * this.cam.z + this.h / 2 } }
  private un(px: number, py: number, z: number): [number, number] { const a = ((px - this.w / 2) / this.cam.z + this.cam.x) / HX, b = ((py - this.h / 2) / this.cam.z + this.cam.y + z * HZ) / HY; return [(a + b) / 2, (a - b) / 2] }
  tileAt(px: number, py: number): [number, number] { for (let z = 2.6; z > 0; z -= 0.1) { const [x, y] = this.un(px, py, z); const i = [Math.floor(x), Math.floor(y)] as [number, number]; if (inside(...i) && Z[idx(...i)]! >= z - 0.05) return i } const [x, y] = this.un(px, py, 0); return [Math.floor(x), Math.floor(y)] }
  /** 點到哪座建築（含建築的高度） */
  pick(px: number, py: number): number { for (let z = 5; z >= 0; z -= 0.12) { const [x, y] = this.un(px, py, z); const a = Math.floor(x), b = Math.floor(y); if (!inside(a, b)) continue; const id = this.mirror.occ[idx(a, b)]!; if (!id) continue; const q = this.mirror.blds.get(id); if (q && z <= Z[idx(a, b)]! + TOP[q.kind]) return id } return 0 }

  // ---------- 鏡頭 ----------
  pan(dx: number, dy: number) { this.cam.x -= dx / this.cam.z; this.cam.y -= dy / this.cam.z; this.clamp() }
  zoomAt(px: number, py: number, f: number) { const z = Math.max(this.minZ, Math.min(MAXZ, this.cam.z * f)); const ax = (px - this.w / 2) / this.cam.z + this.cam.x, ay = (py - this.h / 2) / this.cam.z + this.cam.y; this.cam.z = z; this.cam.x = ax - (px - this.w / 2) / z; this.cam.y = ay - (py - this.h / 2) / z; this.clamp() }
  center(x: number, y: number, z?: number) { const [a, b] = this.px(x, y); this.cam.x = a; this.cam.y = b; if (z) this.cam.z = z; this.clamp() }
  private clamp() { this.cam.x = Math.max(600, Math.min(14760, this.cam.x)); this.cam.y = Math.max(-3700, Math.min(3700, this.cam.y)); this.moved = true }
  rect(m = 0): [number, number, number, number] { const w = this.w / 2 / this.cam.z + m, h = this.h / 2 / this.cam.z + m; return [this.cam.x - w, this.cam.y - h, this.cam.x + w, this.cam.y + h] }

  // ---------- 資料 ----------
  setTopo(t: Topo) {
    const first = !this.topo || this.topo.bench !== t.bench; this.topo = t; const m = this.mirror; m.belt.fill(-1); m.occ.fill(0); m.blds.clear()
    const B = t.belts, n = B.length / 3, ord = Array.from({ length: n }, (_, k) => k).sort((a, b) => (B[a * 3]! % N) - ((B[a * 3]! / N) | 0) - (B[b * 3]! % N) + ((B[b * 3]! / N) | 0)), d = new Float32Array(n * 3)
    ord.forEach((k, q) => { const i = B[k * 3]!, dd = B[k * 3 + 1]!; m.belt[i] = dd; const [sx, sy] = this.px((i % N) + 0.5, ((i / N) | 0) + 0.5, t.bench ? Z[i] : undefined); d[q * 3] = sx; d[q * 3 + 1] = sy; d[q * 3 + 2] = shape(dd, B[k * 3 + 2]!) }); this.belts.set(d, n)
    const seen = new Set<number>()
    for (const b of t.blds) {
      seen.add(b.id); m.blds.set(b.id, { ...b, inv: [], out: 0, prog: 0, st: 4, turn: 0, oreN: 0 }); const [w, h] = size(b.kind, b.r); for (let j = b.y; j < b.y + h; j++) for (let i = b.x; i < b.x + w; i++) m.occ[idx(i, j)] = b.id
      if (this.bs.has(b.id)) continue; const a = this.tex.spr[sprName(b.kind, b.r)]!, s = new Sprite(a.t); s.anchor.set(a.ax, a.ay); s.scale.set(0.5); const [sx, sy] = this.px(b.x + w / 2, b.y + h / 2); s.position.set(sx, sy); this.bs.set(b.id, { s, sx, sy, d: b.x + w / 2 - b.y - h / 2, kind: b.kind, badge: null, st: -1, h: TOP[b.kind], puff: Math.random() }); if (!first) this.pop.set(b.id, 0)
    }
    for (const [id, q] of this.bs) if (!seen.has(id)) { q.s.destroy(); q.badge?.destroy(); this.bs.delete(id); this.pop.delete(id) }
    const L: { s: Sprite; d: number }[] = [...this.bs.values()]; for (const q of this.trees) if (this.treesOn && !m.occ[q.i] && m.belt[q.i]! < 0) L.push(q)
    L.sort((a, b) => a.d - b.d); this.objs.removeChildren(); if (L.length) this.objs.addChild(...L.map((q) => q.s)); this.moved = true
  }
  setFrame(f: Frame) { this.items.set(new Float32Array(f.buf), f.n); if (f.tick !== this.tick) { const now = performance.now(), ex = this.frameAt + this.step; this.frameAt = Math.abs(now + 8 - ex) < this.step ? ex + (now + 8 - ex) * 0.12 : now; this.belts.frame(f.tick % 8) } this.tick = f.tick; this.step = f.speed ? 50 / f.speed : 0 }
  get shown() { return this.items.count }
  setStatus(st: Int32Array) { for (let k = 0; k < st.length; k += 2) { const q = this.bs.get(st[k]!); if (!q || q.st === st[k + 1]) continue; q.st = st[k + 1]!; const want = q.st >= 1 && q.st <= 3 && q.kind !== 'split' ? q.st : 0; if (!want) { q.badge?.destroy(); q.badge = null } else { if (!q.badge) { q.badge = new Sprite(); q.badge.anchor.set(0.5, 1); q.badge.position.set(q.sx, q.sy - q.h * HZ); this.badgeL.addChild(q.badge) } q.badge.texture = this.badges[want]! } } }
  select(id: number) { this.sel = id; this.drawOver() }

  // ---------- 覆蓋層 ----------
  private poly(g: Graphics, x0: number, y0: number, x1: number, y1: number) { const p = [this.px(x0, y0, this.zc(x0, y0)), this.px(x1, y0, this.zc(x0, y0)), this.px(x1, y1, this.zc(x0, y0)), this.px(x0, y1, this.zc(x0, y0))]; return g.poly(p.flat()) }
  private zc(x: number, y: number) { return inside(x, y) ? Z[idx(x, y)]! : 0 }
  private arrow(g: Graphics, x: number, y: number, d: number, c: number) { const z = this.zc(x | 0, y | 0) + 0.12, u = DX[d]!, v = DY[d]!, P = (a: number, b: number) => this.px(x + u * a - v * b, y + v * a + u * b, z); g.poly([P(-0.28, 0.16), P(0.02, 0.16), P(0.02, 0.36), P(0.42, 0), P(0.02, -0.36), P(0.02, -0.16), P(-0.28, -0.16)].flat()).fill({ color: c }) }
  drawOver() {
    const g = this.over.clear(), b = this.mirror.blds.get(this.sel); if (!b) return; const [w, d] = size(b.kind, b.r); this.poly(g, b.x, b.y, b.x + w, b.y + d).stroke({ width: 4, color: 0xfff9ea }); this.poly(g, b.x, b.y, b.x + w, b.y + d).stroke({ width: 2, color: 0xf0ae3c })
    const o = outPort(b.kind, b.x, b.y, b.r); if (o) this.arrow(g, o[0] + 0.5, o[1] + 0.5, b.r, 0xf0ae3c)
  }
  ghost(q: Ghost) {
    for (const c of this.ghostL.removeChildren()) c.destroy(); const g = this.gridG.clear(); if (!q) return; const top = new Graphics()
    const grid = (cx: number, cy: number, r: number) => { for (let y = cy - r; y <= cy + r; y++) for (let x = cx - r; x <= cx + r; x++) { if (!inside(x, y) || Math.hypot(x - cx, y - cy) > r) continue; const i = idx(x, y); if (!OK[i]) { this.poly(g, x, y, x + 1, y + 1).fill({ color: 0xc6492f, alpha: 0.22 }) } else if (!this.mirror.occ[i]) this.poly(g, x, y, x + 1, y + 1).stroke({ width: 1, color: ORE[i] ? 0xf0ae3c : 0xffffff, alpha: ORE[i] ? 0.8 : 0.35 }) } }
    if (q.k === 'bld') {
      const [w, d] = size(q.kind, q.r); grid(q.x + (w >> 1), q.y + (d >> 1), 7); const c = q.ok ? 0x3fa26b : 0xc6492f; this.poly(top, q.x, q.y, q.x + w, q.y + d).fill({ color: c, alpha: 0.4 }).stroke({ width: 3, color: c })
      const a = this.tex.spr[sprName(q.kind, q.r)]!, s = new Sprite(a.t); s.anchor.set(a.ax, a.ay); s.scale.set(0.5); s.alpha = 0.78; if (!q.ok) s.tint = 0xff9a86; const [sx, sy] = this.px(q.x + w / 2, q.y + d / 2, this.zc(q.x, q.y)); s.position.set(sx, sy); this.ghostL.addChild(top, s)
      const o = outPort(q.kind, q.x, q.y, q.r); if (o) { const ar = new Graphics(); this.arrow(ar, o[0] + 0.5, o[1] + 0.5, q.r, 0xf0ae3c); this.ghostL.addChild(ar) }
    } else if (q.k === 'belt') { const e = q.path[q.path.length - 1]; if (e) grid(e[0], e[1], 5); const c = q.ok ? 0x2f7168 : 0xc6492f; for (const [x, y, d] of q.path) { this.poly(top, x, y, x + 1, y + 1).fill({ color: c, alpha: 0.72 }); this.arrow(top, x + 0.5, y + 0.5, d, 0xffe2a0) } this.ghostL.addChild(top) }
    else { const x0 = Math.min(q.x0, q.x1), x1 = Math.max(q.x0, q.x1), y0 = Math.min(q.y0, q.y1), y1 = Math.max(q.y0, q.y1); this.poly(top, x0, y0, x1 + 1, y1 + 1).fill({ color: 0xc6492f, alpha: 0.35 }).stroke({ width: 3, color: 0xc6492f }); this.ghostL.addChild(top) }
  }

  // ---------- 每幀 ----------
  private frame(dt: number, real: number) {
    this.t += dt; this.onFrame(dt, real); const c = this.cam
    this.items.alpha(this.step ? Math.max(0, Math.min(1, (performance.now() - this.frameAt) / this.step)) : 0)
    if (!this.lowMotion) {
      for (const s of this.clouds.children) { s.x += dt * 0.012; if (s.x > 16200) s.x = -900 }
      for (const [id, a] of this.pop) { const q = this.bs.get(id), n = a + dt / 260; if (!q || n >= 1) { q?.s.scale.set(0.5); this.pop.delete(id); continue } const k = 1 + Math.sin(n * Math.PI) * 0.12 * (1 - n); q.s.scale.set(0.5 * (0.7 + 0.3 * Math.min(1, n * 2)) * k); this.pop.set(id, n) }
      const R = this.rect(80); if (c.z > 0.45) for (const q of this.bs.values()) { if (q.st !== 0 || (q.kind !== 'furnace' && q.kind !== 'miner') || q.sx < R[0] || q.sx > R[2] || q.sy < R[1] || q.sy > R[3]) continue; q.puff += dt / (q.kind === 'furnace' ? 420 : 900); if (q.puff > 1 && this.puffs.length < 90) { q.puff = 0; const s = new Sprite(this.puff); s.anchor.set(0.5); s.position.set(q.sx + (q.kind === 'furnace' ? 0 : 4), q.sy - q.h * HZ - 10); s.scale.set(0.12); this.fx.addChild(s); this.puffs.push({ s, life: 0, vx: 4 + Math.random() * 6 }) } }
      for (let k = this.puffs.length - 1; k >= 0; k--) { const p = this.puffs[k]!; p.life += dt / 2200; if (p.life >= 1) { p.s.destroy(); this.puffs.splice(k, 1); continue } p.s.x += (p.vx * dt) / 1000; p.s.y -= (22 * dt) / 1000; p.s.scale.set(0.12 + p.life * 0.4); p.s.alpha = 0.6 * (1 - p.life) }
      const bob = Math.sin(this.t / 320) * 2; for (const q of this.bs.values()) if (q.badge) q.badge.y = q.sy - q.h * HZ + bob
    }
    if (!this.moved) return; this.moved = false
    const res = this.app.renderer.resolution, W = this.world; W.scale.set(c.z); W.position.set(Math.round((this.w / 2 - c.x * c.z) * res) / res, Math.round((this.h / 2 - c.y * c.z) * res) / res)
    const r = this.rect(), R = this.rect(180); for (const q of this.trees) q.s.visible = q.sx > R[0] && q.sx < R[2] && q.sy > R[1] && q.sy < R[3] + 60; for (const q of this.bs.values()) { q.s.visible = q.sx > R[0] - 200 && q.sx < R[2] + 200 && q.sy > R[1] - 200 && q.sy < R[3] + 300; if (q.badge) { q.badge.visible = c.z > 0.42 && q.s.visible; q.badge.scale.set(Math.max(0.45, 0.42 / c.z)) } }
    this.onView([r[0] - 40, r[1] - 40, r[2] + 40, r[3] + 40]); this.stream(r)
  }
  private stream(r: [number, number, number, number]) {
    const on = this.cam.z * this.app.renderer.resolution > 0.33; this.chunkL.visible = on; if (!on) return; const now = this.t
    for (const [cx, cy] of A.chunks) {
      const x = cx * 1024, y = cy * 1024 - 4096, vis = x < r[2] && x + 1024 > r[0] && y < r[3] && y + 1024 > r[1], k = `${cx}_${cy}`; let q = this.chunks.get(k); if (q?.s) q.s.visible = vis; if (!vis) continue
      if (!q) this.chunks.set(k, (q = { s: null, used: now, busy: false })); q.used = now
      if (!q.s && !q.busy && this.busy < 4) { q.busy = true; this.busy++; const e = q; load(`t${k}.webp`).then((src) => { const s = new Sprite(new Texture({ source: src })); s.position.set(x, y); s.setSize(1024.6, 1024.6); e.s = s; this.chunkL.addChild(s) }, () => {}).finally(() => { e.busy = false; this.busy--; this.moved = true }) }
    }
    if (this.chunks.size > 44) { const old = [...this.chunks].filter(([, q]) => q.s && !q.s.visible).sort((a, b) => a[1].used - b[1].used).slice(0, this.chunks.size - 44); for (const [k, q] of old) { q.s!.destroy({ texture: true, textureSource: true }); this.chunks.delete(k) } }
  }
  biome(x: number, y: number) { return inside(x, y) ? ['中央草原', '雪峰高地', '赤砂荒漠', '火山灰原', '孢子濕地'][BIOME[idx(x, y)]!]! : '外海' }
  gpu() { const gl = (this.app.renderer as unknown as { gl?: WebGL2RenderingContext }).gl; if (!gl) return '不明'; const e = gl.getExtension('WEBGL_debug_renderer_info'); return String(gl.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : gl.RENDERER)) }
}
export { DEFS }
