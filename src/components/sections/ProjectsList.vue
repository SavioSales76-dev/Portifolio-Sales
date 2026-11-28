<script setup>
// Projetos — lista vertical com imagens em WebGL (branch feat/projetos-lista-webgl).
// Layout: coluna esquerda fixa (rótulo, contador, detalhes do projeto ativo), coluna central com
// as imagens empilhadas, índice fixo à direita. As imagens são desenhadas em WebGL (projectsGL.js)
// sobre a posição dos <figure> do DOM e deformam com a velocidade do scroll.
// Sem WebGL ou com movimento reduzido: as próprias imagens do DOM aparecem, sem deformação.
import { onMounted, onBeforeUnmount, ref, computed } from 'vue'
import { gsap, ScrollTrigger, MQ } from '@/lib/gsap'
import { getLenis, scrollToTarget } from '@/lib/scroll'
import { ProjectsGL, supportsWebGL } from '@/lib/projectsGL'
import { PROJECTS } from '@/data/projects'
import SectionLabel from '@/components/ui/SectionLabel.vue'
import AppButton from '@/components/ui/AppButton.vue'
import Shape from '@/components/ui/Shape.vue'

const N = PROJECTS.length
const pad = (n) => String(n).padStart(2, '0')

const root = ref(null)
const canvas = ref(null)
const figures = ref([])
const items = ref([])
const titleInner = ref(null)
const toolsInner = ref(null)
const shapeEl = ref(null)
const counterStrip = ref(null)

const glActive = ref(false)
const active = ref(0)
const shown = ref(0)
const current = computed(() => PROJECTS[shown.value])
const toolsLabel = (p) => '{' + p.tools.join(', ') + '}'

let gl = null
let visible = false
let io
let lastY = window.scrollY
let reduceMotion = false
let detailsTl
let ctx
let entered = false

// ---------- Loop: sincroniza o WebGL com o DOM e acompanha o projeto ativo ----------
function tick() {
  if (!visible) return
  const lenis = getLenis()
  const velocity = lenis ? lenis.velocity : window.scrollY - lastY
  lastY = window.scrollY
  gl?.render(velocity)
  updateActive()
}

// Ativo = imagem cujo centro está mais perto do centro da tela.
function updateActive() {
  const mid = window.innerHeight / 2
  let best = 0
  let bestDist = Infinity
  figures.value.forEach((f, i) => {
    const r = f.getBoundingClientRect()
    const d = Math.abs(r.top + r.height / 2 - mid)
    if (d < bestDist) { bestDist = d; best = i }
  })
  if (best !== active.value) setActive(best)
}

function setActive(i) {
  active.value = i
  if (reduceMotion) {
    shown.value = i
    gsap.set(counterStrip.value, { yPercent: (-100 * i) / N })
    return
  }
  gsap.to(counterStrip.value, { yPercent: (-100 * i) / N, duration: 0.7, ease: 'power3.inOut', overwrite: true })
  gsap.to(shapeEl.value, { rotate: '+=90', duration: 0.8, ease: 'back.out(1.6)', overwrite: 'auto' })
  detailsTl?.kill()
  const lines = [titleInner.value, toolsInner.value]
  detailsTl = gsap.timeline()
    .to(lines, { yPercent: -110, duration: 0.3, ease: 'power3.in', stagger: 0.04 })
    .add(() => { shown.value = i })
    .fromTo(lines, { yPercent: 110 }, { yPercent: 0, duration: 0.6, ease: 'power3.out', stagger: 0.05 }, '+=0.1')
}

// ---------- Hover: zoom por dentro da imagem (WebGL) ----------
function hover(i, on) {
  if (!gl) return
  gsap.to(gl.items[i].uniforms.uHover, { value: on ? 1 : 0, duration: on ? 1.2 : 0.8, ease: on ? 'expo.out' : 'power3.out', overwrite: true })
}

function goTo(i) {
  scrollToTarget(items.value[i], { duration: 1.2 })
}
function onCase(e, p) {
  if (!p.caseUrl) e.preventDefault() // página do case ainda não existe
}

// ---------- Entrada: as imagens sobem e se revelam ----------
function enter() {
  if (entered) return
  entered = true
  if (gl) {
    gl.items.forEach((it, i) => {
      gsap.fromTo(it.uniforms.uProgress, { value: 0 }, { value: 1, duration: 1.6, ease: 'expo.out', delay: 0.12 * i })
    })
  }
}

async function initGL() {
  if (reduceMotion || !supportsWebGL()) return
  try {
    gl = new ProjectsGL(canvas.value, PROJECTS.map((p, i) => ({ el: figures.value[i], media: p.media })))
    await gl.ready
    glActive.value = true
    if (import.meta.env.DEV) window.__projectsGL = { gl, tick, setVisible: (v) => { visible = v } }
    gsap.ticker.add(tick)
  } catch (err) {
    if (import.meta.env.DEV) console.warn('[ProjectsList] WebGL indisponível, usando imagens do DOM.', err)
    gl?.destroy()
    gl = null
  }
}

function onResize() {
  gl?.resize()
}

onMounted(async () => {
  reduceMotion = window.matchMedia(MQ.reduceMotion).matches
  io = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting
    if (canvas.value) canvas.value.style.visibility = visible ? 'visible' : 'hidden'
    if (visible) { enter(); if (!gl) updateActive() }
  }, { rootMargin: '25% 0px' })
  io.observe(root.value)

  await initGL()
  if (!gl) {
    // Sem WebGL: as imagens do DOM entram com um fade simples e o ativo é acompanhado pelo scroll.
    ctx = gsap.context(() => {
      if (!reduceMotion) {
        gsap.utils.toArray('.pl-media', root.value).forEach((f) => {
          gsap.from(f, { y: 60, opacity: 0, duration: 1.2, ease: 'power4.out', scrollTrigger: { trigger: f, start: 'top 85%' } })
        })
      }
      ScrollTrigger.create({ trigger: root.value, start: 'top bottom', end: 'bottom top', onUpdate: updateActive })
    }, root.value)
  }
  window.addEventListener('resize', onResize)
  ScrollTrigger.refresh()
})

onBeforeUnmount(() => {
  gsap.ticker.remove(tick)
  window.removeEventListener('resize', onResize)
  io?.disconnect()
  detailsTl?.kill()
  ctx?.revert()
  gl?.destroy()
})
</script>

<template>
  <section id="projetos" ref="root" class="pl" :class="{ 'pl--gl': glActive }" aria-labelledby="pl-title">
    <!-- WebGL: fixo na tela, abaixo do conteúdo (z-10) e acima do fundo das seções -->
    <canvas ref="canvas" class="pl__canvas" aria-hidden="true" />

    <div class="pl__inner relative z-10">
      <!-- Coluna esquerda (fixa enquanto a lista rola) -->
      <aside class="pl__aside">
        <h2 id="pl-title"><SectionLabel label="Projetos" /></h2>

        <div class="pl__details" aria-live="polite">
          <p class="pl__counter" aria-hidden="true">
            <span class="pl__counter-mask">
              <span ref="counterStrip" class="pl__counter-strip">
                <span v-for="(p, i) in PROJECTS" :key="p.id">{{ pad(i + 1) }}</span>
              </span>
            </span>
            <span> / {{ pad(N) }}</span>
          </p>
          <div class="pl__title-row">
            <span ref="shapeEl" class="pl__shape" aria-hidden="true">
              <Shape :name="current.shape" :gradient="current.gradient" />
            </span>
            <span class="pl__mask"><span ref="titleInner" class="pl__title">{{ current.title }}</span></span>
          </div>
          <span class="pl__mask"><span ref="toolsInner" class="pl__tools">{{ toolsLabel(current) }}</span></span>
          <AppButton
            class="pl__cta"
            tone="dark"
            label="Ver case"
            icon="arrow-right"
            :href="current.caseUrl || '#projetos'"
            @click="(e) => onCase(e, current)"
          />
        </div>
      </aside>

      <!-- Lista vertical de imagens -->
      <ol class="pl__list">
        <li v-for="(p, i) in PROJECTS" :key="p.id" ref="items" class="pl__item">
          <a
            class="pl-link"
            :href="p.caseUrl || '#projetos'"
            :aria-label="p.title"
            @click="(e) => onCase(e, p)"
            @mouseenter="hover(i, true)"
            @mouseleave="hover(i, false)"
            @focus="hover(i, true)"
            @blur="hover(i, false)"
          >
            <figure ref="figures" class="pl-media">
              <div v-if="p.media.type === 'logo'" class="pl-media__logo-bg" :style="{ background: p.media.background }">
                <img class="pl-media__logo" :src="p.media.logo" :alt="p.media.alt" />
              </div>
              <img
                v-else
                class="pl-media__img"
                :src="p.media.src"
                :srcset="p.media.srcset"
                sizes="(min-width: 1024px) 44vw, 100vw"
                :alt="p.media.alt"
                loading="lazy"
              />
            </figure>
            <!-- Mobile: título e ferramentas embaixo de cada imagem -->
            <span class="pl-meta">
              <span class="pl-meta__title">{{ p.title }}</span>
              <span class="pl-meta__tools">{{ toolsLabel(p) }}</span>
            </span>
          </a>
        </li>
      </ol>

      <!-- Índice fixo à direita -->
      <nav class="pl__index" aria-label="Índice de projetos">
        <span class="pl__index-caption">Índice</span>
        <ol>
          <li v-for="(p, i) in PROJECTS" :key="p.id">
            <button type="button" class="pl__index-btn" :class="{ 'is-active': active === i }" @click="goTo(i)">
              <span class="pl__index-num">{{ pad(i + 1) }}</span>
              {{ p.name }}
            </button>
          </li>
        </ol>
      </nav>
    </div>
  </section>
</template>

<style scoped>
/* Fundo creme na <section> (não posicionada → abaixo do rastro e do canvas). */
.pl {
  background: var(--color-cream);
  color: var(--color-on-accent);
}

.pl__canvas {
  position: fixed;
  inset: 0;
  z-index: 5; /* acima dos fundos e do rastro (1), abaixo do conteúdo (10) */
  width: 100%;
  height: 100%;
  pointer-events: none;
  visibility: hidden;
}

.pl__inner {
  display: grid;
  grid-template-columns: 1fr;
  gap: 40px;
  padding: clamp(64px, 8vw, 120px) var(--gutter) clamp(80px, 10vw, 160px);
}

/* ---------- Coluna esquerda ---------- */
.pl__details { display: none; }
.pl__counter {
  display: inline-flex;
  margin-bottom: 20px;
  font-family: var(--font-mono);
  font-weight: 500;
  font-size: 12px;
  line-height: 1.2;
  letter-spacing: .04em;
  color: var(--color-on-light-secondary);
  white-space: pre;
}
.pl__counter-mask { display: inline-block; height: 1.2em; overflow: hidden; }
.pl__counter-strip { display: flex; flex-direction: column; }
.pl__title-row { display: flex; align-items: center; gap: 12px; }
.pl__shape { flex: none; width: 28px; height: 28px; }
.pl__shape :deep(svg) { width: 100%; height: 100%; }
.pl__mask { display: block; overflow: hidden; padding-bottom: .08em; margin-bottom: -.08em; }
.pl__title, .pl__tools { display: block; will-change: transform; }
.pl__title { font-size: clamp(20px, 1.8vw, 26px); line-height: 1.3; }
.pl__tools { margin-top: 8px; font-size: 16px; line-height: 1.4; color: var(--color-on-light-secondary); }
.pl__cta { margin-top: 32px; }

/* ---------- Lista ---------- */
.pl__list {
  display: flex;
  flex-direction: column;
  gap: clamp(40px, 4vw, 56px);
}
.pl-link { display: block; }
.pl-link:focus-visible { outline: 2px solid var(--color-coral); outline-offset: 6px; border-radius: 20px; }
.pl-media {
  position: relative;
  aspect-ratio: 1.54 / 1;
  border-radius: 20px;
  overflow: hidden;
}
.pl-media__logo-bg { display: grid; place-items: center; width: 100%; height: 100%; }
.pl-media__logo { width: 61.5%; }
.pl-media__img { width: 100%; height: 100%; object-fit: cover; }
/* Com WebGL, o canvas desenha a imagem: o DOM fica invisível (mas continua no layout e no leitor de tela) */
.pl--gl .pl-media > * { opacity: 0; }

.pl-meta { display: flex; flex-direction: column; gap: 4px; margin-top: 16px; }
.pl-meta__title { font-size: 20px; line-height: 1.3; }
.pl-meta__tools { font-size: 15px; color: var(--color-on-light-secondary); }

/* ---------- Índice ---------- */
.pl__index { display: none; }
.pl__index-caption {
  display: block;
  margin-bottom: 12px;
  font-family: var(--font-mono);
  font-weight: 500;
  font-size: 12px;
  letter-spacing: .04em;
  color: var(--color-on-light-secondary);
}
.pl__index ol { display: flex; flex-direction: column; align-items: flex-end; gap: 6px; }
.pl__index-btn {
  display: inline-flex;
  align-items: baseline;
  gap: 10px;
  font-size: 18px;
  line-height: 1.3;
  color: var(--color-on-light-secondary);
  opacity: .55;
  cursor: pointer;
  transition: opacity .4s var(--ease-out), color .4s var(--ease-out);
}
.pl__index-num { font-family: var(--font-mono); font-size: 11px; letter-spacing: .04em; }
.pl__index-btn:hover,
.pl__index-btn.is-active { opacity: 1; color: var(--color-on-accent); }
.pl__index-btn.is-active .pl__index-num { color: var(--color-coral); }
.pl__index-btn:focus-visible { outline: 2px solid var(--color-coral); outline-offset: 4px; border-radius: 4px; }

/* ---------- Desktop: 3 colunas, laterais fixas enquanto a lista rola ---------- */
@media (min-width: 1024px) {
  .pl__inner {
    grid-template-columns: minmax(260px, 1fr) clamp(380px, 40vw, 620px) minmax(140px, 0.55fr);
    column-gap: var(--gutter);
    align-items: start;
  }
  .pl__aside {
    position: sticky;
    top: clamp(96px, 16vh, 160px);
    display: flex;
    flex-direction: column;
    gap: clamp(32px, 22vh, 220px);
  }
  .pl__details { display: block; }
  .pl__index {
    display: block;
    position: sticky;
    top: 38vh;
    text-align: right;
  }
  .pl-meta { display: none; }
}
</style>
