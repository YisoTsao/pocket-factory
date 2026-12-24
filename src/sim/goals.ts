import { IT } from './data'
/** 第一段引導：從第一座採礦機到第一批底盤。src=made 看累計產量，stock 看已交貨數量 */
export const GOALS: { title: string; how: string; item: number; n: number; src: 'made' | 'stock' }[] = [
  { title: '開採鐵礦', how: '在鐵礦脈上蓋一座採礦機，出料口接上輸送帶', item: IT.oreI, n: 10, src: 'made' },
  { title: '煉出鐵錠', how: '把鐵礦用輸送帶送進熔爐', item: IT.ingot, n: 10, src: 'made' },
  { title: '壓出鐵板', how: '把鐵錠送進沖壓機', item: IT.plate, n: 10, src: 'made' },
  { title: '分出齒輪和螺絲', how: '用分流器把鐵錠分給沖壓機與切削機', item: IT.screw, n: 40, src: 'made' },
  { title: '組出底盤', how: '鐵板、齒輪、螺絲送進組裝廠', item: IT.chassis, n: 5, src: 'made' },
  { title: '交貨底盤', how: '把底盤用輸送帶送到總部或倉庫', item: IT.chassis, n: 20, src: 'stock' },
  { title: '紅色研究匣', how: '銅線加齒輪，在另一座組裝廠製作並交貨', item: IT.sci1, n: 20, src: 'stock' },
]
