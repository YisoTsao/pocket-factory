/** 方向：0 = +x（畫面右下）、1 = +y（右上）、2 = -x（左上）、3 = -y（左下） */
export const DX = [1, 0, -1, 0] as const
export const DY = [0, 1, 0, -1] as const
export const TPS = 20
/** 輸送帶定點單位：一格 256，物品間距 64（每格 4 件），每步 16 = 每秒 1.25 格 */
export const U = 256, GAP = 64, SPEED = 16

export const ITEMS = [
  { id: 'oreI', name: '鐵礦' }, { id: 'oreC', name: '銅礦' }, { id: 'coal', name: '煤' }, { id: 'stone', name: '石料' },
  { id: 'ingot', name: '鐵錠' }, { id: 'cu', name: '銅錠' }, { id: 'brick', name: '耐火磚' }, { id: 'plate', name: '鐵板' },
  { id: 'gear', name: '齒輪' }, { id: 'wire', name: '銅線' }, { id: 'screw', name: '螺絲' }, { id: 'chassis', name: '底盤' }, { id: 'sci1', name: '紅色研究匣' },
] as const
export type ItemId = (typeof ITEMS)[number]['id']
export const IT = Object.fromEntries(ITEMS.map((x, i) => [x.id, i])) as Record<ItemId, number>

export type Kind = 'miner' | 'furnace' | 'press' | 'mill' | 'assembler' | 'split' | 'warehouse' | 'core'
export interface Def { name: string; w: number; d: number; /** 出料口外側那一格相對建築中心的位置（未旋轉，朝 +x） */ out?: [number, number]; note: string }
export const DEFS: Record<Kind, Def> = {
  miner: { name: '採礦機', w: 3, d: 3, out: [2, 0], note: '蓋在礦脈上，礦格越多採得越快' },
  furnace: { name: '熔爐', w: 3, d: 3, out: [2, 0], note: '自動辨認礦石種類' },
  press: { name: '沖壓機', w: 2, d: 2, out: [1.5, -0.5], note: '做鐵板或齒輪' },
  mill: { name: '切削機', w: 2, d: 2, out: [1.5, -0.5], note: '做螺絲或銅線' },
  assembler: { name: '組裝廠', w: 4, d: 4, out: [2.5, -1.5], note: '把多種零件組成一件' },
  split: { name: '分流器', w: 1, d: 1, note: '平均分到每一條接出去的輸送帶' },
  warehouse: { name: '倉庫', w: 4, d: 3, note: '收下任何物品' },
  core: { name: '總部', w: 6, d: 6, note: '收下任何物品，計入目標' },
}
export interface Recipe { id: string; name: string; at: Kind; ticks: number; in: [number, number][]; out: [number, number] }
const r = (id: string, name: string, at: Kind, sec: number, i: [ItemId, number][], o: [ItemId, number]): Recipe => ({ id, name, at, ticks: sec * TPS, in: i.map(([k, n]) => [IT[k], n]), out: [IT[o[0]], o[1]] })
/** 數值與規格書「配方表」的階段 1 相同 */
export const RECIPES: Recipe[] = [
  r('iron', '鐵錠', 'furnace', 2, [['oreI', 1]], ['ingot', 1]), r('copper', '銅錠', 'furnace', 2, [['oreC', 1]], ['cu', 1]), r('brick', '耐火磚', 'furnace', 3, [['stone', 2]], ['brick', 1]),
  r('plate', '鐵板', 'press', 2, [['ingot', 1]], ['plate', 1]), r('gear', '齒輪', 'press', 2, [['ingot', 2]], ['gear', 1]),
  r('screw', '螺絲', 'mill', 2, [['ingot', 1]], ['screw', 4]), r('wire', '銅線', 'mill', 1, [['cu', 1]], ['wire', 2]),
  r('chassis', '底盤', 'assembler', 6, [['plate', 2], ['gear', 1], ['screw', 4]], ['chassis', 1]), r('sci1', '紅色研究匣', 'assembler', 6, [['gear', 1], ['wire', 2]], ['sci1', 1]),
]
export const RID = Object.fromEntries(RECIPES.map((x, i) => [x.id, i])) as Record<string, number>
export const recipesOf = (k: Kind) => RECIPES.map((x, i) => [x, i] as const).filter(([x]) => x.at === k)
/** 採礦機滿 9 格礦時每分鐘 60 件 */
export const MINE_TICKS = 20
export const STATUS = ['run', 'starve', 'block', 'noore', 'idle'] as const
export type Status = 0 | 1 | 2 | 3 | 4
