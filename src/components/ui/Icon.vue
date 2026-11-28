<script setup>
// Ícones do Figma (icon/arrow-right, icon/spark). As setas são a mesma seta girada.
const props = defineProps({
  name: { type: String, required: true }, // arrow-right | arrow-down | arrow-up | arrow-up-right | spark
})

const ROTATION = { 'arrow-right': 0, 'arrow-down': 90, 'arrow-left': 180, 'arrow-up': -90, 'arrow-up-right': -45 }
</script>

<template>
  <svg
    v-if="props.name === 'spark'"
    class="block shrink-0"
    viewBox="0 0 16 16"
    aria-hidden="true"
    focusable="false"
  >
    <path fill="currentColor" d="M8 0C8.53333 4.66667 11.3333 7.46667 16 8C11.3333 8.53333 8.53333 11.3333 8 16C7.46667 11.3333 4.66667 8.53333 0 8C4.66667 7.46667 7.46667 4.66667 8 0Z" />
  </svg>
  <svg
    v-else
    class="block shrink-0"
    viewBox="0 0 20 20"
    aria-hidden="true"
    focusable="false"
    :style="{ transform: `rotate(${ROTATION[props.name] ?? 0}deg)` }"
  >
    <path fill="currentColor" d="M11.7283 4.23833L10.83 5.13667L15.0683 9.375H2.52917V10.625H15.0683L10.83 14.8633L11.7283 15.7617L17.0408 10.4492L17.4708 10L17.0408 9.55L11.7283 4.23833Z" />
  </svg>
</template>
