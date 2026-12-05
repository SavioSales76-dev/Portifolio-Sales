// Ponto único de entrada do GSAP: registra os plugins uma vez e reexporta.
// Nos componentes: import { gsap, ScrollTrigger, SplitText } from '@/lib/gsap'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { SplitText } from 'gsap/SplitText'
import { Draggable } from 'gsap/Draggable'
import { InertiaPlugin } from 'gsap/InertiaPlugin'
import { MorphSVGPlugin } from 'gsap/MorphSVGPlugin'
import { MotionPathPlugin } from 'gsap/MotionPathPlugin'
import { ScrollToPlugin } from 'gsap/ScrollToPlugin'

gsap.registerPlugin(
  ScrollTrigger,
  SplitText,
  Draggable,
  InertiaPlugin,
  MorphSVGPlugin,
  MotionPathPlugin,
  ScrollToPlugin,
)

// No celular, a barra de endereço que some/aparece não deve refazer todos os cálculos (engasgo)
ScrollTrigger.config({ ignoreMobileResize: true })

// Só em desenvolvimento: facilita inspecionar timelines pelo console.
if (import.meta.env.DEV) window.gsap = gsap

// Easings do GSAP (ver CONTEXTO.md §3), como strings reutilizáveis.
export const EASE = {
  out: 'power3.out',
  inOutQuart: 'power4.inOut',
  outQuart: 'power4.out',
}

// Breakpoint em que o layout vira desktop (trilho horizontal etc.).
export const MQ = {
  desktop: '(min-width: 1240px)',
  mobile: '(max-width: 1239px)',
  // Telas pequenas (celular e tablet em pé): sem WebGL nos projetos e sem rastro de shapes
  small: '(max-width: 1023px)',
  reduceMotion: '(prefers-reduced-motion: reduce)',
}

export {
  gsap,
  ScrollTrigger,
  SplitText,
  Draggable,
  InertiaPlugin,
  MorphSVGPlugin,
  MotionPathPlugin,
  ScrollToPlugin,
}
