<script setup>
// Selo com o símbolo da marca de um projeto (fundo na cor da marca + símbolo em vetor).
import { computed } from 'vue'
import { MARKS } from '@/data/marks'

const props = defineProps({ id: { type: String, required: true } })
const mark = computed(() => MARKS[props.id])
</script>

<template>
  <span v-if="mark" class="mark" :style="{ background: mark.background, color: mark.color }" aria-hidden="true">
    <svg :viewBox="mark.viewBox" focusable="false">
      <path v-for="(d, i) in mark.paths" :key="i" :d="d" fill="currentColor" fill-rule="evenodd" clip-rule="evenodd" />
    </svg>
  </span>
</template>

<style scoped>
.mark {
  display: grid;
  place-items: center;
  width: 100%;
  height: 100%;
  border-radius: 8px;
}
.mark svg {
  width: 62%;
  height: 62%;
}
</style>
