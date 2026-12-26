// 存檔：整座小鎮是一份 JSON，寫到非最新的那一槽並讀回驗證，任何一步失敗都不會動到上一份。
// 先用 IndexedDB；連線斷了會重新開啟，還是不行就改用 localStorage。讀檔時比較兩邊，取最新的一份。
// 資料庫名稱沿用舊名：改掉的話，現有玩家的存檔就讀不到了
const DB = 'pocket-factory-town', LS = 'pf-town:'
type Slots = 'A' | 'B'
let dbp: Promise<IDBDatabase> | null = null
const timed = <T>(p: Promise<T>) => new Promise<T>((ok, no) => { const id = setTimeout(() => no(new Error('timeout')), 5000); p.then((v) => { clearTimeout(id); ok(v) }, (e) => { clearTimeout(id); no(e) }) })
const open = () => (dbp ??= new Promise((ok, no) => { const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => { const d = r.result; d.onclose = () => { dbp = null }; d.onversionchange = () => { d.close(); dbp = null }; ok(d) }; r.onerror = () => no(r.error); r.onblocked = () => no(new Error('blocked')) }))
/** 連線可能被瀏覽器中途關掉（手機切到背景時常見），失敗就換一條新連線再試一次 */
async function idb<T>(f: (d: IDBDatabase) => Promise<T>): Promise<T> { try { return await timed(open().then(f)) } catch { dbp = null; try { return await timed(open().then(f)) } catch (e) { dbp = null; throw e } } }
interface Store { get<T>(k: string): Promise<T | undefined>; put(k: string, v: unknown): Promise<void> }
const db: Store = {
  get: <T>(k: string) => idb((d) => new Promise<T | undefined>((ok, no) => { const r = d.transaction('kv').objectStore('kv').get(k); r.onsuccess = () => ok(r.result as T); r.onerror = () => no(r.error) })),
  put: (k, v) => idb((d) => new Promise<void>((ok, no) => { const t = d.transaction('kv', 'readwrite'); t.objectStore('kv').put(v, k); t.oncomplete = () => ok(); t.onerror = () => no(t.error); t.onabort = () => no(t.error) })),
}
const ls: Store = {
  async get<T>(k: string) { const s = localStorage.getItem(LS + k); if (s === null) return undefined; try { return JSON.parse(s) as T } catch { return { json: s, sum: -1 } as T } },
  async put(k, v) { localStorage.setItem(LS + k, JSON.stringify(v)) },
}
/** n 只增不減：以時間為底，時鐘被往回調時改用上一個值加一。兩種儲存空間各自寫入也能比出新舊 */
export interface Slot { json: string; at: number; sum: number; n?: number; info?: { tick: number; blds: number; goal: number } }
export interface Found { store: Store; key: Slots; slot: Slot; bad: boolean }
export const sum = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0 }
const isBad = (s: Slot) => typeof s.json !== 'string' || sum(s.json) !== s.sum
async function slots(store: Store): Promise<Found[]> { const L: Found[] = []; for (const key of ['A', 'B'] as const) { const slot = await store.get<Slot>(`main:${key}`); if (slot) L.push({ store, key, slot, bad: isBad(slot) }) } return L }
const order = (q: Found) => q.slot.n ?? q.slot.at ?? 0, newest = (a: Found, b: Found) => order(b) - order(a)

/** 依新到舊列出所有存檔。完全讀不到，或知道 IndexedDB 裡有存檔卻讀不到時，丟出錯誤 */
export async function readSlots(): Promise<Found[]> {
  let err: unknown = null; const L: Found[] = []; try { L.push(...(await slots(db))) } catch (e) { err = e }
  let there = false; try { L.push(...(await slots(ls))); there = localStorage.getItem(LS + 'idb') === '1' } catch (e) { if (err) throw e } if (err && there && !L.length) throw err; return L.sort(newest)
}
let top = 0
export async function writeSave(json: string): Promise<number> {
  const s = JSON.parse(json), at = Date.now(); let n = Math.max(at, top + 1), last: unknown = null; const all = new Map<Store, Found[]>()
  for (const st of [db, ls]) try { const L = (await slots(st)).sort(newest); all.set(st, L); for (const q of L) n = Math.max(n, order(q) + 1) } catch (e) { last = e }
  for (const st of [db, ls]) {
    const L = all.get(st); if (!L) continue; const keep = L.find((q) => !q.bad)?.key, key: Slots = keep === 'A' ? 'B' : 'A'
    try { await st.put(`main:${key}`, { json, at, n, sum: sum(json), info: { tick: s.tick, blds: s.blds.length, goal: s.order } } satisfies Slot); const b = await st.get<Slot>(`main:${key}`); if (!b || b.json !== json || b.n !== n) throw new Error('verify'); top = n; try { if (st === db) { await db.put('main:ptr', key); localStorage.setItem(LS + 'idb', '1') } } catch { /* 只是輔助標記 */ } return at } catch (e) { last = e }
  }
  throw last ?? new Error('no storage')
}
/** 打不開的存檔另外留一份原文 */
export async function keepBad(raw: string) { try { await db.put('main:bad', raw) } catch { try { await ls.put('bad', raw) } catch { /* 盡力而為 */ } } }

export interface Settings { ver: 1; lang?: 'zh' | 'en'; low?: boolean; music?: boolean; sfx?: boolean }
export const readSetSync = (): Settings | null => { try { const s = localStorage.getItem(LS + 'set'); return s ? (JSON.parse(s) as Settings) : null } catch { return null } }
export const readSet = async (): Promise<Settings | null> => readSetSync() ?? (await db.get<Settings>('set').catch(() => undefined)) ?? null
export async function writeSet(s: Settings) { await Promise.allSettled([db.put('set', s), ls.put('set', s)]) }

/** 同時只允許一個分頁寫入。拿不到時先回傳 false，等對方關掉後呼叫 later */
export async function claimWriter(later: () => void): Promise<boolean> {
  if (!navigator.locks) return true; const hold = () => new Promise<void>(() => {})
  const now = await new Promise<boolean>((ok) => { navigator.locks.request('pftown-writer', { ifAvailable: true }, (l) => { ok(!!l); return l ? hold() : undefined }).catch(() => ok(true)) })
  if (!now) navigator.locks.request('pftown-writer', () => { later(); return hold() }).catch(() => {}); return now
}
