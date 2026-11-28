<script setup>
/**
 * AppButton — botão pílula do Sales DS (Figma "Button", node 5:50).
 *
 * Uso:
 *   <AppButton label="Ver case" icon="arrow-right" />
 *   <AppButton variant="fill" size="sm" label="Enviar" />
 *   <AppButton variant="outline-gradient" size="lg" label="Ver projetos" icon="arrow-down" href="#projetos" />
 *   <AppButton tone="dark" size="sm">Fechar</AppButton>            ← slot no lugar de label
 *
 * Props
 *   variant       'stroke' (anel 2px, padrão) | 'fill' (gradiente coral→rosa) | 'outline-gradient' (borda em gradiente)
 *   size          'sm' (13px) | 'md' (18px, padrão) | 'lg' (22px, CTA da hero)
 *   tone          'light' = sobre fundo escuro (padrão) | 'dark' = sobre fundo creme
 *   label         texto do botão (ou use o slot padrão)
 *   icon          'arrow-right' | 'arrow-left' | 'arrow-down' | 'arrow-up' | 'arrow-up-right' | null
 *   iconPosition  'end' (padrão) | 'start'
 *   iconOnly      só o ícone (exige ariaLabel); forma definida por `shape`
 *   shape         'pill' (padrão) | 'circle' | 'square'
 *   hover         'fill' (disco preenche a partir do canto, padrão) | 'none'
 *   href          vira <a>; com target="_blank" o rel="noopener" é automático
 *   type          type do <button> (padrão 'button')
 *   disabled      desabilita (em <a>, usa aria-disabled)
 *   ariaLabel     rótulo acessível (obrigatório com iconOnly)
 *
 * Controle fino: todas as medidas e cores são variáveis CSS (--btn-*). Para ajustar um botão
 * específico, sobrescreva no style/classe do uso:
 *   <AppButton label="Menu" size="sm" style="--btn-px: 20px; --btn-fill: var(--color-coral)" />
 *   --btn-fs, --btn-px, --btn-py, --btn-gap, --btn-icon, --btn-radius, --btn-size (iconOnly),
 *   --btn-fg, --btn-bg, --btn-border, --btn-fill (cor do disco), --btn-fg-hover, --btn-ease, --btn-dur
 */
import { computed, ref } from 'vue'
import Icon from './Icon.vue'

const props = defineProps({
  variant: { type: String, default: 'stroke', validator: (v) => ['stroke', 'fill', 'outline-gradient'].includes(v) },
  size: { type: String, default: 'md', validator: (v) => ['sm', 'md', 'lg'].includes(v) },
  tone: { type: String, default: 'light', validator: (v) => ['light', 'dark'].includes(v) },
  label: { type: String, default: '' },
  icon: { type: String, default: null },
  iconPosition: { type: String, default: 'end', validator: (v) => ['start', 'end'].includes(v) },
  iconOnly: { type: Boolean, default: false },
  shape: { type: String, default: 'pill', validator: (v) => ['pill', 'circle', 'square'].includes(v) },
  hover: { type: String, default: 'fill', validator: (v) => ['fill', 'none'].includes(v) },
  href: { type: String, default: null },
  target: { type: String, default: null },
  type: { type: String, default: 'button' },
  disabled: { type: Boolean, default: false },
  ariaLabel: { type: String, default: null },
})

const el = ref(null)
const isLink = computed(() => !!props.href)

// Direção do "empurrão" do ícone no hover: segue para onde a seta aponta.
const NUDGE = {
  'arrow-right': ['3px', '0px'],
  'arrow-down': ['0px', '3px'],
  'arrow-left': ['-3px', '0px'],
  'arrow-up': ['0px', '-3px'],
  'arrow-up-right': ['2px', '-2px'],
}
const nudge = computed(() => {
  const [x, y] = NUDGE[props.icon] ?? ['0px', '0px']
  return { '--btn-nudge-x': x, '--btn-nudge-y': y }
})

const attrs = computed(() => {
  if (isLink.value) {
    return {
      href: props.disabled ? undefined : props.href,
      target: props.target,
      rel: props.target === '_blank' ? 'noopener noreferrer' : undefined,
      'aria-disabled': props.disabled || undefined,
      tabindex: props.disabled ? -1 : undefined,
    }
  }
  return { type: props.type, disabled: props.disabled }
})

if (import.meta.env.DEV && props.iconOnly && !props.ariaLabel) {
  console.warn('[AppButton] iconOnly precisa de ariaLabel.')
}

// Permite foco programático pelo pai: buttonRef.value.focus()
defineExpose({ el, focus: () => el.value?.focus() })
</script>

<template>
  <component
    :is="isLink ? 'a' : 'button'"
    ref="el"
    v-bind="attrs"
    class="btn"
    :class="[
      `btn--${variant}`,
      `btn--${size}`,
      `btn--${tone}`,
      `btn--${iconOnly ? shape === 'pill' ? 'circle' : shape : shape}`,
      { 'btn--icon-only': iconOnly, 'btn--icon-start': iconPosition === 'start', 'btn--no-hover': hover === 'none', 'is-disabled': disabled },
    ]"
    :style="nudge"
    :aria-label="ariaLabel || undefined"
  >
    <span v-if="!iconOnly" class="btn__label"><slot>{{ label }}</slot></span>
    <span v-if="icon" class="btn__icon" aria-hidden="true"><Icon :name="icon" /></span>
  </component>
</template>

<style scoped>
/* ---------- Tokens (sobrescrevíveis por uso) ---------- */
.btn {
  /* tamanho md = Figma "Size=Default" */
  --btn-fs: 18px;
  --btn-px: 24px;
  --btn-py: 16px;
  --btn-gap: 6px;
  --btn-icon: 20px;
  --btn-size: 56px;                 /* lado do botão só-ícone */
  --btn-radius: var(--radius-pill);
  --btn-border-w: var(--stroke-button);
  --btn-ease: var(--ease-out);
  --btn-dur: .6s;

  /* tom light (sobre escuro) */
  --btn-fg: var(--color-cream);
  --btn-bg: transparent;
  --btn-border: var(--btn-fg);
  --btn-fill: var(--btn-fg);        /* cor do disco do hover */
  --btn-fg-hover: var(--color-base);
}
.btn--dark {
  --btn-fg: var(--color-on-accent);
  --btn-fg-hover: var(--color-cream);
}

/* Tamanhos */
.btn--sm { --btn-fs: 13px; --btn-py: 13px; --btn-gap: 8px; --btn-icon: 16px; --btn-size: 44px; }
.btn--lg { --btn-fs: 22px; --btn-px: 36px; --btn-py: 22px; --btn-gap: 6px; --btn-icon: 20px; --btn-size: 72px; }

/* ---------- Base ---------- */
.btn {
  position: relative;
  isolation: isolate;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--btn-gap);
  padding: var(--btn-py) var(--btn-px);
  border: var(--btn-border-w) solid var(--btn-border);
  border-radius: var(--btn-radius);
  overflow: hidden;
  background: var(--btn-bg);
  color: var(--btn-fg);
  font-family: var(--font-sans);
  font-weight: 600;
  font-size: var(--btn-fs);
  line-height: 1;
  letter-spacing: -0.01em;
  white-space: nowrap;
  cursor: pointer;
  user-select: none;
  -webkit-tap-highlight-color: transparent;
  transition: color calc(var(--btn-dur) * .8) var(--btn-ease);
}
.btn--icon-start { flex-direction: row-reverse; }

.btn__label,
.btn__icon {
  position: relative;
  z-index: 1;
  display: inline-flex;
}
.btn__icon :deep(svg) {
  width: var(--btn-icon);
  height: var(--btn-icon);
  transition: transform calc(var(--btn-dur) * .8) var(--btn-ease);
}

/* ---------- Hover: disco que preenche a partir do canto inferior esquerdo ---------- */
.btn::before {
  content: "";
  position: absolute;
  z-index: 0;
  left: 0;
  bottom: 0;
  width: 250%;
  aspect-ratio: 1;
  border-radius: 50%;
  background: var(--btn-fill);
  transform: translate(-50%, 50%) scale(0);
  transition: transform var(--btn-dur) var(--btn-ease);
  pointer-events: none;
}
@media (hover: hover) {
  .btn:not(.btn--no-hover):not(.is-disabled):hover::before { transform: translate(-50%, 50%) scale(1); }
  .btn:not(.btn--no-hover):not(.is-disabled):hover { color: var(--btn-fg-hover); }
  .btn:not(.is-disabled):hover .btn__icon :deep(svg) {
    transform: translate(var(--btn-nudge-x), var(--btn-nudge-y));
  }
}
.btn:not(.btn--no-hover):focus-visible::before { transform: translate(-50%, 50%) scale(1); }
.btn:not(.btn--no-hover):focus-visible { color: var(--btn-fg-hover); }

/* ---------- Variantes ---------- */

/* Fill: gradiente coral → rosa (ângulo e paradas do Figma), texto escuro; hover enche de creme */
.btn--fill {
  --btn-fg: var(--color-on-accent);
  --btn-border: transparent;
  --btn-border-w: 0px; /* no Figma o Fill não tem anel: 52px de altura (vs 56 do Stroke) */
  --btn-bg: linear-gradient(140deg, #ff5a36 14.8%, #fec5fb 59.3%);
  --btn-fill: var(--color-cream);
  --btn-fg-hover: var(--color-on-accent);
}
.btn--fill.btn--dark {
  --btn-fill: var(--color-base);
  --btn-fg-hover: var(--color-cream);
}

/* Borda em gradiente: fundo do tom + border-box com gradiente; hover enche de gradiente */
.btn--outline-gradient {
  --btn-border: transparent;
  --btn-fill: var(--gradient-main);
  --btn-fg-hover: var(--color-on-accent);
  --btn-surface: var(--color-base);
  background:
    linear-gradient(var(--btn-surface), var(--btn-surface)) padding-box,
    var(--gradient-main) border-box;
}
.btn--outline-gradient.btn--dark { --btn-surface: var(--color-cream); }

/* ---------- Formas (botão só-ícone) ---------- */
.btn--icon-only {
  width: var(--btn-size);
  height: var(--btn-size);
  padding: 0;
}
.btn--circle { --btn-radius: 50%; }
.btn--square { --btn-radius: 16px; } /* contato: 32 − 16 de distância = 16 (concêntrico) */

/* ---------- Estados ---------- */
.btn:focus-visible {
  outline: 2px solid var(--color-coral);
  outline-offset: 4px;
}
.btn:disabled,
.btn.is-disabled {
  opacity: .4;
  cursor: not-allowed;
}
</style>
