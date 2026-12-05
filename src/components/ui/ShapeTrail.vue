<script setup>
// Rastro de shapes no movimento do mouse: conforme o cursor anda pela tela, vai deixando
// shapes do shapes.gallery pelo caminho. Cada um brota (scale + giro), escorrega um pouco na
// direção do movimento e some. Em tablets grandes, o arrasto do dedo faz o mesmo; em telas
// pequenas (< 1024px) e com movimento reduzido não há rastro.
// Pool fixo de elementos reaproveitados: nada é criado/removido do DOM durante o movimento.
import { onMounted, onBeforeUnmount, ref } from 'vue'
import { gsap, MQ } from '@/lib/gsap'
import { allowHeavy } from '@/lib/motion'
import Shape from './Shape.vue'

const NAMES = ['flower', 'arcsS', 'target', 'halfmoons', 'quadrants', 'csquare']
const POOL_SIZE = 28
// Cada item do pool tem shape e gradiente fixos; a ordem embaralhada dá variedade.
const pool = Array.from({ length: POOL_SIZE }, (_, i) => ({
  name: NAMES[(i * 5) % NAMES.length],
  gradient: Math.floor(i / NAMES.length) % 3 === 1 ? 'lilac' : 'main',
}))

const items = ref([])
let next = 0
let enabled = true

// A cada ~90px percorridos pelo cursor sai um shape, no máximo um a cada 45ms.
const STEP = 90
const MIN_INTERVAL = 45
let last = null // última posição do cursor
let travelled = 0
let lastSpawn = 0

function spawn(x, y, vx, vy) {
  const now = performance.now()
  if (now - lastSpawn < MIN_INTERVAL) return
  lastSpawn = now

  const el = items.value[next]
  next = (next + 1) % POOL_SIZE
  if (!el) return

  const size = gsap.utils.random(36, 80)
  const rot = gsap.utils.random(-180, 180)
  // Direção do movimento (normalizada): o shape escorrega um pouco para onde o mouse ia.
  const len = Math.hypot(vx, vy) || 1
  const push = gsap.utils.random(30, 70)

  gsap.killTweensOf(el)
  gsap.set(el, {
    x: x - size / 2,
    y: y - size / 2,
    width: size,
    height: size,
    rotate: rot - 90,
    scale: 0,
    autoAlpha: 1,
  })
  gsap.timeline()
    .to(el, { scale: 1, rotate: rot, duration: .45, ease: 'back.out(2)' })
    .to(el, {
      x: `+=${(vx / len) * push}`,
      y: `+=${(vy / len) * push + 24}`, // + leve "queda"
      rotate: rot + gsap.utils.random(-90, 90),
      duration: 1.2,
      ease: 'power2.out',
    }, 0)
    .to(el, { scale: .3, autoAlpha: 0, duration: .6, ease: 'power2.in' }, .65)
}

// Menu aberto trava o scroll da página (overflow hidden): sem rastro nesse estado.
const pageLocked = () => document.documentElement.style.overflow === 'hidden'
// Áreas marcadas com data-no-trail (ex.: o footer, que tem a própria pilha de shapes): sem rastro.
const noTrailAt = (x, y) => !!document.elementFromPoint(x, y)?.closest('[data-no-trail]')

function move(x, y) {
  if (!last) {
    last = { x, y }
    return
  }
  const vx = x - last.x
  const vy = y - last.y
  last = { x, y }
  if (!enabled || pageLocked()) return
  travelled += Math.hypot(vx, vy)
  if (travelled >= STEP) {
    travelled = 0
    if (!noTrailAt(x, y)) spawn(x, y, vx, vy)
  }
}

// Mouse e caneta. O toque é tratado no touchmove (pointermove é cancelado quando o dedo rola a página).
function onPointerMove(e) {
  if (e.pointerType === 'touch') return
  move(e.clientX, e.clientY)
}
// Cursor saiu da janela: a próxima entrada não deve contar a "distância" do salto.
function onPointerOut(e) {
  if (!e.relatedTarget) last = null
}
function onTouchStart(e) {
  const t = e.touches[0]
  last = { x: t.clientX, y: t.clientY }
}
function onTouchMove(e) {
  const t = e.touches[0]
  move(t.clientX, t.clientY)
}

// Sem rastro com movimento reduzido e em telas pequenas (celular/tablet em pé)
let mq, mqSmall
function onMotionPref() {
  enabled = !mq.matches && !mqSmall.matches && allowHeavy
}

onMounted(() => {
  mq = window.matchMedia(MQ.reduceMotion)
  mqSmall = window.matchMedia(MQ.small)
  onMotionPref()
  mq.addEventListener('change', onMotionPref)
  mqSmall.addEventListener('change', onMotionPref)
  gsap.set(items.value, { autoAlpha: 0 })
  window.addEventListener('pointermove', onPointerMove, { passive: true })
  document.addEventListener('pointerout', onPointerOut)
  window.addEventListener('touchstart', onTouchStart, { passive: true })
  window.addEventListener('touchmove', onTouchMove, { passive: true })
})
onBeforeUnmount(() => {
  mq?.removeEventListener('change', onMotionPref)
  mqSmall?.removeEventListener('change', onMotionPref)
  window.removeEventListener('pointermove', onPointerMove)
  document.removeEventListener('pointerout', onPointerOut)
  window.removeEventListener('touchstart', onTouchStart)
  window.removeEventListener('touchmove', onTouchMove)
  gsap.killTweensOf(items.value)
})
</script>

<template>
  <div class="shape-trail" aria-hidden="true">
    <div v-for="(item, i) in pool" :key="i" ref="items" class="shape-trail__item">
      <Shape :name="item.name" :gradient="item.gradient" />
    </div>
  </div>
</template>

<style scoped>
.shape-trail {
  position: fixed;
  inset: 0;
  /* Logo acima do fundo da página e abaixo de tudo o mais: textos, botões e logo
     (main z-10, header z-40, menu z-50) passam por cima do rastro. */
  z-index: 1;
  overflow: hidden;
  pointer-events: none;
}
.shape-trail__item {
  position: absolute;
  top: 0;
  left: 0;
  visibility: hidden;
  will-change: transform, opacity;
}
/* Telas pequenas: sem rastro (MQ.small) — fora da página, para não manter as camadas do pool */
@media (max-width: 1023px) {
  .shape-trail { display: none; }
}
.shape-trail__item :deep(svg) {
  width: 100%;
  height: 100%;
}
</style>
