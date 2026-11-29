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
