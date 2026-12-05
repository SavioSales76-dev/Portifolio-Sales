<script setup>
// Projetos — lista vertical com imagens em WebGL (branch feat/projetos-lista-webgl).
// Layout: coluna esquerda fixa (rótulo, contador, detalhes do projeto ativo), coluna central com
// as imagens empilhadas, índice fixo à direita. As imagens são desenhadas em WebGL (projectsGL.js)
// sobre a posição dos <figure> do DOM e deformam com a velocidade do scroll.
// Sem WebGL, com movimento reduzido ou em tela pequena (< 1024px, pesado demais no celular):
// as próprias imagens do DOM aparecem, sem deformação.
import { useAlive } from '@/lib/alive'
import { onMounted, onBeforeUnmount, ref, computed, nextTick } from 'vue'
import { gsap, ScrollTrigger, SplitText, MQ } from '@/lib/gsap'
import { getLenis, scrollToTarget } from '@/lib/scroll'
import { ProjectsGL, supportsWebGL } from '@/lib/projectsGL'
import { PROJECTS } from '@/data/projects'
import SectionLabel from '@/components/ui/SectionLabel.vue'
import AppButton from '@/components/ui/AppButton.vue'
import ProjectMark from '@/components/ui/ProjectMark.vue'
import { isReduced } from '@/lib/motion'
import { afterIntro } from '@/lib/idle'
import { useRouter } from 'vue-router'

const N = PROJECTS.length
const pad = (n) => String(n).padStart(2, '0')

const root = ref(null)
const canvas = ref(null)
const figures = ref([])
const items = ref([])
const titleInner = ref(null)
const toolsInner = ref(null)
const markEls = ref([]) // selos empilhados (um por projeto) dentro da janela do ícone
const counterStrip = ref(null)
const indexList = ref(null)
const indexItems = ref([])
const marker = ref(null)

const router = useRouter()
const glActive = ref(false)
const canvasKey = ref(0)
const active = ref(0)
const shown = ref(0)
const current = computed(() => PROJECTS[shown.value])
const toolsLabel = (p) => '{' + p.tools.join(', ') + '}'

let gl = null
let visible = false
let io
let lastY = window.scrollY
let reduceMotion = false
let ctx
let entered = false
let titleSplit = null
let swapToken = 0
let swapTweens = []

// ---------- Loop: sincroniza o WebGL com o DOM e acompanha o projeto do meio ----------
function tick() {
  if (!visible) return
  const lenis = getLenis()
  const velocity = lenis ? lenis.velocity : window.scrollY - lastY
  lastY = window.scrollY
  gl?.render(velocity)
  updateProgress()
}

// Posição contínua na lista (0 … N−1): onde o meio da tela está entre os centros dos cards.
// Ex.: 0.5 = exatamente entre o 1º e o 2º card. Ela move o marcador do índice e define o ativo.
function listProgress() {
  const mid = window.innerHeight / 2
  const centers = figures.value.map((f) => {
    const r = f.getBoundingClientRect()
    return r.top + r.height / 2
  })
  if (mid <= centers[0]) return 0
  for (let i = 0; i < centers.length - 1; i++) {
    if (mid <= centers[i + 1]) return i + (mid - centers[i]) / (centers[i + 1] - centers[i])
  }
  return centers.length - 1
}

function updateProgress() {
  const p = listProgress()
  updateIndex(p)
  const i = Math.round(p)
  if (i !== active.value) setActive(i)
}

// Índice: o marcador desliza entre os nomes acompanhando o scroll; cada nome acende conforme
// a distância do card dele até o meio da tela.
function updateIndex(p) {
  const lis = indexItems.value
  if (!lis.length || !marker.value) return
  const lo = Math.floor(p)
  const hi = Math.min(lo + 1, lis.length - 1)
  const t = p - lo
  const centerOf = (li) => li.offsetTop + li.offsetHeight / 2
  const y = centerOf(lis[lo]) + (centerOf(lis[hi]) - centerOf(lis[lo])) * t
  gsap.set(marker.value, { y })
  lis.forEach((li, k) => {
    // só cresce na metade do caminho mais perto do card: entre dois projetos os dois ficam
    // no tamanho base, e nunca há mais de um nome maior que os outros
    const t = 1 - Math.min(Math.abs(p - k) * 2, 1)
    const near = t * t * (3 - 2 * t) // smoothstep: cresce suave e assenta no tamanho cheio
    li.style.setProperty('--near', near.toFixed(3))
  })
}

// ---------- Troca do projeto ativo (nome, ferramentas, contador, shape) ----------
// Segue a direção do scroll: descendo, o novo entra por baixo; subindo, por cima.
// Trocas rápidas não se atropelam: a mais recente cancela a anterior (token).
function setActive(i) {
  const prev = active.value
  const dir = i > prev ? 1 : -1
  active.value = i
  if (reduceMotion) {
    shown.value = i
    gsap.set(counterStrip.value, { yPercent: (-100 * i) / N })
    markState.pos = i
    renderMarks()
    return
  }
  gsap.to(counterStrip.value, { yPercent: (-100 * i) / N, duration: 0.9, ease: 'expo.out', overwrite: true })
  swapMark(i)
  swapDetails(i, dir)
}

// ---------- Ícone: roleta ----------
// Uma posição contínua (`markState.pos`, 0 … N−1) é animada até o projeto ativo; cada selo é
// desenhado pela distância até ela: sobe/desce na janela de 32px (overflow hidden), gira e
// encolhe ao sair. Como existe UMA animação só, uma troca no meio do caminho (ex.: pular do 1
// para o 3 passando pelo 2) apenas redireciona o movimento — não há fila, reinício nem espera,
// então o selo do meio passa direto em vez de travar.
const markState = { pos: 0 }

function renderMarks() {
  markEls.value.forEach((el, k) => {
    const d = k - markState.pos
    const a = Math.min(Math.abs(d), 1)
    gsap.set(el, { yPercent: d * 110, rotate: d * 28, scale: 1 - 0.4 * a })
  })
}

function swapMark(i) {
  gsap.to(markState, {
    pos: i,
    duration: 0.9,
    ease: 'expo.out',
    overwrite: true, // nova troca substitui a anterior a partir de onde ela estava
    onUpdate: renderMarks,
  })
}

function splitTitle() {
  titleSplit?.revert()
  titleSplit = SplitText.create(titleInner.value, {
    type: 'lines,words,chars', // com "words", a quebra de linha só acontece entre palavras
    mask: 'lines',
    tag: 'span',
    linesClass: 'split-line',
    wordsClass: 'split-word',
    charsClass: 'split-char',
  })
  return titleSplit.chars
}

async function swapDetails(i, dir) {
  const token = ++swapToken
  swapTweens.forEach((t) => t.kill())
  const chars = titleSplit?.chars?.length ? titleSplit.chars : splitTitle()

  // Saída: as letras saem da linha na direção do scroll; as ferramentas somem deslizando.
  const out = gsap.to(chars, {
    yPercent: -110 * dir,
    duration: 0.32,
    ease: 'power3.in',
    stagger: { each: 0.008, from: dir > 0 ? 'start' : 'end' },
  })
  const toolsOut = gsap.to(toolsInner.value, { y: -14 * dir, opacity: 0, duration: 0.28, ease: 'power2.in' })
  swapTweens = [out, toolsOut]
  await out.then()
  if (token !== swapToken) return

  // Desfaz a divisão ANTES de trocar o texto: se o SplitText dividir de novo um elemento ainda
  // dividido, ele restaura o HTML original e apagaria o texto novo. O revert + troca acontecem
  // no mesmo quadro (antes da pintura), então o título antigo não "pisca".
  titleSplit?.revert()
  titleSplit = null
  shown.value = i
  await nextTick()
  if (token !== swapToken) return
  const next = splitTitle()

  const inT = gsap.fromTo(next, { yPercent: 110 * dir }, {
    yPercent: 0,
    duration: 0.7,
    ease: 'expo.out',
    stagger: { each: 0.012, from: dir > 0 ? 'start' : 'end' },
  })
  const toolsIn = gsap.fromTo(toolsInner.value, { y: 14 * dir, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, ease: 'power3.out', delay: 0.12 })
  swapTweens = [inT, toolsIn]
}

// ---------- Hover: zoom por dentro da imagem (WebGL) ----------
function hover(i, on) {
  if (!gl) return
  gsap.to(gl.items[i].uniforms.uHover, { value: on ? 1 : 0, duration: on ? 1.2 : 0.8, ease: on ? 'expo.out' : 'power3.out', overwrite: true })
}

// Leva o card ao meio da tela: é o card mais perto do meio que fica ativo (listProgress).
// Alinhar pelo topo deixava o card de baixo mais perto do meio e ativava o projeto seguinte.
function goTo(i) {
  const fig = figures.value[i]
  scrollToTarget(fig, { duration: 1.2, offset: -(window.innerHeight - fig.offsetHeight) / 2 })
}
function onCase(e, p) {
  e.preventDefault()
  if (p.caseUrl) router.push(p.caseUrl) // sem case publicado: o link não leva a lugar nenhum
}

// ---------- Entrada: as imagens sobem e se revelam ----------
// A seção pode entrar na tela ANTES de o WebGL ficar pronto (ex.: voltando de um case direto nos
// projetos): aí a entrada fica marcada e roda quando o WebGL terminar de carregar (initGL).
let revealed = false
function enter() {
  entered = true
  if (!gl || revealed) return
  revealed = true
  gl.items.forEach((it, i) => {
    gsap.fromTo(it.uniforms.uProgress, { value: 0 }, { value: 1, duration: 1.6, ease: 'expo.out', delay: 0.12 * i })
  })
}

async function initGL() {
  // Telas pequenas (celular/tablet em pé): o WebGL pesa demais, ficam as imagens do DOM
  if (reduceMotion || mqSmall.matches || !supportsWebGL()) return
  try {
    gl = new ProjectsGL(canvas.value, PROJECTS.map((p, i) => ({ el: figures.value[i], media: p.media })))
    await gl.ready
    if (!alive()) { gl.destroy(); gl = null; return } // saiu da página enquanto carregava
    glActive.value = true
    if (import.meta.env.DEV) window.__projectsGL = { gl, tick, setVisible: (v) => { visible = v } }
    gsap.ticker.add(tick)
    if (entered) enter() // a seção já estava na tela enquanto o WebGL carregava
    // Celulares descartam o contexto do WebGL quando a GPU aperta: volta para as imagens do DOM
    canvas.value.addEventListener('webglcontextlost', onContextLost, { once: true })
  } catch (err) {
    if (import.meta.env.DEV) console.warn('[ProjectsList] WebGL indisponível, usando imagens do DOM.', err)
    gl?.destroy()
    gl = null
  }
}

function onContextLost(e) {
  e.preventDefault()
  if (import.meta.env.DEV) console.warn('[ProjectsList] contexto WebGL perdido, usando imagens do DOM.')
  gsap.ticker.remove(tick)
  gl = null
  glActive.value = false
  if (canvas.value) canvas.value.style.display = 'none'
  domFallback(false)
}

// Sem WebGL: imagens do DOM (com fade de entrada quando `animate`) e o ativo acompanhado pelo scroll.
function domFallback(animate) {
  ctx?.revert()
  ctx = gsap.context(() => {
    if (animate && !reduceMotion) {
      gsap.utils.toArray('.pl-media', root.value).forEach((f) => {
        gsap.from(f, { y: 60, opacity: 0, duration: 1.2, ease: 'power4.out', scrollTrigger: { trigger: f, start: 'top 85%', once: true } })
      })
    }
    ScrollTrigger.create({ trigger: root.value, start: 'top bottom', end: 'bottom top', onUpdate: updateProgress })
  }, root.value)
  updateProgress()
}

function onResize() {
  gl?.resize()
}

// Desliga o WebGL de propósito (a tela ficou pequena): volta para as imagens do DOM
function teardownGL() {
  if (!gl) return
  gsap.ticker.remove(tick)
  canvas.value?.removeEventListener('webglcontextlost', onContextLost)
  gl.destroy()
  gl = null
  revealed = false
  glActive.value = false
  if (canvas.value) canvas.value.style.display = 'none'
  domFallback(false)
}

// Cruzou o breakpoint de tela pequena (girar o tablet, redimensionar a janela)
const mqSmall = window.matchMedia(MQ.small)
let glReady = false // a carga inicial (depois da entrada da hero) já aconteceu
async function onSmallChange() {
  if (mqSmall.matches) return teardownGL()
  if (gl || !glReady) return
  // o canvas antigo teve o contexto descartado (destroy): um canvas novo para o WebGL
  canvasKey.value++
  await nextTick()
  if (!alive() || mqSmall.matches) return
  if (canvas.value) canvas.value.style.visibility = visible ? 'visible' : 'hidden'
  await initGL()
  if (gl) {
    ctx?.revert() // o WebGL assume as imagens e o projeto ativo (tick)
    ctx = null
  }
}

const alive = useAlive()
onMounted(async () => {
  reduceMotion = isReduced
  // Selos: só o do projeto ativo dentro da janela; os outros esperam abaixo dela.
  markEls.value.forEach((el) => gsap.set(el, { y: 0 }))
  renderMarks()
  io = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting
    if (canvas.value) canvas.value.style.visibility = visible ? 'visible' : 'hidden'
    if (visible) { enter(); if (!gl) updateProgress() }
  }, { rootMargin: '25% 0px' })
  io.observe(root.value)

  // WebGL (shaders + texturas) só depois da entrada da hero, para não travar a animação
  await afterIntro(root.value)
  if (!alive()) return
  await initGL()
  if (!alive()) return
  glReady = true
  mqSmall.addEventListener('change', onSmallChange)
  window.addEventListener('resize', onResize)
  // o WebGL não muda o layout: recalcular todas as animações de rolagem aqui (dezenas de ms)
  // só é preciso no caminho sem WebGL, que cria gatilhos novos
  if (!gl) {
    domFallback(true)
    ScrollTrigger.refresh()
  }
})

onBeforeUnmount(() => {
  gsap.killTweensOf(markState)
  gsap.ticker.remove(tick)
  mqSmall.removeEventListener('change', onSmallChange)
  window.removeEventListener('resize', onResize)
  io?.disconnect()
  swapTweens.forEach((t) => t.kill())
  titleSplit?.revert()
  ctx?.revert()
  // descarte intencional: tira o aviso de 'contexto perdido' antes (senão vira o fallback do DOM)
  canvas.value?.removeEventListener('webglcontextlost', onContextLost)
  gl?.destroy()
})
</script>

<template>
  <section id="projetos" ref="root" data-header-tone="light" class="pl" :class="{ 'pl--gl': glActive }" aria-labelledby="pl-title">
    <!-- WebGL: fixo na tela, abaixo do conteúdo (z-10) e acima do fundo das seções -->
    <canvas :key="canvasKey" ref="canvas" class="pl__canvas" aria-hidden="true" />

    <div class="pl__inner relative z-10">
      <!-- Coluna esquerda (fixa enquanto a lista rola) -->
      <aside class="pl__aside">
        <!-- Rótulo + detalhes: fixos juntos (desktop), como o índice do outro lado -->
        <div class="pl__rail">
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
            <!-- Janela do ícone: os selos ficam empilhados e trocam como uma roleta -->
            <span class="pl__mark" aria-hidden="true">
              <span v-for="(p, k) in PROJECTS" :key="p.id" ref="markEls" class="pl__mark-item">
                <ProjectMark :id="p.id" />
              </span>
            </span>
            <span class="pl__mask"><span ref="titleInner" v-text="current.title" class="pl__title" /></span>
          </div>
          <span class="pl__mask"><span ref="toolsInner" v-text="toolsLabel(current)" class="pl__tools" /></span>
          <AppButton
            class="pl__cta"
            tone="dark"
            label="Ver case"
            icon="arrow-right"
            :href="current.caseUrl || '#projetos'"
            @click="(e) => onCase(e, current)"
          />
        </div>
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
        <ol ref="indexList" class="pl__index-list">
          <li ref="marker" class="pl__index-marker" aria-hidden="true" role="presentation" />
          <li v-for="(p, i) in PROJECTS" :key="p.id" ref="indexItems" class="pl__index-item">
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
  display: flex; /* bloco: começa rente ao topo, alinhado com "Índice" do outro lado */
  width: fit-content;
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
.pl__mark {
  position: relative;
  flex: none;
  width: 32px;
  height: 32px;
  border-radius: 8px;
  overflow: hidden; /* a "janela" da roleta */
}
.pl__mark-item {
  position: absolute;
  inset: 0;
  will-change: transform;
}
.pl__mark-item:not(:first-child) { transform: translateY(110%); } /* antes do JS: só o 1º visível */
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
  margin-bottom: 20px; /* igual ao contador: a lista começa na altura do título */
  line-height: 1.2;
  font-family: var(--font-mono);
  font-weight: 500;
  font-size: 12px;
  letter-spacing: .04em;
  color: var(--color-on-light-secondary);
}
.pl__index-list {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 4px;
  padding-right: 22px; /* espaço do marcador */
}
/* Marcador que desliza entre os nomes acompanhando o scroll */
.pl__index-marker {
  position: absolute;
  top: 0;
  right: 0;
  width: 8px;
  height: 8px;
  margin-top: -4px;
  border-radius: 50%;
  background: var(--color-coral);
  will-change: transform;
}
/* --near: 0 (longe) → 1 (o card deste nome está no meio da tela), atualizado a cada quadro */
.pl__index-item { --near: 0; }
.pl__index-item .pl__index-btn {
  opacity: calc(.4 + .6 * var(--near));
  /* todos do mesmo tamanho; o do card no meio da tela cresce um pouco (a partir da direita) */
  transform: scale(calc(1 + .22 * var(--near)));
  transform-origin: right center;
}
.pl__index-btn {
  display: inline-flex;
  align-items: baseline;
  gap: 10px;
  font-size: 16px;
  line-height: 32px; /* mesma altura da linha do título (selo de 32px) */
  will-change: transform;
  color: var(--color-on-light-secondary);
  cursor: pointer;
  transition: color .4s var(--ease-out);
}
.pl__index-num { font-family: var(--font-mono); font-size: 11px; letter-spacing: .04em; }
.pl__index-btn:hover { opacity: 1 !important; }
.pl__index-btn.is-active { color: var(--color-on-accent); }
.pl__index-btn.is-active .pl__index-num { color: var(--color-coral); }
.pl__index-btn:focus-visible { outline: 2px solid var(--color-coral); outline-offset: 4px; border-radius: 4px; }

/* ---------- Desktop: 3 colunas, laterais fixas enquanto a lista rola ---------- */
@media (min-width: 1024px) {
  .pl__inner {
    grid-template-columns: minmax(260px, 1fr) clamp(380px, 40vw, 620px) minmax(140px, 0.55fr);
    column-gap: var(--gutter);
    align-items: start;
  }
  /* Detalhes (esquerda) e índice (direita) ficam fixos na MESMA altura, perto do meio da tela:
     o contador alinha com "Índice" e o título com a lista de nomes. */
  .pl__inner { --rail-top: calc(50vh - 56px); }
  .pl__aside {
    align-self: stretch; /* ocupa a altura toda da lista, para o sticky dos detalhes andar */
    display: flex;
    flex-direction: column;
  }
  /* O rótulo fica fixo junto com os detalhes, na mesma distância de antes: o contador para em
     --rail-top (alinhado com "Índice"), o rótulo 44px + o respiro acima dele. */
  .pl__inner { --rail-lead: clamp(64px, 18vh, 200px); }
  .pl__rail {
    position: sticky;
    top: calc(var(--rail-top) - 44px - var(--rail-lead)); /* 44px = altura do rótulo { Projetos } */
  }
  .pl__details {
    display: block;
    margin-top: var(--rail-lead);
  }
  .pl__index {
    display: block;
    position: sticky;
    top: var(--rail-top);
    margin-top: calc(clamp(64px, 18vh, 200px) + 44px); /* 44px = altura do rótulo { Projetos } */
    text-align: right;
  }
  .pl-meta { display: none; }
}
</style>
