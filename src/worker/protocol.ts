import type { Cmd, Save } from '../sim/sim'
import type { Kind, Status } from '../sim/data'
export type ToWorker =
  | { t: 'init'; save?: Save }
  | { t: 'cmd'; id: number; c: Cmd }
  | { t: 'speed'; v: number }
  | { t: 'view'; r: [number, number, number, number] }
  | { t: 'select'; id: number }
  | { t: 'save'; id: number }
  | { t: 'bench'; on: boolean; n: number }
  | { t: 'fast'; id: number; ticks: number }
  | { t: 'demo'; id: number }
  | { t: 'buf'; b: ArrayBuffer }
export interface TopoBld { id: number; kind: Kind; x: number; y: number; r: number; ore: number; recipe: number }
export interface Topo { t: 'topo'; belts: Int32Array; blds: TopoBld[]; bench: boolean }
export interface Detail { id: number; kind: Kind; st: Status; prog: number; recipe: number; ore: number; oreN: number; inv: number[]; out: number }
export interface Slow { t: 'slow'; tick: number; stock: number[]; made: number[]; rate: number[]; goal: number; onBelt: number; ms: number; msMax: number; tps: number; canUndo: boolean; st: Int32Array; detail: Detail | null }
/** items：每件 5 個數字：畫面 x、y、每步位移 x、y、種類 */
export interface Frame { t: 'frame'; tick: number; n: number; buf: ArrayBuffer; speed: number }
export type FromWorker = Topo | Slow | Frame | { t: 'ack'; id: number; err: string | null } | { t: 'saved'; id: number; json: string } | { t: 'bad'; msg: string }
