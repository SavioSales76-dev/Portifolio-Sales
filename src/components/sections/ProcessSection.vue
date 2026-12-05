<script setup>
// Transição — scroll horizontal (Figma 22:63 + nota "animações do scroll horizontal").
// Desktop (≥1240px): seção pinada; abertura + trilho de texto andam em x de 0 até
// −(largura total − 100vw) com scrub. Cada palavra decorada anima quando cruza a viewport
// (containerAnimation = tween do trilho). UI fixa: "Role →" + barra de progresso.
// Mobile (<1240px) ou movimento reduzido: sem trilho — a abertura empilha e a frase vira
// blocos verticais (como no gsap.com), com animações simples na entrada.
// Tamanhos em em relativos ao corpo do trilho (128px no frame 1440×900).
import { useAlive } from '@/lib/alive'
import { onMounted, onBeforeUnmount, ref } from 'vue'
import { gsap, ScrollTrigger, SplitText, MQ } from '@/lib/gsap'
import { SHAPES } from '@/lib/shapes'
import Shape from '@/components/ui/Shape.vue'
import Icon from '@/components/ui/Icon.vue'
import { isReduced } from '@/lib/motion'

const root = ref(null)
const pin = ref(null)
const track = ref(null)
let ctx
let mm

const SENTENCE = 'Toda ideia vira forma, toda forma ganha movimento — e é assim que nascem os projetos que eu vou te mostrar agora.'

// Animações das palavras decoradas. `ca` = containerAnimation (desktop) ou undefined (vertical).
function decorate(ca) {
  // em → px pelo corpo atual do trilho (GSAP não converte "em" em x/y nem no motionPath).
  const fs = parseFloat(getComputedStyle(root.value.querySelector('.hs__rail')).fontSize)
  const em = (n) => n * fs
  const st = (trigger, start = 'left 80%') => ca
    ? { trigger, containerAnimation: ca, start, once: true }
    : { trigger, start: 'top 80%', once: true }

  // "ideia": a etiqueta gira de −20° a −6° com elastic; a flor brota do canto.
  gsap.timeline({ scrollTrigger: st('[data-word="ideia"]') })
    // (o GSAP lê o "rotate: -6deg" do CSS como valor final; aqui só o ponto de partida)
    .from('[data-word="ideia"] .hs-tag', { rotate: -20, scale: .8, duration: 1.2, ease: 'elastic.out(1, .45)' })
    .from('[data-word="ideia"] .hs-flower', { scale: 0, rotate: -90, duration: .9, ease: 'back.out(2)' }, .15)

  // "forma,": os 3 shapes caem de cima e depois ficam se transformando um no outro (MorphSVG).
  const formaShapes = gsap.utils.toArray('[data-word="forma"] [data-morph]')
  gsap.timeline({ scrollTrigger: st('[data-word="forma"]') })
    .from(formaShapes, { y: -em(1.6), opacity: 0, rotate: -60, duration: 1, stagger: .12, ease: 'bounce.out' })
  const order = ['quadrants', 'csquare', 'halfmoons']
  formaShapes.forEach((el, i) => {
    const path = el.querySelector('path')
    const seq = gsap.timeline({ repeat: -1, delay: 1.2 + i * .3 })
    for (let k = 1; k <= order.length; k++) {
      seq.to(path, { morphSVG: SHAPES[order[(i + k) % order.length]], duration: .8, ease: 'power3.inOut' }, '+=1.1')
    }
  })

  // "movimento": o gradiente desliza; os arcos S saem da palavra e deixam o rastro (MotionPath).
  const arcs = gsap.utils.toArray('[data-word="movimento"] .hs-arc')
  const mov = gsap.timeline({ scrollTrigger: st('[data-word="movimento"]') })
    .fromTo('[data-word="movimento"] .hs-grad', { '--g': '0px' }, {
      '--g': (_, el) => `${-Number(el.dataset.w)}px`,
      duration: 1.4,
      ease: 'power4.inOut',
    })
  arcs.forEach((arc, i) => {
    mov.from(arc, {
      // Sai de dentro da palavra (embaixo, à esquerda) e sobe em curva até o lugar dele.
      motionPath: { path: [{ x: -em(.6), y: em(1.3) }, { x: -em(.3), y: em(.4) }, { x: 0, y: 0 }], curviness: 1.4 },
      scale: 0,
      rotate: -180,
      duration: 1,
      ease: 'power3.out',
    }, .1 + i * .12)
  })

  // "projetos": o alvo entra girando e depois pulsa.
  gsap.timeline({ scrollTrigger: st('[data-word="projetos"]') })
    .from('[data-word="projetos"] .hs-target', { scale: 0, rotate: -180, duration: 1, ease: 'back.out(2)' })
  gsap.to('[data-word="projetos"] .hs-target', { scale: 1.12, duration: .9, ease: 'sine.inOut', yoyo: true, repeat: -1, delay: 1 })

  // "↓": a etiqueta final entra e dá um empurrão para baixo (para onde a seta aponta);
  // depois a seta fica "chamando" de leve.
  gsap.timeline({ scrollTrigger: st('[data-word="seta"]', 'left 75%') })
    .from('[data-word="seta"] .hs-tag', { scale: .6, opacity: 0, duration: .5, ease: 'back.out(2)' })
    .to('[data-word="seta"] .hs-tag', { y: em(.18), duration: .25, ease: 'power2.out' })
    .to('[data-word="seta"] .hs-tag', { y: 0, duration: .9, ease: 'elastic.out(1, .4)' })
  gsap.to('[data-word="seta"] svg', { y: em(.06), duration: .7, ease: 'sine.inOut', yoyo: true, repeat: -1 })
}

// ---------- Revelação letra a letra do trilho (como no Sobre) ----------
// Cada palavra do trilho vai de 16% → 100% de opacidade e sobe 8px, letra por letra,
// presa ao scroll enquanto cruza a tela (no desktop, via containerAnimation do trilho).
function splitRail() {
  SplitText.create(root.value.querySelectorAll('.hs__rail .hs-word'), {
    type: 'words,chars',
    tag: 'span',
    wordsClass: 'split-word',
    charsClass: 'split-char',
  })
  root.value.classList.add('hs--split')
  measureGradients()
}

// Gradiente contínuo nas palavras em gradiente mesmo com cada letra separada (mesma técnica
// do Sobre): cada letra recebe o gradiente (2× a largura da palavra) deslocado pela posição.
// --g = −largura é o estado final (coral → rosa); "movimento" desliza de 0 até lá.
function measureGradients() {
  root.value.querySelectorAll('.hs-grad').forEach((word) => {
    let x = 0
    word.querySelectorAll('.split-char').forEach((ch) => {
      ch.style.setProperty('--cx', `${x}px`)
      x += ch.offsetWidth
    })
    word.style.setProperty('--gw', `${x * 2}px`)
    if (!word.dataset.w) word.style.setProperty('--g', `${-x}px`)
    word.dataset.w = x
  })
}

function reveal(ca) {
  gsap.utils.toArray('.hs__rail .hs-word', root.value).forEach((word) => {
    // No vertical o bloco é display: contents (sem caixa): o gatilho é a 1ª palavra dele.
    const trigger = ca ? word : (word.querySelector('.split-word') || word)
    gsap.fromTo(word.querySelectorAll('.split-char'), { opacity: .16, y: 8 }, {
      opacity: 1,
      y: 0,
      ease: 'none',
      stagger: .05,
      scrollTrigger: ca
        ? { trigger, containerAnimation: ca, start: 'left 90%', end: 'right 60%', scrub: true }
        : { trigger, start: 'top 90%', end: 'bottom 50%', scrub: true },
    })
  })
}

// Abertura: etiquetas caem girando (rotateX, origem no topo, como no gsap.com); flor e
// meias-luas entram com scale + rotate; o alvo pulsa.
function opening() {
  gsap.timeline({
    defaults: { ease: 'power4.out' },
    scrollTrigger: { trigger: '[data-anim="hs-opening"]', start: 'top 65%', once: true },
  })
    .from('[data-anim="hs-tag-1"]', { rotationX: -90, opacity: 0, duration: 1.1, ease: 'back.out(1.6)' })
    .from('[data-anim="hs-tag-2"]', { rotationX: -90, opacity: 0, duration: 1.1, ease: 'back.out(1.6)' }, .15)
    .from('[data-anim="hs-halfmoons"]', { scale: 0, rotate: -90, duration: 1.3, ease: 'elastic.out(1, .55)' }, .2)
    .from('[data-anim="hs-flower"]', { scale: 0, rotate: 120, duration: 1.3, ease: 'elastic.out(1, .5)' }, .35)
    .from('[data-anim="hs-dot"]', { scale: 0, duration: .6, ease: 'back.out(3)' }, .5)
    .from('[data-anim="hs-intro"]', { y: 24, opacity: 0, duration: 1 }, .4)
  gsap.to('[data-anim="hs-dot"]', { scale: 1.25, duration: .8, ease: 'sine.inOut', yoyo: true, repeat: -1, delay: 1.2 })
}

const alive = useAlive()
onMounted(async () => {
  await document.fonts.ready
  if (!alive()) return
  ctx = gsap.context(() => {
    if (!isReduced) {
      splitRail()
      ScrollTrigger.addEventListener('refreshInit', measureGradients)
    }
    mm = gsap.matchMedia()

    // Desktop: trilho horizontal pinado.
    if (!isReduced) mm.add('(min-width: 1240px)', () => {
      const distance = () => track.value.scrollWidth - window.innerWidth
      const slide = gsap.to(track.value, { x: () => -distance(), ease: 'none' })
      ScrollTrigger.create({
        trigger: pin.value,
        start: 'top top',
        end: () => `+=${distance()}`,
        pin: true,
        scrub: 1,
        animation: slide,
        invalidateOnRefresh: true,
      })
      // Barra de progresso acompanha o trilho.
      gsap.fromTo('[data-anim="hs-bar"]', { scaleX: 0 }, {
        scaleX: 1,
        ease: 'none',
        scrollTrigger: { trigger: pin.value, start: 'top top', end: () => `+=${distance()}`, scrub: true, invalidateOnRefresh: true },
      })
      opening()
      reveal(slide)
      decorate(slide)
      // Recriado ao cruzar 1240px, o pin iria para o fim da fila do refresh e as seções abaixo
      // (contato, footer) calculariam a posição sem a altura dele: reordena pela posição na página.
      ScrollTrigger.sort()
    })

    // Mobile: blocos verticais, animações na entrada.
    if (!isReduced) mm.add('(max-width: 1239px)', () => {
      opening()
      reveal()
      decorate()
      ScrollTrigger.sort()
    })
  }, root.value)
  ScrollTrigger.refresh()
})
onBeforeUnmount(() => {
  ScrollTrigger.removeEventListener('refreshInit', measureGradients)
  mm?.revert()
  ctx?.revert()
})
</script>

<template>
  <section id="processo" ref="root" data-header-tone="dark" class="hs" aria-labelledby="hs-title">
    <h2 id="hs-title" class="sr-only">Da ideia ao projeto</h2>

    <div ref="pin" class="hs__pin relative z-10">
      <div ref="track" class="hs__track">
        <!-- Abertura -->
        <div data-anim="hs-opening" class="hs__opening">
          <div class="hs__tags" aria-hidden="true">
            <span data-anim="hs-tag-1" class="hs-tag hs-tag--coral hs__tag-1">Ideia</span>
            <span data-anim="hs-tag-2" class="hs-tag hs-tag--pink hs__tag-2">→ Projeto</span>
          </div>
          <div class="hs__shapes" aria-hidden="true">
            <span data-anim="hs-dot" class="hs__dot"><Shape name="target" /></span>
            <span data-anim="hs-flower" class="hs__flower"><Shape name="flower" /></span>
            <span data-anim="hs-halfmoons" class="hs__halfmoons"><Shape name="halfmoons" gradient="lilac" /></span>
          </div>
          <p data-anim="hs-intro" class="hs__intro">Antes dos projetos, um pouco de como cada um deles nasce.</p>
        </div>

        <!-- Trilho de texto: uma frase só -->
        <p class="hs__rail" :aria-label="SENTENCE">
          <span aria-hidden="true" class="hs__rail-inner">
            <span class="hs-word">Toda</span>

            <span data-word="ideia" class="hs-group">
              <span class="hs-tag hs-tag--coral hs-tag--rail hs__rail-ideia">ideia</span>
              <span class="hs-flower hs-abs"><Shape name="flower" /></span>
            </span>

            <span class="hs-word">vira</span>

            <span data-word="forma" class="hs-group">
              <span class="hs-word">forma,</span>
              <span data-morph class="hs-abs hs-forma-1"><Shape name="quadrants" /></span>
              <span data-morph class="hs-abs hs-forma-2"><Shape name="csquare" gradient="lilac" /></span>
              <span data-morph class="hs-abs hs-forma-3"><Shape name="halfmoons" /></span>
            </span>

            <span class="hs-word">toda forma ganha</span>

            <span data-word="movimento" class="hs-group">
              <span class="hs-word hs-grad">movimento</span>
              <span class="hs-abs hs-arc hs-arc-1"><Shape name="arcsS" /></span>
              <span class="hs-abs hs-arc hs-arc-2"><Shape name="arcsS" /></span>
              <span class="hs-abs hs-arc hs-arc-3"><Shape name="arcsS" /></span>
              <span class="hs-abs hs-arc hs-arc-4"><Shape name="arcsS" /></span>
            </span>

            <span class="hs-word">— e é assim que nascem os</span>

            <span data-word="projetos" class="hs-group">
              <span class="hs-word hs-grad">projetos</span>
              <span class="hs-abs hs-target"><Shape name="target" /></span>
            </span>

            <span class="hs-word">que eu vou te mostrar agora</span>

            <span data-word="seta" class="hs-group">
              <!-- Etiqueta quadrada e reta com seta SVG centralizada (aponta para Projetos, abaixo) -->
              <span class="hs-tag hs-tag--pink hs__rail-seta">
                <Icon name="arrow-down" trigger="self" />
              </span>
            </span>
          </span>
        </p>
      </div>

      <!-- UI fixa (só no trilho horizontal) -->
      <div class="hs__ui" aria-hidden="true">
        <span class="hs__ui-label">Role →</span>
        <span class="hs__ui-bar"><span data-anim="hs-bar" class="hs__ui-progress" /></span>
      </div>
    </div>
  </section>
</template>

<style scoped>
/* Fundo escuro na <section> (não posicionada → abaixo do rastro de shapes). */
.hs {
  --hs-fs: clamp(44px, 10vw, 72px); /* corpo do trilho (vertical) */
  background: var(--color-base);
  color: var(--color-cream);
}

/* ---------- Peças compartilhadas ---------- */

/* Etiqueta torta com sombra dura deslocada (sem blur), como as do gsap.com */
.hs-tag {
  display: inline-block;
  padding: .146em .27em .104em;
  border-radius: calc(12em / 96);
  box-shadow: .1875em .1875em 0 rgb(0 0 0 / .35);
  color: var(--color-on-accent);
  font-weight: 600;
  line-height: 1;
  letter-spacing: -0.03em;
  white-space: nowrap;
}
.hs-tag--coral { background: var(--color-coral); }
.hs-tag--pink { background: linear-gradient(90deg, #fec5fb, #f7a3f2); }

.hs-word {
  font-weight: 600;
  line-height: 1;
  letter-spacing: -0.03em;
}
/* Gradiente e palavras decoradas não quebram; frases longas quebram no mobile */
.hs-grad,
.hs-group .hs-word { white-space: nowrap; }
.hs-grad {
  background-image: linear-gradient(90deg, #f7a3f2 0%, #ff5a36 50%, #f7a3f2 100%);
  background-size: 200% 100%;
  background-position: 100% 0; /* estado final: coral → rosa */
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}

/* Depois do SplitText: gradiente em cada letra, alinhado pela posição dela na palavra */
.hs--split .hs-grad {
  background: none;
  color: inherit;
}
.hs--split .hs-grad :deep(.split-char) {
  background-image: linear-gradient(90deg, #f7a3f2 0%, #ff5a36 50%, #f7a3f2 100%);
  background-size: var(--gw, 200%) 100%;
  background-position-x: calc(var(--g, 0px) - var(--cx, 0px));
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}

.hs-group {
  position: relative;
  display: inline-block;
}
.hs-abs {
  position: absolute;
  display: block;
}
.hs-abs :deep(svg),
.hs__shapes :deep(svg) {
  width: 100%;
  height: 100%;
}

/* Decorações das palavras (em relativos ao corpo do trilho) */
.hs__rail-ideia { font-size: .875em; rotate: -6deg; }
.hs-flower { left: 2.07em; top: -.63em; width: .75em; height: .75em; rotate: -12deg; }
.hs-forma-1 { left: -.43em; top: -.72em; width: .75em; height: .75em; rotate: 10deg; }
.hs-forma-2 { left: 2.02em; top: -.8em; width: .656em; height: .656em; rotate: -8deg; }
.hs-forma-3 { left: 1.22em; top: .97em; width: .5625em; height: .5625em; }
.hs-arc-1 { left: .25em; top: -.78em; width: .39em; height: .39em; rotate: 50deg; }
.hs-arc-2 { left: 1.26em; top: -1.01em; width: .45em; height: .45em; rotate: 30deg; }
.hs-arc-3 { left: 2.37em; top: -1.13em; width: .52em; height: .52em; rotate: 10deg; }
.hs-arc-4 { left: 3.55em; top: -1.14em; width: .59em; height: .59em; rotate: -8deg; }
.hs-target { right: -.48em; top: -.625em; width: .72em; height: .72em; }
/* Seta final: quadrado do tamanho da linha (Figma ~136px), seta centralizada, sem giro */
.hs__rail-seta {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 1.06em;
  height: 1.06em;
  padding: 0;
  border-radius: calc(12em / 128);
  vertical-align: middle;
}
/* Alinha a etiqueta ao meio visual das letras (a caixa do texto inclui o espaço dos descendentes) */
[data-word="seta"] { top: -.08em; }
.hs__rail-seta svg {
  width: .56em;
  height: .56em;
}

/* ---------- Layout vertical (mobile / movimento reduzido) ---------- */
.hs__pin { padding: clamp(64px, 12vw, 120px) var(--gutter); }
.hs__track { display: flex; flex-direction: column; gap: clamp(64px, 14vw, 120px); }

.hs__opening {
  display: grid;
  gap: 40px;
  font-size: var(--hs-fs);
}
.hs__tags {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: .3em;
  font-size: .75em;
  perspective: 900px;
}
.hs__tag-1 { rotate: -4deg; transform-origin: 50% 0; }
.hs__tag-2 { rotate: 5deg; transform-origin: 50% 0; margin-left: .6em; }
.hs__shapes {
  position: relative;
  height: 2.6em;
}
.hs__dot { position: absolute; left: 0; top: .9em; width: .5em; height: .5em; }
.hs__flower { position: absolute; left: .9em; top: 0; width: 1.2em; height: 1.2em; rotate: -14deg; }
.hs__halfmoons { position: absolute; left: 2.5em; top: .2em; width: 2.2em; height: 2.2em; }
.hs__intro {
  max-width: 660px;
  font-size: clamp(20px, 2.5vw, 36px);
  line-height: 1.2;
  letter-spacing: -0.01em;
}

.hs__rail { font-size: var(--hs-fs); }
.hs__rail-inner {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: .45em .3em;
}
/* No vertical, cada palavra vira um item do flex: as frases longas quebram entre palavras */
.hs__rail-inner > .hs-word { display: contents; }
.hs__ui { display: none; }

/* As decorações acima ficam ~1em sobre a palavra (pensadas para o trilho de uma linha só).
   Com a frase quebrada em várias linhas elas cairiam em cima da linha de cima: aqui as linhas
   ganham mais respiro e as decorações ficam menores e mais baixas, dentro desse respiro. */
@media (max-width: 1239px), (prefers-reduced-motion: reduce) {
  .hs__rail-inner { row-gap: .72em; }
  .hs-flower { left: 2.1em; top: -.5em; width: .52em; height: .52em; }
  .hs-forma-1 { left: -.12em; top: -.56em; width: .46em; height: .46em; }
  .hs-forma-2 { left: 2.3em; top: -.58em; width: .42em; height: .42em; }
  .hs-forma-3 { left: 1.15em; top: -.5em; width: .36em; height: .36em; }
  .hs-arc-1 { left: .3em; top: -.4em; width: .28em; height: .28em; }
  .hs-arc-2 { left: 1.3em; top: -.48em; width: .32em; height: .32em; }
  .hs-arc-3 { left: 2.4em; top: -.54em; width: .36em; height: .36em; }
  .hs-arc-4 { left: 3.55em; top: -.56em; width: .4em; height: .4em; }
  .hs-target { right: -.3em; top: -.52em; width: .46em; height: .46em; }
}

/* ---------- Trilho horizontal (desktop ≥1240px) ---------- */
@media (min-width: 1240px) and (prefers-reduced-motion: no-preference) {
  .hs { --hs-fs: clamp(64px, min(8.9vw, 14.2svh), 160px); }

  .hs__pin {
    height: 100svh;
    padding: 0;
    overflow: hidden;
  }
  .hs__track {
    flex-direction: row;
    align-items: center;
    gap: 0;
    width: max-content;
    height: 100%;
    will-change: transform;
  }

  /* Abertura: 100vw, posições do frame 1440×900 em % */
  .hs__opening {
    position: relative;
    display: block;
    flex: none;
    width: 100vw;
    height: 100%;
  }
  .hs__tags { position: absolute; inset: 0; display: block; perspective: 1200px; }
  .hs__tag-1 { position: absolute; left: 6.67%; top: 22%; margin: 0; }
  .hs__tag-2 { position: absolute; left: 13.2%; top: 39%; margin: 0; }
  .hs__shapes { position: absolute; inset: 0; height: auto; }
  .hs__dot { left: 61.1%; top: 36.7%; }
  .hs__flower { left: 74.2%; top: 19.5%; width: 1.41em; height: 1.41em; }
  .hs__halfmoons { left: 66.7%; top: 46.7%; width: 2.34em; height: 2.34em; }
  .hs__intro { position: absolute; left: var(--gutter); top: 72.7%; max-width: 46vw; }

  /* Trilho: uma linha só */
  .hs__rail {
    flex: none;
    padding: 0 4.2em 0 1.25em;
  }
  .hs__rail-inner {
    flex-wrap: nowrap;
    gap: .3125em;
  }
  .hs-word { white-space: nowrap; } /* trilho: uma linha só */

  /* UI fixa: "Role →" + barra */
  .hs__ui {
    position: absolute;
    left: var(--gutter);
    right: var(--gutter);
    bottom: clamp(24px, 6.7svh, 64px);
    display: flex;
    align-items: center;
    gap: 24px;
  }
  .hs__ui-label {
    font-family: var(--font-mono);
    font-weight: 500;
    font-size: 12px;
    line-height: 1.2;
    letter-spacing: .04em;
  }
  .hs__ui-bar {
    position: relative;
    flex: 1;
    max-width: 1060px;
    height: 2px;
    overflow: hidden;
    background: var(--color-hairline);
  }
  .hs__ui-progress {
    position: absolute;
    inset: 0;
    background: var(--gradient-main);
    transform-origin: left center;
  }
}
</style>
