<script setup>
// Sobre (Figma "Sobre" 19:66 + notas "animações do Sobre" e "viewport do texto").
// Seção pinada: o parágrafo longo é revelado letra a letra conforme o scroll (16% → 100% de
// opacidade, sobe 8px). O texto nunca aparece inteiro: fica numa janela com overflow hidden
// e sobe por dentro dela (translateY scrubado) junto com a revelação. Palavras em gradiente
// têm o gradiente deslizando quando são reveladas. No fim, arcos S entram (rotate + elastic)
// e a divisória desenha da esquerda para a direita; aí o pin é liberado.
import { useAlive } from '@/lib/alive'
import { onMounted, onBeforeUnmount, ref } from 'vue'
import { gsap, ScrollTrigger, SplitText, MQ } from '@/lib/gsap'
import Shape from '@/components/ui/Shape.vue'
import SectionLabel from '@/components/ui/SectionLabel.vue'
import { isReduced } from '@/lib/motion'

const root = ref(null)
const pin = ref(null)
const viewport = ref(null)
const text = ref(null)
const isStatic = ref(false) // prefers-reduced-motion: texto inteiro, sem pin
let ctx

// Quantos px de scroll cada unidade da timeline consome (peso da revelação).
const PX_PER_UNIT = 480
const CHAR_STAGGER = .02

// Gradiente contínuo nas frases em destaque mesmo com cada letra separada:
// cada letra recebe o mesmo gradiente (2× a largura da frase) deslocado pela sua posição.
// --g desliza de 0 até −largura: começa rosa→coral e termina no coral→rosa final.
function measureGradients() {
  gsap.utils.toArray('.sobre-grad', text.value).forEach((phrase) => {
    let x = 0
    phrase.querySelectorAll('.split-char').forEach((ch) => {
      ch.style.setProperty('--cx', `${x}px`)
      x += ch.getBoundingClientRect().width / (gsap.getProperty(ch, 'scale') || 1)
    })
    phrase.style.setProperty('--gw', `${x * 2}px`)
    phrase.dataset.w = x
  })
}

function build() {
  const split = SplitText.create(text.value, {
    type: 'words,chars',
    tag: 'span',
    wordsClass: 'split-word',
    charsClass: 'split-char',
  })
  root.value.classList.add('sobre--split')
  measureGradients()

  const chars = split.chars
  const revealDur = (chars.length - 1) * CHAR_STAGGER + .3

  const tl = gsap.timeline({ defaults: { ease: 'none' } })
    // Letra a letra: 16% → 100% e sobe 8px, em sequência.
    .fromTo(chars, { opacity: .16, y: 8 }, { opacity: 1, y: 0, duration: .3, stagger: CHAR_STAGGER }, 0)
    // O texto sobe dentro da janela no mesmo ritmo: começa no topo e termina com a última linha visível.
    .fromTo(text.value, { y: 0 }, {
      y: () => -Math.max(0, text.value.offsetHeight - viewport.value.clientHeight),
      duration: revealDur,
    }, 0)

  // Gradiente desliza quando a frase começa a ser revelada.
  gsap.utils.toArray('.sobre-grad', text.value).forEach((phrase) => {
    const first = phrase.querySelector('.split-char')
    const at = chars.indexOf(first) * CHAR_STAGGER
    tl.fromTo(phrase, { '--g': '0px' }, {
      '--g': () => `${-Number(phrase.dataset.w)}px`,
      duration: 1.2,
      ease: 'power4.inOut',
    }, at)
  })

  // Fim: arcos S depois da última letra, depois a divisória — e o pin é liberado.
  tl.fromTo('[data-anim="sobre-arcs"]', { rotate: -90, scale: 0 }, { rotate: 0, scale: 1, duration: 1.2, ease: 'elastic.out(1, .5)' }, revealDur)
    .fromTo('[data-anim="sobre-line"]', { scaleX: 0 }, { scaleX: 1, duration: .8, ease: 'power3.out' }, revealDur + .4)

  ScrollTrigger.create({
    trigger: pin.value,
    start: 'top top',
    end: () => `+=${tl.duration() * PX_PER_UNIT}`,
    pin: true,
    scrub: .8, // somado ao Lenis, dá a sensação de "peso"
    animation: tl,
    invalidateOnRefresh: true,
    onRefreshInit: measureGradients,
  })
}

const alive = useAlive()
onMounted(async () => {
  if (isReduced) {
    isStatic.value = true
    return
  }
  await document.fonts.ready
  if (!alive()) return
  ctx = gsap.context(build, root.value)
  ScrollTrigger.refresh()
})
onBeforeUnmount(() => ctx?.revert())
</script>

<template>
  <section id="sobre" ref="root" data-header-tone="light" class="sobre" :class="{ 'sobre--static': isStatic }" aria-labelledby="sobre-title">
    <div ref="pin" class="sobre__pin relative z-10">
      <h2 id="sobre-title" class="sobre__label"><SectionLabel label="Sobre" /></h2>

      <div ref="viewport" class="sobre__viewport">
        <p ref="text" class="sobre__text">
          Sou Sávio Sales, web designer. Desenho marcas e sites
          <span class="sobre-grad">que se movem</span>
          — da primeira ideia ao último pixel animado. Gosto de detalhe: tipografia que respira,
          ritmo no scroll e <span class="sobre-grad">cantos que conversam entre si</span>.
          Cada projeto começa com uma pergunta simples: como isso deveria se sentir? O resto é
          design, código e <span class="sobre-grad">muito movimento</span>.
        </p>
      </div>

      <div class="sobre__end">
        <span data-anim="sobre-arcs" class="sobre__arcs"><Shape name="arcsS" /></span>
        <span data-anim="sobre-line" class="sobre__line" />
      </div>
    </div>
  </section>
</template>

<style scoped>
/* Fundo creme na <section> (não posicionada → abaixo do rastro de shapes);
   o conteúdo pinado fica em relative z-10 (acima do rastro). */
.sobre {
  background: var(--color-cream);
  color: var(--color-on-accent);
}

/* Altura da tela: o pin segura este bloco e o texto rola por dentro da janela. */
.sobre__pin {
  display: flex;
  flex-direction: column;
  height: 100svh;
  padding: clamp(24px, 10svh, 120px) var(--gutter) clamp(24px, 6svh, 64px);
}
.sobre__label { margin-bottom: clamp(16px, 4svh, 56px); }

/* Janela do texto: só o trecho que cabe aparece; o resto fica escondido pelo overflow. */
.sobre__viewport {
  flex: 1;
  min-height: 0;
  overflow: hidden;
}
.sobre__text {
  font-size: clamp(32px, 5vw, 72px);
  line-height: 1.15;
  letter-spacing: -0.015em;
  will-change: transform;
}

/* Frases em destaque: Geist 600 com gradiente coral → rosa */
.sobre-grad {
  font-weight: 600;
  background-image: var(--gradient-text);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}
/* Depois do SplitText, o gradiente vai em cada letra, alinhado pela posição dela na frase */
.sobre--split .sobre-grad {
  background: none;
  color: inherit;
}
.sobre--split .sobre-grad :deep(.split-char) {
  background-image: linear-gradient(90deg, #f7a3f2 0%, #ff5a36 50%, #f7a3f2 100%);
  background-size: var(--gw, 200%) 100%;
  background-position-x: calc(var(--g, 0px) - var(--cx, 0px));
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}

.sobre__end {
  display: flex;
  flex-direction: column;
  gap: clamp(16px, 3svh, 48px);
  padding-top: clamp(16px, 3svh, 56px);
}
.sobre__arcs {
  display: block;
  width: clamp(44px, 5vw, 72px);
  height: clamp(44px, 5vw, 72px);
}
.sobre__arcs :deep(svg) { width: 100%; height: 100%; }
.sobre__line {
  display: block;
  height: 1px;
  background: var(--color-on-accent);
  transform-origin: left center;
}

/* Movimento reduzido: sem pin nem janela — o texto aparece inteiro. */
.sobre--static .sobre__pin { height: auto; }
.sobre--static .sobre__viewport { overflow: visible; }
</style>
