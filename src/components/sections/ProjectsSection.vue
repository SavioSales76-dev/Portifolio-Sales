<script setup>
// Projetos — showcase (Figma "Projetos — showcase (imagens estáticas)" 49:103 + nota ao lado).
// Carrossel arrastável em loop (Draggable + Inertia), setas e teclado. Cada card mostra uma
// imagem estática (logo na cor da marca ou capa), sem vídeo.
// - Ativo: scale .875, opacidade 100%; vizinhos: scale .975, 70% (origem no topo).
// - Troca: título e {ferramentas} saem para cima e entram de baixo, shape-tema gira 90°,
//   contador rola como odômetro.
// - Movimento nas imagens: zoom lento no ativo (1 → 1.04, 6s) e parallax leve no arrasto.
//
// Como funciona o loop: `state.pos` é um índice contínuo (0, 0.5, 1…). Cada card é posicionado
// pela distância até ele, com wrap em ±N/2 — com 3 projetos, o "pulo" de um lado para o outro
// acontece sempre fora da tela.
import { onMounted, onBeforeUnmount, ref, computed } from 'vue'
import { gsap, Draggable, ScrollTrigger, MQ } from '@/lib/gsap'
import { PROJECTS } from '@/data/projects'
import SectionLabel from '@/components/ui/SectionLabel.vue'
import AppButton from '@/components/ui/AppButton.vue'
import IconButton from '@/components/ui/IconButton.vue'
import Shape from '@/components/ui/Shape.vue'
import { isReduced } from '@/lib/motion'

const N = PROJECTS.length
const ACTIVE_SCALE = 0.875
const SIDE_SCALE = 0.975
const SIDE_OPACITY = 0.7
const PARALLAX = 24 // px de deslocamento da imagem por card de distância

const root = ref(null)
const track = ref(null)
const cards = ref([])
const medias = ref([])
const zooms = ref([])
const titleInner = ref(null)
const toolsInner = ref(null)
const shapeEl = ref(null)
const counterStrip = ref(null)

const active = ref(0) // índice ativo (controla aria e zoom)
const shown = ref(0) // índice exibido nos detalhes (troca no meio da animação)
const current = computed(() => PROJECTS[shown.value])
const toolsLabel = computed(() => '{' + current.value.tools.join(', ') + '}')
function onCase(e) {
  if (!current.value.caseUrl) e.preventDefault() // página do case ainda não existe
}
const pad = (n) => String(n).padStart(2, '0')

const state = { pos: 0 }
let pitch = 960
let reduceMotion = false
let ctx
let drag
let detailsTl
let zoomTween
const proxy = document.createElement('div')
const wrapDist = gsap.utils.wrap(-N / 2, N / 2)
const mod = (i) => ((i % N) + N) % N

// ---------- Posicionamento ----------
function measure() {
  const w = track.value.clientWidth
  // Card = 2/3 da largura (960px no 1440); no mobile, 84% para mostrar as bordas dos vizinhos.
  const cardW = Math.min(960, w < 768 ? w * 0.84 : w * (2 / 3))
  pitch = cardW
  root.value.style.setProperty('--card-w', `${cardW}px`)
}

function render() {
  cards.value.forEach((el, i) => {
    const d = wrapDist(i - state.pos)
    const a = Math.min(Math.abs(d), 1)
    gsap.set(el, {
      x: d * pitch,
      scale: ACTIVE_SCALE + (SIDE_SCALE - ACTIVE_SCALE) * a,
      opacity: 1 - (1 - SIDE_OPACITY) * a,
      zIndex: Math.round(10 - Math.abs(d) * 2),
    })
    if (!reduceMotion) gsap.set(medias.value[i], { x: -d * PARALLAX })
  })
  const idx = mod(Math.round(state.pos))
  if (idx !== active.value) setActive(idx)
}

// ---------- Navegação ----------
function goTo(step) {
  gsap.killTweensOf(state)
  const target = Math.round(state.pos) + step
  gsap.to(state, {
    pos: target,
    duration: reduceMotion ? 0 : 0.8,
    ease: 'power3.out',
    onUpdate: render,
    onComplete: render,
  })
}
const prev = () => goTo(-1)
const next = () => goTo(1)

function onKeydown(e) {
  if (e.key === 'ArrowLeft') { e.preventDefault(); prev() }
  if (e.key === 'ArrowRight') { e.preventDefault(); next() }
}

// ---------- Troca do projeto ativo ----------
function setActive(i) {
  active.value = i
  zoom(i)
  if (reduceMotion) {
    shown.value = i
    gsap.set(counterStrip.value, { yPercent: (-100 * i) / N })
    return
  }
  // Contador: odômetro
  gsap.to(counterStrip.value, { yPercent: (-100 * i) / N, duration: 0.7, ease: 'power3.inOut', overwrite: true })
  // Shape-tema gira 90° (troca no meio do giro)
  gsap.to(shapeEl.value, { rotate: '+=90', duration: 0.8, ease: 'back.out(1.6)', overwrite: 'auto' })
  // Título e ferramentas: o antigo sai para cima, o novo entra de baixo (0.2s depois)
  detailsTl?.kill()
  const lines = [titleInner.value, toolsInner.value]
  detailsTl = gsap.timeline()
    .to(lines, { yPercent: -110, duration: 0.3, ease: 'power3.in', stagger: 0.04 })
    .add(() => { shown.value = i })
    .fromTo(lines, { yPercent: 110 }, { yPercent: 0, duration: 0.6, ease: 'power3.out', stagger: 0.05 }, '+=0.2')
}

// Zoom lento na imagem do ativo; os outros voltam ao normal.
function zoom(i) {
  if (reduceMotion) return
  zoomTween?.kill()
  zooms.value.forEach((el, k) => { if (k !== i) gsap.to(el, { scale: 1, duration: 0.8, ease: 'power3.out', overwrite: true }) })
  zoomTween = gsap.to(zooms.value[i], { scale: 1.04, duration: 6, ease: 'sine.out', overwrite: true })
}

// ---------- Arrasto (Draggable + Inertia) ----------
function createDrag() {
  drag = Draggable.create(proxy, {
    type: 'x',
    trigger: track.value,
    inertia: true,
    allowNativeTouchScrolling: true,
    dragClickables: true,
    cursor: 'grab',
    activeCursor: 'grabbing',
    snap: { x: (v) => Math.round(v / pitch) * pitch },
    maxDuration: 0.9,
    minDuration: 0.3,
    onPress() {
      gsap.killTweensOf(state)
      gsap.set(proxy, { x: -state.pos * pitch })
      this.update()
    },
    onDrag() { state.pos = -this.x / pitch; render() },
    onThrowUpdate() { state.pos = -this.x / pitch; render() },
    // Clique (sem arrasto) num vizinho: vai até ele.
    onClick(e) {
      const card = e.target.closest?.('[data-card]')
      if (!card) return
      const d = wrapDist(Number(card.dataset.card) - state.pos)
      if (Math.abs(d) > 0.5) goTo(Math.sign(d))
    },
  })[0]
}

// ---------- Entrada da seção ----------
function intro() {
  gsap.timeline({
    defaults: { ease: 'power4.out' },
    scrollTrigger: { trigger: root.value, start: 'top 70%', toggleActions: 'play none none reverse' },
  })
    .from('[data-anim="pj-track"]', { y: 80, opacity: 0, duration: 1.2 })
    .from('[data-anim="pj-details"] > *', { y: 30, opacity: 0, duration: 0.9, stagger: 0.08 }, 0.3)
}

function onResize() {
  measure()
  render()
}

onMounted(() => {
  reduceMotion = isReduced
  measure()
  render()
  zoom(0)
  ctx = gsap.context(() => {
    createDrag()
    if (!reduceMotion) intro()
  }, root.value)
  window.addEventListener('resize', onResize)
  ScrollTrigger.refresh()
})
onBeforeUnmount(() => {
  window.removeEventListener('resize', onResize)
  drag?.kill()
  detailsTl?.kill()
  zoomTween?.kill()
  gsap.killTweensOf(state)
  ctx?.revert()
})
</script>

<template>
  <section id="projetos" ref="root" data-header-tone="light" class="pj" aria-labelledby="pj-title">
    <div class="pj__inner relative z-10">
      <!-- Topo: { Projetos } + contador -->
      <div class="pj__head">
        <h2 id="pj-title"><SectionLabel label="Projetos" /></h2>
        <p class="pj__counter" aria-hidden="true">
          <span class="pj__counter-mask">
            <span ref="counterStrip" class="pj__counter-strip">
              <span v-for="(p, i) in PROJECTS" :key="p.id">{{ pad(i + 1) }}</span>
            </span>
          </span>
          <span> / {{ pad(N) }}</span>
        </p>
      </div>

      <!-- Carrossel -->
      <div
        ref="track"
        data-anim="pj-track"
        class="pj__track"
        role="region"
        aria-roledescription="carrossel"
        aria-label="Projetos — use as setas do teclado para navegar"
        tabindex="0"
        @keydown="onKeydown"
      >
        <article
          v-for="(p, i) in PROJECTS"
          :key="p.id"
          ref="cards"
          :data-card="i"
          class="pj-card"
          role="group"
          aria-roledescription="slide"
          :aria-label="`${i + 1} de ${N}: ${p.name}`"
          :aria-hidden="active !== i"
        >
          <div ref="medias" class="pj-card__media">
            <div ref="zooms" class="pj-card__zoom">
              <div v-if="p.media.type === 'logo'" class="pj-card__logo-bg" :style="{ background: p.media.background }">
                <img class="pj-card__logo" :src="p.media.logo" :alt="p.media.alt" draggable="false" />
              </div>
              <img
                v-else
                class="pj-card__img"
                :src="p.media.src"
                :srcset="p.media.srcset"
                sizes="(min-width: 768px) 66vw, 84vw"
                :alt="p.media.alt"
                :loading="i === 0 ? 'eager' : 'lazy'"
                draggable="false"
              />
            </div>
          </div>
        </article>
      </div>

      <!-- Detalhes do ativo -->
      <div data-anim="pj-details" class="pj__details">
        <div class="pj__info" aria-live="polite">
          <div class="pj__title-row">
            <span ref="shapeEl" class="pj__shape" aria-hidden="true">
              <Shape :name="current.shape" :gradient="current.gradient" />
            </span>
            <span class="pj__mask">
              <span ref="titleInner" class="pj__title">{{ current.title }}</span>
            </span>
          </div>
          <span class="pj__mask">
            <span ref="toolsInner" class="pj__tools">{{ toolsLabel }}</span>
          </span>
        </div>

        <div class="pj__actions">
          <AppButton
            tone="dark"
            label="Ver case"
            icon="arrow-right"
            :href="current.caseUrl || '#projetos'"
            @click="onCase"
          />
          <div class="pj__arrows">
            <IconButton tone="dark" icon="arrow-left" label="Projeto anterior" style="--btn-size: 52px" @click="prev" />
            <IconButton tone="dark" icon="arrow-right" label="Próximo projeto" style="--btn-size: 52px" @click="next" />
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
/* Fundo creme na <section> (não posicionada → abaixo do rastro de shapes). */
.pj {
  --card-w: 960px;
  --card-h: calc(var(--card-w) * 9 / 16);
  background: var(--color-cream);
  color: var(--color-on-accent);
  overflow: hidden; /* vizinhos cortados nas bordas */
}
.pj__inner {
  padding: clamp(64px, 7.8vw, 112px) 0 clamp(80px, 9.7vw, 140px);
}

/* Topo */
.pj__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 var(--gutter);
  margin-bottom: clamp(24px, 3vw, 44px);
}
.pj__counter {
  display: inline-flex;
  font-family: var(--font-mono);
  font-weight: 500;
  font-size: 12px;
  line-height: 1.2;
  letter-spacing: .04em;
  color: var(--color-on-light-secondary);
  white-space: pre;
}
.pj__counter-mask {
  display: inline-block;
  height: 1.2em;
  overflow: hidden;
}
.pj__counter-strip { display: flex; flex-direction: column; }

/* Trilho: altura do vizinho (o maior); cards absolutos, centralizados, escala a partir do topo */
.pj__track {
  position: relative;
  height: calc(var(--card-h) * 0.975);
  touch-action: pan-y;
  user-select: none;
  outline: none;
}
.pj__track:focus-visible { outline: 2px solid var(--color-coral); outline-offset: 8px; }

.pj-card {
  position: absolute;
  top: 0;
  left: 50%;
  width: var(--card-w);
  height: var(--card-h);
  margin-left: calc(var(--card-w) / -2);
  border-radius: 20px;
  overflow: hidden;
  /* clip-path garante o recorte arredondado mesmo com filhos transformados (parallax/zoom) */
  clip-path: inset(0 round 20px);
  transform-origin: 50% 0;
  will-change: transform, opacity;
}
/* A mídia sangra um pouco para o parallax não mostrar as bordas */
.pj-card__media {
  position: absolute;
  inset: 0 -4%;
  will-change: transform;
}
.pj-card__zoom { width: 100%; height: 100%; will-change: transform; }
.pj-card__logo-bg {
  display: grid;
  place-items: center;
  width: 100%;
  height: 100%;
}
.pj-card__logo { width: 61.5%; max-width: none; pointer-events: none; } /* 590/960 do Figma */
.pj-card__img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  pointer-events: none;
}

/* Detalhes: alinhados ao card ativo (largura = card × .875); começam 28px abaixo dele */
.pj__details {
  width: min(calc(var(--card-w) * 0.875), calc(100% - 2 * var(--gutter)));
  margin: calc(28px - var(--card-h) * 0.1) auto 0;
}
.pj__info { display: flex; flex-direction: column; gap: 8px; }
.pj__title-row { display: flex; align-items: center; gap: 12px; }
.pj__shape { flex: none; width: 32px; height: 32px; }
.pj__shape :deep(svg) { width: 100%; height: 100%; }
.pj__mask {
  display: block;
  overflow: hidden;
  padding-bottom: .08em;
  margin-bottom: -.08em;
}
.pj__title,
.pj__tools { display: block; will-change: transform; }
.pj__title {
  font-size: clamp(20px, 1.8vw, 26px);
  line-height: 1.4;
}
.pj__tools {
  font-size: 16px;
  line-height: 1.4;
  color: var(--color-on-light-secondary);
}

.pj__actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin-top: 32px;
}
.pj__arrows { display: flex; gap: 12px; }
</style>
