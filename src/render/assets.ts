import { ImageSource, Rectangle, Texture } from 'pixi.js'
import atlas from '../data/atlas.json'
export const A = atlas as unknown as { belt: [number, number]; pages: number; frames: Record<string, [number, number, number, number, number, number, number]>; chunks: [number, number][]; sea: number }
const img = (n: string) => new Promise<HTMLImageElement>((ok, no) => { const i = new Image(); i.onload = () => i.decode().then(() => ok(i), () => ok(i)); i.onerror = () => no(new Error(`圖檔讀取失敗：${n}`)); i.src = `./a/${n}` })
export const load = async (n: string, mip = true) => new ImageSource({ resource: await img(n), autoGenerateMipmaps: mip, scaleMode: 'linear', mipmapFilter: 'linear' })
export interface Tex { belts: ImageSource; items: ImageSource; map: ImageSource; spr: Record<string, { t: Texture; ax: number; ay: number }> }
export async function loadAll(prog: (p: number) => void): Promise<Tex> {
  const names = ['belts.webp', 'items.webp', 'map.webp', ...Array.from({ length: A.pages }, (_, i) => `s${i}.webp`)]; let k = 0
  const src = await Promise.all(names.map(async (n) => { const s = await load(n); prog(++k / names.length); return s }))
  const spr: Tex['spr'] = {}; for (const [n, [p, x, y, w, h, ax, ay]] of Object.entries(A.frames)) spr[n] = { t: new Texture({ source: src[3 + p]!, frame: new Rectangle(x, y, w, h) }), ax: ax / w, ay: ay / h }
  return { belts: src[0]!, items: src[1]!, map: src[2]!, spr }
}
const c2 = (w: number, h: number, f: (g: CanvasRenderingContext2D) => void) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')!); return Texture.from(c) }
export const cloudTex = () => c2(256, 160, (g) => { for (const [x, y, r] of [[80, 90, 62], [130, 70, 64], [180, 92, 58], [120, 100, 56]] as const) { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, 'rgba(20,50,70,.5)'); q.addColorStop(1, 'rgba(20,50,70,0)'); g.fillStyle = q; g.fillRect(0, 0, 256, 160) } })
export const puffTex = () => c2(64, 64, (g) => { const q = g.createRadialGradient(32, 32, 4, 32, 32, 30); q.addColorStop(0, 'rgba(255,255,255,.85)'); q.addColorStop(0.6, 'rgba(255,255,255,.45)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64) })
/** 狀態泡泡：1 缺料（向下箭頭）、2 出口堵住（方塊）、3 沒有礦 */
export const badgeTex = (k: 1 | 2 | 3) => c2(64, 76, (g) => {
  g.fillStyle = '#FFF9EA'; g.strokeStyle = '#1D3F42'; g.lineWidth = 4; g.beginPath(); g.arc(32, 32, 27, Math.PI * 0.62, Math.PI * 0.38); g.lineTo(32, 72); g.closePath(); g.fill(); g.stroke()
  g.fillStyle = ['', '#C9821B', '#C6492F', '#6A6470'][k]!; g.beginPath(); if (k === 1) { g.moveTo(32, 48); g.lineTo(17, 31); g.lineTo(26, 31); g.lineTo(26, 16); g.lineTo(38, 16); g.lineTo(38, 31); g.lineTo(47, 31) } else if (k === 2) g.rect(20, 20, 24, 24); else { g.moveTo(18, 23); g.lineTo(23, 18); g.lineTo(46, 41); g.lineTo(41, 46) } g.closePath(); g.fill()
})
