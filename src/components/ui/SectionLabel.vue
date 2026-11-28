<script setup>
// Rótulo de seção entre chaves: "{ Sobre }" — chaves Geist Light 44px + texto 20px.
// Animação: quando entra na tela, as chaves abrem do centro para fora (x ±20px, opacidade 0→1).
import { onMounted, onBeforeUnmount, ref } from 'vue'
import { gsap, MQ } from '@/lib/gsap'

defineProps({
  label: { type: String, required: true },
  tone: { type: String, default: 'dark' }, // dark = texto escuro (fundo creme); light = creme
})

const root = ref(null)
let ctx

onMounted(() => {
  if (window.matchMedia(MQ.reduceMotion).matches) return
  ctx = gsap.context(() => {
    gsap.timeline({
      defaults: { duration: .9, ease: 'power4.out' },
      scrollTrigger: { trigger: root.value, start: 'top 85%', toggleActions: 'play none none reverse' },
    })
      .from('[data-brace="l"]', { x: 20, opacity: 0 }, 0)
      .from('[data-brace="r"]', { x: -20, opacity: 0 }, 0)
      .from('[data-label]', { opacity: 0, duration: .6 }, .1)
  }, root.value)
})
onBeforeUnmount(() => ctx?.revert())
</script>

<template>
  <span ref="root" class="section-label" :class="`section-label--${tone}`">
    <span data-brace="l" class="section-label__brace" aria-hidden="true">{</span>
    <span data-label class="section-label__text">{{ label }}</span>
    <span data-brace="r" class="section-label__brace" aria-hidden="true">}</span>
  </span>
</template>

<style scoped>
.section-label {
  display: inline-flex;
  align-items: center;
  gap: 12px;
  white-space: nowrap;
  color: var(--color-on-accent);
}
.section-label--light { color: var(--color-cream); }
.section-label__brace {
  display: inline-block;
  font-weight: 300;
  font-size: clamp(32px, 3.06vw, 44px);
  line-height: 1;
}
.section-label__text {
  font-size: clamp(16px, 1.39vw, 20px);
  line-height: 1.4;
}
</style>
