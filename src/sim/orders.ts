import type { Item } from './data'
import type { Sim } from './sim'
/** 完成第幾個委託後解鎖 */
export const OPEN_MT = 6, POWERED = 8
export interface Step { text: string; ok: (s: Sim) => boolean }
export interface Order { title: string; who: string; say: string; item: Item; n: number; done: string; steps: Step[] }
const has = (s: Sim, k: string) => [...s.blds.values()].some((b) => b.floors.includes(k as never))
const fed = (s: Sim, k: string) => [...s.blds.values()].some((b) => b.kind === k && s.linked(b))
export const ORDERS: Order[] = [
  { title: '點亮街道', who: '鎮長', say: '晚上街上黑漆漆的。給我 20 個鐵錠，我來打造路燈。', item: 'ingot', n: 20, done: '路燈裝好了，每條街都亮起來，也有新鎮民搬進來送貨',
    steps: [{ text: '在灰色礦地蓋鐵礦場', ok: (s) => has(s, 'mine') }, { text: '蓋熔鐵坊，緊貼礦場就能隔牆直送', ok: (s) => has(s, 'smelt') }, { text: '用街道把熔鐵坊接到廣場', ok: (s) => fed(s, 'smelt') }] },
  { title: '修好廣場噴泉', who: '鐘錶匠', say: '噴泉的大齒輪壞很久了，需要 16 個新齒輪。', item: 'gear', n: 16, done: '噴泉轉起來了，看熱鬧的人變多了',
    steps: [{ text: '蓋齒輪坊，靠街道或緊貼熔鐵坊', ok: (s) => has(s, 'gear') }, { text: '齒輪坊接到街道', ok: (s) => fed(s, 'gear') }] },
  { title: '鋪平街道', who: '修路工', say: '泥土路太難推車。給我 30 根鋼管做壓路機，我把路鋪成石板。', item: 'tube', n: 30, done: '全鎮鋪上石板路，送貨員走得更快',
    steps: [{ text: '蓋軋管坊並接到街道', ok: (s) => fed(s, 'tube') }, { text: '缺人手時，用鐵錠蓋民宅', ok: (s) => s.carriers.length > 8 }] },
  { title: '第一批腳踏車', who: '送貨員', say: '推車好累。每做好 1 台腳踏車，就有 1 個人改騎車送貨。', item: 'bike', n: 6, done: '送貨員騎上你做的腳踏車，速度加倍',
    steps: [{ text: '在褐色沃土蓋膠園', ok: (s) => has(s, 'rubber') }, { text: '蓋輪胎坊，把橡膠做成輪胎', ok: (s) => has(s, 'tire') }, { text: '蓋車行，接到街道', ok: (s) => fed(s, 'bike') }] },
  { title: '腳踏車節', who: '全體鎮民', say: '大家都想要一台！再做 30 台，我們就在廣場辦慶典。', item: 'bike', n: 30, done: '腳踏車節開始了！對岸礦山的居民也想來看看',
    steps: [{ text: '看哪裡缺料，把那棟樓加高', ok: (s) => [...s.blds.values()].some((b) => b.kind !== 'house' && b.floors.length > 1) }, { text: '車行達到每分鐘 10 台', ok: (s) => s.rate('bike') >= 10 }] },
  { title: '修好登山纜車', who: '老礦工', say: '河對岸有座銅礦山，纜車斷了好多年。給我 30 根鋼管，我把鋼索接回去。', item: 'tube', n: 30, done: '霧散了，礦山開放建設，工具列多了纜車站和銅礦的工坊',
    steps: [{ text: '軋管坊不夠快就加高或多蓋一棟', ok: (s) => s.rate('tube') >= 20 }] },
  { title: '山上的銅', who: '老礦工', say: '兩邊各蓋一座纜車站就會通車。先送 40 個銅礦下來看看成色。', item: 'copper', n: 40, done: '銅礦第一次送進小鎮，纜車正式通車',
    steps: [{ text: '在小鎮蓋纜車站，接到街道', ok: (s) => [...s.blds.values()].some((b) => b.kind === 'station' && b.x > -5 && s.access(b).length > 0) }, { text: '在對岸礦山再蓋一座纜車站', ok: (s) => s.lines.length > 0 }, { text: '銅礦場緊貼山上的纜車站', ok: (s) => [...s.blds.values()].some((b) => b.kind === 'copper' && s.linked(b)) }] },
  { title: '全鎮通電', who: '電工', say: '有銅線就能牽電。給我 36 捲，全鎮的機器都會轉得更快。', item: 'wire', n: 36, done: '全鎮通電，所有工坊快兩成',
    steps: [{ text: '蓋拉線坊，放山上比較省纜車', ok: (s) => has(s, 'wire') }, { text: '銅線每分鐘 10 捲', ok: (s) => s.rate('wire') >= 10 }] },
  { title: '開滿山谷的纜車', who: '全體鎮民', say: '大家都想上山看雪！每做好 1 節車廂，就會掛上纜車線多載一趟。', item: 'cabin', n: 12, done: '車廂掛滿山谷，熱氣球也升空了',
    steps: [{ text: '蓋車廂廠，需要銅線、鋼管和齒輪', ok: (s) => has(s, 'cabin') }, { text: '在礦山蓋民宅，讓山上也有送貨員', ok: (s) => [...s.blds.values()].some((b) => b.kind === 'house' && b.x < -5) }, { text: '車廂每分鐘 4 節', ok: (s) => s.rate('cabin') >= 4 }] },
]
