import { mount } from 'svelte'
import '@fontsource-variable/source-serif-4/opsz.css'
import '@fontsource-variable/source-serif-4/opsz-italic.css'
import '@fontsource-variable/cormorant/wght.css'
import '@fontsource-variable/cormorant/wght-italic.css'
import '@fontsource-variable/playfair-display/wght.css'
import '@fontsource-variable/jetbrains-mono/wght.css'
import './css/app.css'
import './css/looks/card.css'
import './css/looks/print.css'
import './css/looks/menu.css'
import './css/looks/spec.css'
import App from './App.svelte'

const app = mount(App, {
  target: document.getElementById('app'),
})

export default app
