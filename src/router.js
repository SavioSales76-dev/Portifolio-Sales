// Rotas: home ("/") e páginas de case ("/projetos/:slug").
// A rolagem é controlada à mão (Lenis + ScrollTrigger): ao sair da home guardamos a posição e a
// HomePage a restaura quando as seções terminam de montar; os cases sempre abrem no topo.
import { createRouter, createWebHistory } from 'vue-router'
import HomePage from '@/pages/HomePage.vue'
import { PROJECTS } from '@/data/projects'
import { getLenis } from '@/lib/scroll'

let homeScroll = null
/** Posição da home guardada ao sair para um case (lida uma vez) */
export function takeHomeScroll() {
  const y = homeScroll
  homeScroll = null
  return y
}

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', name: 'home', component: HomePage },
    {
      path: '/projetos/:slug',
      name: 'case',
      component: () => import('@/pages/CasePage.vue'),
      props: true,
      // só projetos com case publicado; os outros voltam para a lista
      beforeEnter: (to) => (PROJECTS.some((p) => p.id === to.params.slug && p.case) ? true : { path: '/', hash: '#projetos' }),
    },
    { path: '/:rest(.*)*', redirect: '/' },
  ],
  scrollBehavior: () => false, // quem rola é a página (ver acima)
})

router.beforeEach((to, from) => {
  if (from.name === 'home' && to.name !== 'home') homeScroll = window.scrollY
})
router.afterEach((to, from) => {
  if (to.name === 'case' && from.name) {
    const lenis = getLenis()
    lenis ? lenis.scrollTo(0, { immediate: true, force: true }) : window.scrollTo(0, 0)
  }
})

export default router
