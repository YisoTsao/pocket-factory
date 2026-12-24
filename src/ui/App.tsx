import { useEffect, useRef, useState } from 'react'
import { DEFS, ITEMS, MINE_TICKS, RECIPES, TPS, recipesOf, type Kind } from '../sim/data'
import { GOALS } from '../sim/goals'
import { TOOLS, game } from './game'
import { toast, ui, type BenchResult, type Tool } from './store'

const Ico = ({ i, s = 30 }: { i: number; s?: number }) => <img src={`./a/i_${ITEMS[i]!.id}.webp`} width={s} height={s} alt={ITEMS[i]!.name} title={ITEMS[i]!.name} draggable={false} />
const uimg = (t: NonNullable<Tool>) => (t.k === 'belt' ? './a/u_belt.webp' : t.k === 'bld' ? `./a/u_${t.kind === 'split' ? 'split1' : t.kind}.webp` : '')
const label = (t: NonNullable<Tool>) => (t.k === 'belt' ? '輸送帶' : t.k === 'bld' ? DEFS[t.kind].name : '拆除')
const same = (a: Tool, b: Tool) => !!a && !!b && a.k === b.k && (a.k !== 'bld' || (b.k === 'bld' && a.kind === b.kind))
const P = { rot: 'M19 8a8 8 0 1 0 1 6M19 3v5h-5', undo: 'M8 5 3 10l5 5M3 10h10a6 6 0 0 1 0 12h-2', del: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13', menu: 'M4 6h16M4 12h16M4 18h16', pause: 'M8 5v14M16 5v14', play: 'M7 4l12 8-12 8z', x: 'M5 5l14 14M19 5 5 19', home: 'M4 11l8-7 8 7M6 10v10h12V10', plus: 'M12 5v14M5 12h14', minus: 'M5 12h14' }
const I = ({ n }: { n: keyof typeof P }) => <svg viewBox="0 0 24 24" width="22" height="22" fill={n === 'play' ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={P[n]} /></svg>

function Stock() {
  const s = ui((q) => q.slow); if (!s) return null; const L = ITEMS.map((_, i) => i).filter((i) => s.stock[i]! > 0).sort((a, b) => b - a).slice(0, 6)
  return <div className="p stock" aria-label="已交貨">{L.length ? L.map((i) => <span key={i}><Ico i={i} />{s.stock[i]!.toLocaleString()}</span>) : <span className="mute">還沒有交貨，把物品送進總部就會出現在這裡</span>}</div>
}
function Goal() {
  const s = ui((q) => q.slow), open = ui((q) => q.goalOpen); if (!s) return null; const g = GOALS[s.goal]
  if (!g) return <button className="p goal" onClick={() => ui.setState({ goalOpen: !open })}><b>這一版的目標都完成了</b>{open && <small>可以繼續擴建，或到選單跑效能測試</small>}</button>
  const v = Math.min(g.n, (g.src === 'made' ? s.made : s.stock)[g.item]!)
  return <button className="p goal" onClick={() => ui.setState({ goalOpen: !open })} aria-expanded={open}><b><Ico i={g.item} s={26} />{g.title}<em>{v} / {g.n}</em></b><i className="bar"><i style={{ width: `${(v / g.n) * 100}%` }} /></i>{open && <small>{g.how}</small>}</button>
}
function Mini() {
  const c = ui((q) => q.cam), pl = ui((q) => q.place); const ref = useRef<HTMLDivElement>(null)
  const go = (e: React.PointerEvent) => { if (e.type === 'pointermove' && !e.buttons) return; const r = ref.current!.getBoundingClientRect(), s = game.scene; s.cam.x = ((e.clientX - r.left) / r.width) * 15360; s.cam.y = ((e.clientY - r.top) / r.height) * 8192 - 4096; s.pan(0, 0) }
  return <div className="p mini"><div ref={ref} onPointerDown={go} onPointerMove={go}><img src="./a/mini.webp" alt="小地圖" draggable={false} /><i style={{ left: `${((c.x - c.w / 2) / 15360) * 100}%`, top: `${((c.y - c.h / 2 + 4096) / 8192) * 100}%`, width: `${(c.w / 15360) * 100}%`, height: `${(c.h / 8192) * 100}%` }} /></div><span>{pl}</span></div>
}
function Dock() {
  const tool = ui((q) => q.tool), touch = ui((q) => q.touch)
  return <div className="dock" role="toolbar" aria-label="建造">
    {TOOLS.map(({ tool: t, key }) => <button key={key} className={same(tool, t) ? 'on' : ''} aria-pressed={same(tool, t)} onClick={() => game.setTool(same(tool, t) ? null : t)} title={t.k === 'bld' ? DEFS[t.kind].note : '從出料口拉到下一座建築'}><img src={uimg(t)} alt="" draggable={false} />{label(t)}{!touch && <kbd>{key}</kbd>}</button>)}
    <button className={`cut ${tool?.k === 'del' ? 'on' : ''}`} aria-pressed={tool?.k === 'del'} onClick={() => game.setTool(tool?.k === 'del' ? null : { k: 'del' })}><I n="del" />拆除{!touch && <kbd>X</kbd>}</button>
  </div>
}
function Acts() {
  const tool = ui((q) => q.tool), p = ui((q) => q.pending), touch = ui((q) => q.touch), un = ui((q) => q.slow?.canUndo); if (!tool) return un ? <div className="acts"><button className="p sq" onClick={() => void game.undo()} aria-label="復原"><I n="undo" /></button></div> : null
  return <div className="acts">{p && <span className={`p hint ${p.bad ? 'no' : ''}`}>{p.text}</span>}{un && <button className="p sq" onClick={() => void game.undo()} aria-label="復原"><I n="undo" /></button>}{tool.k !== 'del' && <button className="p sq" onClick={() => game.rotate()} aria-label="旋轉"><I n="rot" /></button>}<button className="p" onClick={() => game.cancel()}>取消</button>{touch && <button className="p yes" disabled={!p?.ok} onClick={() => void game.commit()}>{tool.k === 'del' ? '確認拆除' : '確認建造'}</button>}</div>
}
const why = (k: Kind, st: number, need: string, ore: number) => (st === 0 ? '運作中' : st === 2 ? (k === 'split' ? '出口都滿了' : '停機：成品送不出去，檢查出料口的輸送帶') : st === 3 ? '停機：下方沒有礦' : st === 1 ? `停機：缺${need || '原料'}` : k === 'core' || k === 'warehouse' ? '收下任何送進來的物品' : ore ? '待命' : '待命')
function Inspector() {
  const d = ui((q) => q.detail), sel = ui((q) => q.sel), slow = ui((q) => q.slow); if (!sel || !d || !slow) return null; const R = d.recipe >= 0 && d.kind !== 'split' ? RECIPES[d.recipe]! : null
  const need = R ? R.in.filter(([k, n]) => d.inv[k]! < n).map(([k]) => ITEMS[k]!.name).join('、') : '礦石', L = recipesOf(d.kind), per = R ? (60 * TPS * R.out[1]) / R.ticks : 0
  return <div className="p insp" aria-label={DEFS[d.kind].name}>
    <header><b>{DEFS[d.kind].name}</b><button onClick={() => game.select(0)} aria-label="關閉"><I n="x" /></button></header>
    <p className={`st s${d.st}`}>{why(d.kind, d.st, need, d.ore)}</p>
    {d.kind === 'miner' && d.ore > 0 && <p className="row"><Ico i={d.ore - 1} />{ITEMS[d.ore - 1]!.name}<em>每分鐘 {Math.round((60 * TPS * d.oreN) / (MINE_TICKS * 9))}</em></p>}
    {R && <><div className="flow">{R.in.map(([k, n]) => <span key={k}><Ico i={k} s={36} />{d.inv[k]}／{n}</span>)}<b>→</b><span><Ico i={R.out[0]} s={36} />{R.out[1]}</span></div><i className="bar"><i style={{ width: `${(d.prog / R.ticks) * 100}%` }} /></i><p className="row">{ITEMS[R.out[0]]!.name}<em>最高每分鐘 {per}</em></p></>}
    {d.kind !== 'furnace' && L.length > 1 && <div className="recs">{L.map(([r, i]) => <button key={i} className={i === d.recipe ? 'on' : ''} aria-pressed={i === d.recipe} onClick={() => void game.cmd({ t: 'recipe', id: d.id, recipe: i })}><Ico i={r.out[0]} />{r.name}</button>)}</div>}
    {(d.kind === 'core' || d.kind === 'warehouse') && <div className="sum">{ITEMS.map((x, i) => (slow.stock[i]! > 0 ? <span key={x.id}><Ico i={i} s={26} />{x.name}<em>{slow.stock[i]!.toLocaleString()}</em></span> : null))}</div>}
    {d.kind !== 'core' && <footer><button onClick={() => game.pickTool()}>再蓋一座</button><button className="bad" onClick={() => void game.removeSel()}>拆除</button></footer>}
  </div>
}
const fmt = (r: BenchResult) => [`天空方舟計畫 M0 效能測試　${r.when}`, `結果：${r.pass ? '達標' : '未達標'}（目標 ${r.touch ? '手機 30' : '桌機 60'} fps）`, ...r.rows.map((q) => `${q.name}：平均 ${q.fps.toFixed(0)} fps，最慢 1% ${q.low.toFixed(0)} fps，95% 的畫面在 ${q.p95.toFixed(1)} ms 內，畫面內 ${q.items.toLocaleString()} 件`), `模擬每步平均 ${r.sim.toFixed(2)} ms，最長 ${r.simMax.toFixed(1)} ms（上限 50 ms）`, `畫面 ${r.screen}`, `顯示晶片 ${r.gpu}`, ...(r.hidden ? ['測試途中切換過分頁，數字可能偏低'] : [])].join('\n')
function Result() {
  const r = ui((q) => q.result); if (!r) return null; const t = fmt(r)
  const copy = () => navigator.clipboard.writeText(t).then(() => toast('已複製，貼到對話裡就可以'), () => toast('無法自動複製，請長按選取文字', true))
  return <div className="veil"><div className="p dlg" role="dialog" aria-label="效能測試結果"><header><b>{r.pass ? '這台裝置跑得動' : '這台裝置還跑不順'}</b><button onClick={() => ui.setState({ result: null })} aria-label="關閉"><I n="x" /></button></header>
    <div className="nums">{r.rows.map((q) => <div key={q.name}><strong>{q.fps.toFixed(0)}</strong> fps<small>{q.name}</small></div>)}</div><pre>{t}</pre><footer><button onClick={() => void game.bench()}>再測一次</button><button className="yes" onClick={copy}>複製結果</button></footer></div></div>
}
function Menu() {
  const o = ui((q) => q.menu), low = ui((q) => q.lowMotion), at = ui((q) => q.savedAt), touch = ui((q) => q.touch), [sure, setSure] = useState(false); useEffect(() => setSure(false), [o]); if (!o) return null
  return <div className="veil" onPointerDown={(e) => { if (e.target === e.currentTarget) ui.setState({ menu: false }) }}><div className="p dlg menu" role="dialog" aria-label="選單"><header><b>選單</b><button onClick={() => ui.setState({ menu: false })} aria-label="關閉"><I n="x" /></button></header>
    <button className="big yes" onClick={() => void game.bench()}>跑效能測試<small>2 萬件物品，約 30 秒，不影響目前進度</small></button>
    <button className="big" onClick={() => void game.demo()}>蓋一條示範底盤產線<small>蓋在總部左上方的鐵礦旁，之後可以修改</small></button>
    <button className="big" onClick={() => void game.save().then((k) => k && toast('已存檔'))}>立即存檔<small>{at ? `上次存檔 ${new Date(at).toLocaleTimeString('zh-TW')}` : '每 30 秒自動存在這台裝置的瀏覽器'}</small></button>
    <label className="chk"><input type="checkbox" checked={low} onChange={(e) => { ui.setState({ lowMotion: e.target.checked }); game.scene.lowMotion = e.target.checked }} />減少動態效果（雲影、煙霧）</label>
    <p className="keys">{touch ? '單指拖曳移動地圖，雙指縮放。選好建築後點地圖決定位置，再按確認建造。輸送帶先點起點，再點終點。' : '左鍵拖曳或 WASD 移動，滾輪縮放，右鍵取消。R 旋轉，Q 複製同款，X 拆除，Z 復原，空白鍵暫停，H 回總部。拿著建築時，用右鍵拖曳移動地圖。'}</p>
    <button className={`big ${sure ? 'bad' : ''}`} onClick={() => { if (sure) { ui.setState({ menu: false }); void game.reset() } else setSure(true) }}>{sure ? '再按一次，清空這張地圖重新開始' : '重新開始'}<small>{sure ? '目前的工廠會消失，無法復原' : '清空所有建築'}</small></button></div></div>
}
export function App() {
  const el = useRef<HTMLDivElement>(null), s = ui(), once = useRef(false)
  useEffect(() => { if (once.current) return; once.current = true; game.start(el.current!).catch((e) => ui.setState({ fatal: String(e?.message ?? e) })) }, [])
  return <><div ref={el} className="stage" />
    {!s.ready && <div className="boot"><h1>天空方舟計畫</h1><p>{s.fatal || '正在載入大地圖'}</p>{!s.fatal && <i className="bar"><i style={{ width: `${s.load * 100}%` }} /></i>}</div>}
    {s.ready && s.fatal && <div className="p fatal">{s.fatal}</div>}
    {s.ready && !s.bench && <div className={`hud ${s.touch ? 'touch' : ''}`}>
      <div className="tl"><Stock /><Goal /></div>
      <div className="tr"><div className="top"><button className="p sq" onClick={() => game.setSpeed(s.speed ? 0 : 1)} aria-label={s.speed ? '暫停' : '繼續'}><I n={s.speed ? 'pause' : 'play'} /></button>{[1, 2, 4].map((v) => <button key={v} className={`p sq ${s.speed === v ? 'on' : ''}`} aria-pressed={s.speed === v} onClick={() => game.setSpeed(v)}>{v}×</button>)}<button className="p sq" onClick={() => ui.setState({ menu: true })} aria-label="選單"><I n="menu" /></button></div><Mini />
        <div className="zoom"><button className="p sq" onClick={() => game.scene.center(119, 119)} aria-label="回總部"><I n="home" /></button><button className="p sq" onClick={() => game.scene.zoomAt(game.scene.w / 2, game.scene.h / 2, 0.75)} aria-label="縮小"><I n="minus" /></button><button className="p sq" onClick={() => game.scene.zoomAt(game.scene.w / 2, game.scene.h / 2, 1.333)} aria-label="放大"><I n="plus" /></button></div></div>
      <Inspector /><div className="bot"><Acts /><Dock /></div></div>}
    {s.bench && <div className="p benchbar"><b>效能測試中</b>{s.bench.phase}{s.bench.left > 0 && `，剩 ${s.bench.left} 秒`}</div>}
    <Menu /><Result /><div className="toasts" role="status">{s.toasts.map((t) => <div key={t.id} className={`p ${t.bad ? 'no' : ''}`}>{t.text}</div>)}</div></>
}
