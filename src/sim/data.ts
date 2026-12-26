/** 物品與工坊資料。速度單位：每層樓每分鐘 */
export const ITEMS = ['ore', 'ingot', 'tube', 'gear', 'rubber', 'tire', 'bike', 'copper', 'wire', 'cabin'] as const
export type Item = (typeof ITEMS)[number]
export type Craft = 'mine' | 'rubber' | 'smelt' | 'tube' | 'gear' | 'tire' | 'bike' | 'copper' | 'wire' | 'cabin'
export type Kind = Craft | 'house' | 'hall' | 'station'
export interface Def { size: number; in: [Item, number][]; out: Item | null; rate: number; soil?: 1 | 2 | 3 }
export const DEFS: Record<Kind, Def> = {
  mine: { size: 3, in: [], out: 'ore', rate: 20, soil: 1 },
  rubber: { size: 3, in: [], out: 'rubber', rate: 20, soil: 2 },
  smelt: { size: 3, in: [['ore', 1]], out: 'ingot', rate: 30 },
  tube: { size: 2, in: [['ingot', 1]], out: 'tube', rate: 30 },
  gear: { size: 2, in: [['ingot', 2]], out: 'gear', rate: 15 },
  tire: { size: 2, in: [['rubber', 1]], out: 'tire', rate: 20 },
  bike: { size: 3, in: [['tube', 2], ['gear', 1], ['tire', 2]], out: 'bike', rate: 5 },
  copper: { size: 3, in: [], out: 'copper', rate: 20, soil: 3 },
  wire: { size: 2, in: [['copper', 2]], out: 'wire', rate: 12 },
  cabin: { size: 3, in: [['wire', 2], ['tube', 2], ['gear', 1]], out: 'cabin', rate: 4 },
  station: { size: 3, in: [], out: null, rate: 0 },
  house: { size: 2, in: [], out: null, rate: 0 },
  hall: { size: 4, in: [], out: null, rate: 0 },
}
export const TPS = 20
export const MAXF = 3
export const FLOOR_TUBES = 6
export const HOUSE_INGOTS = 10
export const LOAD = 4
/** 纜車站造價（鋼管）、每側最多幾座、每站每種貨最多堆幾個、每節車廂載幾個、車速（格／秒）、每條線送的車廂與上限 */
export const STATION_TUBES = 10
export const MAXS = 3
export const DOCK = 24
export const CAB = 4
export const CABLE = 3
export const FREE_CABS = 2
export const MAX_CABS = 10
export const POWER = 1.2
export const LOAD_SEC = 1.6
export const WALK = 1.9
export const RIDE = 3.8
/** 一樓是 base 時，樓上可以放哪些工坊。大機器放不進小工坊；礦場和膠園只能往上加自己 */
export const upper = (base: Kind): Craft[] => (base === 'mine' || base === 'rubber' || base === 'copper' ? [base] : base === 'smelt' || base === 'bike' || base === 'cabin' ? ['smelt', 'tube', 'gear', 'tire', 'bike', 'wire', 'cabin'] : base === 'tube' || base === 'gear' || base === 'tire' || base === 'wire' ? ['tube', 'gear', 'tire', 'wire'] : [])
export const DX = [1, 0, -1, 0], DY = [0, 1, 0, -1]
