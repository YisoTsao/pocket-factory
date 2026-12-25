import { Scene, type Ghost } from '../render/scene'
import { DEFS, FLOOR_TUBES, HOUSE_INGOTS, STATION_TUBES, type Kind } from '../sim/data'
import { FIX, idx, inside } from '../sim/map'
import { OPEN_MT, ORDERS } from '../sim/orders'
import { Sim, type FloorKind, type Save } from '../sim/sim'
import { claimWriter, keepBad, readSlots, writeSave } from './storage'
import { banner, toast, ui, type Tool } from './store'

export const TOOLS: { tool: NonNullable<Tool>; key: string }[] = [{ tool: { k: 'road' }, key: '1' }, ...(['mine', 'smelt', 'gear', 'tube', 'rubber', 'tire', 'bike', 'house'] as const).map((kind, i) => ({ tool: { k: 'bld' as const, kind }, key: String(i + 2) }))]
/** 礦山開放後多出來的工具 */
export const MT_TOOLS: typeof TOOLS = ([['station', '0'], ['copper', 'C'], ['wire', 'V'], ['cabin', 'B']] as const).map(([kind, key]) => ({ tool: { k: 'bld' as const, kind }, key }))
export const toolsNow = () => (game.sim.order >= OPEN_MT ? [...TOOLS, ...MT_TOOLS] : TOOLS)
type P2 = [number, number]
export class Game {
  scene = new Scene(); sim = Sim.fresh(); private acc = 0; private uiAt = 0
  private ptr = new Map<number, { x: number; y: number; x0: number; y0: number; pan: boolean; moved: boolean; b: number }>(); private hover: P2 | null = null; private drag: P2 | null = null; private anchor: P2 | null = null; private plan: (() => string | null) | null = null; private keys = new Set<string>(); private pinch = 0

  async start(el: HTMLElement) {
    const mine = await claimWriter(); ui.setState({ readOnly: !mine }); if (!mine) toast('另一個分頁正在玩，這裡的進度不會存檔', true); const old = await this.restore(); if (old) this.sim = old
    this.scene.lowMotion = ui.getState().lowMotion; await this.scene.init(el, this.sim, (p) => ui.setState({ load: p })); this.scene.onFrame = (dt) => this.tick(dt); this.home(); this.input(this.scene.app.canvas)
    setInterval(() => void this.save(), 20000); document.addEventListener('visibilitychange', () => { if (document.hidden) void this.save() }); ui.setState({ ready: true, intro: !old })
  }
  home() { const s = this.scene; s.center(s.h > s.w ? 18 : 16, 17, s.w < 900 ? (s.h > s.w ? 0.62 : 0.55) : Math.min(1, s.w / 1500)) }
  look(x: number, y: number) { this.scene.center(x, y, Math.max(this.scene.minZ, 0.5)) }
  hill() { this.scene.center(-20, 18, Math.max(this.scene.cam.z, 0.55)) }
  private tick(dt: number) {
    const v = ui.getState(); this.acc += dt * (v.intro ? 0 : v.speed); let n = 0; while (this.acc >= 50 && n++ < 16) { this.acc -= 50; this.sim.step() } if (n >= 16) this.acc = 0; this.flush()
    if ((this.uiAt += dt) > 200) { this.uiAt = 0; this.bump() }
    const K = this.keys; if (K.size) { const q = dt * 1.1; this.scene.pan((K.has('a') || K.has('arrowleft') ? q : 0) - (K.has('d') || K.has('arrowright') ? q : 0), (K.has('w') || K.has('arrowup') ? q : 0) - (K.has('s') || K.has('arrowdown') ? q : 0)) }
  }
  private flush() {
    const E = this.sim.ev; if (!E.length) return; this.sim.ev = []; this.scene.events(E)
    for (const e of E) if (e.t === 'order') { const o = ORDERS[e.i]!; banner(`委託完成：${o.title}`, o.done); void this.save(); if (e.i === 4 || e.i === ORDERS.length - 1) setTimeout(() => ui.setState({ finale: true }), 6800); if (e.i === OPEN_MT - 1) setTimeout(() => this.hill(), 2500) }
  }
  /** 測試用：快轉 */
  fast(sec: number) { for (let i = 0; i < sec * 20; i++) this.sim.step(); this.flush(); this.bump() }
  bump() { ui.setState((s) => ({ rev: s.rev + 1 })); if (ui.getState().sel && !this.sim.blds.has(ui.getState().sel)) this.select(0) }

  // ---------- 存檔 ----------
  private async restore(): Promise<Sim | null> {
    try { for (const q of await readSlots('main')) { try { if (q.bad) throw 0; return Sim.load(JSON.parse(q.slot.json) as Save) } catch { await keepBad('main', q.key === 'A' ? 'B' : 'A', q.slot.json); toast('最新存檔損壞，改用上一份備份', true) } } } catch { toast('這個瀏覽器無法讀取存檔，進度只會保留到關閉分頁', true) } return null
  }
  async save(): Promise<boolean> { const s = ui.getState(); if (s.readOnly || !s.ready || s.intro) return false; try { await writeSave('main', JSON.stringify(this.sim.save())); ui.setState({ savedAt: Date.now() }); return true } catch { toast('存檔失敗，請確認瀏覽器允許儲存資料', true); return false } }
  async reset() { this.select(0); this.setTool(null); this.sim = Sim.fresh(); this.scene.reset(this.sim); this.scene.dayT = 0; ui.setState({ intro: true, finale: false, banner: null }); this.home(); try { await writeSave('main', JSON.stringify(this.sim.save())) } catch { /* 下次自動存檔會再試 */ } }

  // ---------- 工具 ----------
  setTool(t: Tool) { this.anchor = this.drag = null; this.plan = null; ui.setState({ tool: t, pending: null }); if (t) this.select(0); this.hover = ui.getState().touch && t?.k === 'bld' ? this.scene.tileAt(this.scene.w / 2, this.scene.h * 0.42) : null; this.refresh() }
  select(id: number) { const b = this.sim.blds.get(id); ui.setState({ sel: b ? id : 0, adding: false }); this.scene.select(b ? id : 0) }
  private act(e: string | null, ok?: string) { if (e) toast(e, true); else if (ok) toast(ok); this.bump(); this.refresh(); return !e }
  undo() { this.act(this.sim.undo()) }
  addFloor(k: FloorKind) { if (this.act(this.sim.addFloor(ui.getState().sel, k))) ui.setState({ adding: false }) }
  dropFloor() { this.act(this.sim.dropFloor(ui.getState().sel)) }
  removeSel() { const id = ui.getState().sel; if (this.act(this.sim.remove(id))) this.select(0) }
  toggleFirst() { const b = this.sim.blds.get(ui.getState().sel); if (b) { b.first = !b.first; this.bump() } }
  copySel() { const b = this.sim.blds.get(ui.getState().sel); if (b && b.kind !== 'hall') this.setTool({ k: 'bld', kind: b.kind }) }
  private refresh() {
    const { tool } = ui.getState(); let g: Ghost = null, text = '', ok = false, bad = false; this.plan = null; const s = this.sim, h = this.hover
    if (tool && h) {
      if (tool.k === 'bld') { const n = DEFS[tool.kind].size, x = h[0] - ((n - 1) >> 1), y = h[1] - ((n - 1) >> 1), why = s.canPlace(tool.kind, x, y); ok = !why; bad = !!why; text = why ?? this.tip(tool.kind, x, y); g = { k: 'bld', kind: tool.kind, x, y, ok }; if (ok) this.plan = () => s.place(tool.kind, x, y) }
      else if (tool.k === 'road') { const a = this.drag ?? this.anchor, p = inside(...h) ? (a ? s.plan(idx(...a), idx(...h)) : !s.occ[idx(...h)] && !FIX[idx(...h)] ? [idx(...h)] : []) : null; const n = p ? p.filter((i) => !s.walk(i)).length : 0; ok = !!a && n > 0; bad = !!a && !p; g = { k: 'road', path: p ?? (inside(...h) ? [idx(...h)] : []), ok: !bad }; text = bad ? (a && a[0] < -5 !== h[0] < -5 ? '街道過不了河谷，兩岸要靠纜車' : '這裡接不過去') : a ? (n ? `鋪 ${n} 格街道` : p && p.length > 1 ? '已經連通了' : '拉到要連接的地方') : '從這裡開始鋪街道'; if (ok && p) this.plan = () => s.addRoad(p) }
      else { const a = this.drag ?? this.anchor ?? h, [L, R] = this.inRect(a, h); g = { k: 'rect', x0: a[0], y0: a[1], x1: h[0], y1: h[1] }; ok = L.length + R.length > 0; text = ok ? `拆除${R.length ? ` ${R.length} 棟建築` : ''}${L.length ? ` ${L.length} 格街道` : ''}` : '這裡沒有可以拆的東西'; if (ok) this.plan = () => { let e: string | null = null; for (const id of R) e = s.remove(id) ?? e; s.delRoad(L); return e } }
    } else if (tool) text = tool.k === 'road' ? '從一棟建築拖到另一棟，或拖到廣場' : tool.k === 'del' ? '點選或拖曳要拆的範圍' : DEFS[tool.kind].note
    this.scene.ghost(g); const p = tool ? { text, ok, bad } : null, q = ui.getState().pending; if (p?.text !== q?.text || p?.ok !== q?.ok || p?.bad !== q?.bad) ui.setState({ pending: p })
  }
  /** 放下之前先說會接到誰 */
  private tip(k: Kind, x: number, y: number): string {
    const s = this.sim, n = DEFS[k].size, near = new Set<string>(); let road = false; if (k === 'house') { for (const i of this.edge(x, y, n)) if (s.walk(i)) road = true; return `蓋民宅，用 ${HOUSE_INGOTS} 個鐵錠${road ? '' : '（記得接街道）'}` }
    if (k === 'station') { const m = x < -5 ? 1 : 0, lone = s.stations(1 - m).some((b) => !s.lineOf(b.id)); return `蓋纜車站，用 ${STATION_TUBES} 根鋼管。${lone ? '會和對岸的纜車站接通' : m ? '小鎮也要蓋一座才會通車' : '對岸礦山也要蓋一座才會通車'}` }
    for (const i of this.edge(x, y, n)) { if (s.walk(i)) road = true; const b = s.blds.get(s.occ[i]!); if (!b || b.kind === 'house') continue; const o = DEFS[k].out; if ((o && b.kind !== 'hall' && s.cap(b, o)) || b.kind === 'station' || DEFS[k].in.some(([it]) => s.makes(b, it))) near.add(DEFS[b.kind].name) }
    return near.size ? `緊貼${[...near].join('、')}，隔牆直送` : road ? '靠街道，送貨員會來搬' : `蓋${DEFS[k].name}，之後再接街道`
  }
  private edge(x: number, y: number, n: number) { const L: number[] = []; for (let k = 0; k < n; k++) for (const [a, b] of [[x + k, y - 1], [x + n, y + k], [x + k, y + n], [x - 1, y + k]] as const) if (inside(a, b)) L.push(idx(a, b)); return L }
  private inRect(a: P2, b: P2): [number[], number[]] { const L: number[] = [], R = new Set<number>(), s = this.sim; for (let y = Math.min(a[1], b[1]); y <= Math.max(a[1], b[1]); y++) for (let x = Math.min(a[0], b[0]); x <= Math.max(a[0], b[0]); x++) { if (!inside(x, y)) continue; const i = idx(x, y); if (s.road[i]) L.push(i); if (s.occ[i]! > 1) R.add(s.occ[i]!) } return [L, [...R]] }
  commit() { const p = this.plan; if (!p) { const q = ui.getState().pending; if (q?.bad) toast(q.text, true); return } this.plan = null; const t = ui.getState().tool; this.drag = this.anchor = null; const e = p(); if (ui.getState().touch) this.hover = null; if (e) toast(e, true); else if (t?.k === 'bld' && t.kind === 'house' && this.sim.stock.ingot < HOUSE_INGOTS) { this.bump(); this.setTool(null); return } else if (t?.k === 'bld' && t.kind === 'station') { this.bump(); this.setTool(null); return } this.bump(); this.refresh() }
  cancel() { if (this.drag || this.anchor) { this.drag = this.anchor = null; this.refresh() } else if (ui.getState().tool) this.setTool(null); else this.select(0) }

  // ---------- 輸入 ----------
  private aim(px: number, py: number): P2 { const t = this.scene.tileAt(px, py), k = ui.getState().tool?.k; if (k === 'bld') return t; const b = this.sim.blds.get(this.scene.pick(px, py)); return b && !this.sim.occ[inside(...t) ? idx(...t) : 0] ? [Math.min(b.x + b.n - 1, Math.max(b.x, t[0])), Math.min(b.y + b.n - 1, Math.max(b.y, t[1]))] : t }
  private move(px: number, py: number) { const t = this.aim(px, py); if (this.hover && t[0] === this.hover[0] && t[1] === this.hover[1]) return; this.hover = t; if (ui.getState().tool) this.refresh() }
  private gap() { const [a, b] = [...this.ptr.values()]; return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0 }
  private input(c: HTMLCanvasElement) {
    c.style.touchAction = 'none'; c.addEventListener('contextmenu', (e) => e.preventDefault())
    c.addEventListener('pointerdown', (e) => {
      try { c.setPointerCapture(e.pointerId) } catch { /* 指標已離開 */ } const touch = e.pointerType !== 'mouse'; if (touch !== ui.getState().touch) ui.setState({ touch }); const { tool } = ui.getState()
      this.ptr.set(e.pointerId, { x: e.offsetX, y: e.offsetY, x0: e.offsetX, y0: e.offsetY, b: e.button, pan: e.button !== 0 || !tool || (touch && tool.k === 'bld'), moved: false })
      if (this.ptr.size === 2) { for (const p of this.ptr.values()) { p.pan = true; p.moved = true } this.drag = null; this.pinch = this.gap(); this.refresh(); return }
      if (e.button === 0 && tool && !(touch && tool.k === 'bld')) { this.hover = this.aim(e.offsetX, e.offsetY); if (tool.k === 'bld') { this.refresh(); this.commit(); return } if (!this.anchor) this.drag = this.hover; this.refresh() }
    })
    c.addEventListener('pointermove', (e) => {
      const p = this.ptr.get(e.pointerId); if (!p) { if (e.pointerType === 'mouse') this.move(e.offsetX, e.offsetY); return } const dx = e.offsetX - p.x, dy = e.offsetY - p.y; if (!p.moved && Math.hypot(e.offsetX - p.x0, e.offsetY - p.y0) < (e.pointerType === 'mouse' ? 4 : 10)) return; p.moved = true; p.x = e.offsetX; p.y = e.offsetY
      if (this.ptr.size === 2) { const g = this.gap(), [a, b] = [...this.ptr.values()]; this.scene.pan(dx / 2, dy / 2); if (this.pinch > 0 && g > 0) this.scene.zoomAt((a!.x + b!.x) / 2, (a!.y + b!.y) / 2, g / this.pinch); this.pinch = g; return }
      if (p.pan) this.scene.pan(dx, dy); else this.move(e.offsetX, e.offsetY)
    })
    const up = (e: PointerEvent) => {
      const p = this.ptr.get(e.pointerId); if (!p) return; const multi = this.ptr.size > 1; this.ptr.delete(e.pointerId); if (multi || e.type === 'pointercancel') { this.drag = null; this.refresh(); return } const touch = e.pointerType !== 'mouse', { tool } = ui.getState()
      if (p.pan) { if (p.moved) return; if (p.b === 2) this.cancel(); else if (tool?.k === 'bld') { this.hover = this.aim(e.offsetX, e.offsetY); this.refresh() } else if (p.b === 0) this.select(this.scene.pick(e.offsetX, e.offsetY)); return }
      if (!tool || tool.k === 'bld') return; const a = this.drag, far = a && this.hover && (a[0] !== this.hover[0] || a[1] !== this.hover[1])
      // 拖曳：放開就完成。點一下：先記起點，再點終點
      if (tool.k === 'road') { if (a && !far) { this.anchor = a; this.drag = null; this.refresh() } else { this.commit(); this.drag = this.anchor = null } }
      else if (touch) { this.anchor = this.anchor ?? a; this.drag = null; this.refresh() } else { this.commit(); this.drag = null }
    }
    c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up); c.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse' && !this.ptr.size && !this.anchor) { this.hover = null; this.refresh() } })
    c.addEventListener('wheel', (e) => { e.preventDefault(); this.scene.zoomAt(e.offsetX, e.offsetY, Math.exp(-Math.max(-160, Math.min(160, e.deltaY * (e.deltaMode ? 30 : 1))) * 0.0016)) }, { passive: false })
    addEventListener('keydown', (e) => {
      const s = ui.getState(); if (e.target instanceof HTMLInputElement) return; const k = e.key.toLowerCase(); if ((e.ctrlKey || e.metaKey) && k === 'z') { e.preventDefault(); this.undo(); return } if (e.ctrlKey || e.metaKey || e.altKey) return
      if (s.intro || s.finale || s.menu) { if (k === 'escape') ui.setState({ menu: false, finale: false }); return }
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) { this.keys.add(k); if (k.startsWith('arrow')) e.preventDefault(); return } if (e.repeat) return
      if (k === 'escape') this.cancel(); else if (k === 'q') this.copySel(); else if (k === 'x') this.setTool(s.tool?.k === 'del' ? null : { k: 'del' }); else if (k === 'z') this.undo(); else if ((k === 'delete' || k === 'backspace') && s.sel) this.removeSel()
      else if (k === ' ' && !(e.target instanceof HTMLButtonElement)) { e.preventDefault(); ui.setState({ speed: s.speed ? 0 : 1 }) } else if (k === 'h') this.home(); else if (k === 'm') this.hill(); else { const t = toolsNow().find((q) => q.key.toLowerCase() === k); if (t) this.setTool(t.tool) }
    })
    addEventListener('keyup', (e) => this.keys.delete(e.key.toLowerCase())); addEventListener('blur', () => { this.keys.clear(); this.ptr.clear(); this.drag = null })
  }
}
export const game = new Game()
export { FLOOR_TUBES, HOUSE_INGOTS, STATION_TUBES }
