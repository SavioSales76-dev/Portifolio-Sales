import { createApp } from 'vue'
import './style.css'
import App from './App.vue'

import './lib/motion' // perfil de movimento em <html data-motion> antes de montar
import { initScroll } from './lib/scroll'

initScroll()
createApp(App).mount('#app')
