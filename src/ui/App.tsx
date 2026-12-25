import { useEffect, useRef, useState } from 'react'
import { CAB, DEFS, DOCK, INAME, ITEMS, MAXF, MAX_CABS, upper, type Craft, type Item, type Kind } from '../sim/data'
import { OPEN_MT, ORDERS } from '../sim/orders'
import type { Bld } from '../sim/sim'
import { FLOOR_TUBES, HOUSE_INGOTS, STATION_TUBES, game, toolsNow } from './game'
import { toast, ui, type Tool } from './store'

const Ico = ({ i, s = 28 }: { i: Item; s?: number }) => <img src={`./a/i_${i}.webp`} width={s} height={s} alt={INAME[i]} title={INAME[i]} draggable={false} />
const P = { undo: 'M8 5 3 10l5 5M3 10h10a6 6 0 0 1 0 12h-2', del: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13', menu: 'M4 6h16M4 12h16M4 18h16', pause: 'M8 5v14M16 5v14', play: 'M7 4l12 8-12 8z', x: 'M5 5l14 14M19 5 5 19', home: 'M4 11l8-7 8 7M6 10v10h12V10', plus: 'M12 5v14M5 12h14', minus: 'M5 12h14', road: 'M8 3 4 21M16 3l4 18M12 4v3M12 11v3M12 18v3', hill: 'M2 20 9 7l4 7 3-4 6 10zM7 11l2 2 2-2', man: 'M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M5 21c0-5 3-7 7-7s7 2 7 7', ok: 'M5 13l5 5L20 6', up: 'M12 20V5M5 12l7-7 7 7' }
const I = ({ n, s = 22 }: { n: keyof typeof P; s?: number }) => <svg viewBox="0 0 24 24" width={s} height={s} fill={n === 'play' ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={P[n]} /></svg>
const same = (a: Tool, b: Tool) => !!a && !!b && a.k === b.k && (a.k !== 'bld' || (b.k === 'bld' && a.kind === b.kind))
const label = (t: NonNullable<Tool>) => (t.k === 'road' ? '街道' : t.k === 'bld' ? DEFS[t.kind].name : '拆除')

function Top() {
  ui((q) => q.rev); const s = game.sim, busy = s.carriers.filter((c) => c.st !== 'idle' && c.st !== 'home').length, bikes = s.carriers.filter((c) => c.bike).length
  return <div className="p stock" aria-label="鎮公所庫存與送貨員"><span title="鐵錠：蓋民宅用"><Ico i="ingot" />{s.stock.ingot}</span><span title="鋼管：加高樓層用"><Ico i="tube" />{s.stock.tube}</span><span title="正在送貨／全部送貨員"><I n="man" s={20} />{busy}／{s.carriers.length}</span>{(bikes > 0 || s.made.bike > 0) && <span title="騎腳踏車的送貨員"><Ico i="bike" />{bikes}</span>}</div>
}
function Order() {
  ui((q) => q.rev); const open = ui((q) => q.orderOpen), s = game.sim, o = ORDERS[s.order]
  if (!o) return <button className="p goal" onClick={() => ui.setState({ orderOpen: !open })}><b>所有委託都完成了</b>{open && <small>腳踏車每分鐘 {s.rate('bike')} 台，{s.riders} 位鎮民騎上街，纜車線掛了 {s.lines.reduce((a, l) => a + l.cabs.length, 0)} 節車廂。可以繼續擴建。</small>}</button>
  const next = o.steps.findIndex((q) => !q.ok(s))
  return <button className="p goal" onClick={() => ui.setState({ orderOpen: !open })} aria-expanded={open}><b><Ico i={o.item} s={30} />{o.title}<em>{s.got}／{o.n}</em></b><i className="bar"><i style={{ width: `${(s.got / o.n) * 100}%` }} /></i>
    {open && <><small className="say">{o.who}：{o.say}</small>{o.steps.map((q, k) => { const ok = q.ok(s); return <small key={k} className={`stp ${ok ? 'ok' : k === next ? 'now' : ''}`}><i>{ok ? <I n="ok" s={13} /> : k + 1}</i>{q.text}</small> })}</>}</button>
}
function Dock() {
  const tool = ui((q) => q.tool), touch = ui((q) => q.touch); ui((q) => q.rev); const all = toolsNow(), L = touch ? [all[0]!, ...all.slice(9), ...all.slice(1, 9)] : all // 手機上新工具排前面，不用捲到底
  return <div className="dock" role="toolbar" aria-label="建造">{L.map(({ tool: t, key }) => <button key={key} className={same(tool, t) ? 'on' : ''} aria-pressed={same(tool, t)} onClick={() => game.setTool(same(tool, t) ? null : t)} title={t.k === 'bld' ? DEFS[t.kind].note : '鋪街道，讓送貨員走得到'}>{t.k === 'bld' ? <img src={`./a/u_${t.kind}.webp`} alt="" draggable={false} /> : <I n="road" s={36} />}{label(t)}{t.k === 'bld' && t.kind === 'house' && <u className={game.sim.stock.ingot < HOUSE_INGOTS ? 'no' : ''}><Ico i="ingot" s={16} />{HOUSE_INGOTS}</u>}{t.k === 'bld' && t.kind === 'station' && <u className={game.sim.stock.tube < STATION_TUBES ? 'no' : ''}><Ico i="tube" s={16} />{STATION_TUBES}</u>}{!touch && <kbd>{key}</kbd>}</button>)}
    <button className={tool?.k === 'del' ? 'on' : ''} aria-pressed={tool?.k === 'del'} onClick={() => game.setTool(tool?.k === 'del' ? null : { k: 'del' })}><I n="del" s={34} />拆除{!touch && <kbd>X</kbd>}</button></div>
}
function Acts() {
  const tool = ui((q) => q.tool), p = ui((q) => q.pending), touch = ui((q) => q.touch); ui((q) => q.rev); const un = game.sim.canUndo && <button className="p sq" onClick={() => game.undo()} aria-label="復原"><I n="undo" /></button>; if (!tool) return un ? <div className="acts">{un}</div> : null
  return <div className="acts">{p && <span className={`p hint ${p.bad ? 'no' : ''}`}>{p.text}</span>}{un}<button className="p" onClick={() => game.cancel()}>取消</button>{touch && tool.k !== 'road' && <button className="p yes" disabled={!p?.ok} onClick={() => game.commit()}>{tool.k === 'del' ? '確認拆除' : '確認建造'}</button>}</div>
}
const thumb = (k: string) => `./a/u_${k}.webp`
function Links({ b }: { b: Bld }) {
  const L = game.scene.hasLink(b), s = game.sim, near = new Set(s.near(b).map((q) => q.id)); const row = (out: boolean) => { const m = new Map<number, Set<Item>>(); for (const q of L) if (q.out === out) (m.get(q.other) ?? m.set(q.other, new Set()).get(q.other)!).add(q.item); return [...m].filter(([id]) => s.blds.has(id)) }
  const I2 = row(false), O = row(true); if (!I2.length && !O.length) return null; const R = (t: string, M: [number, Set<Item>][]) => M.map(([id, it]) => <p className="row" key={t + id}>{t}{DEFS[s.blds.get(id)!.kind].name}{[...it].map((i) => <Ico key={i} i={i} s={22} />)}<em>{near.has(id) ? '隔牆直送' : '街道送貨'}</em></p>)
  return <div className="links">{R('來自 ', I2)}{R('送到 ', O)}</div>
}
function Inspector() {
  const sel = ui((q) => q.sel), adding = ui((q) => q.adding); ui((q) => q.rev); const s = game.sim, b = s.blds.get(sel); if (!b) return null; const d = DEFS[b.kind], work = b.kind !== 'hall' && b.kind !== 'house' && b.kind !== 'station', open = s.order >= OPEN_MT
  const need = work ? ITEMS.filter((i) => s.cap(b, i) > 0) : [], outs = work ? ITEMS.filter((i) => s.makes(b, i)) : [], opts = b.kind === 'house' ? ['house' as const] : upper(b.kind).filter((k) => open || (k !== 'wire' && k !== 'cabin')), poor = s.stock.tube < FLOOR_TUBES, road = s.access(b).length > 0
  return <div className="p insp" aria-label={d.name}>
    <header><b>{d.name}{b.floors.length > 1 && `，${b.floors.length} 層`}</b><button onClick={() => game.select(0)} aria-label="關閉"><I n="x" /></button></header>
    {!road && !(b.kind === 'station' && s.near(b).some((q) => q.kind !== 'house')) && <p className="warn">{b.kind === 'house' ? '沒接到街道，送貨員出不了門' : b.kind === 'station' ? '沒接到街道，只有緊貼的工坊能上下貨' : '沒接到街道，只能靠緊貼的鄰居交貨'}</p>}
    {work && <div className="floors">{b.floors.map((k, i) => { const w = b.work[i]!, f = DEFS[k as Kind]; return <div key={i} className="fl"><b>{i + 1}F</b><Ico i={f.out!} s={30} /><span><strong>{f.name}</strong><i className={`st s${w.st}`}>{s.why(w)}</i><i className="bar"><i style={{ width: `${w.on ? w.p * 100 : 0}%` }} /></i></span><em>{Math.round(f.rate * s.power * 10) / 10}<small>／分</small></em></div> }).reverse()}</div>}
    {need.length > 0 && <div className="inv">{need.map((i) => <span key={i} className={b.work.some((w) => w.miss === i) ? 'no' : ''}><Ico i={i} s={26} />{b.inv[i]}<small>／{s.cap(b, i)}</small></span>)}</div>}
    {outs.some((i) => s.extra(b, i) > 0) && <p className="row">等人來搬{outs.map((i) => s.extra(b, i) > 0 && <span key={i} className="mini"><Ico i={i} s={24} />{s.extra(b, i)}</span>)}</p>}
    {b.kind === 'house' && <p className="row">住了 {s.carriers.filter((c) => c.home === b.id).length} 位送貨員<em>{s.carriers.filter((c) => c.home === b.id && c.bike).length} 位有腳踏車</em></p>}
    {b.kind === 'hall' && <><p className="row"><Ico i="ingot" />鐵錠，每棟民宅用 {HOUSE_INGOTS} 個<em>{s.stock.ingot}</em></p><p className="row"><Ico i="tube" />鋼管，每加一層用 {FLOOR_TUBES} 根<em>{s.stock.tube}</em></p><p className="row"><Ico i="bike" />騎車的送貨員<em>{s.carriers.filter((c) => c.bike).length}</em></p><p className="row">騎車的鎮民<em>{s.riders}</em></p></>}
    {b.kind === 'station' && <Station b={b} />}
    <Links b={b} />
    {b.kind !== 'hall' && b.kind !== 'station' && b.floors.length < MAXF && (adding && opts.length > 1 ? <div className="recs">{opts.map((k) => <button key={k} disabled={poor} onClick={() => game.addFloor(k)}><Ico i={DEFS[k].out!} />{DEFS[k as Craft].name}</button>)}</div> : <button className="add" disabled={poor} onClick={() => (opts.length > 1 ? ui.setState({ adding: true }) : game.addFloor(opts[0]!))}><I n="up" s={18} />往上加一層<span><Ico i="tube" s={20} />{poor ? `${s.stock.tube}／${FLOOR_TUBES}` : FLOOR_TUBES}</span></button>)}
    {work && need.length > 0 && <label className="chk"><input type="checkbox" checked={b.first} onChange={() => game.toggleFirst()} />送貨員優先送來這裡</label>}
    {b.kind !== 'hall' && <footer>{b.floors.length > 1 && <button onClick={() => game.dropFloor()}>拆頂樓</button>}<button onClick={() => game.copySel()}>再蓋一棟</button><button className="bad" onClick={() => game.removeSel()}>拆除</button></footer>}
  </div>
}
function Station({ b }: { b: Bld }) {
  const s = game.sim, l = s.lineOf(b.id), far = b.x < -5, bags = (g: typeof b.inv) => ITEMS.filter((i) => g[i] > 0).map((i) => <span key={i} className="mini"><Ico i={i} s={24} />{g[i]}</span>); if (!l) return <p className="warn">{far ? '小鎮那邊還沒有對應的纜車站' : '在對岸礦山再蓋一座，就會自動通車'}</p>
  const n = s.quota(s.lines.indexOf(l)), up = bags(b.up), inv = bags(b.inv)
  return <><p className="row">{far ? '開往小鎮' : '開往礦山'}<em>{l.cabs.length} 節車廂，每節載 {CAB} 個</em></p><p className="row wrap">等車廂來載{up.length ? up : <em>沒有</em>}</p><p className="row wrap">送到這站{inv.length ? inv : <em>沒有</em>}</p>{ITEMS.some((i) => b.up[i] >= DOCK - 4) && <p className="warn">車廂不夠載，再蓋一條線或多做車廂</p>}{n < MAX_CABS && <p className="keys">每做好 1 節車廂就會掛上來，最多 {MAX_CABS} 節。</p>}</>
}
function Menu() {
  const o = ui((q) => q.menu), low = ui((q) => q.lowMotion), at = ui((q) => q.savedAt), touch = ui((q) => q.touch), [sure, setSure] = useState(false); useEffect(() => setSure(false), [o]); if (!o) return null
  return <div className="veil" onPointerDown={(e) => { if (e.target === e.currentTarget) ui.setState({ menu: false }) }}><div className="p dlg" role="dialog" aria-label="選單"><header><b>選單</b><button onClick={() => ui.setState({ menu: false })} aria-label="關閉"><I n="x" /></button></header>
    <button className="big" onClick={() => void game.save().then((k) => k && toast('已存檔'))}>立即存檔<small>{at ? `上次存檔 ${new Date(at).toLocaleTimeString('zh-TW')}` : '每 20 秒自動存在這台裝置的瀏覽器'}</small></button>
    <label className="chk"><input type="checkbox" checked={low} onChange={(e) => { ui.setState({ lowMotion: e.target.checked }); game.scene.lowMotion = e.target.checked }} />減少動態效果（雲影、煙霧、彩帶）</label>
    <p className="keys">{touch ? '單指拖曳移動地圖，雙指縮放。選好建築後點地圖決定位置，再按確認建造。鋪街道時直接拖曳，或先點起點再點終點。' : '左鍵拖曳或 WASD 移動，滾輪縮放，右鍵取消。Q 再蓋一棟同樣的，X 拆除，Z 復原，空白鍵暫停，H 回廣場，M 到礦山。拿著工具時，用右鍵拖曳移動地圖。'}</p>
    <button className={`big ${sure ? 'bad' : ''}`} onClick={() => { if (sure) { ui.setState({ menu: false }); void game.reset() } else setSure(true) }}>{sure ? '再按一次，清空小鎮重新開始' : '重新開始'}<small>{sure ? '目前的小鎮會消失，無法復原' : '從空的老城廣場開始'}</small></button></div></div>
}
function Intro() {
  if (!ui((q) => q.intro)) return null; const C = [['smelt', '隔牆直送', '上下游緊貼著蓋，貨會自己過牆，不占人手。'], ['house', '街道送貨', '離得遠就鋪街道，民宅裡的送貨員會自己找路。'], ['bike', '產品回到鎮上', '做出腳踏車，送貨員就改騎車。做出鋼管，樓就能加高。']] as const
  return <div className="veil"><div className="p dlg intro" role="dialog" aria-label="機械小鎮"><h1>機械小鎮</h1><p>整座小鎮就是一條生產線。你決定誰和誰當鄰居、街道怎麼走、哪棟樓要長高。</p><div className="cards">{C.map(([k, t, x]) => <div key={k}><img src={thumb(k)} alt="" draggable={false} /><b>{t}</b><small>{x}</small></div>)}</div><button className="yes go" onClick={() => { ui.setState({ intro: false }); void game.save() }}>開始蓋小鎮</button></div></div>
}
function Finale() {
  if (!ui((q) => q.finale)) return null; const s = game.sim, B = [...s.blds.values()].filter((b) => b.kind !== 'hall'), t = Math.round(s.tick / 1200), end = s.order >= ORDERS.length, title = end ? '纜車開滿山谷' : '腳踏車節開始了'
  return <div className="veil"><div className="p dlg intro" role="dialog" aria-label={title}><h1>{title}</h1><p>{end ? '小鎮和礦山連成一片，山谷裡的每一節車廂都是你做的。' : '從一塊鐵礦到滿街的腳踏車，這座小鎮是你蓋出來的。河對岸的礦山，正等著重新通車。'}</p><div className="nums"><div><strong>{t}</strong>分鐘完成</div><div><strong>{s.made.bike}</strong>台腳踏車</div><div><strong>{B.length}</strong>棟建築</div>{end ? <div><strong>{s.made.cabin}</strong>節車廂</div> : <div><strong>{Math.max(...B.map((b) => b.floors.length))}</strong>層最高</div>}</div><button className="yes go" onClick={() => { ui.setState({ finale: false }); if (!end) game.look(-14, 18) }}>{end ? '繼續擴建' : '看看對岸'}</button></div></div>
}
export function App() {
  const el = useRef<HTMLDivElement>(null), s = ui(), once = useRef(false); useEffect(() => { if (once.current) return; once.current = true; game.start(el.current!).catch((e) => ui.setState({ fatal: String(e?.message ?? e) })) }, [])
  return <><div ref={el} className="stage" />
    {!s.ready && <div className="boot"><h1>機械小鎮</h1><p>{s.fatal || '正在打開小鎮'}</p>{!s.fatal && <i className="bar"><i style={{ width: `${s.load * 100}%` }} /></i>}</div>}
    {s.ready && !s.intro && <div className={`hud ${s.touch ? 'touch' : ''}`}>
      <div className="tl"><Top /><Order /></div>
      <div className="tr"><div className="top"><button className="p sq" onClick={() => ui.setState({ speed: s.speed ? 0 : 1 })} aria-label={s.speed ? '暫停' : '繼續'}><I n={s.speed ? 'pause' : 'play'} /></button>{[1, 2, 4].map((v) => <button key={v} className={`p sq ${s.speed === v ? 'on' : ''}`} aria-pressed={s.speed === v} onClick={() => ui.setState({ speed: v })}>{v}×</button>)}<button className="p sq" onClick={() => ui.setState({ menu: true })} aria-label="選單"><I n="menu" /></button></div>
        <div className="zoom"><button className="p sq go2" onClick={() => game.home()} aria-label="回廣場"><I n="home" /></button>{game.sim.order >= OPEN_MT && <button className="p sq go2" onClick={() => game.hill()} aria-label="到礦山"><I n="hill" /></button>}<button className="p sq" onClick={() => game.scene.zoomAt(game.scene.w / 2, game.scene.h / 2, 0.75)} aria-label="縮小"><I n="minus" /></button><button className="p sq" onClick={() => game.scene.zoomAt(game.scene.w / 2, game.scene.h / 2, 1.333)} aria-label="放大"><I n="plus" /></button></div></div>
      <Inspector /><div className="bot"><Acts /><Dock /></div></div>}
    {s.banner && <div className="p banner" role="status"><b>{s.banner.title}</b>{s.banner.text}</div>}
    <Menu />{s.ready && <Intro />}<Finale /><div className="toasts" role="status">{s.toasts.map((t) => <div key={t.id} className={`p ${t.bad ? 'no' : ''}`}>{t.text}</div>)}</div></>
}
