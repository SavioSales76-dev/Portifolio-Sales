<script setup>
// Página inicial (rota "/"). Ao voltar de um case, a página vai para onde estava (ou para a seção
// do #hash). As seções ainda montam pins, textos e WebGL depois disso — e cada recálculo do
// ScrollTrigger mexe na rolagem —, então o destino é reaplicado a cada recálculo por alguns
// segundos, até a pessoa rolar por conta própria.
import { useAlive } from '@/lib/alive'
import { onMounted, onBeforeUnmount } from 'vue'
import { useRoute } from 'vue-router'
import SiteHeader from '@/components/layout/SiteHeader.vue'
import HeroSection from '@/components/sections/HeroSection.vue'
import AboutSection from '@/components/sections/AboutSection.vue'
import ProcessSection from '@/components/sections/ProcessSection.vue'
// Lista vertical em WebGL (ProjectsSection, o carrossel antigo, continua no projeto para comparação)
import ProjectsList from '@/components/sections/ProjectsList.vue'
import ContactSection from '@/components/sections/ContactSection.vue'
import SiteFooter from '@/components/layout/SiteFooter.vue'
import { ScrollTrigger } from '@/lib/gsap'
import { getLenis } from '@/lib/scroll'
import { takeHomeScroll } from '@/lib/navState'

const route = useRoute()
let release = null

function jumpTo(dest) {
  const lenis = getLenis()
  // o Lenis guarda a altura da página (a do case, de 1 tela) e limitaria o salto ao topo
  lenis?.resize()
  if (typeof dest === 'number') {
    lenis ? lenis.scrollTo(dest, { immediate: true, force: true }) : window.scrollTo(0, dest)
  } else {
    const el = document.querySelector(dest)
    if (!el) return
    lenis ? lenis.scrollTo(el, { immediate: true, force: true }) : el.scrollIntoView()
  }
}

function settle(dest) {
  const apply = () => jumpTo(dest)
  apply()
  ScrollTrigger.addEventListener('refresh', apply)
  const stop = () => {
    ScrollTrigger.removeEventListener('refresh', apply)
    window.removeEventListener('wheel', stop)
    window.removeEventListener('touchstart', stop)
    window.removeEventListener('keydown', stop)
    clearTimeout(timer)
    release = null
  }
  const timer = setTimeout(stop, 8000)
  // só a rolagem da pessoa encerra; espera 0,8s para ignorar o embalo da roda/trackpad da troca
  const armTimer = setTimeout(() => {
    window.addEventListener('wheel', stop, { passive: true })
    window.addEventListener('touchstart', stop, { passive: true })
    window.addEventListener('keydown', stop)
  }, 800)
  release = () => { clearTimeout(armTimer); stop() }
}

const alive = useAlive()
onMounted(async () => {
  const saved = takeHomeScroll()
  // voltando de um case: a posição exata de antes; senão, a seção do #hash
  const dest = saved ?? (route.hash || null)
  if (dest == null) return
  // o #hash serviu para chegar na seção: sai do endereço, senão recarregar a página voltaria
  // para ela mesmo com a pessoa em outro ponto
  if (route.hash) window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search)
  // pula já (antes de a cortina abrir) e reaplica a cada recálculo enquanto as seções montam
  settle(dest)
  await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1500))])
  if (!alive()) return
  ScrollTrigger.refresh()
})
onBeforeUnmount(() => release?.())
</script>

<template>
  <!--
    Camadas do rastro de shapes (ShapeTrail, fixed z-1):
    - o FUNDO de cada seção fica num elemento NÃO posicionado → pinta abaixo do rastro;
    - o CONTEÚDO de cada seção fica em "relative z-10" → passa por cima do rastro.
    Não dar position/z-index ao <main> nem às <section> com fundo, senão o rastro some atrás delas.
  -->
  <!-- raiz única: a troca de página (Transition) só anima componentes com um elemento raiz.
       display: contents = sem caixa própria — não cobre o footer fixo (que fica atrás, z −1) nem
       rouba os eventos do mouse dele, e não muda as camadas do rastro. -->
  <div class="home-page contents">
  <div id="home" data-header-tone="dark" class="flex min-h-svh flex-col">
    <SiteHeader />
    <HeroSection />
  </div>
  <main>
    <AboutSection />
    <ProcessSection />
    <ProjectsList />
    <ContactSection />
  </main>
  <SiteFooter />
  </div>
</template>
