import { create } from 'zustand'
import type { Kind } from '../sim/data'
import type { Detail, Slow } from '../worker/protocol'
export type Tool = { k: 'belt' } | { k: 'del' } | { k: 'bld'; kind: Kind } | null
export interface BenchResult { when: string; items: number; belts: number; rows: { name: string; items: number; fps: number; p95: number; low: number }[]; sim: number; simMax: number; screen: string; gpu: string; touch: boolean; pass: boolean; hidden: boolean }
export interface UI {
  ready: boolean; load: number; fatal: string; slow: Slow | null; sel: number; detail: Detail | null; tool: Tool; rot: number; speed: number
  toasts: { id: number; text: string; bad: boolean }[]; pending: { text: string; ok: boolean; bad: boolean } | null; menu: boolean; touch: boolean; zoom: number; cam: { x: number; y: number; w: number; h: number }; place: string; bench: { phase: string; left: number } | null; result: BenchResult | null; readOnly: boolean; savedAt: number; lowMotion: boolean; goalOpen: boolean
}
export const ui = create<UI>(() => ({ ready: false, load: 0, fatal: '', slow: null, sel: 0, detail: null, tool: null, rot: 0, speed: 1, toasts: [], pending: null, menu: false, touch: matchMedia('(pointer: coarse)').matches, zoom: 1, cam: { x: 0, y: 0, w: 1, h: 1 }, place: '', bench: null, result: null, readOnly: false, savedAt: 0, lowMotion: matchMedia('(prefers-reduced-motion: reduce)').matches, goalOpen: true }))
let n = 0
export const toast = (text: string, bad = false) => { const id = ++n; ui.setState((s) => ({ toasts: [...s.toasts.filter((t) => t.text !== text).slice(-2), { id, text, bad }] })); setTimeout(() => ui.setState((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })), 3600) }
