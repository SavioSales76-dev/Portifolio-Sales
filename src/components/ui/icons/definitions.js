// Ícones animados portados do lucide-animated (https://lucide-animated.com, MIT © pqoqubbw),
// desenhos do Lucide (https://lucide.dev, ISC © Lucide Icons and Contributors).
// As animações originais usam Motion (React); aqui foram recriadas com GSAP, com os mesmos
// caminhos, deslocamentos e durações. Licenças em ./LICENSE-lucide-animated e ./LICENSE-lucide.
//
// Cada ícone define:
//   nodes  — elementos do SVG (viewBox 0 0 24 24, traço 2, pontas arredondadas)
//   group  — true: envolve tudo num <g> (refs.g) para animar o conjunto
//   enter  — animação ao passar o mouse / focar (recebe { gsap, refs })
//   leave  — volta ao normal ao sair (opcional; muitos ícones terminam no estado normal)
//   reset  — estado normal imediato

// Ida e volta de um atributo "d" (ex.: haste da seta encolhe e volta), em 0.4s
const dBounce = (gsap, el, from, to) =>
  gsap.timeline()
    .to(el, { attr: { d: to }, duration: 0.2, ease: 'power1.inOut' })
    .to(el, { attr: { d: from }, duration: 0.2, ease: 'power1.inOut' })

// Ida e volta de um deslocamento (ex.: ponta da seta recua 3px e volta), em 0.4s
const nudge = (gsap, el, props) =>
  gsap.to(el, { ...props, duration: 0.2, ease: 'power1.inOut', yoyo: true, repeat: 1 })

const arrow = (line, lineShort, head, axis, amount) => ({
  nodes: [
    { ref: 'line', tag: 'path', attrs: { d: line } },
    { ref: 'head', tag: 'path', attrs: { d: head } },
  ],
  enter: ({ gsap, refs }) =>
    gsap.timeline()
      .add(dBounce(gsap, refs.line, line, lineShort), 0)
      .add(nudge(gsap, refs.head, { [axis]: amount }), 0),
  reset: ({ gsap, refs }) => {
    gsap.set(refs.line, { attr: { d: line } })
    gsap.set(refs.head, { x: 0, y: 0 })
  },
})

// Hastes em forma longa ("M5 12 L19 12" = "M5 12h14" do Lucide): o GSAP não interpola os
// comandos abreviados h/v/H/V e saltaria direto para o valor final.
export const ICONS = {
  'arrow-right': arrow('M5 12 L19 12', 'M5 12 L14 12', 'm12 5 7 7-7 7', 'x', -3),
  'arrow-left': arrow('M19 12 L5 12', 'M19 12 L10 12', 'm12 19-7-7 7-7', 'x', 3),
  'arrow-down': arrow('M12 5 L12 19', 'M12 5 L12 14', 'm19 12-7 7-7-7', 'y', -3),
  'arrow-up': arrow('M12 19 L12 5', 'M12 19 L12 10', 'm5 12 7-7 7 7', 'y', 3),

  // ↗: o conjunto encolhe e anda em diagonal a partir do canto superior direito (0.5s)
  'arrow-up-right': {
    group: true,
    nodes: [
      { tag: 'path', attrs: { d: 'M7 7H17' } },
      { tag: 'path', attrs: { d: 'M17 7V17' } },
      { tag: 'path', attrs: { d: 'M7 17L17 7' } },
    ],
    enter: ({ gsap, refs }) =>
      gsap.to(refs.g, {
        keyframes: [
          { scale: 0.85, x: -4, y: 4, duration: 0.25, ease: 'power1.inOut' },
          { scale: 1, x: 0, y: 0, duration: 0.25, ease: 'power1.inOut' },
        ],
        transformOrigin: '100% 0%',
      }),
    reset: ({ gsap, refs }) => gsap.set(refs.g, { scale: 1, x: 0, y: 0 }),
  },

  // Copiar: as duas folhas se afastam (mola) e voltam ao sair
  copy: {
    nodes: [
      { ref: 'front', tag: 'rect', attrs: { x: 8, y: 8, width: 14, height: 14, rx: 2, ry: 2 } },
      { ref: 'back', tag: 'path', attrs: { d: 'M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2' } },
    ],
    enter: ({ gsap, refs }) =>
      gsap.timeline()
        .to(refs.front, { x: -3, y: -3, duration: 0.5, ease: 'back.out(1.7)' }, 0)
        .to(refs.back, { x: 3, y: 3, duration: 0.5, ease: 'back.out(1.7)' }, 0),
    leave: ({ gsap, refs }) =>
      gsap.timeline()
        .to(refs.front, { x: 0, y: 0, duration: 0.5, ease: 'back.out(1.7)' }, 0)
        .to(refs.back, { x: 0, y: 0, duration: 0.5, ease: 'back.out(1.7)' }, 0),
    reset: ({ gsap, refs }) => gsap.set([refs.front, refs.back], { x: 0, y: 0 }),
  },

  // Check: o traço se desenha, crescendo do centro (0.4s)
  check: {
    nodes: [{ ref: 'path', tag: 'path', attrs: { d: 'M4 12 9 17L20 6', pathLength: 1, 'stroke-dasharray': 1 } }],
    enter: ({ gsap, refs }) =>
      gsap.timeline()
        // dashoffset pelo atributo: via CSS o GSAP converte para px e arredonda (0–1 vira 0)
        .fromTo(refs.path, { attr: { 'stroke-dashoffset': 1 }, scale: 0.5, transformOrigin: '50% 50%' }, { attr: { 'stroke-dashoffset': 0 }, scale: 1, duration: 0.4, ease: 'power2.out' }, 0)
        .fromTo(refs.path, { opacity: 0 }, { opacity: 1, duration: 0.1 }, 0),
    reset: ({ gsap, refs }) => gsap.set(refs.path, { attr: { 'stroke-dashoffset': 0 }, scale: 1, opacity: 1 }),
  },
}
