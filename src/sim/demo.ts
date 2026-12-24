import { RID, type Kind } from './data'
import { route } from './route'
import type { Sim } from './sim'
/** 在總部旁的鐵礦蓋好一條完整的底盤產線（全部是玩家自己也能做的動作） */
export function buildDemo(s: Sim): string | null {
  const b: [Kind, number, number, number, number?][] = [
    ['miner', 104, 129, 3], ['miner', 105, 125, 1], ['split', 114, 128, 0], ['furnace', 117, 129, 0], ['furnace', 117, 125, 0], ['split', 124, 128, 0],
    ['press', 128, 132, 0, RID.plate], ['mill', 128, 128, 0, RID.screw], ['press', 128, 123, 0, RID.gear], ['assembler', 134, 126, 0, RID.chassis],
  ]
  for (const [k, x, y, r] of b) if (s.canPlace(k, x, y, r)) return '總部左上方的空地已經有東西，清空後再試一次'
  for (const [kind, x, y, r, recipe] of b) s.exec({ t: 'place', kind, x, y, r, ...(recipe === undefined ? {} : { recipe }) })
  const w: [[number, number], [number, number], boolean][] = [
    [[105, 128], [114, 128], true], [[114, 129], [118, 130], false], [[114, 127], [118, 126], false], [[121, 128], [124, 128], true], [[118, 130], [122, 128], true], [[118, 126], [122, 128], true],
    [[124, 129], [128, 132], false], [[125, 128], [128, 128], true], [[124, 127], [128, 123], false], [[128, 132], [135, 129], true], [[128, 128], [134, 128], true], [[128, 123], [135, 126], true], [[134, 126], [121, 118], false],
  ]
  for (const [a, z, xf] of w) { const r = route(s, a, z, xf); if (r.err) return r.err; s.exec({ t: 'belt', path: r.path }) }
  return null
}
