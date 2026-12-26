import { ImageSource, Rectangle, Texture } from 'pixi.js'
import atlas from '../data/atlas.json'
export const A = atlas as unknown as { pages: number; frames: Record<string, [number, number, number, number, number, number, number]>; gw: number; gh: number; gc: number }
export interface Spr { t: Texture; ax: number; ay: number }
const img = (n: string) => new Promise<HTMLImageElement>((ok, no) => { const i = new Image(); i.onload = () => i.decode().then(() => ok(i), () => ok(i)); i.onerror = () => no(new Error(`Image failed: ${n}`)); i.src = `./a/${n}` })
export const load = async (n: string, mip = true) => new ImageSource({ resource: await img(n), autoGenerateMipmaps: mip, scaleMode: 'linear', mipmapFilter: 'linear' })
export async function loadAll(prog: (p: number) => void): Promise<{ g: ImageSource; spr: Record<string, Spr> }> {
  const names = ['g.webp', ...Array.from({ length: A.pages }, (_, i) => `s${i}.webp`)]; let k = 0; const src = await Promise.all(names.map(async (n) => { const s = await load(n); prog(++k / names.length); return s }))
  const spr: Record<string, Spr> = {}; for (const [n, [p, x, y, w, h, ax, ay]] of Object.entries(A.frames)) spr[n] = { t: new Texture({ source: src[1 + p]!, frame: new Rectangle(x, y, w, h) }), ax: ax / w, ay: ay / h }
  return { g: src[0]!, spr }
}
const c2 = (w: number, h: number, f: (g: CanvasRenderingContext2D) => void) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')!); return Texture.from(c) }
export const cloudTex = () => c2(256, 160, (g) => { for (const [x, y, r] of [[80, 90, 62], [130, 70, 64], [180, 92, 58], [120, 100, 56]] as const) { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, 'rgba(20,50,70,.5)'); q.addColorStop(1, 'rgba(20,50,70,0)'); g.fillStyle = q; g.fillRect(0, 0, 256, 160) } })
export const softTex = (c: string) => c2(64, 64, (g) => { const q = g.createRadialGradient(32, 32, 1, 32, 32, 31); q.addColorStop(0, `rgba(${c},.9)`); q.addColorStop(0.45, `rgba(${c},.38)`); q.addColorStop(1, `rgba(${c},0)`); g.fillStyle = q; g.fillRect(0, 0, 64, 64) })
/** 狀態泡泡：0 缺料（圖示另外疊上）、1 成品堆滿、2 沒接到街道 */
export const bubbleTex = (k: 0 | 1 | 2) => c2(88, 104, (g) => {
  g.fillStyle = '#FFF9EA'; g.strokeStyle = k === 1 ? '#C6492F' : k === 2 ? '#C6492F' : '#D98A1C'; g.lineWidth = 6; g.beginPath(); g.arc(44, 44, 37, Math.PI * 0.62, Math.PI * 0.38); g.lineTo(44, 99); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#C6492F'; g.strokeStyle = '#1D3F42'; g.lineWidth = 5; g.lineCap = 'round'
  if (k === 1) { g.fillStyle = '#C98A4B'; for (const [x, y] of [[24, 44], [44, 44], [34, 24]] as const) { g.beginPath(); g.roundRect(x, y, 19, 19, 3); g.fill() } }
  if (k === 2) { g.beginPath(); g.moveTo(32, 24); g.lineTo(24, 64); g.moveTo(56, 24); g.lineTo(64, 64); g.stroke(); g.setLineDash([7, 9]); g.beginPath(); g.moveTo(44, 26); g.lineTo(44, 62); g.stroke(); g.setLineDash([]); g.strokeStyle = '#C6492F'; g.lineWidth = 6; g.beginPath(); g.moveTo(22, 30); g.lineTo(66, 58); g.stroke() }
})
