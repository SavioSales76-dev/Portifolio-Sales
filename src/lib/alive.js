// Montagens assíncronas (esperam a fonte, a entrada da hero, o WebGL…) podem terminar DEPOIS que o
// componente saiu da tela, numa troca de página. Sem esta checagem elas criariam ScrollTriggers e
// loops para elementos que não existem mais — e o próximo ScrollTrigger.refresh() quebraria.
//
//   const alive = useAlive()
//   onMounted(async () => { await document.fonts.ready; if (!alive()) return; … })
import { onBeforeUnmount } from 'vue'

export function useAlive() {
  let alive = true
  onBeforeUnmount(() => { alive = false })
  return () => alive
}
