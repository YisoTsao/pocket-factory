// IndexedDB 雙槽存檔：寫入另一槽 → 讀回驗證 → 才切換指標。壞檔保留原文供下載。
const DB = 'pocket-factory-town'
let dbp: Promise<IDBDatabase> | null = null
const open = () => (dbp ??= new Promise((ok, no) => { const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => ok(r.result); r.onerror = () => { dbp = null; no(r.error) } }))
async function get<T>(k: string): Promise<T | undefined> { const d = await open(); return new Promise((ok, no) => { const r = d.transaction('kv').objectStore('kv').get(k); r.onsuccess = () => ok(r.result as T); r.onerror = () => no(r.error) }) }
async function put(k: string, v: unknown): Promise<void> { const d = await open(); return new Promise((ok, no) => { const t = d.transaction('kv', 'readwrite'); t.objectStore('kv').put(v, k); t.oncomplete = () => ok(); t.onerror = () => no(t.error); t.onabort = () => no(t.error) }) }
export type Mode = 'main'
export interface Slot { json: string; at: number; sum: number; info: { tick: number; blds: number; goal: number } }
export const sum = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0 }

export async function writeSave(mode: Mode, json: string): Promise<void> {
  const cur = (await get<'A' | 'B'>(`${mode}:ptr`)) ?? 'B'; const next = cur === 'A' ? 'B' : 'A'; const s = JSON.parse(json)
  await put(`${mode}:${next}`, { json, at: Date.now(), sum: sum(json), info: { tick: s.tick, blds: s.blds.length, goal: s.order } } satisfies Slot)
  const back = await get<Slot>(`${mode}:${next}`); if (!back || back.json !== json) throw new Error('存檔驗證失敗')
  await put(`${mode}:ptr`, next)
}
/** 依新到舊回傳兩個槽，checksum 不符的標為 bad。 */
export async function readSlots(mode: Mode): Promise<{ key: 'A' | 'B'; slot: Slot; bad: boolean }[]> {
  const ptr = (await get<'A' | 'B'>(`${mode}:ptr`)) ?? 'A'; const out = []
  for (const k of [ptr, ptr === 'A' ? 'B' : 'A'] as const) { const s = await get<Slot>(`${mode}:${k}`); if (s) out.push({ key: k, slot: s, bad: typeof s.json !== 'string' || sum(s.json) !== s.sum }) }
  return out
}
/** 只有備份槽可用時把指標切過去，下一次存檔才不會先覆蓋好檔。 */
export async function keepBad(mode: Mode, good: 'A' | 'B', raw: string) { await put(`${mode}:bad`, raw); await put(`${mode}:ptr`, good) }
export const readBad = (mode: Mode) => get<string>(`${mode}:bad`)


/** 同時只允許一個分頁寫入。 */
export async function claimWriter(): Promise<boolean> { if (!navigator.locks) return true; return new Promise((ok) => { navigator.locks.request('pftown-writer', { ifAvailable: true }, (l) => { ok(!!l); return l ? new Promise(() => {}) : undefined }).catch(() => ok(true)) }) }
