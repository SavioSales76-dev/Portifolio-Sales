<script setup>
import { computed, useId } from 'vue'
import { SHAPES, SHAPE_GRADIENTS } from '@/lib/shapes'

const props = defineProps({
  name: { type: String, required: true, validator: (v) => v in SHAPES },
  gradient: { type: String, default: 'main', validator: (v) => v in SHAPE_GRADIENTS },
})

const id = `shape-grad-${useId()}`
const stops = computed(() => SHAPE_GRADIENTS[props.gradient])
</script>

<template>
  <svg class="block" viewBox="0 0 256 256" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient :id="id" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" :stop-color="stops[0]" />
        <stop offset="1" :stop-color="stops[1]" />
      </linearGradient>
    </defs>
    <path
      :d="SHAPES[name]"
      :fill="`url(#${id})`"
      :fill-rule="name === 'target' ? 'evenodd' : undefined"
    />
  </svg>
</template>
