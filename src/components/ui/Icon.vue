<script setup>
/**
 * Icon — ícones animados do lucide-animated (portados para Vue + GSAP; ver ./icons/definitions.js).
 *
 *   <Icon name="arrow-right" />                 ← anima no hover/foco do <a>/<button> que o contém
 *   <Icon name="copy" trigger="self" />         ← anima no hover do próprio ícone
 *   <Icon name="check" trigger="none" ref="i" /> ← só por código: i.value.play()
 *
 * Props
 *   name     'arrow-right' | 'arrow-left' | 'arrow-down' | 'arrow-up' | 'arrow-up-right' | 'copy' | 'check'
 *   trigger  'parent' (padrão: o <a>/<button>/[data-icon-trigger] mais próximo) | 'self' | 'none'
 *   playOnMount  anima uma vez ao aparecer (ex.: o check depois de copiar)
 * Tamanho e cor vêm do CSS (width/height no svg, cor por currentColor).
 */
import { onMounted, onBeforeUnmount, ref, computed, watch, nextTick } from 'vue'
import { gsap, MQ } from '@/lib/gsap'
import { ICONS } from './icons/definitions'
import { isReduced } from '@/lib/motion'

const props = defineProps({
  name: { type: String, required: true, validator: (v) => v in ICONS },
  trigger: { type: String, default: 'parent', validator: (v) => ['parent', 'self', 'none'].includes(v) },
  playOnMount: { type: Boolean, default: false },
})

const svg = ref(null)
const icon = computed(() => ICONS[props.name])
const groupEl = ref(null)
let current = null
let triggerEl = null
let reduceMotion = false

// refs nomeadas (line, head, front…) + g, para as animações
function refs() {
  const out = { g: groupEl.value, svg: svg.value }
  // lê do DOM atual: o array de refs do v-for pode guardar elementos do ícone anterior
  const root = icon.value.group ? groupEl.value : svg.value
  const els = root ? [...root.children] : []
  icon.value.nodes.forEach((n, i) => { if (n.ref) out[n.ref] = els[i] })
  return out
}

function play() {
  if (reduceMotion) return
  current?.kill()
  icon.value.reset?.({ gsap, refs: refs() })
  current = icon.value.enter?.({ gsap, refs: refs() })
}
function stop() {
  if (reduceMotion) return
  if (icon.value.leave) {
    current?.kill()
    current = icon.value.leave({ gsap, refs: refs() })
  }
}

function bind() {
  unbind()
  if (props.trigger === 'none') return
  triggerEl = props.trigger === 'self'
    ? svg.value
    : svg.value?.closest('a, button, [data-icon-trigger]') || svg.value
  triggerEl.addEventListener('pointerenter', play)
  triggerEl.addEventListener('pointerleave', stop)
  triggerEl.addEventListener('focusin', play)
  triggerEl.addEventListener('focusout', stop)
}
function unbind() {
  if (!triggerEl) return
  triggerEl.removeEventListener('pointerenter', play)
  triggerEl.removeEventListener('pointerleave', stop)
  triggerEl.removeEventListener('focusin', play)
  triggerEl.removeEventListener('focusout', stop)
  triggerEl = null
}

onMounted(() => {
  reduceMotion = isReduced
  bind()
  if (props.playOnMount) play()
})
// Trocou de ícone (ex.: copy → check): limpa a animação anterior
watch(() => props.name, async () => {
  current?.kill()
  await nextTick() // espera os elementos do ícone novo existirem
  icon.value.reset?.({ gsap, refs: refs() })
  if (props.playOnMount) play()
})
onBeforeUnmount(() => {
  unbind()
  current?.kill()
})

defineExpose({ play, stop })
</script>

<template>
  <svg
    ref="svg"
    class="icon block shrink-0"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="2"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
    focusable="false"
  >
    <g v-if="icon.group" ref="groupEl">
      <component :is="n.tag" v-for="(n, i) in icon.nodes" :key="`${name}-${i}`" v-bind="n.attrs" />
    </g>
    <template v-else>
      <component :is="n.tag" v-for="(n, i) in icon.nodes" :key="`${name}-${i}`" v-bind="n.attrs" />
    </template>
  </svg>
</template>

<style scoped>
.icon { overflow: visible; } /* deslocamentos de 3–4px não são cortados pelo viewBox */
</style>
