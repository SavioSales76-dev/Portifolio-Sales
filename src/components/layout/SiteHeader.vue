<script setup>
// Header fixo no topo: some ao rolar para baixo e volta ao rolar para cima.
// - No topo da página fica transparente; rolando, ganha um fundo translúcido com desfoque.
// - Troca de tom conforme a seção que está por baixo (data-header-tone="dark" | "light"):
//   creme sobre fundo escuro, escuro sobre fundo creme.
// - O root continua no fluxo com a altura do header (espaçador), então o layout da hero não muda.
import { onMounted, onBeforeUnmount, ref, nextTick } from 'vue'
import { gsap, MQ } from '@/lib/gsap'
import { getLenis } from '@/lib/scroll'
import Logo from '@/components/ui/Logo.vue'
import AppButton from '@/components/ui/AppButton.vue'
import MenuPanel from './MenuPanel.vue'
import { isReduced } from '@/lib/motion'

const root = ref(null)
const bar = ref(null)
const menuButton = ref(null)
const menuOpen = ref(false)
const scrolled = ref(false)
const tone = ref('dark') // tom do FUNDO sob o header → o header usa o contrário
let ctx
let hidden = false
let lastY = 0
let reduceMotion = false

function openMenu() {
  menuOpen.value = true
  setHidden(false)
}
async function closeMenu({ restoreFocus = true } = {}) {
  menuOpen.value = false
  if (restoreFocus) {
    await nextTick()
    menuButton.value?.focus()
  }
}

function setHidden(h) {
  if (hidden === h) return
  hidden = h
  gsap.to(bar.value, {
    yPercent: h ? -100 : 0,
    duration: reduceMotion ? 0 : h ? 0.45 : 0.6,
    ease: h ? 'power3.in' : 'power3.out',
    overwrite: true,
  })
}

// Seção sob o meio do header define o tom.
function updateTone() {
  const probe = bar.value.offsetHeight / 2
  const sections = document.querySelectorAll('[data-header-tone]')
  for (const s of sections) {
    const r = s.getBoundingClientRect()
    if (r.top <= probe && r.bottom > probe) {
      tone.value = s.dataset.headerTone
      return
    }
  }
}

function onScroll() {
  const y = window.scrollY
  const dy = y - lastY
  lastY = y
  scrolled.value = y > 8
  if (!menuOpen.value) {
    if (y < bar.value.offsetHeight) setHidden(false) // perto do topo: sempre visível
    else if (dy > 4) setHidden(true) // descendo: esconde
    else if (dy < -4) setHidden(false) // subindo: mostra
  }
  updateTone()
}

// Foco por teclado (Tab) num header escondido: mostra de volta.
function onFocusIn() {
  setHidden(false)
}

onMounted(() => {
  reduceMotion = isReduced
  ctx = gsap.context(() => {
    const mm = gsap.matchMedia()
    mm.add({ motion: `not all and ${MQ.reduceMotion}` }, () => {
      gsap.from('[data-anim="header-item"]', { y: -16, opacity: 0, duration: .8, stagger: .08, ease: 'power4.out', delay: .1 })
    })
  }, root.value)

  const lenis = getLenis()
  if (lenis) lenis.on('scroll', onScroll)
  else window.addEventListener('scroll', onScroll, { passive: true })
  onScroll()
})
onBeforeUnmount(() => {
  getLenis()?.off?.('scroll', onScroll)
  window.removeEventListener('scroll', onScroll)
  ctx?.revert()
})
</script>

<template>
  <!-- Espaçador no fluxo: mesma altura do header fixo -->
  <div ref="root" class="site-header">
    <header
      ref="bar"
      class="site-header__bar"
      :class="[`site-header__bar--on-${tone}`, { 'is-scrolled': scrolled }]"
      @focusin="onFocusIn"
    >
      <div data-anim="header-item"><Logo :tone="tone === 'light' ? 'dark' : 'light'" /></div>
      <div data-anim="header-item">
        <AppButton
          ref="menuButton"
          size="sm"
          :tone="tone === 'light' ? 'dark' : 'light'"
          label="Menu"
          aria-controls="site-menu"
          :aria-expanded="menuOpen"
          @click="openMenu"
        />
      </div>
    </header>

    <MenuPanel :open="menuOpen" @close="closeMenu" />
  </div>
</template>

<style scoped>
.site-header {
  --header-pad: clamp(16px, 3.1svh, 28px);
  position: relative;
  z-index: 40;
  height: calc(var(--header-pad) * 2 + 43px); /* 43px = botão "Menu" (sm) */
}

.site-header__bar {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  z-index: 40;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--header-pad) var(--gutter);
  background: transparent;
  transition:
    background-color .4s var(--ease-out),
    box-shadow .4s var(--ease-out);
  will-change: transform;
}
/* Rolando: fundo translúcido com desfoque, na cor da seção por baixo */
.site-header__bar.is-scrolled {
  -webkit-backdrop-filter: blur(14px) saturate(1.2);
  backdrop-filter: blur(14px) saturate(1.2);
}
.site-header__bar--on-dark.is-scrolled {
  background-color: rgb(14 16 15 / .72);
  box-shadow: 0 1px 0 rgb(255 252 225 / .06);
}
.site-header__bar--on-light.is-scrolled {
  background-color: rgb(255 252 225 / .78);
  box-shadow: 0 1px 0 rgb(14 16 15 / .08);
}
/* Sem desfoque (aparelho modesto ou navegador sem backdrop-filter): fundo quase opaco no lugar,
   o desfoque de uma barra fixa sobre a página rolando custa caro a cada quadro */
:global(html:not([data-motion="full"]) .site-header__bar.is-scrolled) {
  -webkit-backdrop-filter: none;
  backdrop-filter: none;
}
:global(html:not([data-motion="full"]) .site-header__bar--on-dark.is-scrolled) { background-color: rgb(14 16 15 / .96); }
:global(html:not([data-motion="full"]) .site-header__bar--on-light.is-scrolled) { background-color: rgb(255 252 225 / .97); }
/* Celular/tablet em pé: mesmo fundo quase opaco, sem desfoque (pesa no scroll) */
@media (max-width: 1023px) {
  .site-header__bar.is-scrolled {
    -webkit-backdrop-filter: none;
    backdrop-filter: none;
  }
  .site-header__bar--on-dark.is-scrolled { background-color: rgb(14 16 15 / .96); }
  .site-header__bar--on-light.is-scrolled { background-color: rgb(255 252 225 / .97); }
}
@supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
  .site-header__bar--on-dark.is-scrolled { background-color: rgb(14 16 15 / .96); }
  .site-header__bar--on-light.is-scrolled { background-color: rgb(255 252 225 / .97); }
}
</style>
