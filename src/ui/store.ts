import { create } from 'zustand'
import type { Kind } from '../sim/data'
export type Tool = { k: 'road' } | { k: 'del' } | { k: 'bld'; kind: Kind } | null
export interface UI {
  ready: boolean; load: number; fatal: string; rev: number; sel: number; tool: Tool; speed: number; toasts: { id: number; text: string; bad: boolean }[]; banner: { title: string; text: string } | null; pending: { text: string; ok: boolean; bad: boolean } | null
  menu: boolean; intro: boolean; finale: boolean; adding: boolean; touch: boolean; readOnly: boolean; savedAt: number; lowMotion: boolean; orderOpen: boolean
}
export const ui = create<UI>(() => ({ ready: false, load: 0, fatal: '', rev: 0, sel: 0, tool: null, speed: 1, toasts: [], banner: null, pending: null, menu: false, intro: false, finale: false, adding: false, touch: matchMedia('(pointer: coarse)').matches, readOnly: false, savedAt: 0, lowMotion: matchMedia('(prefers-reduced-motion: reduce)').matches, orderOpen: true }))
let n = 0
export const toast = (text: string, bad = false) => { const id = ++n; ui.setState((s) => ({ toasts: [...s.toasts.filter((t) => t.text !== text).slice(-2), { id, text, bad }] })); setTimeout(() => ui.setState((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })), 3600) }
let bt = 0
export const banner = (title: string, text: string) => { ui.setState({ banner: { title, text } }); clearTimeout(bt); bt = window.setTimeout(() => ui.setState({ banner: null }), 6500) }
