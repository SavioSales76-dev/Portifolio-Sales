// Rotas: home ("/") e páginas de case ("/projetos/:slug").
// A rolagem é controlada à mão (Lenis + ScrollTrigger): ao sair da home guardamos a posição e a
// HomePage a restaura quando as seções terminam de montar; os cases abrem no topo — a rolagem
// para o topo acontece em App.vue, com a cortina já cobrindo a tela.
import { createRouter, createWebHistory } from 'vue-router'
import HomePage from '@/pages/HomePage.vue'
import { PROJECTS } from '@/data/projects'
import { saveHomeScroll } from '@/lib/navState'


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
  if (from.name === 'home' && to.name !== 'home') saveHomeScroll(window.scrollY)
})

export default router
