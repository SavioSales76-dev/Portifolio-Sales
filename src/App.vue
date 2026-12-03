<script setup>
// Casca do site: troca de página com uma cortina (GSAP) e o rastro de shapes global.
// Links "#seção" (logo, menu) feitos para a home também funcionam a partir de um case:
// interceptamos o clique e navegamos para "/#seção".
import { onMounted, onBeforeUnmount, ref } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { gsap, ScrollTrigger } from '@/lib/gsap'
import { isReduced } from '@/lib/motion'
import ShapeTrail from '@/components/ui/ShapeTrail.vue'
import { getLenis } from '@/lib/scroll'
import { beginTransition, endTransition } from '@/lib/navState'

const router = useRouter()
const route = useRoute()
const curtain = ref(null)

function onDocClick(e) {
  if (route.name === 'home' || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey) return
  const a = e.target.closest?.('a[href^="#"]')
  if (!a) return
  e.preventDefault()
  router.push({ path: '/', hash: a.getAttribute('href') })
}

// Cortina da troca de página.
// 1) ANTES de navegar (guarda do router) a cortina sobe e cobre a tela, com a página atual parada
//    onde está. Precisa ser antes: ao trocar de rota o Vue já desmonta a página que sai, as seções
//    desfazem pins e efeitos e a página encolhe — se a cortina ainda não cobrisse, isso apareceria.
// 2) A troca acontece por baixo dela; a página nova entra no lugar (case: no topo).
// 3) A cortina desce revelando a página nova.
// No primeiro carregamento e com reduced motion, nada disso: a troca é direta.
let covered = false
function cover() {
  return new Promise((resolve) => {
    gsap.fromTo(curtain.value, { scaleY: 0, transformOrigin: '50% 100%' }, {
      scaleY: 1, duration: 0.55, ease: 'power4.inOut', overwrite: true, onComplete: resolve,
    })
  })
}
const removeGuard = router.beforeEach(async (to, from) => {
  if (!from.name || to.path === from.path || isReduced) return // 1º carregamento / só o #hash
  beginTransition()
  await cover()
  covered = true
})

// Navegação cancelada ou que termina na mesma página (redirect): não haverá "entrada" — desce já
const removeAfter = router.afterEach((to, from, failure) => {
  if (covered && (failure || to.path === from.path)) {
    covered = false
    gsap.to(curtain.value, { scaleY: 0, duration: 0.5, ease: 'power4.inOut', overwrite: true, onComplete: endTransition })
  }
})

function onLeave(_el, done) {
  done() // a cortina já cobre a tela (ou não há animação)
}
function onEnter(_el, done) {
  // case novo começa no topo
  if (route.name === 'case') {
    const lenis = getLenis()
    lenis?.resize()
    lenis ? lenis.scrollTo(0, { immediate: true, force: true }) : window.scrollTo(0, 0)
  }
  // a cortina desce mesmo que o recálculo das posições falhe — nunca pode ficar presa na tela
  try { ScrollTrigger.refresh() } catch (err) { if (import.meta.env.DEV) console.warn('[App] ScrollTrigger.refresh falhou', err) }
  if (!covered) {
    gsap.set(curtain.value, { scaleY: 0 })
    endTransition()
    return done()
  }
  covered = false
  gsap.fromTo(curtain.value, { scaleY: 1, transformOrigin: '50% 0%' }, { scaleY: 0, duration: 0.7, ease: 'power4.inOut', delay: 0.05, overwrite: true, onComplete: () => { endTransition(); done() } })
}

onMounted(() => document.addEventListener('click', onDocClick))
onBeforeUnmount(() => {
  document.removeEventListener('click', onDocClick)
  removeGuard()
  removeAfter()
})
</script>

<template>
  <!-- isolate: o footer fixo (z-index −1) fica atrás das seções, mas acima do fundo deste div -->
  <div class="isolate bg-base text-cream">
    <RouterView v-slot="{ Component, route: r }">
      <Transition :css="false" mode="out-in" @leave="onLeave" @enter="onEnter">
        <component :is="Component" :key="r.path" />
      </Transition>
    </RouterView>
    <ShapeTrail />
    <div ref="curtain" class="page-curtain" aria-hidden="true" />
  </div>
</template>

<style scoped>
.page-curtain {
  position: fixed;
  inset: 0;
  z-index: 60; /* acima do header (40) e do menu (50) */
  background: linear-gradient(135deg, var(--color-coral), var(--color-pink));
  transform: scaleY(0);
  pointer-events: none;
}
</style>
