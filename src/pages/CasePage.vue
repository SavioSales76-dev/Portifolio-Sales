<script setup>
/**
 * Página de case (/projetos/:slug) — inspirada em segerman.dev/work.
 *
 * Desktop (≥1240px, com WebGL e sem reduced motion): tudo numa tela. Título grande no topo, faixa
 * horizontal de imagens no meio (roda do mouse, arrasto ou setas do teclado) desenhada em WebGL com
 * a mesma curva/esticada da lista da home (ProjectsGL no modo horizontal), e no rodapé descrição,
 * ficha (ano, função, entregáveis) e o próximo projeto.
 * Demais casos: página normal que rola, com as imagens em grade (o conteúdo nunca depende da
 * animação para aparecer).
 */
import { useAlive } from '@/lib/alive'
import { computed, onMounted, onBeforeUnmount, ref, nextTick } from 'vue'
import { gsap, SplitText } from '@/lib/gsap'
import { isReduced } from '@/lib/motion'
import { ProjectsGL, supportsWebGL } from '@/lib/projectsGL'
import { PROJECTS } from '@/data/projects'
import SiteHeader from '@/components/layout/SiteHeader.vue'
import SectionLabel from '@/components/ui/SectionLabel.vue'
import ProjectMark from '@/components/ui/ProjectMark.vue'
import Icon from '@/components/ui/Icon.vue'
import AppButton from '@/components/ui/AppButton.vue'
import { useRouter } from 'vue-router'

const props = defineProps({ slug: { type: String, required: true } })

const index = computed(() => PROJECTS.findIndex((p) => p.id === props.slug))
const project = computed(() => PROJECTS[index.value])
const data = computed(() => project.value.case)
// Próximo projeto COM case publicado (em ciclo); se não houver outro, volta para a lista
const next = computed(() => {
  for (let k = 1; k < PROJECTS.length; k++) {
    const p = PROJECTS[(index.value + k) % PROJECTS.length]
    if (p.case) return p
  }
  return null
})
const pad = (n) => String(n).padStart(2, '0')

// Voltar: se veio da home, volta no histórico (a home restaura a posição onde estava);
// se abriu o case direto por um link, vai para a seção Projetos da home.
const router = useRouter()
function goBack(e) {
  e.preventDefault()
  const back = window.history.state?.back
  if (typeof back === 'string' && (back === '/' || back.startsWith('/#'))) router.back()
  else router.push({ path: '/', hash: '#projetos' })
}

const root = ref(null)
const titleEl = ref(null)
const track = ref(null)
const canvas = ref(null)
const figures = ref([])
const glMode = ref(false)
// Cada (re)início do WebGL ganha um canvas novo (glKey) e um número de sessão: um contexto
// descartado não pode ser reaproveitado, e um carregamento antigo que termine atrasado é jogado fora.
const glKey = ref(0)
let session = 0
const active = ref(0)

let gl = null
let split = null
let ctx = null
let mqDesktop = null
// Faixa infinita: cada imagem anda sozinha (transform próprio) e, ao sair pela esquerda,
// reaparece depois da última, fora da tela (e vice-versa). Sem limite de rolagem.
// Com poucas imagens a sequência se repete (cópias escondidas de leitores de tela), para sempre
// haver imagem sobrando dos dois lados da tela durante a volta.
const loopImages = computed(() => {
  const imgs = data.value.images
  const n = imgs.length
  const copies = glMode.value ? Math.max(1, Math.ceil(6 / n)) : 1
  return Array.from({ length: n * copies }, (_, j) => ({ ...imgs[j % n], key: j, idx: j % n, copy: j >= n }))
})

let target = 0
let current = 0
let drag = null
let bases = [] // posição de cada imagem no layout (px, sem transform)
let widths = []
let period = 1 // largura de uma volta completa (todas as imagens + espaços)
let step = 400 // uma imagem + espaço (setas do teclado)

function measure() {
  const figs = figures.value
  if (!figs.length) return
  bases = figs.map((f) => f.offsetLeft)
  widths = figs.map((f) => f.offsetWidth)
  const gap = parseFloat(getComputedStyle(track.value).columnGap) || 0
  const last = figs.length - 1
  period = bases[last] + widths[last] + gap - bases[0]
  step = widths[0] + gap
  if (import.meta.env.DEV) window.__caseStrip = { bases, widths, period, step }
}

function tick() {
  const prev = current
  current += (target - current) * 0.085
  if (Math.abs(target - current) < 0.05) current = target
  // posiciona cada imagem na volta; a troca de lado acontece fora da tela
  let best = 0
  let bestD = Infinity
  figures.value.forEach((f, i) => {
    const lo = -(widths[i] + 24) // passou inteira pela borda esquerda
    const x = ((((bases[i] - current) - lo) % period) + period) % period + lo
    f.style.transform = `translate3d(${x - bases[i]}px, 0, 0)`
    const d = Math.abs(x - bases[0]) // a que ocupa o lugar da 1ª (rente à margem)
    if (d < bestD) { bestD = d; best = i }
  })
  gl?.render(current - prev)
  active.value = loopImages.value[best]?.idx ?? 0 // contador: a imagem que está na frente
}

function onWheel(e) {
  target += (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) * 1.1
}
function onPointerDown(e) {
  if (e.button !== 0) return
  drag = { x: e.clientX, start: target }
  track.value.setPointerCapture?.(e.pointerId)
  root.value.classList.add('is-dragging')
}
function onPointerMove(e) {
  if (!drag) return
  target = drag.start - (e.clientX - drag.x) * 1.4
}
function onPointerUp() {
  drag = null
  root.value?.classList.remove('is-dragging')
}
function onKey(e) {
  if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return
  target += e.key === 'ArrowRight' ? step : -step
}
function onResize() {
  measure()
  gl?.resize()
}

async function startGL(token) {
  let mine = null
  try {
    mine = gl = new ProjectsGL(
      canvas.value,
      loopImages.value.map((img, i) => ({ el: figures.value[i], media: { type: 'image', src: img.src, img: figures.value[i].querySelector('img') } })),
      { horizontal: true, radius: 16, stretch: 0.22, drag: 36, curve: 90, crt: 8 },
    )
    await mine.ready
    // saiu da página, ou o modo foi refeito (ex.: janela redimensionada) enquanto carregava
    if (!alive() || token !== session) {
      if (gl === mine) gl = null
      mine.destroy()
      return
    }
  } catch (err) {
    if (token !== session) return
    if (import.meta.env.DEV) console.warn('[CasePage] WebGL indisponível, usando a grade de imagens.', err)
    gl?.destroy()
    gl = null
    glMode.value = false
    return
  }
  root.value.classList.add('case--gl-ready')
  canvas.value.addEventListener('webglcontextlost', onContextLost, { once: true })
  // entrada: as imagens sobem e se revelam uma a uma
  gl.items.forEach((it, i) => {
    gsap.fromTo(it.uniforms.uProgress, { value: 0 }, { value: 1, duration: 1.6, ease: 'expo.out', delay: 0.25 + 0.1 * i })
  })
}
// O navegador descartou o WebGL (falta de memória de vídeo): volta para a grade de imagens
function onContextLost(e) {
  e.preventDefault()
  stopGL()
  glMode.value = false
}
function stopGL() {
  session++
  gsap.ticker.remove(tick)
  window.removeEventListener('wheel', onWheel)
  window.removeEventListener('keydown', onKey)
  // descarte intencional: tira o aviso de "contexto perdido" antes
  canvas.value?.removeEventListener('webglcontextlost', onContextLost)
  if (gl) {
    gl.destroy()
    gl = null
    glKey.value++ // o canvas com o contexto descartado sai; o próximo início usa um novo
  }
  root.value?.classList.remove('case--gl-ready')
  figures.value.forEach((f) => { f.style.transform = '' })
}

async function setupMode() {
  stopGL()
  const token = session
  const wantGL = !isReduced && mqDesktop.matches && supportsWebGL()
  glMode.value = wantGL
  await nextTick()
  if (!wantGL || token !== session) return
  target = current = 0
  measure()
  window.addEventListener('wheel', onWheel, { passive: true })
  window.addEventListener('keydown', onKey)
  gsap.ticker.add(tick)
  await startGL(token)
}

function intro() {
  if (isReduced) return
  split = SplitText.create(titleEl.value, { type: 'chars', tag: 'span', charsClass: 'split-char', mask: 'chars' })
  ctx = gsap.context(() => {
    gsap.timeline({ defaults: { ease: 'power4.out' } })
      .from(split.chars, { yPercent: 110, duration: 1.1, stagger: 0.035 }, 0.1)
      .from('[data-anim="case-fade"]', { y: 24, opacity: 0, duration: 0.9, stagger: 0.08 }, 0.5)
  }, root.value)
}

let prevTitle = ''
const alive = useAlive()
onMounted(async () => {
  prevTitle = document.title
  document.title = `${project.value.name} — Sávio Sales`
  mqDesktop = window.matchMedia('(min-width: 1240px)')
  mqDesktop.addEventListener('change', setupMode)
  window.addEventListener('resize', onResize)
  await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1500))])
  if (!alive()) return
  // intro() só agenda a animação; a criação do WebGL (setupMode, ~40ms) roda antes do primeiro
  // quadro dela — atrasa o início em ~40ms em vez de engasgar no meio
  intro()
  await setupMode()
  if (!alive()) return
})
onBeforeUnmount(() => {
  document.title = prevTitle
  mqDesktop?.removeEventListener('change', setupMode)
  window.removeEventListener('resize', onResize)
  stopGL()
  ctx?.revert()
  split?.revert()
})
</script>

<template>
  <div ref="root" class="case" :class="{ 'case--gl': glMode }" data-header-tone="light">
    <SiteHeader />
    <canvas v-if="glMode" :key="glKey" ref="canvas" class="case__canvas" aria-hidden="true" />

    <article class="case__inner" :aria-labelledby="`case-title-${project.id}`">
      <div data-anim="case-fade" class="case__back">
        <AppButton tone="dark" size="sm" label="Voltar aos projetos" icon="arrow-left" icon-position="start" href="/#projetos" @click="goBack" />
      </div>

      <header class="case__head">
        <div data-anim="case-fade" class="case__label"><SectionLabel label="Case" /></div>
        <h1 :id="`case-title-${project.id}`" ref="titleEl" class="case__title">{{ project.name }}</h1>
      </header>

      <!-- Faixa de imagens: no desktop o DOM só define posição/tamanho e o WebGL desenha -->
      <div
        class="case__gallery"
        :aria-label="`Imagens do projeto ${project.name}`"
        role="region"
        tabindex="-1"
        @pointerdown="glMode && onPointerDown($event)"
        @pointermove="glMode && onPointerMove($event)"
        @pointerup="onPointerUp"
        @pointercancel="onPointerUp"
      >
        <div ref="track" class="case__track">
          <figure
            v-for="img in loopImages"
            :key="img.key"
            ref="figures"
            class="case__media"
            :style="{ '--ar': img.ratio }"
            :aria-hidden="img.copy ? 'true' : undefined"
          >
            <img :src="img.src" :srcset="img.srcset" sizes="(min-width: 1240px) 60vw, (min-width: 768px) 50vw, 100vw" :alt="img.copy ? '' : img.alt" :loading="glMode || img.key < 2 ? 'eager' : 'lazy'" decoding="async" draggable="false" />
          </figure>
        </div>
        <div v-if="glMode" data-anim="case-fade" class="case__progress" aria-hidden="true">
          <span class="case__count">{{ pad(active + 1) }} / {{ pad(data.images.length) }}</span>
          <span class="case__hint">Role ou arraste</span>
        </div>
      </div>

      <footer class="case__bottom">
        <p data-anim="case-fade" class="case__desc">{{ data.description }}</p>

        <dl data-anim="case-fade" class="case__metas">
          <div class="case__meta"><dt>Ano</dt><dd>{{ data.year }}</dd></div>
          <div class="case__meta"><dt>Função</dt><dd>{{ data.role }}</dd></div>
          <div class="case__meta"><dt>Entregáveis</dt><dd>{{ data.deliverables }}</dd></div>
          <!-- Link do site: na coluna da Função, logo abaixo dela; mesmo formato dos links E-mail/Instagram
               do menu (texto + seta, coral no hover). Sem `url` no projeto fica apagado ("Em breve"). -->
          <div class="case__meta case__meta--site">
            <dt>Site</dt>
            <dd>
              <a v-if="data.url" :href="data.url" target="_blank" rel="noopener" class="case__site">
                Visitar site<Icon name="arrow-up-right" class="case__site-icon" />
              </a>
              <span v-else class="case__site is-disabled">Em breve</span>
            </dd>
          </div>
        </dl>

        <RouterLink
          v-if="next && next.id !== project.id"
          data-anim="case-fade"
          class="case__next"
          :to="next.caseUrl"
        >
          <span class="case__next-text">
            <span class="case__next-label">Próximo projeto</span>
            <span class="case__next-name">{{ next.name }}<Icon name="arrow-right" class="case__link-icon" /></span>
          </span>
          <span class="case__next-thumb"><ProjectMark :id="next.id" /></span>
        </RouterLink>
        <RouterLink v-else data-anim="case-fade" class="case__next" :to="{ path: '/', hash: '#projetos' }">
          <span class="case__next-text">
            <span class="case__next-label">Outros projetos</span>
            <span class="case__next-name">Ver a lista<Icon name="arrow-right" class="case__link-icon" /></span>
          </span>
        </RouterLink>
      </footer>
    </article>
  </div>
</template>

<style scoped>
.case {
  position: relative;
  min-height: 100svh;
  background: var(--color-cream);
  color: var(--color-on-accent);
}
.case__canvas {
  position: fixed;
  inset: 0;
  z-index: 5;
  width: 100%;
  height: 100%;
  pointer-events: none;
}
.case__inner {
  position: relative;
  z-index: 10;
  display: flex;
  flex-direction: column;
  gap: clamp(40px, 6vw, 72px);
  padding: clamp(112px, 16svh, 160px) var(--gutter) clamp(40px, 6vw, 64px);
}

/* ---------- Título ---------- */
.case__head { display: flex; flex-direction: column; gap: 16px; }
.case__title {
  font-weight: 600;
  font-size: clamp(56px, 11vw, 176px);
  line-height: .95;
  letter-spacing: -.05em;
}

/* ---------- Imagens (grade: mobile, tablet, reduced motion, sem WebGL) ---------- */
.case__track {
  display: grid;
  grid-template-columns: 1fr;
  gap: 16px;
}
@media (min-width: 768px) {
  .case__track { grid-template-columns: 1fr 1fr; gap: 24px; }
}
.case__media {
  position: relative;
  overflow: hidden;
  aspect-ratio: var(--ar);
  border-radius: 16px;
  background: rgb(14 16 15 / .06);
}
.case__media img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  user-select: none;
}

/* ---------- Rodapé: descrição, ficha, próximo ---------- */
.case__bottom {
  display: grid;
  grid-template-columns: 1fr;
  gap: 32px;
  align-items: end;
}
@media (min-width: 768px) {
  .case__bottom { grid-template-columns: 1.2fr 1fr; }
  .case__next { grid-column: 1 / -1; justify-self: end; }
}
@media (min-width: 1240px) {
  .case__bottom { grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr) auto; column-gap: var(--gutter); }
  .case__next { grid-column: auto; }
}
.case__desc { max-width: 34em; font-size: clamp(16px, 1.25vw, 18px); line-height: 1.45; }
.case__metas { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 20px 24px; }
.case__meta dt {
  margin-bottom: 6px;
  font-family: var(--font-mono);
  font-weight: 500;
  font-size: 12px;
  letter-spacing: .04em;
  color: var(--color-on-light-secondary);
}
.case__meta dd { font-size: 16px; line-height: 1.35; }
.case__meta--site { grid-column: 2; }
/* igual aos links E-mail/Instagram do menu aberto (MenuPanel .info-link) */
.case__site {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  font-size: clamp(18px, min(1.67vw, 2.7svh), 24px);
  line-height: 1.2;
  letter-spacing: -0.01em;
  transition: color .3s var(--ease-out);
}
a.case__site:hover { color: var(--color-coral); }
a.case__site:focus-visible { outline: 2px solid var(--color-coral); outline-offset: 4px; border-radius: var(--radius-min); }
.case__site.is-disabled { color: var(--color-on-light-secondary); opacity: .6; }
.case__site-icon { width: 20px; height: 20px; }
.case__next-name { display: inline-flex; align-items: center; gap: 6px; }
.case__link-icon { width: 16px; height: 16px; }

.case__next {
  display: flex;
  align-items: flex-end;
  gap: 16px;
  border-radius: 12px;
}
.case__next:focus-visible { outline: 2px solid var(--color-coral); outline-offset: 6px; }
.case__next-text { display: flex; flex-direction: column; align-items: flex-end; gap: 6px; }
.case__next-label {
  font-family: var(--font-mono);
  font-weight: 500;
  font-size: 12px;
  letter-spacing: .04em;
  color: var(--color-on-light-secondary);
}
.case__next-name { font-size: clamp(20px, 1.8vw, 26px); line-height: 1.1; }
.case__next-thumb {
  width: clamp(88px, 8vw, 120px);
  aspect-ratio: 3 / 2;
  transition: transform .5s var(--ease-out);
}
.case__next:hover .case__next-thumb { transform: scale(1.06) rotate(-2deg); }

/* Página que rola (sem a faixa): descrição e ficha antes das imagens, próximo projeto no fim */
.case:not(.case--gl) .case__bottom { display: contents; }
.case:not(.case--gl) .case__desc { order: 1; }
.case:not(.case--gl) .case__metas { order: 2; }
.case:not(.case--gl) .case__gallery { order: 3; }
.case:not(.case--gl) .case__next { order: 4; align-self: flex-end; margin-top: 16px; }
@media (min-width: 768px) {
  .case:not(.case--gl) .case__metas { grid-template-columns: repeat(3, minmax(0, 1fr)); max-width: 880px; }
}

/* ---------- Desktop com WebGL: uma tela, faixa horizontal ---------- */
.case--gl { height: 100svh; overflow: hidden; }
.case--gl .case__inner {
  position: absolute; /* ocupa a tela toda, por baixo do header (que reserva espaço no fluxo) */
  inset: 0;
  height: 100svh;
  gap: 0;
  justify-content: space-between;
  padding-top: clamp(96px, 12svh, 128px);
  padding-bottom: clamp(24px, 4svh, 40px);
}
.case--gl .case__head { align-items: center; text-align: center; gap: 8px; }
/* uma tela: o voltar fica no canto, na altura do rótulo { Case } */
.case--gl .case__back { position: absolute; top: clamp(96px, 12svh, 128px); left: var(--gutter); z-index: 1; }
.case--gl .case__title { font-size: clamp(72px, min(9vw, 15svh), 168px); }
.case--gl .case__gallery {
  position: relative;
  margin-top: clamp(24px, 4svh, 48px); /* respiro entre o título e a faixa */
  margin-inline: calc(var(--gutter) * -1); /* faixa de borda a borda */
  cursor: grab;
  touch-action: pan-y;
}
.case--gl.is-dragging .case__gallery { cursor: grabbing; }
.case--gl .case__track {
  display: flex;
  gap: clamp(16px, 1.6vw, 28px);
  width: max-content;
  padding-inline: var(--gutter);
  will-change: transform;
}
.case--gl .case__media {
  height: clamp(200px, 34svh, 400px); /* menor para caber o respiro acima da faixa */
  width: auto;
  flex: none;
  border-radius: 0;
  background: none;
}
/* o WebGL desenha as imagens; as do DOM ficam invisíveis desde o início (sem "some e reaparece"
   quando o WebGL fica pronto). Continuam existindo para leitores de tela; sem WebGL, glMode cai e
   elas aparecem. */
.case--gl .case__media img { opacity: 0; }
.case__progress {
  display: flex;
  justify-content: space-between;
  margin: 16px var(--gutter) 0;
  font-family: var(--font-mono);
  font-weight: 500;
  font-size: 12px;
  letter-spacing: .04em;
  color: var(--color-on-light-secondary);
}
</style>
