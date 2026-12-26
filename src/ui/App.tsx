import { useEffect, useRef, useState } from 'react'
import { CAB, DEFS, DOCK, ITEMS, MAXF, MAX_CABS, upper, type Craft, type Item, type Kind } from '../sim/data'
import { LANGS, t, time, tm, type Key } from '../i18n'
import { OPEN_MT, ORDERS, okey } from '../sim/orders'
import type { Bld } from '../sim/sim'
import { FLOOR_TUBES, HOUSE_INGOTS, STATION_TUBES, game, toolsNow } from './game'
import { say, ui, type Tool } from './store'

const bn = (k: string) => t(`b.${k}` as Key)
/** 數字一變就跳一下 */
const Num = ({ v }: { v: number }) => <span key={v} className="num">{v}</span>
const Lang = () => <div className="lang" role="group" aria-label={t('lang')}>{LANGS.map(([l, n]) => <button key={l} lang={l === 'zh' ? 'zh-Hant' : 'en'} className={ui.getState().lang === l ? 'on' : ''} aria-pressed={ui.getState().lang === l} onClick={() => game.setLang(l)}>{n}</button>)}</div>

const Ico = ({ i, s = 28 }: { i: Item; s?: number }) => <img src={`./a/i_${i}.webp`} width={s} height={s} alt={t(`i.${i}`)} title={t(`i.${i}`)} draggable={false} />
const P = { undo: 'M8 5 3 10l5 5M3 10h10a6 6 0 0 1 0 12h-2', del: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13', menu: 'M4 6h16M4 12h16M4 18h16', pause: 'M8 5v14M16 5v14', play: 'M7 4l12 8-12 8z', x: 'M5 5l14 14M19 5 5 19', home: 'M4 11l8-7 8 7M6 10v10h12V10', plus: 'M12 5v14M5 12h14', minus: 'M5 12h14', road: 'M8 3 4 21M16 3l4 18M12 4v3M12 11v3M12 18v3', hill: 'M2 20 9 7l4 7 3-4 6 10zM7 11l2 2 2-2', man: 'M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M5 21c0-5 3-7 7-7s7 2 7 7', ok: 'M5 13l5 5L20 6', up: 'M12 20V5M5 12l7-7 7 7' }
const I = ({ n, s = 22 }: { n: keyof typeof P; s?: number }) => <svg viewBox="0 0 24 24" width={s} height={s} fill={n === 'play' ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={P[n]} /></svg>
const same = (a: Tool, b: Tool) => !!a && !!b && a.k === b.k && (a.k !== 'bld' || (b.k === 'bld' && a.kind === b.kind))
const label = (q: NonNullable<Tool>) => (q.k === 'road' ? t('t.road') : q.k === 'bld' ? bn(q.kind) : t('t.del'))

function Top() {
  ui((q) => q.rev); const s = game.sim, busy = s.carriers.filter((c) => c.st !== 'idle' && c.st !== 'home').length, bikes = s.carriers.filter((c) => c.bike).length
  return <div className="p stock" aria-label={t('u.stock')}><span title={t('u.ingot')}><Ico i="ingot" /><Num v={s.stock.ingot} /></span><span title={t('u.tube')}><Ico i="tube" /><Num v={s.stock.tube} /></span><span title={t('u.men')}><I n="man" s={20} /><span>{busy}/<Num v={s.carriers.length} /></span></span>{(bikes > 0 || s.made.bike > 0) && <span title={t('u.bikes')}><Ico i="bike" /><Num v={bikes} /></span>}</div>
}
/** 做出這樣東西會用到的所有工坊：任務卡只提示和目前委託有關的斷點 */
function upstream(i: string, set = new Set<string>()) { for (const [k, d] of Object.entries(DEFS)) if (d.out === i && !set.has(k)) { set.add(k); for (const [j] of d.in) upstream(j, set) } return set }
function Order() {
  ui((q) => q.rev); const open = ui((q) => q.orderOpen && !(q.sel && innerWidth <= 560)), s = game.sim, o = ORDERS[s.order]
  if (!o) return <button className="p goal" onClick={() => ui.setState({ orderOpen: !open })}><b>{t('o.all')}</b>{open && <small>{t('o.allText', { a: s.rate('bike'), b: s.riders, c: s.lines.reduce((a, l) => a + l.cabs.length, 0) })}</small>}</button>
  const next = o.steps.findIndex((q) => !q.ok(s)), L = s.issues(), chain = upstream(o.item), cut = L.find((q) => chain.has(s.blds.get(q.b)!.kind)) ?? (next < 0 ? L[0] : undefined), name = (id: number) => `@b.${s.blds.get(id)?.kind}`
  return <button className="p goal" onClick={() => ui.setState({ orderOpen: !open })} aria-expanded={open}><b><Ico i={o.item} s={30} /><span className="ot">{t(okey(s.order, 't'))}</span><em><Num v={s.got} />/{o.n}</em></b><i className="bar"><i style={{ width: `${(s.got / o.n) * 100}%` }} /></i>
    {open && <><small className="say">{t('o.say', { w: t(okey(s.order, 'w')), s: t(okey(s.order, 's')) })}</small>{o.steps.map((q, k) => { const ok = q.ok(s); return <small key={k} className={`stp ${ok ? 'ok' : k === next ? 'now' : ''}`}><i>{ok ? <I n="ok" s={13} /> : k + 1}</i><span>{t(okey(s.order, k))}</span></small> })}{cut && <small className="cut" role="status">{t(`d.${cut.k}Long`, { b: name(cut.b), s: name(cut.at), i: `@i.${cut.item}` })}</small>}</>}</button>
}
function Dock() {
  const tool = ui((q) => q.tool), touch = ui((q) => q.touch); ui((q) => q.rev); const all = toolsNow(), L = touch ? [all[0]!, ...all.slice(9), ...all.slice(1, 9)] : all // 手機上新工具排前面，不用捲到底
  return <div className="dock" role="toolbar" aria-label={t('u.build')}>{L.map(({ tool: q, key }) => <button key={key} className={same(tool, q) ? 'on' : ''} aria-pressed={same(tool, q)} onClick={() => game.setTool(same(tool, q) ? null : q)} title={q.k === 'bld' ? t(`n.${q.kind}`) : t('t.roadNote')}>{q.k === 'bld' ? <img src={`./a/u_${q.kind}.webp`} alt="" draggable={false} /> : <I n="road" s={36} />}<span className="nm">{label(q)}</span>{q.k === 'bld' && q.kind === 'house' && <u className={game.sim.stock.ingot < HOUSE_INGOTS ? 'no' : ''}><Ico i="ingot" s={16} />{HOUSE_INGOTS}</u>}{q.k === 'bld' && q.kind === 'station' && <u className={game.sim.stock.tube < STATION_TUBES ? 'no' : ''}><Ico i="tube" s={16} />{STATION_TUBES}</u>}{!touch && <kbd>{key}</kbd>}</button>)}
    <button className={tool?.k === 'del' ? 'on' : ''} aria-pressed={tool?.k === 'del'} onClick={() => game.setTool(tool?.k === 'del' ? null : { k: 'del' })}><I n="del" s={34} /><span className="nm">{t('t.del')}</span>{!touch && <kbd>X</kbd>}</button></div>
}
function Acts() {
  const tool = ui((q) => q.tool), p = ui((q) => q.pending), touch = ui((q) => q.touch); ui((q) => q.rev); const un = game.sim.canUndo && <button className="p sq" onClick={() => game.undo()} aria-label={t('u.undo')}><I n="undo" /></button>; if (!tool) return un ? <div className="acts">{un}</div> : null
  return <div className="acts">{p && <span className={`p hint ${p.bad ? 'no' : ''}`}>{tm(p.m)}</span>}{un}<button className="p" onClick={() => game.cancel()}>{t('u.cancel')}</button>{touch && tool.k !== 'road' && <button className="p yes" disabled={!p?.ok} onClick={() => game.commit()}>{tool.k === 'del' ? t('u.okDel') : t('u.okBuild')}</button>}</div>
}
const thumb = (k: string) => `./a/u_${k}.webp`
function Links({ b }: { b: Bld }) {
  const L = game.scene.hasLink(b), s = game.sim, near = new Set(s.near(b).map((q) => q.id)); const row = (out: boolean) => { const m = new Map<number, Set<Item>>(); for (const q of L) if (q.out === out) (m.get(q.other) ?? m.set(q.other, new Set()).get(q.other)!).add(q.item); return [...m].filter(([id]) => s.blds.has(id)) }
  const I2 = row(false), O = row(true); if (!I2.length && !O.length) return null; const R = (h: string, M: [number, Set<Item>][]) => M.map(([id, it]) => <p className="row" key={h + id}>{h} {bn(s.blds.get(id)!.kind)}{[...it].map((i) => <Ico key={i} i={i} s={22} />)}<em>{near.has(id) ? t('p.wall') : t('p.street')}</em></p>)
  return <div className="links">{R(t('p.from'), I2)}{R(t('p.to'), O)}</div>
}
function Inspector() {
  const sel = ui((q) => q.sel), adding = ui((q) => q.adding); ui((q) => q.rev); const s = game.sim, b = s.blds.get(sel); if (!b) return null; const work = b.kind !== 'hall' && b.kind !== 'house' && b.kind !== 'station', open = s.order >= OPEN_MT
  const need = work ? ITEMS.filter((i) => s.cap(b, i) > 0) : [], outs = work ? ITEMS.filter((i) => s.makes(b, i)) : [], opts: (Craft | 'house')[] = b.kind === 'house' ? ['house'] : upper(b.kind).filter((k) => open || (k !== 'wire' && k !== 'cabin')), poor = s.stock.tube < FLOOR_TUBES, cut = s.issues().find((q) => q.b === b.id), nm = (id: number) => `@b.${s.blds.get(id)?.kind}`, road = s.access(b).length > 0
  return <div className="p insp" aria-label={bn(b.kind)}>
    <header><b>{b.floors.length > 1 ? t('p.floors', { b: bn(b.kind), n: b.floors.length }) : bn(b.kind)}</b><button onClick={() => game.select(0)} aria-label={t('u.close')}><I n="x" /></button></header>
    {cut && b.kind !== 'house' ? <p className="warn">{t(`d.${cut.k}Long`, { b: nm(cut.b), s: nm(cut.at), i: `@i.${cut.item}` })}</p> : !road && !(b.kind === 'station' && s.near(b).some((q) => q.kind !== 'house')) && <p className="warn">{t(b.kind === 'house' ? 'd.house' : b.kind === 'station' ? 'd.station' : 'd.near')}</p>}
    {work && <div className="floors">{b.floors.map((k, i) => { const w = b.work[i]!, f = DEFS[k as Kind]; return <div key={i} className="fl"><b>{i + 1}F</b><Ico i={f.out!} s={30} /><span><strong>{bn(k)}</strong><i className={`st s${w.st}`}>{tm(s.why(w))}</i><i className="bar"><i style={{ width: `${w.on ? w.p * 100 : 0}%` }} /></i></span><em>{Math.round(f.rate * s.power * 10) / 10}<small>{t('p.min')}</small></em></div> }).reverse()}</div>}
    {need.length > 0 && <div className="inv">{need.map((i) => <span key={i} className={b.work.some((w) => w.miss === i) ? 'no' : ''}><Ico i={i} s={26} />{b.inv[i]}<small>/{s.cap(b, i)}</small></span>)}</div>}
    {outs.some((i) => s.extra(b, i) > 0) && <p className="row">{t('p.wait')}{outs.map((i) => s.extra(b, i) > 0 && <span key={i} className="mini"><Ico i={i} s={24} />{s.extra(b, i)}</span>)}</p>}
    {b.kind === 'house' && <p className="row">{t('p.live', { n: s.carriers.filter((c) => c.home === b.id).length })}<em>{t('p.liveBike', { n: s.carriers.filter((c) => c.home === b.id && c.bike).length })}</em></p>}
    {b.kind === 'hall' && <><p className="row"><Ico i="ingot" />{t('p.ingot', { n: HOUSE_INGOTS })}<em>{s.stock.ingot}</em></p><p className="row"><Ico i="tube" />{t('p.tube', { n: FLOOR_TUBES })}<em>{s.stock.tube}</em></p><p className="row"><Ico i="bike" />{t('p.menBike')}<em>{s.carriers.filter((c) => c.bike).length}</em></p><p className="row">{t('p.riders')}<em>{s.riders}</em></p></>}
    {b.kind === 'station' && <Station b={b} />}
    <Links b={b} />
    {b.kind !== 'hall' && b.kind !== 'station' && b.floors.length < MAXF && (adding && opts.length > 1 ? <div className="pick" role="group" aria-label={t('p.pick', { n: FLOOR_TUBES })}><b>{t('p.pick', { n: FLOOR_TUBES })}</b><div className="recs">{opts.map((k) => <button key={k} onClick={() => game.addFloor(k)}><Ico i={DEFS[k].out!} />{bn(k)}</button>)}</div><button className="no2" onClick={() => ui.setState({ adding: false })}>{t('u.cancel')}</button></div> : <button className={`add ${poor ? 'poor' : ''}`} onClick={() => game.askFloor(opts.length > 1 ? null : opts[0]!)}><I n="up" s={18} />{t('p.add')}<span><Ico i="tube" s={20} />{poor ? `${s.stock.tube}/${FLOOR_TUBES}` : FLOOR_TUBES}</span></button>)}
    {work && need.length > 0 && <label className="chk"><input type="checkbox" checked={b.first} onChange={() => game.toggleFirst()} />{t('p.first')}</label>}
    {b.kind !== 'hall' && <footer>{b.floors.length > 1 && <button onClick={() => game.dropFloor()}>{t('p.drop')}</button>}<button onClick={() => game.copySel()}>{t('p.copy')}</button><button className="bad" onClick={() => game.removeSel()}>{t('p.del')}</button></footer>}
  </div>
}
function Station({ b }: { b: Bld }) {
  const s = game.sim, l = s.lineOf(b.id), far = b.x < -5, bags = (g: typeof b.inv) => ITEMS.filter((i) => g[i] > 0).map((i) => <span key={i} className="mini"><Ico i={i} s={24} />{g[i]}</span>); if (!l) return <p className="warn">{t(far ? 'p.stFar' : 'p.stHere')}</p>
  const n = s.quota(s.lines.indexOf(l)), up = bags(b.up), inv = bags(b.inv)
  return <><p className="row">{t(far ? 'p.toTown' : 'p.toMt')}<em>{t('p.cabs', { n: l.cabs.length, c: CAB })}</em></p><p className="row wrap">{t('p.up')}{up.length ? up : <em>{t('p.none')}</em>}</p><p className="row wrap">{t('p.in')}{inv.length ? inv : <em>{t('p.none')}</em>}</p>{ITEMS.some((i) => b.up[i] >= DOCK - 4) && <p className="warn">{t('p.few')}</p>}{n < MAX_CABS && <p className="keys">{t('p.moreCab', { n: MAX_CABS })}</p>}</>
}
function Menu() {
  const o = ui((q) => q.menu), low = ui((q) => q.lowMotion), at = ui((q) => q.savedAt), touch = ui((q) => q.touch), [sure, setSure] = useState(false); useEffect(() => setSure(false), [o]); if (!o) return null
  const on = (k: 'music' | 'sfx') => <label className="chk"><input type="checkbox" checked={ui.getState()[k]} onChange={(e) => game.setPref({ [k]: e.target.checked })} />{t(`m.${k}`)}</label>
  return <div className="veil" onPointerDown={(e) => { if (e.target === e.currentTarget) ui.setState({ menu: false }) }}><div className="p dlg" role="dialog" aria-label={t('u.menu')}><header><b>{t('u.menu')}</b><button onClick={() => ui.setState({ menu: false })} aria-label={t('u.close')}><I n="x" /></button></header>
    <button className="big" onClick={() => void game.save().then((k) => k && say('m.saved'))}>{t('m.save')}<small>{at ? t('m.at', { t: time(at) }) : t('m.auto')}</small></button>
    <Lang /><div className="two">{on('music')}{on('sfx')}</div>
    <label className="chk"><input type="checkbox" checked={low} onChange={(e) => game.setPref({ low: e.target.checked })} />{t('m.low')}</label>
    <p className="keys">{t(touch ? 'm.touch' : 'm.keys')}</p>
    <button className={`big ${sure ? 'bad' : ''}`} onClick={() => { if (sure) { ui.setState({ menu: false }); void game.reset() } else setSure(true) }}>{t(sure ? 'm.sure' : 'm.reset')}<small>{t(sure ? 'm.sureNote' : 'm.resetNote')}</small></button></div></div>
}
function Intro() {
  if (!ui((q) => q.intro)) return null; const C = [['smelt', 'g.a', 'g.aText'], ['house', 'g.b', 'g.bText'], ['bike', 'g.c', 'g.cText']] as const
  return <div className="veil"><div className="p dlg intro" role="dialog" aria-label={t('title')}><Lang /><h1>{t('title')}</h1><p>{t('g.text')}</p><div className="cards">{C.map(([k, h, x]) => <div key={k}><img src={thumb(k)} alt="" draggable={false} /><b>{t(h)}</b><small>{t(x)}</small></div>)}</div><button className="yes go" onClick={() => { ui.setState({ intro: false }); void game.save() }}>{t('g.go')}</button></div></div>
}
/** 讀檔出狀況時先問玩家，不會自己重來 */
function Gate() {
  const g = ui((q) => q.gate); if (!g) return null; const [h, x] = g === 'read' ? (['s.readT', 's.readX'] as const) : g === 'bad' ? (['s.badT', 's.badX'] as const) : (['s.foundT', 's.foundX'] as const)
  return <div className="veil"><div className="p dlg intro gate" role="alertdialog" aria-label={t(h)}><h1>{t(h)}</h1><p>{t(x)}</p><button className="yes go" onClick={() => void game.retryRead()}>{t(g === 'found' ? 's.useOld' : 's.retry')}</button><button className="big" onClick={() => { if (g === 'read') game.playUnsaved(); else if (g === 'bad') void game.keepAndNew(); else void game.keepCurrent() }}>{t(g === 'read' ? 's.play' : g === 'bad' ? 's.keep' : 's.useNew')}</button></div></div>
}
/** 存檔有問題時一直掛著，直到恢復 */
function SaveBar() {
  const e = ui((q) => q.saveErr), o = ui((q) => q.other), at = ui((q) => q.savedAt); if (!e && !o) return null
  return <div className="p savebar" role="alert"><span>{o ? t(o === 'busy' ? 's.other' : 's.newer') : at ? t('s.failAt', { t: time(at) }) : t('s.fail')}</span>{o !== 'busy' && <button onClick={() => (o ? location.reload() : void game.save())}>{t(o ? 's.reload' : 's.retry')}</button>}</div>
}
function Reward() {
  const i = ui((q) => q.reward); if (i === null) return null
  return <div className="p banner" role="status"><small>{t('o.done')}</small><b>{t(okey(i, 't'))}</b><p><I n="plus" s={16} /><span><em>{t('o.get')}</em>{t(okey(i, 'get'))}</span></p><p><I n="home" s={16} /><span><em>{t('o.chg')}</em>{t(okey(i, 'chg'))}</span></p></div>
}
function Finale() {
  if (!ui((q) => q.finale)) return null; const s = game.sim, B = [...s.blds.values()].filter((b) => b.kind !== 'hall'), mins = Math.round(s.tick / 1200), end = s.order >= ORDERS.length, title = t(end ? 'f.end' : 'f.bike')
  return <div className="veil"><div className="p dlg intro" role="dialog" aria-label={title}><h1>{title}</h1><p>{t(end ? 'f.endText' : 'f.bikeText')}</p><div className="nums"><div><strong>{mins}</strong>{t('f.min')}</div><div><strong>{s.made.bike}</strong>{t('f.bikes')}</div><div><strong>{B.length}</strong>{t('f.blds')}</div>{end ? <div><strong>{s.made.cabin}</strong>{t('f.cabs')}</div> : <div><strong>{Math.max(...B.map((b) => b.floors.length))}</strong>{t('f.high')}</div>}</div><button className="yes go" onClick={() => { ui.setState({ finale: false }); if (!end) game.look(-14, 18) }}>{t(end ? 'f.more' : 'f.see')}</button></div></div>
}
export function App() {
  const el = useRef<HTMLDivElement>(null), s = ui(), once = useRef(false); useEffect(() => { if (once.current) return; once.current = true; game.start(el.current!).catch((e) => ui.setState({ fatal: String(e?.message ?? e) })) }, [])
  return <><div ref={el} className="stage" />
    {!s.ready && <div className="boot"><h1>{t('title')}</h1><p>{s.fatal || t('u.boot')}</p>{!s.fatal && <i className="bar"><i style={{ width: `${s.load * 100}%` }} /></i>}</div>}
    {s.ready && !s.intro && <div className={`hud ${s.touch ? 'touch' : ''}`}>
      <div className="tl"><Top /><Order /></div>
      <div className="tr"><div className="top"><button className="p sq" onClick={() => ui.setState({ speed: s.speed ? 0 : 1 })} aria-label={t(s.speed ? 'u.pause' : 'u.resume')}><I n={s.speed ? 'pause' : 'play'} /></button>{[1, 2, 4].map((v) => <button key={v} className={`p sq ${s.speed === v ? 'on' : ''}`} aria-pressed={s.speed === v} onClick={() => ui.setState({ speed: v })}>{v}×</button>)}<button className="p sq" onClick={() => ui.setState({ menu: true })} aria-label={t('u.menu')}><I n="menu" /></button></div>
        <div className="zoom"><button className="p sq go2" onClick={() => game.home()} aria-label={t('u.home')}><I n="home" /></button>{game.sim.order >= OPEN_MT && <button className="p sq go2" onClick={() => game.hill()} aria-label={t('u.hill')}><I n="hill" /></button>}<button className="p sq" onClick={() => game.scene.zoomAt(game.scene.w / 2, game.scene.h / 2, 0.75)} aria-label={t('u.out')}><I n="minus" /></button><button className="p sq" onClick={() => game.scene.zoomAt(game.scene.w / 2, game.scene.h / 2, 1.333)} aria-label={t('u.in')}><I n="plus" /></button></div></div>
      <Inspector /><div className="bot"><Acts /><Dock /></div></div>}
    {!s.finale && <Reward />}
    <Menu />{s.ready && <Intro />}<Finale /><Gate />{s.ready && !s.intro && <SaveBar />}<div className="toasts" role="status">{s.toasts.map((q) => <div key={q.id} className={`p ${q.bad ? 'no' : ''}`}>{tm(q.m)}</div>)}</div></>
}
