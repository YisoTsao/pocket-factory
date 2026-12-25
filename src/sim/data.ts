/** 物品與工坊資料。速度單位：每層樓每分鐘 */
export const ITEMS = ['ore', 'ingot', 'tube', 'gear', 'rubber', 'tire', 'bike', 'copper', 'wire', 'cabin'] as const
export type Item = (typeof ITEMS)[number]
export const INAME: Record<Item, string> = { ore: '鐵礦', ingot: '鐵錠', tube: '鋼管', gear: '齒輪', rubber: '橡膠', tire: '輪胎', bike: '腳踏車', copper: '銅礦', wire: '銅線', cabin: '車廂' }
export type Craft = 'mine' | 'rubber' | 'smelt' | 'tube' | 'gear' | 'tire' | 'bike' | 'copper' | 'wire' | 'cabin'
export type Kind = Craft | 'house' | 'hall' | 'station'
export interface Def { name: string; size: number; in: [Item, number][]; out: Item | null; rate: number; soil?: 1 | 2 | 3; note: string }
export const DEFS: Record<Kind, Def> = {
  mine: { name: '鐵礦場', size: 3, in: [], out: 'ore', rate: 20, soil: 1, note: '只能蓋在灰色的礦地上' },
  rubber: { name: '膠園', size: 3, in: [], out: 'rubber', rate: 20, soil: 2, note: '只能蓋在褐色的沃土上' },
  smelt: { name: '熔鐵坊', size: 3, in: [['ore', 1]], out: 'ingot', rate: 30, note: '把鐵礦熔成鐵錠' },
  tube: { name: '軋管坊', size: 2, in: [['ingot', 1]], out: 'tube', rate: 30, note: '把鐵錠壓成鋼管' },
  gear: { name: '齒輪坊', size: 2, in: [['ingot', 2]], out: 'gear', rate: 15, note: '用 2 個鐵錠做 1 個齒輪' },
  tire: { name: '輪胎坊', size: 2, in: [['rubber', 1]], out: 'tire', rate: 20, note: '把橡膠做成輪胎' },
  bike: { name: '車行', size: 3, in: [['tube', 2], ['gear', 1], ['tire', 2]], out: 'bike', rate: 5, note: '用鋼管、齒輪和輪胎組出腳踏車' },
  copper: { name: '銅礦場', size: 3, in: [], out: 'copper', rate: 20, soil: 3, note: '只能蓋在橘色的銅礦地上，礦地在對岸的礦山' },
  wire: { name: '拉線坊', size: 2, in: [['copper', 2]], out: 'wire', rate: 12, note: '用 2 個銅礦拉出 1 捲銅線' },
  cabin: { name: '車廂廠', size: 3, in: [['wire', 2], ['tube', 2], ['gear', 1]], out: 'cabin', rate: 4, note: '用銅線、鋼管和齒輪組出纜車車廂' },
  station: { name: '纜車站', size: 3, in: [], out: null, rate: 0, note: '小鎮和礦山各蓋一座，纜車就會自動來回送貨' },
  house: { name: '民宅', size: 2, in: [], out: null, rate: 0, note: '每層樓住 2 位送貨員' },
  hall: { name: '鎮公所', size: 4, in: [], out: null, rate: 0, note: '鎮民委託的東西都送來這裡' },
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
