import { Scene, type Ghost } from '../render/scene'
import { DEFS, type Kind } from '../sim/data'
import { GOALS } from '../sim/goals'
import { N, idx, inside } from '../sim/map'
import { route, type Path } from '../sim/route'
import { size, type Cmd, type Save } from '../sim/sim'
import type { FromWorker, ToWorker } from '../worker/protocol'
import { claimWriter, keepBad, readSlots, writeSave } from './storage'
import { toast, ui, type BenchResult, type Tool } from './store'

export const TOOLS: { tool: NonNullable<Tool>; key: string }[] = [
  { tool: { k: 'belt' }, key: '1' }, { tool: { k: 'bld', kind: 'miner' }, key: '2' }, { tool: { k: 'bld', kind: 'furnace' }, key: '3' }, { tool: { k: 'bld', kind: 'press' }, key: '4' }, { tool: { k: 'bld', kind: 'mill' }, key: '5' }, { tool: { k: 'bld', kind: 'assembler' }, key: '6' }, { tool: { k: 'bld', kind: 'split' }, key: '7' }, { tool: { k: 'bld', kind: 'warehouse' }, key: '8' },
]
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

export class Game {
  scene = new Scene(); private w!: Worker; private seq = 0; private acks = new Map<number, (v: string | null) => void>(); private saves = new Map<number, (v: string) => void>()
  private ptr = new Map<number, { x: number; y: number; x0: number; y0: number; b: number; pan: boolean; moved: boolean }>(); private hover: [number, number] | null = null; private drag: [number, number] | null = null; private anchor: [number, number] | null = null; private xFirst = true
  private plan: Cmd | null = null; private keys = new Set<string>(); private pinch = 0; private lastPlace: [number, number] | null = null

  async start(el: HTMLElement) {
    this.scene.lowMotion = ui.getState().lowMotion
    await this.scene.init(el, (p) => ui.setState({ load: p }))
    this.w = new Worker(new URL('../worker/worker.ts', import.meta.url), { type: 'module' }); this.w.onmessage = (e) => this.on(e.data as FromWorker); this.w.onerror = (e) => ui.setState({ fatal: `模擬程式無法啟動：${e.message}` })
    const mine = await claimWriter(); ui.setState({ readOnly: !mine }); if (!mine) toast('另一個分頁正在玩，這裡的進度不會存檔', true)
    const save = await this.restore(); this.send({ t: 'init', ...(save ? { save } : {}) })
    this.scene.onView = (r) => { this.send({ t: 'view', r }); const s = this.scene, t = s.tileAt(s.w / 2, s.h / 2); ui.setState({ zoom: s.cam.z, cam: { x: s.cam.x, y: s.cam.y, w: s.w / s.cam.z, h: s.h / s.cam.z }, place: s.biome(...t) }) }
    this.scene.onFrame = (dt, real) => this.tick(dt, real); this.scene.center(118, 122, this.scene.w < 900 ? 0.62 : 0.95); this.input(this.scene.app.canvas)
    setInterval(() => void this.save(), 30000); document.addEventListener('visibilitychange', () => { if (document.hidden) void this.save() }); ui.setState({ ready: true })
  }
  send(m: ToWorker, t?: Transferable[]) { this.w.postMessage(m, t ?? []) }
  private on(m: FromWorker) {
    if (m.t === 'frame') { this.scene.setFrame(m); this.send({ t: 'buf', b: m.buf }, [m.buf]) }
    else if (m.t === 'topo') { this.scene.setTopo(m); const s = ui.getState().sel; if (s && !this.scene.mirror.blds.has(s)) this.select(0); else this.scene.drawOver(); this.refresh() }
    else if (m.t === 'slow') { const g = ui.getState().slow?.goal; ui.setState({ slow: m, detail: m.detail }); this.scene.setStatus(m.st); if (g !== undefined && m.goal > g && !ui.getState().bench) { toast(`目標完成：${GOALS[g]!.title}`); void this.save() } }
    else if (m.t === 'ack') { this.acks.get(m.id)?.(m.err); this.acks.delete(m.id) }
    else if (m.t === 'saved') { this.saves.get(m.id)?.(m.json); this.saves.delete(m.id) }
    else if (m.t === 'bad') toast(`存檔讀不進來：${m.msg}`, true)
  }
  cmd(c: Cmd): Promise<string | null> { const id = ++this.seq; this.send({ t: 'cmd', id, c }); return new Promise((r) => this.acks.set(id, r)) }
  ask(m: { t: 'fast'; ticks: number } | { t: 'demo' }): Promise<string | null> { const id = ++this.seq; this.send({ ...m, id }); return new Promise((r) => this.acks.set(id, r)) }

  // ---------- 存檔 ----------
  private async restore(): Promise<Save | undefined> {
    try { const L = await readSlots('main'); for (const q of L) { if (q.bad) { await keepBad('main', q.key === 'A' ? 'B' : 'A', q.slot.json); toast('最新存檔損壞，改用上一份備份', true); continue } return JSON.parse(q.slot.json) as Save } } catch { toast('這個瀏覽器無法讀取存檔，進度只會保留到關閉分頁', true) } return undefined
  }
  async save(): Promise<boolean> {
    if (ui.getState().readOnly || !ui.getState().ready) return false; const id = ++this.seq; this.send({ t: 'save', id }); const json = await new Promise<string>((r) => this.saves.set(id, r))
    try { await writeSave('main', json); ui.setState({ savedAt: Date.now() }); return true } catch { toast('存檔失敗，請確認瀏覽器允許儲存資料', true); return false }
  }
  async reset() { this.select(0); this.setTool(null); this.send({ t: 'init' }); await wait(50); await this.save(); this.scene.center(118, 122); toast('已重新開始') }
  async demo() { ui.setState({ menu: false }); const e = await this.ask({ t: 'demo' }); if (e) toast(e, true); else { toast('示範底盤產線蓋好了，按 Z 或復原可以一步一步拆掉'); this.scene.center(121, 126, Math.min(0.9, Math.max(0.5, this.scene.w / 1500))) } }

  // ---------- 工具 ----------
  setTool(t: Tool) { this.anchor = this.drag = null; this.plan = null; this.lastPlace = null; ui.setState({ tool: t, pending: null }); if (t) this.select(0); if (ui.getState().touch && t?.k === 'bld') this.hover = this.scene.tileAt(this.scene.w / 2, this.scene.h * 0.45); this.refresh() }
  select(id: number) { ui.setState({ sel: id, detail: null }); this.scene.select(id); this.send({ t: 'select', id }) }
  rotate() { const t = ui.getState().tool; if (t?.k === 'belt') this.xFirst = !this.xFirst; else ui.setState((s) => ({ rot: (s.rot + 1) % 4 })); this.refresh() }
  setSpeed(v: number) { ui.setState({ speed: v }); this.send({ t: 'speed', v }) }
  async undo() { const e = await this.cmd({ t: 'undo' }); if (e) toast(e) }
  async removeSel() { const b = this.scene.mirror.blds.get(ui.getState().sel); if (!b) return; const e = await this.cmd({ t: 'remove', x0: b.x, y0: b.y, x1: b.x, y1: b.y }); if (e) toast(e, true); this.select(0) }
  pickTool() { const id = ui.getState().sel || this.hoverId(); const b = this.scene.mirror.blds.get(id); if (b && b.kind !== 'core') { this.setTool({ k: 'bld', kind: b.kind }); ui.setState({ rot: b.r }) } else if (this.hover && inside(...this.hover) && this.scene.mirror.belt[idx(...this.hover)]! >= 0) this.setTool({ k: 'belt' }); this.refresh() }
  private hoverId() { return this.hover && inside(...this.hover) ? this.scene.mirror.occ[idx(...this.hover)]! : 0 }
  private origin(k: Kind, t: [number, number]): [number, number] { const [w, d] = size(k, ui.getState().rot); return [t[0] - ((w - 1) >> 1), t[1] - ((d - 1) >> 1)] }
  /** 依目前的工具與位置，重算預覽與待確認的動作 */
  private refresh() {
    const { tool, rot, touch } = ui.getState(); let g: Ghost = null; this.plan = null; let text = '', ok = false, bad = false
    if (tool && this.hover) {
      if (tool.k === 'bld') { const [x, y] = this.origin(tool.kind, this.hover), why = this.scene.mirror.canPlace(tool.kind, x, y, rot); g = { k: 'bld', kind: tool.kind, x, y, r: rot, ok: !why }; ok = !why; bad = !!why; text = why ?? `蓋${DEFS[tool.kind].name}`; if (ok) this.plan = { t: 'place', kind: tool.kind, x, y, r: rot } }
      else if (tool.k === 'belt') {
        const a = this.drag ?? this.anchor; const r: { path: Path; err: string | null } = a ? route(this.scene.mirror, a, this.hover, this.xFirst) : { path: inside(...this.hover) && !this.scene.mirror.occ[idx(...this.hover)] ? [[...this.hover, 0]] : [], err: null }
        g = { k: 'belt', path: r.path, ok: !r.err }; ok = !!a && !r.err && r.path.length > 0; bad = !!r.err; text = r.err ?? (a ? (ok ? `輸送帶 ${r.path.length} 格` : '點終點，或直接點另一座建築') : '點起點：空地或建築的出料口'); if (ok) this.plan = { t: 'belt', path: r.path }
      } else { const a = this.drag ?? this.anchor ?? this.hover; g = { k: 'rect', x0: a[0], y0: a[1], x1: this.hover[0], y1: this.hover[1] }; const n = this.count(a, this.hover); ok = n > 0; text = ok ? `拆除 ${n} 項` : '這裡沒有可以拆的東西'; if (ok) this.plan = { t: 'remove', x0: a[0], y0: a[1], x1: this.hover[0], y1: this.hover[1] } }
    } else if (tool) text = tool.k === 'belt' ? '點起點：空地或建築的出料口' : '點地圖選位置'
    this.scene.ghost(g); const p = tool ? { text, ok, bad } : null, q = ui.getState().pending; if (p?.text !== q?.text || p?.ok !== q?.ok || !p !== !q) ui.setState({ pending: p }); void touch
  }
  private count(a: [number, number], b: [number, number]) { const m = this.scene.mirror, s = new Set<number>(); let n = 0; for (let y = Math.max(0, Math.min(a[1], b[1])); y <= Math.min(N - 1, Math.max(a[1], b[1])); y++) for (let x = Math.max(0, Math.min(a[0], b[0])); x <= Math.min(N - 1, Math.max(a[0], b[0])); x++) { const i = idx(x, y); if (m.belt[i]! >= 0) n++; const o = m.occ[i]!; if (o && m.blds.get(o)?.kind !== 'core') s.add(o) } return n + s.size }
  async commit() {
    const p = this.plan, t = ui.getState().tool; if (!p) { const q = ui.getState().pending; if (q?.bad) toast(q.text, true); return } this.plan = null; const e = await this.cmd(p); if (e) toast(e, true)
    this.drag = null; this.anchor = null; if (t?.k === 'belt' && ui.getState().touch) this.hover = null; this.refresh()
  }
  cancel() { if (this.drag || this.anchor) { this.drag = this.anchor = null; this.refresh() } else if (ui.getState().tool) this.setTool(null); else this.select(0) }

  // ---------- 輸入 ----------
  private input(c: HTMLCanvasElement) {
    c.style.touchAction = 'none'; c.addEventListener('contextmenu', (e) => e.preventDefault())
    c.addEventListener('pointerdown', (e) => {
      if (ui.getState().bench) return; try { c.setPointerCapture(e.pointerId) } catch { /* 指標已離開 */ } const touch = e.pointerType !== 'mouse'; if (touch !== ui.getState().touch) ui.setState({ touch }); const { tool } = ui.getState()
      this.ptr.set(e.pointerId, { x: e.offsetX, y: e.offsetY, x0: e.offsetX, y0: e.offsetY, b: e.button, pan: e.button !== 0 || !tool, moved: false })
      if (this.ptr.size === 2) { for (const p of this.ptr.values()) { p.pan = true; p.moved = true } this.drag = null; this.pinch = this.gap(); this.refresh(); return }
      if (e.button === 0 && tool) { this.hover = this.aim(e.offsetX, e.offsetY); if (tool.k !== 'bld' && !(touch && this.anchor)) this.drag = this.hover; this.refresh(); if (!touch && tool.k === 'bld') { this.lastPlace = this.hover; void this.commit() } }
    })
    c.addEventListener('pointermove', (e) => {
      if (ui.getState().bench) return; const p = this.ptr.get(e.pointerId); if (!p) { if (e.pointerType === 'mouse') this.move(e.offsetX, e.offsetY); return }
      const dx = e.offsetX - p.x, dy = e.offsetY - p.y; if (!p.moved && Math.hypot(e.offsetX - p.x0, e.offsetY - p.y0) < (e.pointerType === 'mouse' ? 4 : 10)) return
      if (!p.moved) { p.moved = true; p.x = e.offsetX; p.y = e.offsetY; if (p.pan) return } p.x = e.offsetX; p.y = e.offsetY
      if (this.ptr.size === 2) { const g = this.gap(); const [a, b] = [...this.ptr.values()]; this.scene.pan(dx / 2, dy / 2); if (this.pinch > 0 && g > 0) this.scene.zoomAt((a!.x + b!.x) / 2, (a!.y + b!.y) / 2, g / this.pinch); this.pinch = g; return }
      if (p.pan) this.scene.pan(dx, dy); else { this.move(e.offsetX, e.offsetY); const t = ui.getState().tool; if (e.pointerType === 'mouse' && t?.k === 'bld' && this.lastPlace && this.plan) { this.lastPlace = this.hover; void this.commit() } }
    })
    const up = (e: PointerEvent) => {
      const p = this.ptr.get(e.pointerId); if (!p) return; const multi = this.ptr.size > 1; this.ptr.delete(e.pointerId); this.lastPlace = null; if (multi || e.type === 'pointercancel') { if (e.type === 'pointercancel') { this.drag = null; this.refresh() } return } const touch = e.pointerType !== 'mouse', { tool } = ui.getState()
      if (p.pan) { if (!p.moved) { if (p.b === 2) this.cancel(); else if (p.b === 0 && !tool) this.select(this.scene.pick(e.offsetX, e.offsetY)) } return }
      if (!tool || tool.k === 'bld') return
      if (!touch) { if (this.drag && !p.moved && tool.k === 'belt') { if (this.anchor && this.anchor !== this.drag) { this.drag = this.anchor; this.refresh(); void this.commit() } else { this.anchor = this.drag; this.drag = null; this.refresh() } } else void this.commit(); return }
      // 觸控：拖曳或點兩下決定範圍，再按確認
      if (p.moved && this.drag) this.anchor = this.drag; else if (!this.anchor) this.anchor = this.drag; this.drag = null; this.refresh()
    }
    c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up)
    c.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse' && !this.ptr.size && !this.anchor) { this.hover = null; this.refresh() } })
    c.addEventListener('wheel', (e) => { e.preventDefault(); if (!ui.getState().bench) this.scene.zoomAt(e.offsetX, e.offsetY, Math.exp(-Math.max(-160, Math.min(160, e.deltaY * (e.deltaMode ? 30 : 1))) * 0.0016)) }, { passive: false })
    addEventListener('keydown', (e) => {
      const s = ui.getState(); if (e.target instanceof HTMLInputElement || s.bench) return; const k = e.key.toLowerCase()
      if ((e.ctrlKey || e.metaKey) && k === 'z') { e.preventDefault(); void this.undo(); return } if (e.ctrlKey || e.metaKey || e.altKey) return
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) { this.keys.add(k); if (k.startsWith('arrow')) e.preventDefault(); return } if (e.repeat) return
      if (k === 'escape') { if (s.result) ui.setState({ result: null }); else if (s.menu) ui.setState({ menu: false }); else this.cancel() }
      else if (k === 'r') this.rotate(); else if (k === 'q') this.pickTool(); else if (k === 'x') this.setTool(s.tool?.k === 'del' ? null : { k: 'del' }); else if (k === 'z') void this.undo(); else if ((k === 'delete' || k === 'backspace') && s.sel) void this.removeSel()
      else if (k === ' ' && !(e.target instanceof HTMLButtonElement)) { e.preventDefault(); this.setSpeed(s.speed ? 0 : 1) } else if (k === 'h') this.scene.center(119, 119); else { const t = TOOLS.find((q) => q.key === k); if (t) this.setTool(t.tool) }
    })
    addEventListener('keyup', (e) => this.keys.delete(e.key.toLowerCase())); addEventListener('blur', () => { this.keys.clear(); this.ptr.clear(); this.drag = null })
  }
  private gap() { const [a, b] = [...this.ptr.values()]; return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0 }
  /** 指到的格。鋪輸送帶時，點建築的任何部位都算點到那座建築 */
  private aim(px: number, py: number): [number, number] { const t = this.scene.tileAt(px, py); if (ui.getState().tool?.k !== 'belt') return t; const b = this.scene.mirror.blds.get(this.scene.pick(px, py)); if (!b) return t; const [w, d] = size(b.kind, b.r); return [Math.min(b.x + w - 1, Math.max(b.x, t[0])), Math.min(b.y + d - 1, Math.max(b.y, t[1]))] }
  private move(px: number, py: number) { const t = this.aim(px, py); if (this.hover && t[0] === this.hover[0] && t[1] === this.hover[1]) return; this.hover = t; if (ui.getState().tool) this.refresh() }
  private deltas: number[] | null = null
  private tick(dt: number, real: number) {
    this.deltas?.push(real); const K = this.keys; if (!K.size || ui.getState().bench) return; const v = dt * 1.1; this.scene.pan((K.has('a') || K.has('arrowleft') ? v : 0) - (K.has('d') || K.has('arrowright') ? v : 0), (K.has('w') || K.has('arrowup') ? v : 0) - (K.has('s') || K.has('arrowdown') ? v : 0))
  }

  // ---------- 效能測試 ----------
  async bench(n = 20000, sec = 8) {
    if (ui.getState().bench) return; await this.save(); this.select(0); this.setTool(null); const s = this.scene, back = { ...s.cam }, fps0 = s.app.ticker.maxFPS; ui.setState({ menu: false, result: null, bench: { phase: '準備 2 萬件物品', left: 0 } })
    s.app.ticker.maxFPS = 0; s.treesOn = true; this.send({ t: 'bench', on: true, n }); let hidden = false; const hid = () => { if (document.hidden) hidden = true }; document.addEventListener('visibilitychange', hid)
    // 把 2 萬件全部放進畫面所需的縮放
    const B = await this.until(() => (s.topo?.bench ? s.topo.belts : null)); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (let k = 0; k < B.length; k += 3) { const [a, b] = s.px((B[k]! % N) + 0.5, ((B[k]! / N) | 0) + 0.5); x0 = Math.min(x0, a); x1 = Math.max(x1, a); y0 = Math.min(y0, b); y1 = Math.max(y1, b) }
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, fit = Math.min(s.w / (x1 - x0 + 80), s.h / (y1 - y0 + 80)); s.minZ = Math.min(0.05, fit)
    const scenes: [string, (t: number) => void][] = [
      ['2 萬件全部在畫面內', () => { s.cam.z = fit; s.cam.x = cx; s.cam.y = cy; s.pan(0, 0) }],
      ['中距離平移', (t) => { s.cam.z = Math.max(fit, 0.5); s.cam.x = cx + Math.sin(t * 6.28) * (x1 - x0) * 0.25; s.cam.y = cy + Math.cos(t * 6.28) * (y1 - y0) * 0.2; s.pan(0, 0) }],
      ['縮放來回', (t) => { s.cam.z = Math.exp(Math.log(Math.max(fit, 0.3)) + (Math.sin(t * 12.56 - 1.57) / 2 + 0.5) * Math.log(1.4 / Math.max(fit, 0.3))); s.cam.x = cx; s.cam.y = cy; s.pan(0, 0) }],
    ]
    const rows: BenchResult['rows'] = [], ms: number[] = [], mx: number[] = []; let maxN = 0
    for (const [name, f] of scenes) {
      f(0); ui.setState({ bench: { phase: name, left: sec } }); await wait(1200); const a = (this.deltas = [] as number[]), t0 = performance.now(); let shown = 0, cnt = 0
      while (performance.now() - t0 < sec * 1000) { f((performance.now() - t0) / (sec * 1000)); shown += s.shown; cnt++; await new Promise((r) => requestAnimationFrame(r)); const left = Math.ceil(sec - (performance.now() - t0) / 1000); if (ui.getState().bench?.left !== left) { ui.setState({ bench: { phase: name, left } }); const q = ui.getState().slow; if (q) { ms.push(q.ms); mx.push(q.msMax) } } }
      this.deltas = null; const d = a.slice(2).sort((p, q) => p - q), tot = d.reduce((p, q) => p + q, 0), at = (p: number) => d[Math.min(d.length - 1, Math.floor(d.length * p))] ?? 0; maxN = Math.max(maxN, s.shown); rows.push({ name, items: Math.round(shown / cnt), fps: (d.length * 1000) / tot, p95: at(0.95), low: 1000 / at(0.99) })
    }
    document.removeEventListener('visibilitychange', hid); this.send({ t: 'bench', on: false, n: 0 }); s.minZ = 0.3; s.app.ticker.maxFPS = fps0; Object.assign(s.cam, back); s.pan(0, 0)
    const touch = matchMedia('(pointer: coarse)').matches, need = touch ? 30 : 60; const avg = ms.reduce((p, q) => p + q, 0) / Math.max(1, ms.length)
    ui.setState({ bench: null, result: { when: new Date().toLocaleString('zh-TW'), items: maxN, belts: B.length / 3, rows, sim: avg, simMax: Math.max(0, ...mx), screen: `${Math.round(s.w)}×${Math.round(s.h)}，像素倍率 ${s.app.renderer.resolution}`, gpu: s.gpu(), touch, pass: rows.every((r) => r.fps >= need * 0.95), hidden } })
  }
  private async until<T>(f: () => T | null): Promise<T> { for (;;) { const v = f(); if (v) return v; await wait(30) } }
}
export const game = new Game()
