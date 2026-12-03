<script setup>
/**
 * Footer revelado (Figma "Footer — revelado", 29:104; CONTEXTO.md §5.7).
 *
 * Cortina: o footer fica FIXO no fundo da tela, numa camada abaixo das seções (z-index −1 dentro do
 * contexto isolado do App), e um espaço de 100svh no fluxo deixa o Contato subir e descobri-lo.
 * Ao sair, o Contato encolhe (scale 1 → .94) e arredonda mais os cantos (40 → 80px); o conteúdo do
 * footer vem com parallax (yPercent −18 → 0) e opacidade (.4 → 1).
 * Com ~60% do footer à vista, as letras do wordmark sobem e os shapes caem e se empilham sobre
 * elas (Matter.js, src/lib/shapePile.js); o cursor empurra os shapes sem precisar clicar.
 */
import { useAlive } from '@/lib/alive'
import { onMounted, onBeforeUnmount, ref } from 'vue'
import { gsap, ScrollTrigger, SplitText, MQ } from '@/lib/gsap'
import { scrollToTarget } from '@/lib/scroll'
import { createShapePile } from '@/lib/shapePile'
import { allowHeavy } from '@/lib/motion'
import { afterIntro, idle } from '@/lib/idle'
import { CONTACT, NAV, whatsappUrl } from '@/data/site'
import AppButton from '@/components/ui/AppButton.vue'
import Icon from '@/components/ui/Icon.vue'
import Shape from '@/components/ui/Shape.vue'
import { isReduced } from '@/lib/motion'

const CONTACT_LINKS = [
  { label: 'E-mail', href: `mailto:${CONTACT.email}` },
  { label: 'WhatsApp', href: whatsappUrl(), external: true },
  { label: 'Instagram', href: CONTACT.instagram, external: true },
]

// Pilha do Figma (frame de 1440×900): centro x, centro y, lado, rotação. Os 6 primeiros ficam no mobile.
const PILE = [
  { name: 'flower', gradient: 'main', size: 150, x: 1114, y: 569, rot: -18 },
  { name: 'csquare', gradient: 'lilac', size: 130, x: 1195, y: 445, rot: -22 },
  { name: 'arcsS', gradient: 'lilac', size: 120, x: 1226, y: 630, rot: 12 },
  { name: 'quadrants', gradient: 'main', size: 96, x: 1314, y: 496, rot: -8 },
  { name: 'halfmoons', gradient: 'ink', size: 80, x: 877, y: 591, rot: -12 },
  { name: 'target', gradient: 'main', size: 70, x: 1285, y: 408, rot: 0 },
  { name: 'flower', gradient: 'lilac', size: 80, x: 840, y: 534, rot: 24 },
  { name: 'arcsS', gradient: 'main', size: 92, x: 1025, y: 426, rot: -40 },
  { name: 'halfmoons', gradient: 'main', size: 64, x: 1052, y: 414, rot: 30 },
  { name: 'csquare', gradient: 'ink', size: 64, x: 1033, y: 370, rot: 14 },
]

const spacer = ref(null)
const footer = ref(null)
const content = ref(null)
const wordmark = ref(null)
const stage = ref(null)
const credits = ref(null)
const shapeEls = ref([])
const pileItems = ref(PILE)

let ctx
let split
let pile
let resizeTimer

function toTop(e) {
  e.preventDefault()
  scrollToTarget('#home', { duration: 2 })
  // a hero refaz a entrada quando chega lá
  gsap.delayedCall(1.6, () => window.dispatchEvent(new Event('hero:replay')))
}
function go(e, href) {
  if (scrollToTarget(href)) e.preventDefault()
}

// Wordmark ocupando a largura: mede o texto num tamanho conhecido e ajusta o font-size
function fitWordmark() {
  const el = wordmark.value
  if (!el) return
  el.style.fontSize = '100px'
  const w = el.getBoundingClientRect().width // largura do texto (o <p> tem width: max-content)
  const max = el.parentElement.clientWidth
  el.style.fontSize = `${Math.floor((100 * max) / w * 10) / 10}px`
}

// Retângulos das letras (só a parte desenhada: do topo do glifo até a linha de base),
// relativos ao palco dos shapes. Usa as métricas da fonte para achar o glifo dentro da caixa.
function letterColliders() {
  const stageRect = stage.value.getBoundingClientRect()
  const cs = getComputedStyle(wordmark.value)
  const fs = parseFloat(cs.fontSize)
  const c = document.createElement('canvas').getContext('2d')
  c.font = `${cs.fontWeight} ${fs}px ${cs.fontFamily}`
  const fm = c.measureText('H')
  const lineH = parseFloat(cs.lineHeight) || fs
  const out = []
  split.chars.forEach((ch) => {
    const t = ch.textContent
    if (!t.trim()) return
    const r = ch.getBoundingClientRect()
    const dy = gsap.getProperty(ch, 'yPercent') / 100 * r.height // tira o deslocamento da animação
    const m = c.measureText(t)
    const baseline = r.top - dy - stageRect.top + (lineH - (fm.fontBoundingBoxAscent + fm.fontBoundingBoxDescent)) / 2 + fm.fontBoundingBoxAscent
    const top = baseline - m.actualBoundingBoxAscent
    out.push({ x: r.left - stageRect.left + r.width * 0.06, y: top, w: r.width * 0.88, h: baseline - top })
  })
  return out
}

function buildPile(isMobile) {
  pile?.destroy()
  const W = stage.value.clientWidth
  const scale = Math.max(W / 1440, isMobile ? 0.42 : 0.6)
  const n = isMobile ? 6 : PILE.length
  const floorY = credits.value.getBoundingClientRect().top - stage.value.getBoundingClientRect().top - 8
  const items = PILE.slice(0, n).map((p, i) => ({
    el: shapeEls.value[i],
    size: p.size * scale,
    x: (p.x / 1440) * W,
    delay: 0.12 * i,
  }))
  shapeEls.value.forEach((el, i) => {
    el.style.visibility = 'hidden'
    el.style.width = el.style.height = i < n ? `${PILE[i].size * scale}px` : '0px'
  })
  pile = createShapePile({ stage: stage.value, items, colliders: letterColliders(), floorY })
}

// Sem animação: shapes parados nas posições do Figma
function placeStatic() {
  const W = stage.value.clientWidth
  const H = stage.value.clientHeight
  const scale = W / 1440
  shapeEls.value.forEach((el, i) => {
    const p = PILE[i]
    const s = p.size * scale
    el.style.width = el.style.height = `${s}px`
    el.style.visibility = 'inherit' // herda o hidden do footer quando ele sai da tela
    el.style.transform = `translate(${(p.x / 1440) * W - s / 2}px, ${(p.y / 900) * H - s / 2}px) rotate(${p.rot}deg)`
  })
}

const alive = useAlive()
onMounted(async () => {
  await document.fonts.ready
  if (!alive()) return
  await afterIntro(spacer.value) // divisão do wordmark e física depois da entrada da hero
  if (!alive()) return
  // e num momento ocioso próprio, separado do início do WebGL dos projetos (que sai no mesmo instante)
  await new Promise((r) => setTimeout(r, 120))
  await idle(1200)
  if (!alive()) return
  const reduce = isReduced
  // divide antes de medir: separadas em letras, o kerning muda a largura
  split = SplitText.create(wordmark.value, { type: 'chars', tag: 'span', charsClass: 'split-char' })
  fitWordmark()

  ctx = gsap.context(() => {
    // Footer visível só enquanto o espaço dele está na tela (fica atrás de tudo, mas assim nada
    // vaza por áreas transparentes no resto da página)
    ScrollTrigger.create({
      trigger: spacer.value,
      start: 'top bottom',
      end: 'bottom top',
      toggleClass: { targets: footer.value, className: 'is-shown' },
    })
    if (reduce) return

    // Contato encolhe numa camada própria (will-change só durante a cortina). O raio dos cantos
    // repinta a seção inteira a cada quadro, então só cresce no perfil completo.
    const contact = document.getElementById('contato')
    gsap.timeline({
      scrollTrigger: {
        trigger: spacer.value,
        start: 'top bottom',
        end: 'bottom bottom',
        scrub: true,
        onToggle: (s) => { contact.style.willChange = s.isActive ? 'transform' : '' },
      },
    })
      .fromTo(contact, { scale: 1, ...(allowHeavy && { '--ct-r': '40px' }) }, { scale: 0.94, ...(allowHeavy && { '--ct-r': '80px' }), transformOrigin: '50% 100%', ease: 'none' }, 0)
      .fromTo(content.value, { yPercent: -18, opacity: 0.4 }, { yPercent: 0, opacity: 1, ease: 'none' }, 0)

    gsap.set(split.chars, { yPercent: 110 })

    // perfil leve: sem física — os shapes ficam parados nas posições do Figma.
    // Mobile/desktop é decidido pela largura aqui e no onResize (que recria a pilha ao cruzar 768px).
    // Os gatilhos ficam fora de um gsap.matchMedia: recriá-los na troca de breakpoint quebrava
    // o refresh do ScrollTrigger (lia `end` de um gatilho já removido).
    if (allowHeavy) buildPile(isMobileWidth())
    else placeStatic()
    ScrollTrigger.create({
      trigger: spacer.value,
      start: 'top 40%', // ~60% do footer à vista
      once: true,
      onEnter: () => {
        gsap.to(split.chars, { yPercent: 0, duration: 1, ease: 'power4.out', stagger: 0.035 })
        gsap.delayedCall(0.35, () => pile?.drop())
      },
    })
    // a física só roda com o footer na tela
    ScrollTrigger.create({
      trigger: spacer.value,
      start: 'top bottom',
      end: 'bottom top',
      onToggle: (s) => (s.isActive ? pile?.resume() : pile?.pause()),
    })
  }, footer.value)

  if (reduce) {
    placeStatic()
    return
  }

  window.addEventListener('resize', onResize)
})

const isMobileWidth = () => window.matchMedia('(max-width: 767px)').matches

// Redimensionou: reajusta o wordmark e recria a pilha (as letras mudaram de lugar)
function onResize() {
  clearTimeout(resizeTimer)
  resizeTimer = setTimeout(() => {
    fitWordmark()
    if (!pile) return placeStatic()
    buildPile(isMobileWidth())
    pile.drop()
  }, 250)
}

onBeforeUnmount(() => {
  window.removeEventListener('resize', onResize)
  clearTimeout(resizeTimer)
  ctx?.revert()
  split?.revert()
  pile?.destroy()
})
</script>

<template>
  <!-- Espaço no fluxo: rolar por ele descobre o footer fixo -->
  <div ref="spacer" class="ft-spacer" data-header-tone="light" aria-hidden="true" />
  <footer ref="footer" class="ft" data-no-trail aria-labelledby="ft-title">
    <div ref="content" class="ft__content">
      <div class="ft__top">
        <p id="ft-title" class="ft__thanks">Obrigado por rolar até aqui. Bora fazer o próximo?</p>

        <nav class="ft__col" aria-label="Navegação do rodapé">
          <span class="ft__label">Navegação</span>
          <a v-for="l in NAV" :key="l.href" :href="l.href" class="ft__link" @click="go($event, l.href)">{{ l.label }}</a>
        </nav>

        <div class="ft__col">
          <span class="ft__label">Contato</span>
          <a
            v-for="l in CONTACT_LINKS"
            :key="l.label"
            :href="l.href"
            class="ft__link"
            :target="l.external ? '_blank' : undefined"
            :rel="l.external ? 'noopener' : undefined"
          >
            {{ l.label }}<Icon name="arrow-up-right" class="ft__arrow" />
          </a>
        </div>

        <AppButton class="ft__top-btn" tone="dark" size="sm" label="Topo" icon="arrow-up" href="#home" @click="toTop" />
      </div>

      <!-- Palco dos shapes: wordmark + pilha (as coordenadas da física são relativas a ele) -->
      <div ref="stage" class="ft__stage">
        <div class="ft__wordmark-wrap">
          <p ref="wordmark" class="ft__wordmark" aria-label="Sávio Sales">Sávio Sales</p>
        </div>
        <div class="ft__pile" aria-hidden="true">
          <div v-for="(p, i) in pileItems" :key="i" ref="shapeEls" class="ft__shape">
            <Shape :name="p.name" :gradient="p.gradient" />
          </div>
        </div>
        <div ref="credits" class="ft__credits">
          <span>© 2026 Sávio Sales — Web designer</span>
          <span>Feito com GSAP · Shapes por <a href="https://www.shapes.gallery/" target="_blank" rel="noopener">shapes.gallery</a></span>
        </div>
      </div>
    </div>
  </footer>
</template>

<style scoped>
.ft-spacer { height: 100svh; pointer-events: none; } /* fica por cima do footer: deixa o mouse passar */

/* Fixo no fundo, atrás das seções (o App isola o contexto de empilhamento) */
.ft {
  position: fixed;
  inset: auto 0 0;
  z-index: -1;
  height: 100svh;
  overflow: hidden;
  background: var(--color-cream);
  color: var(--color-on-accent);
  visibility: hidden;
}
.ft.is-shown { visibility: visible; }

.ft__content {
  display: flex;
  flex-direction: column;
  height: 100%;
  padding: clamp(56px, 12svh, 128px) var(--gutter) 0;
  will-change: transform, opacity;
}

/* ---------- Topo ---------- */
.ft__top {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto auto auto;
  column-gap: clamp(32px, 5vw, 96px);
  align-items: start;
}
.ft__thanks {
  max-width: 10.5em;
  font-size: clamp(24px, 2.5vw, 36px);
  line-height: 1.2;
  letter-spacing: -.015em;
}
.ft__col { display: flex; flex-direction: column; align-items: flex-start; gap: 12px; padding-top: 6px; }
.ft__label {
  font-family: var(--font-mono);
  font-weight: 500;
  font-size: 12px;
  line-height: 1.2;
  letter-spacing: .04em;
  color: var(--color-on-light-secondary);
}
.ft__link {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: clamp(17px, 1.4vw, 20px);
  line-height: 1.4;
  background: linear-gradient(currentColor, currentColor) 0 100% / 0 1px no-repeat;
  transition: background-size .45s var(--ease-out);
}
.ft__link:hover, .ft__link:focus-visible { background-size: 100% 1px; }
.ft__link:focus-visible { outline: 2px solid var(--color-coral); outline-offset: 4px; border-radius: 2px; }
.ft__arrow { width: 16px; height: 16px; }
.ft__top-btn { justify-self: end; margin-left: clamp(0px, 6vw, 120px); }

/* ---------- Wordmark + pilha + créditos ---------- */
.ft__stage {
  position: relative;
  flex: 1;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  min-height: 0;
}
.ft__wordmark-wrap { overflow: hidden; } /* máscara: as letras sobem de baixo */
.ft__wordmark {
  width: max-content;
  font-weight: 600;
  line-height: 1;
  letter-spacing: -.05em;
  white-space: nowrap;
  padding-bottom: .02em;
}
.ft__pile { position: absolute; inset: 0; pointer-events: none; }
.ft__shape {
  position: absolute;
  top: 0;
  left: 0;
  visibility: hidden;
  will-change: transform;
  pointer-events: auto;
}
.ft__shape :deep(svg) { width: 100%; height: 100%; transition: transform .35s var(--ease-out); }
.ft__shape:hover :deep(svg) { transform: rotate(8deg) scale(1.08); }

.ft__credits {
  display: flex;
  justify-content: space-between;
  gap: 8px 24px;
  flex-wrap: wrap;
  padding: clamp(20px, 3.5svh, 36px) 0 clamp(20px, 3svh, 32px);
  font-family: var(--font-mono);
  font-weight: 500;
  font-size: 12px;
  line-height: 1.2;
  letter-spacing: .04em;
  color: var(--color-on-light-secondary);
}
.ft__credits a { text-decoration: underline; text-underline-offset: 3px; }

/* ---------- Mobile ---------- */
@media (max-width: 767px) {
  .ft__top {
    grid-template-columns: 1fr 1fr;
    row-gap: 32px;
  }
  .ft__thanks { grid-column: 1 / -1; }
  .ft__top-btn { grid-column: 1 / -1; justify-self: start; margin-left: 0; }
  .ft__credits { flex-direction: column; }
}
</style>
