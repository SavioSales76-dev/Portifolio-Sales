<script setup>
// Contato (Figma "Contato — redesenho (cabe em 1 tela)" + nota ao lado).
// Título grande + lista de canais (uma linha por canal) no lugar dos cards; cabe em 1 tela.
// - Hover na linha: enche com o gradiente coral → rosa da esquerda para a direita, textos
//   escurecem e a seta gira de ↗ para →.
// - E-mail: o clique copia o endereço e mostra "Copiado!" na própria linha.
// - Entrada: título letra por letra, linhas sobem em sequência e a linha fina de cada uma se
//   desenha da esquerda.
import { useAlive } from '@/lib/alive'
import { onMounted, onBeforeUnmount, ref } from 'vue'
import { gsap, SplitText, MQ } from '@/lib/gsap'
import { CHANNELS, CONTACT } from '@/data/site'
import SectionLabel from '@/components/ui/SectionLabel.vue'
import Shape from '@/components/ui/Shape.vue'
import Icon from '@/components/ui/Icon.vue'
import { isReduced } from '@/lib/motion'

const root = ref(null)
const copied = ref(null) // id do canal recém-copiado
let copiedTimer
let ctx

async function onCopy(ch) {
  try {
    await navigator.clipboard.writeText(ch.value)
    copied.value = ch.id
    clearTimeout(copiedTimer)
    copiedTimer = setTimeout(() => { copied.value = null }, 1800)
  } catch {
    window.location.href = ch.href // sem permissão de área de transferência: abre o app de e-mail
  }
}

// Gradiente contínuo nas letras da linha 2 depois do SplitText (mesma técnica do Sobre).
function applyGradient(chars) {
  let x = 0
  chars.forEach((ch) => { ch.style.setProperty('--cx', `${x}px`); x += ch.offsetWidth })
  const line = chars[0]?.closest('.ct-title__grad')
  line?.style.setProperty('--gw', `${x}px`)
}

function intro() {
  const [l1, l2] = gsap.utils.toArray('[data-split]', root.value).map(
    (el) => SplitText.create(el, { type: 'words,chars', tag: 'span', wordsClass: 'split-word', charsClass: 'split-char' }).chars,
  )
  root.value.classList.add('ct--split')
  applyGradient(l2)

  gsap.timeline({
    defaults: { ease: 'power4.out' },
    scrollTrigger: { trigger: root.value, start: 'top 65%', once: true },
  })
    .from(l1, { yPercent: 115, duration: 1, stagger: 0.025 }, 0)
    .from(l2, { yPercent: 115, duration: 1, stagger: 0.025 }, 0.15)
    .from('[data-anim="ct-flower"]', { scale: 0, rotate: -120, duration: 1.3, ease: 'elastic.out(1, .5)' }, 0.5)
    .from('[data-anim="ct-pill"]', { y: -12, opacity: 0, duration: 0.8 }, 0.2)
    .from('.ct-row__line', { scaleX: 0, duration: 0.9, ease: 'power3.inOut', stagger: 0.1 }, 0.35)
    .from('.ct-row__content', { yPercent: 60, opacity: 0, duration: 0.9, stagger: 0.1 }, 0.45)

  // Parallax: o título chega com um leve atraso em relação à página e a flor gira com o scroll
  // (no <svg> dentro dela, para não brigar com a entrada elástica do contêiner)
  gsap.fromTo('.ct-title', { y: 90 }, {
    y: 0,
    ease: 'none',
    scrollTrigger: { trigger: root.value, start: 'top bottom', end: 'top top', scrub: true },
  })
  gsap.fromTo('[data-anim="ct-flower"] svg', { rotate: -60 }, {
    rotate: 120,
    ease: 'none',
    scrollTrigger: { trigger: root.value, start: 'top bottom', end: 'bottom top', scrub: true },
  })
}

const alive = useAlive()
onMounted(async () => {
  if (isReduced) return
  await document.fonts.ready
  if (!alive()) return
  ctx = gsap.context(intro, root.value)
})
onBeforeUnmount(() => {
  clearTimeout(copiedTimer)
  ctx?.revert()
})
</script>

<template>
  <section id="contato" ref="root" data-header-tone="dark" class="ct" aria-labelledby="ct-title">
    <div class="ct__inner relative z-10">
      <div class="ct__top">
        <div class="ct__head">
          <SectionLabel label="Contato" tone="light" />
          <p data-anim="ct-pill" class="ct-pill">
            <span class="ct-pill__dot" aria-hidden="true" />
            Agenda · {{ CONTACT.agenda }}
          </p>
        </div>

        <h2 id="ct-title" class="ct-title" aria-label="Vamos criar algo que se mova?">
          <span class="ct-title__line" aria-hidden="true">
            <span class="ct-title__mask"><span data-split>Vamos criar algo</span></span>
          </span>
          <span class="ct-title__line" aria-hidden="true">
            <span class="ct-title__mask"><span data-split class="ct-title__grad">que se mova?</span></span>
            <span data-anim="ct-flower" class="ct-title__flower"><Shape name="flower" /></span>
          </span>
        </h2>
      </div>

      <!-- Lista de canais -->
      <ul class="ct-list">
        <li v-for="(ch, i) in CHANNELS" :key="ch.id" class="ct-list__item">
          <component
            :is="ch.type === 'copy' ? 'button' : 'a'"
            class="ct-row"
            :type="ch.type === 'copy' ? 'button' : undefined"
            :href="ch.type === 'link' ? ch.href : undefined"
            :target="ch.type === 'link' ? '_blank' : undefined"
            :rel="ch.type === 'link' ? 'noopener noreferrer' : undefined"
            :aria-label="ch.type === 'copy' ? `Copiar ${ch.label.toLowerCase()}: ${ch.value}` : `${ch.label}: ${ch.value} (abre em nova aba)`"
            @click="ch.type === 'copy' && onCopy(ch)"
          >
            <span class="ct-row__fill" aria-hidden="true" />
            <span class="ct-row__line" aria-hidden="true" />
            <span class="ct-row__content">
              <span class="ct-row__idx">{{ String(i + 1).padStart(2, '0') }}</span>
              <span class="ct-row__label">{{ ch.label }}</span>
              <span class="ct-row__value" aria-live="polite">{{ copied === ch.id ? 'Copiado!' : ch.value }}</span>
              <span class="ct-row__caption">{{ ch.type === 'copy' ? (copied === ch.id ? 'Na área de transferência' : ch.caption) : ch.caption }}</span>
              <span class="ct-row__arrow" aria-hidden="true">
                <!-- Seta ↗ em todas as linhas; no e-mail o aviso de cópia fica no texto ("Copiado!") -->
                <Icon name="arrow-up-right" />
              </span>
            </span>
          </component>
        </li>
      </ul>
    </div>
  </section>
</template>

<style scoped>
/* Fundo escuro na <section> (não posicionada → abaixo do rastro). Cantos de baixo + sombra:
   prepara a cortina sobre o footer. */
.ct {
  background: var(--color-base);
  color: var(--color-cream);
  border-radius: 0 0 var(--ct-r, 40px) var(--ct-r, 40px); /* --ct-r cresce quando o footer aparece */
  box-shadow: 0 24px 60px rgb(0 0 0 / .35);
}

/* Cabe em 1 tela: altura da viewport, topo e lista nas pontas */
.ct__inner {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: clamp(32px, 6svh, 64px);
  min-height: 100svh;
  padding: clamp(72px, 10svh, 96px) var(--gutter) clamp(40px, 8svh, 72px);
}
.ct__top { display: flex; flex-direction: column; gap: clamp(24px, 4.4svh, 40px); }
.ct__head { display: flex; align-items: center; justify-content: space-between; gap: 16px; flex-wrap: wrap; }

/* Selo de agenda */
.ct-pill {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  padding: 10px 16px;
  border: 1px solid var(--color-hairline);
  border-radius: var(--radius-pill);
  font-family: var(--font-mono);
  font-weight: 500;
  font-size: 12px;
  letter-spacing: .04em;
  text-transform: uppercase;
}
.ct-pill__dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--color-coral);
  animation: ct-pulse 1.8s var(--ease-out) infinite;
}
@keyframes ct-pulse {
  0% { box-shadow: 0 0 0 0 rgb(255 90 54 / .55); }
  100% { box-shadow: 0 0 0 10px rgb(255 90 54 / 0); }
}

/* Título: 120px no 1440×900, limitado pela altura da tela */
.ct-title {
  font-weight: 600;
  /* 10.5vw no mobile cabe "Vamos criar algo" na largura; no desktop manda a altura (120px em 900) */
  font-size: clamp(32px, min(10.5vw, 13.3svh), 140px);
  line-height: .92;
  letter-spacing: -0.04em;
}
.ct-title__line { display: flex; align-items: center; gap: .26em; } /* .06em vai na margem da máscara */
.ct-title__line + .ct-title__line { margin-top: .02em; }
.ct-title__mask {
  display: inline-block;
  overflow: hidden;
  padding: 0 .06em .16em;
  margin: 0 -.06em -.16em;
  white-space: pre;
}
.ct-title__grad {
  background-image: var(--gradient-text);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}
/* Depois do SplitText: gradiente em cada letra, alinhado pela posição dela na linha */
.ct--split .ct-title__grad { background: none; color: inherit; }
.ct--split .ct-title__grad :deep(.split-char) {
  background-image: linear-gradient(90deg, #ff5a36, #f7a3f2);
  background-size: var(--gw, 100%) 100%;
  background-position-x: calc(var(--cx, 0px) * -1);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}
.ct-title__flower { flex: none; width: .72em; height: .72em; rotate: -14deg; }
.ct-title__flower :deep(svg) { width: 100%; height: 100%; }

/* ---------- Linhas de canal (componente "Contato / Canal") ---------- */
.ct-list__item:last-child .ct-row { border-bottom: 1px solid var(--color-hairline); }

.ct-row {
  position: relative;
  display: block;
  width: 100%;
  color: var(--color-cream);
  text-align: left;
  cursor: pointer;
  isolation: isolate;
}
/* Linha fina do topo (se desenha na entrada) */
.ct-row__line {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 1px;
  background: var(--color-hairline);
  transform-origin: left center;
}
/* Preenchimento do hover: gradiente que entra da esquerda */
.ct-row__fill {
  position: absolute;
  inset: 0;
  z-index: -1;
  border-radius: 16px;
  background: var(--gradient-main);
  clip-path: inset(0 100% 0 0 round 16px);
  transition: clip-path .6s var(--ease-out);
}
.ct-row__content {
  display: grid;
  grid-template-columns: 72px 320px minmax(0, 1fr) 260px 56px;
  align-items: center;
  min-height: clamp(84px, 11.5svh, 104px);
  padding: 0 24px;
}
.ct-row__idx {
  font-family: var(--font-mono);
  font-weight: 500;
  font-size: 12px;
  letter-spacing: .04em;
  color: var(--color-muted);
  transition: color .4s var(--ease-out);
}
/* Legenda do canal: texto normal, só a primeira letra maiúscula (como vem dos dados) */
.ct-row__caption {
  font-size: clamp(14px, 1.11vw, 16px);
  line-height: 1.3;
  letter-spacing: -0.005em;
  color: var(--color-muted);
  transition: color .4s var(--ease-out);
}
.ct-row__label {
  font-weight: 600;
  font-size: clamp(28px, 3.05vw, 44px);
  line-height: 1;
  letter-spacing: -0.03em;
}
.ct-row__value {
  font-size: clamp(16px, 1.53vw, 22px);
  letter-spacing: -0.01em;
  color: var(--color-secondary);
  transition: color .4s var(--ease-out);
}
.ct-row__arrow {
  display: grid;
  place-items: center;
  width: 56px;
  height: 56px;
  border: 2px solid var(--color-cream);
  border-radius: 50%;
  transition: background-color .4s var(--ease-out), border-color .4s var(--ease-out);
}
.ct-row__arrow :deep(svg) {
  width: 20px;
  height: 20px;
}

@media (hover: hover) {
  .ct-row:hover .ct-row__fill { clip-path: inset(0 0 0 0 round 16px); }
  .ct-row:hover,
  .ct-row:hover .ct-row__idx,
  .ct-row:hover .ct-row__caption,
  .ct-row:hover .ct-row__value { color: var(--color-on-accent); }
  .ct-row:hover .ct-row__arrow { background: var(--color-base); border-color: var(--color-base); color: var(--color-cream); }
}
.ct-row:focus-visible { outline: 2px solid var(--color-coral); outline-offset: 4px; border-radius: 16px; }

/* ---------- Mobile: cada linha vira bloco ---------- */
@media (max-width: 767px) {
  /* Título e lista mais perto: no celular a seção já passa de uma tela */
  .ct__inner { justify-content: flex-start; gap: 56px; }
  .ct-row__content {
    grid-template-columns: 32px minmax(0, 1fr) 48px;
    grid-template-areas:
      'idx label arrow'
      'idx value arrow'
      'idx caption arrow';
    column-gap: 12px;
    row-gap: 0;
    padding: 28px 0;
  }
  .ct-row__idx { grid-area: idx; align-self: start; padding-top: 9px; }
  .ct-row__label { grid-area: label; margin-bottom: 10px; }
  .ct-row__value { grid-area: value; }
  .ct-row__caption { grid-area: caption; margin-top: 4px; }
  .ct-row__arrow { grid-area: arrow; width: 48px; height: 48px; }
  /* O gradiente do toque passa um pouco para fora do texto (no respiro da margem) e não
     encosta nas linhas finas: número e seta não ficam colados na borda dele */
  .ct-row__fill {
    inset: 6px calc(-1 * min(14px, var(--gutter) - 4px));
    border-radius: 14px;
  }
}
</style>
