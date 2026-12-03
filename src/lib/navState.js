// Posição da home guardada ao sair para um case; a HomePage lê uma vez ao montar.
// (Módulo próprio para a HomePage e o router não importarem um ao outro.)
let homeScroll = null

export function saveHomeScroll(y) {
  homeScroll = y
}
export function takeHomeScroll() {
  const y = homeScroll
  homeScroll = null
  return y
}

// Fim da troca de página (cortina descendo). Trabalho pesado ao abrir uma página (WebGL) espera
// isto para não engasgar a cortina. Fora de uma troca, já está resolvido.
let transition = Promise.resolve()
let settleTransition = null
export function beginTransition() {
  if (settleTransition) return
  transition = new Promise((r) => { settleTransition = r })
}
export function endTransition() {
  settleTransition?.()
  settleTransition = null
}
export const afterTransition = () => transition
