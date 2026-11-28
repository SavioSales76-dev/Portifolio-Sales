<script setup>
/**
 * IconButton — botão só com ícone (setas ← → do showcase de Projetos, seta ↗ dos cards de Contato).
 * Atalho do AppButton com iconOnly; aceita as mesmas props e variáveis --btn-*.
 *
 *   <IconButton icon="arrow-right" label="Próximo projeto" />                         ← círculo stroke 56px
 *   <IconButton icon="arrow-up-right" label="Enviar e-mail" shape="square" size="lg" variant="fill" />
 *
 * `label` vira o aria-label (obrigatório: o botão não tem texto visível).
 */
import { ref } from 'vue'
import AppButton from './AppButton.vue'

defineOptions({ inheritAttrs: false }) // os atributos vão inteiros para o AppButton abaixo

defineProps({
  icon: { type: String, required: true },
  label: { type: String, required: true },
  shape: { type: String, default: 'circle' },
})

const btn = ref(null)
defineExpose({ focus: () => btn.value?.focus() })
</script>

<template>
  <AppButton ref="btn" v-bind="$attrs" :icon="icon" :shape="shape" :aria-label="label" icon-only />
</template>
