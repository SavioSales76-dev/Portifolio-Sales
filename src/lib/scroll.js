// Scroll suave e "pesado" com Lenis, sincronizado com o GSAP:
// - o Lenis roda no ticker do GSAP (um único loop de animação para tudo);
// - cada passo do Lenis atualiza o ScrollTrigger (pins e scrubs andam junto com o scroll suave).
// Com prefers-reduced-motion o Lenis não liga: o scroll fica nativo.
import Lenis from 'lenis'
import 'lenis/dist/lenis.css'
import { gsap, ScrollTrigger, MQ } from './gsap'
import { isReduced } from './motion'

let lenis = null

export function initScroll() {
  if (lenis || isReduced) return lenis
  lenis = new Lenis({
    // Peso: lerp baixo = o scroll "arrasta" mais e demora mais para assentar.
    lerp: 0.07,
    wheelMultiplier: 0.9,
    touchMultiplier: 1.2,
    smoothWheel: true,
  })
  lenis.on('scroll', ScrollTrigger.update)
  gsap.ticker.add((time) => lenis.raf(time * 1000))
  gsap.ticker.lagSmoothing(0)
  if (import.meta.env.DEV) window.lenis = lenis
  return lenis
}

export const getLenis = () => lenis

// Trava/destrava o scroll (menu aberto).
export function lockScroll(locked) {
  document.documentElement.style.overflow = locked ? 'hidden' : ''
  if (!lenis) return
  locked ? lenis.stop() : lenis.start()
}

// Rola até um alvo (seletor ou elemento). Usa o Lenis quando ligado, senão o ScrollToPlugin.
// `offset` (px) desloca o ponto de parada: negativo para o alvo ficar mais abaixo do topo da tela.
export function scrollToTarget(target, { duration = 1.4, delay = 0, offset = 0 } = {}) {
  const el = typeof target === 'string' ? document.querySelector(target) : target
  if (!el) return false
  const reduce = isReduced
  if (lenis) {
    gsap.delayedCall(delay, () => lenis.scrollTo(el, {
      offset,
      duration,
      easing: (t) => (t < .5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2), // ease-in-out-quart
    }))
  } else {
    gsap.to(window, { scrollTo: { y: el, offsetY: -offset, autoKill: true }, duration: reduce ? 0 : duration, delay: reduce ? 0 : delay, ease: 'power4.inOut' })
  }
  return true
}
