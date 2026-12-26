import { en } from './en'
import { zh, type Key } from './zh'
export type { Key }
export type Lang = 'zh' | 'en'
/** 代入值以 @ 開頭時，會再查一次字典 */
export type Vars = Record<string, string | number>
export interface Msg { k: Key; v?: Vars }
export const msg = (k: Key, v?: Vars): Msg => (v ? { k, v } : { k })
export const DICT: Record<Lang, Record<Key, string>> = { zh, en }
export const LANGS: [Lang, string][] = [['en', 'English'], ['zh', '繁體中文']]
let cur: Lang = 'en'
export const lang = () => cur
export function setLang(l: Lang) { cur = l; if (typeof document !== 'undefined') { document.documentElement.lang = l === 'zh' ? 'zh-Hant' : 'en'; document.title = DICT[l].title } }
export function t(k: Key, v?: Vars): string { return DICT[cur][k].replace(/\{(\w+)\}/g, (m, n: string) => { const q = v?.[n]; return q === undefined ? m : typeof q === 'string' && q[0] === '@' ? q.slice(1).split('+').map((x) => t(x as Key)).join(cur === 'zh' ? '、' : ', ') : String(q) }) }
export const tm = (m: Msg) => t(m.k, m.v)
export const time = (at: number) => new Date(at).toLocaleTimeString(cur === 'zh' ? 'zh-TW' : 'en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
/** 語言代碼對應到支援的語言：所有中文變體用繁體中文，其餘不支援的回傳 null */
export const match = (c: unknown): Lang | null => (typeof c !== 'string' ? null : /^zh\b/i.test(c) ? 'zh' : /^en\b/i.test(c) ? 'en' : null)
/** 平台 SDK 的語系 → 瀏覽器語言（依偏好順序）→ 英文 */
export function detect(): Lang {
  let sdk: unknown; try { sdk = (window as unknown as { CrazyGames?: { SDK?: { user?: { systemInfo?: { locale?: string } } } } }).CrazyGames?.SDK?.user?.systemInfo?.locale } catch { /* 沒有 SDK，或還沒初始化 */ }
  if (typeof sdk === 'string' && sdk) return match(sdk) ?? 'en'; return match(navigator.languages?.[0] ?? navigator.language) ?? 'en'
}
