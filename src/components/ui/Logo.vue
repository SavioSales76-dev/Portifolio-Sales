<script setup>
// Logo: arcos S + "Sávio Sales" em texto (o "o" é a letra normal). tone light = texto creme, dark = texto escuro.
import Shape from './Shape.vue'

defineProps({
  tone: { type: String, default: 'light' },
  href: { type: String, default: '#home' },
})
</script>

<template>
  <a :href="href" class="logo" :class="`logo--${tone}`" aria-label="Sávio Sales — início">
    <Shape name="arcsS" class="logo__symbol" />
    <span class="logo__word" aria-hidden="true">Sávio Sales</span>
  </a>
</template>

<style scoped>
.logo {
  display: inline-flex;
  align-items: center;
  gap: 12px;
  color: var(--color-cream);
}
.logo--dark { color: var(--color-on-accent); }

.logo__symbol {
  width: 34px;
  height: 34px;
  transition: transform .8s var(--ease-out);
}
.logo:hover .logo__symbol { transform: rotate(90deg); }

.logo__word {
  font-size: 26px;
  font-weight: 600;
  line-height: 1;
  letter-spacing: -0.03em;
  white-space: nowrap;
}

.logo:focus-visible {
  outline: 2px solid var(--color-coral);
  outline-offset: 6px;
  border-radius: var(--radius-min);
}
</style>
