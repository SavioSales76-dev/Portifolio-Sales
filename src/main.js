import { createApp } from 'vue'
import './style.css'
import App from './App.vue'

import { initScroll } from './lib/scroll'

initScroll()
createApp(App).mount('#app')
