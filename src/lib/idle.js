// Agenda trabalho pesado (WebGL, física, divisão de textos) para DEPOIS da entrada da hero,
// para não disputar o main thread com a animação que o visitante está vendo.
//
//   await afterIntro()              ← espera a entrada da hero (ou um teto) + um momento ocioso
//   await afterIntro(el)            ← idem, mas se `el` já está perto da tela, não espera
//
// A hero avisa o início (markIntroStart) e o fim (markIntroDone). Tetos: 4s depois do início, ou
// 6s depois de carregar se a hero nunca começar.
let done = false
let resolveIntro
const introDone = new Promise((r) => { resolveIntro = r })

export function markIntroDone() {
  if (done) return
  done = true
  resolveIntro()
}
let fallback = setTimeout(markIntroDone, 6000)
export function markIntroStart() {
  clearTimeout(fallback)
  fallback = setTimeout(markIntroDone, 4000)
}

/** Próximo momento ocioso do main thread (com teto em ms) */
export const idle = (timeout = 600) => new Promise((r) => {
  if ('requestIdleCallback' in window) window.requestIdleCallback(() => r(), { timeout })
  else setTimeout(r, 60)
})

const nearViewport = (el) => {
  if (!el) return false
  const r = el.getBoundingClientRect()
  return r.top < window.innerHeight * 1.5 && r.bottom > -window.innerHeight * 0.5
}

export async function afterIntro(el) {
  if (nearViewport(el)) return // a página abriu já nesta seção: inicia na hora
  await introDone
  await idle()
}
