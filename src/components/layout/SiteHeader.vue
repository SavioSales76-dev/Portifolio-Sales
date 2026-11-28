<script setup>
import { onMounted, onBeforeUnmount, ref, nextTick } from 'vue'
import { gsap, MQ } from '@/lib/gsap'
import Logo from '@/components/ui/Logo.vue'
import AppButton from '@/components/ui/AppButton.vue'
import MenuPanel from './MenuPanel.vue'

const root = ref(null)
const menuButton = ref(null)
const menuOpen = ref(false)
let ctx

function openMenu() {
  menuOpen.value = true
}
async function closeMenu({ restoreFocus = true } = {}) {
  menuOpen.value = false
  if (restoreFocus) {
    await nextTick()
    menuButton.value?.focus()
  }
}

onMounted(() => {
  ctx = gsap.context(() => {
    const mm = gsap.matchMedia()
    mm.add({ motion: `not all and ${MQ.reduceMotion}` }, () => {
      gsap.from('[data-anim="header-item"]', { y: -16, opacity: 0, duration: .8, stagger: .08, ease: 'power4.out', delay: .1 })
    })
  }, root.value)
})
onBeforeUnmount(() => ctx?.revert())
</script>

<template>
  <div ref="root" class="relative z-40">
    <header class="flex items-center justify-between px-(--gutter) py-[clamp(16px,3.1svh,28px)]">
      <div data-anim="header-item"><Logo /></div>
      <div data-anim="header-item">
        <AppButton
          ref="menuButton"
          size="sm"
          label="Menu"
          aria-controls="site-menu"
          :aria-expanded="menuOpen"
          @click="openMenu"
        />
      </div>
    </header>

    <MenuPanel :open="menuOpen" @close="closeMenu" />
  </div>
</template>
