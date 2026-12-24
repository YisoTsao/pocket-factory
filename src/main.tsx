import { createRoot } from 'react-dom/client'
import { App } from './ui/App'
import { game } from './ui/game'
import { ui } from './ui/store'
import './ui/style.css'
Object.assign(window, { __pfm: { game, ui } })
createRoot(document.getElementById('app')!).render(<App />)
