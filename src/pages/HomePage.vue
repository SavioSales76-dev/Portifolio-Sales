<script setup>
// Página inicial (rota "/"). Ao voltar de um case, a página volta para onde estava (ou para a
// seção do #hash) depois que as seções terminam de montar pins e textos.
import { onMounted } from 'vue'
import { useRoute } from 'vue-router'
import SiteHeader from '@/components/layout/SiteHeader.vue'
import HeroSection from '@/components/sections/HeroSection.vue'
import AboutSection from '@/components/sections/AboutSection.vue'
import ProcessSection from '@/components/sections/ProcessSection.vue'
// Lista vertical em WebGL (ProjectsSection, o carrossel antigo, continua no projeto para comparação)
import ProjectsList from '@/components/sections/ProjectsList.vue'
import ContactSection from '@/components/sections/ContactSection.vue'
import SiteFooter from '@/components/layout/SiteFooter.vue'
import { gsap, ScrollTrigger } from '@/lib/gsap'
import { getLenis, scrollToTarget } from '@/lib/scroll'
import { takeHomeScroll } from '@/router'

const route = useRoute()

onMounted(async () => {
  const saved = takeHomeScroll()
  const hash = route.hash
  if (saved == null && !hash) return
  // espera as seções montarem (fontes + SplitText + pins) para a altura da página estar certa
  await document.fonts.ready
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
  ScrollTrigger.refresh()
  if (hash) {
    scrollToTarget(hash, { duration: 1.2 })
  } else {
    const lenis = getLenis()
    lenis ? lenis.scrollTo(saved, { immediate: true, force: true }) : window.scrollTo(0, saved)
    gsap.ticker.tick()
  }
})
</script>

<template>
  <!--
    Camadas do rastro de shapes (ShapeTrail, fixed z-1):
    - o FUNDO de cada seção fica num elemento NÃO posicionado → pinta abaixo do rastro;
    - o CONTEÚDO de cada seção fica em "relative z-10" → passa por cima do rastro.
    Não dar position/z-index ao <main> nem às <section> com fundo, senão o rastro some atrás delas.
  -->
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
</template>
