<script setup>
import SiteHeader from '@/components/layout/SiteHeader.vue'
import HeroSection from '@/components/sections/HeroSection.vue'
import AboutSection from '@/components/sections/AboutSection.vue'
import ProcessSection from '@/components/sections/ProcessSection.vue'
import ProjectsSection from '@/components/sections/ProjectsSection.vue'
import ShapeTrail from '@/components/ui/ShapeTrail.vue'
</script>

<template>
  <!--
    Camadas do rastro de shapes (ShapeTrail, fixed z-1):
    - o FUNDO de cada seção fica num elemento NÃO posicionado → pinta abaixo do rastro;
    - o CONTEÚDO de cada seção fica em "relative z-10" → passa por cima do rastro.
    Não dar position/z-index ao <main> nem às <section> com fundo, senão o rastro some atrás delas.
  -->
  <div class="bg-base text-cream">
    <div id="home" class="flex min-h-svh flex-col">
      <SiteHeader />
      <HeroSection />
    </div>
    <main>
      <AboutSection />
      <ProcessSection />
      <ProjectsSection />
    </main>
    <ShapeTrail />
  </div>
</template>
