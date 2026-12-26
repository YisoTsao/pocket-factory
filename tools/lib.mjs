import { createServer } from 'node:http'
import { join, normalize } from 'node:path'
import { mkdirSync, existsSync, readdirSync, readFileSync } from 'node:fs'
import { chromium } from 'playwright-core'
const find = () => { const b = process.env.PLAYWRIGHT_BROWSERS_PATH ?? '/opt/pw-browsers'; if (existsSync(b)) for (const d of readdirSync(b)) for (const p of [`${b}/${d}/chrome-linux/chrome`, `${b}/${d}/chrome-linux64/chrome`]) if (existsSync(p)) return p; return ['/usr/bin/google-chrome', '/usr/bin/chromium'].find((p) => existsSync(p)) }
export async function start(port = 4330) {
  // 直接供應 dist/，多支腳本可同時跑
  const mime = { html: 'text/html', js: 'text/javascript', css: 'text/css', webp: 'image/webp', woff2: 'font/woff2' }; const server = createServer((q, r) => { const f = join('dist', normalize(new URL(q.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html'); if (!existsSync(f)) { r.writeHead(404); return r.end() } r.writeHead(200, { 'content-type': mime[f.split('.').pop()] ?? 'application/octet-stream' }); r.end(readFileSync(f)) })
  await new Promise((r) => server.listen(port, '127.0.0.1', r)); const url = `http://127.0.0.1:${port}/`
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH ?? find(), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] }); const errors = []
  const open = async (w, h, o = {}) => { const ctx = await browser.newContext({ locale: 'zh-TW', viewport: { width: w, height: h }, ...o }); const page = await ctx.newPage(); page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()) }); await page.goto(url); await page.waitForFunction(() => window.__pfm?.ui.getState().ready, null, { timeout: 30000 }); return page }
  return { url, browser, errors, open, stop: async () => { await browser.close(); server.close() } }
}
export const dir = (d) => { mkdirSync(d, { recursive: true }); return d }
