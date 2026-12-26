import { create } from 'zustand'
import { msg, type Key, type Lang, type Msg, type Vars } from '../i18n'
import type { Kind } from '../sim/data'
export type Tool = { k: 'road' } | { k: 'del' } | { k: 'bld'; kind: Kind } | null
/** gate：讀檔出狀況時擋在開場前面的對話框。read 讀不到、bad 打不開、found 恢復後發現先前的存檔 */
export type Gate = 'read' | 'bad' | 'found' | null
export interface UI {
  lang: Lang; ready: boolean; load: number; fatal: string; rev: number; sel: number; tool: Tool; speed: number; toasts: { id: number; m: Msg; bad: boolean }[]; reward: number | null; pending: { m: Msg; ok: boolean; bad: boolean } | null
  menu: boolean; intro: boolean; finale: boolean; adding: boolean; touch: boolean; savedAt: number; lowMotion: boolean; music: boolean; sfx: boolean; orderOpen: boolean
  gate: Gate; saveErr: boolean; other: '' | 'busy' | 'newer'
}
export const ui = create<UI>(() => ({ lang: 'en', ready: false, load: 0, fatal: '', rev: 0, sel: 0, tool: null, speed: 1, toasts: [], reward: null, pending: null, menu: false, intro: false, finale: false, adding: false, touch: matchMedia('(pointer: coarse)').matches, savedAt: 0, lowMotion: matchMedia('(prefers-reduced-motion: reduce)').matches, music: true, sfx: true, orderOpen: true, gate: null, saveErr: false, other: '' }))
let n = 0
export const toast = (m: Msg, bad = false) => { const id = ++n, key = JSON.stringify(m); ui.setState((s) => ({ toasts: [...s.toasts.filter((t) => JSON.stringify(t.m) !== key).slice(-2), { id, m, bad }] })); setTimeout(() => ui.setState((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })), bad ? 4600 : 3200) }
export const say = (k: Key, v?: Vars) => toast(msg(k, v))
let bt = 0
export const reward = (i: number) => { ui.setState({ reward: i }); clearTimeout(bt); bt = window.setTimeout(() => ui.setState({ reward: null }), 9000) }
