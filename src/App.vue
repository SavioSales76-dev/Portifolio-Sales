<script setup>
import SiteHeader from '@/components/layout/SiteHeader.vue'
import HeroSection from '@/components/sections/HeroSection.vue'
import AboutSection from '@/components/sections/AboutSection.vue'
import ProcessSection from '@/components/sections/ProcessSection.vue'
// Branch feat/projetos-lista-webgl: lista vertical em WebGL no lugar do carrossel (ProjectsSection
// continua no projeto para comparação — basta trocar o componente abaixo).
import ProjectsList from '@/components/sections/ProjectsList.vue'
import ContactSection from '@/components/sections/ContactSection.vue'
import ShapeTrail from '@/components/ui/ShapeTrail.vue'
import SiteFooter from '@/components/layout/SiteFooter.vue'
</script>

<template>
  <!--
    Camadas do rastro de shapes (ShapeTrail, fixed z-1):
    - o FUNDO de cada seção fica num elemento NÃO posicionado → pinta abaixo do rastro;
    - o CONTEÚDO de cada seção fica em "relative z-10" → passa por cima do rastro.
    Não dar position/z-index ao <main> nem às <section> com fundo, senão o rastro some atrás delas.
  -->
  <!-- isolate: o footer fixo (z-index −1) fica atrás das seções, mas acima do fundo deste div -->
  <div class="isolate bg-base text-cream">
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
    <ShapeTrail />
  </div>
</template>
