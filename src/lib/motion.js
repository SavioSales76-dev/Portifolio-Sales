// Perfil de movimento do aparelho — decide quanta animação o site roda.
//
//   'reduce' → o usuário pediu menos movimento no sistema (prefers-reduced-motion): sem animações
//              de entrada, scroll nativo, nada de física/WebGL/rastro.
//   'lite'   → aparelho modesto ou economia de dados: as animações de entrada e o scroll continuam,
//              mas saem os efeitos caros por quadro (rastro de shapes, desfoque do header,
//              física do footer) e o WebGL roda em resolução menor.
//   'full'   → tudo ligado.
//
// O perfil vai para <html data-motion="…"> para o CSS também poder usar.
// Forçar para testar: ?motion=lite | ?motion=reduce | ?motion=full
import { MQ } from './gsap'

function detect() {
  if (typeof window === 'undefined') return 'full'
  const forced = new URLSearchParams(window.location.search).get('motion')
  if (['full', 'lite', 'reduce'].includes(forced)) return forced
  if (window.matchMedia(MQ.reduceMotion).matches) return 'reduce'

  const nav = navigator
  const saveData = nav.connection?.saveData === true
  const lowMemory = typeof nav.deviceMemory === 'number' && nav.deviceMemory <= 4
  const fewCores = typeof nav.hardwareConcurrency === 'number' && nav.hardwareConcurrency <= 4
  return saveData || lowMemory || fewCores ? 'lite' : 'full'
}

export const MOTION = detect()
export const isReduced = MOTION === 'reduce'
export const isLite = MOTION === 'lite'
/** Efeitos caros por quadro (rastro, física, desfoque) só no perfil completo */
export const allowHeavy = MOTION === 'full'

if (typeof document !== 'undefined') document.documentElement.dataset.motion = MOTION
