import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { DICT, match, setLang, t, type Key } from '../src/i18n'
const files = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? files(`${d}/${f.name}`) : /\.tsx?$/.test(f.name) ? [`${d}/${f.name}`] : [])).filter((f) => !f.startsWith('src/i18n'))
const code = (f: string) => readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1')
describe('字典', () => {
  it('兩份字典的 key 完全相同，沒有空字串，代入值也一致', () => { const a = Object.keys(DICT.zh).sort(), b = Object.keys(DICT.en).sort(); expect(b).toEqual(a); console.log(`字典 key：${a.length}／${b.length}`); for (const k of a as Key[]) { expect(DICT.zh[k].trim()).not.toBe(''); expect(DICT.en[k].trim()).not.toBe(''); const v = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort(); expect(v(DICT.en[k]), k).toEqual(v(DICT.zh[k])) } })
  it('英文字典裡沒有中文', () => { for (const [k, s] of Object.entries(DICT.en)) expect(/[\u3000-\u9fff\uff00-\uffef]/.test(s), k).toBe(false) })
  it('字典以外沒有寫死的文字', () => {
    for (const f of files('src')) { const s = code(f); expect(s.match(/[\u3000-\u9fff\uff00-\uffef]+/g), f).toBe(null); if (f.endsWith('x')) { expect(s.match(/(?:aria-label|title|alt|placeholder)="[^"]*[A-Za-z]{2}[^"]*"/g), f).toBe(null); expect((s.match(/(?<![=])>[^\S\n]*[A-Za-z][A-Za-z ,.!?']{2,}\s*</g) ?? []), f).toEqual([]) } }
  })
  it('語言代碼對應：中文變體用繁中，其他不支援的用英文', () => { expect(['zh-TW', 'zh-Hant-HK', 'zh', 'zh-CN', 'en-GB', 'fr-FR', 'ja', undefined].map(match)).toEqual(['zh', 'zh', 'zh', 'zh', 'en', null, null, null]) })
  it('代入名稱會跟著語言換', () => { setLang('zh'); expect(t('t.built', { b: '@b.mine' })).toBe('鐵礦場蓋好了'); setLang('en'); expect(t('t.built', { b: '@b.mine' })).toBe('Iron Mine built'); expect(t('t.near', { b: '@b.mine+b.gear' })).toContain('Iron Mine, Gear Workshop') })
})
