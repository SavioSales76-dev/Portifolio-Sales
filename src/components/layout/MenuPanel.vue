<script setup>
// Menu aberto (Figma "Menu — aberto"): painel creme desce do topo sobre a página escurecida (70%).
// Links grandes numerados; no hover cada um ganha o próprio shape entrando da esquerda + texto coral.
import { onMounted, onBeforeUnmount, ref, watch, nextTick } from 'vue'
import { gsap, SplitText, MQ } from '@/lib/gsap'
import Logo from '@/components/ui/Logo.vue'
import AppButton from '@/components/ui/AppButton.vue'
import Icon from '@/components/ui/Icon.vue'
import Shape from '@/components/ui/Shape.vue'
import { NAV, CONTACT } from '@/data/site'
import { lockScroll, scrollToTarget } from '@/lib/scroll'
import { isReduced } from '@/lib/motion'

const props = defineProps({ open: Boolean })
const emit = defineEmits(['close'])

const root = ref(null)
const panel = ref(null)
const closeButton = ref(null)
let ctx
let tl
let reduceMotion = false

onMounted(() => {
  reduceMotion = isReduced
  ctx = gsap.context(() => {
    tl = gsap.timeline({
      paused: true,
      defaults: { ease: 'power4.out' },
      onReverseComplete: () => {
        gsap.set(root.value, { autoAlpha: 0 })
      },
    })
      .fromTo('[data-anim="overlay"]', { opacity: 0 }, { opacity: 1, duration: .6, ease: 'power2.out' }, 0)
      .fromTo(panel.value, { yPercent: -100 }, { yPercent: 0, duration: .9, ease: 'power4.inOut' }, 0)
      .from('[data-anim="menu-top"]', { y: -16, opacity: 0, duration: .6 }, .45)
      .from('[data-anim="nav-num"]', { opacity: 0, duration: .6, stagger: .07 }, .6)
      .from('[data-anim="menu-caption"]', { opacity: 0, duration: .6, stagger: .08 }, .7)
      .from('[data-anim="menu-foot"]', { opacity: 0, duration: .6 }, .8)

    // Letra por letra (como no gsap.com): cada texto sobe de dentro da própria máscara.
    // Só "chars" (sem linhas), então não depende das fontes já carregadas.
    const charsOf = (sel) => gsap.utils.toArray(sel, root.value).map(
      (el) => SplitText.create(el, { type: 'chars', tag: 'span', charsClass: 'split-char', aria: 'hidden' }).chars,
    )
    charsOf('[data-anim="nav-label"]').forEach((chars, i) => {
      tl.from(chars, { yPercent: 115, duration: .9, stagger: .025 }, .5 + i * .07)
    })
    charsOf('[data-anim="menu-value"]').forEach((chars, i) => {
      tl.from(chars, { yPercent: 115, duration: .8, stagger: .015 }, .7 + i * .08)
    })
    if (reduceMotion) tl.timeScale(20)

    buildLinkHovers()
  }, root.value)
  window.addEventListener('resize', onResize)
})
onBeforeUnmount(() => {
  ctx?.revert()
  document.removeEventListener('keydown', onKeydown)
  window.removeEventListener('resize', onResize)
  lockScroll(false)
})

watch(() => props.open, async (open) => {
  if (open) {
    lockScroll(true) // trava a página e o Lenis
    document.addEventListener('keydown', onKeydown)
    // Visível já (antes do 1º quadro da timeline) para o foco poder entrar no painel.
    gsap.set(root.value, { autoAlpha: 1 })
    tl.timeScale(reduceMotion ? 20 : 1).play()
    await nextTick()
    closeButton.value?.focus()
  } else {
    document.removeEventListener('keydown', onKeydown)
    // Destrava já ao começar a fechar (um link do menu rola a página logo em seguida).
    lockScroll(false)
    // Fecha mais rápido do que abre; onReverseComplete esconde o painel.
    tl.timeScale(reduceMotion ? 20 : 1.8).reverse()
    // Reabre sempre limpo, sem link "preso" no hover.
    hovers.forEach((h) => {
      h.hovered = h.focused = false
      setActive(h, false, true)
    })
  }
})

// Escape fecha; Tab fica preso dentro do painel enquanto aberto.
function onKeydown(e) {
  if (e.key === 'Escape') {
    emit('close')
    return
  }
  if (e.key !== 'Tab') return
  const focusables = panel.value.querySelectorAll('a[href], button:not([disabled])')
  const first = focusables[0]
  const last = focusables[focusables.length - 1]
  if (e.shiftKey && document.activeElement === first) {
    e.preventDefault()
    last.focus()
  } else if (!e.shiftKey && document.activeElement === last) {
    e.preventDefault()
    first.focus()
  }
}

// Hover dos links: o shape entra da esquerda e empurra o texto (Figma "Nav link", State=Hover).
// Uma timeline pausada por link; entrar = play, sair = reverse. Assim, passar o mouse rápido
// por vários links nunca reinicia nem "pula" a animação — ela só muda de sentido.
// Só transform (x/scale/rotate): nada de animar width, que força layout a cada quadro.
const hovers = []

function buildLinkHovers() {
  hovers.length = 0
  gsap.utils.toArray('.nav-link', root.value).forEach((link) => {
    const shape = link.querySelector('[data-hover-shape]')
    const label = link.querySelector('.nav-link__mask')
    // Quanto o texto anda: shape + gap (Figma: 56 + 20). offsetWidth ignora o scale do shape.
    const push = () => shape.offsetWidth * (76 / 56)
    const hoverTl = gsap.timeline({ paused: true, defaults: { duration: .55, ease: 'power3.out' } })
      .fromTo(label, { x: 0 }, { x: push }, 0)
      .fromTo(shape,
        { xPercent: -70, scale: .3, rotate: -120, autoAlpha: 0 },
        { xPercent: 0, scale: 1, rotate: 0, autoAlpha: 1, ease: 'back.out(1.7)' }, 0)
    hovers.push({ link, tl: hoverTl, hovered: false, focused: false })
  })
}

function setActive(h, active, instant = false) {
  h.link.classList.toggle('is-active', active)
  if (instant || reduceMotion) {
    h.tl.pause().progress(active ? 1 : 0)
    return
  }
  // Sair um pouco mais rápido do que entrar.
  if (active) h.tl.timeScale(1).play()
  else h.tl.timeScale(1.4).reverse()
}
function update(h) {
  setActive(h, h.hovered || h.focused)
}
const hoverOf = (e) => hovers.find((h) => h.link === e.currentTarget)

function onPointerEnter(e) {
  if (e.pointerType === 'touch') return // no toque, o clique já navega
  const h = hoverOf(e)
  h.hovered = true
  update(h)
}
function onPointerLeave(e) {
  const h = hoverOf(e)
  h.hovered = false
  update(h)
}
// Foco só conta quando vem do teclado (clicar com o mouse não deixa o shape "grudado").
function onFocus(e) {
  const h = hoverOf(e)
  h.focused = e.currentTarget.matches(':focus-visible')
  update(h)
}
function onBlur(e) {
  const h = hoverOf(e)
  h.focused = false
  update(h)
}

// O tamanho do shape é fluido (vw/svh): recalcula o deslocamento no resize.
function onResize() {
  hovers.forEach((h) => {
    const p = h.tl.progress()
    h.tl.invalidate().progress(p)
  })
}

function go(e, href) {
  emit('close', { restoreFocus: false })
  // Rola depois que o painel começa a subir (Lenis quando ligado).
  if (scrollToTarget(href, { duration: 1.4, delay: .35 })) e.preventDefault()
}
</script>

<template>
  <div
    id="site-menu"
    ref="root"
    class="menu"
    role="dialog"
    aria-modal="true"
    aria-label="Menu"
    :aria-hidden="!open"
  >
    <div data-anim="overlay" class="menu__overlay" @click="emit('close')" />

    <div ref="panel" class="menu__panel">
      <div data-anim="menu-top" class="flex items-center justify-between">
        <Logo tone="dark" @click="(e) => go(e, '#home')" />
        <AppButton ref="closeButton" size="sm" tone="dark" label="Fechar" @click="emit('close')" />
      </div>

      <div class="flex flex-col gap-[clamp(24px,5svh,48px)] py-[clamp(24px,6svh,48px)] desk:flex-row desk:items-end desk:justify-between desk:py-[clamp(24px,8svh,72px)]">
        <nav aria-label="Principal">
          <ul class="flex flex-col gap-2">
            <li v-for="(item, i) in NAV" :key="item.href">
              <a
                :href="item.href"
                :aria-label="item.label"
                class="nav-link"
                @pointerenter="onPointerEnter"
                @pointerleave="onPointerLeave"
                @focus="onFocus"
                @blur="onBlur"
                @click="(e) => go(e, item.href)"
              >
                <span data-anim="nav-num" class="nav-link__num">{{ String(i + 1).padStart(2, '0') }}</span>
                <span class="nav-link__body">
                  <span data-hover-shape class="nav-link__shape">
                    <Shape :name="item.shape" />
                  </span>
                  <span class="nav-link__mask">
                    <span data-anim="nav-label" class="nav-link__label">{{ item.label }}</span>
                  </span>
                </span>
              </a>
            </li>
          </ul>
        </nav>

        <dl class="grid gap-[clamp(16px,3svh,28px)] sm:grid-cols-3 desk:grid-cols-1">
          <div class="flex flex-col gap-2">
            <dt data-anim="menu-caption" class="caption">Fale comigo</dt>
            <dd>
              <a :href="`mailto:${CONTACT.email}`" class="info-link" aria-label="E-mail">
                <span class="info-mask"><span data-anim="menu-value">E-mail</span></span>
                <Icon name="arrow-up-right" data-anim="menu-caption" class="size-5" />
              </a>
            </dd>
          </div>
          <div class="flex flex-col gap-2">
            <dt data-anim="menu-caption" class="caption">Redes</dt>
            <dd>
              <a :href="CONTACT.instagram" target="_blank" rel="noopener" class="info-link" aria-label="Instagram">
                <span class="info-mask"><span data-anim="menu-value">Instagram</span></span>
                <Icon name="arrow-up-right" data-anim="menu-caption" class="size-5" />
              </a>
            </dd>
          </div>
          <div class="flex flex-col gap-2">
            <dt data-anim="menu-caption" class="caption">Agenda</dt>
            <dd class="info-text">
              <span class="sr-only">Disponível em 2027</span>
              <span class="info-mask" aria-hidden="true"><span data-anim="menu-value">Disponível em 2027</span></span>
            </dd>
          </div>
        </dl>
      </div>

      <div data-anim="menu-foot" class="caption flex justify-between border-t border-on-accent/15 pt-5">
        <span>Web designer</span>
        <span>© 2026 Sávio Sales</span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.menu {
  position: fixed;
  inset: 0;
  z-index: 50;
  visibility: hidden;
}
.menu__overlay {
  position: absolute;
  inset: 0;
  background: rgb(14 16 15 / .7);
}
.menu__panel {
  position: relative;
  max-height: 100svh;
  overflow-y: auto;
  padding: 28px var(--gutter) 40px;
  border-radius: 0 0 32px 32px;
  background: var(--color-cream);
  color: var(--color-on-accent);
}

.caption {
  font-family: var(--font-mono);
  font-weight: 500;
  font-size: 12px;
  line-height: 1.2;
  letter-spacing: .04em;
  color: var(--color-muted);
}

/* Tamanho do link acompanha largura e altura da tela (cabe numa viewport baixa).
   Shape e gap em em do texto: 56/88 e 20/88, como no Figma. */
.nav-link {
  --label-size: clamp(40px, min(6.12vw, 9.77svh), 88px);
  display: inline-flex;
  align-items: center;
  white-space: nowrap;
  /* Área de hover inclui o espaço para onde o texto é empurrado (evita piscar na borda) */
  padding-right: calc(var(--label-size) * 76 / 88);
}
.nav-link__num {
  margin-right: 20px;
  font-family: var(--font-mono);
  font-weight: 500;
  font-size: 12px;
  line-height: 1.2;
  letter-spacing: .04em;
  color: var(--color-muted);
}
.nav-link__body {
  position: relative;
  display: inline-flex;
  align-items: center;
  font-size: var(--label-size);
  line-height: 1;
}
/* Shape fica parado na posição inicial do texto; o texto é que anda (x) para a direita */
.nav-link__shape {
  position: absolute;
  left: 0;
  top: 50%;
  width: calc(56em / 88);
  height: calc(56em / 88);
  margin-top: calc(-28em / 88);
  visibility: hidden;
  will-change: transform;
}
.nav-link__shape :deep(svg) {
  width: 100%;
  height: 100%;
}
.nav-link__mask {
  display: inline-flex;
  overflow: hidden;
  padding-bottom: .06em;
  margin-bottom: -.06em;
  will-change: transform;
}
.nav-link__label {
  display: inline-block;
  font-weight: 600;
  line-height: 1;
  letter-spacing: -0.03em;
  transition: color .4s var(--ease-out);
}
.nav-link.is-active .nav-link__label {
  color: var(--color-coral);
}
.nav-link:focus-visible {
  outline: 2px solid var(--color-coral);
  outline-offset: 6px;
  border-radius: var(--radius-min);
}

.info-link,
.info-text {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  font-size: clamp(18px, min(1.67vw, 2.7svh), 24px);
  line-height: 1.2;
  letter-spacing: -0.01em;
}
.info-mask {
  display: inline-block;
  overflow: hidden;
  padding: .12em 0 .16em;
  margin: -.12em 0 -.16em;
  white-space: pre;
}
.info-link { transition: color .3s var(--ease-out); }
.info-link:hover { color: var(--color-coral); }
.info-link:focus-visible {
  outline: 2px solid var(--color-coral);
  outline-offset: 4px;
  border-radius: var(--radius-min);
}
</style>
