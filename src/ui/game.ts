import { Scene, type Ghost } from '../render/scene'
import { DEFS, FLOOR_TUBES, HOUSE_INGOTS, STATION_TUBES, type Kind } from '../sim/data'
import { FIX, idx, inside } from '../sim/map'
import { OPEN_MT, ORDERS, okey } from '../sim/orders'
import { Sim, type FloorKind, type Save } from '../sim/sim'
import { detect, msg, setLang, type Lang, type Msg } from '../i18n'
import { sound } from './audio'
import { claimWriter, keepBad, readSet, readSetSync, readSlots, writeSave, writeSet, type Settings } from './storage'
import { reward, say, toast, ui, type Tool } from './store'

export const TOOLS: { tool: NonNullable<Tool>; key: string }[] = [{ tool: { k: 'road' }, key: '1' }, ...(['mine', 'smelt', 'gear', 'tube', 'rubber', 'tire', 'bike', 'house'] as const).map((kind, i) => ({ tool: { k: 'bld' as const, kind }, key: String(i + 2) }))]
/** 礦山開放後多出來的工具 */
export const MT_TOOLS: typeof TOOLS = ([['station', '0'], ['copper', 'C'], ['wire', 'V'], ['cabin', 'B']] as const).map(([kind, key]) => ({ tool: { k: 'bld' as const, kind }, key }))
export const toolsNow = () => (game.sim.order >= OPEN_MT ? [...TOOLS, ...MT_TOOLS] : TOOLS)
type P2 = [number, number]
export class Game {
  scene = new Scene(); sim = Sim.fresh(); private acc = 0; private uiAt = 0
  private ptr = new Map<number, { x: number; y: number; x0: number; y0: number; pan: boolean; moved: boolean; b: number }>(); private hover: P2 | null = null; private drag: P2 | null = null; private anchor: P2 | null = null; private plan: (() => Msg | null) | null = null; private fresh: P2[] = []; private prefs: Settings = { ver: 1 }; private hold = false; private busy: Promise<boolean> | null = null; private was: { o: number; ok: boolean[] } = { o: -1, ok: [] }; private keys = new Set<string>(); private pinch = 0

  async start(el: HTMLElement) {
    const early = readSetSync(); this.usePrefs(early ?? { ver: 1 }); if (!early) { const late = await readSet(); if (late) this.usePrefs(late) }
    const mine = await claimWriter(() => void this.takeOver()); if (!mine) ui.setState({ other: 'busy' }); const old = await this.restore(); if (old) this.sim = old
    this.scene.lowMotion = ui.getState().lowMotion; await this.scene.init(el, this.sim, (p) => ui.setState({ load: p })); this.scene.onFrame = (dt) => this.tick(dt); this.home(); this.input(this.scene.app.canvas)
    setInterval(() => void this.save(), 20000); setInterval(() => { if (ui.getState().saveErr) void this.save() }, 5000)
    document.addEventListener('visibilitychange', () => { sound.hold(document.hidden); if (document.hidden) void this.save() }); for (const k of ['pointerdown', 'keydown'] as const) addEventListener(k, () => sound.wake(), true)
    addEventListener('beforeunload', (e) => { if (ui.getState().saveErr) e.preventDefault() }); ui.setState({ ready: true, intro: !old && !ui.getState().gate })
  }
  // ---------- 設定 ----------
  private usePrefs(p: Settings) { this.prefs = p; const l = p.lang ?? detect(), u = ui.getState(), v = { lang: l, lowMotion: p.low ?? u.lowMotion, music: p.music ?? true, sfx: p.sfx ?? true }; setLang(l); sound.music = v.music; sound.sfx = v.sfx; sound.apply(); this.scene.lowMotion = v.lowMotion; ui.setState(v) }
  setPref(p: Partial<Settings>) { this.usePrefs({ ...this.prefs, ...p }); void writeSet(this.prefs); void this.save(); if (p.lang) this.scene.relabel() }
  setLang(l: Lang) { this.setPref({ lang: l }) }
  home() { const s = this.scene; s.center(s.h > s.w ? 18 : 16, 17, s.w < 900 ? (s.h > s.w ? 0.62 : 0.55) : Math.min(1, s.w / 1500)) }
  look(x: number, y: number) { this.scene.center(x, y, Math.max(this.scene.minZ, 0.5)) }
  hill() { this.scene.center(-20, 18, Math.max(this.scene.cam.z, 0.55)) }
  private tick(dt: number) {
    const v = ui.getState(); this.acc += dt * (v.intro || v.gate ? 0 : v.speed); let n = 0; while (this.acc >= 50 && n++ < 16) { this.acc -= 50; this.sim.step() } if (n >= 16) this.acc = 0; this.flush()
    if ((this.uiAt += dt) > 200) { this.uiAt = 0; this.bump() }
    const K = this.keys; if (K.size) { this.scene.stay(); const q = dt * 1.1; this.scene.pan((K.has('a') || K.has('arrowleft') ? q : 0) - (K.has('d') || K.has('arrowright') ? q : 0), (K.has('w') || K.has('arrowup') ? q : 0) - (K.has('s') || K.has('arrowdown') ? q : 0)) }
  }
  private flush() {
    const E = this.sim.ev; if (!E.length) return; this.sim.ev = []; this.scene.events(E)
    for (const e of E) if (e.t === 'got') sound.play('got'); else if (e.t === 'order') { reward(e.i); sound.play('order'); void this.save(); if (e.i === 4 || e.i === ORDERS.length - 1) setTimeout(() => ui.setState({ finale: true }), 6800); if (e.i === OPEN_MT - 1) setTimeout(() => this.hill(), 2500); else if (!ui.getState().tool && !this.ptr.size) { const st = this.sim.lines[0] && this.sim.blds.get(this.sim.lines[0].b); this.scene.tour(...(e.i === 6 && st ? [st.x + 1, st.y + 1] as const : e.i === 8 ? [-9, 18] as const : [19, 19] as const)) } }
  }
  /** 測試用：快轉 */
  fast(sec: number) { for (let i = 0; i < sec * 20; i++) this.sim.step(); this.flush(); this.bump() }
  bump() { ui.setState((s) => ({ rev: s.rev + 1 })); if (ui.getState().sel && !this.sim.blds.has(ui.getState().sel)) this.select(0); this.steps() }
  /** 做好的步驟被拆掉時，退回並提醒 */
  private steps() { const i = this.sim.order, o = ORDERS[i]; if (!o) return; const ok = o.steps.map((q) => q.ok(this.sim)); if (this.was.o === i) { const k = ok.findIndex((v, j) => !v && this.was.ok[j] && !o.steps[j]!.live); if (k >= 0) toast(msg('o.back', { s: `@${okey(i, k)}` }), true) } this.was = { o: i, ok } }

  // ---------- 存檔 ----------
  /** 讀出最新的一份。讀不到或打不開時開啟對話框讓玩家決定，絕不自己清空 */
  private async restore(): Promise<Sim | null> {
    let L; try { L = await readSlots() } catch { ui.setState({ gate: 'read' }); return null }
    for (const [k, q] of L.entries()) try { if (q.bad) throw 0; const o = JSON.parse(q.slot.json) as Save, s = Sim.load(o); if (k) { await keepBad(L[0]!.slot.json); toast(msg('s.backup'), true) } if (o.set && Object.keys(this.prefs).length < 2) this.usePrefs({ ...(o.set as Partial<Settings>), ver: 1 }); ui.setState({ savedAt: q.slot.at }); return s } catch { /* 換下一份 */ }
    if (L.length) ui.setState({ gate: 'bad' }); return null
  }
  private swap(s: Sim) { this.select(0); this.setTool(null); this.sim = s; this.was.o = -1; this.scene.reset(s); this.home() }
  async retryRead() { ui.setState({ gate: null }); const s = await this.restore(); if (s) { this.hold = false; this.swap(s); ui.setState({ intro: false, saveErr: false }) } else if (!ui.getState().gate) ui.setState({ intro: true }) }
  /** 讀不到存檔也想先玩：這段期間不寫入，免得蓋掉先前的小鎮 */
  playUnsaved() { this.hold = true; ui.setState({ gate: null, intro: true, saveErr: true }) }
  async keepAndNew() { try { const L = await readSlots(); if (L[0]) await keepBad(L[0].slot.json) } catch { /* 讀不到就沒有東西可留 */ } this.hold = false; ui.setState({ gate: null, intro: true }) }
  async keepCurrent() { this.hold = false; ui.setState({ gate: null }); await this.save() }
  /** 另一個分頁關掉了：如果它沒有存過更新的進度，就換這裡存 */
  private async takeOver() { try { const L = await readSlots(); ui.setState({ other: !L[0] || L[0].slot.at <= ui.getState().savedAt ? '' : 'newer' }) } catch { ui.setState({ other: '' }) } }
  save(force = false): Promise<boolean> { const run = () => this.write(force); return (this.busy = (this.busy ?? Promise.resolve(true)).then(run, run)) }
  private async write(force: boolean): Promise<boolean> {
    const u = ui.getState(); if (u.other || u.gate || (!force && (!u.ready || u.intro))) return false
    try {
      if (this.hold) { const L = await readSlots(); if (L.length) { ui.setState({ gate: 'found' }); return false } this.hold = false }
      const at = await writeSave(JSON.stringify({ ...this.sim.save(), set: { ...this.prefs } })); if (ui.getState().saveErr) say('s.back'); ui.setState({ savedAt: at, saveErr: false }); return true
    } catch { if (!ui.getState().saveErr) sound.play('err'); ui.setState({ saveErr: true }); return false }
  }
  async reset() { this.swap(Sim.fresh()); this.scene.dayT = 0; ui.setState({ intro: true, finale: false, reward: null }); await this.save(true) }

  // ---------- 工具 ----------
  setTool(t: Tool) { this.fresh = []; this.anchor = this.drag = null; this.plan = null; ui.setState({ tool: t, pending: null }); if (t) this.select(0); if (t?.k === 'bld') { const e = this.sim.short(t.kind); if (e) this.fail(e) } this.hover = ui.getState().touch && t?.k === 'bld' ? this.scene.tileAt(this.scene.w / 2, this.scene.h * 0.42) : null; this.refresh() }
  select(id: number) { const b = this.sim.blds.get(id); ui.setState({ sel: b ? id : 0, adding: false }); this.scene.select(b ? id : 0) }
  fail(e: Msg) { toast(e, true); sound.play('err') }
  private act(e: Msg | null, ok?: Msg) { if (e) this.fail(e); else if (ok) toast(ok); this.bump(); this.refresh(); return !e }
  undo() { this.act(this.sim.undo(), msg('t.undone')) }
  addFloor(k: FloorKind) { const b = this.sim.blds.get(ui.getState().sel); if (b && this.act(this.sim.addFloor(b.id, k), msg('t.floorUpCost', { b: `@b.${b.kind}`, n: b.floors.length, c: FLOOR_TUBES }))) { ui.setState({ adding: false }); sound.play('floor') } }
  /** 打開加層選單；鋼管不夠就說還缺多少 */
  askFloor(one: FloorKind | null) { const e = this.sim.short('floor'); if (e) this.fail(e); else if (one) this.addFloor(one); else ui.setState({ adding: true }) }
  dropFloor() { if (this.act(this.sim.dropFloor(ui.getState().sel), msg('t.removed'))) sound.play('del') }
  removeSel() { const id = ui.getState().sel; if (this.act(this.sim.remove(id), msg('t.removed'))) { this.select(0); sound.play('del') } }
  toggleFirst() { const b = this.sim.blds.get(ui.getState().sel); if (b) { b.first = !b.first; this.bump() } }
  copySel() { const b = this.sim.blds.get(ui.getState().sel); if (b && b.kind !== 'hall') this.setTool({ k: 'bld', kind: b.kind }) }
  private refresh() {
    const { tool } = ui.getState(); let g: Ghost = null, m: Msg | null = null, ok = false, bad = false; this.plan = null; const s = this.sim, h = this.hover
    if (tool && h) {
      if (tool.k === 'bld') {
        const n = DEFS[tool.kind].size, x = h[0] - ((n - 1) >> 1), y = h[1] - ((n - 1) >> 1), why = s.canPlace(tool.kind, x, y)
        // 剛蓋好的那棟還在游標下面：這不是錯誤，等游標移開再預覽下一棟
        const mine = this.fresh.length > 0 && this.fresh.some(([a, b]) => a >= x && a < x + n && b >= y && b < y + n); if (this.fresh.length && !mine) this.fresh = []
        if (mine) m = msg('t.built', { b: `@b.${tool.kind}` }); else { ok = !why; bad = !!why; m = why ?? this.tip(tool.kind, x, y); g = { k: 'bld', kind: tool.kind, x, y, ok }; if (ok) this.plan = () => { const e = s.place(tool.kind, x, y); if (!e) { this.fresh = []; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) this.fresh.push([x + i, y + j]) } return e } }
      } else if (tool.k === 'road') { const a = this.drag ?? this.anchor, p = inside(...h) ? (a ? s.plan(idx(...a), idx(...h)) : !s.occ[idx(...h)] && !FIX[idx(...h)] ? [idx(...h)] : []) : null; const n = p ? p.filter((i) => !s.walk(i)).length : 0; ok = !!a && n > 0; bad = !!a && !p; g = { k: 'road', path: p ?? (inside(...h) ? [idx(...h)] : []), ok: !bad }; m = bad ? (a && a[0] < -5 !== h[0] < -5 ? msg('e.roadCross') : msg('e.roadNo')) : a ? (n ? msg('t.roadN', { n }) : p && p.length > 1 ? msg('t.roadSame') : msg('t.roadTo')) : msg('t.roadFrom'); if (ok && p) this.plan = () => s.addRoad(p) }
      else { const a = this.drag ?? this.anchor ?? h, [L, R] = this.inRect(a, h); g = { k: 'rect', x0: a[0], y0: a[1], x1: h[0], y1: h[1] }; ok = L.length + R.length > 0; m = ok ? msg(R.length ? (L.length ? 't.delBR' : 't.delB') : 't.delR', { b: R.length, r: L.length }) : msg('e.delNone'); if (ok) this.plan = () => { let e: Msg | null = null; for (const id of R) e = s.remove(id) ?? e; s.delRoad(L); return e } }
    } else if (tool) { const e = tool.k === 'bld' ? s.short(tool.kind) : null; bad = !!e; m = e ?? (tool.k === 'road' ? msg('t.roadHow') : tool.k === 'del' ? msg('t.delHow') : msg(`n.${tool.kind}`)) }
    this.scene.ghost(g); const p = m ? { m, ok, bad } : null; if (JSON.stringify(p) !== JSON.stringify(ui.getState().pending)) ui.setState({ pending: p })
  }
  /** 放下之前先說會接到誰 */
  private tip(k: Kind, x: number, y: number): Msg {
    const s = this.sim, n = DEFS[k].size, near = new Set<string>(); let road = false; if (k === 'house') { for (const i of this.edge(x, y, n)) if (s.walk(i)) road = true; return msg(road ? 't.house' : 't.houseRoad', { n: HOUSE_INGOTS }) }
    if (k === 'station') { const m = x < -5 ? 1 : 0, lone = s.stations(1 - m).some((b) => !s.lineOf(b.id)); return msg(lone ? 't.stOk' : m ? 't.stTown' : 't.stMt', { n: STATION_TUBES }) }
    for (const i of this.edge(x, y, n)) { if (s.walk(i)) road = true; const b = s.blds.get(s.occ[i]!); if (!b || b.kind === 'house') continue; const o = DEFS[k].out; if ((o && b.kind !== 'hall' && s.cap(b, o)) || b.kind === 'station' || DEFS[k].in.some(([it]) => s.makes(b, it))) near.add(`b.${b.kind}`) }
    return near.size ? msg('t.near', { b: `@${[...near].join('+')}` }) : road ? msg('t.byRoad') : msg('t.build', { b: `@b.${k}` })
  }
  private edge(x: number, y: number, n: number) { const L: number[] = []; for (let k = 0; k < n; k++) for (const [a, b] of [[x + k, y - 1], [x + n, y + k], [x + k, y + n], [x - 1, y + k]] as const) if (inside(a, b)) L.push(idx(a, b)); return L }
  private inRect(a: P2, b: P2): [number[], number[]] { const L: number[] = [], R = new Set<number>(), s = this.sim; for (let y = Math.min(a[1], b[1]); y <= Math.max(a[1], b[1]); y++) for (let x = Math.min(a[0], b[0]); x <= Math.max(a[0], b[0]); x++) { if (!inside(x, y)) continue; const i = idx(x, y); if (s.road[i]) L.push(i); if (s.occ[i]! > 1) R.add(s.occ[i]!) } return [L, [...R]] }
  commit() {
    const p = this.plan, t = ui.getState().tool, h = this.hover
    if (!p) { if (t?.k === 'bld' && h) { const n = DEFS[t.kind].size, x = h[0] - ((n - 1) >> 1), y = h[1] - ((n - 1) >> 1), e = this.sim.canPlace(t.kind, x, y); if (e) { this.fail(e); this.scene.flash(x, y, n, 0xc6492f) } } else { const q = ui.getState().pending; if (q?.bad) this.fail(q.m); else if (t?.k === 'del' && h) this.scene.flash(h[0], h[1], 1, 0xfff9ea) } return }
    this.plan = null; this.drag = this.anchor = null; const e = p(); if (ui.getState().touch) this.hover = null
    if (e) this.fail(e); else {
      sound.play(t?.k === 'del' ? 'del' : 'build'); if (t?.k === 'del') say('t.removed')
      if (t?.k === 'bld') { const b = `@b.${t.kind}`; if (t.kind === 'house' && this.sim.short('house')) { this.bump(); this.setTool(null); say('t.toolOff', { b, i: '@i.ingot', a: this.sim.stock.ingot }); return } say('t.built', { b }); if (t.kind === 'station') { this.bump(); this.setTool(null); return } }
    }
    this.bump(); this.refresh()
  }
  cancel() { if (this.drag || this.anchor) { this.drag = this.anchor = null; this.refresh() } else if (ui.getState().tool) this.setTool(null); else this.select(0) }

  // ---------- 輸入 ----------
  private aim(px: number, py: number): P2 { const t = this.scene.tileAt(px, py), k = ui.getState().tool?.k; if (k === 'bld') return t; const b = this.sim.blds.get(this.scene.pick(px, py)); return b && !this.sim.occ[inside(...t) ? idx(...t) : 0] ? [Math.min(b.x + b.n - 1, Math.max(b.x, t[0])), Math.min(b.y + b.n - 1, Math.max(b.y, t[1]))] : t }
  private move(px: number, py: number) { const t = this.aim(px, py); if (this.hover && t[0] === this.hover[0] && t[1] === this.hover[1]) return; this.hover = t; if (ui.getState().tool) this.refresh() }
  private gap() { const [a, b] = [...this.ptr.values()]; return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0 }
  private input(c: HTMLCanvasElement) {
    c.style.touchAction = 'none'; c.addEventListener('contextmenu', (e) => e.preventDefault())
    c.addEventListener('pointerdown', (e) => {
      try { c.setPointerCapture(e.pointerId) } catch { /* 指標已離開 */ } this.scene.stay(); const touch = e.pointerType !== 'mouse'; if (touch !== ui.getState().touch) ui.setState({ touch }); const { tool } = ui.getState()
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
      if (p.pan) { if (p.moved) return; if (p.b === 2) this.cancel(); else if (tool?.k === 'bld') { this.hover = this.aim(e.offsetX, e.offsetY); this.refresh() } else if (p.b === 0) { const id = this.scene.pick(e.offsetX, e.offsetY), q = this.scene.tileAt(e.offsetX, e.offsetY); this.select(id); sound.play('tick'); if (!id) this.scene.flash(q[0], q[1], 1, 0xfff9ea) } return }
      if (!tool || tool.k === 'bld') return; const a = this.drag, far = a && this.hover && (a[0] !== this.hover[0] || a[1] !== this.hover[1])
      // 拖曳：放開就完成。點一下：先記起點，再點終點
      if (tool.k === 'road') { if (a && !far) { this.anchor = a; this.drag = null; this.refresh() } else { this.commit(); this.drag = this.anchor = null } }
      else if (touch) { this.anchor = this.anchor ?? a; this.drag = null; this.refresh() } else { this.commit(); this.drag = null }
    }
    c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up); c.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse' && !this.ptr.size && !this.anchor) { this.hover = null; this.refresh() } })
    c.addEventListener('wheel', (e) => { e.preventDefault(); this.scene.stay(); this.scene.zoomAt(e.offsetX, e.offsetY, Math.exp(-Math.max(-160, Math.min(160, e.deltaY * (e.deltaMode ? 30 : 1))) * 0.0016)) }, { passive: false })
    addEventListener('keydown', (e) => {
      const s = ui.getState(); if (e.target instanceof HTMLInputElement) return; const k = e.key.toLowerCase(); if ((e.ctrlKey || e.metaKey) && k === 'z') { e.preventDefault(); this.undo(); return } if (e.ctrlKey || e.metaKey || e.altKey) return
      if (s.intro || s.finale || s.menu || s.gate) { if (k === 'escape') ui.setState({ menu: false, finale: false }); return }
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) { this.keys.add(k); if (k.startsWith('arrow')) e.preventDefault(); return } if (e.repeat) return
      if (k === 'escape') { if (s.adding) ui.setState({ adding: false }); else this.cancel() } else if (k === 'q') this.copySel(); else if (k === 'x') this.setTool(s.tool?.k === 'del' ? null : { k: 'del' }); else if (k === 'z') this.undo(); else if ((k === 'delete' || k === 'backspace') && s.sel) this.removeSel()
      else if (k === ' ' && !(e.target instanceof HTMLButtonElement)) { e.preventDefault(); ui.setState({ speed: s.speed ? 0 : 1 }) } else if (k === 'h') this.home(); else if (k === 'm') this.hill(); else { const t = toolsNow().find((q) => q.key.toLowerCase() === k); if (t) this.setTool(t.tool) }
    })
    addEventListener('keyup', (e) => this.keys.delete(e.key.toLowerCase())); addEventListener('blur', () => { this.keys.clear(); this.ptr.clear(); this.drag = null })
  }
}
export const game = new Game()
export { FLOOR_TUBES, HOUSE_INGOTS, STATION_TUBES }
