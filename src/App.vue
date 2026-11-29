<script setup>
// Casca do site: troca de página com uma cortina (GSAP) e o rastro de shapes global.
// Links "#seção" (logo, menu) feitos para a home também funcionam a partir de um case:
// interceptamos o clique e navegamos para "/#seção".
import { onMounted, onBeforeUnmount, ref } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { gsap, ScrollTrigger } from '@/lib/gsap'
import { isReduced } from '@/lib/motion'
import ShapeTrail from '@/components/ui/ShapeTrail.vue'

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

// Cortina: sobe cobrindo a página que sai, desce revelando a que entra.
// Só em trocas de página: no primeiro carregamento (um case abre sob demanda e o Vue conta como
// "entrada") nada acontece.
let navigated = false
function onLeave(_el, done) {
  navigated = true
  if (isReduced) return done()
  gsap.fromTo(curtain.value, { scaleY: 0, transformOrigin: '50% 100%' }, { scaleY: 1, duration: 0.55, ease: 'power4.inOut', onComplete: done })
}
function onEnter(_el, done) {
  // a cortina desce mesmo que o recálculo das posições falhe — nunca pode ficar presa na tela
  try { ScrollTrigger.refresh() } catch (err) { if (import.meta.env.DEV) console.warn('[App] ScrollTrigger.refresh falhou', err) }
  if (isReduced || !navigated) {
    gsap.set(curtain.value, { scaleY: 0 })
    return done()
  }
  gsap.fromTo(curtain.value, { scaleY: 1, transformOrigin: '50% 0%' }, { scaleY: 0, duration: 0.7, ease: 'power4.inOut', delay: 0.05, onComplete: done })
}

onMounted(() => document.addEventListener('click', onDocClick))
onBeforeUnmount(() => document.removeEventListener('click', onDocClick))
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
