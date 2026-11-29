<script setup>
// Hero centralizada: headline em texto puro "Marcas e sites / que se movem.", tagline entre
// chaves e CTA. Animação de entrada: letras sobem de dentro da linha (SplitText), chaves abrem
// do centro, CTA sobe. Os shapes ficam por conta do rastro no scroll (ShapeTrail).
import { useAlive } from '@/lib/alive'
import { onMounted, onBeforeUnmount, ref } from 'vue'
import { gsap, SplitText, MQ } from '@/lib/gsap'
import AppButton from '@/components/ui/AppButton.vue'
import { scrollToTarget } from '@/lib/scroll'
import { isReduced } from '@/lib/motion'
import { markIntroStart, markIntroDone, idle } from '@/lib/idle'

const HEADLINE = 'Marcas e sites que se movem.'
const TAGLINE = 'Sávio Sales — web designer. Identidade visual, interfaces e motion, do conceito ao código.'

const root = ref(null)
const ready = ref(false)
let ctx
let intro
let reduceMotion = false

function buildIntro() {
  const [line1, line2] = gsap.utils.toArray('[data-split]', root.value).map(
    (el) => new SplitText(el, { type: 'chars', tag: 'span', charsClass: 'split-char' }).chars,
  )

  // fim da entrada libera o trabalho pesado das outras seções (src/lib/idle.js)
  const tl = gsap.timeline({ defaults: { ease: 'power4.out' }, onComplete: markIntroDone })
    .from(line1, { yPercent: 115, duration: 1.1, stagger: .03 }, .15)
    .from(line2, { yPercent: 115, duration: 1.1, stagger: .03 }, .4)
    .from('[data-anim="brace-l"]', { x: 20, opacity: 0, duration: 1 }, .9)
    .from('[data-anim="brace-r"]', { x: -20, opacity: 0, duration: 1 }, .9)
    .from('[data-anim="cta"]', { y: 20, opacity: 0, duration: 1 }, 1.3)

  // Tagline letra por letra, subindo de dentro de cada linha (como no gsap.com).
  // autoSplit refaz as linhas no resize; o tween novo continua do mesmo ponto.
  let first = true
  SplitText.create('[data-anim="tagline"]', {
    type: 'lines,words,chars',
    mask: 'lines',
    linesClass: 'split-line',
    wordsClass: 'split-word',
    charsClass: 'split-char',
    tag: 'span',
    aria: 'hidden',
    autoSplit: true,
    onSplit(self) {
      const tw = gsap.from(self.chars, { yPercent: 110, duration: .9, stagger: .012, ease: 'power4.out' })
      if (first) {
        tl.add(tw, 1)
        first = false
      }
      return tw
    },
  })

  return tl
}

// Parallax na saída: o título desce mais devagar que a página e apaga; tagline e CTA vão num
// ritmo um pouco diferente, o que separa as camadas. Anima os contêineres (não as letras da entrada).
function parallax() {
  const st = { trigger: root.value, start: 'top top', end: 'bottom top', scrub: true }
  gsap.timeline({ scrollTrigger: st, defaults: { ease: 'none' } })
    .to('.hero-title', { yPercent: 45, opacity: 0.15 }, 0)
    .to('[data-anim="parallax-sub"]', { yPercent: 70, opacity: 0 }, 0)
}

// Refaz a entrada (usado pelo "Topo ↑" do footer).
function replay() {
  if (reduceMotion || !intro) return
  intro.restart()
}

function goToProjects(e) {
  // Projetos ainda não existe: por enquanto rola até a próxima seção (Sobre).
  if (scrollToTarget('#projetos') || scrollToTarget('#sobre')) e.preventDefault()
}

const alive = useAlive()
onMounted(async () => {
  reduceMotion = isReduced
  window.addEventListener('hero:replay', replay)
  if (reduceMotion) {
    ready.value = true
    markIntroDone()
    return
  }
  // SplitText precisa das fontes carregadas para medir as letras certo.
  // (com teto de 1,5s: rede lenta não deixa a hero invisível)
  await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1500))])
  if (!alive()) return
  // As outras seções preparam textos e pins logo que a fonte chega (dezenas de ms de trabalho).
  // A entrada começa depois dessa rodada, com o main thread livre — senão os primeiros quadros
  // da subida das letras engasgam. Teto de 0,7s.
  await idle(700)
  if (!alive()) return
  markIntroStart()
  ctx = gsap.context(() => {
    intro = buildIntro()
    parallax()
  }, root.value)
  ready.value = true
})
onBeforeUnmount(() => {
  window.removeEventListener('hero:replay', replay)
  ctx?.revert()
})

defineExpose({ replay })
</script>

<template>
  <section
    id="hero"
    ref="root"
    class="hero flex flex-1 flex-col items-center justify-center gap-(--hero-gap) px-(--gutter) pt-(--hero-pt) pb-(--hero-pb) text-center"
    :class="{ 'hero--pending': !ready }"
    aria-labelledby="hero-title"
  >
    <h1 id="hero-title" class="hero-title relative z-10" :aria-label="HEADLINE">
      <span class="hero-line" aria-hidden="true">
        <span class="hero-mask"><span data-split>Marcas e sites</span></span>
      </span>
      <span class="hero-line" aria-hidden="true">
        <span class="hero-mask"><span data-split>que se movem.</span></span>
      </span>
    </h1>

    <div data-anim="parallax-sub" class="relative z-10 flex max-w-full flex-col items-center gap-(--hero-row-gap)">
      <p class="flex max-w-full items-center gap-3 text-left sm:gap-4">
        <span data-anim="brace-l" class="hero-brace" aria-hidden="true">{</span>
        <span class="sr-only">{{ TAGLINE }}</span>
        <span data-anim="tagline" class="hero-tagline" aria-hidden="true">{{ TAGLINE }}</span>
        <span data-anim="brace-r" class="hero-brace" aria-hidden="true">}</span>
      </p>

      <div data-anim="cta">
        <AppButton
          variant="outline-gradient"
          size="lg"
          label="Ver projetos"
          icon="arrow-down"
          href="#projetos"
          @click="goToProjects"
        />
      </div>
    </div>
  </section>
</template>

<style scoped>
/* Tudo na primeira viewport: os tamanhos verticais usam o menor entre largura e altura
   (svh), então em telas baixas a hero encolhe em vez de rolar. Referência: 1440×901. */
.hero {
  --hero-pt: clamp(8px, 2.7svh, 24px);
  --hero-pb: clamp(16px, min(6.67vw, 8svh), 96px);
  --hero-gap: clamp(20px, min(4.4vw, 6svh), 64px);
  --hero-row-gap: clamp(16px, 4svh, 40px);
}

/* Evita o "flash" antes das fontes/SplitText (só quando há animação) */
@media (prefers-reduced-motion: no-preference) {
  .hero--pending { visibility: hidden; }
}

.hero-title {
  font-weight: 600;
  /* Mobile: o maior que cabe na largura ("Marcas e sites" ≈ 6.4em). Desktop: 128px em 1440. */
  font-size: min(13vw, 10svh);
  line-height: .92;
  letter-spacing: -0.04em;
  color: var(--color-cream);
}
@media (min-width: 768px) {
  .hero-title { font-size: clamp(40px, min(8.9vw, 14svh), 168px); }
}
.hero-line {
  display: flex;
  justify-content: center;
}
.hero-line + .hero-line { margin-top: .04em; }

/* Máscara das letras com folga para descendentes ("q") e kerning negativo */
.hero-mask {
  display: inline-block;
  overflow: hidden;
  padding: 0 .06em .16em;
  margin: 0 -.06em -.16em;
  white-space: pre;
}

.hero-brace {
  font-weight: 300;
  font-size: clamp(44px, min(6.67vw, 9svh), 96px);
  line-height: 1;
}
.hero-tagline {
  display: block;
  /* 500px no Figma + folga: dividido em letras o texto perde kerning e fica ~2% mais largo.
     Largura fixa também impede o item flex de encolher até a maior linha já dividida. */
  width: 21.5em;
  flex: 0 1 auto;
  min-width: 0;
  font-size: clamp(15px, min(1.67vw, 2.7svh), 24px);
  line-height: 1.3;
  letter-spacing: -0.01em;
}
</style>
