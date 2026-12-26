import { createRoot } from 'react-dom/client'
import { App } from './ui/App'
import { sound } from './ui/audio'
import { game } from './ui/game'
import { ui } from './ui/store'
import './ui/style.css'
Object.assign(window, { __pfm: { game, ui, sound } })
createRoot(document.getElementById('app')!).render(<App />)
